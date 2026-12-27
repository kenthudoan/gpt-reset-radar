// Offline smoke test for the real dashboard JavaScript with a minimal DOM.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const source = ['events-vi.js', 'app.js']
  .map((file) => fs.readFileSync(path.join(root, 'site', file), 'utf8'))
  .join('\n');
new Function(fs.readFileSync(path.join(root, 'site/shell.js'), 'utf8'));
const raw = fs.readFileSync(path.join(root, 'site/data.js'), 'utf8');
const published = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
assert(Array.isArray(published.rows), 'published snapshot rows');
assert.equal(published.timezone, 'Asia/Ho_Chi_Minh');
// Frozen display fixture: regression tests are independent of regenerated live data.
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/dashboard.json'), 'utf8'));
function smoke(source, snapshot, clock) {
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
  const window = { snapshot };
  new Function('document', 'window', 'location', 'Date', source)(document, window, { reload() {} }, FrozenDate);
  return { get, filters, dialog };
}
function verify(source, data) {
  const r = smoke(source, data, Date.parse(data.updated) + 1000);
  assert(r.get('updated').textContent.includes('26/12/2026 16:33'), 'ICT timestamp');
  assert(r.get('summary').textContent.includes('27/12/2026 07:00'), 'deadline');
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
  assert(r.get('readout').textContent.includes('/7 ngày reset'), 'rolling chart');
  const expired = smoke(source, data, Date.parse('2026-12-27T01:00:00Z'));
  assert(expired.get('summary').textContent === 'Mốc reset dự kiến đã qua', 'expired forecast');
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
