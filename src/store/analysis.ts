import { create } from 'zustand'
import type { AnalysisRecord } from '../stats/analysisComparison'

interface AnalysisState {
  records: AnalysisRecord[]
  activeId: string | null
  selectedIds: string[]
  add: (record: AnalysisRecord) => void
  remove: (id: string) => void
  clear: () => void
  activate: (id: string) => void
  toggleSelected: (id: string) => void
  clearSelection: () => void
}

export const useAnalysisStore = create<AnalysisState>((set) => ({
  records: [],
  activeId: null,
  selectedIds: [],
  add: (record) =>
    set((state) => ({
      records: [record, ...state.records].slice(0, 100),
      activeId: record.id,
      selectedIds: state.selectedIds.includes(record.id) ? state.selectedIds : state.selectedIds,
    })),
  remove: (id) =>
    set((state) => {
      const records = state.records.filter((record) => record.id !== id)
      return {
        records,
        activeId: state.activeId === id ? (records[0]?.id ?? null) : state.activeId,
        selectedIds: state.selectedIds.filter((selectedId) => selectedId !== id),
      }
    }),
  clear: () => set({ records: [], activeId: null, selectedIds: [] }),
  activate: (id) =>
    set((state) => ({
      activeId: state.records.some((record) => record.id === id) ? id : state.activeId,
    })),
  toggleSelected: (id) =>
    set((state) => ({
      selectedIds: state.selectedIds.includes(id)
        ? state.selectedIds.filter((selectedId) => selectedId !== id)
        : [...state.selectedIds, id].slice(-6),
    })),
  clearSelection: () => set({ selectedIds: [] }),
}))
