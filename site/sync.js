(() => {
  const pollPeriod = 5 * 60000;
  const button = $('refresh');
  const schedule = $('schedule');
  const check = $('nextCheck');
  const workflow = $('runLink').href;
  let nextPoll = Date.now() + pollPeriod;
  let checking = false, failed = false;
  let minute, stale;

  function countdown(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
  }

  function publication() {
    const run = snapshot?.workflow;
    const key = new Map([['push', 'runPush'], ['schedule', 'runSchedule'], ['workflow_dispatch', 'runManual']]);
    const known = key.has(run?.trigger) && /^\d+$/.test(run.id);
    $('runLink').href = known ? workflow.replace('workflows/monitor.yml', 'runs/' + run.id) : workflow;
    $('runLabel').textContent = t('runLabel', { mode: t(known ? key.get(run.trigger) : 'runUnknown') });
    schedule.hidden = false;
  }

  function tick() {
    const now = Date.now();
    const outdated = snapshot && now - Date.parse(snapshot.updated) >= staleAfter;
    if (minute !== Math.floor(now / 60000) || stale !== outdated) {
      minute = Math.floor(now / 60000);
      stale = outdated;
      if (snapshot) overview(snapshot);
    }
    const next = nextCollection(now);
    $('nextSlot').textContent = t('nextSlot', {
      time: local(new Date(next).toISOString()).slice(11, 16),
      left: countdown(next - now),
    });
    check.classList.toggle('failed', failed);
    check.textContent = checking ? t('checking') :
      (failed ? t('fetchFailed') + ' · ' : '') + t(failed ? 'recheck' : 'nextCheck', { left: countdown(nextPoll - now) });
    if (!checking && now >= nextPoll) refresh();
  }

  async function refresh() {
    if (checking) return;
    checking = button.disabled = $('retry').disabled = true;
    failed = false;
    tick();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('data.js?ts=' + Date.now(), {
        cache: 'no-store', signal: controller.signal, credentials: 'omit',
      });
      if (!response.ok) throw new Error('Publication unavailable');
      const data = parsePublication(await response.text());
      if (!snapshot || Date.parse(data.updated) > Date.parse(snapshot.updated)) {
        showSnapshot(data);
        publication();
        $('syncNotice').textContent = t('newSnapshot');
        alerts.accept(data);
      } else {
        overview(snapshot);
        $('syncNotice').textContent = t('noChanges');
      }
    } catch {
      failed = true;
      $('syncNotice').textContent = t('fetchFailed');
    } finally {
      clearTimeout(timeout);
      nextPoll = Date.now() + pollPeriod;
      checking = button.disabled = $('retry').disabled = false;
      tick();
    }
  }

  // Keep the original reload buttons for a local copy opened via file://.
  if (!/^https?:$/.test(location.protocol)) return;
  button.onclick = $('retry').onclick = refresh;
  publication();
  tick();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('online', () => { if (failed || !snapshot) refresh(); });
  i18n.onChange(() => { publication(); tick(); });
})();
