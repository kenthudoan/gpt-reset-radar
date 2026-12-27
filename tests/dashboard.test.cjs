// Offline smoke test for the real dashboard JavaScript with a minimal DOM.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const source = ['locales/vi.js', 'locales/en.js', 'i18n.js', 'events-vi.js', 'app.js', 'updates.js']
  .map((file) => fs.readFileSync(path.join(root, 'site', file), 'utf8'))
  .join('\n');
for (const file of ['shell.js', 'alerts.js', 'sync.js']) {
  new Function(fs.readFileSync(path.join(root, 'site', file), 'utf8'));
}
const raw = fs.readFileSync(path.join(root, 'site/data.js'), 'utf8');
const published = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
assert(Array.isArray(published.rows), 'published snapshot rows');
assert.equal(published.timezone, 'Asia/Ho_Chi_Minh');
// Frozen display fixture: regression tests are independent of regenerated live data.
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/dashboard.json'), 'utf8'));
function smoke(source, snapshot, clock, lang = 'vi') {
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag;
      this.children = [];
      this.style = {};
      this.dataset = {};
      this.attrs = {};
      this.classList = { add() {}, toggle() {} };
      this.parentNode = { classList: this.classList };
      this._text = '';
      this.hidden = false;
    }
    set textContent(value) {
      this._text = String(value);
    }
    get textContent() {
      return this._text;
    }
    append(...children) {
      this.children.push(...children);
    }
    replaceChildren(...children) {
      this.children = [...children];
    }
    setAttribute(key, val) {
      this.attrs[key] = String(val);
    }
    querySelectorAll(q) {
      return this.children.filter((el) => el.tagName === q);
    }
    closest() {
      return new Element('section');
    }
    showModal() {
      this.open = true;
    }
  }
  const ids = new Map(),
    filters = ['all', 'plan', 'done'].map((filter) => {
      const el = new Element('button');
      el.dataset.filter = filter;
      return el;
    });
  const get = (id) => {
    if (!ids.has(id)) ids.set(id, new Element());
    return ids.get(id);
  };
  const dialog = new Element('dialog');
  const document = {
    documentElement: {},
    getElementById: get,
    createElement: (tag) => new Element(tag),
    querySelectorAll: (q) => (q === '[data-filter]' ? filters : []),
    querySelector: () => dialog,
  };
  class FrozenDate extends Date {
    static now() {
      return clock;
    }
  }
  const window = { snapshot, location: new URL('https://example.org/?lang=' + lang) };
  const api = new Function('document', 'window', 'location', 'Date',
    source + '\nreturn {i18n, showSnapshot, parsePublication, nextCollection, mergeAlerts};')(
    document,
    window,
    { reload() {} },
    FrozenDate,
  );
  return { get, filters, dialog, ...api, document, messages: window.radarMessages };
}
function verify(source, data) {
  const r = smoke(source, data, Date.parse(data.updated) + 1000);
  assert(r.get('updated').textContent.includes('26/12/2026 16:33'), 'ICT timestamp');
  assert(r.get('summary').textContent.includes('07:00 ngày 27/12/2026'), 'deadline');
  assert(r.get('rate').innerHTML.includes('72'), 'historical percentage');
  assert(r.get('month').textContent === 'Tháng 12/2026', 'calendar month');
  assert(r.get('posts').children.length === 6, 'initial feed');
  assert(
    r.get('posts').children[0].children[1].children.some((x) => x.tagName === 'details'),
    'original quote disclosure',
  );
  r.get('more').onclick();
  assert(r.get('posts').children.length === 12, 'load more');
  const day26 = r.get('days').children.find((e) => e.tagName === 'button' && e.textContent === '26');
  assert(day26 && !day26.disabled, 'ICT calendar');
  day26.onclick();
  assert(r.get('posts').children.length === 2, 'date filtering');
  r.get('clear').onclick();
  r.filters[2].onclick();
  assert(r.filters[2].attrs['aria-pressed'] === 'true', 'done filter');
  r.get('sources').onclick();
  assert(r.dialog.open && r.get('modal').children[0].textContent === 'Nguồn dữ liệu', 'source modal');
  r.get('groups').children[0].onclick();
  assert(r.get('modal').children[0].textContent.includes('Sự cố dịch vụ'), 'event modal');
  assert(r.get('readout').textContent.includes('/7 ngày có đặt lại hạn mức'), 'rolling chart');
  const expired = smoke(source, data, Date.parse('2026-12-27T01:00:00Z'));
  assert(expired.get('summary').textContent === 'Đã qua thời điểm dự kiến', 'expired forecast');
  const empty = smoke(
    source,
    {
      ...data,
      rows: [],
      stats: { hits: 0, plans: 0, days: 0, activeDays: 0 },
      activePlan: false,
      probability: null,
      forecastTitle: 'Chưa có dữ liệu',
      forecastBasis: '',
      events: {},
    },
    Date.parse(data.updated),
  );
  assert(empty.get('rate').innerHTML === '—', 'insufficient samples');
  assert(empty.get('posts').children.length === 1, 'empty feed');
  const no = smoke(source, undefined, Date.parse(data.updated));
  assert(no.get('updated').textContent.includes('Không tải được'), 'missing snapshot');
  const rows = [
    { ...data.rows[0], time: '2026-12-25T16:59:00Z' },
    { ...data.rows[1], time: '2026-12-25T17:00:00Z' },
  ];
  const boundary = smoke(source, { ...data, rows, activePlan: false, events: {} }, Date.parse(data.updated));
  for (const n of ['25', '26']) {
    const btn = boundary.get('days').children.find((x) => x.tagName === 'button' && x.textContent === n);
    assert(btn && !btn.disabled, 'UTC+7 midnight ' + n);
  }
  assert.equal(r.get('groups').children.length, 3, 'all event categories');
  const fresh = smoke(source, data, Date.parse(data.updated));
  const firstPost = fresh.get('posts').children[0];
  fresh.get('more').onclick();
  assert.equal(fresh.get('posts').children[0], firstPost, 'preserve expanded content');
  const picker = fresh.get('period');
  picker.value = '30';
  picker.onchange();
  assert.equal(fresh.get('cursor').max, 29, '30-day chart');
  fresh.get('cursor').value = '0';
  fresh.get('cursor').oninput();
  assert.match(fresh.get('readout').textContent, /^27\/11/, 'first selected day in ICT');
  assert.equal(fresh.get('next').disabled, true, 'latest month');
  fresh.get('prev').onclick();
  assert.equal(fresh.get('month').textContent, 'Tháng 11/2026');
  assert.equal(day26.attrs['aria-pressed'], 'true', 'calendar selection');
  assert.equal(no.get('unavailable').hidden, false, 'retry state');
  assert.equal(no.get('sources').disabled, true, 'no source dialog without data');
  assert(!empty.get('basis').textContent.includes('0/0'), 'no invalid ratio');
  assert(
    empty.get('groups').children.every((button) => button.disabled),
    'missing event groups',
  );
  const outage = r.get('modal').children.at(-1).children[0];
  assert.match(outage.children[0].textContent, /Nhiều API/);
  assert.equal(
    outage.children[1].children[1].textContent,
    data.events.outages.items[0].name,
    'original event title',
  );
  const partial = smoke(
    source,
    {
      ...data,
      sources: { OpenAI: false },
      events: {
        releases: { total: 3, hits: 1, items: Array(3).fill(data.events.releases.items[0]) },
      },
    },
    Date.parse(data.updated),
  );
  assert.match(partial.get('health').textContent, /gặp lỗi/);
  assert.equal(
    partial.get('groups').children[2].children[1].children[0].textContent,
    '33,3%',
    'Vietnamese decimal',
  );
  return 34;
}
console.log('Dashboard smoke checks passed: ' + verify(source, data));

