// Each original instrument owns its document (and its control IDs), while
// this page owns navigation, theme and scrolling.
export function mountInstruments() {
  const slots = [...document.querySelectorAll('.workstation[data-url]')];
  const paths = new Map();
  for (const slot of slots) {
    if (!paths.has(slot.dataset.url)) paths.set(slot.dataset.url, slot.parentElement.id);
  }
  const theme = () => document.documentElement.dataset.theme;
  const idle = new Set();
  const mounted = new Map();
  function mount(slot) {
    if (mounted.has(slot)) return;
    let resize;
    const state = {edited:false, dispose() {
      resize?.disconnect();
      // Reserve the measured space so earlier studies never move the reader.
      slot.style.minHeight = slot.offsetHeight + 'px';
      frame.remove();
      mounted.delete(slot);
    }};
    mounted.set(slot, state);
    const frame = document.createElement('iframe');
    const status = slot.querySelector('[role=status]');
    status.hidden = false;
    frame.title = slot.dataset.name;
    frame.allowFullscreen = true;
    frame.style.visibility = 'hidden';
    frame.onload = () => {
      const doc = frame.contentDocument;
      const body = doc?.body;
      if (!body?.querySelector('main')) {
        state.dispose();
        status.innerHTML = '<button>Reload instrument</button>';
        status.firstChild.onclick = () => mount(slot);
        return;
      }
      const keep = () => { state.edited = true; };
      for (const event of ['pointerdown','keydown','input']) {
        doc.addEventListener(event, keep, {capture:true, once:true});
      }
      doc.documentElement.dataset.theme = theme();
      const css = doc.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/simulations/neuron-selectivity/instrument.css';
      const size = () => {
        if (doc.fullscreenElement) return;
        const height = Math.ceil(body.getBoundingClientRect().height);
        if (height > 0) frame.style.height = height + 'px';
      };
      const show = () => {
        if (!frame.isConnected) return;
        size();
        slot.style.minHeight = '0';
        resize = new ResizeObserver(size);
        resize.observe(body);
        doc.addEventListener('fullscreenchange',size);
        frame.style.visibility = 'visible';
        status.hidden = true;
      };
      css.onload = css.onerror = show;
      doc.head.append(css);
      // Links between instruments and reports stay in the same scroll.
      doc.addEventListener('click', e => {
        const link = e.target.closest('a[href]');
        if (!link || e.defaultPrevented || link.hasAttribute('download') || link.protocol === 'blob:' || link.protocol === 'data:') return;
        const url = new URL(link.href);
        const note = url.pathname.match(/\/PALACE_(\w+)\.md$/);
        const target = note ? 'report-' + note[1].toLowerCase() : paths.get(url.pathname+url.search);
        if (target && document.getElementById(target)) {
          e.preventDefault();
          location.hash = target;
        } else if (!link.getAttribute('href').startsWith('#')) {
          link.target = '_top';
        }
      });
    };
    frame.src = slot.dataset.url;
    slot.append(frame);
  }
  const observer = new IntersectionObserver(entries => {
    // Keep instruments people have used. Reclaim untouched ones as they
    // scroll away, leaving the last two in place for quick backtracking.
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting) {
        idle.delete(target);
        mount(target);
      } else if (mounted.has(target)) idle.add(target);
    }
    while (idle.size > 2) {
      const slot = idle.values().next().value;
      idle.delete(slot);
      const state = mounted.get(slot);
      if (state && !state.edited) state.dispose();
    }
  }, {rootMargin:'1000px 0px'});
  slots.forEach(slot => observer.observe(slot));
  window.addEventListener('bts:themechange', () => {
    for (const frame of document.querySelectorAll('.workstation iframe')) {
      const doc = frame.contentDocument;
      if (doc) doc.documentElement.dataset.theme = theme();
    }
  });
}
