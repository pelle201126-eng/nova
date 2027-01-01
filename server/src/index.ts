import { decide, type Device, type PushHabit, type Sent } from './decide'
import { write } from './messages'
import { createVapid, isPushService, send, unb64, type Subscription, type Vapid } from './webpush'

interface Statement { bind(...v: unknown[]): Statement; run(): Promise<unknown>; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }> }
export interface Env { DB: { prepare(sql: string): Statement } }
interface Row { id: string; sub: string; data: string; sent: string; seen: number; tested: number }

const SITE = 'https://pelle201126-eng.github.io'
const SUBJECT = SITE + '/nova/'
const MAX_DEVICES = 500
/** Gratisnivån tillåter 50 anrop per körning. */
const MAX_SENDS = 40
const KEEP_DAYS = 60

let ready: Promise<Vapid> | null = null
/** Skapar tabellerna och serverns nyckelpar första gången. Nyckeln lämnar aldrig databasen. */
async function setup(env: Env): Promise<Vapid> {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, sub TEXT NOT NULL, data TEXT NOT NULL, sent TEXT NOT NULL, seen INTEGER NOT NULL, tested INTEGER NOT NULL)').run()
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)').run()
  await env.DB.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(await createVapid())).run()
  return JSON.parse((await env.DB.prepare("SELECT v FROM meta WHERE k = 'vapid'").first<{ v: string }>())!.v) as Vapid
}
const vapid = (env: Env) => (ready ??= setup(env).catch((e) => { ready = null; throw e }))

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isTime = (x: unknown): x is string => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x)
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)

/** Plockar bara ut det servern behöver. Allt annat kastas, och fel form ger null. */
export function parseDevice(raw: unknown): { sub: Subscription; device: Device } | null {
  if (!isObj(raw) || !isObj(raw.sub) || !isObj(raw.sub.keys) || !isObj(raw.prefs) || !Array.isArray(raw.habits)) return null
  const { endpoint, keys } = raw.sub, { p256dh, auth } = keys as Record<string, unknown>, p = raw.prefs
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !isPushService(endpoint) || typeof p256dh !== 'string' || typeof auth !== 'string') return null
  try { if (unb64(p256dh).length !== 65 || unb64(auth).length !== 16) return null } catch { return null }
  if (typeof raw.timezone !== 'string') return null
  try { new Intl.DateTimeFormat('en', { timeZone: raw.timezone }) } catch { return null }
  if (!isTime(p.time) || !isTime(p.from) || !isTime(p.to)) return null
  const habits = raw.habits.slice(0, 50).flatMap((h): PushHabit[] => {
    if (!isObj(h) || typeof h.id !== 'string' || typeof h.name !== 'string' || typeof h.createdAt !== 'number' || !Number.isFinite(h.createdAt) || !isObj(h.schedule) || !Array.isArray(h.log)) return []
    const s = h.schedule
    const schedule = s.type === 'weekly' ? { type: 'weekly' as const, times: Math.max(1, Math.min(7, Number(s.times) || 1)) }
      : s.type === 'custom' && Array.isArray(s.days) ? { type: 'custom' as const, days: s.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6) } : { type: 'daily' as const }
    const log = h.log.filter(isDay).sort().slice(-1100)
    // Högst tre år bakåt, så att en felaktig startdag inte kan göra beräkningen tung.
    return [{ id: h.id.slice(0, 60), name: h.name.slice(0, 80), schedule, reminder: isTime(h.reminder) ? h.reminder : null, createdAt: Math.max(h.createdAt, Date.now() - 1100 * 86_400_000), log: log.filter((d) => Date.parse(d) > Date.now() - 1100 * 86_400_000) }]
  })
  return {
    sub: { endpoint, keys: { p256dh, auth } },
    device: {
      lang: raw.lang === 'en' ? 'en' : 'sv', timezone: raw.timezone, habits,
      prefs: { tone: p.tone === 'kind' || p.tone === 'sassy' ? p.tone : 'cheer', time: p.time, from: p.from, to: p.to, max: Math.max(1, Math.min(5, Math.round(Number(p.max)) || 2)), streak: p.streak !== false, milestones: p.milestones !== false, comeback: p.comeback !== false },
    },
  }
}

const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('')

