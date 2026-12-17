import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyPendingLocalRestore, cancelPendingLocalRestore } from './utils/localDataBackup'
import { LocalRecoveryScreen } from './components/LocalRecoveryScreen'
import { startOfflineSupport } from './utils/offlineStatus'

const root = createRoot(document.getElementById('root')!)

startOfflineSupport()
root.render(<div role="status">Checking local data…</div>)
void applyPendingLocalRestore()
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((error: unknown) =>
    root.render(
      <LocalRecoveryScreen
        error={error instanceof Error ? error.message : 'Local data recovery failed.'}
        onRetry={async () => {
          await applyPendingLocalRestore()
          root.render(
            <StrictMode>
              <App />
            </StrictMode>,
          )
        }}
        onCancel={async () => {
          await cancelPendingLocalRestore()
          root.render(
            <StrictMode>
              <App />
            </StrictMode>,
          )
        }}
      />,
    ),
  )
