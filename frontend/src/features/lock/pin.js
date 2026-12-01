// PIN hashing for the on-device app lock: PBKDF2-SHA256 with a random salt, so the
// PIN itself is never stored. (A 4-digit PIN is a convenience gate, not strong
// security: the screen also enforces a cooldown after repeated wrong tries.)
const enc = new TextEncoder()
const ITERATIONS = 150_000

const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const fromB64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

export const newSalt = () =>
  toB64(globalThis.crypto.getRandomValues(new Uint8Array(16)))

export const hashPin = async (pin, salt) => {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: fromB64(salt),
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256
  )
  return toB64(bits)
}

export const makePinRecord = async (pin) => {
  const salt = newSalt()
  return { salt, hash: await hashPin(pin, salt) }
}

export const checkPin = async (pin, record) => {
  if (!record) return false
  const hash = await hashPin(pin, record.salt)
  // Compare every character so timing does not reveal where it differs.
  let diff = hash.length ^ record.hash.length
  for (let i = 0; i < hash.length; i++)
    diff |= hash.charCodeAt(i) ^ (record.hash.charCodeAt(i) || 0)
  return diff === 0
}
