import type { Data, Settings } from './types'

/** Notisservern. Koden ligger i server/ och körs på Cloudflare. */
export const PUSH_SERVER = 'https://nova-notiser.pelle-2011-26.workers.dev'
const KEY = 'nova-push'

export type PushState = 'on' | 'off' | 'blocked' | 'install' | 'unsupported'
type Snapshot = Pick<Data, 'habits'> & { settings: Settings }

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Enhetens hemliga kod. Den visar för servern vilken enhet det är, utan konto eller e-post. */
function token(): string | null { try { return localStorage.getItem(KEY) } catch { return null } }

export function pushState(): PushState {
  // På iPhone finns push bara när NOVA är öppnad från hemskärmen.
  if (!supported()) return isIos() ? 'install' : 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  return token() && Notification.permission === 'granted' ? 'on' : 'off'
}

/** Det enda som lämnar enheten: vanornas namn, schema, tider och vilka dagar de är gjorda. */
export function pushPayload(d: Snapshot) {
  return {
    lang: d.settings.lang, prefs: d.settings.push,
    timezone: d.settings.timezone === 'auto' ? Intl.DateTimeFormat().resolvedOptions().timeZone : d.settings.timezone,
    habits: d.habits.map(({ id, name, schedule, reminder, createdAt, log }) => ({ id, name, schedule, reminder, createdAt, log: log.slice(-1100) })),
  }
}

async function call(method: string, path: string, body?: object, auth = token()) {
  const r = await fetch(PUSH_SERVER + path, { method, headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })
  if (!r.ok) throw new Error(`push ${r.status}`)
  return r.json()
}

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

async function subscription(): Promise<PushSubscription> {
  const { key } = (await call('GET', '/key')) as { key: string }
  const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription(), want = bytes(key)
  if (old) {
    const has = old.options.applicationServerKey && new Uint8Array(old.options.applicationServerKey)
    if (has && has.length === want.length && has.every((b, i) => b === want[i])) return old
    await old.unsubscribe()
  }
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want })
}

/** Måste anropas från ett klick, annars visar webbläsaren ingen fråga. */
export async function enablePush(d: Snapshot): Promise<PushState> {
  if ((await Notification.requestPermission()) !== 'granted') return pushState()
  const auth = token() ?? btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  await call('PUT', '/device', { sub: (await subscription()).toJSON(), ...pushPayload(d) }, auth)
  localStorage.setItem(KEY, auth)
  return 'on'
}

/** Raderar allt på servern först, så att avstängt alltid betyder borttaget. */
export async function disablePush() {
  if (!token()) return
  await call('DELETE', '/device')
  localStorage.removeItem(KEY)
  await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()
}

export const testPush = () => call('POST', '/test')

export async function syncPush(d: Snapshot) {
  if (pushState() === 'on') await call('PUT', '/device', { sub: (await subscription()).toJSON(), ...pushPayload(d) })
}

export function registerWorker() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('service worker', e))
}
