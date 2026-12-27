// Dates in the feed always belong to the same UTC+7 calendar day in both languages.
const i18n = (() => {
  const messages = window.radarMessages;
  const supported = (code) => (code === 'vi' || code === 'en') && !!messages[code];
  const key = 'radar-language';
  const listeners = new Set();
  const requested = new URLSearchParams(window.location.search).get('lang');
  let saved;
  try {
    saved = window.localStorage.getItem(key);
  } catch {
    /* Storage is optional. */
  }
  let language = supported(requested) ? requested : supported(saved) ? saved : supported('vi') ? 'vi' : 'en';

  function t(id, values = {}) {
    const pattern = messages[language][id] ?? messages.vi?.[id];
    if (typeof pattern !== 'string') throw new Error('Unknown message: ' + id);
    return pattern.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
  }

  function apply() {
    document.documentElement.lang = language;
    const account = document.getElementById('account').textContent;
    for (const attr of ['text', 'aria-label', 'alt', 'title', 'content']) {
      const binding = attr === 'text' ? 'data-i18n' : 'data-i18n-' + attr;
      for (const el of document.querySelectorAll('[' + binding + ']')) {
        const value = t(el.getAttribute(binding), { account });
        if (attr === 'text') el.textContent = value;
        else el.setAttribute(attr, value);
      }
    }
    // Keep the selected language when returning home, even without local storage.
    for (const link of document.querySelectorAll('a.brand')) {
      link.href = './?lang=' + language;
    }
    for (const button of document.querySelectorAll('[data-language]')) {
      button.setAttribute('aria-pressed', button.dataset.language === language);
    }
  }
  function select(code) {
    if (!supported(code)) return;
    try {
      window.localStorage.setItem(key, code);
    } catch {
      /* Still switch in memory. */
    }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', code);
    try {
      window.history.replaceState(window.history.state, '', url);
    } catch {
      /* Local HTML files */
    }
    if (code === language) return;
    language = code;
    apply();
    for (const fn of listeners) fn();
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    button.disabled = !supported(button.dataset.language);
    button.onclick = () => select(button.dataset.language);
  }
  apply();

  const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
  function month(dateKey) {
    return monthName.format(new Date(dateKey + 'T00:00:00Z'));
  }
  function dayLabel(dateKey, compact = false) {
    const [y, m, d] = dateKey.split('-');
    const dm = language === 'vi' ? d + '/' + m : Number(d) + ' ' + month(dateKey);
    return compact ? dm : dm + (language === 'vi' ? '/' : ' ') + y;
  }
  return {
    t,
    select,
    dayLabel,
    get lang() {
      return language;
    },
    onChange(fn) {
      listeners.add(fn);
    },
    monthLabel(dateKey) {
      const [year, m] = dateKey.split('-');
      return t('month', { year, month: language === 'vi' ? Number(m) : month(dateKey + '-01') });
    },
    number(value) {
      return value.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-GB');
    },
    posts(count) {
      return t(count === 1 ? 'onePost' : 'manyPosts', { count });
    },
  };
})();
