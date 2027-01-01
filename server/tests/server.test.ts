import { createRequire } from 'node:module'
import { createECDH, createPublicKey, randomBytes, verify } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { decide, isQuiet, type Device, type PushHabit } from '../src/decide'
import { handle, parseDevice, run, type Env } from '../src/index'
import { write, type Kind, type Tone } from '../src/messages'
import { authorization, b64, createVapid, encrypt, isPushService } from '../src/webpush'

const ece = createRequire(import.meta.url)('http_ece')
const at = (s: string) => Date.parse(s + '+01:00')
const habit = (x: Partial<PushHabit> = {}): PushHabit => ({ id: 'a', name: 'Läsa', schedule: { type: 'daily' }, reminder: null, createdAt: at('2026-12-01T12:00'), log: [], ...x })
const device = (habits: PushHabit[], prefs = {}): Device => ({ lang: 'sv', timezone: 'Europe/Stockholm', habits, prefs: { tone: 'cheer', time: '18:00', from: '08:00', to: '22:00', max: 3, streak: true, milestones: true, comeback: true, ...prefs } })
const days = (to: number, n: number) => Array.from({ length: n }, (_, i) => `2027-01-${String(to - n + 1 + i).padStart(2, '0')}`)
const today = at('2027-01-20T07:00')

describe('vilken notis som skickas', () => {
  it('påminner på rätt tid och bara en gång', () => {
    const d = device([habit()])
    expect(decide(d, [], today, at('2027-01-20T17:59'))).toBeNull()
    const m = decide(d, [], today, at('2027-01-20T18:03'))!
    expect(m.key).toBe('habit:a:2027-01-20')
    expect(m.title + m.body).toContain('Läsa')
    expect(decide(d, [m], today, at('2027-01-20T18:08'))).toBeNull()
    expect(decide(d, [], today, at('2027-01-20T19:00'))).toBeNull()
  })
  it('följer vanans egen tid, schema och användarens tidszon', () => {
    const d = device([habit({ reminder: '07:30', schedule: { type: 'custom', days: [2] } })], { from: '06:00' })
    expect(decide(d, [], today, at('2027-01-20T07:31'))).not.toBeNull()
    expect(decide(d, [], today, at('2027-01-21T07:31'))).toBeNull()
    expect(decide({ ...d, timezone: 'America/New_York' }, [], today, at('2027-01-20T07:31'))).toBeNull()
  })
  it('är tyst när vanan är gjord eller veckomålet är nått', () => {
    expect(decide(device([habit({ log: ['2027-01-20'] })]), [], today, at('2027-01-20T18:03'))).toBeNull()
    expect(decide(device([habit({ schedule: { type: 'weekly', times: 2 }, log: ['2027-01-18', '2027-01-19'] })]), [], today, at('2027-01-20T18:03'))).toBeNull()
  })
  it('slår ihop flera vanor till en notis', () => {
    const m = decide(device([habit(), habit({ id: 'b', name: 'Springa' })]), [], today, at('2027-01-20T18:03'))!
    expect(m.also).toEqual(['habit:b:2027-01-20'])
  })
  it('räddar den längsta sviten på kvällen', () => {
    const d = device([habit({ log: days(19, 3) }), habit({ id: 'b', name: 'Springa', log: days(19, 12) })])
    const m = decide(d, [], today, at('2027-01-20T20:31'))!
    expect(m.key).toBe('streak:2027-01-20')
    expect(m.title + m.body).toMatch(/12/)
    expect(decide(device([habit({ log: days(18, 12) })]), [], today, at('2027-01-20T20:31'))).toBeNull()
    expect(decide(device([habit({ log: days(19, 5) })], { to: '20:00' }), [], today, at('2027-01-20T19:05'))!.key).toBe('streak:2027-01-20')
  })
  it('firar milstolpar morgonen efter', () => {
    const m = decide(device([habit({ log: days(19, 7) })]), [], today, at('2027-01-20T09:02'))!
    expect(m.key).toMatch(/^mile:a:7/)
    expect(decide(device([habit({ log: days(19, 8) })]), [], today, at('2027-01-20T09:02'))).toBeNull()
  })
  it('håller taket per dag och tysta timmar', () => {
    const sent = [{ key: 'x', day: '2027-01-20' }]
    expect(decide(device([habit()], { max: 1 }), sent, today, at('2027-01-20T18:03'))).toBeNull()
    expect(decide(device([habit({ reminder: '23:00' })]), [], today, at('2027-01-20T23:01'))).toBeNull()
    expect(isQuiet(30, '20:00', '02:00')).toBe(false)
    expect(isQuiet(12 * 60, '20:00', '02:00')).toBe(true)
  })
  it('glesar ut när man är borta och slutar efter två veckor', () => {
    const d = device([habit()]), keys = Array.from({ length: 30 }, (_, i) => decide(d, [], at('2027-01-01T12:00'), at('2027-01-01T18:03') + i * 86_400_000)?.key)
    expect(keys.flatMap((k, i) => (k ? [i] : []))).toEqual([0, 1, 2, 3, 7, 14])
  })
})

it('fyller i alla texter i alla toner och språk', () => {
  for (const lang of ['sv', 'en'] as const) for (const tone of ['kind', 'cheer', 'sassy'] as Tone[]) for (const kind of ['reminder', 'many', 'rescue', 'milestone', 'comeback', 'goodbye', 'test'] as Kind[])
    for (let i = 0; i < 12; i++) { const m = write(kind, tone, lang, String(i), { h: 'X', n: 5 }); expect(m.title.length).toBeGreaterThan(1); expect(m.title + m.body).not.toMatch(/[{}]/) }
})

