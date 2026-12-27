const escape = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function stamp(value) {
  const s = new Date(value + 7 * 3600000).toISOString();
  return s.slice(11, 16) + ' · ' + s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) + ' (UTC+7)';
}

function card(lang, heading, body, action, url, note, extra = {}) {
  const a = (label, href) => '<a style="color:#5638ca" href="' + escape(href) + '">' + escape(label) + '</a>';
  const footer = extra.links || [];
  const lines = [heading, body, action, url, note, ...footer.map(([name, href]) => name + ' ' + href)];
  return {
    subject: '[Reset Radar] ' + heading, plain: lines.join('\n\n'), remove: extra.remove,
    html: `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f6f7fc;color:#191d34">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<div style="max-width:560px;text-align:left;font:15px/1.6 Arial,sans-serif">
<div style="font-size:22px;color:#5638ca;font-weight:bold;margin-bottom:16px">◎ Reset Radar</div>
<div style="background:#5338c9;color:#fff;border-radius:18px;padding:22px">
<div style="font-size:13px;color:#efecff">ChatGPT · Codex</div>
<h1 style="font-size:22px;line-height:1.35;margin:8px 0">${escape(heading)}</h1>
<div>${escape(body)}</div></div>
<div style="margin:14px 0;padding:20px;background:white;border-radius:16px;border:1px solid #e4e6ef">
<a href="${escape(url)}" style="display:inline-block;background:#6042d6;padding:12px 16px;border-radius:10px;color:white;text-decoration:none;font-weight:bold">${escape(action)}</a>
<p style="font-size:14px;color:#555e77;margin-bottom:0">${escape(note)}</p></div>
<div style="font-size:13px">${footer.map(([name, href]) => a(name, href)).join(' &nbsp;·&nbsp; ')}</div>
</div></td></tr></table></body></html>`,
  };
}

export function accessMail(lang, link, active) {
  const vi = lang === 'vi';
  if (active) return card(lang, vi ? 'Quản lý email cảnh báo' : 'Manage your alerts',
    vi ? 'Bạn đã đăng ký. Bạn có thể thay đổi ngôn ngữ, loại tin hoặc hủy đăng ký.' :
      'You are subscribed. Change your language, choose alerts or unsubscribe.',
    vi ? 'Quản lý đăng ký' : 'Manage subscription', link,
    vi ? 'Liên kết riêng có hiệu lực 30 ngày. Hãy bỏ qua nếu bạn không yêu cầu.' :
      'This private link expires in 30 days. Ignore this email if you did not request it.');
  return card(lang, vi ? 'Xác nhận đăng ký nhận tin' : 'Confirm your subscription',
    vi ? 'Xem lại lựa chọn và xác nhận để nhận thông báo về hạn mức ChatGPT và Codex.' :
      'Review your preferences and confirm to receive ChatGPT and Codex reset alerts.',
    vi ? 'Xem và xác nhận' : 'Review and confirm', link,
    vi ? 'Liên kết có hiệu lực tối đa 24 giờ. Nếu bạn không đăng ký, hãy bỏ qua thư này.' :
      'Valid for up to 24 hours. Ignore this email if you did not sign up.');
}

export function testMail(origin) {
  return card('vi', 'Kiểm tra kênh gửi email', 'Gmail đã nhận thư thử từ dịch vụ đăng ký Reset Radar.',
    'Mở trang quản trị', origin + '/admin', 'Chỉ bật đăng ký sau khi bạn nhận được thư này.');
}

export function alertMail(env, member, event, origin, manage, remove) {
  const vi = member.lang === 'vi';
  const headings = vi ? {
    1: 'Có thông báo đặt lại hạn mức', 2: 'Đã xác nhận đặt lại hạn mức',
    3: 'Đã hoàn tất một đợt và có thông báo đợt tiếp theo', 4: 'Tần suất đặt lại theo ngày đạt ' + event.rate + '%',
  } : {
    1: 'A usage limit reset was announced', 2: 'Usage limit reset confirmed',
    3: 'One reset completed and another announced', 4: 'Daily reset frequency reached ' + event.rate + '%',
  };
  const links = [];
  let detail;
  if (event.topics === 4) {
    detail = vi ? 'Đây là số liệu lịch sử. Chưa có lịch đặt lại cụ thể.' :
      'Historical frequency only. No specific reset time has been announced.';
  } else {
    detail = (vi ? event.quoteVi || event.quote : event.quote) || event.source;
    if (event.deadline) {
      const when = vi ? { by: 'Chậm nhất', before: 'Trước', at: 'Dự kiến' } :
        { by: 'By', before: 'Before', at: 'Expected' };
      detail = (when[event.relation] || when.at) + ' ' + stamp(event.deadline) + '. ' + detail;
    }
    links.push([vi ? 'Bài đăng gốc' : 'Original post', event.url]);
  }
  links.push([vi ? 'Quản lý' : 'Preferences', origin + '/manage#' + manage],
    [vi ? 'Hủy đăng ký' : 'Unsubscribe', origin + '/manage#' + remove]);
  return card(member.lang, headings[event.topics], detail,
    vi ? 'Xem lịch và xu hướng' : 'View dashboard', env.SITE_URL + '?lang=' + member.lang,
    (vi ? 'Bạn đã đăng ký nhận cảnh báo tại Reset Radar. ' : 'You subscribed to Reset Radar alerts. ') +
      stamp(event.published), { links, remove: origin + '/u/' + remove });
}
