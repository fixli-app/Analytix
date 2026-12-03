import { openDB } from 'idb'
import type { WorkbookDocument, WorkbookSnapshot } from '../store/workbook'

const databaseName = 'meanstat-projects'
const legacyDatabaseName = 'statlab-projects'

async function migrateLegacyAutosave() {
  const legacyDb = await openDB(legacyDatabaseName, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('workbooks')) db.createObjectStore('workbooks')
    },
  })
  const saved = await legacyDb.get('workbooks', 'autosave')
  if (saved) {
    const db = await database()
    await db.put('workbooks', saved, 'autosave')
  }
  await legacyDb.close()
}
const autosaveKey = 'autosave'

async function database() {
  return openDB(databaseName, 1, {
    upgrade(db) {
      db.createObjectStore('workbooks')
    },
  })
}

export async function saveAutosave(workbook: WorkbookDocument): Promise<void> {
  const db = await database()
  await db.put('workbooks', workbook, autosaveKey)
}

export async function deleteAutosave(): Promise<void> {
  const db = await database()
  await db.delete('workbooks', autosaveKey)
}

export async function loadAutosave(): Promise<WorkbookDocument | WorkbookSnapshot | undefined> {
  await migrateLegacyAutosave()
  const db = await database()
  return db.get('workbooks', autosaveKey) as Promise<
    WorkbookDocument | WorkbookSnapshot | undefined
  >
}
