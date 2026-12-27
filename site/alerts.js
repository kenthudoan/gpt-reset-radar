const alerts = (() => {
  const prefix = 'reset-radar:' + location.pathname.replace(/index\.html$/, '');
  const historyKey = prefix + 'alerts:v1';
  const preferencesKey = prefix + 'preferences:v1';
  let state = { updated: 0, items: [] };
  let prefs = { desktop: false, sound: false };
  let audio, toastTimer, unsupported = false, memoryOnly = false;
  const dialog = $('inbox');
  const desktop = $('desktopAlerts');
  const sound = $('soundAlerts');

  function unavailableStorage() {
    memoryOnly = true;
    $('memoryOnly').hidden = false;
  }
  function read(key) {
    if (memoryOnly) return;
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      unavailableStorage();
    }
  }
  function save(key, value) {
    if (memoryOnly) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      unavailableStorage();
    }
  }
  function restore() {
    const stored = read(historyKey);
    if (Number.isFinite(stored?.updated) && stored.updated >= state.updated &&
        Array.isArray(stored.items) && stored.items.length <= 50 && stored.items.every((item) =>
          typeof item?.id === 'string' && Number.isFinite(Date.parse(item.time)) &&
          ((Number.isFinite(item.rate) && !item.url && !item.type) || (['planPost', 'donePost', 'combinedPost'].includes(item.type) &&
            typeof item.source === 'string' && /^https:\/\//i.test(item.url))))) {
      state = stored;
    }
    const settings = read(preferencesKey);
    if (settings) prefs = { desktop: settings.desktop === true, sound: settings.sound === true };
  }
  function locked(operation) {
    if (!memoryOnly && navigator.locks) {
      // Only fall back for access restrictions, never repeat an operation that already ran.
      return navigator.locks.request(historyKey, operation).catch((error) => {
        if (error.name !== 'SecurityError') throw error;
        unavailableStorage();
        return operation();
      });
    }
    return operation();
  }
  function title(item) {
    return item.type ? t(item.type) : t('rateAlert', { rate: item.rate });
  }
  function description(item) {
    return (item.type ? sourceName(item.source) : t('rateNote')) + ' · ' + stamp(item.time);
  }
  function render() {
    const count = state.items.filter((item) => !item.read).length;
    $('unread').hidden = !count;
    $('unread').textContent = count;
    $('bell').setAttribute('aria-label', count ? t('unreadCount', { count }) : t('inboxTitle'));
    $('markAll').disabled = !count;
    $('noAlerts').hidden = !!state.items.length;
    const list = $('alertList');
    list.replaceChildren();
    for (const item of state.items) {
      const row = add(list, 'li');
      row.classList.toggle('unread', !item.read);
      const content = add(row, 'div');
      if (!item.read) add(content, 'span', t('unreadItem'), 'sr-only');
      if (item.url) {
        const a = link(content, title(item), item.url);
        a.onclick = () => markRead(item.id);
      } else add(content, 'b', title(item));
      add(content, 'small', description(item));
      if (!item.read) {
        const button = add(row, 'button', null, 'square');
        button.title = t('markRead');
        button.setAttribute('aria-label', t('markRead') + ' · ' + title(item));
        add(button, 'i').innerHTML = icon('check');
        button.onclick = () => markRead(item.id);
      }
    }
    preferences();
  }
  function markRead(id) {
    return locked(() => {
      restore();
      for (const item of state.items) if (!id || id === item.id) item.read = true;
      save(historyKey, state);
      render();
    });
  }
  function preferences() {
    const available = !unsupported && window.isSecureContext && typeof window.Notification === 'function'
      && typeof Notification.requestPermission === 'function';
    const denied = available && Notification.permission === 'denied';
    desktop.disabled = !available || denied;
    desktop.setAttribute('aria-checked', String(!!(available && prefs.desktop && Notification.permission === 'granted')));
    sound.disabled = !(window.AudioContext || window.webkitAudioContext);
    sound.setAttribute('aria-checked', String(prefs.sound && !sound.disabled));
    const text = [t('activeTab')];
    if (!available || denied) text.push(t(denied ? 'denied' : 'unsupported'));
    if (prefs.sound && audio?.state !== 'running') text.push(t('needClick'));
    $('permission').textContent = text.join(' ');
  }
  async function enableAudio() {
    if (!prefs.sound || sound.disabled) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') await audio.resume();
    } catch {
      audio = null;
    }
    preferences();
  }
  function beep() {
    if (!prefs.sound || audio?.state !== 'running') return;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime;
    oscillator.frequency.value = 740;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.09, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.27);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.28);
  }
  function open() {
    $('toast').hidden = true;
    render();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function announce(item) {
    const label = item ? title(item) : t('demoAlert');
    const body = item ? description(item) : label;
    if (item) {
      const toast = $('toast');
      toast.querySelector('span').textContent = label;
      toast.hidden = false;
      $('syncNotice').textContent = t('newAlert') + '. ' + label;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => (toast.hidden = true), 8000);
    } else {
      preferences();
      $('permission').textContent = label + ' ' + $('permission').textContent;
    }
    beep();
    if (!prefs.desktop || desktop.disabled || window.Notification?.permission !== 'granted') return;
    try {
      const notice = new Notification(item ? label : 'Reset Radar', {
        body, tag: item?.id || 'radar-test', icon: 'radar.svg', silent: true,
      });
      notice.onclick = () => { window.focus(); open(); notice.close(); };
    } catch {
      // Some mobile browsers expose permission controls but reject the constructor.
      unsupported = true;
      preferences();
    }
  }
  desktop.onclick = async () => {
    restore();
    if (desktop.getAttribute('aria-checked') === 'true') prefs.desktop = false;
    else {
      try {
        const granted = Notification.permission === 'granted' || (await Notification.requestPermission()) === 'granted';
        restore();
        prefs.desktop = granted;
      } catch {
        unsupported = true;
        prefs.desktop = false;
      }
    }
    save(preferencesKey, prefs);
    preferences();
  };
  sound.onclick = async () => {
    restore();
    prefs.sound = !prefs.sound;
    save(preferencesKey, prefs);
    preferences();
    if (prefs.sound) { await enableAudio(); beep(); }
  };
  $('testAlert').onclick = async () => { await enableAudio(); announce(null); };
  $('markAll').onclick = () => markRead();
  $('bell').onclick = $('toast').onclick = open;
  for (const event of ['pointerdown', 'keydown']) {
    document.addEventListener(event, () => {
      if (prefs.sound && audio?.state !== 'running') enableAudio();
    }, { passive: true });
  }
  window.addEventListener('focus', preferences);
  window.addEventListener('storage', (event) => {
    if (event.key !== historyKey && event.key !== preferencesKey) return;
    restore();
    render();
  });
  i18n.onChange(() => { $('toast').hidden = true; render(); });
  function accept(data) {
    return locked(() => {
      restore();
      const { state: next, fresh } = mergeAlerts(data, state, Date.now());
      if (next !== state) {
        state = next;
        save(historyKey, state);
      }
      render();
      if (fresh.length) announce(fresh[0]);
    });
  }
  restore();
  render();
  if (snapshot) accept(snapshot);
  return { accept };
})();
