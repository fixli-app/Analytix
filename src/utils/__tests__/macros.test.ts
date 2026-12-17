import { beforeEach, describe, expect, it } from 'vitest'
import { addMacro, deleteMacro, isMacroRecording, loadMacros, type MacroRecording } from '../macros'

const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    get length() {
      return memory.size
    },
    clear: () => memory.clear(),
    getItem: (key: string) => memory.get(key) ?? null,
    key: (index: number) => [...memory.keys()][index] ?? null,
    removeItem: (key: string) => memory.delete(key),
    setItem: (key: string, value: string) => memory.set(key, String(value)),
  },
})
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: { locks: { request: async (_key: string, callback: () => unknown) => callback() } },
})

describe('macro persistence', () => {
  beforeEach(() => localStorage.clear())

  it('saves and loads named macro action sequences', async () => {
    const macro: MacroRecording = {
      id: 'macro-1',
      name: 'Prepare analysis',
      createdAt: '2026-12-03T12:00:00.000Z',
      actions: [
        { type: 'set-cell', row: 0, columnId: 'C1', value: '1' },
        { type: 'rename-column', columnId: 'C1', name: 'Measurement' },
        { type: 'add-row' },
      ],
    }

    await addMacro(macro)

    expect(loadMacros()).toEqual([macro])
  })

  it('merges additions and removes only the requested macro from current storage', async () => {
    const first: MacroRecording = {
      id: 'one',
      name: 'One',
      createdAt: '2026',
      actions: [{ type: 'add-row' }],
    }
    const second: MacroRecording = { ...first, id: 'two', name: 'Two' }
    await Promise.all([addMacro(first), addMacro(second)])
    await deleteMacro('one')
    expect(loadMacros()).toEqual([second])
    await expect(deleteMacro('one')).rejects.toThrow('no longer exists')
    expect(loadMacros()).toEqual([second])
  })

  it('rejects invalid recovery actions', () => {
    expect(
      isMacroRecording({
        id: 'x',
        name: 'x',
        createdAt: 'x',
        actions: [{ type: 'set-cell', row: 'bad' }],
      }),
    ).toBe(false)
    expect(
      isMacroRecording({
        id: 'x',
        name: 'x',
        createdAt: 'x',
        actions: [{ type: 'add-row', rowIndex: -1 }],
      }),
    ).toBe(false)
    expect(
      isMacroRecording({
        id: 'x',
        name: 'x',
        createdAt: 'x',
        actions: [{ type: 'add-row', rowIndex: 0 }],
      }),
    ).toBe(true)
  })

  it('returns an empty list for malformed saved macros', () => {
    localStorage.setItem('meanstat-macros', '{bad json')
    expect(loadMacros()).toEqual([])
  })
})
