const $ = (id) => document.getElementById(id);
const paths = {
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
const dayLabel = (d) => d.split('-').reverse().join('/');
const stamp = (t) => dayLabel(date(t)) + ' ' + local(t).slice(11, 16);
const ratio = (a, b) => Math.round((100 * a) / b);

function overview(snapshot) {
  const { rows, stats: s, sources, updated } = snapshot;
  const latest = rows.find((r) => r.done || r.plan);
  const active = snapshot.activePlan ?? (latest?.plan && Date.parse(updated) - Date.parse(latest.time) < day);
  const stale = Date.now() - Date.parse(updated) > 6 * 3600000;
  const partial = Object.values(sources).includes(false);
  $('health').textContent = stale ? 'Dữ liệu có thể đã cũ' : partial ? 'Một số nguồn gặp lỗi' : 'Đã cập nhật';
  $('status').classList.toggle('warn', stale || partial);
  $('updated').textContent = (stale || partial ? 'Cập nhật lúc ' : '') + stamp(updated);
  const enough = active ? s.plans >= 5 : s.days >= 14;
  const probability = snapshot.probability ?? (active ? ratio(s.hits, s.plans) : ratio(s.activeDays, s.days));
  $('rate').innerHTML = enough ? Number(probability) + '<small>%</small>' : '—';
  $('badge').textContent = !enough ? 'Chưa đủ mẫu' : active ? 'Theo thông báo' : 'Theo ngày';
  $('basis').textContent = active
    ? s.hits + '/' + s.plans + ' thông báo có tin hoàn tất trong 24 giờ'
    : s.activeDays + '/' + s.days + ' ngày trọn vẹn có tin xác nhận hoàn tất';
  if (!enough) {
    $('basis').textContent = active
      ? 'Cần ít nhất 5 thông báo đã theo dõi đủ 24 giờ.'
      : 'Cần ít nhất 14 ngày trọn vẹn để tính tỷ lệ.';
  }
  const deadlinePassed = active && latest?.deadline && Date.parse(latest.deadline) <= Date.now();
  const planTooOld = active && latest && Date.now() - Date.parse(latest.time) >= day;
  if (deadlinePassed || planTooOld) {
    $('summary').textContent = deadlinePassed ? 'Mốc reset dự kiến đã qua' : 'Thông báo đã quá 24 giờ theo dõi';
    $('detail').textContent =
      'Chưa có xác nhận mới. Hãy kiểm tra hạn mức cá nhân. Tỷ lệ tính tại lần cập nhật gần nhất.';
  } else {
    $('summary').textContent =
      snapshot.forecastTitle || (active ? 'Đã có thông báo reset' : 'Chưa có thông báo reset mới');
    $('detail').textContent =
      snapshot.forecastBasis ||
      (active && latest
        ? 'Thông báo lúc ' + stamp(latest.time) + ' · ' + latest.source.split('dẫn lại ').pop()
        : 'Số liệu chỉ để tham khảo. Hãy kiểm tra hạn mức cá nhân.');
  }

  $('why').onclick = $('explain').onclick = () =>
    modal('Cách tính tỷ lệ reset', [
      'Reset là việc đặt lại hạn mức sử dụng. Reset Radar tổng hợp tin công khai và không đọc hạn mức cá nhân của bạn.',
      'Khi có thông báo còn hiệu lực và chưa đủ 24 giờ, tỷ lệ cho biết có bao nhiêu thông báo trước đây được xác nhận hoàn tất trong 24 giờ sau khi đăng.',
      'Trong ' +
        s.plans +
        ' thông báo đã theo dõi đủ 24 giờ, có ' +
        s.hits +
        ' thông báo đi kèm tin xác nhận. Cần ít nhất 5 thông báo để tính tỷ lệ. Một tin có thể xác nhận nhiều thông báo.',
      'Khi không có thông báo còn hiệu lực, tỷ lệ được tính theo ngày. Trong ' +
        s.days +
        ' ngày trọn vẹn gần nhất theo giờ Việt Nam, có ' +
        s.activeDays +
        ' ngày ghi nhận reset hoàn tất. Cần ít nhất 14 ngày để tính tỷ lệ.',
      'Khi tần suất theo ngày đạt 70%, hệ thống có thể cảnh báo ngay cả khi chưa có thông báo cụ thể. Thông báo rõ ràng không phụ thuộc vào ngưỡng này. Mỗi đợt chỉ có một cảnh báo tự động.',
      'Dữ liệu Codex từ Retro AI Tracker có thể thiếu hoặc chậm. Không tính lượt reset có thể tích lũy hoặc đổi riêng. Không cộng tỷ lệ sau sự kiện vào tỷ lệ trên. Số liệu lịch sử không bảo đảm tài khoản của bạn sẽ được reset.',
    ]);
  $('sources').onclick = () => {
    const box = modal('Nguồn dữ liệu', [
      'Kết quả thu thập lúc ' +
        stamp(updated) +
        ' (UTC+7). Nút tải lại chỉ đọc dữ liệu đã công bố. Hệ thống thu thập mỗi 3 giờ.',
    ]);
    const list = add(box, 'ul', null, 'sources');
    for (const [name, status] of Object.entries(sources)) {
      const li = add(list, 'li', name);
      add(
        li,
        'span',
        status === null ? 'Chưa cấu hình' : status ? 'Thành công' : 'Thất bại',
        status === null ? '' : status ? 'ok' : 'failed',
      );
    }
    add(
      box,
      'p',
      'Lịch phân nhóm theo ngày đăng tại Việt Nam. Với tin do bên thứ ba dẫn lại, hãy mở bài đăng gốc để kiểm chứng.',
    );
  };
}

function renderResetHistory({ rows, updated }) {
  const dayOf = (t) => Math.floor((Date.parse(t) + 7 * 3600000) / day);
  const archive = rows.filter((row) => row.archive);
  const dates = new Set(archive.filter((row) => row.done).map((row) => dayOf(row.time)));
  const end = dayOf(updated);
  const start = Math.max(end - 89, Math.min(...archive.map((row) => dayOf(row.time))) + 6);
  if (end <= start) return;
  const label = (d) => new Date(d * day).toISOString().slice(5, 10).split('-').reverse().join('/');
  const history = Array.from({ length: end - start + 1 }, (_, i) => {
    let count = 0;
    for (let j = 0; j < 7; j++) if (dates.has(start + i - j)) count++;
    return count;
  });

  const picker = $('period');
  for (const days of new Set([history.length, ...[60, 30].filter((n) => n < history.length)])) {
    add(picker, 'option', days + ' ngày').value = days;
  }
  picker.value = history.length;
  picker.disabled = picker.children.length === 1;
  $('periodPicker').hidden = false;
  $('noHistory').hidden = true;
  $('history').closest('.plot').hidden = false;
  const slider = $('cursor');
  function draw() {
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
    slider.value = last;
    slider.oninput = () => {
      const i = Number(slider.value);
      $('marker').style.left = (100 * i) / last + '%';
      $('marker').style.top = (1 - series[i] / max) * 100 + '%';
      const value = label(end - last + i) + ' · ' + series[i] + '/7 ngày reset';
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
  picker.onchange = draw;
  draw();
}

function article(box, r) {
  const post = add(box, 'article', null, 'post');
  add(post, 'i').innerHTML = icon(r.url.startsWith('https://x.com/') ? 'x' : 'radio');
  const content = add(post, 'div');
  const meta = add(content, 'div', null, 'meta');
  const byline = add(meta, 'span', null, 'byline');
  add(byline, 'b', r.source.split('dẫn lại ').pop().replace(/^X /, ''));
  add(byline, 'time', stamp(r.time)).dateTime = r.time;
  if (r.plan) add(meta, 'mark', 'Thông báo reset');
  if (r.done) add(meta, 'mark', 'Đã reset', 'done');
  if (!r.done && !r.plan) add(meta, 'mark', 'Tin liên quan');
  add(
    content,
    'h3',
    r.done && r.plan
      ? 'Đã reset một đợt và thông báo đợt tiếp theo'
      : r.done
        ? 'Đã hoàn tất đợt reset'
        : r.plan
          ? 'Thông báo đợt reset mới'
          : 'Tin liên quan đến việc reset hạn mức',
  );
  if (r.quoteVi) {
    add(content, 'p', r.quoteVi);
    const original = add(content, 'details');
    add(original, 'summary', 'Xem trích dẫn gốc');
    add(original, 'p', r.quote).lang = 'en';
  } else {
    const quote = add(content, 'p', 'Trích dẫn gốc (tiếng Anh) ');
    add(quote, 'q', r.quote).lang = 'en';
  }
  if (r.plan && r.deadline) {
    const relation = { by: 'chậm nhất lúc ', before: 'trước ', at: 'lúc ' }[r.deadlineRelation] || '';
    add(content, 'p', 'Mốc dự kiến ' + relation + stamp(r.deadline) + ' (UTC+7)', 'deadline');
  }
  if (r.archive) add(content, 'small', 'Retro AI Tracker dẫn lại');
  const a = link(post, 'Bài gốc', r.url);
  a.setAttribute('aria-label', 'Xem bài gốc đăng lúc ' + stamp(r.time));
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
    $('month').textContent = 'Tháng ' + m + '/' + y;
    $('next').disabled = month >= date(updated).slice(0, 7);
    $('prev').disabled = month <= date(rows.at(-1)?.time || updated).slice(0, 7);
    const grid = $('days');
    grid.replaceChildren();
    for (const w of ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']) add(grid, 'span', w);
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
        types.push('Thông báo reset');
      }
      if (events.some((r) => r.done)) {
        add(dots, 'i', null, 'done');
        types.push('Đã reset');
      }
      if (key === date(updated)) {
        btn.classList.add('latest');
        types.push('Ngày cập nhật gần nhất');
      }
      btn.title = [dayLabel(key), events.length + ' bản tin', ...types].join(' · ');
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
    if (selected) {
      $('matches').textContent = 'Xem ' + items.length + ' bản tin ngày ' + dayLabel(selected) + ' ↓';
      $('clear').textContent = dayLabel(selected) + '  ×  Bỏ lọc ngày';
    }
    $('results').textContent =
      'Hiển thị ' +
      Math.min(items.length, limit) +
      ' trên ' +
      items.length +
      ' bản tin' +
      (selected ? ' ngày ' + dayLabel(selected) : '') +
      '.';
    filters.forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.filter === filter));
    const box = $('posts');
    if (!append) box.replaceChildren();
    if (!items.length) {
      const empty = add(box, 'div', null, 'empty');
      add(empty, 'i').innerHTML = icon('news');
      add(empty, 'p', rows.length ? 'Không có bản tin phù hợp với bộ lọc.' : 'Chưa có bản tin reset.');
      if (rows.length)
        add(empty, 'button', 'Xem tất cả bản tin').onclick = () => {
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
}

const categories = [
  [
    'outages',
    'Sự cố dịch vụ',
    'Gồm các đợt giảm hiệu năng và gián đoạn một phần hoặc toàn bộ dịch vụ trên trang trạng thái OpenAI. Mỗi sự cố chỉ tính một lần, từ lúc xuất hiện bất thường đầu tiên.',
  ],
  [
    'holidays',
    'Ngày lễ lớn',
    'Tính từ 00:00 tại Los Angeles vào Tết Dương lịch, Quốc khánh Mỹ, Lễ Lao động Mỹ, Halloween, Lễ Tạ ơn và Giáng sinh.',
  ],
  [
    'releases',
    'Phát hành mô hình',
    'Tính từ lúc OpenAI đăng tin ra mắt. Hệ thống nhận diện tiêu đề giới thiệu GPT kèm số phiên bản hoặc thông báo về thế hệ GPT mới, kể cả các biến thể.',
  ],
];

function showEvents(group, name, description) {
  const box = modal(name + ' · Bản tin trong 24 giờ', [
    description,
    'Theo giờ Việt Nam (UTC+7). Chỉ hiển thị tin xác nhận hoàn tất đầu tiên sau mỗi sự kiện.',
  ]);
  const list = add(box, 'div', null, 'event-list');
  for (const item of group.items) {
    const entry = add(list, 'div');
    const translated = Object.hasOwn(window.eventTitlesVi || {}, item.name) && window.eventTitlesVi[item.name];
    const title = translated || item.name;
    const heading = item.url ? link(entry, title, item.url) : add(entry, 'b', title);
    if (translated) {
      const original = add(entry, 'details');
      add(original, 'summary', 'Xem tiêu đề gốc');
      add(original, 'p', item.name).lang = 'en';
    } else if (item.url) {
      heading.lang = 'en';
      add(entry, 'small', 'Tiêu đề gốc (tiếng Anh)');
    }
    const line = add(entry, 'div');
    add(line, 'time', stamp(item.time)).dateTime = item.time;
    if (item.reset) link(line, 'Đã reset lúc ' + stamp(item.reset), item.link);
    else add(line, 'span', item.pending ? 'Đang theo dõi' : 'Chưa ghi nhận hoàn tất');
  }
  if (!group.items.length) add(list, 'p', 'Kho lưu trữ chưa có sự kiện thuộc nhóm này.');
}

function renderEvents(eventData) {
  $('method').onclick = () =>
    modal('Cách thống kê', [
      'Chỉ tính các sự kiện trong kho lưu trữ đã qua đủ 24 giờ. Một sự kiện được tính là có reset nếu có ít nhất một bản tin xác nhận Codex đã reset trong 24 giờ sau đó.',
      ...categories.map(([, name, description]) => name + ' · ' + description),
      'Phạm vi dữ liệu của từng nguồn khác nhau. Tin có thể đến chậm hoặc bị thiếu. Một tin hoàn tất có thể ứng với nhiều sự kiện. Nhóm có dưới 10 sự kiện đã theo dõi đủ 24 giờ được đánh dấu là mẫu nhỏ.',
    ]);
  for (const [key, name, description] of categories) {
    const group = eventData?.[key];
    const btn = add($('groups'), 'button', null, 'panel ' + key);
    const top = add(btn, 'span', null, 'group-title');
    add(top, 'i').innerHTML = icon(key);
    add(top, 'b', name);
    if (group) add(top, 'i').innerHTML = icon('right');
    const value = group?.total ? Number(((group.hits / group.total) * 100).toFixed(1)) : null;
    const metric = add(btn, 'span', null, 'group-metric');
    add(metric, 'strong', value === null ? '—' : value.toLocaleString('vi-VN') + '%');
    if (group?.total && group.total < 10) add(metric, 'small', 'Mẫu nhỏ');
    const ring = add(btn, 'span', null, 'ring');
    ring.style.background = 'conic-gradient(var(--accent) ' + (value || 0) + '%, var(--track) 0)';
    if (!group) {
      add(btn, 'span', 'Chưa có dữ liệu');
      btn.disabled = true;
      continue;
    }
    const caption = group.items.length ? 'Chưa đủ 24 giờ theo dõi' : 'Chưa có sự kiện';
    add(btn, 'span', group.total ? group.hits + '/' + group.total + ' sự kiện có reset' : caption);
    const pending = group.items.length - group.total;
    if (pending) add(btn, 'span', pending + ' sự kiện đang theo dõi');
    btn.title = 'Xem chi tiết';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.onclick = () => showEvents(group, name, description);
  }
}

const snapshot = window.snapshot;
$('loading').hidden = true;
if (
  !snapshot ||
  !Array.isArray(snapshot.rows) ||
  !snapshot.stats ||
  !snapshot.sources ||
  !Number.isFinite(Date.parse(snapshot.updated)) ||
  snapshot.rows.some(
    (row) =>
      !row ||
      !Number.isFinite(Date.parse(row.time)) ||
      (row.deadline && !Number.isFinite(Date.parse(row.deadline))),
  )
) {
  $('updated').textContent = 'Không tải được dữ liệu.';
  $('health').textContent = 'Dữ liệu không khả dụng';
  $('status').classList.add('warn');
  $('unavailable').hidden = false;
  $('sources').disabled = $('explain').disabled = true;
  document.querySelectorAll('nav a[href^="#"]:not([href="#tong-quan"])').forEach((a) => (a.hidden = true));
} else {
  overview(snapshot);
  timeline(snapshot);
  renderResetHistory(snapshot);
  renderEvents(snapshot.events);
  $('dashboard').hidden = false;
}
