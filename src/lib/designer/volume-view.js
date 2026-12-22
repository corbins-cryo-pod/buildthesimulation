import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { arrangeVolume, buildVolume, physicalAssembly, releaseVolume, setDetail } from './volume.js';
import { bendPreview } from './volume-bend.js';
import { drawOverlay, roundStep, sectionPlane } from './volume-annotation.js';

function draftingGrid() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      spacing: { value: 1 },
      origin: { value: new T.Vector2() },
      fade: { value: 1 },
      resolution: { value: new T.Vector2() },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        point = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform vec2 origin;
      uniform float spacing;
      uniform float fade;
      uniform vec2 resolution;
      float line(vec2 p) {
        vec2 d = abs(fract(p - .5) - .5) / max(vec2(1.e-6), fwidth(p));
        return 1. - smoothstep(.0, 1., min(d.x, d.y));
      }
      void main() {
        vec2 p = (point + origin) / spacing;
        float falloff = 1. - smoothstep(.05, .87, length(gl_FragCoord.xy / resolution - .5));
        float lines = .105 * line(p) + .16 * line(p / 5.);
        float sharp = 1. - smoothstep(.3, 3., max(fwidth(p.x), fwidth(p.y)));
        gl_FragColor = vec4(.44, .67, .69, lines * sharp * fade * falloff);
      }`,
  });
  const grid = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
  grid.renderOrder = -10;
  return grid;
}

function setLight(scene, position, color, power) {
  const light = new T.DirectionalLight(color, power);
  light.position.copy(position);
  scene.add(light);
  return light;
}
const vector = (x, y, z) => new T.Vector3(x, y, z);

export function mountVolume(canvas, overlay, onError) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw Error('WebGL 2 is unavailable in this browser.');
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.setClearColor(0x0b1920);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera();
  camera.position.set(0.5, 1.3, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.zoomToCursor = true;
  controls.minZoom = 0.05;
  controls.maxZoom = 10000;
  controls.rotateSpeed = 0.7;
  const ctx = overlay.getContext('2d');
  const clip = new T.Plane(),
    ray = new T.Raycaster();
  const grid = draftingGrid();
  const shadow = new T.Mesh(grid.geometry, new T.ShadowMaterial({ color: 0x00090e, opacity: 0.58 }));
  shadow.receiveShadow = true;
  shadow.material.depthWrite = false;
  shadow.renderOrder = -9;
  scene.add(grid, shadow, new T.HemisphereLight(0xe7f6ff, 0xe2c49d, 1.15));
  const sunDirection = vector(-1, 2.2, 0.7).normalize();
  const sun = setLight(scene, sunDirection, 0xffedcd, 1.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00035;
  sun.shadow.radius = 3;
  scene.add(sun.target);
  setLight(scene, vector(0.45, 0.6, -1.4), 0xaddffc, 0.92);
  setLight(scene, vector(1, 0.15, 0.2), 0xffdaaf, 0.56);

  const softbox = new T.PointLight(0xfff1cc);
  const rim = new T.PointLight(0x9bdcfa);
  scene.add(softbox, rim);

  let model,
    bounds,
    props,
    section,
    frame,
    animation,
    bend,
    stopped = false;
  let width,
    height,
    userView = false,
    orbiting = false,
    pointer,
    hover;
  const direction = () => camera.position.clone().sub(controls.target).normalize();
  const drawHud = () => drawOverlay(ctx, camera, model, clip, section, props, hover, bounds, bend?.map);
  function paint() {
    if (!model || stopped || !width || !height) return;
    const scale = (width * camera.zoom) / (camera.right - camera.left);
    if (!bend)
      setDetail(
        model,
        Math.abs(direction().y) > 0.1 ? scale * renderer.getPixelRatio() : Infinity,
        section && props.axis === 'Z' ? section.corners[0].y : null
      );
    const step = roundStep(23 / scale);
    grid.material.uniforms.spacing.value = step;
    grid.material.uniforms.fade.value = Math.min(1, Math.max(0, direction().y * 3));
    shadow.visible = direction().y > 0 && props.options.showSubstrate !== false;
    renderer.render(scene, camera);
    drawHud();
  }
  function schedule() {
    if (frame || stopped) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      try {
        paint();
      } catch (error) {
        onError(error.message);
      }
    });
  }

  function lights() {
    const center = bounds.getCenter(new T.Vector3()),
      size = model.span;
    softbox.position.copy(center).addScaledVector(vector(-0.35, 0.56, -0.47), size);
    softbox.intensity = 0.58 * size * size;
    rim.position.copy(center).addScaledVector(vector(0.48, 0.26, 0.3), size);
    rim.intensity = 0.22 * size * size;
    grid.position.set(center.x, bounds.min.y - size * 0.036, center.z);
    grid.scale.setScalar(size * 20);
    grid.material.uniforms.origin.value.set(model.origin.x, model.origin.y);
    shadow.position.copy(grid.position);
    shadow.scale.setScalar(size * 2);
    sun.position.copy(center).addScaledVector(sunDirection, 2.2 * size);
    sun.target.position.copy(center);
    const extent = size * 0.9;
    Object.assign(sun.shadow.camera, {
      left: -extent,
      right: extent,
      top: extent,
      bottom: -extent,
      near: size * 0.1,
      far: size * 4,
    });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }

  function setFrustum() {
    const half = model.span / 2;
    Object.assign(camera, {
      left: (-half * width) / height,
      right: (half * width) / height,
      top: half,
      bottom: -half,
      near: half * 0.1,
      far: half * 15,
    });
    camera.updateProjectionMatrix();
  }
  function fit(dir = direction()) {
    if (!model) return;
    userView = false;
    const center = bounds.getCenter(new T.Vector3());
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(dir, 3.5 * model.span);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    // Orthographic extents along the screen basis, including the exploded height.
    const size = bounds.getSize(new T.Vector3()),
      e = camera.matrixWorld.elements;
    const extent = (i) => Math.abs(e[i]) * size.x + Math.abs(e[i + 1]) * size.y + Math.abs(e[i + 2]) * size.z;
    camera.zoom =
      Math.min((camera.right - camera.left) / extent(0), (camera.top - camera.bottom) / extent(4)) *
      (props.dimensions ? 0.71 : 0.82);
    camera.updateProjectionMatrix();
    controls.update();
    schedule();
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (w === width && h === height && dpr === renderer.getPixelRatio()) return;
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    grid.material.uniforms.resolution.value.set(canvas.width, canvas.height);
    overlay.width = canvas.width;
    overlay.height = canvas.height;
    if (!model) return;
    setFrustum();
    if (!userView) fit();
    schedule();
  }
  function defaultOrientation() {
    if (bend) return (bend.axis === 'X' ? vector(0.42, 0.76, 1.3) : vector(1.3, 0.76, 0.42)).normalize();
    const s = model.bounds.getSize(new T.Vector3());
    if (s.y > Math.min(s.x, s.z) * 0.3) return vector(-0.85, 0.88, 1.45).normalize();
    if (s.z > s.x * 1.15) return vector(-1.2, 1.55, 0.44).normalize();
    return vector(0.37, 1.25, 1).normalize();
  }
  function orient(dir) {
    cancelAnimationFrame(animation);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fit(dir);
      return;
    }
    const begin = performance.now(),
      start = direction(),
      rotation = new T.Quaternion().setFromUnitVectors(start, dir);
    function change(now) {
      if (stopped) return;
      const t = Math.min(1, (now - begin) / 300);
      const current = new T.Quaternion().slerp(rotation, t * t * (3 - 2 * t));
      fit(start.clone().applyQuaternion(current));
      if (t < 1) animation = requestAnimationFrame(change);
    }
    animation = requestAnimationFrame(change);
  }
  function focus(site) {
    if (!site || !site.part.visible) return false;
    const c = site.contact;
    const dir = direction();
    controls.target.set(site.x, site.height + site.part.position.y - site.part.base, site.y);
    bend?.map.warp(controls.target);
    camera.position.copy(controls.target).addScaledVector(dir, 3.5 * model.span);
    camera.zoom = T.MathUtils.clamp(
      Math.min(camera.top - camera.bottom, camera.right - camera.left) /
        (8 * Math.max(c.w, ['rectangle', 'ellipse'].includes(c.shape) ? c.h : 0)),
      0.05,
      controls.maxZoom
    );
    userView = true;
    camera.updateProjectionMatrix();
    controls.update();
    schedule();
    return true;
  }
  function action(name) {
    if (!model) return;
    cancelAnimationFrame(animation);
    if (name === 'iso') orient(defaultOrientation());
    if (name === 'top') orient(vector(0, 1, 0.000001).normalize());
    if (name === 'side') orient(vector(0.00001, 0.00001, 1).normalize());
    if (name === 'fit') fit();
    if (name === 'focus') return focus(model.sites.get([...props.selection][0]));
    if (name === 'in' || name === 'out') {
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * (name === 'in' ? 1.32 : 1 / 1.32),
        controls.minZoom,
        controls.maxZoom
      );
      userView = true;
      camera.updateProjectionMatrix();
      controls.update();
      schedule();
    }
  }
  function update(next) {
    const previous = props;
    props = next;
    const { doc, result, options, spread, axis, cut, reverse, planes, dimensions, wrap, angle } = props;
    const replacing =
      !model ||
      previous.doc.contacts !== doc.contacts ||
      previous.doc.device !== doc.device ||
      previous.doc.routing !== doc.routing ||
      previous.result !== result;
    const newBend = previous?.wrap !== wrap;
    const bending = newBend || previous?.angle !== angle;
    let reset = false;
    // Selecting sites, hovering or renaming only changes the annotation layer.
    if (
      !replacing &&
      !bending &&
      previous.options === options &&
      previous.spread === spread &&
      previous.axis === axis &&
      previous.cut === cut &&
      previous.reverse === reverse &&
      previous.planes === planes &&
      previous.dimensions === dimensions
    ) {
      model.root.name = doc.name;
      if (previous.selection !== next.selection) drawHud();
      return;
    }
    if (bend && (newBend || replacing)) {
      scene.remove(bend.root);
      bend.dispose();
      bend = null;
    }
    if (replacing) {
      const incoming = buildVolume(doc, result);
      reset =
        !model ||
        previous.doc.presetId !== doc.presetId ||
        previous.doc.device.family !== doc.device.family ||
        previous.doc.device.architecture !== doc.device.architecture ||
        model.span / incoming.span > 1.9 ||
        incoming.span / model.span > 1.9;
      if (model) {
        scene.remove(model.root);
        releaseVolume(model);
      }
      model = incoming;
      model.root.traverse((o) => {
        if (!o.material) return;
        for (const m of [o.material, o.tint])
          if (m) {
            m.clippingPlanes = [clip];
            m.clipShadows = true;
          }
        o.castShadow = !!o.parent.shadow;
        o.receiveShadow = !!o.isMesh && (o.parent.level === 0 || o.parent.kind === 'Traces');
      });
      scene.add(model.root);
      setFrustum();
      hover = null;
    }
    model.root.name = doc.name;
    if (
      replacing ||
      bending ||
      previous.options !== options ||
      previous.spread !== spread ||
      previous.planes !== planes ||
      previous.dimensions !== dimensions
    ) {
      bounds = arrangeVolume(model, options, spread, planes);
      model.root.visible = !wrap;
      if (wrap) {
        if (!bend) {
          bend = bendPreview(model, doc.routing.substrateThickness, wrap);
          scene.add(bend.root);
        }
        bounds = bend.update(angle);
      }
      grid.visible = options.showGrid !== false;
      lights();
      if (reset || newBend) {
        cancelAnimationFrame(animation);
        fit(defaultOrientation());
      } else if (!userView) fit();
    }
    section = sectionPlane(bounds, model, axis, cut, reverse, clip);
    if (replacing || previous.axis !== axis || previous.cut !== cut || previous.reverse !== reverse)
      renderer.shadowMap.needsUpdate = true;
    schedule();
  }

  function pick(e) {
    if (!model) return null;
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1,
      y = 1 - ((e.clientY - b.top) / b.height) * 2;
    ray.setFromCamera({ x, y }, camera);
    const pickable = bend?.pickable ?? model.pickable.concat(model.connectors);
    const hits = ray.intersectObjects(
      pickable.filter((o) => o.parent.visible),
      false
    );
    for (const hit of hits)
      if (clip.distanceToPoint(hit.point) >= 0) {
        const index = hit.instanceId ?? hit.object.owners[hit.faceIndex];
        return hit.object.siteIds[index];
      }
    // A tiny pad can be smaller than a single pixel. Permit a short screen
    // tolerance, giving the closest projected visible centre priority.
    let nearest = null,
      best = 7;
    const v = new T.Vector3();
    for (const [id, site] of model.sites) {
      if (!site.part.visible) continue;
      v.set(site.x, site.height + site.part.position.y - site.part.base, site.y);
      bend?.map.warp(v);
      if (clip.distanceToPoint(v) < 0) continue;
      v.project(camera);
      const d = Math.hypot(((v.x - x) * width) / 2, ((v.y - y) * height) / 2);
      if (d < best) {
        nearest = id;
        best = d;
      }
    }
    return nearest;
  }

  let hoverFrame = 0;
  function hoverSite(id) {
    if (id === hover || stopped) return;
    hover = id;
    canvas.style.cursor = hover ? 'pointer' : '';
    if (model) drawHud();
  }
  const handle = {
    pointerdown(e) {
      canvas.focus({ preventScroll: true });
      pointer = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
      hoverSite(null);
    },
    pointercancel() {
      pointer = null;
    },
    pointerup(e) {
      if (!pointer || Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 4) return;
      pointer = null;
      const id = pick(e);
      const pair = props.dimensions && props.selection.size === 1 && id !== null;
      const selected = new Set(e.shiftKey || pair ? props.selection : []);
      if (id !== null) {
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
      }
      props.onSelect?.(selected);
    },
    pointermove(e) {
      if (e.buttons || e.pointerType !== 'mouse' || !model || model.sites.size > 512) return;
      cancelAnimationFrame(hoverFrame);
      hoverFrame = requestAnimationFrame(() => hoverSite(pick(e)));
    },
    pointerleave() {
      cancelAnimationFrame(hoverFrame);
      hoverSite(null);
    },
    dblclick(e) {
      const id = pick(e);
      if (id !== null) focus(model.sites.get(id));
    },
    keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const command = { f: 'fit', '+': 'in', '=': 'in', '-': 'out', 1: 'iso', 2: 'top', 3: 'side' }[
        e.key.toLowerCase()
      ];
      if (command) {
        e.preventDefault();
        e.stopPropagation();
        action(command);
      }
    },
    webglcontextlost(e) {
      e.preventDefault();
      onError('The graphics context was lost. Reopen 3D to retry.');
    },
  };
  const begin = () => {
    cancelAnimationFrame(animation);
    orbiting = true;
  };
  const end = () => {
    orbiting = false;
  };
  const changed = () => {
    if (orbiting) userView = true;
    schedule();
  };
  for (const [event, fn] of Object.entries(handle)) canvas.addEventListener(event, fn);
  controls.addEventListener('start', begin);
  controls.addEventListener('change', changed);
  controls.addEventListener('end', end);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    update,
    action,
    angleLimit() {
      return bend?.map.limit ?? 300;
    },
    png() {
      paint();
      const image = document.createElement('canvas');
      image.width = canvas.width;
      image.height = canvas.height;
      const context = image.getContext('2d');
      context.drawImage(canvas, 0, 0);
      context.drawImage(overlay, 0, 0);
      return new Promise((resolve, reject) =>
        image.toBlob(
          (blob) => (blob ? resolve(blob) : reject(Error('Could not capture this frame.'))),
          'image/png'
        )
      );
    },
    async glb() {
      const full = physicalAssembly(model);
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const bytes = await new GLTFExporter().parseAsync(full, { binary: true, trs: true });
      return new Blob([bytes], { type: 'model/gltf-binary' });
    },
    dispose() {
      stopped = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(animation);
      cancelAnimationFrame(hoverFrame);
      for (const [event, fn] of Object.entries(handle)) canvas.removeEventListener(event, fn);
      controls.removeEventListener('start', begin);
      controls.removeEventListener('change', changed);
      controls.removeEventListener('end', end);
      controls.dispose();
      bend?.dispose();
      if (model) releaseVolume(model);
      sun.shadow.dispose();
      grid.geometry.dispose();
      grid.material.dispose();
      shadow.material.dispose();
      renderer.dispose();
      // Repeated plan / volume switches must release the browser's context slots.
      renderer.forceContextLoss();
    },
  };
}
