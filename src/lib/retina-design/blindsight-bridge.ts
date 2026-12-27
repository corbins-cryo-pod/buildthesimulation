// The retinal bench paints the RGB camera and two voltage plates synchronously.
// Copy the first pair together so later playback and palette changes cannot alter
// a comparison. The camera is the cortical encoder input, never the voltage map.
function copyFrame(source: HTMLCanvasElement) {
  const frame = document.createElement('canvas');
  frame.width = source.width;
  frame.height = source.height;
  frame.getContext('2d')!.drawImage(source, 0, 0);
  return frame;
}

export function connectBlindsight() {
  const bench = document.getElementById('rd-lab') as HTMLElement & { visionFrame?: string };
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const send = el<HTMLButtonElement>('rd-cortex');
  const busy = el('rd-busy');
  const source = el<HTMLSelectElement>('rd-source');
  const failed = () => !el('rd-fail').hidden || !el('rd-retry').hidden;
  const chamber = el('blindsight');
  let ready = false;
  let pending: 'initial' | 'request' | 'transfer' | undefined = 'initial';
  let imported: { url: string; label: string } | undefined;
  let importError = false;
  const notify = (message: string) => {
    document.dispatchEvent(new CustomEvent('blindsight:error', { detail: { message } }));
  };
  function receive(url: string, label: string) {
    imported = { url, label };
    pending = 'transfer';
    bench.visionFrame = url;
    // The existing trial reads visionFrame on first load or in this event.
    bench.dispatchEvent(new Event('vision-frame'));
  }
  const address = new URL(location.href);
  if (address.searchParams.get('bsSource') === 'transfer') {
    address.searchParams.delete('bsSource');
    history.replaceState(history.state, '', address);
    try {
      const key = 'bts:blindsight:frame';
      const payload = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      const frame = JSON.parse(payload || 'null');
      if (typeof frame?.url !== 'string' || !frame.url.startsWith('data:image/png;base64,')) throw Error();
      receive(frame.url, typeof frame.label === 'string' ? frame.label.slice(0, 80) : 'Device frame');
    } catch {
      importError = true;
      pending = undefined;
    }
  }

  function publish() {
    send.disabled = !busy.hidden || failed();
    if (!ready || !pending) return;
    if (failed()) {
      if (pending !== 'initial') notify('The retinal trial did not load. Choose a different image in the retinal trial and try again.');
      pending = undefined;
      return;
    }
    if (send.disabled) return;
    const initial = pending === 'initial';
    pending = undefined;
    const name = source.value === 'laboratory' && imported && imported.url === bench.visionFrame
      ? imported.label : source.selectedOptions[0]?.textContent;
    const label = (name || 'Retinal trial') + ' · frame ' + (1 + el<HTMLInputElement>('rd-timeline').valueAsNumber);
    const retinaLabel = [el('rd-name-A').textContent, el<HTMLSelectElement>('rd-gap').value + ' µm', el('rd-ends').textContent].join(' · ');
    const detail = {
      initial, label, retinaLabel,
      canvas: copyFrame(el<HTMLCanvasElement>('rd-camera')),
      retina: copyFrame(el<HTMLCanvasElement>('rd-model')),
    };
    document.dispatchEvent(new CustomEvent('blindsight:frame', { detail }));
  }

  // Chip or gap changes in the sticky navigation start a fresh trial. Update
  // the shared scene once the first frame arrives, never on every video tick.
  const scene = chamber.querySelector<HTMLSelectElement>('[data-scene]');
  const state = new MutationObserver(changes => {
    if (!pending && busy.hidden && scene?.value === 'bench' && changes.some(change => change.target === busy)) {
      pending = 'request';
    }
    publish();
  });
  for (const node of [busy, el('rd-retry'), el('rd-fail')]) {
    state.observe(node, { attributes: true, attributeFilter: ['hidden'] });
  }
  function start() {
    ready = true;
    if (importError) {
      notify('The transferred image was unavailable. Select a retinal trial frame or choose a new image.');
    }
    publish();
  }
  // Either component can hydrate first when arriving at the chapter directly.
  if (chamber.dataset.ready === 'true') start();
  else document.addEventListener('blindsight:ready', start, { once: true });
  // Cancel an outstanding request before the user selects a different source.
  chamber.addEventListener('change', event => {
    if ((event.target as Element).matches('[data-scene], [data-file]')) pending = undefined;
  }, true);
  document.addEventListener('blindsight:request', () => {
    pending = 'request';
    publish();
  });
  function jump() {
    if (location.hash === '#blindsight') chamber.scrollIntoView({ block: 'start' });
    else location.hash = 'blindsight';
  }
  send.onclick = () => {
    if (el('rd-play').getAttribute('aria-pressed') === 'true') el('rd-play').click();
    if (el('rd-player').classList.contains('rd-expanded')) el('rd-expand').click();
    pending = 'request';
    publish();
    jump();
  };
  el('vl-cortex').onclick = () => {
    const vision = (el('vision-lab') as HTMLElement & { vision?: {ready:boolean; time:number; seek:(time:number)=>void} }).vision;
    if (!vision?.ready) {
      el('vl-cortex-status').textContent = 'Wait for the visual pathway to finish loading and try again.';
      return;
    }
    el('vl-cortex-status').textContent = '';
    vision.seek(vision.time);
    receive(el<HTMLCanvasElement>('tiny-input').toDataURL(), 'Visual pathway · ' + Math.round(vision.time) + ' ms');
    jump();
  };
}
