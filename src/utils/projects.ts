import { openDB } from 'idb'
import type { WorkbookDocument, WorkbookSnapshot } from '../store/workbook'
import { isWorkbookDocument, isWorkbookSnapshot } from './workbookValidation'

const databaseName = 'meanstat-projects'
const legacyDatabaseName = 'statlab-projects'
export const autosaveRevisionKey = 'autosave-revision-v1'
export const pendingRestoreKey = 'local-backup-pending-v1'
export const recoveryJournalKey = 'local-backup-recovery-v1'
const autosaveKey = 'autosave'

export class AutosaveConflictError extends Error {
  constructor() {
    super(
      'The workbook changed in another tab or a restore is in progress. Your changes are not saved. Export a project file before reloading.',
    )
    this.name = 'AutosaveConflictError'
  }
}

export function newAutosaveRevision(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

export async function commitAtomicWrites(
  transaction: { abort: () => void; done: Promise<void> },
  write: (add: (operation: Promise<unknown>) => void) => void,
): Promise<void> {
  const operations: Promise<unknown>[] = []
  try {
    write((operation) => operations.push(operation))
  } catch (error) {
    transaction.abort()
    await Promise.allSettled([...operations, transaction.done])
    throw error
  }
  await Promise.all([...operations, transaction.done])
}

function validRevision(value: unknown): string | null {
  if (value === undefined) return null
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error('Invalid local workbook revision.')
  }
  return value
}

async function legacyDatabase() {
  return openDB(legacyDatabaseName, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('workbooks')) db.createObjectStore('workbooks')
    },
  })
}

async function migrateLegacyAutosave(): Promise<{ saved: unknown; revision: string | null }> {
  const legacyDb = await legacyDatabase()
  try {
    const saved: unknown = await legacyDb.get('workbooks', 'autosave')
    if (saved !== undefined) {
      if (!isWorkbookDocument(saved) && !isWorkbookSnapshot(saved)) {
        throw new Error('Invalid legacy workbook data.')
      }
      const db = await openProjectsDatabase()
      try {
        const tx = db.transaction('workbooks', 'readwrite')
        const current: unknown = await tx.store.get(autosaveKey)
        const revision = validRevision(await tx.store.get(autosaveRevisionKey))
        if (current !== undefined) {
          await tx.done
          return { saved: current, revision }
        }
        if (
          (await tx.store.get(pendingRestoreKey)) !== undefined ||
          (await tx.store.get(recoveryJournalKey)) !== undefined
        ) {
          await tx.done
          throw new AutosaveConflictError()
        }
        const nextRevision = newAutosaveRevision()
        await commitAtomicWrites(tx, (add) => {
          add(tx.store.put(saved, autosaveKey))
          add(tx.store.put(nextRevision, autosaveRevisionKey))
        })
        await legacyDb.delete('workbooks', autosaveKey)
        return { saved, revision: nextRevision }
      } finally {
        db.close()
      }
    }
    const db = await openProjectsDatabase()
    try {
      const tx = db.transaction('workbooks', 'readonly')
      const current: unknown = await tx.store.get(autosaveKey)
      const revision = validRevision(await tx.store.get(autosaveRevisionKey))
      await tx.done
      return { saved: current, revision }
    } finally {
      db.close()
    }
  } finally {
    legacyDb.close()
  }
}

export async function openProjectsDatabase() {
  return openDB(databaseName, 1, {
    upgrade(db) {
      db.createObjectStore('workbooks')
    },
  })
}

let autosaveTail: Promise<void> = Promise.resolve()
let knownRevision: string | null | undefined

export async function saveAutosave(workbook: WorkbookDocument): Promise<void> {
  const save = autosaveTail.then(async () => {
    if (knownRevision === undefined) await loadAutosave()
    const db = await openProjectsDatabase()
    try {
      const tx = db.transaction('workbooks', 'readwrite')
      const revision = validRevision(await tx.store.get(autosaveRevisionKey))
      const pending = await tx.store.get(pendingRestoreKey)
      const journal = await tx.store.get(recoveryJournalKey)
      if (revision !== knownRevision || pending !== undefined || journal !== undefined) {
        await tx.done
        throw new AutosaveConflictError()
      }
      const nextRevision = newAutosaveRevision()
      await commitAtomicWrites(tx, (add) => {
        add(tx.store.put(workbook, autosaveKey))
        add(tx.store.put(nextRevision, autosaveRevisionKey))
      })
      knownRevision = nextRevision
    } finally {
      db.close()
    }
  })
  autosaveTail = save.then(
    () => undefined,
    () => undefined,
  )
  return save
}

export async function waitForAutosave(): Promise<void> {
  await autosaveTail
}

export async function deleteAutosave(): Promise<void> {
  await waitForAutosave()
  const db = await openProjectsDatabase()
  try {
    const tx = db.transaction('workbooks', 'readwrite')
    const revision = validRevision(await tx.store.get(autosaveRevisionKey))
    const pending = await tx.store.get(pendingRestoreKey)
    const journal = await tx.store.get(recoveryJournalKey)
    if (revision !== knownRevision || pending !== undefined || journal !== undefined) {
      await tx.done
      throw new AutosaveConflictError()
    }
    const nextRevision = newAutosaveRevision()
    await commitAtomicWrites(tx, (add) => {
      add(tx.store.delete(autosaveKey))
      add(tx.store.put(nextRevision, autosaveRevisionKey))
    })
    knownRevision = nextRevision
  } finally {
    db.close()
  }
  const legacyDb = await legacyDatabase()
  try {
    await legacyDb.delete('workbooks', autosaveKey)
  } finally {
    legacyDb.close()
  }
}

async function readAutosave(): Promise<WorkbookDocument | WorkbookSnapshot | undefined> {
  const db = await openProjectsDatabase()
  let saved: unknown
  let revision: string | null
  try {
    const tx = db.transaction('workbooks', 'readonly')
    saved = await tx.store.get(autosaveKey)
    revision = validRevision(await tx.store.get(autosaveRevisionKey))
    await tx.done
  } finally {
    db.close()
  }
  if (saved === undefined) {
    const migrated = await migrateLegacyAutosave()
    saved = migrated.saved
    revision = migrated.revision
  }
  if (saved === undefined) {
    knownRevision = revision
    return undefined
  }
  if (isWorkbookDocument(saved) || isWorkbookSnapshot(saved)) {
    knownRevision = revision
    return saved
  }
  throw new Error('Invalid local workbook data.')
}

let loadingAutosave: Promise<WorkbookDocument | WorkbookSnapshot | undefined> | undefined

export function loadAutosave(): Promise<WorkbookDocument | WorkbookSnapshot | undefined> {
  if (!loadingAutosave) {
    loadingAutosave = readAutosave().finally(() => {
      loadingAutosave = undefined
    })
  }
  return loadingAutosave
}
