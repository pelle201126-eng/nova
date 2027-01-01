// src/lib/dates.ts
var DAY = 864e5;
var prefs = { timezone: "auto", dateFormat: "long" };
var setDatePrefs = (p) => {
  prefs = p;
};
var zone = () => prefs.timezone === "auto" ? void 0 : prefs.timezone;
var utc = (d) => Date.parse(d + "T00:00:00Z");
var fromUtc = (ms) => new Date(ms).toISOString().slice(0, 10);
function dayOf(ts) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: zone(), year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ts);
  const g = (k) => p.find((x) => x.type === k).value;
  return `${g("year")}-${g("month")}-${g("day")}`;
}
function clock(ts = Date.now()) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: zone(), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ts);
  return `${p.find((x) => x.type === "hour").value}:${p.find((x) => x.type === "minute").value}`;
}
var addDays = (d, n) => fromUtc(utc(d) + n * DAY);
var diffDays = (a, b) => Math.round((utc(a) - utc(b)) / DAY);
var weekday = (d) => (new Date(utc(d)).getUTCDay() + 6) % 7;
var startOfWeek = (d, weekStart = 0) => addDays(d, -((weekday(d) + weekStart) % 7));

// src/lib/habits.ts
function isScheduled(h, d) {
  return h.schedule.type === "custom" ? h.schedule.days.includes(weekday(d)) : true;
}
function habitStart(h) {
  return h.log.reduce((a, b) => b < a ? b : a, dayOf(h.createdAt));
}
var weekCount = (log, monday) => {
  let n = 0;
  for (let i = 0; i < 7; i++) if (log.has(addDays(monday, i))) n++;
  return n;
};
function streaks(h, now) {
  const log = new Set(h.log);
  let run2 = 0, best = 0;
  if (h.schedule.type === "weekly") {
    const last = startOfWeek(now);
    for (let w = startOfWeek(habitStart(h)); w <= last; w = addDays(w, 7)) {
      if (weekCount(log, w) >= h.schedule.times) best = Math.max(best, ++run2);
      else if (w !== last) run2 = 0;
    }
    return { current: run2, best, unit: "week" };
  }
  for (let d = habitStart(h); d <= now; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    if (log.has(d)) best = Math.max(best, ++run2);
    else if (d !== now) run2 = 0;
  }
  return { current: run2, best, unit: "day" };
}

