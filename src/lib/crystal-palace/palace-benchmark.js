// Fits the wide reference by matching the gallery pendants, louver centres,
// cleanroom corner and optical bench. These are visitor poses, in metres.
export const palaceViews = Object.freeze({
  reference: {id:'instrument-aisle', label:'Instrument aisle · north windows',
    x:7.8036, y:0, z:-.5978, yaw:-.26806, pitch:.19698},
  worktop: {id:'instrument-worktop', label:'Instrument aisle · stainless bench',
    x:7.87, y:0, z:-3.88, yaw:-.24, pitch:-.4},
  cleanroom: {id:'fabrication-study', label:'Microfabrication · bench study',
    x:-4.84, y:0, z:-4.84, yaw:-.60, pitch:.035},
});

export function summarizeFrames(samples) {
  const sorted = [...samples].sort((a,b)=>a-b);
  const at = fraction => sorted[Math.ceil(sorted.length*fraction)-1];
  return {
    frames: samples.length,
    medianMs: at(.5),
    p95Ms: at(.95),
    fps: 1000 * samples.length / samples.reduce((a,b)=>a+b,0),
  };
}

// Optional instrumentation only. Count the whole frame including cached
// shadow refreshes and fullscreen passes. Time between animation callbacks
// includes the browser compositor, application and any missed refreshes.
export function createPalaceBenchmark(root, renderer) {
  const output = document.createElement('div');
  output.className = 'palace-benchmark';
  const line = document.createElement('div'), headset = document.createElement('div');
  output.append(line,headset);
  const stage = root.querySelector('.palace-stage');
  stage.classList.add('palace-study');
  stage.after(output);
  renderer.info.autoReset = false;
  let previous, warmup, profile, lastCount, calls, triangles;
  const samples = [];
  function reset() {
    previous = undefined;
    warmup = 60;
    samples.length = calls = triangles = 0;
  }
  reset();
  function record(time, mode, count) {
    const xr = renderer.xr.isPresenting;
    const name = xr ? 'XR' : mode;
    if (profile !== name || lastCount !== count) {
      reset();
      profile = name;
      lastCount = count;
      line.textContent = 'Warming up · ' + name + ' · ' + count + ' working models';
    }
    const duration = time - previous;
    previous = time;
    if (warmup > 0) { warmup--; return; }
    if (!(duration > 0)) return;
    samples.push(duration);
    calls += renderer.info.render.calls;
    triangles += renderer.info.render.triangles;
    if (samples.length < 120) return;
    const summary = summarizeFrames(samples);
    const result = {...summary, profile, models:count, calls:Math.round(calls / samples.length),
      triangles:Math.round(triangles / samples.length), width:renderer.domElement.width, height:renderer.domElement.height};
    const row = xr ? headset : line;
    row.dataset.result = JSON.stringify(result);
    row.textContent = [name, result.width+' × '+result.height, result.fps.toFixed(1)+' fps',
      result.medianMs.toFixed(2)+' ms median', result.p95Ms.toFixed(2)+' ms p95',
      result.calls.toLocaleString()+' draws', result.triangles.toLocaleString()+' triangles',
      count+' working models'].join(' · ');
    samples.length = calls = triangles = 0;
  }
  return {record,reset};
}
