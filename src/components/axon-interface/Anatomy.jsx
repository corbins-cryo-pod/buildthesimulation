import { useEffect, useRef, useState } from 'preact/hooks';
import { centralValues } from './presentation.mjs';

const PALETTE = { silent: '#6c8792', lost: '#8bbda5', persists: '#d8a65d', appears: '#c881a7', selected: '#f4ead6' };
export function cellColor(result, channel, i) {
  const a = result?.matrices.assigned[channel]?.[i],
    b = result?.matrices.localSilenced[channel]?.[i];
  return a ? (b ? PALETTE.persists : PALETTE.lost) : b ? PALETTE.appears : PALETTE.silent;
}
export function voltageColor(value) {
  if (!Number.isFinite(value)) return PALETTE.silent;
  const a = [57, 100, 122],
    b = [233, 208, 137],
    c = [190, 77, 60],
    q = Math.max(0, Math.min(1, (value + 100) / 160)),
    lo = q < 0.625 ? a : b,
    hi = q < 0.625 ? b : c,
    t = q < 0.625 ? q / 0.625 : (q - 0.625) / 0.375;
  return 'rgb(' + lo.map((v, i) => Math.round(v + (hi[i] - v) * t)).join(',') + ')';
}
function shownColor(result, channel, i, colorMode, frame) {
  if (colorMode !== 'voltage' || !result) return cellColor(result, channel, i);
  const trace = result.pairTraces.find((p) => p.channel === channel && p.cell === i)?.assigned;
  return voltageColor(centralValues(result, trace)[frame]);
}
function segmentsFor(cell, half, bipolar) {
  if (!bipolar) return [{ cell: cell.index, from: -half, to: half, diameter: cell.fiberDiameterUm }];
  const r = cell.somaDiameterUm / 2,
    left = -Math.sqrt(r * r - (cell.peripheralStemDiameterUm / 2) ** 2),
    right = Math.sqrt(r * r - (cell.centralStemDiameterUm / 2) ** 2);
  return [
    { cell: cell.index, from: -half, to: left - cell.peripheralStemLengthUm, diameter: cell.peripheralFiberDiameterUm },
    { cell: cell.index, from: left - cell.peripheralStemLengthUm, to: left, diameter: cell.peripheralStemDiameterUm },
    { cell: cell.index, from: right, to: right + cell.centralStemLengthUm, diameter: cell.centralStemDiameterUm },
    { cell: cell.index, from: right + cell.centralStemLengthUm, to: half, diameter: cell.centralFiberDiameterUm },
  ];
}
export default function Anatomy({
  geometry,
  result,
  channel = 0,
  selected = 0,
  onSelect,
  view = 'oblique',
  frame = 0,
  colorMode = 'recruitment',
  zoom = 'fit',
  reset = 0,
  active = true,
  inspection = false,
}) {
  const flag = useRef(null),
    mount = useRef(null),
    latest = useRef(null),
    requestDraw = useRef(null),
    [fallback, setFallback] = useState(false),
    [scale, setScale] = useState({ width: 80, um: 100 }),
    [reason, setReason] = useState('');
  latest.current = { geometry, result, channel, selected, colorMode, frame, onSelect, zoom, reset, active };
  useEffect(() => {
    requestDraw.current?.();
  }, [result, channel, selected, colorMode, frame, zoom, reset, active]);
  const bipolar = Boolean(geometry.wells?.length);
  useEffect(() => {
    let stopped = false,
      cleanup = () => {};
    const host = mount.current;
    if (!host || fallback) return;
    Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')])
      .then(([T, { OrbitControls }]) => {
        if (stopped) return;
        let renderer;
        try {
          renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
        } catch (e) {
          setReason(e.message || 'WebGL unavailable');
          setFallback(true);
          return;
        }
        // Match the existing voltage and recruitment keys on both site themes.
        renderer.domElement.setAttribute('data-bts-preserve-backdrop', '');
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x122123, 1);
        host.append(renderer.domElement);
        const scene = new T.Scene(),
          r = geometry.fascicleRadiusUm,
          half = 1200,
          aspect = (host.clientWidth || 1) / (host.clientHeight || 1);
        const camera = new T.OrthographicCamera(-650 * aspect, 650 * aspect, 650, -650, 1, 20000);
        const initialDirection = new T.Vector3(
          ...(view === 'cross' ? [0, 0, 1] : view === 'longitudinal' ? [1, 0, 0] : [1.15, 0.75, 1.8])
        ).normalize();
        camera.position.copy(initialDirection).multiplyScalar(5000);
        camera.lookAt(0, 0, 0);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 0, 0);
        controls.enableDamping = true;
        controls.dampingFactor = 0.1;
        controls.minZoom = 0.25;
        controls.maxZoom = 80;
        scene.add(new T.AmbientLight(0xffffff, 1.75));
        const light = new T.DirectionalLight(0xffecd2, 2.1);
        light.position.set(800, 800, 1500);
        scene.add(light);
        const rim = new T.DirectionalLight(0xd9fffb, 1.2);
        rim.position.set(-1000, 200, -1000);
        scene.add(rim);
        const dispose = [],
          sources = [],
          envelope = [];
        const mat = (color, opacity = 1) => {
          const m = new T.MeshStandardMaterial({
            color,
            roughness: 0.65,
            metalness: 0.1,
            transparent: opacity < 1,
            opacity,
            depthWrite: opacity === 1,
            side: T.DoubleSide,
          });
          dispose.push(m);
          return m;
        };
        function cylinder(radius, length, material) {
          const g = new T.CylinderGeometry(radius, radius, length, 64, 1, true);
          g.rotateX(Math.PI / 2);
          dispose.push(g);
          const mesh = new T.Mesh(g, material);
          scene.add(mesh);
          envelope.push(mesh);
        }
        cylinder(geometry.perineuriumOuterUm, half * 2, mat('#97cebf', 0.035));
        cylinder(r, half * 2, mat('#64b6b6', 0.02));
        const ringMaterial = new T.LineBasicMaterial({ color: '#b9a885', transparent: true, opacity: 0.75 });
        dispose.push(ringMaterial);
        for (const z of [-half, 0, half]) {
          const pts = Array.from(
            { length: 97 },
            (_, i) =>
              new T.Vector3(
                Math.cos((i / 96) * 2 * Math.PI) * geometry.perineuriumOuterUm,
                Math.sin((i / 96) * 2 * Math.PI) * geometry.perineuriumOuterUm,
                z
              )
          );
          const g = new T.BufferGeometry().setFromPoints(pts);
          dispose.push(g);
          const ring = new T.Line(g, ringMaterial);
          scene.add(ring);
          envelope.push(ring);
        }
        const tubeGeom = new T.CylinderGeometry(1, 1, 1, 8);
        tubeGeom.rotateX(Math.PI / 2);
        dispose.push(tubeGeom);
        const segments = geometry.cells.flatMap((c) => segmentsFor(c, half, bipolar));
        const fibers = new T.InstancedMesh(tubeGeom, mat('#ffffff', 0.65), segments.length),
          obj = new T.Object3D(),
          color = new T.Color();
        segments.forEach((seg, i) => {
          const c = geometry.cells[seg.cell];
          obj.position.set(c.xUm, c.yUm, (seg.from + seg.to) / 2);
          obj.scale.set(seg.diameter / 2, seg.diameter / 2, seg.to - seg.from);
          obj.updateMatrix();
          fibers.setMatrixAt(i, obj.matrix);
          fibers.setColorAt(i, color.set(PALETTE.silent));
        });
        scene.add(fibers);
        const somaGeometry = new T.SphereGeometry(1, 16, 12);
        dispose.push(somaGeometry);
        const somas = new T.InstancedMesh(somaGeometry, mat('#ffffff'), geometry.cells.length);
        // A screen-facing reticle marks the chosen site without changing cell dimensions or voltage color.
        const circle = new T.RingGeometry(0.92, 1, 48);
        const mark = new T.MeshBasicMaterial({
          color: 0xfff1bb,
          side: T.DoubleSide,
          depthTest: false,
          depthWrite: false,
          transparent: true,
          opacity: 0.95,
        });
        const marker = new T.Mesh(circle, mark);
        marker.renderOrder = 100;
        scene.add(marker);
        dispose.push(circle, mark);
        geometry.cells.forEach((c, i) => {
          const d = c.somaDiameterUm || c.fiberDiameterUm;
          obj.position.set(c.xUm, c.yUm, 0);
          obj.scale.setScalar(d * (bipolar ? 0.5 : 1));
          obj.updateMatrix();
          somas.setMatrixAt(i, obj.matrix);
          somas.setColorAt(i, color.set(PALETTE.silent));
        });
        scene.add(somas);
        if (bipolar) {
          const w = geometry.wells[0],
            outer = w.innerRadiusUm + w.wallThicknessUm;
          function annulus(inner, outer, depth) {
            const shape = new T.Shape();
            shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
            const hole = new T.Path();
            hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
            shape.holes.push(hole);
            const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24, steps: 1 });
            g.translate(0, 0, -depth / 2);
            dispose.push(g);
            return g;
          }
          const walls = new T.InstancedMesh(
            annulus(w.innerRadiusUm, outer, 2 * w.halfLengthUm),
            mat('#8cc3b7', 0.068),
            geometry.wells.length
          );
          const caps = new T.InstancedMesh(
            annulus(w.apertureRadiusUm, outer, w.wallThicknessUm),
            mat('#d7b685', 0.16),
            2 * geometry.wells.length
          );
          geometry.wells.forEach((well, i) => {
            obj.scale.set(1, 1, 1);
            obj.position.set(...well.center);
            obj.updateMatrix();
            walls.setMatrixAt(i, obj.matrix);
            for (const [j, sign] of [
              [0, -1],
              [1, 1],
            ]) {
              obj.position.set(well.center[0], well.center[1], sign * (well.halfLengthUm - well.wallThicknessUm / 2));
              obj.updateMatrix();
              caps.setMatrixAt(2 * i + j, obj.matrix);
            }
          });
          scene.add(walls);
          scene.add(caps);
          for (const ch of geometry.channels) {
            const well = geometry.wells.find((x) => x.id === ch.wellId),
              angle = Math.asin(well.contactHalfWidthUm / well.innerRadiusUm);
            for (const [role, col] of [
              ['source', '#d8aa64'],
              ['return', '#b6c5c9'],
            ]) {
              const points = [],
                indices = [],
                z0 = ch[role][2];
              for (let k = 0; k <= 8; k++)
                for (const sign of [-1, 1]) {
                  const a = -angle + (2 * angle * k) / 8;
                  points.push(
                    well.center[0] + well.innerRadiusUm * Math.cos(a),
                    well.center[1] + well.innerRadiusUm * Math.sin(a),
                    z0 + sign * well.contactHalfHeightUm
                  );
                }
              for (let k = 0; k < 8; k++) {
                const a = 2 * k;
                indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
              }
              const g = new T.BufferGeometry();
              g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
              g.setIndex(indices);
              g.computeVertexNormals();
              dispose.push(g);
              const material = mat(col, 0.9);
              scene.add(new T.Mesh(g, material));
              sources.push({ channel: ch.index, material, selectedOpacity: 0.95, otherOpacity: 0.4 });
            }
          }
        } else {
          const sourceGeom = new T.SphereGeometry(1, 24, 18);
          dispose.push(sourceGeom);
          for (const ch of geometry.channels)
            for (const [role, col] of [
              ['source', '#d8aa64'],
              ['return', '#b6c5c9'],
            ]) {
              const material = mat(col, 0.36),
                mesh = new T.Mesh(sourceGeom, material);
              mesh.position.set(...ch[role]);
              mesh.scale.setScalar(ch.electrodeRadiusUm);
              scene.add(mesh);
              sources.push({ channel: ch.index, material, selectedOpacity: 0.36, otherOpacity: 0.12 });
            }
        }
        // Gold is a picking guide through occluding fibers, never a current or voltage scale.
        const guideShape = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, -half), new T.Vector3(0, 0, half)]);
        const guideInk = new T.LineBasicMaterial({
          color: '#ffcb75',
          transparent: true,
          opacity: 0.88,
          depthTest: false,
          depthWrite: false,
        });
        const guide = new T.Line(guideShape, guideInk);
        guide.renderOrder = 98;
        scene.add(guide);
        dispose.push(guideShape, guideInk);
        const projected = new T.Vector3();
        const pick = new T.Raycaster(),
          pointer = new T.Vector2();
        let down = null,
          lastState = null,
          raf,
          visible = true,
          sized = false;
        const start = (e) => {
          down = [e.clientX, e.clientY];
        };
        const click = (e) => {
          if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
          const box = renderer.domElement.getBoundingClientRect();
          pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, (-(e.clientY - box.top) / box.height) * 2 + 1);
          pick.setFromCamera(pointer, camera);
          const hit = pick.intersectObjects([somas, fibers], false)[0];
          if (hit?.instanceId != null)
            latest.current.onSelect?.(hit.object === somas ? hit.instanceId : segments[hit.instanceId].cell);
        };
        renderer.domElement.addEventListener('pointerdown', start);
        renderer.domElement.addEventListener('pointerup', click);
        const updateScale = () => {
          if (!host.clientWidth || !host.clientHeight) return;
          const pixelsPerUm = (host.clientWidth / (camera.right - camera.left)) * camera.zoom,
            targetUm = Math.min(100, Math.max(40, host.clientWidth * 0.2)) / pixelsPerUm,
            power = 10 ** Math.floor(Math.log10(targetUm));
          const um = ([1, 2, 5].filter((v) => v * power <= targetUm).at(-1) || 1) * power,
            width = um * pixelsPerUm;
          setScale((previous) => (previous.um === um && Math.abs(previous.width - width) < 0.1 ? previous : { width, um }));
        };
        const align = (p, restoreDirection) => {
          const cell = geometry.cells[p.selected],
            focus = p.zoom === 'fiber',
            aspect = host.clientWidth / host.clientHeight;
          const direction = restoreDirection ? initialDirection : camera.position.clone().sub(controls.target).normalize();
          if (focus) controls.target.set(cell.xUm, cell.yUm, 0);
          else controls.target.set(0, 0, 0);
          camera.position.copy(direction).multiplyScalar(5000).add(controls.target);
          camera.lookAt(controls.target);
          camera.updateMatrixWorld();
          const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0),
            up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
          // Fit the projection of the physical window, including any external source spheres.
          const span = (axis) =>
            Math.max(
              Math.abs(axis.z) * half + Math.hypot(axis.x, axis.y) * geometry.perineuriumOuterUm,
              ...geometry.channels.flatMap((ch) =>
                [ch.source, ch.return].map((pt) => Math.abs(axis.dot(new T.Vector3(...pt))) + (ch.electrodeRadiusUm ?? 0))
              )
            );
          const focusExtent = bipolar ? Math.max(65, geometry.wells[p.selected].halfLengthUm + 20) : 95;
          camera.zoom = focus
            ? (Math.min(1, aspect) * 570) / focusExtent
            : Math.min((650 * aspect * 0.92) / span(right), (650 * 0.84) / span(up));
          camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, camera.zoom));
          camera.updateProjectionMatrix();
          controls.update();
          updateScale();
        };
        const draw = () => {
          raf = null;
          const p = latest.current;
          if (stopped || p.geometry !== geometry || !p.active || !visible || !host.clientWidth || !host.clientHeight) return;
          const resized = !sized,
            refit = resized || !lastState || p.reset !== lastState.reset || p.zoom !== lastState.zoom;
          if (resized) {
            const width = host.clientWidth,
              height = host.clientHeight,
              ratio = width / height;
            camera.left = -650 * ratio;
            camera.right = 650 * ratio;
            camera.top = 650;
            camera.bottom = -650;
            renderer.setSize(width, height, false);
            sized = true;
          }
          if (refit || (p.zoom === 'fiber' && p.selected !== lastState.selected))
            align(p, !lastState || p.reset !== lastState.reset);
          if (
            !lastState ||
            p.selected !== lastState.selected ||
            p.channel !== lastState.channel ||
            p.colorMode !== lastState.colorMode ||
            p.result !== lastState.result ||
            (p.colorMode === 'voltage' && p.frame !== lastState.frame)
          ) {
            const colors = geometry.cells.map((c, i) =>
              p.result
                ? shownColor(p.result, p.channel, i, p.colorMode, p.frame)
                : i === p.selected
                  ? '#ffd797'
                  : geometry.channels[p.channel]?.targetCellId === c.id
                    ? '#f3ae55'
                    : '#5ba8ae'
            );
            segments.forEach((seg, i) => fibers.setColorAt(i, color.set(colors[seg.cell])));
            geometry.cells.forEach((c, i) =>
              somas.setColorAt(i, color.set(!p.result && i === p.selected ? PALETTE.selected : colors[i]))
            );
            fibers.instanceColor.needsUpdate = true;
            somas.instanceColor.needsUpdate = true;
            sources.forEach((s) => {
              s.material.opacity = s.channel === p.channel ? s.selectedOpacity : s.otherOpacity;
            });
          }
          lastState = p;
          controls.update();
          const cell = geometry.cells[p.selected];
          marker.position.set(cell.xUm, cell.yUm, 0);
          marker.scale.setScalar(
            Math.max(
              (10 * 1300) / (host.clientHeight * camera.zoom),
              (cell.somaDiameterUm || cell.fiberDiameterUm) * (bipolar ? 0.65 : 1.15)
            )
          );
          marker.quaternion.copy(camera.quaternion);
          envelope.forEach((mesh) => (mesh.visible = p.zoom !== 'fiber'));
          guide.position.set(cell.xUm, cell.yUm, 0);
          guide.visible = inspection && p.zoom !== 'fiber' && camera.zoom < 4;
          if (flag.current) {
            projected.copy(marker.position).project(camera);
            const width = host.clientWidth,
              height = host.clientHeight;
            const px = (width * (1 + projected.x)) / 2,
              py = (height * (1 - projected.y)) / 2;
            flag.current.hidden = px < 0 || px > width || py < 0 || py > height || p.zoom === 'fiber' || camera.zoom > 4;
            flag.current.style.left = px + 'px';
            flag.current.style.top = py + 'px';
            flag.current.dataset.position = (px > width - 124 ? 'left' : 'right') + (py < 100 ? '-below' : '-above');
          }
          renderer.render(scene, camera);
        };
        const request = () => {
          if (!raf && !stopped && visible && latest.current.active) raf = requestAnimationFrame(draw);
        };
        const cameraChanged = () => {
          updateScale();
          request();
        };
        const observer = new ResizeObserver(() => {
          sized = false;
          request();
        });
        observer.observe(host);
        const inView = new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) request();
        });
        inView.observe(host);
        controls.addEventListener('change', cameraChanged);
        requestDraw.current = request;
        request();
        cleanup = () => {
          requestDraw.current = null;
          cancelAnimationFrame(raf);
          observer.disconnect();
          inView.disconnect();
          controls.removeEventListener('change', cameraChanged);
          controls.dispose();
          renderer.domElement.removeEventListener('pointerdown', start);
          renderer.domElement.removeEventListener('pointerup', click);
          scene.traverse((obj) => {
            if (obj.isInstancedMesh) obj.dispose();
          });
          dispose.forEach((item) => item.dispose());
          renderer.dispose();
          renderer.domElement.remove();
        };
      })
      .catch((e) => {
        if (!stopped) {
          cleanup();
          setReason(e.message || '3D view unavailable');
          setFallback(true);
        }
      });
    return () => {
      stopped = true;
      cleanup();
    };
  }, [geometry, view, fallback, inspection]);
  return (
    <div class="ax-anatomy-wrap">
      <div class="ax-anatomy" ref={mount} aria-label="Synthetic fascicle and electrical source geometry">
        {fallback && (
          <Anatomy2D
            geometry={geometry}
            result={result}
            channel={channel}
            selected={selected}
            onSelect={onSelect}
            frame={frame}
            colorMode={colorMode}
            zoom={zoom}
          />
        )}
      </div>
      {inspection && !fallback && (
        <div ref={flag} hidden class="ax-fiber-flag">
          {geometry.cells[selected].id}
        </div>
      )}
      {inspection && !fallback && view !== 'cross' && (
        <SectionMap {...{ geometry, result, channel, selected, onSelect, frame, colorMode }} />
      )}
      <div class="ax-view-caption">
        <span>
          {fallback ? '2D projection · same physical coordinates' : 'Drag to orbit · scroll to inspect · click a cell'}
        </span>
        <span>
          {zoom === 'fiber'
            ? 'Fiber detail · ' + geometry.cells[selected].id
            : fallback || view === 'cross'
              ? 'Cross-section'
              : 'Central 2.4 mm window'}{' '}
          · {bipolar ? 'cells, wells & contacts ×1' : 'nodal/soma markers ×2 · axons ×1'}
        </span>
      </div>
      {!fallback && (
        <div class="ax-scale">
          <i style={{ width: scale.width + 'px' }} />
          <span>{scale.um} µm at focus plane</span>
        </div>
      )}
      {fallback && (
        <p class="ax-fallback">2D fallback: {reason.replace(/[.]$/, '')}. The numerical calculation is unchanged.</p>
      )}
    </div>
  );
}
// The transverse map stays on the physical x/y axes when the user rotates the model.
// Its controls mirror the accessible selectors beneath the viewport.
function SectionMap({ geometry, result, channel, selected, onSelect, frame, colorMode }) {
  const r = geometry.perineuriumOuterUm,
    c = geometry.cells[selected];
  const pointScale = r * 0.055;
  return (
    <div class="ax-section-map">
      <span>Transverse · x / y</span>
      <svg
        viewBox={[-r * 1.09, -r * 1.09, r * 2.18, r * 2.18].join(' ')}
        role="img"
        aria-label="Transverse positions of the selected cohort"
      >
        <circle r={r} fill="#15272b" stroke="#d6ac74" stroke-width={r * 0.011} />
        <circle r={geometry.fascicleRadiusUm} fill="#0e1b1e" stroke="#617e7e" stroke-width={r * 0.008} />
        <path
          d={'M' + -r + ' 0 H' + r + ' M0 ' + -r + ' V' + r}
          stroke="#557279"
          stroke-width={r * 0.007}
          stroke-dasharray={r * 0.05 + ' ' + r * 0.03}
        />
        {geometry.cells.map((cell, i) => (
          <circle
            key={cell.id}
            cx={cell.xUm}
            cy={-cell.yUm}
            r={Math.max(cell.somaDiameterUm, cell.fiberDiameterUm) / 2}
            fill={result ? shownColor(result, channel, i, colorMode, frame) : i === selected ? '#ffdf9d' : '#7cb8b7'}
          />
        ))}
        <circle
          cx={c.xUm}
          cy={-c.yUm}
          r={Math.max(pointScale * 1.1, c.somaDiameterUm * 0.85)}
          stroke-width={r * 0.018}
          stroke="#ffcc75"
          fill="none"
        />
        {geometry.cells.map((cell, i) => (
          <circle
            key={cell.id + '-pick'}
            cx={cell.xUm}
            cy={-cell.yUm}
            r={Math.min(geometry.wellPitchUm * 0.48, Math.max(pointScale, cell.somaDiameterUm / 2))}
            fill="transparent"
            onClick={() => onSelect(i)}
          >
            <title>{cell.id} · inspect this fiber</title>
          </circle>
        ))}
      </svg>
      <span>
        {c.id} · {geometry.channels[channel].id}
      </span>
    </div>
  );
}
export function Anatomy2D({
  geometry,
  result,
  channel = 0,
  selected = 0,
  onSelect,
  frame = 0,
  colorMode = 'recruitment',
  zoom = 'fit',
}) {
  const r = geometry.fascicleRadiusUm,
    bipolar = Boolean(geometry.wells?.length);
  const extent = Math.max(
    r + 100,
    ...geometry.channels.map((ch) => Math.hypot(ch.source[0], ch.source[1]) + (ch.electrodeRadiusUm ?? 15) + 30)
  );
  const focused = zoom === 'fiber',
    cell = geometry.cells[selected];
  const cx = focused ? cell.xUm : 0,
    cy = focused ? -cell.yUm : 0,
    span = focused ? Math.min(extent, 90) : extent;
  return (
    <svg
      viewBox={[cx - span, cy - span, 2 * span, 2 * span].join(' ')}
      class="ax-fallback-svg"
      role="group"
      aria-label="Physical cross-section of the modeled fascicle"
    >
      <g transform="scale(1 -1)">
        <circle r={geometry.perineuriumOuterUm} fill="#b9a88522" stroke="#b9a885" />
        <circle r={r} fill="#28383b" stroke="#6b7e7d" />
        {bipolar
          ? geometry.wells.map((w) => (
              <g key={w.id}>
                <circle
                  cx={w.center[0]}
                  cy={w.center[1]}
                  r={w.innerRadiusUm + w.wallThicknessUm}
                  fill="#7e8987"
                  opacity=".55"
                />
                <circle
                  cx={w.center[0]}
                  cy={w.center[1]}
                  r={w.innerRadiusUm}
                  fill="#243336"
                  stroke="#b4bdaf"
                  stroke-width=".6"
                />
              </g>
            ))
          : geometry.channels.map((ch) => (
              <circle
                key={ch.id}
                cx={ch.source[0]}
                cy={ch.source[1]}
                r={ch.electrodeRadiusUm}
                fill={ch.index === channel ? '#d8aa6466' : '#d8aa6422'}
                stroke="#d8aa64"
              />
            ))}
        {geometry.cells.map((c, i) => (
          <circle
            key={c.id}
            cx={c.xUm}
            cy={c.yUm}
            r={Math.max(c.somaDiameterUm, c.fiberDiameterUm) * (bipolar ? 0.5 : 1)}
            fill={shownColor(result, channel, i, colorMode, frame)}
            stroke={i === selected ? '#fff3d9' : 'none'}
            stroke-width={bipolar ? 1.5 : 3}
            tabindex={i === selected ? 0 : -1}
            role="button"
            aria-pressed={i === selected}
            aria-label={'Inspect ' + c.id}
            onClick={() => onSelect(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(i);
              }
              const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
              if (step) {
                e.preventDefault();
                const next = (i + step + geometry.cells.length) % geometry.cells.length;
                onSelect(next);
                e.currentTarget.parentElement.querySelectorAll('[role=button]')[next]?.focus({ preventScroll: true });
              }
            }}
          />
        ))}
        {bipolar &&
          geometry.channels.map((ch) => (
            <line
              key={ch.id}
              x1={ch.source[0]}
              x2={ch.source[0]}
              y1={ch.source[1] - 3}
              y2={ch.source[1] + 3}
              stroke={ch.index === channel ? '#e9ba6f' : '#bb985f'}
              stroke-width="2"
            />
          ))}
        <circle
          cx={cell.xUm}
          cy={cell.yUm}
          r={Math.max(span * 0.041, Math.max(cell.somaDiameterUm, cell.fiberDiameterUm) * (bipolar ? 0.65 : 1.15))}
          stroke="#fff1bb"
          fill="none"
          stroke-width={span * 0.006}
          pointer-events="none"
        />
      </g>
      {!focused && (
        <g>
          <line x1={-extent + 30} y1={extent - 45} x2={-extent + 130} y2={extent - 45} stroke="#e7dcc5" stroke-width="2" />
          <text x={-extent + 30} y={extent - 20} fill="#e7dcc5" font-size="13">
            100 µm ·{' '}
            {bipolar ? 'physical scale ×1 · contact pair projected along z' : 'markers ×2 · return displaced along z'}
          </text>
        </g>
      )}
    </svg>
  );
}
export function WellDetail({ geometry, result, channel = 0, selected = 0, frame = 0, colorMode = 'recruitment' }) {
  const well = geometry?.wells?.find((w) => w.cellIndex === selected);
  if (!well) return null;
  const cell = geometry.cells[selected],
    h = well.halfLengthUm,
    r = well.innerRadiusUm,
    outer = r + well.wallThicknessUm,
    ap = well.apertureRadiusUm,
    extent = h + 35;
  const physicalScale = Math.min(660 / (2 * extent), 65 / outer),
    x = (z) => 400 + z * physicalScale,
    y = (q) => 118 - q * physicalScale,
    somaR = cell.somaDiameterUm / 2;
  const left = -Math.sqrt(somaR * somaR - (cell.peripheralStemDiameterUm / 2) ** 2),
    right = Math.sqrt(somaR * somaR - (cell.centralStemDiameterUm / 2) ** 2);
  const driven = geometry.channels[channel]?.wellId === well.id;
  const color = shownColor(result, channel, selected, colorMode, frame),
    pair = result?.pairTraces.find((p) => p.channel === channel && p.cell === selected),
    transfer = result?.field.transferMatrixMvPerUa[channel]?.[selected];
  const fieldDiagnostic = result?.field.diagnostics[channel],
    apertures = fieldDiagnostic?.apertures?.filter((a) => a.wellId === well.id) ?? [];
  const fmt = (v) => (Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: 6 }) : '—');
  const wall = (z1, z2, q1, q2) => (
    <rect
      x={x(z1)}
      y={y(q2)}
      width={x(z2) - x(z1)}
      height={y(q1) - y(q2)}
      fill="#84908d"
      stroke="#b7c0b5"
      stroke-width=".6"
    />
  );
  return (
    <article class="ax-well-detail">
      <div class="ax-plot-header">
        <h3>
          {cell.id} · {well.id} · longitudinal well section
        </h3>
        <span>{driven ? 'Driven pair · ' + geometry.channels[channel].id : 'Off-target · no imposed flux'}</span>
      </div>
      <div class="ax-well-scroll">
        <svg viewBox="0 0 800 245" role="img" aria-label={'Physical bipolar cell and aperture section for ' + cell.id}>
          {Array.from({ length: 19 }, (_, i) => (
            <line key={i} x1={40 + i * 40} y1="0" x2={40 + i * 40} y2="245" stroke="#a8c8b2" stroke-opacity=".075" />
          ))}
          <rect x={x(-h)} y={y(r)} width={x(h) - x(-h)} height={y(-r) - y(r)} fill="#253f43" />
          {wall(-h, h, r, outer)}
          {wall(-h, h, -outer, -r)}
          {[-1, 1].map((sign) => (
            <g key={sign}>
              {wall(sign < 0 ? -h : h - well.wallThicknessUm, sign < 0 ? -h + well.wallThicknessUm : h, ap, r)}
              {wall(sign < 0 ? -h : h - well.wallThicknessUm, sign < 0 ? -h + well.wallThicknessUm : h, -r, -ap)}
            </g>
          ))}
          {segmentsFor(cell, extent, true).map((seg, i) => (
            <rect
              key={i}
              x={x(seg.from)}
              y={y(seg.diameter / 2)}
              width={x(seg.to) - x(seg.from)}
              height={seg.diameter * physicalScale}
              fill={color}
              opacity=".93"
            />
          ))}
          <ellipse
            cx={x(0)}
            cy={y(0)}
            rx={x(somaR) - x(0)}
            ry={somaR * physicalScale}
            fill={color}
            stroke="#d1d8c4"
            stroke-width="1"
          />
          {[-1, 1].map((sign, i) => {
            const z = (sign * well.contactSeparationUm) / 2,
              ink = !driven ? '#8f9d9f' : i === 0 ? '#ffbc69' : '#91dfdb';
            return (
              <g key={i}>
                <line
                  x1={x(z - well.contactHalfHeightUm)}
                  x2={x(z + well.contactHalfHeightUm)}
                  y1={y(r)}
                  y2={y(r)}
                  stroke={ink}
                  stroke-width="4"
                />
                <path
                  d={'M' + x(z) + ' ' + (y(r) - 2) + ' V' + (y(outer) - 7) + ' L' + (400 + sign * 60) + ' 39'}
                  fill="none"
                  stroke={ink}
                />
                <text x={400 + sign * 60} y="30" text-anchor="middle">
                  {driven ? (i === 0 ? 'Source' : 'Return') : 'Inactive'}
                </text>
              </g>
            );
          })}
          <text x="28" y="31">
            Peripheral arm
          </text>
          <text x="772" y="31" text-anchor="end">
            Central arm
          </text>
          <line x1={x(h)} x2={x(h + 12)} y1={y(ap)} y2={y(ap)} stroke="#cbd4c8" />
          <line x1={x(h)} x2={x(h + 12)} y1={y(-ap)} y2={y(-ap)} stroke="#cbd4c8" />
          <path d={'M' + x(h + 12) + ' ' + y(-ap) + ' L735 158'} fill="none" stroke="#cbd4c8" />
          <text x="775" y="176" text-anchor="end">
            Bore ⌀ {fmt(2 * ap)} µm
          </text>
          <path
            d={'M' + x(-h) + ' 188 v9 M' + x(-h) + ' 192 H' + x(h) + ' M' + x(h) + ' 188 v9'}
            stroke="#a8baba"
            fill="none"
          />
          <text x={x(0)} y="217" text-anchor="middle">
            Well {fmt(2 * h)} µm · soma ⌀ {fmt(cell.somaDiameterUm)} µm · wall {fmt(well.wallThicknessUm)} µm
          </text>
          <line x1="28" x2={28 + (x(20) - x(0))} y1="216" y2="216" stroke="#e7dcc5" stroke-width="2" />
          <text x="28" y="233">
            20 µm
          </text>
        </svg>
      </div>
      <p class="ax-fine">
        One physical scale for all dimensions. Lines mark contact faces. The field mesh shares the soma, stems and aperture
        dimensions. The full cable extends beyond this section. Metal thickness is omitted.
      </p>
      {result && (
        <dl>
          <dt>Central soma-band mean field transfer</dt>
          <dd>{fmt(transfer?.[result.morphology.somaIndex])} mV/µA</dd>
          <dt>Earliest observed active-site crossing</dt>
          <dd>
            {pair?.assigned.initiatingSite
              ? pair.assigned.initiatingSite.role.replaceAll('_', ' ') +
                ' at ' +
                fmt(pair.assigned.initiatingSite.timeMs) +
                ' ms'
              : 'No crossing in the observed window'}
          </dd>
          <dt>Interpretation</dt>
          <dd>
            First threshold crossing is not by itself the source of depolarization. Compare the regional, soma-only and
            whole-cell interventions.
          </dd>
        </dl>
      )}
      {apertures.length > 0 && (
        <>
          <div class="ax-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Aperture</th>
                  <th>Fluid area / µm²</th>
                  <th>Outward current / µA per +1 µA drive</th>
                  <th>Bore drop / mV per +1 µA drive</th>
                  <th>Bore resistance / kΩ</th>
                </tr>
              </thead>
              <tbody>
                {apertures.map((a) => (
                  <tr>
                    <td>{a.direction}</td>
                    <td>{fmt(a.conductingAreaUm2)}</td>
                    <td>{fmt(a.outwardCurrentUaPerUa)}</td>
                    <td>{fmt(a.meanPotentialDropMvPerUa)}</td>
                    <td>
                      {a.measuredBoreResistanceMvPerUa == null
                        ? 'Unresolved: current too small'
                        : fmt(a.measuredBoreResistanceMvPerUa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p class="ax-fine">
            Signed coefficients refer to a +1 µA source/return trial. Reversing polarity changes their signs. The current
            leaving one end returns through the other. Summing the magnitudes would count the path twice. The displayed ratio
            divides bore drop by current. The full pair response includes access and near-field effects (
            {fmt(fieldDiagnostic.pairArtifactMvPerUa)} kΩ). Narrower-aperture studies recalculate the field.
          </p>
        </>
      )}
    </article>
  );
}