// server/src/messages.ts
var sv = {
  reminder: {
    kind: [["Dags för {h}", "En liten stund räcker."], ["{h}?", "Nu kan vara ett bra tillfälle."], ["En vänlig påminnelse", "{h} står på listan idag."]],
    cheer: [["Nu kör vi: {h}!", "Du är en bock ifrån en bättre dag."], ["{h} väntar på dig!", "Du fixar det här."], ["Redo?", "{h}. Börja innan du hinner tveka."]],
    sassy: [["{h} har frågat efter dig", "Jag sa att du var på väg."], ["Hej. Det är jag igen.", "{h} gör sig inte självt."], ["Jag ser att du har mobilen framme", "Då hinner du med: {h}."]]
  },
  many: {
    kind: [["{n} vanor kvar idag", "Börja med {h}, så löser resten sig."], ["Dags för dina vanor", "{h} är en bra start."]],
    cheer: [["{n} vanor, en vinnare!", "Börja med {h} och kör vidare."], ["Dags att bocka av!", "{h} först. Sedan är du igång."]],
    sassy: [["{n} vanor sitter och väntar", "{h} har redan tittat på klockan två gånger."], ["Dina vanor har bildat kö", "{h} står först."]]
  },
  rescue: {
    kind: [["Din svit är {n} dagar", "{h} idag, så lever den vidare."], ["Du hinner fortfarande", "{h} håller sviten på {n} dagar vid liv."]],
    cheer: [["Rädda sviten!", "{n} dagar i rad med {h}. Du hinner före midnatt!"], ["{n} dagar. Ge inte upp nu!", "Bara {h} kvar."]],
    sassy: [["Din svit på {n} dagar skriver testamente", "{h} före midnatt kan rädda den."], ["{n} dagar. Och så här skulle det sluta?", "{h}. Nu. Jag väntar."]]
  },
  milestone: {
    kind: [["{n} dagar i rad", "Så fint jobbat med {h}."]],
    cheer: [["{n} dagar i rad!", "{h} sitter. Otroligt jobbat!"]],
    sassy: [["{n} dagar i rad?", "{h}. Okej, jag är faktiskt imponerad."]]
  },
  comeback: {
    kind: [["Välkommen tillbaka när du vill", "{h} finns kvar. En dag räcker för att börja om."]],
    cheer: [["Dags för comeback!", "{h} idag, så är du igång igen."]],
    sassy: [["Dina vanor undrar vart du tog vägen", "{h} låtsas som ingenting, men det märks."]]
  },
  goodbye: {
    kind: [["Jag är tyst ett tag nu", "Öppna NOVA när du vill, så börjar påminnelserna igen."]],
    cheer: [["Jag pausar påminnelserna", "Öppna NOVA när du är redo, så kör vi igen!"]],
    sassy: [["De här påminnelserna verkar inte hjälpa", "Jag slutar skicka dem. Du vet var jag finns."]]
  },
  test: {
    kind: [["Notiserna fungerar", "Så här kommer de att se ut."]],
    cheer: [["Notiserna fungerar!", "Nu kör vi!"]],
    sassy: [["Notiserna fungerar", "Nu kommer du inte undan."]]
  }
};
var en2 = {
  reminder: {
    kind: [["Time for {h}", "A few minutes is enough."], ["{h}?", "Now could be a good moment."], ["A friendly reminder", "{h} is on your list today."]],
    cheer: [["Let's go: {h}!", "You are one tick away from a better day."], ["{h} is waiting for you!", "You can do this."], ["Ready?", "{h}. Start before you can hesitate."]],
    sassy: [["{h} has been asking about you", "I said you were on your way."], ["Hi. It is me again.", "{h} will not do itself."], ["I can see you are holding your phone", "So you have time for this: {h}."]]
  },
  many: {
    kind: [["{n} habits left today", "Start with {h} and the rest will follow."], ["Time for your habits", "{h} is a good place to start."]],
    cheer: [["{n} habits, one winner!", "Start with {h} and keep going."], ["Time to tick things off!", "{h} first. Then you are rolling."]],
    sassy: [["{n} habits are sitting here waiting", "{h} has checked the clock twice."], ["Your habits have formed a queue", "{h} is first in line."]]
  },
  rescue: {
    kind: [["Your streak is {n} days", "{h} today keeps it going."], ["There is still time", "{h} keeps your {n} day streak alive."]],
    cheer: [["Save the streak!", "{n} days in a row with {h}. You can make it before midnight!"], ["{n} days. Do not give up now!", "Only {h} left."]],
    sassy: [["Your {n} day streak is writing its will", "{h} before midnight could save it."], ["{n} days. And this is how it ends?", "{h}. Now. I will wait."]]
  },
  milestone: {
    kind: [["{n} days in a row", "Lovely work with {h}."]],
    cheer: [["{n} days in a row!", "{h} is sticking. Amazing work!"]],
    sassy: [["{n} days in a row?", "{h}. Okay, I am actually impressed."]]
  },
  comeback: {
    kind: [["Come back whenever you like", "{h} is still here. One day is enough to start again."]],
    cheer: [["Comeback time!", "{h} today and you are back."]],
    sassy: [["Your habits wonder where you went", "{h} is acting normal, but you can tell."]]
  },
  goodbye: {
    kind: [["I will be quiet for a while", "Open NOVA whenever you like and the reminders start again."]],
    cheer: [["Pausing your reminders", "Open NOVA when you are ready and we go again!"]],
    sassy: [["These reminders do not seem to be working", "I will stop sending them. You know where I am."]]
  },
  test: {
    kind: [["Notifications are working", "This is how they will look."]],
    cheer: [["Notifications are working!", "Let's go!"]],
    sassy: [["Notifications are working", "There is no escape now."]]
  }
};
var hash = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
function write(kind, tone, lang, seed, vars = {}) {
  const list = (lang === "en" ? en2 : sv)[kind][tone];
  const fill = (s) => s.replace(/\{(h|n)\}/g, (_, k) => String(vars[k] ?? ""));
  const [title, body] = list[hash(seed) % list.length];
  return { title: fill(title), body: fill(body) };
}

