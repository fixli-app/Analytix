import { describe, expect, it } from 'vitest'
import { collectLocalStorage, createLocalBackup, parseLocalBackup } from '../localDataBackup'
import type { WorkbookDocument } from '../../store/workbook'

class MemoryStorage implements Storage {
  private items = new Map<string, string>()
  get length() {
    return this.items.size
  }
  clear() {
    this.items.clear()
  }
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null
  }
  removeItem(key: string) {
    this.items.delete(key)
  }
  setItem(key: string, value: string) {
    this.items.set(key, value)
  }
}

const workbook: WorkbookDocument = {
  version: 1,
  activeSheetId: 's1',
  sheets: [
    {
      id: 's1',
      name: 'Sheet',
      columns: [{ id: 'C1', name: 'Value', type: 'text' }],
      rows: [{ C1: 'hello' }],
    },
  ],
}

describe('local backup format', () => {
  it('round-trips the workbook, creative data and legacy keys without unrelated storage', async () => {
    const storage = new MemoryStorage()
    storage.setItem(
      'meanstat-stickyboards-v1',
      JSON.stringify([
        {
          id: 'board',
          title: 'Old',
          notes: [{ id: 'note', text: 'Idea', category: 'Ideas', color: 'yellow', votes: 1 }],
        },
      ]),
    )
    storage.setItem('statlab-project-name', 'Legacy')
    storage.setItem('unrelated-key', 'leave alone')
    const parsed = await parseLocalBackup(await createLocalBackup(workbook, storage))
    expect(parsed.workbook).toEqual(workbook)
    expect(parsed.storage).toEqual(collectLocalStorage(storage))
    expect(parsed.storage['unrelated-key']).toBeUndefined()
    expect(parsed.storage['statlab-project-name']).toBe('Legacy')
  })

  it('rejects altered, unsupported and malformed backups', async () => {
    const content = await createLocalBackup(workbook, new MemoryStorage())
    const altered = JSON.parse(content) as { payload: string }
    altered.payload = altered.payload.replace('hello', 'changed')
    await expect(parseLocalBackup(JSON.stringify(altered))).rejects.toThrow('integrity')
    await expect(parseLocalBackup('{"version":2}')).rejects.toThrow('Unsupported')
    await expect(parseLocalBackup('{bad')).rejects.toThrow('valid JSON')
    const storage = new MemoryStorage()
    storage.setItem('meanstat-innovation-portfolio-v1', '{bad')
    await expect(createLocalBackup(workbook, storage)).rejects.toThrow('Invalid saved data')
  })

  it('retains positioned Stickyboard text in complete backups', async () => {
    const storage = new MemoryStorage()
    const boards = [
      {
        id: 'board',
        title: 'Board',
        notes: [],
        texts: [
          {
            id: 'heading',
            text: 'Title',
            style: 'heading',
            fontSize: 36,
            x: 120,
            y: 30,
            width: 400,
            height: 80,
            z: 2,
          },
        ],
      },
    ]
    storage.setItem('meanstat-stickyboards-v1', JSON.stringify(boards))
    const parsed = await parseLocalBackup(await createLocalBackup(workbook, storage))
    expect(JSON.parse(parsed.storage['meanstat-stickyboards-v1'])).toEqual(boards)
  })
})
