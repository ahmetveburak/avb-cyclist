import * as THREE from 'three';
import { solid } from './builder.js';
import { PI, R, V, cos, dir, ground, min, road, sin } from './shape.js';

export const planet = new THREE.Group();

/* ---------- Land and sea ---------- */
{
  const g = new THREE.IcosahedronGeometry(1, 46),
    p = g.attributes.position,
    col = [],
    n = V(0, 0, 0),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    let low = 9;
    const mid = V(0, 0, 0);
    for (let k = 0; k < 3; k++) {
      n.fromBufferAttribute(p, i + k).normalize();
      const r = ground(n);
      low = min(low, r);
      mid.add(n);
      n.multiplyScalar(r);
      p.setXYZ(i + k, n.x, n.y, n.z);
    }
    mid.normalize();
    const v = sin(mid.x * 9) * cos(mid.y * 8 + mid.z * 7);
    c.set(low < R - 0.02 ? '#f6dc9c' : v > 0.35 ? '#8ccf5e' : v < -0.4 ? '#5fb45a' : '#74c25a');
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const land = new THREE.Mesh(g, solid);
  land.receiveShadow = true;
  const sea = new THREE.Mesh(
    new THREE.IcosahedronGeometry(R - 0.12, 20),
    new THREE.MeshLambertMaterial({ color: '#17a6b8', flatShading: true }),
  );
  sea.receiveShadow = true;
  planet.add(land, sea);
}

/* ---------- Road: a ribbon, edge lines and dashes ---------- */
function ribbon(t0, t1, o0, o1, lift, steps, mat) {
  const P = [],
    U = [],
    I = [],
    K = 8,
    row = K + 1; // K strips across, so that wide ribbons follow the curve of the planet
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    for (let k = 0; k <= K; k++) {
      const q = dir(t, road(t) + (o0 + ((o1 - o0) * k) / K) / R).multiplyScalar(R + lift);
      P.push(q.x, q.y, q.z);
      U.push(i / steps, 1 - k / K);
      if (i < steps && k < K) {
        const a = i * row + k;
        I.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  planet.add(m);
  return m;
}
{
  const DS = THREE.DoubleSide,
    lam = (o) => new THREE.MeshLambertMaterial({ side: DS, ...o }),
    white = lam({ color: '#fff6ea' });
  ribbon(0, 2 * PI, -0.56, 0.56, 0.022, 360, lam({ color: '#4b4560' }));
  ribbon(0, 2 * PI, -0.51, -0.475, 0.028, 360, white);
  ribbon(0, 2 * PI, 0.475, 0.51, 0.028, 360, white);
  for (let i = 0; i < 44; i++) {
    const t = (i / 44) * 2 * PI;
    ribbon(t, t + 0.07, -0.02, 0.02, 0.028, 3, white);
  }
}
