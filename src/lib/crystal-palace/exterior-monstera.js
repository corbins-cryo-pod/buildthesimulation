import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';

// Crystal Palace exterior planting — simplified outlines traced from the twelve
// illustrated Monstera development models. All splits and fenestrations are
// triangulated openings, not alpha cards. World units are metres.
// At full size the first pore ends two source pixels inside the blade.
// The original quantization left that opening intersecting the tip.
export const monsteraOutlines = [
  ["XGNJdkmTVaaB0IHYjNiUwrCatYyzcqhlnWCJZYBxcmM="],
  ["YmhWbkp7RI9GnFW6cNR03oPgrrG5mLmBs3aja5ZrhHl8aw=="],
  ["m2qMbIJzgH19dnRvY29XeE6MT5pctWXAdct904LUgt+G4onSqbOynbOHrHc="],
  ["m22UbY1whHiBgH5/fHV1cWxwYXJSfEaRRqVSu1/IctSA5YDah9SH0I7PqLq2n7eMsn6mcQ=="],
  ["oGiTZopqg3KAfn17fnF3amloX2tNeUOKQJpFrlbActNz3nzVg9KDz4vPjMycwZ22k6aUoZymo7CluKG/q7a0priXtYOvdQ=="],
  ["m2GNYoNpgG+Afn19fXN4bnBrX21NekSMRaRNtWLFgcmG0obZkM2mvKOxkqCTnp6hp6mssqy5qb6ztbiouKKxmpOLlomeiq6Qt5i5o76WvISycatq"],
  ["a2Vda017RJNHoEaqSrVUwVG2VKxjnWuba55ZsVW5VcBhzWzUdd191IPUhNGUxpS9iKmJpI6lmbWawJbGor2psqmspaSSkZSQmpOkm6qjq62xnrKOrX2gbpNtgX18a3Zn", "aYdpiGWLYo1gjl+OWZFYklGVSZ1In0eeSJpKlk2STZFSjF2GYYZihWiF"],
  ["Z2dYb096S4VMlUibSKRQtVCvVKZplW+VWahSs1G5VsNizl/HYL9rr3Oqc7Bov2TOed98333bhtSL1ovHg7iDsoi2jsGPyozQmcWcv5ewh6CHnY+fmquftp6+pbWpqaubqoijeplvkG6Kb4Z0g32Afn5xe2t2aA==", "bYJqhGWGY4deiVuKV4tUjlKOUJFPkU2UTJRNkE+NVIdXhliEYIFlgGaAbIA="],
  ["ZWlUd0yDS4tRhVyAaH9sgleHTYxHlUegS6tKpE+cYZJrkVCmTLFSvVvGWb1fsGalb6JvqF+5XMZ84XzdgtaC04jSj8qOwYWzhK2IrpK7k8eQzqK+obecr4qckp2eqaSzo7ysra2kqp+SjZqNoZGpmKygro+ofp90lnGNcYZ2g4CBgYB8gnJ+bHhp", "eZN5lHWWcpZwlXCUc5J3kQ==", "cYtyinOJeIl6i3iMdox2jXON", "Z3Jpcm90b3VsdQ=="],
  ["X21ZckiIRZNFnEKjQ61JukmzT6thnWmbap1RsEq6S79PxlvQWcdcwG6sdqt2rWS/Xste0GbXcNts1mzNcsF5vXrAc89x2objj9qU2pXXj7uXzJjUltif0afGpsGgt42pjKWUp5+wp7yoxbKysKurpZWWnZWonLGks623o7aZr42VhZuCp4SwjKt7pHSccpRtjG+EdoSBgYOAc3ttb2s=", "iLeJt4q5i7+JvYi6", "fKJ8o3mldqZ1pXakeqI=", "hp6GnYmei6CKoIighp8=", "e5t6nXWfcaBvn2+dcZt1mnqa", "hpWHlIuUjpWQl5CYjJmImIaX", "bpVwk3SReZF6knqTd5Vxlg==", "io2LjI+MkY+NkIqP", "ZopkjFqQVpFMlkWbR5dPj1qLX4lkiQ==", "bIluiHKIc4h1iHeJd4p2i2+MbYs=", "cYBzgHaBdoJzgQ==", "VHtbeGB3YHhneGt6bHxrfVx6WHpVew==", "nHKYdJN4kniQeY55j3eUcpdx"],
  ["nWqWaYdvhHSDg399gHB8a3dpXW1LfUuBVHpme2t+aoBTf0yBRotEmEaiSZpZjWCLZ4xPmUWkRaxRxV3RW8lfwG2tcqt2rHawZsJg0WTXbt1s1HLGd8F4xXHVctyC4YjcjtyZ1pfGibaJs5K5mMKdzpvVp8anwaC2jaeLopKjn66ouqjDr7ayrLCmq6GUk5mRo5WtnLKmtZKyiqqGlIOZf6d/sYiwfql0onOSeJ1xp3I=", "iMSJxYzKj9OP2Y3c", "g6uEq4WriK6Ir4evha4=", "e6J6pHildqZ0pnSkdqJ4oXqh", "ap1qnmSlV7BTtU+9TrtOtk+zUq9SrlOtVK1hoGadZ5w=", "hZuIm4qdiZ6GnYWc", "eZZ5l3iYcptvmm6Zb5d0lXiV", "hpGIj4yPjpCPko2TiZSHk4aS", "bYxuinKKdop4i3eNdY1ujQ==", "kIWOh4qHioaMhY+F", "cYJ0gnaCdoNygw==", "anFscnB0cXZudQ==", "lWuVb5Rvkm+SbpRr"],
  ["om2cbo96knKWb5tuk2uHcYJ4god/hX52eXBybV9uUXRDiECPQJ1CmUqSWoxljUuYQaBAp0a7SLRanWGaaZpUqEuyRrxKxVTPU8ZgsWmpcalvrVy9VcpV0GbeZNRnzXO6eLV7tnu4ac1m12fcceBu3XDVdsl7xXLYc+CD44reldyW0om6j72YzJrVl9qj0qPMoMKbupCvkayYsJ+7psql0rHCrriXoJyhpaqwtrLBuLW4raufmZWgk6mYtqS5q7uat5G4ibSArnuWf5p6oXiueA==", "hsiHyInKi8+N1Y3bjNyK3IvZitOGyg==", "Z75mv2XAZsBjwl/LXdFd1lzTXMtfxWW+", "f71/v3vBe8B9vg==", "c7NztG+4brdysw==", "hrKJs4u2iLY=", "cbJttWu1bbNvsQ==", "fq98sXmyd7J6r3uu", "hquJq4utiq2HrA==", "hqSHo4qkjaaOqI2oiqiIp4al", "dKZ0pXeje6N8pHumead1pw==", "cKJwo2+lbKZqpmqkb6I=", "fZ97oHigeZ57ng==", "iJqJmY6akZySnpGejZ6LnYib", "eZd4mHOacJpumW+XcpV3lQ==", "iJGLkI6QkpKSk42UipM=", "bI1vjHWMdo50j2+PbY4=", "joqRiZSJlYmVipOLjos=", "m4ighaaFqIathrCHto23kLGOnYqbiQ==", "b4Rwg3KDcoR1hXaGdIdxhg==", "koKQhI2FjIWQgg==", "SoBOflR8ZXxpfmuAa4FpglyAWH9Qf0uB", "a3Juc3F1c3h0enN6cXg="],
];

