import { describe, expect, it } from 'vitest'
import {
  createStickyBoard,
  groupStickyNotes,
  migrateStickyBoards,
  rankStickyNotes,
  type StickyNote,
} from '../stickyBoard'

const note = (overrides: Partial<StickyNote>): StickyNote => ({
  id: 'note-1',
  text: 'Test idea',
  color: 'yellow',
  category: 'Ideas',
  x: 0,
  y: 0,
  votes: 0,
  width: 220,
  height: 150,
  z: 1,
  ...overrides,
})

describe('sticky board model', () => {
  it('creates an empty local board', () => {
    const board = createStickyBoard('Workshop')
    expect(board.title).toBe('Workshop')
    expect(board.notes).toHaveLength(0)
  })

  it('ranks sticky notes by votes and groups them by category', () => {
    const notes = [
      note({ id: 'a', text: 'A', votes: 2 }),
      note({ id: 'b', text: 'B', votes: 5 }),
      note({ id: 'c', text: 'C', category: 'Risks', votes: 1 }),
    ]
    expect(rankStickyNotes(notes)[0].id).toBe('b')
    expect(Object.keys(groupStickyNotes(notes))).toEqual(['Ideas', 'Risks'])
  })

  it('migrates older notes without losing their content or votes', () => {
    const saved = [
      {
        id: 'board',
        title: 'Old board',
        updatedAt: '2026-01-01',
        notes: [{ id: 'old', text: 'Keep me', category: 'Ideas', color: 'blue', votes: 3 }],
      },
    ]
    const migrated = migrateStickyBoards(saved)
    expect(migrated[0].texts).toEqual([])
    expect(migrated[0].notes[0]).toMatchObject({
      text: 'Keep me',
      votes: 3,
      x: 24,
      y: 24,
      width: 220,
      height: 150,
      z: 1,
    })
    expect(saved[0].notes[0]).not.toHaveProperty('width')
  })

  it('preserves positioned board text and rejects invalid text without discarding it', () => {
    const text = {
      id: 'heading',
      text: 'Workshop heading',
      style: 'heading',
      fontSize: 36,
      x: 120,
      y: 40,
      width: 400,
      height: 90,
      z: 3,
    }
    const saved = [{ id: 'board', title: 'Board', notes: [], texts: [text] }]
    expect(migrateStickyBoards(saved)[0].texts).toEqual([text])
    expect(() =>
      migrateStickyBoards([{ ...saved[0], texts: [{ ...text, fontSize: Infinity }] }]),
    ).toThrow('Invalid stickyboard text')
    expect(() => migrateStickyBoards([{ ...saved[0], texts: [{ ...text, x: -1 }] }])).toThrow(
      'Invalid stickyboard geometry',
    )
    expect(() => migrateStickyBoards([{ ...saved[0], texts: {} }])).toThrow(
      'Invalid stickyboard text',
    )
  })

  it('rejects malformed saved data rather than replacing it', () => {
    expect(() =>
      migrateStickyBoards([{ id: 'board', title: 'Board', notes: [{ id: 'bad' }] }]),
    ).toThrow('Invalid sticky note')
  })
})