function verifyLanguages() {
  const now = Date.parse(data.updated);
  const r = smoke(source, data, now, 'en');
  const { vi, en } = r.messages;
  const fields = (s) => (s.match(/\{\w+\}/g) || []).sort();
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(en).sort());
  for (const key in vi) {
    assert(vi[key].trim() && en[key].trim(), key);
    assert.deepEqual(fields(vi[key]), fields(en[key]), key);
  }
  const html = fs.readFileSync(path.join(root, 'site/index.html'), 'utf8');
  for (const [, key] of html.matchAll(/data-i18n(?:-[\w-]+)?="(\w+)"/g)) {
    assert(Object.hasOwn(vi, key), 'Missing HTML translation: ' + key);
  }
  assert.equal(smoke(source, data, now, 'constructor').i18n.lang, 'vi');
  assert.equal(r.document.documentElement.lang, 'en');
  assert.equal(r.get('updated').textContent, '26 Dec 2026 16:33');
  assert.match(r.get('summary').textContent, /Second reset expected by 07:00 on 27 Dec 2026/);
  assert.equal(r.get('month').textContent, 'Dec 2026');
  assert.equal(r.i18n.posts(1), '1 update');
  assert.equal(r.i18n.posts(2), '2 updates');
  assert.equal(r.i18n.number(12.5), '12.5');
  assert.equal(r.get('posts').children[0].children[1].children[2].textContent, data.rows[0].quote);
  r.get('sources').onclick();
  assert.equal(r.get('modal').children[0].textContent, 'Data sources');
  assert(r.get('modal').children[2].children.some((li) => li.textContent === 'OpenAI News'));
  r.get('groups').children[1].onclick();
  assert.equal(r.get('modal').children.at(-1).children[0].children[0].textContent, 'Christmas');
  r.get('period').value = '30';
  r.get('period').onchange();
  r.get('cursor').value = '0';
  r.get('cursor').oninput();
  r.get('prev').onclick();
  r.get('more').onclick();
  r.i18n.select('vi');
  assert.equal(r.document.documentElement.lang, 'vi');
  assert.equal(r.get('month').textContent, 'Tháng 11/2026');
  assert.equal(r.get('posts').children.length, 12);
  assert.equal(r.get('cursor').max, 29);
  assert.match(r.get('cursor').attrs['aria-valuetext'], /^27\/11/);
  r.get('next').onclick();
  const day26 = () => r.get('days').children.find((e) => e.tagName === 'button' && e.textContent === '26');
  day26().onclick();
  r.filters[2].onclick();
  const count = r.get('posts').children.length;
  r.i18n.select('en');
  assert.equal(r.get('groups').children.length, 3);
  assert.equal(r.get('period').children.length, 2);
  assert.equal(day26().attrs['aria-pressed'], 'true');
  assert.equal(r.filters[2].attrs['aria-pressed'], 'true');
  assert.equal(r.get('posts').children.length, count);
  assert.match(r.get('results').textContent, /26 Dec 2026/);
  assert.match(r.get('cursor').attrs['aria-valuetext'], /^27 Nov/);
  const no = smoke(source, undefined, now, 'en');
  assert.equal(no.get('health').textContent, 'Data unavailable');
  no.i18n.select('vi');
  assert.equal(no.get('health').textContent, 'Dữ liệu không khả dụng');
  console.log('Bilingual checks passed for ' + Object.keys(vi).length + ' messages per language');
}
verifyLanguages();

