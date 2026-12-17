// Shared by the Next.js header and the isolated static review.
export function enhancePublicNavigation(header) {
  if (!header) return;
  const dialog = header.querySelector('[data-nav-dialog]');
  const opener = header.querySelector('[data-nav-open]');
  const closer = header.querySelector('[data-nav-close]');
  const fallback = header.querySelector('[data-nav-fallback]');
  const desktop = matchMedia('(min-width: 801px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const listen = (target, name, handler, options) =>
    target.addEventListener(name, handler, { ...options, signal: listeners.signal });

  const updateScroll = () => { header.toggleAttribute('data-scrolled', scrollY > 12); };
  const updateHash = () => {
    for (const link of header.querySelectorAll('[data-nav-section]')) {
      const target = new URL(link.href, location.href);
      if (target.pathname === location.pathname && location.hash === '#how-it-works') link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  listen(window, 'scroll', updateScroll, { passive: true });
  listen(window, 'hashchange', updateHash);
  updateScroll();
  updateHash();
  if (!dialog?.showModal || !opener || !closer) return () => listeners.abort();

  header.dataset.navReady = '';
  if (fallback) fallback.open = false;
  const root = document.documentElement;
  const body = document.body;
  let unlock, closeTimer;

  function lockScroll() {
    const x = scrollX;
    const y = scrollY;
    const previous = ['position', 'top', 'left', 'width'].map(key => [key, body.style[key]]);
    const overflow = root.style.overflow;
    const behavior = root.style.scrollBehavior;
    Object.assign(body.style, { position: 'fixed', top: `-${y}px`, left: `-${x}px`, width: '100%' });
    root.style.overflow = 'hidden';
    unlock = () => {
      for (const [key, value] of previous) body.style[key] = value;
      root.style.overflow = overflow;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(x, y);
      root.style.scrollBehavior = behavior;
      unlock = undefined;
      updateScroll();
    };
  }

  function open() {
    if (dialog.open || desktop.matches) return;
    dialog.showModal();
    lockScroll();
    opener.setAttribute('aria-expanded', 'true');
    closer.focus({ preventScroll: true });
  }

  function close({ immediate = false, restore = true, after } = {}) {
    if (!dialog.open) return;
    if (dialog.hasAttribute('data-closing') && !immediate) return;
    clearTimeout(closeTimer);
    const finish = () => {
      dialog.close();
      dialog.removeAttribute('data-closing');
      unlock?.();
      opener.setAttribute('aria-expanded', 'false');
      if (restore && !desktop.matches) opener.focus({ preventScroll: true });
      else if (desktop.matches && !after) header.querySelector('a')?.focus({ preventScroll: true });
      after?.();
    };
    if (immediate || reduced.matches || !dialog.animate) finish();
    else {
      dialog.setAttribute('data-closing', '');
      closeTimer = setTimeout(finish, 215);
    }
  }

  listen(opener, 'click', open);
  listen(closer, 'click', () => close());
  listen(dialog, 'cancel', event => { event.preventDefault(); close(); });
  listen(dialog, 'keydown', event => {
    if (event.key !== 'Tab') return;
    // Native modal makes the rest of the page inert. Keep wraparound inside the panel, too.
    const items = [...dialog.querySelectorAll('a[href], button:not([disabled])')];
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  listen(dialog, 'click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
      const target = document.getElementById(url.hash.slice(1));
      if (target) {
        event.preventDefault();
        close({ restore: false, after: () => {
          if (location.hash !== url.hash) history.pushState(null, '', url.hash);
          updateHash();
          if (!target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1');
            target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
          }
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
        } });
        return;
      }
    }
    close({ immediate: true, restore: url.href === location.href });
  });
  listen(desktop, 'change', event => { if (event.matches) close({ immediate: true }); });
  listen(window, 'pagehide', () => close({ immediate: true, restore: false }));

  return () => {
    listeners.abort();
    clearTimeout(closeTimer);
    close({ immediate: true, restore: false });
    delete header.dataset.navReady;
  };
}
