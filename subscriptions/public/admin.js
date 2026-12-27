const $ = id => document.getElementById(id);
let key = '', offset = 0, reveal = false, idle;
function msg(text, error = false) {
  $('notice').textContent = text;
  $('notice').classList.toggle('error', error);
}
function logout() { key = ''; location.reload(); }
function add(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text || '';
  parent.append(node);
  return node;
}
const stamp = time => new Date(time).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
async function api(action, data) {
  const response = await fetch('/api/admin/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify(data || {}),
  });
  if (!response.ok) throw response.status;
  clearTimeout(idle);
  idle = setTimeout(logout, 15 * 60000);
  return response.json();
}
async function perform(action = 'list', data) {
  msg('Đang xử lý…');
  try {
    if (action !== 'list') await api(action, data);
    const result = await api('list', { offset, query: $('query').value });
    $('gate').hidden = true;
    $('exit').hidden = $('panel').hidden = false;
    $('enabled').textContent = result.enabled ? 'Đang nhận đăng ký' : 'Đăng ký đang tắt';
    $('enable').hidden = result.enabled;
    $('enable').disabled = !result.tested;
    $('pause').hidden = !result.enabled;
    $('connect').textContent = result.enabled ?
      'Đặt biến SUBSCRIPTIONS_URL trong GitHub Actions bằng ' + location.origin :
      'Gửi thư thử, kiểm tra hộp thư rồi bật dịch vụ. Trong lúc tạm dừng, người nhận vẫn có thể hủy đăng ký.';
    $('stats').replaceChildren();
    const stats = result.stats;
    for (const [label, n] of [['Đã xác minh', stats.active], ['Chờ xác minh', stats.total - stats.active],
      ['Đã gửi', stats.sent], ['Đã hết lượt thử', stats.failed]]) add(add($('stats'), 'div', label), 'b', String(n));
    const last = result.last && JSON.parse(result.last);
    $('last').textContent = last ? 'Lần kiểm tra gần nhất ' + stamp(last.time) + ' · ' +
      (last.state === 'ok' ? last.accepted + ' thư đã gửi, ' + last.failed + ' lỗi' :
        last.state === 'waiting' ? 'Đang đợi bản tin hợp lệ theo lịch' : 'Lỗi kiểm tra nguồn hoặc cơ sở dữ liệu') :
      'Chưa có lượt kiểm tra tự động.';
    $('rows').replaceChildren();
    for (const m of result.rows) {
      const row = add($('rows'), 'div');
      row.className = 'member';
      const col = add(row, 'div');
      add(col, 'b', reveal ? m.email : m.email[0] + '•••@•••');
      const topics = ['Dự kiến', 'Hoàn tất', 'Tần suất'].filter((_, i) => m.topics & (1 << i)).join(', ');
      add(col, 'small', [m.confirmed ? 'Đã xác minh' : 'Đang chờ', m.lang.toUpperCase(), topics, stamp(m.created)].join(' · '));
      const button = add(row, 'button', 'Xóa');
      button.className = 'danger';
      button.onclick = () => {
        if (confirm('Xóa đăng ký và lịch sử gửi của địa chỉ đã chọn?')) perform('delete', { id: m.id });
      };
    }
    if (!result.rows.length) add($('rows'), 'p', 'Chưa có địa chỉ phù hợp.');
    $('prev').disabled = !offset;
    $('next').disabled = !result.more;
    $('page').textContent = 'Trang ' + (offset / 20 + 1);
    $('reveal').textContent = reveal ? 'Ẩn email' : 'Hiện email';
    msg(action === 'test' ? 'Máy chủ Gmail đã chấp nhận thư thử. Kiểm tra cả thư rác.' : '');
  } catch (e) {
    const errors = { 401: 'Khóa quản trị chưa đúng.', 409: 'Bạn cần gửi thư thử trước.', 429: 'Đã đến giới hạn. Hãy thử lại sau.',
      502: 'Gửi thư thất bại. Kiểm tra Gmail và mật khẩu ứng dụng trong Cloudflare.' };
    msg(errors[e] || 'Kiểm tra kết nối, cấu hình Worker và cơ sở dữ liệu D1.', true);
  }
}
$('login').onsubmit = e => { e.preventDefault(); key = $('key').value.trim(); $('key').value = ''; perform(); };
$('search').onsubmit = e => { e.preventDefault(); offset = 0; perform(); };
$('exit').onclick = logout;
$('prev').onclick = () => { offset = Math.max(0, offset - 20); perform(); };
$('next').onclick = () => { offset += 20; perform(); };
$('reveal').onclick = () => { reveal = !reveal; perform(); };
for (const action of ['test', 'enable', 'pause']) $(action).onclick = () => perform(action);
window.addEventListener('pagehide', () => { key = ''; $('panel').hidden = true; $('rows').replaceChildren(); });
window.addEventListener('pageshow', e => { if (e.persisted) logout(); });
