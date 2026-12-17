export type StickyColor = 'yellow' | 'green' | 'blue' | 'pink' | 'violet'

export interface StickyNote {
  id: string
  text: string
  color: StickyColor
  category: string
  x: number
  y: number
  votes: number
  width: number
  height: number
  z: number
}

export interface StickyText {
  id: string
  text: string
  style: 'heading' | 'text'
  fontSize: number
  x: number
  y: number
  width: number
  height: number
  z: number
}

export interface StickyBoard {
  id: string
  title: string
  notes: StickyNote[]
  texts: StickyText[]
  updatedAt: string
}

function geometry(value: unknown, fallback: number, min: number): number {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min) {
    throw new Error('Invalid stickyboard geometry')
  }
  return value
}

export function migrateStickyBoards(value: unknown): StickyBoard[] {
  if (!Array.isArray(value)) throw new Error('Invalid stickyboard data')
  return value.map((board: unknown) => {
    if (!board || typeof board !== 'object') throw new Error('Invalid stickyboard')
    const item = board as Record<string, unknown>
    if (
      typeof item.id !== 'string' ||
      typeof item.title !== 'string' ||
      !Array.isArray(item.notes)
    ) {
      throw new Error('Invalid stickyboard')
    }
    const notes = item.notes.map((note: unknown, index: number): StickyNote => {
      if (!note || typeof note !== 'object') throw new Error('Invalid sticky note')
      const saved = note as Record<string, unknown>
      if (
        typeof saved.id !== 'string' ||
        typeof saved.text !== 'string' ||
        typeof saved.category !== 'string' ||
        !['yellow', 'green', 'blue', 'pink', 'violet'].includes(String(saved.color)) ||
        typeof saved.votes !== 'number' ||
        !Number.isFinite(saved.votes)
      ) {
        throw new Error('Invalid sticky note')
      }
      return {
        id: saved.id,
        text: saved.text,
        category: saved.category,
        color: saved.color as StickyColor,
        votes: saved.votes,
        x: geometry(saved.x, 24 + (index % 4) * 238, 0),
        y: geometry(saved.y, 24 + (index % 5) * 168, 0),
        width: geometry(saved.width, 220, 1),
        height: geometry(saved.height, 150, 1),
        z: geometry(saved.z, index + 1, 0),
      }
    })
    if (item.texts !== undefined && !Array.isArray(item.texts)) {
      throw new Error('Invalid stickyboard text')
    }
    const savedTexts: unknown[] = Array.isArray(item.texts) ? item.texts : []
    const texts = savedTexts.map((text: unknown): StickyText => {
      if (!text || typeof text !== 'object') throw new Error('Invalid stickyboard text')
      const saved = text as Record<string, unknown>
      if (
        typeof saved.id !== 'string' ||
        typeof saved.text !== 'string' ||
        (saved.style !== 'heading' && saved.style !== 'text') ||
        typeof saved.fontSize !== 'number' ||
        !Number.isFinite(saved.fontSize) ||
        saved.fontSize < 12 ||
        saved.fontSize > 72
      ) {
        throw new Error('Invalid stickyboard text')
      }
      return {
        id: saved.id,
        text: saved.text,
        style: saved.style,
        fontSize: saved.fontSize,
        x: geometry(saved.x, 24, 0),
        y: geometry(saved.y, 24, 0),
        width: geometry(saved.width, 300, 1),
        height: geometry(saved.height, 80, 1),
        z: geometry(saved.z, 1, 0),
      }
    })
    return {
      id: item.id,
      title: item.title,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      notes,
      texts,
    }
  })
}

export function createStickyBoard(title = 'Untitled stickyboard'): StickyBoard {
  return {
    id: `stickyboard-${crypto.randomUUID()}`,
    title,
    notes: [],
    texts: [],
    updatedAt: new Date().toISOString(),
  }
}

export function rankStickyNotes(notes: readonly StickyNote[]): StickyNote[] {
  return [...notes].sort(
    (left, right) =>
      right.votes - left.votes ||
      left.category.localeCompare(right.category, 'sv') ||
      left.text.localeCompare(right.text, 'sv'),
  )
}

export function groupStickyNotes(notes: readonly StickyNote[]): Record<string, StickyNote[]> {
  const groups: Record<string, StickyNote[]> = {}
  for (const note of notes) {
    const category = note.category.trim() || 'Uncategorized'
    groups[category] ??= []
    groups[category].push(note)
  }
  return groups
}
