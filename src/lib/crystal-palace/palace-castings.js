import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Uint8BufferAttribute, Vector3 } from 'three';

// Detail the inward face of a single south bay in metres. The window and
// door use the same spring line and socket, and each owns its left post.
// An open back embeds each profile a few mm into the original ironwork.
function bayCastings() {
  const positions = [], colours = [], indices = [];
  // Match the original castings' normalized RGBA format to reuse their shader.
  function shade(light) {
    colours.push(Math.round(255 * light), Math.round(247 * light), Math.round(237 * light), 255);
  }
  function casting(x, y, z, sides, profile, slope = 0, aspect = 1) {
    const start = positions.length / 3;
    for (const [radius, relief, light, flute = 0] of profile) {
      for (let i = 0; i < sides; ++i) {
        const angle = i * 2 * Math.PI / sides;
        const r = radius * (1 + flute * Math.cos(8 * angle));
        const dx = r * Math.cos(angle);
        positions.push(x + dx, y + aspect * r * Math.sin(angle), z + slope * dx - relief);
        // Match the original castings' vertex shading. The shared finish
        // supplies the actual paint colour, roughness and reflected light.
        shade(light);
      }
    }
    const centre = positions.length / 3;
    positions.push(x, y, z - profile.at(-1)[1]);
    shade(profile.at(-1)[2]);
    for (let i = 0; i < sides; ++i) {
      let a = start + i, b = start + (i + 1) % sides;
      for (let row = 1; row < profile.length; ++row) {
        indices.push(a, a + sides, b, b, a + sides, b + sides);
        a += sides;
        b += sides;
      }
      indices.push(a, centre, b);
    }
  }

  // Open quatrefoil tied into the louvred roundel at four points.
  // A shallow diamond section catches a highlight on the inner arris.
  const steps = 64;
  for (let i = 0; i < steps; ++i) {
    const angle = i * 2 * Math.PI / steps;
    // Intersect each radial with one of four offset circular arcs. Space
    // the edges along the arc normal to keep the strap width constant.
    const local = (angle % (Math.PI / 2)) - Math.PI / 4;
    const along = Math.sqrt(.181 ** 2 - (.244 * Math.sin(local)) ** 2);
    const r = .244 * Math.cos(local) + along;
    const halfWidth = .013 * .181 / along;
    for (const [radius, z, light] of [[r, 15.061, .91], [r + halfWidth, 15.073, .55],
      [r, 15.098, .49], [r - halfWidth, 15.073, .60]]) {
      positions.push(radius * Math.cos(angle), 6.863 + radius * Math.sin(angle), z);
      shade(light);
    }
    for (let j = 0; j < 4; ++j) {
      const a = 4 * i + j, b = 4 * i + (j + 1) % 4;
      const c = (a + 4) % (4 * steps), d = (b + 4) % (4 * steps);
      indices.push(a, c, b, c, d, b);
    }
  }

  // Eight-leaf boss at the key, with a raised lip and a recessed centre.
  casting(0, 6.268, 15.048, 32, [
    [.087, -.016, .31, .13], [.087, .006, .59, .13],
    [.076, .012, .88, .13], [.056, .005, .39, .19], [.024, .023, .79],
  ]);
  const nut = [[.019, -.001, .33], [.019, .012, .69], [.015, .016, .91]];
  casting(0, 6.268, 15.025, 6, nut);

  // Hot rivets follow the curved web, stopping before the spring moulding.
  const rivet = [[.016, -.003, .34], [.014, .004, .60], [.008, .010, .86]];
  for (let step = 1; step <= 7; ++step) {
    const a = step * .17;
    for (const sign of [-1, 1]) {
      casting(sign * 1.218 * Math.sin(a), 5 + 1.218 * Math.cos(a), 15.066, 6, rivet);
    }
  }

  // Short bolted plates lie on the post's flat, five degrees off the bay.
  const slope = Math.tan(Math.PI / 36);
  for (const height of [1.548, 4.83]) {
    casting(-1.33, height, 15.092, 8,
      [[.058, -.005, .29], [.058, .006, .48], [.052, .010, .71]], slope, .72);
    for (const dx of [-.026, .026]) {
      casting(-1.33 + dx, height, 15.082 + slope * dx, 6, nut, slope);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Uint8BufferAttribute(colours, 4, true));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function installBayCastings(scene) {
  if (scene.getObjectByName('Cast fittings · Door')) return;
  const sources = [];
  scene.traverse(mesh => {
    if (mesh.isInstancedMesh && /^Near \/ (Window|Door) \/ Joinery$/.test(mesh.material.name)) sources.push(mesh);
  });
  // The axial door's instance matrix decodes the GLB's quantised positions
  // into the south bay. Cancel that frame to keep even the millimetre-scale
  // differences between bays without hardcoding the export's scale factor.
  const door = sources.find(mesh => mesh.material.name === 'Near / Door / Joinery');
  if (!door?.count || !door.geometry.boundingBox) return;
  const south = new Matrix4();
  let axial = false;
  for (let i = 0; i < door.count; i++) {
    door.getMatrixAt(i, south);
    axial = Math.abs(Math.atan2(south.elements[8], south.elements[10])) < .001;
    if (axial) break;
  }
  if (!axial) return;
  const size = door.geometry.boundingBox.clone().applyMatrix4(south).getSize(new Vector3());
  if (Math.abs(size.x - 2.843) > .01 || Math.abs(size.y - 7.7) > .01) return;
  const decodeInverse = south.invert(), transform = new Matrix4();
  const geometry = bayCastings();
  for (const source of sources) {
    const batch = new InstancedMesh(geometry, source.material, source.count);
    batch.name = 'Cast fittings · ' + source.material.name.split(' / ')[1];
    batch.receiveShadow = source.receiveShadow;
    batch.raycast = () => {};
    for (let i = 0; i < source.count; ++i) {
      source.getMatrixAt(i, transform);
      batch.setMatrixAt(i, transform.multiply(decodeInverse));
    }
    source.parent.add(batch);
  }
}
