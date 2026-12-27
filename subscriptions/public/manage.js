const $ = id => document.getElementById(id);
let token = location.hash.slice(1);
history.replaceState(null, '', location.pathname);
window.addEventListener('hashchange', () => { if (location.hash) location.reload(); });
let scope, vi = !navigator.language.startsWith('en');
const say = (vn, en) => vi ? vn : en;
async function request(action, data = {}) {
  const response = await fetch('/api/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, ...data }),
  });
  if (!response.ok) throw response.status;
  return response.json();
}
function show(text, error = false) {
  $('notice').textContent = text;
  $('notice').classList.toggle('error', error);
}
function render() {
  vi = $('lang').value === 'vi';
  document.documentElement.lang = $('lang').value;
  const confirm = scope === 'confirm', remove = scope === 'remove';
  $('title').textContent = confirm ? say('Xác nhận đăng ký', 'Confirm your subscription') :
    remove ? say('Hủy đăng ký', 'Unsubscribe') : say('Tùy chọn email', 'Email preferences');
  $('fields').hidden = $('save').hidden = remove;
  $('remove').hidden = confirm;
  $('language').textContent = say('Ngôn ngữ email', 'Email language');
  $('plan').textContent = say('Thông báo đợt đặt lại mới', 'Reset announcements');
  $('done').textContent = say('Xác nhận đã hoàn tất', 'Confirmed resets');
  $('rate').textContent = say('Tần suất theo ngày đạt từ 70%', 'Daily frequency reaches 70%');
  $('save').textContent = confirm ? say('Xác nhận nhận email', 'Confirm subscription') : say('Lưu thay đổi', 'Save changes');
  $('remove').textContent = say('Hủy đăng ký', 'Unsubscribe');
  $('explain').textContent = remove ? say('Bạn sẽ ngừng nhận tin và địa chỉ sẽ được xóa khỏi danh sách.', 'This removes your address from the mailing list.') :
    say('Chọn ít nhất một loại tin. Bạn có thể hủy bất kỳ lúc nào.', 'Select one or more alerts. Unsubscribe at any time.');
}
function fail(status) {
  if (status === 410) {
    $('settings').hidden = true;
    show(say('Liên kết đã hết hạn hoặc được sử dụng. Hãy yêu cầu liên kết mới trên Reset Radar.',
      'This link expired or has been used. Request a new one on Reset Radar.'), true);
  } else show(say('Chưa thể xử lý. Hãy thử lại.', 'Unable to complete this request. Please retry.'), true);
}
async function apply(action) {
  let topics = 0;
  document.querySelectorAll('input:checked').forEach(e => { topics |= Number(e.value); });
  if (!topics && action !== 'unsubscribe') return show(say('Hãy chọn một loại tin.', 'Select an alert type.'), true);
  $('save').disabled = $('remove').disabled = true;
  try {
    await request(action, { lang: $('lang').value, topics, consent: true });
    if (action !== 'save') { token = ''; $('settings').hidden = true; }
    show(action === 'unsubscribe' ? say('Đã hủy đăng ký và xóa địa chỉ.', 'Unsubscribed. Your address has been removed.') :
      action === 'confirm' ? say('Đã xác nhận. Bạn sẽ nhận các cảnh báo mới đã chọn.', 'Confirmed. You will receive the alerts you selected.') :
      say('Đã lưu tùy chọn.', 'Preferences saved.'));
  } catch (e) { fail(e); }
  finally { $('save').disabled = $('remove').disabled = false; }
}
$('settings').onsubmit = e => { e.preventDefault(); apply(scope === 'confirm' ? 'confirm' : 'save'); };
$('remove').onclick = () => apply('unsubscribe');
$('lang').onchange = render;
request('view').then(data => {
  scope = data.scope;
  $('lang').value = data.lang;
  document.querySelectorAll('input').forEach(e => { e.checked = !!(data.topics & Number(e.value)); });
  show('');
  render();
  $('settings').hidden = false;
}).catch(fail);
