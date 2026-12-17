import { useOfflineStatus, type OfflineStatus } from '../utils/offlineStatus'

const messages: Record<Exclude<OfflineStatus, 'development'>, { label: string; detail: string }> = {
  preparing: {
    label: 'Preparing offline',
    detail: 'Keep this tab open while offline files are downloaded.',
  },
  ready: {
    label: 'Offline ready',
    detail: 'The app and its local resources are available offline on this device.',
  },
  update: {
    label: 'Offline update ready',
    detail: 'Close all MeanStat tabs and reopen the app to activate the offline update.',
  },
  unavailable: {
    label: 'Offline unavailable',
    detail: 'Reconnect, check browser storage and reopen the app to retry offline setup.',
  },
}

export function OfflineStatus() {
  const status = useOfflineStatus()
  if (status === 'development') return null

  return (
    <details className={`offline-status offline-status-${status}`}>
      <summary>
        <span role="status" aria-label="Offline availability">
          {messages[status].label}
        </span>
      </summary>
      <p className="offline-status-detail">{messages[status].detail}</p>
    </details>
  )
}