// server/src/decide.ts
var MILESTONES = [7, 14, 30, 50, 100, 200, 365, 500, 1e3];
var WINDOW = 60;
var min = (t2) => +t2.slice(0, 2) * 60 + +t2.slice(3, 5);
function isQuiet(now, from, to) {
  const a = min(from), b = min(to);
  return a <= b ? now < a || now >= b : now < a && now >= b;
}
function decide(d, sent, lastSeen, ts) {
  setDatePrefs({ timezone: d.timezone, dateFormat: "iso" });
  const day = dayOf(ts), now = min(clock(ts)), p = d.prefs;
  if (isQuiet(now, p.from, p.to)) return null;
  if (sent.filter((s) => s.day === day).length >= p.max) return null;
  const was = (key) => sent.some((s) => s.key === key);
  const at = (t2) => now >= t2 && now < t2 + WINDOW;
  const make = (kind, key, vars = {}) => ({ key, day, ...write(kind, p.tone, d.lang, day + key, vars) });
  const week = startOfWeek(day);
  const left = d.habits.filter((h) => {
    if (h.log.includes(day) || !isScheduled(h, day)) return false;
    return h.schedule.type !== "weekly" || h.log.filter((x) => x >= week && x <= day).length < h.schedule.times;
  });
  const away = diffDays(day, dayOf(lastSeen));
  if (away >= 3) {
    if (!d.habits.length || !p.comeback || !at(min(p.time))) return null;
    const kind = away === 3 || away === 7 ? "comeback" : away === 14 ? "goodbye" : null;
    const key = `away:${dayOf(lastSeen)}:${away}`;
    return kind && !was(key) ? make(kind, key, { h: d.habits[away % d.habits.length].name }) : null;
  }
  if (p.streak) {
    const end = min(p.to) > min(p.from) ? min(p.to) : 24 * 60;
    const rescue = Math.min(20 * 60 + 30, end - 60);
    const best = left.filter((h) => h.schedule.type !== "weekly").map((h) => ({ h, n: streaks(h, day).current })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n)[0];
    if (best && at(rescue) && !was(`streak:${day}`)) return make("rescue", `streak:${day}`, { h: best.h.name, n: best.n });
  }
  const due = left.filter((h) => at(min(h.reminder ?? p.time)) && !was(`habit:${h.id}:${day}`));
  if (due.length) {
    const key = `habit:${due[0].id}:${day}`;
    return due.length === 1 ? make("reminder", key, { h: due[0].name }) : { ...make("many", key, { h: due[0].name, n: due.length }), also: due.slice(1).map((h) => `habit:${h.id}:${day}`) };
  }
  if (p.milestones && at(Math.max(9 * 60, min(p.from) < min(p.to) ? min(p.from) : 0))) {
    const yesterday = addDays(day, -1);
    for (const h of d.habits) {
      if (h.schedule.type === "weekly" || h.log.includes(day) || h.log.at(-1) !== yesterday) continue;
      const n = streaks(h, day).current, key = `mile:${h.id}:${n}:${yesterday}`;
      if (MILESTONES.includes(n) && !was(key)) return make("milestone", key, { h: h.name, n });
    }
  }
  return null;
}

