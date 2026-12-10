import * as THREE from 'three';

export function createRoomProjection(layout, plan, avatar) {
  const root = new THREE.Group();
  root.name = 'Crystal Palace cutaway';
  const points = [], colors = [], tint = new THREE.Color();
  function line(a, b, color) {
    points.push(...a, ...b);
    tint.setHex(color);
    colors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
  }
  function outline(loop, color) {
    loop.forEach((p, i) => line(p, loop[(i + 1) % loop.length], color));
  }

  const radius = layout.groundRadius, tau = Math.PI * 2, facets = 36;
  const rim = (r, y, i) => {
    const a = (layout.facetNormal ?? 0) + (i + .5) * tau / facets;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  };
  const outside = radius / Math.cos(Math.PI / facets);
  for (let i = 0; i < facets; i++) {
    const foot = rim(outside, 0, i), top = rim(outside, layout.balconyY, i);
    line(foot, rim(outside, 0, i + 1), 0x91ece2);
    line(foot, top, 0x47898d);
    for (const r of [layout.balconyInner, layout.balconyOuter]) {
      line(rim(r, layout.balconyY, i), rim(r, layout.balconyY, i + 1), 0x5fb4b9);
    }
    line(rim(layout.balconyInner, layout.balconyY, i), top, 0x47898d);
  }
  for (const [ax, az, bx, bz, top, , bottom = 0] of [...layout.walls, ...layout.upperWalls]) {
    outline([[ax,bottom,az],[bx,bottom,bz],[bx,top,bz],[ax,top,az]], 0x6acac9);
  }
  for (const panel of layout.roofPanels) outline(panel, 0x42838b);
  for (const table of plan.tables) {
    const height = table.row[5];
    outline(table.polygon.map(([x,z]) => [x,height,z]), 0xc0ffed);
  }
  for (const {kind,corners} of layout.atriumGallery?.slabs ?? []) {
    if(kind==='deck') {
      line(corners[0],corners[3],0x79e8de);
      line(corners[1],corners[2],0x79e8de);
    } else outline(corners,0xa1e8dc);
  }
  for (const {p,h} of layout.atriumGallery?.posts ?? []) line(p,[p[0],h,p[2]],0x539b9b);
  const wire = new THREE.BufferGeometry();
  wire.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  wire.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  root.add(new THREE.LineSegments(wire, new THREE.LineBasicMaterial({vertexColors:true, toneMapped:false})));

  const floor = new THREE.Mesh(new THREE.CircleGeometry(outside, facets, Math.PI / facets),
    new THREE.MeshBasicMaterial({color:0x12383e, transparent:true, opacity:.76, side:THREE.DoubleSide, depthWrite:false}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.09;
  root.add(floor);

  const rows = Object.entries(plan.revisedFootprints.stations);
  const equipment = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({color:0x56a5a6}), rows.length);
  equipment.frustumCulled = false;
  root.add(equipment);
  const dummy = new THREE.Object3D(), matrix = new THREE.Matrix4();
  function boxPose([x,z,hx,hz,yaw,top,bottom]) {
    dummy.position.set(x, (bottom + top) / 2, z);
    dummy.scale.set(2 * hx, top - bottom, 2 * hz);
    dummy.rotation.y = yaw;
    dummy.updateMatrix();
    return dummy.matrix.clone();
  }
  const stations = new Map(rows.map(([id, row], index) => {
    equipment.setMatrixAt(index, boxPose(row));
    return [id, {index, home:boxPose(plan.sourceFootprints.stations[id])}];
  }));

  const visitor = new THREE.Group(), amber = new THREE.MeshBasicMaterial({color:0xffcc78, toneMapped:false});
  const marker = new THREE.Mesh(new THREE.RingGeometry(.42, .54, 30), amber);
  marker.rotation.x = -Math.PI / 2;
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.17, .44, 3), amber);
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.set(0,.04,-.64);
  const bearing = new THREE.Group();
  bearing.add(marker, arrow);
  root.add(visitor, bearing);
  let lastRig, lastLeft, lastRight;
  return {
    root,
    stationMoved(id, delta) {
      const station = stations.get(id);
      if (!station) return;
      equipment.setMatrixAt(station.index, matrix.multiplyMatrices(delta, station.home));
      equipment.instanceMatrix.needsUpdate = true;
    },
    update(eye, forward, floorY) {
      bearing.position.set(eye.x, floorY + .055, eye.z);
      if (Math.hypot(forward.x, forward.z) > .01) bearing.rotation.y = Math.atan2(-forward.x, -forward.z);
      const rig = avatar.projectionRig;
      const gloves = avatar.projectionHands;
      if (lastRig !== rig || lastLeft !== gloves.left || lastRight !== gloves.right) {
        visitor.clear();
        if (rig) visitor.add(rig.createProjection(amber, gloves));
        lastRig = rig;
        lastLeft = gloves.left;
        lastRight = gloves.right;
      }
    },
    detachSharedMeshes() { visitor.clear(); }
  };
}
