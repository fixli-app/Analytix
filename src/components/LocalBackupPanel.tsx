import { useEffect, useState, type ChangeEvent } from 'react'
import type { WorkbookDocument } from '../store/workbook'
import { waitForLocalWrites } from '../utils/coordinatedLocalStorage'
import {
  createLocalBackup,
  decryptCompleteBackup,
  encryptCompleteBackup,
  localBackupFormat,
  parseLocalBackup,
  stageLocalRestore,
} from '../utils/localDataBackup'
import { storageFailures, useStorageFailures } from '../utils/localStorageStatus'
import { recoveryStorageValues } from '../utils/useCoordinatedLocalAutosave'

interface Props {
  getWorkbook: () => WorkbookDocument
  workbookAvailable: boolean
  onRestoreStart: () => void
  onRestoreFailure: () => void
}

type PersistenceStatus = 'checking' | 'persistent' | 'best-effort' | 'unsupported' | 'error'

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
  const [persistenceStatus, setPersistenceStatus] = useState<PersistenceStatus>('checking')
  const [persistenceBusy, setPersistenceBusy] = useState(false)
  const [exportPassword, setExportPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [encryptedText, setEncryptedText] = useState('')
  const [encryptedName, setEncryptedName] = useState('')
  const [restorePassword, setRestorePassword] = useState('')

  useEffect(() => {
    let active = true
    async function checkPersistence() {
      if (!navigator.storage || typeof navigator.storage.persisted !== 'function') {
        if (active) setPersistenceStatus('unsupported')
        return
      }
      try {
        const persistent = await navigator.storage.persisted()
        if (active) setPersistenceStatus(persistent ? 'persistent' : 'best-effort')
      } catch {
        if (active) setPersistenceStatus('error')
      }
    }
    void checkPersistence()
    return () => {
      active = false
    }
  }, [])

  async function requestPersistence() {
    if (!navigator.storage || typeof navigator.storage.persist !== 'function') {
      setPersistenceStatus('unsupported')
      return
    }
    setPersistenceBusy(true)
    try {
      const persistent = await navigator.storage.persist()
      setPersistenceStatus(persistent ? 'persistent' : 'best-effort')
    } catch {
      setPersistenceStatus('error')
    } finally {
      setPersistenceBusy(false)
    }
  }

  async function exportBackup(encrypted: boolean, recovery = false) {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (encrypted && exportPassword !== confirmPassword)
        throw new Error('Backup passwords do not match.')
      window.dispatchEvent(new Event('meanstat-flush-local-data'))
      await waitForLocalWrites()
      const currentFailures = storageFailures()
      if (!recovery && Object.keys(currentFailures).length)
        throw new Error('Resolve the local storage errors before exporting a backup.')
      if (recovery && !Object.keys(currentFailures).length)
        throw new Error('There are no local storage errors requiring a recovery backup.')
      const overrides = recovery ? recoveryStorageValues() : {}
      const backup = await createLocalBackup(getWorkbook(), localStorage, overrides)
      const contents = encrypted ? await encryptCompleteBackup(backup, exportPassword) : backup
      const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
      const anchor = document.createElement('a')
      anchor.href = url
      const prefix = recovery
        ? 'meanstat-recovery-backup'
        : encrypted
          ? 'meanstat-encrypted-backup'
          : 'meanstat-local-backup'
      anchor.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.json`
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportPassword('')
      setConfirmPassword('')
      setMessage(
        recovery
          ? 'Recovery backup downloaded. It contains this tab’s available unsaved data instead of the saved values for the affected entries.'
          : encrypted
            ? 'Encrypted complete backup downloaded. Keep your password safe; it cannot be recovered.'
            : 'Complete backup downloaded as an unencrypted file. Store it somewhere private and safe.',
      )
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Backup could not be created.')
    } finally {
      setBusy(false)
    }
  }

  async function previewBackup(text: string, name: string) {
    const data = await parseLocalBackup(text)
    setBackupText(text)
    setPreview(
      `${name} · ${new Date(data.createdAt).toLocaleString()} · ${data.workbook.sheets.length} worksheets · ${Object.keys(data.storage).length} saved MeanStat data entries`,
    )
  }

  async function selectBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    setBackupText('')
    setEncryptedText('')
    setEncryptedName('')
    setRestorePassword('')
    setPreview('')
    setError('')
    setMessage('')
    if (!file) return
    setBusy(true)
    try {
      const text = await file.text()
      if (localBackupFormat(text) === 'encrypted') {
        setEncryptedText(text)
        setEncryptedName(file.name)
      } else {
        await previewBackup(text, file.name)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Backup could not be read.')
    } finally {
      setBusy(false)
    }
  }

  async function unlockBackup() {
    setError('')
    setBusy(true)
    try {
      const text = await decryptCompleteBackup(encryptedText, restorePassword)
      await previewBackup(text, encryptedName)
      setEncryptedText('')
      setEncryptedName('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Backup could not be unlocked.')
    } finally {
      setRestorePassword('')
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
    try {
      await waitForLocalWrites()
      onRestoreStart()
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
        <section className="local-backup-status-note" aria-labelledby="local-persistence-title">
          <h3 id="local-persistence-title">Browser storage protection</h3>
          <p role="status" aria-live="polite">
            {persistenceStatus === 'checking' && 'Checking browser storage protection…'}
            {persistenceStatus === 'persistent' &&
              'Persistent storage is enabled for this site. The browser should not automatically evict this data under storage pressure.'}
            {persistenceStatus === 'best-effort' &&
              'Persistent storage is not enabled. The browser may automatically evict this site’s data under storage pressure.'}
            {persistenceStatus === 'unsupported' &&
              'This browser cannot report or request persistent storage here. Automatic eviction protection is unknown.'}
            {persistenceStatus === 'error' &&
              'Could not check or request persistent storage. Protection is unknown; try again or check browser settings.'}
          </p>
          <p>
            This does not prevent manual clearing, device failure or data loss. Keep a separate
            complete backup.
          </p>
          {(persistenceStatus === 'best-effort' || persistenceStatus === 'error') && (
            <button
              type="button"
              onClick={() => void requestPersistence()}
              disabled={persistenceBusy}
            >
              {persistenceBusy ? 'Requesting protection…' : 'Request persistent storage'}
            </button>
          )}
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
              other sites, downloaded files, active macro recordings or temporary undo history. Stop
              editing and close other MeanStat tabs while exporting: the backup is not an atomic
              snapshot across tabs.
            </p>
          </section>
        </div>
        <aside className="local-backup-security" role="note">
          <strong>The standard backup is not encrypted or password-protected.</strong>
          <p>
            Anyone with access to the file can read it. The integrity check can detect accidental
            changes; it does not encrypt the contents. Keep the file somewhere private and safe.
          </p>
          <p>
            Alternatively, download an encrypted backup using a strong password. A lost password
            cannot be recovered. Restoring decrypts its contents on this device and temporarily
            stages them in browser storage, which is not encrypted by MeanStat.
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
      {Object.keys(failures).length > 0 && (
        <section>
          <p>
            A recovery backup uses this tab’s unsaved versions for affected entries, not changes
            from other tabs. It cannot be created if any error lacks a recovery snapshot. Export
            recordings separately. Review and retain both versions before restoring.
          </p>
          <p>
            To retry a dashboard model save, return to the workspace first. Other tools have their
            own retry or recovery controls.
          </p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('meanstat-retry-local-data'))}
          >
            Retry analysis, dashboard and project-name saves
          </button>
          <button
            type="button"
            onClick={() => void exportBackup(false, true)}
            disabled={busy || !workbookAvailable}
          >
            Download unencrypted recovery backup (.json)
          </button>
          <button
            type="button"
            onClick={() => void exportBackup(true, true)}
            disabled={busy || !workbookAvailable}
          >
            Download encrypted recovery backup (.json)
          </button>
        </section>
      )}
      <button
        type="button"
        onClick={() => void exportBackup(false)}
        disabled={busy || !workbookAvailable}
      >
        Download complete backup (.json)
      </button>
      <label>
        <span>Encryption password (at least 12 characters)</span>
        <input
          type="password"
          autoComplete="new-password"
          value={exportPassword}
          onChange={(event) => setExportPassword(event.target.value)}
          disabled={busy}
        />
      </label>
      <label>
        <span>Confirm encryption password</span>
        <input
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          disabled={busy}
        />
      </label>
      <button
        type="button"
        onClick={() => void exportBackup(true)}
        disabled={busy || !workbookAvailable}
      >
        Download encrypted complete backup (.json)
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
      {encryptedText && (
        <>
          <p>Encrypted backup selected: {encryptedName}. Enter its password to preview it.</p>
          <label>
            <span>Backup password</span>
            <input
              type="password"
              autoComplete="off"
              value={restorePassword}
              onChange={(event) => setRestorePassword(event.target.value)}
              disabled={busy}
            />
          </label>
          <button type="button" onClick={() => void unlockBackup()} disabled={busy}>
            Unlock backup
          </button>
        </>
      )}
      {preview && <p role="status">{preview}</p>}
      <button type="button" onClick={() => void restoreBackup()} disabled={busy || !backupText}>
        Restore complete local backup
      </button>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </fieldset>
  )
}
