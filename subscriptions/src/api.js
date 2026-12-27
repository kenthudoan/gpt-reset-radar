import { day, minute, sql, one, run, setting, set, random, hash, issue, reserve, mailSlot } from './store.js';
import { isEmail } from './smtp.js';
import { accessMail, testMail } from './templates.js';

const ok = { ok: true };
const bad = status => ({ status });
const validChoice = b => ['vi', 'en'].includes(b.lang) && Number.isInteger(b.topics) && b.topics >= 1 && b.topics <= 7;
const validToken = t => typeof t === 'string' && /^[a-f0-9]{64}$/.test(t);
const isoOrigin = s => new URL(s).origin;

async function subscribe(env, data, ip, now, send) {
  const origin = await setting(env, 'active');
  if (!origin) return bad(503);
  if (data.company) return { status: 202 };
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (!isEmail(email) || !validChoice(data) || data.consent !== true) return bad(400);
  if (!await reserve(env, 'signup-ip:' + ip, 8, 60 * minute, now)) return bad(429);
  if (env.TURNSTILE_SECRET || env.TURNSTILE_SITE_KEY) {
    if (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE_KEY || !data.challenge) return bad(403);
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: data.challenge, remoteip: ip }),
    });
    const proof = await response.json();
    if (!proof.success || proof.hostname !== new URL(env.SITE_URL).hostname || proof.action !== 'subscribe') return bad(403);
  }
  // Same public result for active, pending and recently requested addresses.
  const accepted = { status: 202 };
  if (!await reserve(env, 'cooldown:' + email, 1, 5 * minute, now) ||
      !await reserve(env, 'address:' + email, 4, day, now)) return accepted;
  if (!await mailSlot(env, now, true)) return bad(429);
  const id = random();
  await env.DB.batch([
    sql(env, 'DELETE FROM members WHERE email=? AND confirmed IS NULL AND created<=?', email, now - day),
    sql(env, 'INSERT OR IGNORE INTO members(id,email,created,lang,topics) VALUES(?,?,?,?,?)',
      id, email, now, data.lang, data.topics),
  ]);
  const member = await one(env, 'SELECT id,confirmed FROM members WHERE email=?', email);
  if (!member) return accepted;
  const active = member.confirmed !== null;
  const token = await issue(env, member.id, active ? 'manage' : 'confirm', now);
  try {
    await send(env, email, accessMail(data.lang, origin + '/manage#' + token, active));
  } catch {
    await run(env, 'DELETE FROM links WHERE digest=?', await hash(token));
    return bad(502);
  }
  return accepted;
}

async function account(env, path, data, now) {
  if (!validToken(data.token)) return bad(410);
  const digest = await hash(data.token);
  const m = await one(env, `SELECT l.scope,m.id,m.lang,m.topics,m.confirmed,m.created
    FROM links l JOIN members m ON m.id=l.member WHERE l.digest=? AND l.expires>?`, digest, now);
  if (!m || (m.confirmed === null && m.created <= now - day)) return bad(410);
  if (path === 'view') return { lang: m.lang, topics: m.topics, scope: m.scope };
  if (path === 'unsubscribe' && ['manage', 'remove'].includes(m.scope)) {
    await run(env, 'DELETE FROM members WHERE id=?', m.id);
    return ok;
  }
  if (!validChoice(data)) return bad(400);
  if (path === 'confirm' && m.scope === 'confirm' && data.consent === true) {
    const [result] = await env.DB.batch([
      sql(env, `UPDATE members SET lang=?,topics=?,confirmed=?,changed=? WHERE id=? AND confirmed IS NULL
        AND EXISTS (SELECT 1 FROM links WHERE digest=? AND member=members.id AND scope='confirm' AND expires>?)`,
      data.lang, data.topics, now, now, m.id, digest, now),
      sql(env, "DELETE FROM links WHERE member=? AND scope='confirm'", m.id),
    ]);
    return result.meta.changes ? ok : bad(410);
  }
  if (path === 'save' && m.scope === 'manage' && m.confirmed !== null) {
    await run(env, 'UPDATE members SET lang=?,topics=?,changed=? WHERE id=?',
      data.lang, data.topics, now, m.id);
    return ok;
  }
  return bad(403);
}

