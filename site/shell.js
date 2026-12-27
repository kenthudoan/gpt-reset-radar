// Navigation and project support work independently of the published snapshot.
(() => {
  const get = (id) => document.getElementById(id);
  const menu = get('drawer');
  const sidebar = get('sidebar');
  const mobile = matchMedia('(max-width: 900px)');

  get('openMenu').onclick = () => {
    menu.append(sidebar);
    menu.showModal();
    get('closeMenu').focus();
  };
  get('closeMenu').onclick = () => menu.close();
  menu.onclose = () => get('tong-quan').before(sidebar);
  mobile.addEventListener('change', () => menu.close());
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    });
  });

  const links = [...sidebar.querySelectorAll('nav a[href^="#"]')];
  const targets = links.map((a) => get(a.hash.slice(1)));
  let preferred = location.hash;
  function trackSection() {
    // The chart and calendar share one row on wide screens.
    const threshold = mobile.matches ? 94 : 48;
    let current = 0;
    targets.forEach((target, index) => {
      if (target.getClientRects().length && target.getBoundingClientRect().top <= threshold) {
        if (target.offsetTop !== targets[current].offsetTop || links[index].hash === preferred) {
          current = index;
        }
      }
    });
    if (
      window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2 &&
      scrollY > 0 &&
      targets.at(-1).getClientRects().length
    )
      current = links.length - 1;
    links.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  links.forEach((link) =>
    link.addEventListener('click', () => {
      preferred = link.hash;
      menu.close();
      trackSection();
    }),
  );
  window.addEventListener('hashchange', () => {
    preferred = location.hash;
    trackSection();
  });
  window.addEventListener('scroll', trackSection, { passive: true });
  window.addEventListener('resize', trackSection);
  window.addEventListener('load', trackSection);

  const theme = get('theme');
  const root = document.documentElement;
  const syncTheme = () => theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  syncTheme();
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    syncTheme();
    try {
      localStorage.setItem('radar-theme', root.dataset.theme);
    } catch {
      /* Private mode */
    }
  };

  const support = get('donate');
  const message = get('confirmation');
  const reminder = message.textContent;
  const account = get('account');
  const copy = get('copy');
  if (typeof support.showModal === 'function') {
    document.querySelectorAll('.support').forEach(
      (link) =>
        (link.onclick = (event) => {
          event.preventDefault();
          message.textContent = reminder;
          support.showModal();
        }),
    );
    get('dismiss').onclick = (event) => {
      if (!support.open) return;
      event.preventDefault();
      support.close();
    };
  }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(account.textContent);
      message.textContent = 'Đã sao chép số tài khoản ' + account.textContent + '.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(account);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      message.textContent = 'Đã chọn số tài khoản. Hãy dùng lệnh Sao chép trên thiết bị.';
    }
  };
  get('qr').onerror = () => {
    get('qr').hidden = true;
    support.querySelector('a[download]').hidden = true;
    support.querySelector('p').textContent =
      'Không tải được mã VietQR. Bạn có thể sao chép số tài khoản bên dưới.';
  };
  if (get('qr').complete && !get('qr').naturalWidth) get('qr').onerror();

  get('retry').onclick = () => get('refresh').click();
  get('refresh').onclick = () => {
    get('refresh').disabled = true;
    get('health').textContent = 'Đang tải lại dữ liệu…';
    location.reload();
  };
})();
