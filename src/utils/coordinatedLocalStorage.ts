import { isStorageProtected } from './localStorageStatus'

let pendingWrites: Promise<void> = Promise.resolve()
let pendingCount = 0

export function queueLocalWrite(
  write: () => Promise<void>,
  onError: (reason: unknown) => void,
): void {
  void runLocalOperation(async () => {
    try {
      await write()
    } catch (reason) {
      onError(reason)
    }
  })
}

export function runLocalOperation<T>(write: () => Promise<T>): Promise<T> {
  pendingCount += 1
  const operation = pendingWrites.then(write)
  pendingWrites = operation.then(
    () => {
      pendingCount -= 1
    },
    () => {
      pendingCount -= 1
    },
  )
  return operation
}

export function hasPendingLocalWrites(): boolean {
  return pendingCount > 0
}

export async function waitForLocalWrites(): Promise<void> {
  await pendingWrites
}

export async function updateLocalStorage<T>(
  key: string,
  update: (previous: string | null) => { next: string; result: T },
): Promise<{ previous: string | null; next: string; result: T }> {
  if (!navigator.locks || typeof navigator.locks.request !== 'function') {
    throw new Error('This browser cannot safely coordinate local writes between tabs.')
  }
  return navigator.locks.request(key, () => {
    if (isStorageProtected(key)) throw new Error('Local data is protected.')
    const previous = localStorage.getItem(key)
    const { next, result } = update(previous)
    localStorage.setItem(key, next)
    return { previous, next, result }
  })
}
