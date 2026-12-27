// Server-side collection and client-side polling have different clocks.
function nextCollection(now) {
  const period = 30 * 60000;
  const offset = 17 * 60000;
  return (Math.floor((now - offset) / period) + 1) * period + offset;
}

function parsePublication(raw) {
  const match = /^\s*window\.snapshot\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(raw);
  if (!match) throw new Error('Unexpected publication format');
  const data = JSON.parse(match[1]);
  if (!validSnapshot(data)) throw new Error('Invalid publication');
  return data;
}

// Independent of SMTP delivery. Keep a bounded history of public information per site.
function mergeAlerts(data, previous, now) {
  const updated = Date.parse(data.updated);
  if (updated <= previous.updated) return { state: previous, fresh: [] };
  const seen = new Set(previous.items.map((item) => item.id));
  // Also remember candidates outside the visible 50 for a busy 72-hour window.
  if (Array.isArray(previous.recent)) for (const id of previous.recent) seen.add(id);
  const recent = new Set();
  const incoming = [];
  function collect(item) {
    recent.add(item.id);
    if (seen.has(item.id)) return;
    seen.add(item.id);
    incoming.push(item);
  }
  if (data.rateRound && !data.activePlan && Number.isFinite(data.probability)) {
    collect({ id: 'rate:' + data.rateRound, time: data.updated, rate: data.probability });
  }
  for (const row of data.rows) {
    const age = updated - Date.parse(row.time);
    if ((!row.plan && !row.done) || age < 0 || age > 3 * day) continue;
    const type = row.done && row.plan ? 'combinedPost' : row.done ? 'donePost' : 'planPost';
    const tweet = row.url.match(/^https:\/\/x\.com\/\w+\/status\/(\d+)$/);
    collect({ id: type + ':' + (tweet ? tweet[1] : row.url), type,
      time: row.time, source: row.source, url: row.url });
  }
  // Seed history silently on first visit. Never ring for a stale publication.
  const notify = previous.updated > 0 && now - updated < staleAfter;
  for (const item of incoming) item.read = !notify;
  const items = [...incoming, ...previous.items].slice(0, 50);
  return { state: { updated, items, recent: [...recent] }, fresh: notify ? incoming : [] };
}
