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
    if (!Array.isArray(saved)) return []
    return saved.filter(
      (macro): macro is MacroRecording =>
        Boolean(macro) &&
        typeof macro === 'object' &&
        typeof (macro as MacroRecording).id === 'string' &&
        Array.isArray((macro as MacroRecording).actions),
    )
  } catch {
    return []
  }
}

export function saveMacros(macros: readonly MacroRecording[]): void {
  localStorage.setItem(macroStorageKey, JSON.stringify(macros))
}
