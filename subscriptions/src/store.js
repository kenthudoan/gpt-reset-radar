export const minute = 60000, day = 86400000;
export const sql = (env, query, ...params) => {
  const stmt = env.DB.prepare(query);
  return params.length ? stmt.bind(...params) : stmt;
};
export const one = (env, ...args) => sql(env, ...args).first();
export const run = (env, ...args) => sql(env, ...args).run();
export const setting = async (env, name) =>
  (await one(env, 'SELECT value FROM settings WHERE name=?', name))?.value;
export const set = (env, name, value) => run(env,
  'INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)', name, String(value));

export function random() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
}

export async function hash(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}

// A single D1 write decides which request owns the last available slot.
export async function reserve(env, key, limit, ttl, now) {
  const bucket = await hash(env.ADMIN_KEY + ':' + key);
  return !!await one(env, `INSERT INTO limits(bucket,amount,expires) VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET
      amount=CASE WHEN expires<=? THEN 1 ELSE amount+1 END,
      expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
    WHERE expires<=? OR amount<? RETURNING amount`, bucket, now + ttl, now, now, now, limit);
}

export async function mailSlot(env, now, service) {
  const cap = Number(env.DAILY_LIMIT || 200);
  if (!Number.isInteger(cap) || cap < 1) return false;
  if (service && !await reserve(env, 'service', Math.max(1, Math.floor(cap / 3)), day, now)) return false;
  return reserve(env, 'mail', cap, day, now);
}

export async function issue(env, id, scope, now) {
  const token = random();
  const ttl = scope === 'confirm' ? day : scope === 'manage' ? 30 * day : 90 * day;
  await run(env, 'INSERT INTO links(digest,member,scope,expires) VALUES(?,?,?,?)',
    await hash(token), id, scope, now + ttl);
  return token;
}

export async function cleanup(env, now) {
  await env.DB.batch([
    sql(env, 'DELETE FROM links WHERE expires<=?', now),
    sql(env, 'DELETE FROM members WHERE confirmed IS NULL AND created<=?', now - day),
    sql(env, 'DELETE FROM limits WHERE expires<=?', now),
    sql(env, 'DELETE FROM events WHERE expires<=?', now - 90 * day),
  ]);
}
