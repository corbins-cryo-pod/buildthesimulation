import * as THREE from 'three';

const TAU = 2 * Math.PI;
const downhillAzimuth = .73;
const pulseDuration = .72;

// The outside face of the four projecting entrances is at 16.31 m. The
// crown tops out at 21.52 m. Each set of drops remains outside its envelope,
// including the slant of a streak during gusts.
function createRain(detailed) {
  const count = detailed ? 8400 : 4000;
  const position = new Float32Array(count * 6);
  const parameters = new Float32Array(count * 8);
  for (let i = 0; i < count; ++i) {
    const overhead = Math.random() < .16;
    const angle = Math.random() * TAU;
    const radius = overhead ? Math.sqrt(Math.random()) * 17.3 : 16.8 + 28 * Math.random() ** 1.45;
    const x = radius * Math.sin(angle), z = radius * Math.cos(angle);
    const phase = Math.random(), speed = 9 + Math.random() * 4;
    const length = .24 + Math.random() * .29;
    for (let end = 0; end < 2; ++end) {
      const vertex = 2 * i + end;
      position.set([x, overhead ? 1 : 0, z], vertex * 3);
      parameters.set([phase, speed, length, end], vertex * 4);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('rainDrop', new THREE.BufferAttribute(parameters, 4));
  const uniforms = {
    uTime: {value:0}, uRain: {value:0}, uLight: {value:1}, uFlash: {value:0},
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      attribute vec4 rainDrop;
      uniform float uTime, uRain;
      varying float vEdge, vTail, vDistance;
      void main() {
        bool overhead = position.y > .5;
        float floorY = overhead ? 21.75 : -17.;
        float height = overhead ? 18. : 54.;
        float cycle = fract(rainDrop.x - uTime * rainDrop.y / height);
        float y = cycle * height + rainDrop.w * rainDrop.z * (.76 + .48 * uRain);
        vec2 wind = vec2(.135, -.068) * (.64 + .36 * uRain);
        float gust = sin(uTime * .58 + position.z * .083) * .29;
        vec2 p = position.xz + wind * (y - .5 * height) + vec2(gust, .42 * gust);
        if (!overhead) p *= max(1., 16.65 / max(length(p), .001));
        vec3 world = vec3(p.x, floorY + y, p.y);
        vec4 eye = viewMatrix * vec4(world, 1.);
        vDistance = length(eye.xyz);
        vEdge = smoothstep(0., .035, cycle) * (1. - smoothstep(.96, 1., cycle));
        vTail = mix(1., .16, rainDrop.w);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader:`
      uniform float uRain, uLight, uFlash;
      varying float vEdge, vTail, vDistance;
      void main() {
        float distanceFade = mix(.98, .34, smoothstep(8., 55., vDistance));
        float alpha = uRain * (.28 + .22 * uLight + .23 * uFlash) * vEdge * vTail * distanceFade;
        vec3 rain = mix(vec3(.18,.31,.43), vec3(.56,.72,.81), uLight);
        gl_FragColor = vec4(rain + vec3(.52, .63, .70) * uFlash, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const streaks = new THREE.LineSegments(geometry, material);
  streaks.name = 'Exterior rainfall';
  streaks.frustumCulled = false; // positions are generated vertically in the vertex shader.
  streaks.renderOrder = -2; // opaque terrain first, then rain, then the transparent glass.
  streaks.visible = false;
  return {streaks, uniforms, count};
}

function createBolt() {
  // Reuse one ribbon buffer for the channel and its fainter branches.
  const positions = new Float32Array(6 * 64 * 3);
  const across = new Float32Array(6 * 64);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('across', new THREE.BufferAttribute(across, 1).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending, uniforms:{uFlash:{value:0}},
    vertexShader:`
      attribute float across;
      varying float vAcross;
      void main() {
        vAcross = across;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader:`
      varying float vAcross;
      uniform float uFlash;
      void main() {
        float core = pow(max(0., 1. - abs(vAcross)), 1.7);
        gl_FragColor = vec4(mix(vec3(.24, .46, .81), vec3(1.9, 2.1, 2.35), core), uFlash * core);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const bolt = new THREE.Mesh(geometry, material);
  bolt.name = 'Distant lightning';
  bolt.visible = false;
  bolt.frustumCulled = false;
  bolt.renderOrder = -3;

  function reshape(azimuth) {
    let index = 0;
    function channel(x, y, steps, dx, dy, width, branch) {
      for (let i = 0; i < steps; ++i) {
        const nextX = x + dx + (Math.random() - .5) * 3.1;
        const nextY = y + dy * (.65 + Math.random() * .7);
        const startWidth = width * (1 - .52 * i / steps);
        const endWidth = width * (1 - .52 * (i + 1) / steps);
        const vertices = [[x,y,-startWidth,-1], [x,y,startWidth,1], [nextX,nextY,-endWidth,-1],
          [nextX,nextY,-endWidth,-1], [x,y,startWidth,1], [nextX,nextY,endWidth,1]];
        for (const [px,py,edge,side] of vertices) {
          positions.set([px + edge, py, 0], index * 3);
          across[index++] = side;
        }
        if (branch && (i === 5 || i === 10 || i === 14)) {
          channel(nextX,nextY,6,i === 10 ? -1.72 : 1.65,-1.45,startWidth * .72,false);
        }
        x = nextX;
        y = nextY;
      }
    }
    const drift = (Math.random() < .5 ? -1 : 1) * (.48 + Math.random() * .85);
    channel(0,59,22,drift,-2.35,.50,true);
    geometry.setDrawRange(0,index);
    geometry.attributes.position.needsUpdate = geometry.attributes.across.needsUpdate = true;
    const distance = 100 + 18 * Math.random();
    bolt.position.set(Math.sin(azimuth) * distance, 0, Math.cos(azimuth) * distance);
    bolt.rotation.y = azimuth;
  }
  return {bolt, reshape};
}

function createStormAudio() {
  let context, noise, bed, master;
  let enabled = false, active = true, weather = 'clear';
  const rainNodes = [], rolls = new Set();

  function clearRolls() {
    for (const roll of rolls) {
      roll.source.onended = null;
      roll.source.stop();
      for (const node of roll.nodes) node.disconnect();
    }
    rolls.clear();
  }
  function sync() {
    if (!context) return;
    const now = context.currentTime;
    bed.gain.setTargetAtTime(weather === 'storm' ? .17 : weather === 'rain' ? .105 : 0, now, .22);
    master.gain.setTargetAtTime(enabled && active ? .60 : 0, now, .035);
  }
  function unlock() {
    if (!enabled || !active) return;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      // Independent noise in each ear gives the glazed roof a diffuse rain bed.
      noise = context.createBuffer(2, Math.floor(context.sampleRate * 2.9), context.sampleRate);
      for (let ch = 0; ch < 2; ++ch) {
        const data = noise.getChannelData(ch);
        for (let i = 0; i < data.length; ++i) data[i] = Math.random() * 2 - 1;
      }
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const low = context.createBiquadFilter(), rumbleCut = context.createBiquadFilter();
      low.type = 'lowpass'; low.frequency.value = 3400; low.Q.value = .55;
      rumbleCut.type = 'highpass'; rumbleCut.frequency.value = 390;
      bed = context.createGain(); bed.gain.value = 0;
      source.connect(rumbleCut).connect(low).connect(bed).connect(master);
      rainNodes.push(source,rumbleCut,low,bed);
      source.start();
    }
    if (context.state !== 'running') context.resume().catch(() => {});
    sync();
  }
  function thunder(azimuth, distance) {
    if (!enabled || !active || context?.state !== 'running' || weather !== 'storm') return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = .44 + Math.random() * .21;
    const filter = context.createBiquadFilter(), envelope = context.createGain();
    filter.type = 'lowpass'; filter.Q.value = .60;
    filter.frequency.setValueAtTime(250 + (1300-distance) * .38,now);
    filter.frequency.exponentialRampToValueAtTime(62,now+3.9);
    const strength = 1.4 * (770 / distance);
    const gain = envelope.gain;
    gain.setValueAtTime(.0001,now);
    gain.exponentialRampToValueAtTime(strength,now+.12);
    gain.exponentialRampToValueAtTime(strength*.29,now+.55);
    gain.exponentialRampToValueAtTime(strength*.64,now+1.05);
    gain.exponentialRampToValueAtTime(strength*.25,now+1.79);
    gain.exponentialRampToValueAtTime(.0001,now+4.35);
    source.connect(filter).connect(envelope);
    const panner = context.createStereoPanner?.();
    if (panner) envelope.connect(panner).connect(master);
    else envelope.connect(master);
    const roll = {source, azimuth, panner, nodes:[source,filter,envelope,...(panner ? [panner] : [])]};
    rolls.add(roll);
    source.onended = () => {
      rolls.delete(roll);
      for (const node of roll.nodes) node.disconnect();
    };
    source.start(now,Math.random() * noise.duration);
    source.stop(now+4.4);
  }
  return {
    unlock, thunder,
    setSound(value, userGesture = true) {
      enabled = value;
      if (enabled && userGesture) unlock();
      else {
        if (!enabled) clearRolls();
        sync();
      }
    },
    setWeather(value) {
      weather = value;
      if (value !== 'storm') clearRolls();
      sync();
    },
    setActive(value) {
      active = value;
      if (active && context && enabled) unlock();
      else if (!active) {
        clearRolls();
        sync();
        if (context?.state === 'running') context.suspend().catch(() => {});
      }
    },
    setHeading(forward) {
      if (!forward || !rolls.size) return;
      const length = Math.hypot(forward.x,forward.z);
      if (length < .01) return;
      for (const {panner, azimuth} of rolls) if (panner) {
        const pan = (forward.x * Math.cos(azimuth) - forward.z * Math.sin(azimuth)) / length;
        panner.pan.setTargetAtTime(THREE.MathUtils.clamp(pan,-.88,.88),context.currentTime,.065);
      }
    },
    dispose() {
      if (!context) return;
      clearRolls();
      rainNodes[0].stop();
      for (const node of rainNodes) node.disconnect();
      master.disconnect();
      context.close().catch(() => {});
      context = null;
    },
  };
}

export function createPalaceStorm({scene, detailed}) {
  const {streaks, uniforms, count} = createRain(detailed);
  const {bolt, reshape} = createBolt();
  const audio = createStormAudio();
  const light = new THREE.DirectionalLight(0xbad8ff,0);
  light.name = 'Lightning on canopy and glass';
  light.visible = false;
  scene.add(streaks,bolt,light);
  let weather = 'clear', allowLightning = true, active = true, disposed = false;
  let rain = 0, elapsed = 0, nextStrike = 0, flashAge = Infinity, flash = 0;
  let thunderDelay = Infinity, distance = 0, azimuth = downhillAzimuth;

  function extinguish() {
    flashAge = Infinity;
    flash = light.intensity = uniforms.uFlash.value = bolt.material.uniforms.uFlash.value = 0;
    bolt.visible = false;
  }
  function setWeather(value) {
    if (disposed || !['clear','rain','storm'].includes(value) || weather === value) return;
    weather = value;
    audio.setWeather(value);
    extinguish();
    light.visible = value === 'storm' && allowLightning;
    thunderDelay = Infinity;
    nextStrike = 3.2 + Math.random() * 1.4;
    streaks.geometry.setDrawRange(0,2 * (value === 'rain' ? Math.floor(count*.70) : count));
  }
  function setLightning(enabled) {
    allowLightning = !!enabled;
    light.visible = weather === 'storm' && allowLightning;
    if (!allowLightning) extinguish();
  }
  function update(dt,eye,forward,daylight=1) {
    if (disposed || !active || !Number.isFinite(dt) || dt < 0) return 0;
    const goal = weather === 'storm' ? 1 : weather === 'rain' ? .69 : 0;
    rain += (goal - rain) * -Math.expm1(-4.4 * dt);
    if (Math.abs(goal-rain) < .002) rain = goal;
    streaks.visible = rain > 0;
    uniforms.uRain.value = rain;
    uniforms.uLight.value = THREE.MathUtils.clamp(daylight,0,1);
    if (streaks.visible) {
      elapsed += dt;
      uniforms.uTime.value = elapsed;
    }
    if (weather !== 'storm') return 0;

    if (Number.isFinite(thunderDelay)) {
      thunderDelay -= dt;
      if (thunderDelay <= 0) {
        audio.thunder(azimuth,distance);
        thunderDelay = Infinity;
      }
    }
    nextStrike -= dt;
    if (nextStrike <= 0) {
      nextStrike = 12 + 11 * Math.random();
      azimuth = downhillAzimuth + (Math.random()-.5) * .9;
      // Scale a distant channel into the scene's far clip; retain the actual
      // distance for the thunder delay and roll-off.
      distance = 650 + 570 * Math.random();
      const listenerOffset = eye ? eye.x*Math.sin(azimuth) + eye.z*Math.cos(azimuth) : 0;
      thunderDelay = Math.max(0,distance-listenerOffset) / 343;
      if (allowLightning) {
        reshape(azimuth);
        light.position.set(Math.sin(azimuth),.58,Math.cos(azimuth));
        flashAge = 0;
      }
    }
    if (flashAge < pulseDuration) {
      flashAge += dt;
      const rise = THREE.MathUtils.smoothstep(flashAge,0,.095);
      const fade = 1 - THREE.MathUtils.smoothstep(flashAge,.095,pulseDuration);
      flash = rise * fade * fade;
      uniforms.uFlash.value = flash;
      light.intensity = 1.15 * flash;
      bolt.material.uniforms.uFlash.value = Math.min(1,flash*1.22);
      bolt.visible = flash > .008;
    } else if (flash) extinguish();
    audio.setHeading(forward);
    return flash;
  }
  return {
    setWeather, setLightning, update,
    get flash() { return flash; },
    setSound:audio.setSound,
    unlockAudio:audio.unlock,
    setActive(value) {
      if (active === value) return;
      active = value;
      if (!active) {
        extinguish();
        thunderDelay = Infinity;
      }
      audio.setActive(active);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      audio.dispose();
      scene.remove(streaks,bolt,light);
      for (const object of [streaks,bolt]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      light.dispose();
    },
  };
}
