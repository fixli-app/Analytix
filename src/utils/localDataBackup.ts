import type { WorkbookDocument } from '../store/workbook'
import { migrateStickyBoards } from '../innovation/stickyBoard'
import {
  autosaveRevisionKey,
  commitAtomicWrites,
  newAutosaveRevision,
  openProjectsDatabase,
  pendingRestoreKey,
  recoveryJournalKey,
  waitForAutosave,
} from './projects'
import { isWorkbookDocument } from './workbookValidation'

interface BackupPayload {
  createdAt: string
  workbook: WorkbookDocument
  storage: Record<string, string>
}

interface BackupFile {
  format: 'meanstat-local-backup'
  version: 1
  sha256: string
  payload: string
}

interface RecoveryJournal {
  workbook: unknown
  storage: Record<string, string>
}

function isManagedKey(key: string): boolean {
  return /^(meanstat|statlab|moreanalys)-/.test(key)
}

export function collectLocalStorage(storage: Storage): Record<string, string> {
  const result: Record<string, string> = {}
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (key && isManagedKey(key)) {
      const value = storage.getItem(key)
      if (value !== null) result[key] = value
    }
  }
  return result
}

function replaceLocalStorage(storage: Storage, values: Record<string, string>): void {
  for (const key of Object.keys(collectLocalStorage(storage))) storage.removeItem(key)
  for (const [key, value] of Object.entries(values)) storage.setItem(key, value)
}

function validateStorage(value: unknown): asserts value is Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid local storage section.')
  }
  for (const [key, entry] of Object.entries(value)) {
    if (!isManagedKey(key) || typeof entry !== 'string') {
      throw new Error(`Invalid local storage entry: ${key}`)
    }
    const suffix = key.replace(/^(meanstat|statlab|moreanalys)-/, '')
    const arrayKeys = [
      'analysis-history',
      'analysis-comparison',
      'dashboard-blocks',
      'macros',
      'stickyboards-v1',
    ]
    const objectKeys = [
      'dashboard-model',
      'quality-workspace',
      'innovation-portfolio-v1',
      'innovation-workbench-v1',
      'flowcharts-v2',
      'flowchart-v1',
    ]
    if (!arrayKeys.includes(suffix) && !objectKeys.includes(suffix)) continue
    let parsed: unknown
    try {
      parsed = JSON.parse(entry) as unknown
    } catch {
      throw new Error(`Invalid saved data: ${key}`)
    }
    if (arrayKeys.includes(suffix) && !Array.isArray(parsed)) {
      throw new Error(`Invalid saved data: ${key}`)
    }
    if (
      objectKeys.includes(suffix) &&
      (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    ) {
      throw new Error(`Invalid saved data: ${key}`)
    }
    if (suffix === 'stickyboards-v1') migrateStickyBoards(parsed)
  }
}

async function digest(payload: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Backup integrity checks are unavailable.')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function createLocalBackup(
  workbook: WorkbookDocument,
  storage: Storage = localStorage,
): Promise<string> {
  if (!isWorkbookDocument(workbook)) throw new Error('The current workbook is invalid.')
  const values = collectLocalStorage(storage)
  validateStorage(values)
  const payload = JSON.stringify({ createdAt: new Date().toISOString(), workbook, storage: values })
  const file: BackupFile = {
    format: 'meanstat-local-backup',
    version: 1,
    sha256: await digest(payload),
    payload,
  }
  return JSON.stringify(file)
}

