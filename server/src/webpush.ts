/** Web Push med webbläsarens egen kryptering: RFC 8291 (innehåll) och RFC 8292 (VAPID). */
export interface Subscription { endpoint: string; keys: { p256dh: string; auth: string } }
export interface Vapid { publicKey: string; privateJwk: JsonWebKey }

const enc = new TextEncoder()
type Bytes = Uint8Array<ArrayBuffer>
export const b64 = (b: ArrayBuffer | Bytes) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const concat = (...parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let i = 0
  for (const p of parts) { out.set(p, i); i += p.length }
  return out
}

export async function createVapid(): Promise<Vapid> {
  const k = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
  return { publicKey: b64((await crypto.subtle.exportKey('raw', k.publicKey)) as ArrayBuffer), privateJwk: (await crypto.subtle.exportKey('jwk', k.privateKey)) as JsonWebKey }
}

async function hkdf(salt: Bytes, secret: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8))
}

export async function encrypt(sub: Subscription, text: string): Promise<Bytes> {
  const client = unb64(sub.keys.p256dh), auth = unb64(sub.keys.auth), salt = crypto.getRandomValues(new Uint8Array(16))
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
  const mine = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer)
  const theirs = await crypto.subtle.importKey('raw', client, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs } as never, pair.privateKey, 256))
  const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), client, mine), 32)
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, concat(enc.encode(text), new Uint8Array([2]))))
  return concat(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, sealed)
}

export async function authorization(endpoint: string, v: Vapid, subject: string, now = Date.now()) {
  const part = (o: object) => b64(enc.encode(JSON.stringify(o)))
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`
  const key = await crypto.subtle.importKey('jwk', v.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const sign = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head))
  return `vapid t=${head}.${b64(sign)}, k=${v.publicKey}`
}

/** Bara de riktiga pushtjänsterna, så att servern inte kan användas för att anropa andra adresser. */
export function isPushService(endpoint: string) {
  try {
    const u = new URL(endpoint)
    return u.protocol === 'https:' && !u.port && /^(fcm\.googleapis\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w.-]+\.notify\.windows\.com|[\w-]+\.push\.apple\.com)$/.test(u.hostname)
  } catch { return false }
}

export async function send(sub: Subscription, payload: object, v: Vapid, subject: string): Promise<number> {
  const r = await fetch(sub.endpoint, {
    method: 'POST', redirect: 'manual',
    headers: { Authorization: await authorization(sub.endpoint, v, subject), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '7200', Urgency: 'normal' },
    body: await encrypt(sub, JSON.stringify(payload)),
  })
  return r.status
}
