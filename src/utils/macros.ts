import { clearStorageFailure, protectStorageKey, reportStorageFailure } from './localStorageStatus'
import { runLocalOperation, updateLocalStorage } from './coordinatedLocalStorage'

export type MacroAction =
  | { type: 'set-cell'; row: number; columnId: string; value: string }
  | { type: 'rename-column'; columnId: string; name: string }
  | { type: 'add-row'; rowIndex?: number }
  | { type: 'add-column'; name: string }
  | { type: 'create-worksheet'; name: string }
  | { type: 'replace-missing'; columnId: string; replacement: string }
  | { type: 'replace-column-values'; columnId: string; values: string[] }
  | { type: 'replace-column-values-batch'; updates: { columnId: string; values: string[] }[] }

export interface MacroRecording {
  id: string
  name: string
  createdAt: string
  actions: MacroAction[]
}

export const macroStorageKey = 'meanstat-macros'

export function isMacroRecording(value: unknown): value is MacroRecording {
  if (!value || typeof value !== 'object') return false
  const macro = value as Record<string, unknown>
  if (
    typeof macro.id !== 'string' ||
    typeof macro.name !== 'string' ||
    typeof macro.createdAt !== 'string' ||
    !Array.isArray(macro.actions)
  )
    return false
  return macro.actions.every((item: unknown) => {
    if (!item || typeof item !== 'object') return false
    const action = item as Record<string, unknown>
    const strings = (values: unknown) =>
      Array.isArray(values) && values.every((v) => typeof v === 'string')
    const index = (value: unknown) =>
      typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    switch (action.type) {
      case 'set-cell':
        return (
          index(action.row) &&
          typeof action.columnId === 'string' &&
          typeof action.value === 'string'
        )
      case 'rename-column':
        return typeof action.columnId === 'string' && typeof action.name === 'string'
      case 'add-row':
        return action.rowIndex === undefined || index(action.rowIndex)
      case 'add-column':
      case 'create-worksheet':
        return typeof action.name === 'string'
      case 'replace-missing':
        return typeof action.columnId === 'string' && typeof action.replacement === 'string'
      case 'replace-column-values':
        return typeof action.columnId === 'string' && strings(action.values)
      case 'replace-column-values-batch':
        return (
          Array.isArray(action.updates) &&
          action.updates.every((update: unknown) => {
            if (!update || typeof update !== 'object') return false
            const entry = update as Record<string, unknown>
            return typeof entry.columnId === 'string' && strings(entry.values)
          })
        )
      default:
        return false
    }
  })
}

function parseMacros(raw: string | null): MacroRecording[] {
  const saved: unknown = JSON.parse(raw ?? '[]')
  if (!Array.isArray(saved)) throw new Error('Invalid macro data.')
  const valid = saved.filter(
    (macro): macro is MacroRecording =>
      Boolean(macro) &&
      typeof macro === 'object' &&
      typeof (macro as MacroRecording).id === 'string' &&
      Array.isArray((macro as MacroRecording).actions),
  )
  if (valid.length !== saved.length) throw new Error('Invalid macro data.')
  return valid
}

export function loadMacros(): MacroRecording[] {
  try {
    return parseMacros(localStorage.getItem(macroStorageKey))
  } catch {
    protectStorageKey(macroStorageKey, 'Could not read macros. Existing data was not overwritten.')
    return []
  }
}

async function updateMacros(update: (macros: MacroRecording[]) => MacroRecording[]) {
  try {
    const written = await runLocalOperation(() =>
      updateLocalStorage(macroStorageKey, (previous) => {
        let current: MacroRecording[]
        try {
          current = parseMacros(previous)
        } catch {
          protectStorageKey(
            macroStorageKey,
            'Could not read macros. Existing data was not overwritten.',
          )
          throw new Error('Invalid macro data.')
        }
        const next = update(current)
        return { next: JSON.stringify(next), result: next }
      }),
    )
    clearStorageFailure(macroStorageKey)
    return written.result
  } catch (reason) {
    reportStorageFailure(macroStorageKey, 'Could not update macros. Keep unsaved work in this tab.')
    throw reason
  }
}

export function addMacro(macro: MacroRecording): Promise<MacroRecording[]> {
  return updateMacros((macros) => {
    if (macros.some((current) => current.id === macro.id))
      throw new Error('A macro with this identifier already exists.')
    return [...macros, macro]
  })
}

export function deleteMacro(id: string): Promise<MacroRecording[]> {
  return updateMacros((macros) => {
    if (!macros.some((macro) => macro.id === id)) throw new Error('The macro no longer exists.')
    return macros.filter((macro) => macro.id !== id)
  })
}
