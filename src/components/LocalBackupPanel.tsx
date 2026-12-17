import { useState, type ChangeEvent } from 'react'
import type { WorkbookDocument } from '../store/workbook'
import { createLocalBackup, parseLocalBackup, stageLocalRestore } from '../utils/localDataBackup'
import { storageFailures, useStorageFailures } from '../utils/localStorageStatus'

interface Props {
  getWorkbook: () => WorkbookDocument
  workbookAvailable: boolean
  onRestoreStart: () => void
  onRestoreFailure: () => void
}

export function LocalBackupPanel({
  getWorkbook,
  workbookAvailable,
  onRestoreStart,
  onRestoreFailure,
}: Props) {
  const failures = useStorageFailures()
  const [backupText, setBackupText] = useState('')
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function exportBackup() {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      window.dispatchEvent(new Event('meanstat-flush-local-data'))
      if (Object.keys(storageFailures()).length)
        throw new Error('Resolve the local storage errors before exporting a backup.')
      const contents = await createLocalBackup(getWorkbook())
      const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `meanstat-local-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage(
        'Complete backup downloaded as an unencrypted file. Store it somewhere private and safe.',
      )
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Backup could not be created.')
    } finally {
      setBusy(false)
    }
  }

  async function selectBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    setBackupText('')
    setPreview('')
    setError('')
    if (!file) return
    setBusy(true)
    try {
      const text = await file.text()
      const data = await parseLocalBackup(text)
      setBackupText(text)
      setPreview(
        `${file.name} · ${new Date(data.createdAt).toLocaleString()} · ${data.workbook.sheets.length} worksheets · ${Object.keys(data.storage).length} saved MeanStat data entries`,
      )
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Backup could not be read.')
    } finally {
      setBusy(false)
    }
  }

  async function restoreBackup() {
    if (
      !backupText ||
      !window.confirm(
        'Replace the current MeanStat workbook and saved MeanStat tool data for this site with this backup? Close all other MeanStat tabs first. The app will reload.',
      )
    )
      return
    setError('')
    setBusy(true)
    onRestoreStart()
    try {
      await stageLocalRestore(backupText)
      window.location.reload()
    } catch (reason) {
      onRestoreFailure()
      setError(reason instanceof Error ? reason.message : 'Restore could not be started.')
      setBusy(false)
    }
  }

  return (
    <fieldset className="app-setting-group local-backup-panel">
      <legend>Local data and backup</legend>
      <div className="local-backup-guidance">
        <section className="local-backup-status-note" aria-labelledby="local-backup-status-title">
          <h3 id="local-backup-status-title">What does “Workbook saved locally” mean?</h3>
          <p>
            It confirms that the current workbook was saved in this browser. It does not mean you
            downloaded a portable backup. Check any tool-specific save warnings, then download the
            complete backup for all saved MeanStat data.
          </p>
        </section>
        <div className="local-backup-types">
          <section className="local-backup-type" aria-labelledby="project-file-title">
            <h3 id="project-file-title">Project file (.meanstat)</h3>
            <p>
              Contains the workbook only. It does not include analysis history, dashboards, quality
              workspaces or creative tools.
            </p>
          </section>
          <section className="local-backup-type" aria-labelledby="complete-backup-title">
            <h3 id="complete-backup-title">Complete local backup (.json)</h3>
            <p>
              Contains the workbook and MeanStat data saved for this site in this browser, including
              analysis history, dashboards and tool workspaces. It does not contain browser caches,
              other sites, downloaded files or temporary undo history.
            </p>
          </section>
        </div>
        <aside className="local-backup-security" role="note">
          <strong>This backup is not encrypted or password-protected.</strong>
          <p>
            Anyone with access to the file can read it. The integrity check can detect accidental
            changes; it does not encrypt the contents. Keep the file somewhere private and safe.
          </p>
        </aside>
        <section className="local-backup-restore-note" aria-labelledby="restore-safety-title">
          <h3 id="restore-safety-title">Before restoring</h3>
          <p>
            Review the file date and contents below. Restore replaces the current MeanStat data for
            this site and reloads the app. Close other MeanStat tabs first, and keep your backup
            file until you have checked the restored data. Browser storage can be cleared or
            evicted, and offline access is not a backup.
          </p>
        </section>
      </div>
      {!workbookAvailable && (
        <p role="alert">
          The current workbook could not be loaded. Backup export is disabled to avoid creating an
          incomplete file. Restore a known-good backup or resolve the loading error first.
        </p>
      )}
      {Object.values(failures).map((failure) => (
        <p role="alert" key={failure}>
          {failure}
        </p>
      ))}
      <button
        type="button"
        onClick={() => void exportBackup()}
        disabled={busy || !workbookAvailable}
      >
        Download complete backup (.json)
      </button>
      <label>
        <span>Choose complete backup file</span>
        <input
          type="file"
          accept=".json,application/json"
          onChange={(event) => void selectBackup(event)}
          disabled={busy}
        />
      </label>
      {preview && <p role="status">{preview}</p>}
      <button type="button" onClick={() => void restoreBackup()} disabled={busy || !backupText}>
        Restore complete local backup
      </button>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </fieldset>
  )
}
