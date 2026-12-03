import { beforeEach, describe, expect, it } from 'vitest'
import { loadMacros, saveMacros, type MacroRecording } from '../macros'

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

describe('macro persistence', () => {
  beforeEach(() => localStorage.clear())

  it('saves and loads named macro action sequences', () => {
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

    saveMacros([macro])

    expect(loadMacros()).toEqual([macro])
  })

  it('returns an empty list for malformed saved macros', () => {
    localStorage.setItem('meanstat-macros', '{bad json')
    expect(loadMacros()).toEqual([])
  })
})
