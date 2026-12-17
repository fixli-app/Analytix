// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitForLocalWrites } from '../coordinatedLocalStorage'
import { clearStorageFailure, reportStorageFailure, storageFailures } from '../localStorageStatus'
import { recoveryStorageValues, useCoordinatedLocalAutosave } from '../useCoordinatedLocalAutosave'

const locks = { request: async (_key: string, callback: () => unknown) => callback() }
Object.defineProperty(navigator, 'locks', { configurable: true, value: locks })
const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => memory.set(key, value),
    removeItem: (key: string) => memory.delete(key),
  },
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  Object.defineProperty(navigator, 'locks', { configurable: true, value: locks })
})

describe('coordinated local autosave', () => {
  it('does not write on mount and protects a stale edit even without a storage event', async () => {
    const key = 'meanstat-autosave-test-conflict'
    localStorage.setItem(key, 'original')
    const { rerender } = renderHook(
      ({ value }) => useCoordinatedLocalAutosave(key, 'original', value),
      { initialProps: { value: 'normalized' } },
    )
    expect(localStorage.getItem(key)).toBe('original')
    localStorage.setItem(key, 'other tab')
    await act(async () => {
      rerender({ value: 'my edit' })
      await waitForLocalWrites()
    })
    expect(localStorage.getItem(key)).toBe('other tab')
    expect(storageFailures()[key]).toContain('Another tab')
    expect(recoveryStorageValues()[key]).toBe('my edit')
  })

  it('retains a failed draft and retries only after safe coordination is available', async () => {
    const key = 'meanstat-autosave-test-retry'
    localStorage.removeItem(key)
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
    const { rerender } = renderHook(({ value }) => useCoordinatedLocalAutosave(key, null, value), {
      initialProps: { value: null as string | null },
    })
    await act(async () => {
      rerender({ value: 'draft' })
      await waitForLocalWrites()
    })
    expect(localStorage.getItem(key)).toBeNull()
    expect(storageFailures()[key]).toBeTruthy()
    expect(recoveryStorageValues()[key]).toBe('draft')

    Object.defineProperty(navigator, 'locks', { configurable: true, value: locks })
    await act(async () => {
      window.dispatchEvent(new Event('meanstat-retry-local-data'))
      await waitForLocalWrites()
    })
    expect(localStorage.getItem(key)).toBe('draft')
    expect(storageFailures()[key]).toBeUndefined()
  })

  it('retries a quota error and removes a value under the same revision check', async () => {
    const key = 'meanstat-autosave-test-quota'
    localStorage.setItem(key, 'old')
    const { rerender } = renderHook(({ value }) => useCoordinatedLocalAutosave(key, 'old', value), {
      initialProps: { value: 'old' as string | null },
    })
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    })
    await act(async () => {
      rerender({ value: 'new' })
      await waitForLocalWrites()
    })
    expect(localStorage.getItem(key)).toBe('old')
    expect(recoveryStorageValues()[key]).toBe('new')
    await act(async () => {
      window.dispatchEvent(new Event('meanstat-retry-local-data'))
      await waitForLocalWrites()
    })
    expect(localStorage.getItem(key)).toBe('new')
    await act(async () => {
      rerender({ value: null })
      await waitForLocalWrites()
    })
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('refuses a recovery backup when any failed entry has no draft snapshot', () => {
    const key = 'meanstat-autosave-test-no-snapshot'
    reportStorageFailure(key, 'No snapshot')
    expect(() => recoveryStorageValues()).toThrow('No recovery snapshot')
    clearStorageFailure(key)
  })
})