const browser = () => { const e = createECDH('prime256v1'); e.generateKeys(); const auth = randomBytes(16); return { e, auth, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: e.getPublicKey('base64url'), auth: auth.toString('base64url') } } } }
const open = (b: ReturnType<typeof browser>, body: Uint8Array) => JSON.parse(ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: b.e, authSecret: b.auth.toString('base64url') }).toString())

describe('web push', () => {
  it('krypterar så att mottagaren kan läsa', async () => {
    const b = browser()
    expect(open(b, await encrypt(b.sub, '{"title":"Hej å"}'))).toEqual({ title: 'Hej å' })
  })
  it('signerar med serverns nyckel', async () => {
    const v = await createVapid(), h = await authorization('https://web.push.apple.com/abc', v, 'https://x.se')
    const [, head, body, sig] = /t=([\w-]+)\.([\w-]+)\.([\w-]+), k=/.exec(h)!
    const key = createPublicKey({ key: { ...v.privateJwk, d: undefined, key_ops: undefined } as never, format: 'jwk' })
    expect(verify('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url'))).toBe(true)
    expect(JSON.parse(Buffer.from(body, 'base64url').toString()).aud).toBe('https://web.push.apple.com')
  })
  it('godtar bara riktiga pushtjänster', () => {
    for (const ok of ['https://fcm.googleapis.com/a', 'https://web.push.apple.com/a', 'https://wns2-db5p.notify.windows.com/w', 'https://updates.push.services.mozilla.com/a']) expect(isPushService(ok)).toBe(true)
    for (const no of ['http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.evil.se/a', 'https://localhost/a', 'https://evil.se/?fcm.googleapis.com', 'x']) expect(isPushService(no)).toBe(false)
  })
})

describe('servern', () => {
  const makeEnv = (): Env => {
    const db = new DatabaseSync(':memory:')
    const wrap = (sql: string, v: unknown[] = []): never => ({ bind: (...x: unknown[]) => wrap(sql, x), run: async () => db.prepare(sql).run(...(v as never[])), first: async () => db.prepare(sql).get(...(v as never[])) ?? null, all: async () => ({ results: db.prepare(sql).all(...(v as never[])) }) }) as never
    return { DB: { prepare: (sql) => wrap(sql) } }
  }
  const token = 'a'.repeat(43), site = 'https://pelle201126-eng.github.io'
  const call = (env: Env, method: string, path: string, body?: unknown, t = token) => handle(new Request('https://s.dev' + path, { method, headers: { Origin: site, Authorization: `Bearer ${t}` }, body: body === undefined ? undefined : JSON.stringify(body) }), env)
  afterEach(() => vi.unstubAllGlobals())

  it('sparar, skickar, minns och raderar en enhet', async () => {
    const env = makeEnv(), b = browser(), calls: Uint8Array[] = []
    let status = 201
    vi.stubGlobal('fetch', async (_: string, o: { body: Uint8Array }) => { calls.push(o.body); return new Response(null, { status }) })
    const payload = { sub: b.sub, ...device([habit({ createdAt: Date.now() })], { time: '12:00', from: '00:00', to: '23:59' }) }
    expect((await call(env, 'PUT', '/device', payload)).status).toBe(200)
    expect((await call(env, 'POST', '/test')).status).toBe(200)
    expect(open(b, calls[0]).tag).toBe('test')
    expect((await call(env, 'POST', '/test')).status).toBe(429)
    const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(Date.now())
    const noon = [1, 2].map((h) => Date.parse(`${local}T12:02:00+0${h}:00`)).find((t) => new Date(t).toLocaleTimeString('sv-SE', { timeZone: 'Europe/Stockholm' }).startsWith('12'))!
    expect(await run(env, noon)).toBe(1)
    expect(open(b, calls[1])).toMatchObject({ tag: 'habit' })
    expect(await run(env, noon + 300_000)).toBe(0)
    await call(env, 'PUT', '/device', payload)
    expect(await run(env, noon + 300_000)).toBe(0)
    status = 410
    await run(env, noon + 86_400_000)
    expect((await call(env, 'POST', '/test')).status).toBe(404)
    await call(env, 'PUT', '/device', payload)
    await call(env, 'DELETE', '/device', undefined, 'b'.repeat(43))
    expect((await call(env, 'PUT', '/device', payload)).status).toBe(200)
    await call(env, 'DELETE', '/device')
    expect((await call(env, 'POST', '/test')).status).toBe(404)
  })
  it('behåller samma nyckel och släpper bara in NOVA', async () => {
    const env = makeEnv(), key = async () => ((await (await call(env, 'GET', '/key')).json()) as { key: string }).key
    expect(await key()).toBe(await key())
    const other = await handle(new Request('https://s.dev/key', { headers: { Origin: 'https://evil.se' } }), env)
    expect(other.headers.get('Access-Control-Allow-Origin')).toBeNull()
    expect((await call(env, 'PUT', '/device', {}, 'kort')).status).toBe(401)
    expect((await call(env, 'PUT', '/device', { a: 1 })).status).toBe(400)
  })
  it('kastar allt som inte behövs', () => {
    const r = parseDevice({ sub: browser().sub, ...device([{ ...habit(), description: 'hemligt' } as never]), notes: 'hemligt' })!
    expect(JSON.stringify(r)).not.toContain('hemligt')
    expect(b64(new Uint8Array([255, 254]))).toBe('__4')
  })
})
