import * as THREE from 'three';
import { PI, R, UP, V, cos, dir, ground, road, sin } from './shape.js';

/* ---------- Builder: merges many small shapes into one mesh (one draw call) ---------- */
export class Builder {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.base = new THREE.Matrix4();
  }
  at(m) {
    this.base = m;
    return this;
  }
  add(g, color, local) {
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(this.base.clone().multiply(local));
    g.computeVertexNormals();
    const c = new THREE.Color(color),
      P = g.attributes.position.array,
      N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) {
      this.p.push(P[i]);
      this.n.push(N[i]);
    }
    for (let i = 0; i < P.length; i += 3) this.c.push(c.r, c.g, c.b);
    return this;
  }
  m(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return new THREE.Matrix4().compose(
      V(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      V(sx, sy, sz),
    );
  }
  box(w, h, d, x, y, z, c, rx, ry, rz) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, this.m(x, y + h / 2, z, rx, ry, rz));
  }
  cyl(a, b, h, s, x, y, z, c, rx, ry, rz) {
    return this.add(new THREE.CylinderGeometry(a, b, h, s), c, this.m(x, y + h / 2, z, rx, ry, rz));
  }
  ball(r, x, y, z, c, sx = 1, sy = 1, sz = 1, d = 1) {
    return this.add(new THREE.IcosahedronGeometry(r, d), c, this.m(x, y, z, 0, x * 9 + z * 5, 0, sx, sy, sz));
  }
  seg(a, b, r, c, s = 5) {
    const v = b.clone().sub(a),
      q = new THREE.Quaternion().setFromUnitVectors(UP, v.clone().normalize());
    return this.add(
      new THREE.CylinderGeometry(r, r, v.length(), s),
      c,
      new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1)),
    );
  }
  roof(w, h, d, x, y, z, c) {
    const s = new THREE.Shape([
      new THREE.Vector2(-w / 2, 0),
      new THREE.Vector2(w / 2, 0),
      new THREE.Vector2(0, h),
    ]);
    return this.add(
      new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }),
      c,
      this.m(x, y, z - d / 2),
    );
  }
  dome(r, x, y, z, c, sy = 1) {
    return this.add(
      new THREE.SphereGeometry(r, 18, 8, 0, 2 * PI, 0, PI / 2),
      c,
      this.m(x, y, z, 0, 0, 0, 1, sy, 1),
    );
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [
      ['position', this.p],
      ['normal', this.n],
      ['color', this.c],
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    this.p = [];
    this.n = [];
    this.c = []; // empty again, ready for the next mesh
    return new THREE.Mesh(g, mat);
  }
}
// One builder per material: painted things, windows and lamps, and two groups of blinking LEDs
export const W = new Builder(),
  L = new Builder(),
  A = new Builder(),
  B2 = new Builder();

// Matrix for something standing at road position t, `off` units to the side (+ is nearer the viewer), facing the road
export function spot(t, off, yaw = 0, scale = 1, lift = 0) {
  const lat = road(t) + off / R,
    n = dir(t, lat),
    f = V(-sin(lat) * sin(t), -sin(lat) * cos(t), cos(lat)).multiplyScalar(off > 0 ? -1 : 1);
  return new THREE.Matrix4()
    .makeBasis(n.clone().cross(f), n, f)
    .setPosition(n.clone().multiplyScalar(ground(n) + lift))
    .multiply(new THREE.Matrix4().makeRotationY(yaw))
    .scale(V(scale, scale, scale));
}

export const plain = new THREE.MeshLambertMaterial({ vertexColors: true }); // clouds and birds

/* Land and buildings. `cover` (0 to 1) turns every surface that faces the sky white with snow.
   `up` says where the sky is: away from the middle on the planet, straight up on a flat road. */
export const cover = { value: 0 };
export function snowy(up) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.customProgramCacheKey = () => up;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.cover = cover;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vFacesUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFacesUp = dot(${up}, normal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFacesUp;\nuniform float cover;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.82, 0.92), cover * smoothstep(0.42, 0.62, vFacesUp));`,
      );
  };
  return mat;
}
export const solid = snowy('normalize(position)');
export const glow = new THREE.MeshBasicMaterial({ color: '#5b7f96' }); // windows and lamps
export const ledA = new THREE.MeshBasicMaterial({ vertexColors: true }),
  ledB = ledA.clone();
