import { useEffect, useRef } from 'react'
import { queueLocalWrite, updateLocalStorage } from './coordinatedLocalStorage'
import {
  clearStorageFailure,
  isStorageProtected,
  protectStorageKey,
  reportStorageFailure,
  storageFailures,
} from './localStorageStatus'

interface Draft {
  value: string | null
  revision: string | null
}

const drafts = new Map<string, Draft>()

export function failedLocalDraft(key: string): Draft | undefined {
  return storageFailures()[key] ? drafts.get(key) : undefined
}

export function recoveryStorageValues(): Record<string, string | null> {
  const result: Record<string, string | null> = {}
  for (const key of Object.keys(storageFailures())) {
    const draft = drafts.get(key)
    if (!draft) throw new Error(`No recovery snapshot is available for ${key}.`)
    result[key] = draft.value
  }
  return result
}

class LocalRevisionConflict extends Error {}

export function useCoordinatedLocalAutosave(
  key: string,
  initialRevision: string | null,
  value: string | null,
): void {
  const state = useRef({ revision: initialRevision, scheduled: value, latest: value })
  const canRecover = useRef(!isStorageProtected(key) || Boolean(failedLocalDraft(key)))
  if (!canRecover.current) drafts.delete(key)

  useEffect(() => {
    const current = state.current
    current.latest = value
    if (canRecover.current) drafts.set(key, { value, revision: current.revision })

    function save(next: string | null) {
      queueLocalWrite(
        async () => {
          if (isStorageProtected(key)) return
          const written = await updateLocalStorage(key, (previous) => {
            if (previous !== current.revision) throw new LocalRevisionConflict()
            return { next, result: undefined }
          })
          current.revision = written.next
          if (canRecover.current)
            drafts.set(key, { value: current.latest, revision: current.revision })
          clearStorageFailure(key)
        },
        (reason) => {
          const message =
            reason instanceof LocalRevisionConflict
              ? `Another tab changed ${key}. Export a recovery backup before reloading.`
              : `Could not save ${key}. Keep this tab open and retry or export a recovery backup.`
          if (reason instanceof LocalRevisionConflict) protectStorageKey(key, message)
          else reportStorageFailure(key, message)
        },
      )
    }

    if (current.scheduled !== value) {
      current.scheduled = value
      save(value)
    }
    function retry() {
      if (storageFailures()[key] && !isStorageProtected(key)) save(current.latest)
    }
    window.addEventListener('meanstat-retry-local-data', retry)
    return () => window.removeEventListener('meanstat-retry-local-data', retry)
  }, [key, value])
}
