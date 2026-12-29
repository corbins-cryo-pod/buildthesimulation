import {paint} from './visual.js';
import {prepare, result} from './data.js';
import {mountInstruments} from './instruments.js';

const sections = [...document.querySelectorAll('[data-section]')];
const links = [...document.querySelectorAll('.bookmarks a[href^="#"]')];
const jump = document.querySelector('.quick-jump select');
const bookmarks = document.querySelector('.bookmarks');
let current = -1;
function highlight() {
  const index = Math.max(0, sections.findLastIndex(s => s.getBoundingClientRect().top <= 95));
  if (current === index) return;
  links[current]?.removeAttribute('aria-current');
  current = index;
  const link = links[index];
  link.setAttribute('aria-current', 'location');
  jump.value = sections[index].id;
  const offset = link.offsetTop - bookmarks.scrollTop;
  if (offset < 0 || offset + link.offsetHeight > bookmarks.clientHeight)
    bookmarks.scrollTop = link.offsetTop - bookmarks.clientHeight / 2;
}
jump.onchange = () => { location.hash = jump.value; };
window.addEventListener('scroll', highlight, {passive:true});
window.addEventListener('resize', highlight);
highlight();
mountInstruments();

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const figures = [...document.querySelectorAll('[data-chapter]')];
const players = new Map();
let active;

function figure(root, index) {
  const c = JSON.parse(root.dataset.chapter);
  const find = selector => root.querySelector(selector);
  const canvas = find('canvas'), scrub = find('input'), status = find('[role=status]');
  const play = find('[data-play]'), tour = find('[data-tour]'), speed = find('[data-speed]');
  const options = find('.options'), caption = find('figcaption span');
  let data, loading, moving = false, guided = false, frame, clock;
  let mode = c.initial || 0, mask = 255, angle = 0, rate = 1, fraction = reduced.matches ? 1 : 0;
  let firstVisit = true, visible = false;
  function draw() {
    if (!data) return;
    const text = paint(canvas, c, data, mode, fraction, angle, mask);
    if (text !== caption.textContent) caption.textContent = text;
    scrub.value = Math.round(fraction * 10000);
    scrub.setAttribute('aria-valuetext', (fraction*c.seconds).toFixed(1)+' seconds');
    find('time').textContent = '0:' + String(Math.floor(fraction*c.seconds)).padStart(2,'0');
  }
  function controls() {
    play.textContent = moving ? 'Ⅱ' : '▶';
    play.setAttribute('aria-label', moving ? 'Pause animation' : 'Play animation');
    tour.textContent = guided ? 'Pause tour' : 'Play tour';
  }
  function pause() {
    moving = guided = false;
    cancelAnimationFrame(frame);
    controls();
    if (active === player) active = null;
  }
  function tick(now) {
    if (now-clock >= 1000/32) {
      fraction = Math.min(1, fraction + Math.min(150, now-clock)*rate/(1000*c.seconds));
      clock = now;
      draw();
      if (fraction === 1) {
        const next = guided && players.get(figures[index+1]);
        pause();
        if (next) {
          const chapter = figures[index+1].closest('article');
          history.replaceState(null, '', '#'+chapter.id);
          chapter.scrollIntoView();
          next.start(true);
        }
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  async function start(all = false) {
    active?.pause();
    active = player;
    guided = all;
    firstVisit = false;
    if (!data) await load();
    if (!data || active !== player) return;
    if (fraction >= 1) fraction = 0;
    moving = true;
    clock = performance.now();
    controls();
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    find('.measurement strong').textContent = result(c, data, mode);
    options.querySelectorAll('button').forEach((button, n) => {
      if (c.visual !== 'commands' || n < 8)
        button.setAttribute('aria-pressed', c.visual === 'commands' ? !!(mask & (1<<n)) : mode === n);
    });
    draw();
  }
  function button(title, click, label) {
    const el = document.createElement('button');
    el.textContent = title;
    if (label) el.setAttribute('aria-label',label);
    el.onclick = click;
    options.append(el);
  }
  function settings() {
    options.replaceChildren();
    if (c.visual === 'commands') {
      const select = value => { pause(); mask = value; fraction = 1; refresh(); };
      data.ids.forEach((id,n) => button(n+1, () => select(mask ^ (1<<n)), 'Request neuron '+id));
      button('None', () => select(0));
      button('All', () => select(255));
    } else if (c.modes) {
      options.append(c.control);
      c.modes.forEach((label,n) => button(label, () => {
        mode = n;
        if (!moving) fraction = 1;
        refresh();
      }));
    }
    refresh();
  }
  function load() {
    if (loading) return loading;
    status.textContent = 'Loading replay…';
    loading = prepare(c.visual).then(d => {
      data = d;
      settings();
      status.hidden = true;
      play.disabled = scrub.disabled = false;
      if (firstVisit && visible && !reduced.matches && !active) start();
    }).catch(error => {
      pause(); loading = data = null;
      console.error(error);
      status.innerHTML = '<button>Retry replay</button>';
      status.firstChild.onclick = load;
    });
    return loading;
  }
  play.onclick = () => moving ? pause() : start();
  tour.onclick = () => guided ? pause() : start(true);
  find('[data-replay]').onclick = () => { fraction = 0; start(); };
  speed.onclick = () => { rate = rate===1 ? 1.5 : rate===1.5 ? 2 : rate===2 ? .5 : 1; speed.textContent = rate+'×'; };
  scrub.oninput = () => { pause(); fraction = scrub.valueAsNumber/10000; draw(); };
  const rotate = find('[data-rotate]');
  if (rotate) {
    let drag;
    canvas.classList.add('rotatable');
    rotate.onclick = () => {angle=0; draw();};
    canvas.onpointerdown = e => {drag=[e.clientX,angle]; canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove = e => {if(drag){angle=drag[1]+(e.clientX-drag[0])*.009; draw();}};
    canvas.onlostpointercapture = () => {drag=null;};
  }
  const copy = find('[data-copy]');
  copy.onclick = async () => {
    const url = location.href.split('#')[0]+'#'+c.id;
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent='Link copied';
      setTimeout(() => {copy.textContent='Copy chapter link';},1700);
    } catch { prompt('Copy this chapter link',url); }
  };
  new ResizeObserver(draw).observe(canvas);
  const player = {load, start, pause, observe(inView) {
    visible = inView;
    if (!visible) pause();
    else if (data && firstVisit && !reduced.matches && !active) start();
  }};
  return player;
}

const preload = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) if (isIntersecting) {
    preload.unobserve(target);
    players.get(target).load();
  }
}, {rootMargin: '650px 0px'});
const playback = new IntersectionObserver(entries => {
  for (const {target,isIntersecting} of entries)
    players.get(target.closest('[data-chapter]')).observe(isIntersecting);
});
figures.forEach((root,i) => {
  players.set(root,figure(root,i));
  preload.observe(root);
  playback.observe(root.querySelector('canvas'));
});
document.addEventListener('visibilitychange', () => {if(document.hidden) active?.pause();});
window.addEventListener('hashchange', () => active?.pause());
