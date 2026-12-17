import { useSyncExternalStore } from 'react'

let failures: Readonly<Record<string, string>> = {}
const listeners = new Set<() => void>()
const protectedKeys = new Set<string>()

function update(key: string, message?: string) {
  if (message === failures[key]) return
  const next = { ...failures }
  if (message) next[key] = message
  else delete next[key]
  failures = next
  listeners.forEach((listener) => listener())
}

export function reportStorageFailure(key: string, message: string): void {
  update(key, message)
}

export function clearStorageFailure(key: string): void {
  if (!protectedKeys.has(key) && key in failures) update(key)
}

export function protectStorageKey(key: string, message: string): void {
  protectedKeys.add(key)
  queueMicrotask(() => reportStorageFailure(key, message))
}

export function isStorageProtected(key: string): boolean {
  return protectedKeys.has(key)
}

export function writeLocalStorage(key: string, value: string): boolean {
  if (protectedKeys.has(key)) return false
  try {
    localStorage.setItem(key, value)
    clearStorageFailure(key)
    return true
  } catch {
    reportStorageFailure(key, `Could not save ${key}. Check browser storage permissions or space.`)
    return false
  }
}

export function removeLocalStorage(key: string): boolean {
  if (protectedKeys.has(key)) return false
  try {
    localStorage.removeItem(key)
    clearStorageFailure(key)
    return true
  } catch {
    reportStorageFailure(
      key,
      `Could not update ${key}. Check browser storage permissions or space.`,
    )
    return false
  }
}

export function storageFailures(): Readonly<Record<string, string>> {
  return failures
}

export function useStorageFailures(): Readonly<Record<string, string>> {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, storageFailures)
}
