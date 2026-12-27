const $ = (id) => document.getElementById(id);
const paths = {
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M3 7l9 6 9-6',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20q2 3 4 0',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',
  check: 'M5 12l4 4L19 6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  chart: 'M3 3v18h18M6 15l5-6 4 3 6-7',
  calendar:
    'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M7 3v4m10-4v4M3 10h18M8 14h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  news: 'M6 6H3v13a2 2 0 0 0 4 0V3h14v16a2 2 0 0 1-2 2H5M11 7h6m-6 4h6m-6 4h4',
  database: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  book: 'M12 6c-3-2-6-2-10-1v14q6-2 10 1 4-3 10-1V5q-6-1.5-10 1v14',
  github:
    'M9 21v-4c-5 2-5-2-7-2m13 6v-4c0-1-.3-1.5-1-2 3-.3 6-1 6-6 0-1-.3-2-1-3 .3-1 .3-2 0-3-1 0-2 0-4 1a13 13 0 0 0-6 0C7 3 6 3 5 3c-.3 1-.3 2 0 3-2 2-2 8 5 9-.7.5-1 1-1 2',
  moon: 'M21 13A9 9 0 1 1 11 3a7.5 7.5 0 0 0 10 10Z',
  heart: 'M12 21 3.7 12.8A5.5 5.5 0 0 1 12 5.6a5.5 5.5 0 0 1 8.3 7.2Z',
  refresh: 'M4 9a8 8 0 0 1 13.7-3L21 9m0-5v5h-5M20 15a8 8 0 0 1-13.7 3L3 15m0 5v-5h5',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 11v5m0-9v.2',
  radio:
    'M12 14a2 2 0 1 0 0-4 2 2 0 1 0 0 4M7.7 7.7a6 6 0 0 0 0 8.6m8.6 0a6 6 0 0 0 0-8.6M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14',
  external: 'M5 19 19 5M6 5h13v13',
  left: 'M15 6 9 12l6 6',
  right: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  x: 'M3 3h5l13 18h-5zM3 21l7.5-8.5M14 10l6-7',
  close: 'M6 6l12 12M6 18 18 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  cloud: 'M7 18H6a5 5 0 0 1-1-9 7 7 0 0 1 13-1 5 5 0 0 1 0 10h-1M12 12v4m0 4v.1',
  outages: 'M2 12h5l3-9 4 18 3-9h5',
  holidays: 'M4 12h16v9H4zM3 8h18v4H3zm9 0v13M12 8C0 9 6-4 12 8c12 1 6-12 0 0',
  releases: 'M9 15c2-8 7-12 12-12 0 5-4 10-12 12Zm0 0-1 4 3-1 2-4M9 15l-4 1 1-3 4-2M6 18l-3 3m12-12h.1',
  copy: 'M9 8h10q2 0 2 2v10q0 1-2 1H9q-1 0-1-1V10q0-2 1-2M16 5V4q0-1-2-1H5q-2 0-2 2v9q0 2 2 2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
};

