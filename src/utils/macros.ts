import { protectStorageKey, writeLocalStorage } from './localStorageStatus'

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

export function loadMacros(): MacroRecording[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(macroStorageKey) ?? '[]')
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
  } catch {
    protectStorageKey(macroStorageKey, 'Could not read macros. Existing data was not overwritten.')
    return []
  }
}

export function saveMacros(macros: readonly MacroRecording[]): void {
  if (!writeLocalStorage(macroStorageKey, JSON.stringify(macros))) {
    throw new Error('Could not save macros.')
  }
}
