import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Download, Plus, Trash2, X } from 'lucide-react'
import {
  createStickyBoard,
  migrateStickyBoards,
  type StickyBoard,
  type StickyColor,
  type StickyNote,
  type StickyText,
} from '../innovation/stickyBoard'
import type { InnovationIdea } from '../innovation/innovationPortfolio'
import {
  portfolioStorageKey as portfolioKey,
  runPortfolioOperation,
  updatePortfolioStorage,
} from '../innovation/portfolioStorage'
import { queueLocalWrite, updateLocalStorage } from '../utils/coordinatedLocalStorage'
import {
  clearStorageFailure,
  isStorageProtected,
  protectStorageKey,
  reportStorageFailure,
} from '../utils/localStorageStatus'

interface StickyBoardDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const storageKey = 'meanstat-stickyboards-v1'

class StickyboardConflictError extends Error {}

interface BoardHistory {
  boards: StickyBoard[]
  past: StickyBoard[][]
  future: StickyBoard[][]
}

type BoardItem = StickyNote | StickyText
type ItemGeometry = Partial<Pick<BoardItem, 'x' | 'y' | 'width' | 'height' | 'z'>>

function boardItems(board: StickyBoard): BoardItem[] {
  return [...board.notes, ...board.texts]
}

function updateGeometry(board: StickyBoard, updates: Map<string, ItemGeometry>): StickyBoard {
  return {
    ...board,
    notes: board.notes.map((item) => ({ ...item, ...updates.get(item.id) })),
    texts: board.texts.map((item) => ({ ...item, ...updates.get(item.id) })),
  }
}

