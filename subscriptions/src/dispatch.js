import { day, minute, sql, run, one, setting, set, cleanup, hash, issue, mailSlot } from './store.js';
import { alertMail } from './templates.js';

const stale = 90 * minute;
const batchSize = 4;
const retryDelay = 15 * minute;

export function parseSnapshot(raw, now) {
  const text = /^\s*window\.snapshot\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(raw);
  if (!text) throw new Error('format');
  const data = JSON.parse(text[1]);
  const time = Date.parse(data.updated);
  if (!Array.isArray(data.rows) || !Number.isFinite(time) || time > now + minute || now - time >= stale ||
      data.workflow?.publishOnly || !['schedule', 'workflow_dispatch'].includes(data.workflow?.trigger)) return null;
  return data;
}

export async function collect(env, snapshot, now) {
  const updated = Date.parse(snapshot.updated);
  if (Number(await setting(env, 'publication') || 0) >= updated) return;
  const statements = [];
  let lastCompletion = 0, currentRate = '';
  const add = async (identity, event) => {
    const expires = Math.min(updated + day, event.published + 3 * day, event.expires || Infinity);
    if (expires <= now) return;
    const id = await hash(identity);
    statements.push(sql(env, `INSERT OR IGNORE INTO events(id,topics,published,expires,content)
      VALUES(?,?,?,?,?)`, id, event.topics, event.published, expires, JSON.stringify(event)));
    return id;
  };
  // The existing Python collector owns the sample-size and round calculations.
  if (snapshot.rateRound && snapshot.activePlan === false && snapshot.stats?.days >= 14 &&
      Number.isFinite(snapshot.probability) && snapshot.probability >= 70 && snapshot.probability <= 100) {
    currentRate = await add('rate:' + snapshot.rateRound, { topics: 4, rate: snapshot.probability, published: updated });
  }
  for (const row of snapshot.rows) {
    const published = Date.parse(row.time);
    if (!Number.isFinite(published) || published > updated || updated - published >= 3 * day ||
        typeof row.url !== 'string' || !/^https:\/\//i.test(row.url) || row.url.length > 2048) continue;
    const plan = row.plan === true, done = row.done === true;
    if (done) lastCompletion = Math.max(lastCompletion, published);
    const deadline = Date.parse(row.deadline);
    const topics = (plan ? 1 : 0) + (done ? 2 : 0);
    if (!topics) continue;
    const tweet = row.url.match(/^https:\/\/x\.com\/\w+\/status\/(\d+)$/);
    const identity = topics + ':' + (tweet ? tweet[1] : row.url);
    await add(identity, { topics, published, source: String(row.source).slice(0, 150), url: row.url,
      quote: String(row.quote || '').slice(0, 500), quoteVi: String(row.quoteVi || '').slice(0, 500),
      deadline: plan && deadline > updated ? deadline : null, relation: row.deadlineRelation,
      expires: plan && !done ? Math.min(published + day, deadline || Infinity) : null });
  }
  // Invalidate queued alerts as well as new ones. A completed reset ends the preceding plan.
  statements.push(sql(env, `UPDATE events SET expires=? WHERE expires>? AND
    ((topics=1 AND published<?) OR (topics=4 AND id<>?))`, now, now, lastCompletion, currentRate));
  statements.push(sql(env, `INSERT INTO settings(name,value) VALUES('publication',?)
    ON CONFLICT(name) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<?`, String(updated), updated));
  await env.DB.batch(statements);
}

export async function deliver(env, origin, now, send) {
  // A change to preferences takes effect for future alerts. Do not replay old posts to new users.
  const candidates = await sql(env, `SELECT m.id AS member, e.id AS event
    FROM events e JOIN members m ON (m.topics & e.topics)<>0 AND m.changed<=e.published
    LEFT JOIN deliveries d ON d.member=m.id AND d.event=e.id
    WHERE e.expires>? AND m.confirmed IS NOT NULL
      AND (d.event IS NULL OR (d.sent IS NULL AND d.attempts<3 AND d.retry<=?))
    ORDER BY COALESCE(d.attempts,0),e.published DESC,m.created LIMIT ?`, now, now, batchSize).all();
  let accepted = 0, failed = 0;
  for (const { member, event } of candidates.results) {
    if (!await mailSlot(env, now, false)) break;
    const claim = await one(env, `INSERT INTO deliveries(member,event,retry)
      SELECT id,?,? FROM members WHERE id=? AND confirmed IS NOT NULL
      ON CONFLICT(member,event) DO UPDATE SET attempts=attempts+1,retry=excluded.retry
      WHERE sent IS NULL AND attempts<3 AND retry<=? RETURNING attempts`,
    event, now + retryDelay, member, now);
    if (!claim) continue;
    try {
      const manage = await issue(env, member, 'manage', now);
      const remove = await issue(env, member, 'remove', now);
      const row = await one(env, `SELECT m.email,m.lang,e.content FROM members m JOIN events e ON e.id=?
        WHERE m.id=? AND m.confirmed IS NOT NULL AND m.changed<=e.published AND (m.topics & e.topics)<>0
        AND e.expires>? AND EXISTS(SELECT 1 FROM settings WHERE name='active' AND value=?)`,
      event, member, now, origin);
      if (!row) continue;
      await send(env, row.email, alertMail(env, row, JSON.parse(row.content), origin, manage, remove));
      await run(env, 'UPDATE deliveries SET sent=? WHERE member=? AND event=?', now, member, event);
      accepted++;
    } catch {
      failed++;
    }
  }
  return { accepted, failed };
}

export async function tick(env, send, fetcher = fetch, now = Date.now()) {
  await cleanup(env, now);
  const origin = await setting(env, 'active');
  if (!origin) return;
  const url = new URL('data.js', env.SITE_URL);
  if (url.protocol !== 'https:') throw new Error('source');
  url.searchParams.set('v', Math.floor(now / (5 * minute)));
  const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('source');
  const data = parseSnapshot(await response.text(), now);
  if (!data) {
    await set(env, 'last', JSON.stringify({ time: now, state: 'waiting' }));
    return;
  }
  await collect(env, data, now);
  const result = await deliver(env, origin, now, send);
  await set(env, 'last', JSON.stringify({ time: now, state: 'ok', ...result }));
  return result;
}