function verifyUpdates() {
  const now = Date.parse(data.updated);
  const view = smoke(source, data, now);
  const { parsePublication, nextCollection, mergeAlerts, get, filters } = view;
  assert.equal(parsePublication(raw).updated, published.updated);
  assert.throws(() => parsePublication(raw + 'alert(1)'));
  assert.throws(() => parsePublication('window.snapshot={};'));
  assert.throws(() => parsePublication(raw.replace('https://', 'javascript:')));
  for (const [before, after] of [
    ['23:46:59', '23:47:00'], ['23:47:00', '00:17:00'], ['00:17:00', '00:47:00'],
  ]) {
    const time = Date.parse('2026-12-27T' + before + 'Z');
    assert.equal(new Date(nextCollection(time)).toISOString().slice(11, 19), after);
  }
  for (const [delta, key] of [[5399999, 'fresh'], [5400000, 'stale']]) {
    assert.equal(smoke(source, data, now + delta).get('health').textContent, view.messages.vi[key]);
  }
  const initial = mergeAlerts(data, {updated: 0, items: []}, now);
  assert.equal(initial.fresh.length, 0);
  assert(initial.state.items.length > 0 && initial.state.items.every((item) => item.read));
  const busy = {...data, rows: Array.from({length: 55}, (_, n) =>
    ({...data.rows[0], url: 'https://example.org/' + n}))};
  const history = mergeAlerts(busy, {updated: 0, items: []}, now).state;
  assert.equal(history.items.length, 50);
  const time = new Date(now + 60000).toISOString();
  assert.equal(mergeAlerts({...busy, updated: time}, history, now + 60000).fresh.length, 0);
  const row = {...data.rows[0], time, url: 'https://example.org/new'};
  const next = {...data, updated: time, rows: [row, row, ...data.rows]};
  const second = mergeAlerts(next, initial.state, now + 60000);
  assert.equal(second.fresh.length, 1);
  assert.equal(second.fresh[0].type, 'combinedPost');
  assert.equal(mergeAlerts(next, second.state, now).fresh.length, 0);
  assert.equal(mergeAlerts(next, initial.state, now + 2 * 3600000).fresh.length, 0);
  assert.equal(mergeAlerts(data, second.state, now).state, second.state);
  const high = {...next, updated: new Date(now + 120000).toISOString(),
    activePlan: false, rateRound: time, probability: 70};
  const rate = mergeAlerts(high, second.state, now + 120000);
  assert.equal(rate.fresh[0].rate, 70);
  const again = {...high, updated: new Date(now + 180000).toISOString(), probability: 72};
  assert.equal(mergeAlerts(again, rate.state, now + 180000).fresh.length, 0);
  get('period').value = '30';
  get('period').onchange();
  get('cursor').value = '1';
  get('prev').onclick();
  filters[2].onclick();
  get('more').onclick();
  view.showSnapshot(next);
  view.i18n.select('en');
  assert.equal(get('month').textContent, 'Nov 2026');
  assert.equal(get('total').textContent, String(next.rows.length));
  assert.equal(filters[2].attrs['aria-pressed'], 'true');
  assert.equal(get('cursor').max, 29);
  assert.equal(get('cursor').value, 1);
  assert.equal(get('period').children.length, 2);
  console.log('Polling, calendar, language, alerts and deduplication passed');
}
verifyUpdates();
