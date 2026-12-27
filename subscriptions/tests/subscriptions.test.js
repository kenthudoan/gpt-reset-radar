import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { handle } from '../src/api.js';
import { cleanup, minute, day, one, set, hash, issue, run } from '../src/store.js';
import { tick, parseSnapshot } from '../src/dispatch.js';
import { isEmail, mime, submit } from '../src/smtp.js';

const start = Date.parse('2026-12-20T04:00:00Z');
const origin = 'https://mail.example.workers.dev';
const site = 'https://kenthudoan.github.io';
const key = 'local-test-' + crypto.randomUUID();
const email = 'name+one@example.org';
const signup = { email, topics: 3, consent: true, lang: 'vi' };

function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_subscriptions.sql', import.meta.url), 'utf8'));
  const bind = (s, p = []) => ({
    bind: (...args) => bind(s, args), first: () => s.get(...p),
    run: () => ({ meta: s.run(...p) }), all: () => ({ results: s.all(...p) }),
  });
  return {
    prepare: q => bind(db.prepare(q)),
    batch(list) {
      db.exec('BEGIN');
      try { const results = list.map(s => s.run()); db.exec('COMMIT'); return results; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}

async function app(enabled = true) {
  const env = { DB: database(), SMTP_USER: 'test@example.org', SMTP_PASSWORD: 'dummy',
    ADMIN_KEY: key, SITE_URL: site + '/gpt-reset-radar/', DAILY_LIMIT: '200' };
  if (enabled) await set(env, 'active', origin);
  const sent = [];
  const send = async (_, to, message) => sent.push({ to, ...message });
  async function post(path, data = {}, now = start, extra = {}) {
    const req = new Request(origin + '/api/' + path, { method: 'POST',
      headers: { Origin: path === 'subscribe' ? site : origin, 'Content-Type': 'application/json', ...extra },
      body: JSON.stringify(data) });
    const res = await handle(req, env, send, now);
    return { status: res.status, body: await res.json(), headers: res.headers };
  }
  async function confirm(data = signup) {
    assert.equal((await post('subscribe', data)).status, 202);
    const token = sent.at(-1).plain.match(/manage#([0-9a-f]+)/)[1];
    assert.equal((await post('confirm', { ...data, token })).status, 200);
    return token;
  }
  return { env, post, confirm, sent, send };
}

function publication(time, rows, extra = {}) {
  const snapshot = { workflow: { trigger: 'schedule' }, updated: new Date(time).toISOString(), rows, ...extra };
  return 'window.snapshot=' + JSON.stringify(snapshot) + ';';
}
function row(id, when, plan = true, done = false) {
  return { url: 'https://example.org/' + id, time: new Date(when).toISOString(), plan, done,
    source: 'source', quote: 'Test <script>', quoteVi: 'Thử <script>' };
}
function fetcher(raw) { return async () => new Response(raw); }

test('inactive by default, admin key, deliberate test and enable, pause, no public list', async () => {
  const { post, sent } = await app(false);
  const admin = (name, data) => post('admin/' + name, data, start, { Authorization: 'Bearer ' + key });
  assert.equal((await post('subscribe', signup)).status, 503);
  assert.equal((await post('admin/list')).status, 401);
  assert.equal((await admin('enable')).status, 409);
  assert.equal((await admin('test')).status, 200);
  assert.equal(sent[0].to, 'test@example.org');
  assert.equal((await admin('enable')).status, 200);
  assert.equal((await post('subscribe', signup)).status, 202);
  const list = await admin('list');
  assert.equal(list.body.stats.total, 1);
  assert.equal(list.body.stats.active, 0);
  assert.equal(list.headers.get('cache-control'), 'no-store');
  assert.equal((await post('admin/list', {}, start, { Origin: site, Authorization: 'Bearer ' + key })).status, 403);
  await admin('delete', { id: list.body.rows[0].id });
  assert.equal((await admin('list')).body.stats.total, 0);
  await admin('pause');
  assert.equal((await post('subscribe', signup)).status, 503);
});

test('strict input, consent, bot trap, CORS, no address in response, requests throttled', async () => {
  const { post, sent } = await app();
  for (const value of ['a@a.com,b@b.com', 'a@x.tld\r\nBcc:y@z.org', '<b>@example.org', 'a..b@example.org']) {
    assert(!isEmail(value));
    assert.equal((await post('subscribe', { ...signup, email: value })).status, 400);
  }
  for (const bad of [{ topics: 0 }, { topics: 8 }, { lang: 'xx' }, { consent: false }]) {
    assert.equal((await post('subscribe', { ...signup, ...bad })).status, 400);
  }
  assert.equal((await post('subscribe', signup, start, { Origin: 'https://other.example' })).status, 403);
  assert.equal((await post('subscribe', { ...signup, company: 'bot' })).status, 202);
  assert.equal(sent.length, 0);
  const r = await post('subscribe', signup);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), site);
  assert.deepEqual(r.body, { ok: true });
  assert.deepEqual((await post('subscribe', signup)).body, r.body);
  assert.equal(sent.length, 1);
  for (let i = 0; i < 6; i++) await post('subscribe', signup);
  assert.equal((await post('subscribe', signup)).status, 429);
});

test('one use, no settings change on repeated signup, update, erase with cascade', async () => {
  const { env, post, confirm, sent } = await app();
  const token = await confirm();
  assert.equal((await post('confirm', { token, ...signup })).status, 410);
  await post('subscribe', { ...signup, lang: 'en', topics: 4 }, start + 6 * minute);
  const manage = sent.at(-1).plain.match(/manage#([0-9a-f]+)/)[1];
  assert.deepEqual((await post('view', { token: manage })).body, { scope: 'manage', topics: 3, lang: 'vi' });
  assert.equal((await post('save', { token: manage, topics: 4, lang: 'en' })).status, 200);
  assert.equal((await post('view', { token: manage })).body.topics, 4);
  assert.equal((await post('unsubscribe', { token: manage })).status, 200);
  assert.equal((await post('view', { token: manage })).status, 410);
  assert.equal((await one(env, 'SELECT count(*) n FROM members')).n, 0);
  assert.equal((await one(env, 'SELECT count(*) n FROM links')).n, 0);
});

test('pending confirmation cannot receive alerts and expires after 24h', async () => {
  const { env, post, sent, send } = await app();
  await post('subscribe', signup);
  const token = sent[0].plain.match(/manage#([0-9a-f]+)/)[1];
  assert.equal((await one(env, 'SELECT digest FROM links')).digest, await hash(token));
  assert.equal((await post('save', { token, ...signup })).status, 403);
  await tick(env, send, fetcher(publication(start + minute, [row('x', start + minute)])), start + minute);
  assert.equal(sent.length, 1);
  assert.equal((await post('confirm', { token, ...signup }, start + day)).status, 410);
  await cleanup(env, start + day);
  assert.equal((await one(env, 'SELECT count(*) n FROM members')).n, 0);
});

test('each recipient gets only new, matching, localized alerts. Link scanners do not remove users', async () => {
  const { env, confirm, sent, send } = await app();
  await confirm({ ...signup, topics: 1 });
  await confirm({ ...signup, email: 'en@example.org', lang: 'en', topics: 2 });
  const now = start + minute;
  const news = [row('old', start - day), row('plan', now), row('done', now, false, true)];
  await tick(env, send, fetcher(publication(now, news)), now);
  await tick(env, send, fetcher(publication(now + minute, news)), now + minute);
  assert.equal(sent.length, 4);
  const vi = sent.find(m => m.remove && m.to === email);
  assert.match(vi.html, /Thử &lt;script&gt;/);
  assert(!vi.html.includes('en@example.org'));
  assert.match(sent.find(m => m.remove && m.to !== email).subject, /confirmed/);
  const get = await handle(new Request(vi.remove), env, send, now);
  assert.equal(get.status, 303);
  assert.equal((await one(env, 'SELECT count(*) n FROM members')).n, 2);
  const req = new Request(vi.remove, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
  assert.equal((await handle(req, env, send, now)).status, 200);
  assert.equal((await one(env, 'SELECT count(*) n FROM members')).n, 1);
  assert.equal((await one(env, 'SELECT count(*) n FROM deliveries')).n, 1);
});

test('threshold round, combined post and retry lease', async () => {
  const { env, confirm, sent, send } = await app();
  await confirm({ ...signup, topics: 7 });
  const now = start + minute;
  const high = { activePlan: false, probability: 70, rateRound: 'round1', stats: { days: 20 } };
  const rows = [row('both', now, true, true)];
  const failed = await tick(env, async () => { throw new Error('offline'); }, fetcher(publication(now, rows, high)), now);
  assert.equal(failed.failed, 2);
  assert.equal((await tick(env, send, fetcher(publication(now, rows, high)), now + minute)).accepted, 0);
  await tick(env, send, fetcher(publication(now, rows, high)), now + 16 * minute);
  await tick(env, send, fetcher(publication(now + 17 * minute, rows, high)), now + 17 * minute);
  assert.equal(sent.length, 3);
  assert(sent.some(e => e.subject.includes('70%')));
  assert.equal((await one(env, 'SELECT COUNT(*) n FROM deliveries WHERE attempts=2 AND sent IS NOT NULL')).n, 2);
});

test('skip stale, preview, push, malformed, insufficient samples and old events', async () => {
  assert.throws(() => parseSnapshot('alert(1)', start));
  assert.equal(parseSnapshot(publication(start - 2 * 60 * minute, []), start), null);
  for (const workflow of [{ trigger: 'push' }, { trigger: 'workflow_dispatch', publishOnly: true }]) {
    assert.equal(parseSnapshot(publication(start, [], { workflow }), start), null);
  }
  const { env, confirm, sent, send } = await app();
  await confirm({ ...signup, topics: 7 });
  await tick(env, send, fetcher(publication(start, [row('old', start - minute)], {
    activePlan: false, probability: 80, rateRound: 'initial', stats: { days: 10 },
  })), start);
  assert.equal(sent.length, 1);
});

test('only a removal token can trigger one-click unsubscribe, disabled subscriptions still allow removal', async () => {
  const { env, confirm, send, post } = await app();
  await confirm();
  const member = await one(env, 'SELECT id FROM members');
  const manage = await issue(env, member.id, 'manage', start);
  const req = new Request(origin + '/u/' + manage, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
  await handle(req, env, send, start);
  assert.equal((await one(env, 'SELECT COUNT(*) n FROM members')).n, 1);
  await set(env, 'active', '');
  await post('unsubscribe', { token: manage });
  assert.equal((await one(env, 'SELECT COUNT(*) n FROM members')).n, 0);
});

test('SMTP transcript with TLS, single recipient, multipart body and provider rejection', async () => {
  const { env } = await app();
  const message = { subject: 'Đặt lại hạn mức', plain: 'Chào', html: '<b>Chào</b>', remove: origin + '/u/demo' };
  assert.throws(() => mime(env.SMTP_USER, 'x@x.org,y@y.org', message));
  const commands = [];
  function server(reject) {
    return (address, options) => {
      assert.equal(address.port, 465);
      assert.equal(options.secureTransport, 'on');
      return {
        readable: new ReadableStream({ start(c) {
          const lines = ['220 start', '250-server', '250 AUTH PLAIN', '235 ok', '250 sender', '250 recipient',
            '354 data', reject ? '550 denied' : '250 accepted'];
          for (const l of lines) c.enqueue(new TextEncoder().encode(l + '\r\n'));
          c.close();
        } }),
        writable: new WritableStream({ write(b) { commands.push(new TextDecoder().decode(b)); } }),
        close: async () => {},
      };
    };
  }
  await submit(server(false), env, email, message);
  assert.equal(commands.filter(x => x.startsWith('RCPT TO:')).length, 1);
  const mail = commands.find(x => x.startsWith('From:'));
  assert.match(mail, /List-Unsubscribe-Post: List-Unsubscribe=One-Click/);
  assert.match(mail, /multipart\/alternative/);
  assert(!mail.includes(env.SMTP_PASSWORD));
  await assert.rejects(submit(server(true), env, email, message), /smtp-rejected/);
});

test('a new completion or lower rate cancels delayed alerts even after an SMTP failure', async () => {
  const { env, confirm, sent, send } = await app();
  await confirm({ ...signup, topics: 7 });
  const now = start + minute;
  const high = { activePlan: false, probability: 70, rateRound: 'round1', stats: { days: 20 } };
  const plan = row('plan', now);
  await tick(env, async () => { throw new Error('offline'); }, fetcher(publication(now, [], high)), now);
  const later = now + 16 * minute;
  const low = { ...high, probability: 69 };
  const next = await tick(env, send, fetcher(publication(later, [], low)), later);
  assert.equal(next.accepted, 0);
  await tick(env, async () => { throw new Error('offline'); }, fetcher(publication(later + minute, [plan])), later + minute);
  const end = later + 20 * minute;
  const result = await tick(env, send, fetcher(publication(end, [row('done', end, false, true), plan])), end);
  assert.equal(result.accepted, 1);
  assert.match(sent.at(-1).subject, /Đã xác nhận/);
});

test('no sending beyond the configured budget or without a required bot challenge', async () => {
  const { env, confirm, post, sent, send } = await app();
  env.TURNSTILE_SITE_KEY = 'public-test';
  assert.equal((await post('subscribe', signup)).status, 403);
  env.TURNSTILE_SECRET = 'private-test';
  assert.equal((await post('subscribe', signup)).status, 403);
  delete env.TURNSTILE_SITE_KEY;
  delete env.TURNSTILE_SECRET;
  env.DAILY_LIMIT = '2';
  await confirm();
  const now = start + minute;
  const result = await tick(env, send, fetcher(publication(now, [row('1', now), row('2', now)])), now);
  assert.equal(result.accepted, 1);
  assert.equal(sent.length, 2);
});
