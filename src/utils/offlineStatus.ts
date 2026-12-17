import { useSyncExternalStore } from 'react'

export type OfflineStatus = 'preparing' | 'ready' | 'update' | 'unavailable' | 'development'

let status: OfflineStatus = import.meta.env.PROD ? 'preparing' : 'development'
let checkVersion = 0
const listeners = new Set<() => void>()

function setStatus(next: OfflineStatus) {
  if (status === next) return
  status = next
  listeners.forEach((listener) => listener())
}

function checkWorker(worker: ServiceWorker): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel()
    let timer = window.setTimeout(() => {
      channel.port1.close()
      resolve(false)
    }, 10_000)
    channel.port1.onmessage = (event: MessageEvent<{ ready?: boolean; checking?: boolean }>) => {
      window.clearTimeout(timer)
      if (event.data?.checking) {
        timer = window.setTimeout(() => {
          channel.port1.close()
          resolve(false)
        }, 180_000)
        return
      }
      channel.port1.close()
      resolve(event.data?.ready === true)
    }
    try {
      worker.postMessage({ type: 'MEANSTAT_CHECK_OFFLINE' }, [channel.port2])
    } catch (error) {
      window.clearTimeout(timer)
      channel.port1.close()
      channel.port2.close()
      reject(error)
    }
  })
}

export function startOfflineSupport() {
  if (!import.meta.env.PROD) return
  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    setStatus('unavailable')
    return
  }

  let registration: ServiceWorkerRegistration | undefined

  const check = async () => {
    const version = ++checkVersion
    if (!registration) return
    if (registration.installing) {
      setStatus('preparing')
      return
    }
    if (registration.waiting) {
      setStatus('update')
      return
    }
    if (!registration.active) {
      setStatus('unavailable')
      return
    }
    setStatus('preparing')
    try {
      const ready = await checkWorker(registration.active)
      if (version === checkVersion) setStatus(ready ? 'ready' : 'unavailable')
    } catch (error) {
      console.error('Offline availability check failed:', error)
      if (version === checkVersion) setStatus('unavailable')
    }
  }

  const observe = (worker: ServiceWorker | null) => {
    if (!worker) return
    worker.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration?.waiting) {
        ++checkVersion
        setStatus('unavailable')
      } else {
        void check()
      }
    })
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => void check())
  window.addEventListener('online', () => void check())
  window.addEventListener('offline', () => void check())
  void navigator.serviceWorker
    .register('/sw.js')
    .then((registered) => {
      registration = registered
      registered.addEventListener('updatefound', () => {
        observe(registered.installing)
        void check()
      })
      observe(registered.installing)
      return check()
    })
    .catch((error: unknown) => {
      console.error('Offline service worker registration failed:', error)
      setStatus('unavailable')
    })
}

export function useOfflineStatus(): OfflineStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => status,
  )
}