// The older mesh split every triangle into sixteen, even the slender chips
// around each pore. Bisect long chords only. Adjacent faces meet at the same
// dyadic samples, preserving the traced lobes and every interior opening.
export function monsteraGeometry(rings) {
  function decode(str) {
    const bytes=atob(str), points=[];
    for (let i=0; i<bytes.length; i+=2) {
      points.push(new Vector2((bytes.charCodeAt(i)-128)/120,(bytes.charCodeAt(i+1)-128)/120));
    }
    return points;
  }
  const [outer,...holes] = rings.map(decode);
  const faces = ShapeUtils.triangulateShape(outer,holes);
  const points = [outer,...holes].flat();
  const positions=[], normals=[], uvs=[], indices=[], lookup=new Map();
  const maxChord = .14;
  function index(p) {
    const x=p.x,y=p.y;
    const key=Math.round(x*15360)*65536+Math.round(y*15360);
    if (lookup.has(key)) return lookup.get(key);
    // A shallow midrib fold, a recurved tip and slight ruffling toward the
    // margin. The central stalk terminates at (0,0,0) on every leaf.
    const t=y+.2, wave=12*y+4*x, w=Math.sqrt(x*x+.0009);
    const z=.065*(Math.sin(Math.PI*t)-Math.sin(.2*Math.PI))-.20*x*x+
      (.025*Math.sin(wave)-.059)*(w-.03)-.07*(t*t*t-.008);
    // Evaluate the normal from the leaf itself so the uneven triangulation
    // near the holes can't introduce shiny slivers into the cuticle.
    const dx=-.40*x+(.025*Math.sin(wave)-.059)*x/w+.10*Math.cos(wave)*(w-.03);
    const dy=.065*Math.PI*Math.cos(Math.PI*t)+.30*Math.cos(wave)*(w-.03)-.21*t*t;
    const length=Math.hypot(dx,dy,1), i=positions.length/3;
    positions.push(x,y,z);
    normals.push(-dx/length,-dy/length,1/length);
    uvs.push(.5+x/1.45,1-(.29+y*.83));
    lookup.set(key,i);
    return i;
  }
  function subdivide(a,b,c) {
    const ab=a.distanceToSquared(b), bc=b.distanceToSquared(c), ca=c.distanceToSquared(a);
    const longest=Math.max(ab,bc,ca);
    if (longest>maxChord*maxChord) {
      if (longest===bc) [a,b,c]=[b,c,a];
      else if (longest===ca) [a,b,c]=[c,a,b];
      const mid=a.clone().lerp(b,.5);
      subdivide(a,mid,c);
      subdivide(mid,b,c);
      return;
    }
    const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    if (Math.abs(area)<1e-12) return;
    if (area<0) indices.push(index(a),index(c),index(b));
    else indices.push(index(a),index(b),index(c));
  }
  for (const [a,b,c] of faces) subdivide(points[a],points[b],points[c]);
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}