export async function parseLocalBackup(text: string): Promise<BackupPayload> {
  let value: unknown
  try {
    value = JSON.parse(text) as unknown
  } catch {
    throw new Error('The backup is not valid JSON.')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid backup.')
  const file = value as Record<string, unknown>
  if (
    file.format !== 'meanstat-local-backup' ||
    file.version !== 1 ||
    typeof file.payload !== 'string' ||
    typeof file.sha256 !== 'string'
  ) {
    throw new Error('Unsupported backup format or version.')
  }
  if ((await digest(file.payload)) !== file.sha256)
    throw new Error('The backup integrity check failed.')
  let content: unknown
  try {
    content = JSON.parse(file.payload) as unknown
  } catch {
    throw new Error('The backup content is invalid.')
  }
  if (!content || typeof content !== 'object' || Array.isArray(content))
    throw new Error('Invalid backup content.')
  const payload = content as Record<string, unknown>
  if (
    typeof payload.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(payload.createdAt)) ||
    !isWorkbookDocument(payload.workbook)
  )
    throw new Error('Invalid workbook or backup date.')
  validateStorage(payload.storage)
  return { createdAt: payload.createdAt, workbook: payload.workbook, storage: payload.storage }
}

export async function stageLocalRestore(text: string): Promise<void> {
  await parseLocalBackup(text)
  await waitForAutosave()
  const db = await openProjectsDatabase()
  try {
    const tx = db.transaction('workbooks', 'readwrite')
    if (
      (await tx.store.get(pendingRestoreKey)) !== undefined ||
      (await tx.store.get(recoveryJournalKey)) !== undefined
    ) {
      await tx.done
      throw new Error('Another restore is already pending.')
    }
    await tx.store.put(text, pendingRestoreKey)
    await tx.done
  } finally {
    db.close()
  }
}

export async function applyPendingLocalRestore(storage: Storage = localStorage): Promise<void> {
  const db = await openProjectsDatabase()
  try {
    const text: unknown = await db.get('workbooks', pendingRestoreKey)
    if (text === undefined) {
      if ((await db.get('workbooks', recoveryJournalKey)) !== undefined) {
        throw new Error('An incomplete restore needs recovery.')
      }
      return
    }
    if (typeof text !== 'string') throw new Error('The staged backup is invalid.')
    const backup = await parseLocalBackup(text)
    let journal: unknown = await db.get('workbooks', recoveryJournalKey)
    if (journal === undefined) {
      journal = {
        workbook: await db.get('workbooks', 'autosave'),
        storage: collectLocalStorage(storage),
      } satisfies RecoveryJournal
      await db.put('workbooks', journal, recoveryJournalKey)
    }
    replaceLocalStorage(storage, backup.storage)
    const tx = db.transaction('workbooks', 'readwrite')
    await commitAtomicWrites(tx, (add) => {
      add(tx.store.put(backup.workbook, 'autosave'))
      add(tx.store.put(newAutosaveRevision(), autosaveRevisionKey))
      add(tx.store.delete(pendingRestoreKey))
      add(tx.store.delete(recoveryJournalKey))
    })
  } finally {
    db.close()
  }
}

export async function cancelPendingLocalRestore(storage: Storage = localStorage): Promise<void> {
  const db = await openProjectsDatabase()
  try {
    const value: unknown = await db.get('workbooks', recoveryJournalKey)
    if (value !== undefined) {
      if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new Error('Invalid recovery journal.')
      const journal = value as RecoveryJournal
      if (
        !journal.storage ||
        typeof journal.storage !== 'object' ||
        Array.isArray(journal.storage) ||
        Object.entries(journal.storage).some(
          ([key, entry]) => !isManagedKey(key) || typeof entry !== 'string',
        )
      ) {
        throw new Error('Invalid recovery journal.')
      }
      replaceLocalStorage(storage, journal.storage)
      const tx = db.transaction('workbooks', 'readwrite')
      await commitAtomicWrites(tx, (add) => {
        if (journal.workbook === undefined) add(tx.store.delete('autosave'))
        else add(tx.store.put(journal.workbook, 'autosave'))
        add(tx.store.put(newAutosaveRevision(), autosaveRevisionKey))
        add(tx.store.delete(recoveryJournalKey))
        add(tx.store.delete(pendingRestoreKey))
      })
    } else {
      await db.delete('workbooks', pendingRestoreKey)
    }
  } finally {
    db.close()
  }
}
