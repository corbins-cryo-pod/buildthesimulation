import workerUrl from '../../../workbench/optogenetics/src/worker.js?worker&url';
import advancedUrl from '../../../workbench/optogenetics/src/advanced/worker.js?worker&url';

// Both editions use the same experiments. The website lets Vite emit the workers
// as cacheable assets, while the self-contained download builds its own blobs.
const lab = document.getElementById('lab');
lab.dataset.worker = workerUrl;
lab.dataset.advancedWorker = advancedUrl;
const start = document.getElementById('opto-start');
const index = document.querySelector('.lab-index');
const title = document.querySelector('.lab-title');
const tabs = [...index.querySelectorAll('[data-chapter]')];
const rows = [...document.querySelectorAll('[data-for-chapter]')];
// Keep both the run button and the preset available when the settings fold on mobile.
const controls = document.getElementById('array-controls');
const toggle = document.createElement('button');
toggle.id = 'array-toggle';
toggle.type = 'button';
toggle.className = 'mobile-controls-toggle';
toggle.setAttribute('aria-controls', 'array-controls');
function showSettings(expanded) {
  controls.dataset.expanded = String(expanded);
  toggle.setAttribute('aria-expanded', String(expanded));
  toggle.textContent = expanded ? 'Hide experiment controls −' : 'Experiment controls +';
}
toggle.addEventListener('click', () => showSettings(controls.dataset.expanded !== 'true'));
document.getElementById('array-run').after(toggle);
showSettings(false);

const selected = () => tabs.find(t => t.getAttribute('aria-pressed') === 'true')?.dataset.chapter;

function highlight(id, href) {
  for (const row of rows) {
    row.hidden = row.dataset.forChapter !== id;
    for (const link of row.querySelectorAll('a')) {
      if (link.hash === href) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
}

function returnToChapters() {
  // A sticky element reports its pinned position. Use the title's lower edge instead.
  const top = title.getBoundingClientRect().bottom;
  if (top < 0) window.scrollBy({top, behavior: 'instant'});
}

let navigating = false;
function route(initial = false) {
  const [id, target] = (location.hash.slice(1) || 'advanced').split('/');
  const tab = tabs.find(t => t.dataset.chapter === id);
  if (!tab) return;
  // The original tab handlers also stop playback and cancel incompatible jobs.
  if (selected() !== id) {
    navigating = true;
    try { tab.click(); } finally { navigating = false; }
  }
  highlight(id, location.hash);
  const row = rows.find(row => row.dataset.forChapter === id);
  const section = target && row?.querySelector('a[aria-current]') ? document.getElementById(target) : null;
  if (section) {
    if (target === 'array-controls') showSettings(true);
    if (section instanceof HTMLDetailsElement) section.open = true;
    if (target === 'experiment-controls' && section.dataset.expanded === 'false') {
      document.getElementById('toggle-controls').click();
    }
    section.tabIndex = -1;
    section.focus({preventScroll:true});
    section.scrollIntoView({block:'start'});
  } else if (!initial) returnToChapters();
}

async function startLab() {
  // Honor the prior local preference on the first visit without overriding a site theme.
  try {
    const legacy = localStorage.getItem('bts-opto-theme');
    if (['dark','light'].includes(legacy) && !localStorage.getItem('bts_theme')) {
      if (legacy !== document.documentElement.dataset.theme) document.getElementById('themeToggle').click();
      else localStorage.setItem('bts_theme',legacy);
    }
  } catch { /* The site theme also works without storage. */ }
  await import('../../../workbench/optogenetics/src/app.js');
  start.remove();
  // Selecting the open chapter also returns from one of its anchored subsections.
  index.addEventListener('click', event => {
    const tab = event.target.closest('[data-chapter]');
    if (navigating || !tab || tab.dataset.chapter !== selected()) return;
    if (location.hash.includes('/')) {
      history.pushState(null, '', '#'+selected());
      highlight(selected(), location.hash);
    }
    returnToChapters();
  });
  lab.addEventListener('opto:workspace', ({detail:id}) => {
    // Includes opening a calculated sweep trial or importing a different assay.
    if (!navigating && location.hash.slice(1).split('/')[0] !== id) history.pushState(null,'','#'+id);
    highlight(id, location.hash);
  });
  window.addEventListener('hashchange', () => route());
  document.querySelector('.laboratory').addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash) {
      event.preventDefault();
      route();
    }
  });
  route(true);
}
startLab().catch(error => {
  console.error(error);
  start.textContent = 'The laboratory could not start. Reload this page or open the offline edition.';
  start.setAttribute('role','alert');
});
