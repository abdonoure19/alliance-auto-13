// Standards-compliant Web Push encryption (RFC 8291 aes128gcm) + VAPID ES256 JWT (RFC 8292)
// implemented purely with Web Crypto API (`crypto.subtle`) for Deno Edge Runtime & Node compatibility.

export interface PushSubscriptionKeys {
  p256dh: string
  auth: string
}

export interface StoredPushSubscription {
  id: string
  user_id: string
  endpoint: string
  keys: PushSubscriptionKeys
}

export interface VapidConfig {
  publicKey: string
  privateKey: string
  subject?: string
}

export interface PushMessagePayload {
  title: string
  body: string
  url?: string
  tag?: string
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buf = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buf).set(bytes)
  return buf
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i])
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function base64UrlDecode(str: string): Uint8Array {
  const padding = '='.repeat((4 - (str.length % 4)) % 4)
  const b64 = (str + padding).replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i)
  }
  return out
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((acc, a) => acc + a.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const a of arrays) {
    out.set(a, offset)
    offset += a.length
  }
  return out
}

async function hmacSha256(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey('raw', toArrayBuffer(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, toArrayBuffer(data))
  return new Uint8Array(sig)
}

async function hkdfSingleBlock(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const prk = await hmacSha256(salt, ikm)
  const okm = await hmacSha256(prk, concatBytes(info, new Uint8Array([1])))
  return okm.slice(0, length)
}

/** Builds a VAPID ES256 JWT Authorization header value (`vapid t=..., k=...`). */
export async function buildVapidAuthHeader(endpoint: string, vapid: VapidConfig, nowSec = Math.floor(Date.now() / 1000)): Promise<string> {
  const aud = new URL(endpoint).origin
  const pubRaw = base64UrlDecode(vapid.publicKey)
  if (pubRaw.length !== 65 || pubRaw[0] !== 4) {
    throw new Error('invalid_vapid_public_key')
  }
  const x = base64UrlEncode(pubRaw.slice(1, 33))
  const y = base64UrlEncode(pubRaw.slice(33, 65))
  const d = vapid.privateKey

  const signingKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )

  const enc = new TextEncoder()
  const header = base64UrlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = base64UrlEncode(
    enc.encode(
      JSON.stringify({
        aud,
        exp: nowSec + 12 * 3600,
        sub: vapid.subject || 'mailto:contact@allianceauto13.dz',
      }),
    ),
  )
  const unsigned = `${header}.${claims}`
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signingKey, enc.encode(unsigned))
  const jwt = `${unsigned}.${base64UrlEncode(new Uint8Array(sig))}`
  return `vapid t=${jwt}, k=${vapid.publicKey}`
}

/** Encrypts UTF-8 payload using RFC 8291 (`aes128gcm`) for Web Push delivery. */
export async function encryptWebPushPayload(keys: PushSubscriptionKeys, payload: PushMessagePayload): Promise<Uint8Array> {
  const uaPublicBytes = base64UrlDecode(keys.p256dh)
  const authSecret = base64UrlDecode(keys.auth)
  if (uaPublicBytes.length !== 65 || authSecret.length < 16) {
    throw new Error('invalid_subscription_keys')
  }

  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(uaPublicBytes),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )

  const asKeyPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey('raw', asKeyPair.publicKey))
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaPublicKey }, asKeyPair.privateKey, 256),
  )

  const enc = new TextEncoder()
  const keyInfo = concatBytes(enc.encode('WebPush: info\0'), uaPublicBytes, asPublicBytes)
  const ikm = await hkdfSingleBlock(authSecret, ecdhSecret, keyInfo, 32)

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const cek = await hkdfSingleBlock(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdfSingleBlock(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)

  const plaintext = concatBytes(enc.encode(JSON.stringify(payload)), new Uint8Array([2]))
  const aesKey = await crypto.subtle.importKey('raw', toArrayBuffer(cek), { name: 'AES-GCM' }, false, ['encrypt'])
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toArrayBuffer(nonce) }, aesKey, toArrayBuffer(plaintext)))

  // aes128gcm content coding header: salt(16) || rs(4, 4096) || idlen(1, 65) || keyid(65)
  const header = new Uint8Array(21 + asPublicBytes.length)
  header.set(salt, 0)
  new DataView(header.buffer).setUint32(16, 4096, false)
  header[20] = asPublicBytes.length
  header.set(asPublicBytes, 21)

  return concatBytes(header, ciphertext)
}

export async function deliverWebPush(
  sub: StoredPushSubscription,
  payload: PushMessagePayload,
  vapid: VapidConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<{ status: number; expired: boolean }> {
  const [authorization, body] = await Promise.all([
    buildVapidAuthHeader(sub.endpoint, vapid),
    encryptWebPushPayload(sub.keys, payload),
  ])

  const res = await fetchImpl(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
      Urgency: 'high',
    },
    body: toArrayBuffer(body),
  })

  return {
    status: res.status,
    expired: res.status === 410 || res.status === 404,
  }
}
