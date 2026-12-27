// Gmail submission over implicit TLS. No address lists, arbitrary relays or SMTP transcripts.
export function isEmail(s) {
  if (typeof s !== 'string' || s.length > 254) return false;
  const [name, domain, extra] = s.split('@');
  return extra === undefined && !!domain && name.length <= 64 &&
    /^[\w!#$%&'*+/=?^{}|~-]+(?:\.[\w!#$%&'*+/=?^{}|~-]+)*$/.test(name) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain);
}
const encoder = new TextEncoder();
function base64(s) {
  const bytes = encoder.encode(s);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 2048) raw += String.fromCharCode(...bytes.subarray(i, i + 2048));
  return btoa(raw);
}

export function mime(from, to, message) {
  if (!isEmail(from) || !isEmail(to)) throw new Error('address');
  const boundary = 'rr-' + crypto.randomUUID();
  const subject = message.subject.match(/.{1,13}/gu).map(s => '=?UTF-8?B?' + base64(s) + '?=').join('\r\n ');
  const lines = [
    'From: Reset Radar <' + from + '>', 'To: <' + to + '>', 'Subject: ' + subject,
    'Date: ' + new Date().toUTCString(), 'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
  ];
  if (message.remove) {
    const url = new URL(message.remove);
    if (url.protocol !== 'https:') throw new Error('url');
    lines.push('List-Unsubscribe: <' + url.href + '>', 'List-Unsubscribe-Post: List-Unsubscribe=One-Click');
  }
  for (const part of ['plain', 'html']) {
    lines.push('', '--' + boundary, 'Content-Type: text/' + part + '; charset=UTF-8',
      'Content-Transfer-Encoding: base64', '', ...base64(message[part]).match(/.{1,76}/g));
  }
  return lines.concat('', '--' + boundary + '--').join('\r\n');
}

export async function submit(connect, env, to, message) {
  const user = env.SMTP_USER.trim();
  const password = env.SMTP_PASSWORD.replace(/\s/g, '');
  const data = mime(user, to, message);
  const socket = connect({ hostname: 'smtp.gmail.com', port: 465 }, { secureTransport: 'on' });
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder();
  const timeout = setTimeout(() => socket.close().catch(() => {}), 20000);
  let buffer = '';
  async function exchange(cmd, code) {
    if (cmd !== null) await writer.write(encoder.encode(cmd + '\r\n'));
    for (let n = 0; n < 80; n++) {
      while (!buffer.includes('\r\n')) {
        const { value, done } = await reader.read();
        if (done || buffer.length > 8192) throw new Error('smtp-connection');
        buffer += decoder.decode(value, { stream: true });
      }
      const end = buffer.indexOf('\r\n');
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (line.slice(0, 3) !== String(code)) throw new Error('smtp-rejected');
      if (line[3] !== '-') return;
    }
    throw new Error('smtp-response');
  }
  try {
    await exchange(null, 220);
    await exchange('EHLO radar.local', 250);
    await exchange('AUTH PLAIN ' + base64('\0' + user + '\0' + password), 235);
    await exchange('MAIL FROM:<' + user + '>', 250);
    await exchange('RCPT TO:<' + to + '>', 250);
    await exchange('DATA', 354);
    await exchange(data + '\r\n.', 250);
    // A dropped QUIT reply after acceptance must not cause a retry.
    await writer.write(encoder.encode('QUIT\r\n')).catch(() => {});
  } finally {
    clearTimeout(timeout);
    reader.releaseLock();
    writer.releaseLock();
    await socket.close().catch(() => {});
  }
}