// server/src/webpush.ts
var enc = new TextEncoder();
var b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
var concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
};
async function createVapid() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { publicKey: b64(await crypto.subtle.exportKey("raw", k.publicKey)), privateJwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}
async function encrypt(sub, text) {
  const client = unb64(sub.keys.p256dh), auth = unb64(sub.keys.auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const mine = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const theirs = await crypto.subtle.importKey("raw", client, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: theirs }, pair.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode("WebPush: info\0"), client, mine), 32);
  const key = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, concat(enc.encode(text), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, sealed);
}
async function authorization(endpoint, v, subject, now = Date.now()) {
  const part = (o) => b64(enc.encode(JSON.stringify(o)));
  const head = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1e3) + 12 * 3600, sub: subject })}`;
  const key = await crypto.subtle.importKey("jwk", v.privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sign = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head));
  return `vapid t=${head}.${b64(sign)}, k=${v.publicKey}`;
}
function isPushService(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && /^(fcm\.googleapis\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w.-]+\.notify\.windows\.com|[\w-]+\.push\.apple\.com)$/.test(u.hostname);
  } catch {
    return false;
  }
}
async function send(sub, payload, v, subject) {
  const r = await fetch(sub.endpoint, {
    method: "POST",
    redirect: "manual",
    headers: { Authorization: await authorization(sub.endpoint, v, subject), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "7200", Urgency: "normal" },
    body: await encrypt(sub, JSON.stringify(payload))
  });
  return r.status;
}

// server/src/index.ts
var SITE = "https://pelle201126-eng.github.io";
var SUBJECT = SITE + "/nova/";
var MAX_DEVICES = 500;
var MAX_SENDS = 40;
var KEEP_DAYS = 60;
var ready = null;
async function setup(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, sub TEXT NOT NULL, data TEXT NOT NULL, sent TEXT NOT NULL, seen INTEGER NOT NULL, tested INTEGER NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)").run();
  await env.DB.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(await createVapid())).run();
  return JSON.parse((await env.DB.prepare("SELECT v FROM meta WHERE k = 'vapid'").first()).v);
}
var vapid = (env) => ready ??= setup(env).catch((e) => {
  ready = null;
  throw e;
});
var isObj = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
var isTime = (x) => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
var isDay = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
function parseDevice(raw) {
  if (!isObj(raw) || !isObj(raw.sub) || !isObj(raw.sub.keys) || !isObj(raw.prefs) || !Array.isArray(raw.habits)) return null;
  const { endpoint, keys } = raw.sub, { p256dh, auth } = keys, p = raw.prefs;
  if (typeof endpoint !== "string" || endpoint.length > 1e3 || !isPushService(endpoint) || typeof p256dh !== "string" || typeof auth !== "string") return null;
  try {
    if (unb64(p256dh).length !== 65 || unb64(auth).length !== 16) return null;
  } catch {
    return null;
  }
  if (typeof raw.timezone !== "string") return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: raw.timezone });
  } catch {
    return null;
  }
  if (!isTime(p.time) || !isTime(p.from) || !isTime(p.to)) return null;
  const habits = raw.habits.slice(0, 50).flatMap((h) => {
    if (!isObj(h) || typeof h.id !== "string" || typeof h.name !== "string" || typeof h.createdAt !== "number" || !Number.isFinite(h.createdAt) || !isObj(h.schedule) || !Array.isArray(h.log)) return [];
    const s = h.schedule;
    const schedule = s.type === "weekly" ? { type: "weekly", times: Math.max(1, Math.min(7, Number(s.times) || 1)) } : s.type === "custom" && Array.isArray(s.days) ? { type: "custom", days: s.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) } : { type: "daily" };
    const log = h.log.filter(isDay).sort().slice(-1100);
    return [{ id: h.id.slice(0, 60), name: h.name.slice(0, 80), schedule, reminder: isTime(h.reminder) ? h.reminder : null, createdAt: Math.max(h.createdAt, Date.now() - 1100 * 864e5), log: log.filter((d) => Date.parse(d) > Date.now() - 1100 * 864e5) }];
  });
  return {
    sub: { endpoint, keys: { p256dh, auth } },
    device: {
      lang: raw.lang === "en" ? "en" : "sv",
      timezone: raw.timezone,
      habits,
      prefs: { tone: p.tone === "kind" || p.tone === "sassy" ? p.tone : "cheer", time: p.time, from: p.from, to: p.to, max: Math.max(1, Math.min(5, Math.round(Number(p.max)) || 2)), streak: p.streak !== false, milestones: p.milestones !== false, comeback: p.comeback !== false }
    }
  };
}
var sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function handle(req, env) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = origin === SITE || /^http:\/\/localhost:\d+$/.test(origin);
  const headers = { Vary: "Origin", "Cache-Control": "no-store", ...allowed ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400" } : {} };
  const reply = (status, body = {}) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  const path = new URL(req.url).pathname;
  if (path === "/key" && req.method === "GET") return reply(200, { key: (await vapid(env)).publicKey });
  const token = /^Bearer ([\w-]{32,100})$/.exec(req.headers.get("Authorization") ?? "")?.[1];
  if (!token) return reply(401, { error: "token" });
  const id = await sha(token), keys = await vapid(env);
  if (path === "/device" && req.method === "PUT") {
    const text = await req.text();
    if (text.length > 4e5) return reply(413, { error: "size" });
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      return reply(400, { error: "json" });
    }
    const parsed = parseDevice(raw);
    if (!parsed) return reply(400, { error: "format" });
    const known = await env.DB.prepare("SELECT id FROM devices WHERE id = ?").bind(id).first();
    if (!known && (await env.DB.prepare("SELECT COUNT(*) AS n FROM devices").first()).n >= MAX_DEVICES) return reply(503, { error: "full" });
    await env.DB.prepare("INSERT INTO devices (id, sub, data, sent, seen, tested) VALUES (?, ?, ?, '[]', ?, 0) ON CONFLICT(id) DO UPDATE SET sub = excluded.sub, data = excluded.data, seen = excluded.seen").bind(id, JSON.stringify(parsed.sub), JSON.stringify(parsed.device), Date.now()).run();
    return reply(200, { ok: true });
  }
  if (path === "/device" && req.method === "DELETE") {
    await env.DB.prepare("DELETE FROM devices WHERE id = ?").bind(id).run();
    return reply(200, { ok: true });
  }
  if (path === "/test" && req.method === "POST") {
    const row = await env.DB.prepare("SELECT * FROM devices WHERE id = ?").bind(id).first();
    if (!row) return reply(404, { error: "unknown" });
    if (Date.now() - row.tested < 1e4) return reply(429, { error: "wait" });
    await env.DB.prepare("UPDATE devices SET tested = ? WHERE id = ?").bind(Date.now(), id).run();
    const d = JSON.parse(row.data);
    const status = await send(JSON.parse(row.sub), { ...write("test", d.prefs.tone, d.lang, "test"), tag: "test" }, keys, SUBJECT);
    return status < 300 ? reply(200, { ok: true }) : reply(502, { error: "push", status });
  }
  return reply(404, { error: "path" });
}
async function run(env, now) {
  const keys = await vapid(env);
  await env.DB.prepare("DELETE FROM devices WHERE seen < ?").bind(now - KEEP_DAYS * 864e5).run();
  const { results } = await env.DB.prepare("SELECT * FROM devices ORDER BY seen DESC").all();
  let sends = 0;
  for (const row of results) {
    if (sends >= MAX_SENDS / 2) break;
    try {
      const sent = JSON.parse(row.sent), m = decide(JSON.parse(row.data), sent, row.seen, now);
      if (!m) continue;
      sends++;
      const log = [...sent, { key: m.key, day: m.day }].slice(-60);
      const covered = (m.also ?? []).map((key) => ({ key, day: "" }));
      await env.DB.prepare("UPDATE devices SET sent = ? WHERE id = ?").bind(JSON.stringify([...log, ...covered].slice(-90)), row.id).run();
      const status = await send(JSON.parse(row.sub), { title: m.title, body: m.body, tag: m.key.split(":")[0] }, keys, SUBJECT);
      if (status === 404 || status === 410) await env.DB.prepare("DELETE FROM devices WHERE id = ?").bind(row.id).run();
      else if (status >= 300) console.error("push", status);
    } catch (e) {
      console.error("device", e);
    }
  }
  return sends;
}
var index_default = {
  fetch: (req, env) => handle(req, env).catch((e) => {
    console.error(e);
    return new Response('{"error":"server"}', { status: 500 });
  }),
  scheduled: (_, env, ctx) => ctx.waitUntil(run(env, Date.now()))
};
export {
  index_default as default,
  handle,
  parseDevice,
  run
};