function icon(key) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
}
document.querySelectorAll('i[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)));

function add(parent, tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}
function link(parent, label, url) {
  const a = add(parent, 'a', label);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  add(a, 'i').innerHTML = icon('external');
  return a;
}
function modal(title, lines) {
  const box = $('modal');
  box.replaceChildren();
  add(box, 'h2', title).id = 'modal-title';
  for (const line of lines) add(box, 'p', line);
  const dialog = document.querySelector('#info');
  dialog.showModal();
  dialog.scrollTop = 0;
  return box;
}

const day = 86400000;
const local = (t) => new Date(Date.parse(t) + 7 * 3600000).toISOString();
const date = (t) => local(t).slice(0, 10);
const { t, dayLabel } = i18n;
const stamp = (time) => dayLabel(date(time)) + ' ' + local(time).slice(11, 16);
const timeOnDate = (time) => t('timeOnDate', { time: local(time).slice(11, 16), date: dayLabel(date(time)) });
const expectedTime = (row) =>
  t(['by', 'before', 'at'].includes(row.deadlineRelation) ? row.deadlineRelation : 'at', {
    stamp: timeOnDate(row.deadline),
  });

// These identifiers come from the collector, including older published snapshots.
const sourceKeys = new Map([
  ['Tin tức OpenAI', 'sourceNews'],
  ['Thông báo nhà phát triển', 'sourceDev'],
  ['Cập nhật ChatGPT / Codex', 'sourceChangelog'],
  ['Trạng thái OpenAI', 'sourceStatus'],
  ['Lịch sử sự cố OpenAI', 'sourceHistory'],
]);
const holidays = new Map([
  ['Tết Dương lịch', 'newYear'],
  ['Quốc khánh Mỹ', 'independence'],
  ['Lễ Lao động (Mỹ)', 'labor'],
  ['Lễ Tạ ơn (Mỹ)', 'thanksgiving'],
  ['Giáng sinh', 'christmas'],
]);
function sourceName(value) {
  const name = value.split('dẫn lại ').pop().replace(/^X /, '');
  return sourceKeys.has(name) ? t(sourceKeys.get(name)) : name;
}

const ratio = (a, b) => Math.round((100 * a) / b);

const staleAfter = 90 * 60000;
function overview(snapshot) {
  const { rows, stats: s, sources, updated } = snapshot;
  const latest = rows.find((r) => r.done || r.plan);
  const active = snapshot.activePlan ?? (latest?.plan && Date.parse(updated) - Date.parse(latest.time) < day);
  const stale = Date.now() - Date.parse(updated) >= staleAfter;
  const partial = Object.values(sources).includes(false);
  $('health').textContent = t(stale ? 'stale' : partial ? 'partial' : 'fresh');
  $('status').classList.toggle('warn', stale || partial);
  $('updated').textContent = stale || partial ? t('lastUpdated', { stamp: stamp(updated) }) : stamp(updated);
  const enough = active ? s.plans >= 5 : s.days >= 14;
  const probability = snapshot.probability ?? (active ? ratio(s.hits, s.plans) : ratio(s.activeDays, s.days));
  $('rate').innerHTML = enough ? Number(probability) + '<small>%</small>' : '—';
  $('badge').textContent = t(!enough ? 'insufficient' : active ? 'perPlan' : 'perDay');
  $('basis').textContent = enough
    ? t(active ? 'planBasis' : 'dailyBasis', {
        hits: active ? s.hits : s.activeDays,
        total: active ? s.plans : s.days,
      })
    : t(active ? 'needPlans' : 'needDays');

  // Render the structured snapshot in the current language, including old snapshots
  // whose forecastTitle/forecastBasis are available only in Vietnamese.
  const passed = latest?.plan && latest.deadline && Date.parse(latest.deadline) <= Date.now();
  const tooOld = latest && Date.now() - Date.parse(latest.time) >= day;
  let title = t(rows.length ? 'noTime' : 'noData');
  let basis = t('noPlan');
  if (active && (passed || tooOld)) {
    title = t(passed ? 'expired' : 'planExpired');
    basis = t('checkAccount');
  } else if (active && latest) {
    const second = /second reset/i.test(latest.quote);
    title = latest.deadline
      ? t(second ? 'secondReset' : 'nextReset', { when: expectedTime(latest) })
      : t('announced');
    basis = t(second && latest.done ? 'secondBasis' : 'planDetails', { source: sourceName(latest.source) });
  } else if (passed) {
    basis = t('past');
  } else if (latest?.done && !latest.plan) {
    basis = t('completed');
  }
  $('summary').textContent = title;
  $('detail').textContent = basis;

  $('why').onclick = $('explain').onclick = () =>
    modal(t('whyTitle'), [
      t('whyIntro'),
      t('whyActive'),
      t('whySamples', s),
      t('whyDaily', s),
      t('whyAlert'),
      t('whyCaveat'),
    ]);
  $('sources').onclick = () => {
    const box = modal(t('sources'), [t('sourcesIntro', { stamp: stamp(updated) })]);
    const list = add(box, 'ul', null, 'sources');
    for (const [name, status] of Object.entries(sources)) {
      const li = add(list, 'li', sourceName(name));
      const code = status === null ? 'unconfigured' : status ? 'ok' : 'failed';
      add(li, 'span', t(code), code);
    }
    add(box, 'p', t('sourcesNote'));
  };
}

function renderResetHistory({ rows, updated }) {
  const dayOf = (t) => Math.floor((Date.parse(t) + 7 * 3600000) / day);
  const archive = rows.filter((row) => row.archive);
  const dates = new Set(archive.filter((row) => row.done).map((row) => dayOf(row.time)));
  const end = dayOf(updated);
  const start = Math.max(end - 89, Math.min(...archive.map((row) => dayOf(row.time))) + 6);
  const picker = $('period');
  const slider = $('cursor');
  const selectedPeriod = Number(picker.value);
  const position = Number(slider.value);
  const followLatest = !picker.children.length || position === Number(slider.max);
  const fullRange = !picker.children.length || selectedPeriod === Number(picker.children[0].value);
  picker.replaceChildren();
  $('periodPicker').hidden = end <= start;
  $('noHistory').hidden = end > start;
  $('history').closest('.plot').hidden = end <= start;
  if (end <= start) return;
  const label = (d) => dayLabel(new Date(d * day).toISOString().slice(0, 10), true);
  const history = Array.from({ length: end - start + 1 }, (_, i) => {
    let count = 0;
    for (let j = 0; j < 7; j++) if (dates.has(start + i - j)) count++;
    return count;
  });

  const periods = [history.length, ...[60, 30].filter((n) => n < history.length)];
  for (const days of periods) add(picker, 'option', t('days', { count: days })).value = days;
  picker.value = !fullRange && periods.includes(selectedPeriod) ? selectedPeriod : history.length;
  picker.disabled = picker.children.length === 1;
  function draw(index) {
    const series = history.slice(-Number(picker.value));
    const last = series.length - 1;
    const max = Math.max(2, ...series);
    const x = (i) => (500 * i) / last;
    const y = (v) => 160 * (1 - v / max);
    const points = series.map((v, i) => x(i) + ',' + y(v)).join(' ');
    const chart = $('history');
    $('scale').replaceChildren();
    for (let i = max; i >= 0; i--) add($('scale'), 'span', i);
    chart.innerHTML = `<defs><linearGradient id="fill" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".29"/>
      <stop offset="1" stop-color="currentColor" stop-opacity=".015"/>
      </linearGradient></defs>
      <polygon points="0,160 ${points} 500,160" fill="url(#fill)"/>
      <polyline points="${points}" stroke="currentColor" stroke-width="2.6" fill="none"
        stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    $('dates').replaceChildren();
    const ticks = Math.min(5, last);
    for (let i = 0; i <= ticks; i++) {
      const pos = Math.round((i * last) / ticks);
      add($('dates'), 'span', label(end - last + pos)).style.left = (pos / last) * 100 + '%';
    }
    slider.max = last;
    slider.value = Math.min(index ?? last, last);
    slider.oninput = () => {
      const i = Number(slider.value);
      $('marker').style.left = (100 * i) / last + '%';
      $('marker').style.top = (1 - series[i] / max) * 100 + '%';
      const value = t('readout', { date: label(end - last + i), count: series[i] });
      $('readout').textContent = value;
      slider.setAttribute('aria-valuetext', value);
    };
    slider.onpointermove = (event) => {
      if (event.pointerType !== 'mouse' || event.buttons) return;
      const rect = chart.getBoundingClientRect();
      slider.value = Math.round(((event.clientX - rect.left) / rect.width) * last);
      slider.oninput();
    };
    slider.oninput();
  }
  picker.onchange = () => draw();
  draw(followLatest ? undefined : position);
}

const expandedQuotes = new Set();
function article(box, r) {
  const post = add(box, 'article', null, 'post');
  add(post, 'i').innerHTML = icon(r.url.startsWith('https://x.com/') ? 'x' : 'radio');
  const content = add(post, 'div');
  const meta = add(content, 'div', null, 'meta');
  const byline = add(meta, 'span', null, 'byline');
  add(byline, 'b', sourceName(r.source));
  add(byline, 'time', stamp(r.time)).dateTime = r.time;
  if (r.plan) add(meta, 'mark', t('plan'));
  if (r.done) add(meta, 'mark', t('done'), 'done');
  if (!r.done && !r.plan) add(meta, 'mark', t('related'));
  add(
    content,
    'h3',
    t(r.done && r.plan ? 'combinedPost' : r.done ? 'donePost' : r.plan ? 'planPost' : 'relatedPost'),
  );
  if (i18n.lang === 'en') {
    add(content, 'p', r.quote);
  } else if (r.quoteVi) {
    add(content, 'p', r.quoteVi);
    const original = add(content, 'details');
    add(original, 'summary', t('quoteOriginal'));
    add(original, 'p', r.quote).lang = 'en';
    original.open = expandedQuotes.has(r.url);
    original.ontoggle = () => {
      if (original.open) expandedQuotes.add(r.url);
      else expandedQuotes.delete(r.url);
    };
  } else {
    const quote = add(content, 'p', t('quoteEnglish') + ' ');
    add(quote, 'q', r.quote).lang = 'en';
  }
  if (r.plan && r.deadline) add(content, 'p', t('estimate', { when: expectedTime(r) }), 'deadline');
  if (r.archive) add(content, 'small', t('archive'));
  const a = link(post, t('sourceLink'), r.url);
  a.setAttribute('aria-label', t('sourceAria', { stamp: timeOnDate(r.time) }));
  return post;
}

function timeline({ rows, updated }) {
  let month = date(updated).slice(0, 7);
  let selected = '',
    filter = 'all',
    limit = 6;
  $('total').textContent = rows.length;
  const filters = document.querySelectorAll('[data-filter]');
  function calendar() {
    const [y, m] = month.split('-').map(Number);
    $('month').textContent = i18n.monthLabel(month);
    $('next').disabled = month >= date(updated).slice(0, 7);
    $('prev').disabled = month <= date(rows.at(-1)?.time || updated).slice(0, 7);
    const grid = $('days');
    grid.replaceChildren();
    for (const w of t('weekdays').split(' ')) add(grid, 'span', w);
    for (let n = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; n; n--) add(grid, 'span');
    const today = date(new Date(Date.now()).toISOString());
    for (let n = 1; n <= new Date(Date.UTC(y, m, 0)).getUTCDate(); n++) {
      const key = month + '-' + String(n).padStart(2, '0');
      const events = rows.filter((r) => date(r.time) === key);
      const btn = add(grid, 'button', n);
      btn.disabled = !events.length;
      btn.setAttribute('aria-pressed', key === selected);
      if (key === today) btn.setAttribute('aria-current', 'date');
      const types = [];
      const dots = add(btn, 'span');
      if (events.some((r) => r.plan)) {
        add(dots, 'i');
        types.push(t('plan'));
      }
      if (events.some((r) => r.done)) {
        add(dots, 'i', null, 'done');
        types.push(t('done'));
      }
      if (key === date(updated)) {
        btn.classList.add('latest');
        types.push(t('lastDate'));
      }
      btn.title = [dayLabel(key), i18n.posts(events.length), ...types].join(' · ');
      btn.setAttribute('aria-label', btn.title.replace(/^0/, ''));
      btn.onclick = () => {
        selected = selected === key ? '' : key;
        filter = 'all';
        for (const cell of grid.querySelectorAll('button'))
          cell.setAttribute('aria-pressed', !!selected && cell === btn);
        limit = 6;
        feed();
      };
    }
  }
  function feed(append = false) {
    const dated = rows.filter((r) => !selected || date(r.time) === selected);
    const items = dated.filter((r) => filter === 'all' || r[filter]);
    $('count').textContent = items.length;
    $('clear').hidden = !selected;
    $('legend').hidden = !!selected;
    $('matches').hidden = !selected;
    const posts = i18n.posts(items.length);
    const dayText = selected ? dayLabel(selected) : '';
    if (selected) {
      $('matches').textContent = t('matches', { posts, date: dayText });
      $('clear').textContent = t('clearDate', { date: dayText });
    }
    $('results').textContent = t(selected ? 'datedResults' : 'results', {
      visible: Math.min(items.length, limit),
      posts,
      date: dayText,
    });
    filters.forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.filter === filter));
    const box = $('posts');
    if (!append) box.replaceChildren();
    if (!items.length) {
      const empty = add(box, 'div', null, 'empty');
      add(empty, 'i').innerHTML = icon('news');
      add(empty, 'p', t(rows.length ? 'noResults' : 'emptyFeed'));
      if (rows.length)
        add(empty, 'button', t('showAll')).onclick = () => {
          selected = '';
          filter = 'all';
          render();
          filters[0].focus();
        };
    }
    const start = append ? box.children.length : 0;
    for (const r of items.slice(start, limit)) article(box, r);
    $('more').hidden = limit >= items.length;
    if (append && box.children[start]) {
      box.children[start].tabIndex = -1;
      box.children[start].focus?.();
    }
  }
  function render() {
    limit = 6;
    calendar();
    feed();
  }
  function shift(n) {
    const d = new Date(month + '-01T00:00Z');
    d.setUTCMonth(d.getUTCMonth() + n);
    month = d.toISOString().slice(0, 7);
    selected = '';
    render();
  }
  $('prev').onclick = () => shift(-1);
  $('next').onclick = () => shift(1);
  $('clear').onclick = () => {
    selected = '';
    render();
    $('ban-tin').focus?.({ preventScroll: true });
  };
  $('more').onclick = () => {
    limit += 6;
    feed(true);
  };
  filters.forEach(
    (btn) =>
      (btn.onclick = () => {
        filter = btn.dataset.filter;
        limit = 6;
        feed();
      }),
  );
  render();
  return (next) => {
    if (!selected && month === date(updated).slice(0, 7)) month = date(next.updated).slice(0, 7);
    ({ rows, updated } = next);
    $('total').textContent = rows.length;
    calendar();
    feed();
  };
}

const categories = ['outages', 'holidays', 'releases'];

function showEvents(group, key) {
  const box = modal(t('eventDetails', { name: t(key) }), [t(key + 'Info'), t('firstOnly')]);
  const list = add(box, 'div', null, 'event-list');
  for (const item of group.items) {
    const entry = add(list, 'div');
    const translated =
      i18n.lang === 'vi' &&
      Object.hasOwn(window.eventTitlesVi || {}, item.name) &&
      window.eventTitlesVi[item.name];
    const title = holidays.has(item.name) ? t(holidays.get(item.name)) : translated || item.name;
    const heading = item.url ? link(entry, title, item.url) : add(entry, 'b', title);
    if (translated) {
      const original = add(entry, 'details');
      add(original, 'summary', t('originalTitle'));
      add(original, 'p', item.name).lang = 'en';
    } else if (item.url && i18n.lang === 'vi') {
      heading.lang = 'en';
      add(entry, 'small', t('englishTitle'));
    }
    const line = add(entry, 'div');
    add(line, 'time', stamp(item.time)).dateTime = item.time;
    if (item.reset) link(line, t('resetAt', { when: timeOnDate(item.reset) }), item.link);
    else add(line, 'span', t(item.pending ? 'pending' : 'unconfirmed'));
  }
  if (!group.items.length) add(list, 'p', t('noCategory'));
}

function renderEvents(eventData) {
  $('groups').replaceChildren();
  $('method').onclick = () =>
    modal(t('method'), [
      t('methodIntro'),
      ...categories.map((key) => t(key) + ' · ' + t(key + 'Info')),
      t('methodNote'),
    ]);
  for (const key of categories) {
    const group = eventData?.[key];
    const btn = add($('groups'), 'button', null, 'panel ' + key);
    const top = add(btn, 'span', null, 'group-title');
    add(top, 'i').innerHTML = icon(key);
    add(top, 'b', t(key));
    if (group) add(top, 'i').innerHTML = icon('right');
    const value = group?.total ? Number(((group.hits / group.total) * 100).toFixed(1)) : null;
    const metric = add(btn, 'span', null, 'group-metric');
    add(metric, 'strong', value === null ? '—' : i18n.number(value) + '%');
    if (group?.total && group.total < 10) add(metric, 'small', t('smallSample'));
    const ring = add(btn, 'span', null, 'ring');
    ring.style.background = 'conic-gradient(var(--accent) ' + (value || 0) + '%, var(--track) 0)';
    if (!group) {
      add(btn, 'span', t('noData'));
      btn.disabled = true;
      continue;
    }
    const caption = t(group.items.length ? 'incomplete' : 'noEvents');
    add(btn, 'span', group.total ? t('eventCount', group) : caption);
    const pending = group.items.length - group.total;
    if (pending) add(btn, 'span', t(pending === 1 ? 'pendingOne' : 'pendingMany', { count: pending }));
    btn.title = t('details');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.onclick = () => showEvents(group, key);
  }
}

// Background requests are parsed as JSON, never evaluated as JavaScript.
function validSnapshot(data) {
  const validTime = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));
  const https = (v) => typeof v === 'string' && /^https:\/\//i.test(v);
  const counts = (v, names) => names.every((key) => Number.isSafeInteger(v?.[key]) && v[key] >= 0);
  return validTime(data?.updated) && data.sources && typeof data.sources === 'object' && !Array.isArray(data.sources) &&
    Object.values(data.sources).every((value) => value == null || typeof value === 'boolean') &&
    (data.rateRound == null || data.rateRound === 'initial' || validTime(data.rateRound)) &&
    counts(data.stats, ['plans', 'hits', 'days', 'activeDays']) &&
    (data.probability == null || (Number.isFinite(data.probability) && data.probability >= 0 && data.probability <= 100)) &&
    Array.isArray(data.rows) && data.rows.every((row) =>
      validTime(row?.time) && (!row.deadline || validTime(row.deadline)) && https(row.url) &&
      typeof row.source === 'string' && typeof row.quote === 'string' &&
      typeof row.plan === 'boolean' && typeof row.done === 'boolean') &&
    categories.every((key) => {
      const group = data.events?.[key];
      return group == null || (counts(group, ['hits', 'total']) && Array.isArray(group.items) &&
        group.items.every((item) => validTime(item?.time) && typeof item.name === 'string' &&
          (!item.url || https(item.url)) && (!item.reset || (validTime(item.reset) && https(item.link)))));
    });
}

let snapshot;
let updateTimeline;
function showSnapshot(data) {
  snapshot = window.snapshot = data;
  const failed = !data;
  $('loading').hidden = true;
  $('dashboard').hidden = failed;
  $('unavailable').hidden = !failed;
  $('sources').disabled = $('explain').disabled = failed;
  document.querySelectorAll('nav a[href^="#"]:not([href="#tong-quan"])').forEach((a) => (a.hidden = failed));
  if (failed) {
    $('updated').textContent = t('failedLoad');
    $('health').textContent = t('unavailableStatus');
    $('status').classList.add('warn');
    return;
  }
  overview(data);
  if (updateTimeline) updateTimeline(data);
  else updateTimeline = timeline(data);
  renderResetHistory(data);
  renderEvents(data.events);
}

showSnapshot(validSnapshot(window.snapshot) ? window.snapshot : null);
i18n.onChange(() => showSnapshot(snapshot));
