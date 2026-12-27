(() => {
  const origin = window.subscriptionOrigin;
  if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(origin)) return;
  const popup = $('signup');
  const form = $('signupForm');
  const submit = $('subscribeSubmit');
  let widget, loader, proof, controller;
  const status = (id, error = false) => {
    $('mailStatus').textContent = id ? t(id) : '';
    $('mailStatus').classList.toggle('error', error);
  };
  function challenge(sitekey) {
    if (!window.turnstile) {
      loader ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.onload = resolve;
        script.onerror = () => { loader = null; reject(new Error('challenge')); };
        document.head.append(script);
      });
    }
    return Promise.resolve(loader).then(() => {
      if (!popup.open || widget != null) return;
      widget = window.turnstile.render('#mailChallenge', {
        sitekey, language: i18n.lang, size: 'flexible', action: 'subscribe',
        callback: token => { proof = token; submit.disabled = false; status(''); },
        'expired-callback': () => { proof = ''; submit.disabled = true; },
        'error-callback': () => { submit.disabled = true; status('mailProof', true); },
      });
    });
  }
  async function api(path, payload) {
    controller?.abort();
    controller = new AbortController();
    const active = controller;
    const timeout = setTimeout(() => active.abort(), 25000);
    try {
      const response = await fetch(origin + '/api/' + path, {
        cache: 'no-store', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', signal: active.signal,
        ...(payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {}),
      });
      if (!response.ok) throw response.status;
      return await response.json();
    } finally { clearTimeout(timeout); }
  }
  async function init() {
    $('retryMail').hidden = true;
    form.hidden = true;
    submit.disabled = true;
    status('mailLoading');
    try {
      const config = await api('config');
      if (!popup.open) return;
      if (!config.enabled) { status('mailPaused'); $('retryMail').hidden = false; return; }
      status('');
      form.hidden = false;
      $('subscriberEmail').focus();
      if (config.siteKey) await challenge(config.siteKey);
      else submit.disabled = false;
    } catch {
      status('mailFailed', true);
      $('retryMail').hidden = false;
    }
  }
  popup.addEventListener('close', () => {
    controller?.abort();
    form.reset();
    if (widget != null) window.turnstile.remove(widget);
    widget = null;
    proof = '';
  });
  document.querySelectorAll('.subscribe-open').forEach(button => {
    button.hidden = false;
    button.onclick = () => {
      $('inbox').close();
      $('drawer').close();
      $('mailLang').value = i18n.lang;
      popup.showModal();
      popup.scrollTop = 0;
      init();
    };
  });
  $('retryMail').onclick = init;
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    let topics = 0;
    form.querySelectorAll('fieldset input:checked').forEach(el => { topics |= Number(el.value); });
    if (!topics) return status('mailSelect', true);
    if (widget != null && !proof) return status('mailProof', true);
    submit.disabled = true;
    status('mailSending');
    try {
      const result = await api('subscribe', {
        email: $('subscriberEmail').value.trim(), topics, lang: $('mailLang').value,
        consent: $('mailConsent').checked, company: $('mailCompany').value, challenge: proof,
      });
      if (!result.ok) throw new Error('subscription');
      form.reset();
      form.hidden = true;
      status('mailSent');
    } catch (e) {
      status(({ 400: 'mailInvalid', 403: 'mailProof', 429: 'mailLimit' })[e] || 'mailFailed', true);
      if (widget != null) { proof = ''; window.turnstile.reset(widget); }
      else submit.disabled = false;
    }
  };
})();
