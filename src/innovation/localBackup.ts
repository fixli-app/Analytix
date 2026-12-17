export interface EncryptedLocalBackup {
  version: 1
  cipher: 'AES-GCM'
  kdf: 'PBKDF2-SHA256'
  iterations: number
  salt: string
  iv: string
  ciphertext: string
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value: string): ArrayBuffer {
  const binary = atob(value)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

async function deriveKey(
  password: string,
  salt: ArrayBuffer,
  iterations: number,
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptLocalBackup(
  value: unknown,
  password: string,
): Promise<EncryptedLocalBackup> {
  if (!password) throw new Error('A password is required')
  if (!globalThis.crypto?.subtle) throw new Error('Local encryption is not available')

  const iterations = 250_000
  const saltBytes = crypto.getRandomValues(new Uint8Array(16))
  const ivBytes = crypto.getRandomValues(new Uint8Array(12))
  const salt = saltBytes.buffer.slice(
    saltBytes.byteOffset,
    saltBytes.byteOffset + saltBytes.byteLength,
  ) as ArrayBuffer
  const iv = ivBytes.buffer.slice(
    ivBytes.byteOffset,
    ivBytes.byteOffset + ivBytes.byteLength,
  ) as ArrayBuffer
  const key = await deriveKey(password, salt, iterations)
  const plaintext = new TextEncoder().encode(JSON.stringify(value))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext)

  return {
    version: 1,
    cipher: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: toBase64(saltBytes),
    iv: toBase64(ivBytes),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  }
}

export async function decryptLocalBackup(
  backup: EncryptedLocalBackup,
  password: string,
): Promise<unknown> {
  if (!password) throw new Error('A password is required')
  if (!globalThis.crypto?.subtle) throw new Error('Local encryption is not available')
  if (backup.version !== 1 || backup.cipher !== 'AES-GCM') {
    throw new Error('Unsupported backup format')
  }

  const salt = fromBase64(backup.salt)
  const iv = fromBase64(backup.iv)
  const key = await deriveKey(password, salt, backup.iterations)
  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      fromBase64(backup.ciphertext),
    )
    return JSON.parse(new TextDecoder().decode(decrypted))
  } catch {
    throw new Error('The password is incorrect or the backup is damaged')
  }
}
