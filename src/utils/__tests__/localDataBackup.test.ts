import { describe, expect, it } from 'vitest'
import {
  collectLocalStorage,
  createLocalBackup,
  decryptCompleteBackup,
  encryptCompleteBackup,
  localBackupFormat,
  parseLocalBackup,
} from '../localDataBackup'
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

  it('includes valid report settings and rejects malformed settings', async () => {
    const storage = new MemoryStorage()
    const settings = { title: 'Review', subtitle: '', includeCharts: true, selectedIds: ['a'] }
    storage.setItem('meanstat-report-settings', JSON.stringify(settings))
    const parsed = await parseLocalBackup(await createLocalBackup(workbook, storage))
    expect(JSON.parse(parsed.storage['meanstat-report-settings'])).toEqual(settings)
    storage.setItem('meanstat-report-settings', JSON.stringify({ ...settings, selectedIds: [1] }))
    await expect(createLocalBackup(workbook, storage)).rejects.toThrow('Invalid saved data')
  })

  it('creates a recovery backup with only the supplied draft replacements', async () => {
    const storage = new MemoryStorage()
    storage.setItem('meanstat-project-name', 'other tab')
    storage.setItem('meanstat-active-analysis', 'old')
    storage.setItem('meanstat-macros', '[]')
    const parsed = await parseLocalBackup(
      await createLocalBackup(workbook, storage, {
        'meanstat-project-name': 'this tab',
        'meanstat-active-analysis': null,
      }),
    )
    expect(parsed.storage).toEqual({ 'meanstat-project-name': 'this tab', 'meanstat-macros': '[]' })
    expect(storage.getItem('meanstat-project-name')).toBe('other tab')
    await expect(createLocalBackup(workbook, storage, { unrelated: 'bad' })).rejects.toThrow(
      'Invalid local storage entry',
    )
  })

  it('encrypts the complete backup and rejects wrong passwords or altered data', async () => {
    const storage = new MemoryStorage()
    storage.setItem('meanstat-test', 'sensitive creative data')
    const plain = await createLocalBackup(workbook, storage)
    const password = 'a long backup password'
    const encrypted = await encryptCompleteBackup(plain, password)
    const another = await encryptCompleteBackup(plain, password)

    expect(localBackupFormat(plain)).toBe('plain')
    expect(localBackupFormat(encrypted)).toBe('encrypted')
    expect(encrypted).not.toContain('hello')
    expect(encrypted).not.toContain('sensitive creative data')
    expect(encrypted).not.toBe(another)
    expect(await decryptCompleteBackup(encrypted, password)).toBe(plain)
    await expect(decryptCompleteBackup(encrypted, 'wrong password')).rejects.toThrow(
      'password is incorrect or the backup is damaged',
    )
    const altered = JSON.parse(encrypted) as { backup: { ciphertext: string } }
    altered.backup.ciphertext =
      (altered.backup.ciphertext[0] === 'A' ? 'B' : 'A') + altered.backup.ciphertext.slice(1)
    await expect(decryptCompleteBackup(JSON.stringify(altered), password)).rejects.toThrow(
      'password is incorrect or the backup is damaged',
    )
    await expect(encryptCompleteBackup(plain, 'short')).rejects.toThrow('at least 12')
  })

  it('rejects unsupported encryption parameters before key derivation', async () => {
    const plain = await createLocalBackup(workbook, new MemoryStorage())
    const encrypted = JSON.parse(await encryptCompleteBackup(plain, 'a long backup password')) as {
      backup: { iterations: number; kdf: string; salt: string }
    }
    encrypted.backup.iterations = 2_000_000_000
    await expect(decryptCompleteBackup(JSON.stringify(encrypted), 'password')).rejects.toThrow(
      'Invalid or unsupported encrypted backup',
    )
    encrypted.backup.iterations = 250_000
    encrypted.backup.kdf = 'unknown'
    await expect(decryptCompleteBackup(JSON.stringify(encrypted), 'password')).rejects.toThrow(
      'Invalid or unsupported encrypted backup',
    )
    encrypted.backup.kdf = 'PBKDF2-SHA256'
    encrypted.backup.salt = 'invalid'
    await expect(decryptCompleteBackup(JSON.stringify(encrypted), 'password')).rejects.toThrow(
      'Invalid or unsupported encrypted backup',
    )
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