export async function handle(req: Request, env: Env): Promise<Response> {
  const origin = req.headers.get('Origin') ?? ''
  const allowed = origin === SITE || /^http:\/\/localhost:\d+$/.test(origin)
  const headers: Record<string, string> = { Vary: 'Origin', 'Cache-Control': 'no-store', ...(allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } : {}) }
  const reply = (status: number, body: object = {}) => Response.json(body, { status, headers })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  const path = new URL(req.url).pathname
  if (path === '/key' && req.method === 'GET') return reply(200, { key: (await vapid(env)).publicKey })

  // Enheten hittar på en egen hemlig kod. Databasen har bara kodens hash.
  const token = /^Bearer ([\w-]{32,100})$/.exec(req.headers.get('Authorization') ?? '')?.[1]
  if (!token) return reply(401, { error: 'token' })
  const id = await sha(token), keys = await vapid(env)

  if (path === '/device' && req.method === 'PUT') {
    const text = await req.text()
    if (text.length > 400_000) return reply(413, { error: 'size' })
    let raw: unknown
    try { raw = JSON.parse(text) } catch { return reply(400, { error: 'json' }) }
    const parsed = parseDevice(raw)
    if (!parsed) return reply(400, { error: 'format' })
    const known = await env.DB.prepare('SELECT id FROM devices WHERE id = ?').bind(id).first()
    if (!known && (await env.DB.prepare('SELECT COUNT(*) AS n FROM devices').first<{ n: number }>())!.n >= MAX_DEVICES) return reply(503, { error: 'full' })
    await env.DB.prepare("INSERT INTO devices (id, sub, data, sent, seen, tested) VALUES (?, ?, ?, '[]', ?, 0) ON CONFLICT(id) DO UPDATE SET sub = excluded.sub, data = excluded.data, seen = excluded.seen").bind(id, JSON.stringify(parsed.sub), JSON.stringify(parsed.device), Date.now()).run()
    return reply(200, { ok: true })
  }
  if (path === '/device' && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM devices WHERE id = ?').bind(id).run()
    return reply(200, { ok: true })
  }
  if (path === '/test' && req.method === 'POST') {
    const row = await env.DB.prepare('SELECT * FROM devices WHERE id = ?').bind(id).first<Row>()
    if (!row) return reply(404, { error: 'unknown' })
    if (Date.now() - row.tested < 10_000) return reply(429, { error: 'wait' })
    await env.DB.prepare('UPDATE devices SET tested = ? WHERE id = ?').bind(Date.now(), id).run()
    const d = JSON.parse(row.data) as Device
    const status = await send(JSON.parse(row.sub), { ...write('test', d.prefs.tone, d.lang, 'test'), tag: 'test' }, keys, SUBJECT)
    return status < 300 ? reply(200, { ok: true }) : reply(502, { error: 'push', status })
  }
  return reply(404, { error: 'path' })
}

export async function run(env: Env, now: number) {
  const keys = await vapid(env)
  await env.DB.prepare('DELETE FROM devices WHERE seen < ?').bind(now - KEEP_DAYS * 86_400_000).run()
  const { results } = await env.DB.prepare('SELECT * FROM devices ORDER BY seen DESC').all<Row>()
  let sends = 0
  for (const row of results) {
    if (sends >= MAX_SENDS / 2) break
    try {
      const sent = JSON.parse(row.sent) as Sent[], m = decide(JSON.parse(row.data) as Device, sent, row.seen, now)
      if (!m) continue
      sends++
      // Antecknas före utskicket: hellre en missad notis än samma notis var femte minut.
      const log = [...sent, { key: m.key, day: m.day }].slice(-60)
      const covered = (m.also ?? []).map((key) => ({ key, day: '' }))
      await env.DB.prepare('UPDATE devices SET sent = ? WHERE id = ?').bind(JSON.stringify([...log, ...covered].slice(-90)), row.id).run()
      const status = await send(JSON.parse(row.sub), { title: m.title, body: m.body, tag: m.key.split(':')[0] }, keys, SUBJECT)
      if (status === 404 || status === 410) await env.DB.prepare('DELETE FROM devices WHERE id = ?').bind(row.id).run()
      else if (status >= 300) console.error('push', status)
    } catch (e) { console.error('device', e) }
  }
  return sends
}

export default {
  fetch: (req: Request, env: Env) => handle(req, env).catch((e) => { console.error(e); return new Response('{"error":"server"}', { status: 500 }) }),
  scheduled: (_: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) => ctx.waitUntil(run(env, Date.now())),
}