async function admin(env, req, action, data, ip, now, send) {
  const key = req.headers.get('Authorization') || '';
  if (await hash(key) !== await hash('Bearer ' + env.ADMIN_KEY)) {
    if (!await reserve(env, 'bad-key:' + ip, 6, 10 * minute, now)) return bad(429);
    return bad(401);
  }
  const origin = isoOrigin(req.url);
  if (action === 'test') {
    if (!await reserve(env, 'admin-test', 5, 60 * minute, now) || !await mailSlot(env, now, false)) return bad(429);
    try { await send(env, env.SMTP_USER.trim(), testMail(origin)); }
    catch { return bad(502); }
    await set(env, 'tested', origin);
    return ok;
  }
  if (action === 'enable') {
    if (await setting(env, 'tested') !== origin) return bad(409);
    await set(env, 'active', origin);
    return ok;
  }
  if (action === 'pause') {
    await set(env, 'active', '');
    return ok;
  }
  if (action === 'delete' && validToken(data.id)) {
    await run(env, 'DELETE FROM members WHERE id=?', data.id);
    return ok;
  }
  if (action !== 'list') return bad(400);
  const offset = Number.isSafeInteger(data.offset) && data.offset > 0 ? data.offset : 0;
  const query = typeof data.query === 'string' ? data.query.trim().toLowerCase().slice(0, 254) : '';
  const rows = await sql(env, `SELECT id,email,lang,topics,created,confirmed FROM members
    WHERE instr(email,?)>0 ORDER BY created DESC,id LIMIT 21 OFFSET ?`, query, offset).all();
  const stats = await one(env, `SELECT COUNT(*) AS total,COUNT(confirmed) AS active,
    (SELECT COUNT(*) FROM deliveries WHERE sent IS NOT NULL) AS sent,
    (SELECT COUNT(*) FROM deliveries WHERE sent IS NULL AND attempts>=3) AS failed FROM members`);
  return { stats, rows: rows.results.slice(0, 20), more: rows.results.length > 20,
    enabled: !!await setting(env, 'active'), tested: await setting(env, 'tested') === origin,
    last: await setting(env, 'last') || '' };
}

async function body(req) {
  if (Number(req.headers.get('Content-Length')) > 4096) return;
  const reader = req.body?.getReader();
  if (!reader) return;
  const chunks = [];
  let size = 0;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.length;
    if (size > 4096) { await reader.cancel(); return; }
    chunks.push(part.value);
  }
  return new Blob(chunks).text();
}

export async function handle(req, env, send, now = Date.now()) {
  const url = new URL(req.url);
  const path = url.pathname;
  const site = isoOrigin(env.SITE_URL);
  const source = req.headers.get('Origin');
  const isPublic = path === '/api/subscribe' || path === '/api/config';
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff', 'Vary': 'Origin' };
  if (isPublic && source === site) {
    headers['Access-Control-Allow-Origin'] = site;
    headers['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  function reply(result) {
    const status = result.status || 200;
    return Response.json(status >= 400 ? { ok: false } : status === 202 ? ok : result, { status, headers });
  }
  try {
    const remove = path.match(/^\/u\/([a-f0-9]{64})$/);
    if (remove && req.method === 'GET') {
      return new Response(null, { status: 303, headers: { ...headers, Location: '/manage#' + remove[1] } });
    }
    if (remove && req.method === 'POST') {
      const raw = await body(req);
      if (!raw || !raw.includes('List-Unsubscribe=One-Click')) return reply(bad(400));
      const token = await hash(remove[1]);
      await run(env, "DELETE FROM members WHERE id IN (SELECT member FROM links WHERE digest=? AND scope='remove' AND expires>?)", token, now);
      return reply(ok);
    }
    if (source && source !== (isPublic ? site : url.origin)) return reply(bad(403));
    if (isPublic && req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (!env.DB || !isEmail(env.SMTP_USER?.trim()) || !env.SMTP_PASSWORD?.trim() ||
        !env.ADMIN_KEY || env.ADMIN_KEY.trim().length < 32) return reply(bad(503));
    if (path === '/api/config' && req.method === 'GET') {
      return reply({ enabled: !!await setting(env, 'active'), siteKey: env.TURNSTILE_SITE_KEY || '' });
    }
    if (req.method !== 'POST' || !path.startsWith('/api/')) return reply(bad(404));
    if (req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply(bad(415));
    let data;
    try { data = JSON.parse(await body(req)); } catch { return reply(bad(400)); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(bad(400));
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    if (path === '/api/subscribe') return reply(await subscribe(env, data, ip, now, send));
    if (path.startsWith('/api/admin/')) return reply(await admin(env, req, path.slice(11), data, ip, now, send));
    return reply(await account(env, path.slice(5), data, now));
  } catch {
    // No raw addresses, tokens, provider errors or payloads in public responses or logs.
    return reply(bad(503));
  }
}
