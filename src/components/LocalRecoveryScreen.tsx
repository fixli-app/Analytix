import { useState } from 'react'

interface Props {
  error: string
  onRetry: () => Promise<void>
  onCancel: () => Promise<void>
}

export function LocalRecoveryScreen({ error, onRetry, onCancel }: Props) {
  const [message, setMessage] = useState(error)
  const [busy, setBusy] = useState(false)

  async function recover(cancel: boolean) {
    setBusy(true)
    try {
      await (cancel ? onCancel() : onRetry())
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Recovery failed.')
      setBusy(false)
    }
  }

  return (
    <main style={{ padding: '2rem', maxWidth: '48rem' }}>
      <h1>Local data recovery</h1>
      <p role="alert">{message}</p>
      <p>
        A restore could not be completed. Your recovery data is retained. Free browser storage or
        check permissions, then retry. Cancel restores the previous local data where possible.
      </p>
      <button type="button" disabled={busy} onClick={() => void recover(false)}>
        Retry restore
      </button>{' '}
      <button type="button" disabled={busy} onClick={() => void recover(true)}>
        Cancel restore and recover previous data
      </button>
    </main>
  )
}
