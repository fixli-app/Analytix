export interface ReportSettings {
  title: string
  subtitle: string
  includeCharts: boolean
  selectedIds: string[] | null
}

export const reportSettingsStorageKey = 'meanstat-report-settings'

export const defaultReportSettings: ReportSettings = {
  title: 'MeanStat analysis report',
  subtitle: 'Analysis summary',
  includeCharts: true,
  selectedIds: null,
}

export function isReportSettings(value: unknown): value is ReportSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.title === 'string' &&
    typeof record.subtitle === 'string' &&
    typeof record.includeCharts === 'boolean' &&
    (record.selectedIds === null ||
      (Array.isArray(record.selectedIds) &&
        record.selectedIds.every((id: unknown) => typeof id === 'string')))
  )
}