export function StickyBoardDialog({ open, onOpenChange }: StickyBoardDialogProps) {
  const [history, setHistory] = useState<BoardHistory>({ boards: [], past: [], future: [] })
  const { boards } = history
  const [activeBoardId, setActiveBoardId] = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [text, setText] = useState('')
  const [category, setCategory] = useState('Ideas')
  const [color, setColor] = useState<StickyColor>('yellow')
  const [selected, setSelected] = useState<string[]>([])
  const [editingNote, setEditingNote] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [canvasText, setCanvasText] = useState('')
  const [textStyle, setTextStyle] = useState<StickyText['style']>('heading')
  const [fontSize, setFontSize] = useState(30)
  const [editingText, setEditingText] = useState<string | null>(null)
  const [textDraft, setTextDraft] = useState('')
  const [draftStyle, setDraftStyle] = useState<StickyText['style']>('heading')
  const [draftSize, setDraftSize] = useState(30)
  const [query, setQuery] = useState('')
  const [template, setTemplate] = useState('blank')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [transferError, setTransferError] = useState('')
  const [importError, setImportError] = useState('')
  const [conflict, setConflict] = useState(false)
  const storedBoards = useRef<string | null>(null)
  const initialBoardsSave = useRef(true)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      storedBoards.current = raw
      const saved = raw === null ? [] : migrateStickyBoards(JSON.parse(raw) as unknown)
      const initial = saved.length ? saved : [createStickyBoard()]
      setHistory({ boards: initial, past: [], future: [] })
      setActiveBoardId(initial[0].id)
    } catch {
      setError('Could not read Stickyboard data. The original data was not overwritten.')
      reportStorageFailure(
        storageKey,
        'Could not read Stickyboard data. Existing data was not overwritten.',
      )
    }
  }, [])

  const protectChangedBoards = useCallback((unsupported = false) => {
    const message = unsupported
      ? 'This browser cannot safely coordinate Stickyboard writes. Export all boards before reloading; the saved version was not overwritten.'
      : 'Stickyboard changed in another tab. Export all boards before reloading; the saved version was not overwritten.'
    setConflict(true)
    setError(message)
    reportStorageFailure(storageKey, message)
    protectStorageKey(storageKey, message)
  }, [])

  const saveBoards = useCallback(
    (current: StickyBoard[]) => {
      const next = JSON.stringify(current)
      queueLocalWrite(
        async () => {
          if (isStorageProtected(storageKey)) return
          const written = await updateLocalStorage(storageKey, (previous) => {
            if (previous !== storedBoards.current) throw new StickyboardConflictError()
            return { next, result: undefined }
          })
          storedBoards.current = written.next
          setError('')
          clearStorageFailure(storageKey)
        },
        (reason) => {
          if (isStorageProtected(storageKey)) return
          if (reason instanceof StickyboardConflictError) {
            protectChangedBoards()
          } else if (!navigator.locks || typeof navigator.locks.request !== 'function') {
            protectChangedBoards(true)
          } else {
            setError(
              'Could not save Stickyboard. Your changes may be lost when you close the page.',
            )
            reportStorageFailure(
              storageKey,
              'Could not save Stickyboard. Your changes may be lost.',
            )
          }
        },
      )
    },
    [protectChangedBoards],
  )

  useEffect(() => {
    if (!boards.length) return
    if (initialBoardsSave.current) {
      initialBoardsSave.current = false
      return
    }
    saveBoards(boards)
  }, [boards, saveBoards])

  useEffect(() => {
    function receiveStorageChange(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null))
        return
      try {
        if (localStorage.getItem(storageKey) !== storedBoards.current) protectChangedBoards()
      } catch {
        protectChangedBoards()
      }
    }
    window.addEventListener('storage', receiveStorageChange)
    return () => window.removeEventListener('storage', receiveStorageChange)
  }, [protectChangedBoards])

  const activeBoard = boards.find((board) => board.id === activeBoardId) ?? boards[0]
  const selectedText =
    selected.length === 1 ? activeBoard?.texts.find((item) => item.id === selected[0]) : undefined

  function changeBoards(change: (current: StickyBoard[]) => StickyBoard[], record = true) {
    setHistory((current) => {
      const next = change(current.boards)
      if (next === current.boards) return current
      return {
        boards: next,
        past: record ? [...current.past.slice(-49), current.boards] : current.past,
        future: record ? [] : current.future,
      }
    })
  }

  function changeActiveBoard(change: (board: StickyBoard) => StickyBoard, record = true) {
    if (!activeBoard) return
    changeBoards(
      (current) =>
        current.map((board) =>
          board.id === activeBoard.id
            ? { ...change(board), updatedAt: new Date().toISOString() }
            : board,
        ),
      record,
    )
  }

  function undo() {
    setHistory((current) => {
      const previous = current.past.at(-1)
      return previous
        ? {
            boards: previous,
            past: current.past.slice(0, -1),
            future: [current.boards, ...current.future],
          }
        : current
    })
    setSelected([])
    setEditingNote(null)
    setEditingText(null)
  }

  function redo() {
    setHistory((current) => {
      const next = current.future[0]
      return next
        ? { boards: next, past: [...current.past, current.boards], future: current.future.slice(1) }
        : current
    })
    setSelected([])
    setEditingNote(null)
    setEditingText(null)
  }

  function addBoard() {
    const board = createStickyBoard(`Workshop ${boards.length + 1}`)
    const prompts =
      template === 'swot'
        ? ['Strengths', 'Weaknesses', 'Opportunities', 'Threats']
        : template === 'retro'
          ? ['What went well?', 'What can improve?', 'Next actions']
          : []
    board.notes = prompts.map((prompt, index) => ({
      id: `sticky-${crypto.randomUUID()}`,
      text: prompt,
      category: 'Workshop',
      color: 'yellow',
      x: 24 + index * 238,
      y: 24,
      width: 220,
      height: 150,
      z: index + 1,
      votes: 0,
    }))
    changeBoards((current) => [...current, board])
    setActiveBoardId(board.id)
    setEditingTitle(false)
    setEditingNote(null)
    setEditingText(null)
    setSelected([])
  }

  function renameBoard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = titleDraft.trim()
    if (!activeBoard || !title) return
    changeActiveBoard((board) => ({ ...board, title }))
    setEditingTitle(false)
  }

  function submitNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeBoard || !text.trim()) return
    const index = activeBoard.notes.length
    const note: StickyNote = {
      id: `sticky-${crypto.randomUUID()}`,
      text: text.trim(),
      color,
      category: category.trim() || 'Uncategorized',
      x: 24 + (index % 4) * 238,
      y: 24 + (index % 5) * 168,
      votes: 0,
      width: 220,
      height: 150,
      z: Math.max(0, ...boardItems(activeBoard).map((item) => item.z)) + 1,
    }
    changeActiveBoard((board) => ({ ...board, notes: [...board.notes, note] }))
    setText('')
  }

  function submitCanvasText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeBoard || !canvasText.trim()) return
    const item: StickyText = {
      id: `text-${crypto.randomUUID()}`,
      text: canvasText.trim(),
      style: textStyle,
      fontSize,
      x: 24,
      y: 24,
      width: 300,
      height: 80,
      z: Math.max(0, ...boardItems(activeBoard).map((entry) => entry.z)) + 1,
    }
    changeActiveBoard((board) => ({ ...board, texts: [...board.texts, item] }))
    setCanvasText('')
    setSelected([item.id])
  }

  function vote(noteId: string) {
    changeActiveBoard((board) => ({
      ...board,
      notes: board.notes.map((note) =>
        note.id === noteId ? { ...note, votes: note.votes + 1 } : note,
      ),
    }))
  }

  function removeNotes(ids: string[]) {
    changeActiveBoard((board) => ({
      ...board,
      notes: board.notes.filter((note) => !ids.includes(note.id)),
      texts: board.texts.filter((item) => !ids.includes(item.id)),
    }))
    setSelected((current) => current.filter((id) => !ids.includes(id)))
    if (editingNote && ids.includes(editingNote)) setEditingNote(null)
    if (editingText && ids.includes(editingText)) setEditingText(null)
  }

  function reorderSelection(toFront: boolean) {
    changeActiveBoard((board) => {
      const sorted = boardItems(board).sort((a, b) => a.z - b.z)
      const selectedNotes = sorted.filter((note) => selected.includes(note.id))
      const otherNotes = sorted.filter((note) => !selected.includes(note.id))
      const ordered = toFront
        ? [...otherNotes, ...selectedNotes]
        : [...selectedNotes, ...otherNotes]
      const layers = new Map(ordered.map((item, index) => [item.id, { z: index + 1 }]))
      return updateGeometry(board, layers)
    })
  }

  function moveSelection(dx: number, dy: number) {
    changeActiveBoard((board) => {
      const moving = boardItems(board).filter((note) => selected.includes(note.id))
      if (!moving.length) return board
      const offsetX = Math.max(-Math.min(...moving.map((note) => note.x)), dx)
      const offsetY = Math.max(-Math.min(...moving.map((note) => note.y)), dy)
      return updateGeometry(
        board,
        new Map(moving.map((item) => [item.id, { x: item.x + offsetX, y: item.y + offsetY }])),
      )
    })
  }

  function editNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingNote || !noteDraft.trim()) return
    changeActiveBoard((board) => ({
      ...board,
      notes: board.notes.map((note) =>
        note.id === editingNote ? { ...note, text: noteDraft.trim() } : note,
      ),
    }))
    setEditingNote(null)
  }

  function editCanvasText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingText || !textDraft.trim()) return
    changeActiveBoard((board) => ({
      ...board,
      texts: board.texts.map((item) =>
        item.id === editingText
          ? { ...item, text: textDraft.trim(), style: draftStyle, fontSize: draftSize }
          : item,
      ),
    }))
    setEditingText(null)
  }

  function startMove(event: ReactPointerEvent, note: BoardItem) {
    if (event.button !== 0 || !activeBoard) return
    event.preventDefault()
    event.stopPropagation()
    const moving = selected.includes(note.id)
      ? boardItems(activeBoard).filter((item) => selected.includes(item.id))
      : [note]
    if (!selected.includes(note.id)) setSelected([note.id])
    changeActiveBoard((board) => {
      let nextZ = Math.max(0, ...boardItems(board).map((item) => item.z))
      const layers = new Map(
        [...moving].sort((a, b) => a.z - b.z).map((item) => [item.id, { z: ++nextZ }]),
      )
      return updateGeometry(board, layers)
    })
    const startX = event.clientX
    const startY = event.clientY
    const move = (pointerEvent: PointerEvent) => {
      const dx = Math.max(-Math.min(...moving.map((item) => item.x)), pointerEvent.clientX - startX)
      const dy = Math.max(-Math.min(...moving.map((item) => item.y)), pointerEvent.clientY - startY)
      changeActiveBoard(
        (board) =>
          updateGeometry(
            board,
            new Map(moving.map((item) => [item.id, { x: item.x + dx, y: item.y + dy }])),
          ),
        false,
      )
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop, { once: true })
    window.addEventListener('pointercancel', stop, { once: true })
  }

  function startResize(event: ReactPointerEvent, note: BoardItem) {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    changeActiveBoard((board) =>
      updateGeometry(
        board,
        new Map([[note.id, { z: Math.max(0, ...boardItems(board).map((entry) => entry.z)) + 1 }]]),
      ),
    )
    const startX = event.clientX
    const startY = event.clientY
    const originalWidth = note.width
    const originalHeight = note.height
    const move = (pointerEvent: PointerEvent) => {
      const isText = 'style' in note
      const width = Math.max(
        isText ? 80 : 140,
        Math.min(isText ? 1600 : 520, originalWidth + pointerEvent.clientX - startX),
      )
      const height = Math.max(
        isText ? 40 : 90,
        Math.min(isText ? 1000 : 420, originalHeight + pointerEvent.clientY - startY),
      )
      changeActiveBoard(
        (board) => updateGeometry(board, new Map([[note.id, { width, height }]])),
        false,
      )
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop, { once: true })
    window.addEventListener('pointercancel', stop, { once: true })
  }

  function exportBoard() {
    if (!activeBoard) return
    const blob = new Blob([JSON.stringify(activeBoard, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${activeBoard.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.stickyboard.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function exportAllBoards() {
    const blob = new Blob([JSON.stringify(boards, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'meanstat-stickyboards-unsaved.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function importBoards(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    setImportError('')
    if (!file) return
    try {
      const value: unknown = JSON.parse(await file.text())
      const imported = migrateStickyBoards(Array.isArray(value) ? value : [value])
      if (!imported.length) throw new Error('No boards found.')
      const copies = imported.map((board) => ({
        ...board,
        id: `stickyboard-${crypto.randomUUID()}`,
      }))
      changeBoards((current) => [...current, ...copies])
      setActiveBoardId(copies[0].id)
      setSelected([])
      setEditingNote(null)
      setEditingText(null)
      setMessage('Boards added to this tab. Check any local save warnings.')
    } catch {
      setImportError('Could not import boards. Select a valid Stickyboard JSON file.')
    }
  }

  async function promoteNote(note: StickyNote) {
    setMessage('')
    setTransferError('')
    try {
      if (isStorageProtected(portfolioKey)) throw new Error('Portfolio data is protected.')
      const now = new Date().toISOString()
      const idea: InnovationIdea = {
        id: `idea-${crypto.randomUUID()}`,
        title: note.text,
        description: `Promoted from stickyboard: ${activeBoard?.title ?? ''}`,
        category: 'Whiteboard',
        impact: 70,
        feasibility: 70,
        strategicFit: 70,
        confidence: 50,
        owner: '',
        team: '',
        campaign: '',
        budget: 0,
        expectedValue: 0,
        risk: 35,
        votes: note.votes,
        comments: 0,
        stage: 'Discover',
        createdAt: now,
        updatedAt: now,
      }
      await runPortfolioOperation(async () => {
        const written = await updatePortfolioStorage((previous) => {
          const value: unknown = JSON.parse(previous ?? '{}')
          if (!value || typeof value !== 'object' || Array.isArray(value))
            throw new Error('Invalid portfolio')
          const saved = value as Record<string, unknown>
          if (saved.ideas !== undefined && !Array.isArray(saved.ideas))
            throw new Error('Invalid portfolio ideas')
          saved.ideas = [...(Array.isArray(saved.ideas) ? saved.ideas : []), idea]
          return { next: JSON.stringify(saved), result: idea }
        })
        window.dispatchEvent(new CustomEvent('meanstat-portfolio-idea-added', { detail: written }))
      })
      setMessage('Idea saved to the local innovation portfolio.')
      clearStorageFailure(portfolioKey)
    } catch {
      setTransferError('Could not transfer the idea. Check local storage and portfolio data.')
      reportStorageFailure(portfolioKey, 'Could not transfer the idea to the local portfolio.')
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setEditingTitle(false)
        onOpenChange(nextOpen)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content stickyboard-dialog">
          <div className="stickyboard-header">
            <div>
              <span>LOCAL WORKSHOP</span>
              <Dialog.Title>{activeBoard?.title ?? 'Stickyboard'}</Dialog.Title>
              <Dialog.Description>
                Capture, group, vote and promote local workshop ideas.
              </Dialog.Description>
            </div>
            <div>
              <button type="button" onClick={addBoard} disabled={!boards.length}>
                <Plus size={15} /> New board
              </button>
              <button type="button" onClick={exportBoard}>
                <Download size={15} /> Export
              </button>
              <Dialog.Close asChild>
                <button type="button" aria-label="Close Stickyboard">
                  <X size={16} />
                </button>
              </Dialog.Close>
            </div>
          </div>
          {boards.length > 1 && (
            <nav className="stickyboard-tabs" aria-label="Stickyboards">
              {boards.map((board) => (
                <button
                  type="button"
                  key={board.id}
                  className={board.id === activeBoard?.id ? 'active' : ''}
                  onClick={() => {
                    setActiveBoardId(board.id)
                    setEditingTitle(false)
                    setEditingNote(null)
                    setEditingText(null)
                    setSelected([])
                  }}
                >
                  {board.title}
                </button>
              ))}
            </nav>
          )}
          <div className="stickyboard-layout">
            <aside>
              {error && (
                <div>
                  <p role="alert" className="stickyboard-error">
                    {error}
                  </p>
                  {boards.length > 0 && !conflict && (
                    <button type="button" onClick={() => saveBoards(boards)}>
                      Retry saving
                    </button>
                  )}
                  {boards.length > 0 && (
                    <button type="button" onClick={exportAllBoards}>
                      Export all boards (.json)
                    </button>
                  )}
                </div>
              )}
              {importError && (
                <p role="alert" className="stickyboard-error">
                  {importError}
                </p>
              )}
              {transferError && (
                <p role="alert" className="stickyboard-error">
                  {transferError}
                </p>
              )}
              {message && <p role="status">{message}</p>}
              <form className="stickyboard-note-form" onSubmit={submitNote}>
                <label>
                  <span>Sticky text</span>
                  <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Write one idea, insight or risk"
                  />
                </label>
                <button type="submit" disabled={!text.trim()}>
                  <Plus size={15} /> Add sticky
                </button>
                <details>
                  <summary>Category and color</summary>
                  <label>
                    <span>Category</span>
                    <input value={category} onChange={(event) => setCategory(event.target.value)} />
                  </label>
                  <label>
                    <span>Color</span>
                    <select
                      value={color}
                      onChange={(event) => setColor(event.target.value as StickyColor)}
                    >
                      <option value="yellow">Yellow</option>
                      <option value="green">Green</option>
                      <option value="blue">Blue</option>
                      <option value="pink">Pink</option>
                      <option value="violet">Violet</option>
                    </select>
                  </label>
                </details>
              </form>
              <details>
                <summary>Import Stickyboard JSON</summary>
                <label>
                  <span>Add boards from a file</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={(event) => void importBoards(event)}
                    disabled={conflict || !boards.length}
                  />
                </label>
                <p>Imported boards are added as copies; existing boards are kept.</p>
              </details>
              <label className="stickyboard-template">
                <span>New board template</span>
                <select value={template} onChange={(event) => setTemplate(event.target.value)}>
                  <option value="blank">Blank</option>
                  <option value="swot">SWOT prompts</option>
                  <option value="retro">Retrospective prompts</option>
                </select>
              </label>
              <div className="stickyboard-actions">
                <button type="button" onClick={undo} disabled={!history.past.length}>
                  Undo
                </button>
                <button type="button" onClick={redo} disabled={!history.future.length}>
                  Redo
                </button>
              </div>
              {editingTitle ? (
                <form className="stickyboard-rename" onSubmit={renameBoard}>
                  <label>
                    <span>Board title</span>
                    <input
                      value={titleDraft}
                      onChange={(event) => setTitleDraft(event.target.value)}
                    />
                  </label>
                  <button type="submit" disabled={!titleDraft.trim()}>
                    Save title
                  </button>
                  <button type="button" onClick={() => setEditingTitle(false)}>
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  className="stickyboard-rename"
                  type="button"
                  disabled={!activeBoard}
                  onClick={() => {
                    setTitleDraft(activeBoard?.title ?? '')
                    setEditingTitle(true)
                  }}
                >
                  Rename board
                </button>
              )}
              <label className="stickyboard-search">
                <span>Search notes and text</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <div className="stickyboard-selection">
                <span>{selected.length} selected</span>
                <button
                  type="button"
                  disabled={selected.length !== 1}
                  onClick={() => {
                    const note = activeBoard?.notes.find((item) => item.id === selected[0])
                    if (note) {
                      setEditingText(null)
                      setNoteDraft(note.text)
                      setEditingNote(note.id)
                    } else if (selectedText) {
                      setEditingNote(null)
                      setTextDraft(selectedText.text)
                      setDraftStyle(selectedText.style)
                      setDraftSize(selectedText.fontSize)
                      setEditingText(selectedText.id)
                    }
                  }}
                >
                  Edit selected
                </button>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => removeNotes(selected)}
                >
                  Delete selected
                </button>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => reorderSelection(true)}
                >
                  Bring to front
                </button>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => reorderSelection(false)}
                >
                  Send to back
                </button>
              </div>
              {selectedText && (
                <div className="stickyboard-text-size">
                  <label>
                    <span>Text box width</span>
                    <input
                      type="number"
                      min={80}
                      max={1600}
                      value={selectedText.width}
                      onChange={(event) => {
                        const width = event.currentTarget.valueAsNumber
                        if (Number.isFinite(width) && width >= 80 && width <= 1600)
                          changeActiveBoard((board) =>
                            updateGeometry(board, new Map([[selectedText.id, { width }]])),
                          )
                      }}
                    />
                  </label>
                  <label>
                    <span>Text box height</span>
                    <input
                      type="number"
                      min={40}
                      max={1000}
                      value={selectedText.height}
                      onChange={(event) => {
                        const height = event.currentTarget.valueAsNumber
                        if (Number.isFinite(height) && height >= 40 && height <= 1000)
                          changeActiveBoard((board) =>
                            updateGeometry(board, new Map([[selectedText.id, { height }]])),
                          )
                      }}
                    />
                  </label>
                </div>
              )}
              <div className="stickyboard-actions" role="group" aria-label="Move selected items">
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => moveSelection(-10, 0)}
                >
                  Move left
                </button>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => moveSelection(10, 0)}
                >
                  Move right
                </button>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => moveSelection(0, -10)}
                >
                  Move up
                </button>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => moveSelection(0, 10)}
                >
                  Move down
                </button>
              </div>
              {editingNote && (
                <form className="stickyboard-edit" onSubmit={editNote}>
                  <label>
                    <span>Edit sticky text</span>
                    <textarea
                      value={noteDraft}
                      onChange={(event) => setNoteDraft(event.target.value)}
                    />
                  </label>
                  <button type="submit" disabled={!noteDraft.trim()}>
                    Save sticky
                  </button>
                  <button type="button" onClick={() => setEditingNote(null)}>
                    Cancel edit
                  </button>
                </form>
              )}
              {editingText && (
                <form className="stickyboard-edit" onSubmit={editCanvasText}>
                  <label>
                    <span>Edit board text</span>
                    <textarea
                      value={textDraft}
                      onChange={(event) => setTextDraft(event.target.value)}
                    />
                  </label>
                  <label>
                    <span>Edit text style</span>
                    <select
                      value={draftStyle}
                      onChange={(event) => setDraftStyle(event.target.value as StickyText['style'])}
                    >
                      <option value="heading">Heading</option>
                      <option value="text">Text</option>
                    </select>
                  </label>
                  <label>
                    <span>Edit font size</span>
                    <select
                      value={draftSize}
                      onChange={(event) => setDraftSize(Number(event.target.value))}
                    >
                      {[12, 16, 20, 24, 30, 36, 48, 60, 72].map((size) => (
                        <option key={size} value={size}>
                          {size} px
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" disabled={!textDraft.trim()}>
                    Save text
                  </button>
                  <button type="button" onClick={() => setEditingText(null)}>
                    Cancel edit
                  </button>
                </form>
              )}
              <form className="stickyboard-text-form" onSubmit={submitCanvasText}>
                <label>
                  <span>Heading or text</span>
                  <textarea
                    value={canvasText}
                    onChange={(event) => setCanvasText(event.target.value)}
                    placeholder="Add a heading or description"
                  />
                </label>
                <label>
                  <span>Text style</span>
                  <select
                    value={textStyle}
                    onChange={(event) => {
                      const style = event.target.value as StickyText['style']
                      setTextStyle(style)
                      setFontSize(style === 'heading' ? 30 : 16)
                    }}
                  >
                    <option value="heading">Heading</option>
                    <option value="text">Text</option>
                  </select>
                </label>
                <label>
                  <span>Font size</span>
                  <select
                    value={fontSize}
                    onChange={(event) => setFontSize(Number(event.target.value))}
                  >
                    {[12, 16, 20, 24, 30, 36, 48, 60, 72].map((size) => (
                      <option key={size} value={size}>
                        {size} px
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit" disabled={!canvasText.trim()}>
                  <Plus size={15} /> Add text
                </button>
              </form>
            </aside>
            <main className="stickyboard-canvas">
              {activeBoard?.texts
                .filter((item) =>
                  item.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
                )
                .map((item) => (
                  <div
                    key={item.id}
                    className={`stickyboard-text stickyboard-text-${item.style}${selected.includes(item.id) ? ' stickyboard-text-selected' : ''}`}
                    style={{
                      left: item.x,
                      top: item.y,
                      width: item.width,
                      height: item.height,
                      zIndex: item.z,
                      fontSize: item.fontSize,
                    }}
                    onPointerDown={(event) => startMove(event, item)}
                  >
                    <label
                      className="stickyboard-text-select"
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.text}`}
                        checked={selected.includes(item.id)}
                        onChange={(event) =>
                          setSelected((current) =>
                            event.target.checked
                              ? [...current, item.id]
                              : current.filter((id) => id !== item.id),
                          )
                        }
                      />
                    </label>
                    <div className="stickyboard-text-content">{item.text}</div>
                    <button
                      type="button"
                      className="sticky-note-resize"
                      aria-label={`Resize ${item.text}`}
                      title="Resize with arrow keys or drag"
                      onPointerDown={(event) => startResize(event, item)}
                      onKeyDown={(event) => {
                        const offsets: Record<string, [number, number]> = {
                          ArrowLeft: [-10, 0],
                          ArrowRight: [10, 0],
                          ArrowUp: [0, -10],
                          ArrowDown: [0, 10],
                        }
                        const offset = offsets[event.key]
                        if (!offset) return
                        event.preventDefault()
                        changeActiveBoard((board) => {
                          const current = board.texts.find((entry) => entry.id === item.id)
                          if (!current) return board
                          return updateGeometry(
                            board,
                            new Map([
                              [
                                item.id,
                                {
                                  width: Math.max(80, Math.min(1600, current.width + offset[0])),
                                  height: Math.max(40, Math.min(1000, current.height + offset[1])),
                                },
                              ],
                            ]),
                          )
                        })
                      }}
                    />
                  </div>
                ))}
              {activeBoard?.notes
                .filter((note) =>
                  `${note.text} ${note.category}`
                    .toLocaleLowerCase()
                    .includes(query.trim().toLocaleLowerCase()),
                )
                .map((note) => (
                  <article
                    key={note.id}
                    className={`sticky-note sticky-note-${note.color}${selected.includes(note.id) ? ' sticky-note-selected' : ''}`}
                    style={{
                      left: note.x,
                      top: note.y,
                      width: note.width,
                      height: note.height,
                      zIndex: note.z,
                    }}
                    onPointerDown={(event) => startMove(event, note)}
                  >
                    <label
                      className="sticky-note-select"
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select ${note.text}`}
                        checked={selected.includes(note.id)}
                        onChange={(event) =>
                          setSelected((current) =>
                            event.target.checked
                              ? [...current, note.id]
                              : current.filter((id) => id !== note.id),
                          )
                        }
                      />
                    </label>
                    <span className="sticky-note-category">{note.category}</span>
                    <p>{note.text}</p>
                    <footer>
                      <button
                        type="button"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => vote(note.id)}
                      >
                        Vote · {note.votes}
                      </button>
                      <button
                        type="button"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => void promoteNote(note)}
                      >
                        Promote
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${note.text}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => removeNotes([note.id])}
                      >
                        <Trash2 size={13} />
                      </button>
                    </footer>
                    <button
                      type="button"
                      className="sticky-note-resize"
                      aria-label={`Resize ${note.text}`}
                      onPointerDown={(event) => startResize(event, note)}
                    />
                  </article>
                ))}
              {activeBoard && activeBoard.notes.length === 0 && activeBoard.texts.length === 0 && (
                <div className="stickyboard-empty">
                  <strong>Add the first sticky</strong>
                  <small>Use categories to build a useful workshop wall.</small>
                </div>
              )}
            </main>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
