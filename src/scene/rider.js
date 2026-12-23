import * as THREE from 'three';
import { PI, UP, V, cos, hypot, max, min, sin } from './shape.js';

/* The jersey can change colour. Dots are a small repeating picture. */
function dotted(base, dot) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = dot;
  for (const [a, b] of [
    [32, 32],
    [96, 96],
  ]) {
    x.beginPath();
    x.arc(a, b, 21, 0, 7);
    x.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}
export function wear({ base, band, dots }) {
  const maps = [M.jersey, M.sleeve].map((m) => m.map);
  maps.forEach((map) => map?.dispose());
  for (const [m, across, up] of [
    [M.jersey, 7, 5],
    [M.sleeve, 3, 1.5],
  ]) {
    m.map = dots ? dotted(base, dots) : null;
    m.map?.repeat.set(across, up);
    m.color.set(dots ? '#fff' : base);
    m.needsUpdate = true;
  }
  M.chest.color.set(band);
}

/* ---------- The bike and rider ----------  x is forward, the ground is y = 0 */
export const rider = new THREE.Group();
export const paint = (c = '#fff', o = {}) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
const M = {
  frame: paint('#ff6f5e', { roughness: 0.25 }), // coral, from the photo of the real bike
  tip: paint('#ffffff', { roughness: 0.3 }), // white fork ends
  carbon: paint('#1d1a26', { roughness: 0.4 }), // rims, seat post, cockpit,
  dark: paint('#231d33'),
  metal: paint('#d8d5e2', { roughness: 0.3 }),
  skin: paint('#f2b48c'),
  jersey: paint('#ffd02e'),
  sleeve: paint('#ffd02e'),
  band: paint('#fff6ea'),
  chest: paint('#fff6ea'), // stripe on the jersey
  bib: paint('#2b2352'),
  shoe: paint('#ffffff'),
  helmet: paint('#fff6ea', { roughness: 0.35 }),
  rear: new THREE.MeshBasicMaterial({ color: '#ff3048' }),
  eye: paint('#1b1430', { roughness: 0.2 }),
  cheek: paint('#ec8a78'),
};
export const mesh = (g, m, p = rider) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  p.add(o);
  return o;
};
export const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => {
  const o = mesh(new THREE.SphereGeometry(r, 24, 18), m, p);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
};
function stretch(o, a, b) {
  const v = b.clone().sub(a);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(UP, v.normalize());
  return o;
}
export const tube = (a, b, r, m, p = rider, r2 = r) =>
  stretch(mesh(new THREE.CylinderGeometry(r2, r, a.distanceTo(b), 12), m, p), a, b);
export const bend = (pts, r, m, p = rider) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 8), m, p);

export const WR = 0.345;
const rear = V(-0.44, WR),
  front = V(0.6, WR),
  bb = V(0, 0.29),
  seat = V(-0.17, 0.83),
  ht = V(0.41, 0.87),
  hb = V(0.455, 0.72),
  CR = 0.165;
function wheel(at) {
  const g = new THREE.Group();
  g.position.copy(at);
  rider.add(g);
  mesh(new THREE.TorusGeometry(WR - 0.022, 0.022, 10, 48), M.dark, g);
  mesh(new THREE.TorusGeometry(WR - 0.066, 0.03, 8, 48), M.carbon, g).scale.z = 0.5; // deep carbon rim
  const disc = mesh(new THREE.RingGeometry(0.045, 0.072, 32), M.metal, g); // brake disc
  disc.position.z = 0.034;
  const lock = mesh(new THREE.CircleGeometry(0.03, 20), M.carbon, g);
  lock.position.z = 0.05;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * PI;
    tube(
      V(cos(a + 0.2) * 0.02, sin(a + 0.2) * 0.02, i % 2 ? 0.025 : -0.025),
      V(cos(a) * (WR - 0.09), sin(a) * (WR - 0.09)),
      0.0035,
      M.metal,
      g,
    ).castShadow = false;
  }
  const h = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 12), M.metal, g);
  h.rotation.x = PI / 2;
  return g;
}
export const wheels = [wheel(rear), wheel(front)];
tube(bb, seat, 0.023, M.frame);
tube(bb, hb, 0.036, M.frame, rider, 0.041);
tube(V(-0.155, 0.785), V(0.415, 0.838), 0.021, M.frame, rider, 0.027);
tube(V(0.13, 0.833), V(0.42, 0.87), 0.006, M.carbon, rider, 0.02); // black wedge on the top tube
tube(hb, V(0.415, 0.852), 0.036, M.frame, rider, 0.031);
tube(V(0.415, 0.85), ht.clone().add(V(-0.004, 0.02)), 0.032, M.carbon, rider, 0.026);
ball(0.038, M.frame, 0.45, 0.715, 0);
ball(0.034, M.frame, 0, 0.29, 0, rider, 1, 1, 1.2);
for (const z of [-1, 1]) {
  tube(V(0, 0.29, z * 0.03), V(rear.x, rear.y, z * 0.05), 0.012, M.frame);
  tube(V(-0.14, 0.72, z * 0.015), V(rear.x, rear.y, z * 0.05), 0.01, M.frame);
  bend(
    [
      V(0.455, 0.72, z * 0.02),
      V(0.475, 0.62, z * 0.045),
      V(0.53, 0.47, z * 0.05),
      V(front.x, front.y, z * 0.05),
    ],
    0.016,
    M.frame,
  );
  tube(V(0.56, 0.425, z * 0.0505), V(front.x, front.y - 0.005, z * 0.05), 0.0185, M.tip);
}
tube(seat, V(-0.2, 0.94), 0.017, M.carbon);
{
  const s = ball(0.1, M.dark, -0.19, 0.955, 0, rider, 1.35, 0.24, 0.62);
  ball(0.05, M.dark, -0.05, 0.955, 0, rider, 1.6, 0.34, 0.6);
}
tube(ht, V(0.52, 0.92), 0.018, M.dark);
const hood = (z) => V(0.63, 0.955, z * 0.19);
tube(V(0.52, 0.92, -0.19), V(0.52, 0.92, 0.19), 0.014, M.dark);
for (const z of [-1, 1]) {
  bend(
    [
      V(0.52, 0.92, z * 0.19),
      V(0.6, 0.92, z * 0.19),
      V(0.645, 0.86, z * 0.195),
      V(0.6, 0.78, z * 0.2),
      V(0.5, 0.77, z * 0.2),
    ],
    0.015,
    M.dark,
  );
  bend([V(0.6, 0.925, z * 0.19), V(0.65, 0.95, z * 0.19), V(0.665, 0.99, z * 0.19)], 0.018, M.dark);
}
{
  const b = tube(V(0.13, 0.44), V(0.245, 0.565), 0.033, M.carbon);
  b.position.y += 0.045;
  b.position.x -= 0.03;
}
ball(0.022, M.rear, -0.225, 0.86, 0);
ball(0.024, M.band, 0.56, 0.905, 0);
{
  // drivetrain on the side facing the viewer
  const ring = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 32), M.carbon);
  ring.rotation.x = PI / 2;
  ring.position.set(0, 0.29, 0.055);
  const teeth = mesh(new THREE.TorusGeometry(0.076, 0.005, 6, 40), M.metal);
  teeth.position.set(0, 0.29, 0.055);
  const cas = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 20), M.metal);
  cas.rotation.x = PI / 2;
  cas.position.set(rear.x, rear.y, 0.055);
  tube(V(0, 0.365, 0.055), V(rear.x, rear.y + 0.04, 0.055), 0.005, M.dark);
  tube(V(0, 0.215, 0.055), V(rear.x + 0.02, rear.y - 0.09, 0.055), 0.005, M.dark);
  tube(V(rear.x + 0.02, rear.y - 0.09, 0.055), V(rear.x, rear.y - 0.04, 0.055), 0.012, M.dark);
}
// Moving parts, posed every frame
const limb = (len, r1, r2, m) => {
  const g = new THREE.Group();
  const c = mesh(new THREE.CylinderGeometry(r2, r1, len, 14), m, g);
  ball(r1, m, 0, -len / 2, 0, g);
  ball(r2, m, 0, len / 2, 0, g);
  rider.add(g);
  return g;
};
const TH = 0.46,
  SH = 0.455,
  UA = 0.31,
  FA = 0.31;
const side = [1, -1].map((z) => {
  const foot = new THREE.Group();
  rider.add(foot);
  ball(0.05, M.shoe, 0.035, 0.005, 0, foot, 1.9, 0.8, 0.9);
  ball(0.04, M.shoe, -0.02, 0.04, 0, foot, 1, 1.1, 0.95);
  {
    const p = mesh(new THREE.BoxGeometry(0.09, 0.018, 0.07), M.dark, foot);
    p.position.set(0.03, -0.045, 0);
  }
  const crank = mesh(new THREE.CylinderGeometry(0.013, 0.017, CR, 8), M.carbon);
  const shin = limb(SH, 0.058, 0.038, M.skin),
    sock = mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.12, 14), M.band, shin);
  sock.position.y = SH / 2 - 0.07;
  const thigh = limb(TH * 0.72, 0.092, 0.07, M.bib),
    knee = ball(0.064, M.skin, 0, 0, 0),
    thighSkin = limb(TH * 0.28, 0.066, 0.06, M.skin);
  const upper = limb(UA * 0.6, 0.062, 0.054, M.sleeve),
    upperSkin = limb(UA * 0.4, 0.044, 0.04, M.skin),
    fore = limb(FA, 0.042, 0.032, M.skin),
    hand = ball(0.046, M.dark, 0, 0, 0, rider, 1.15, 0.85, 0.9);
  return { z, foot, crank, shin, thigh, knee, thighSkin, upper, upperSkin, fore, hand };
});
const torso = mesh(new THREE.CapsuleGeometry(0.155, 0.33, 8, 24), M.jersey);
torso.scale.set(0.92, 1, 1.05);
const belt = mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.075, 28), M.chest, torso);
belt.position.y = 0.06;
const hips = ball(0.155, M.bib, 0, 0, 0, rider, 1.05, 0.92, 1.05),
  neck = limb(0.12, 0.06, 0.055, M.skin);
const head = new THREE.Group();
rider.add(head);
{
  ball(0.2, M.skin, 0, 0, 0, head, 1, 1.02, 0.96);
  const dome = mesh(new THREE.SphereGeometry(0.222, 32, 16, 0, 2 * PI, 0, PI * 0.5), M.helmet, head);
  dome.scale.set(1.14, 1, 1);
  dome.position.set(-0.015, 0.045, 0);
  dome.rotation.z = 0.1;
  const rim = mesh(new THREE.TorusGeometry(0.218, 0.014, 8, 40), M.frame, head);
  rim.rotation.set(PI / 2, 0.1, 0);
  rim.scale.x = 1.14;
  rim.position.set(-0.015, 0.045, 0);
  for (const z of [-0.12, -0.04, 0.04, 0.12]) {
    const w = hypot(z, 0),
      r = Math.sqrt(0.226 * 0.226 - w * w);
    const v = mesh(new THREE.TorusGeometry(r, 0.011, 6, 24, PI * 0.62), M.dark, head);
    v.scale.x = 1.14;
    v.position.set(-0.015, 0.045, z);
    v.rotation.z = PI * 0.19 + 0.1;
  }
  const eyes = [-1, 1].map((z) => {
    const e = ball(0.026, M.eye, 0.185, -0.012, z * 0.075, head, 0.6, 1.25, 1);
    ball(0.0075, M.helmet, 0.202, 0.002, z * 0.075 + 0.008, head);
    ball(0.03, M.cheek, 0.163, -0.072, z * 0.108, head, 0.45, 0.7, 1);
    return e;
  });
  ball(0.026, M.skin, 0.2, -0.045, 0, head);
  const smile = mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 16, PI), M.eye, head);
  smile.position.set(0.178, -0.085, 0);
  smile.rotation.set(0, PI / 2, PI);
  for (const z of [-1, 1]) {
    ball(0.042, M.skin, -0.01, -0.03, z * 0.19, head, 0.8, 1.1, 0.5);
    bend([V(0.02, 0.05, z * 0.2), V(0.03, -0.1, z * 0.18), V(0.05, -0.19, z * 0.06)], 0.007, M.dark, head);
  }
  head.eyes = eyes;
}
// Two-bone joint: where the knee or elbow goes. dirSign picks which way it bends.
function joint(a, c, l1, l2, s) {
  const d = c.clone().sub(a),
    L = min(d.length(), l1 + l2 - 0.001),
    k = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = Math.sqrt(max(0, l1 * l1 - k * k));
  d.normalize();
  return a
    .clone()
    .addScaledVector(d, k)
    .addScaledVector(V(-d.y, d.x, 0).normalize(), h * s);
}
export function pose(crankA, effort, time, look) {
  const bob = sin(crankA * 2) * 0.008 * (1 + effort),
    sway = sin(crankA) * 0.012 * (1 + effort * 1.6);
  const hip = V(-0.19, 1.055 + bob, sway),
    sh = V(0.2 + 0.06 * effort, 1.44 - 0.11 * effort + bob, -sway * 0.6);
  hips.position.copy(hip).add(V(0, 0.01, 0));
  stretch(torso, hip.clone().add(V(0.015, 0.05, 0)), sh);
  const hd = sh.clone().add(V(0.155, 0.24 - 0.02 * effort, 0));
  stretch(neck, sh.clone().add(V(0.03, 0.05, 0)), hd.clone().add(V(-0.03, -0.12, 0)));
  head.position.copy(hd);
  head.rotation.set(sway * 1.5, -look, -0.05 + 0.1 * effort + sin(crankA * 2) * 0.012);
  const blink = time % 3.7 < 0.12 ? 0.12 : 1;
  head.eyes.forEach((e) => (e.scale.y = 1.25 * blink));
  for (const s of side) {
    const a = crankA + (s.z > 0 ? 0 : PI),
      ped = V(cos(a) * CR, 0.29 + sin(a) * CR, s.z * 0.125),
      z0 = s.z * 0.075;
    stretch(s.crank, V(0, 0.29, z0), V(ped.x, ped.y, z0));
    s.foot.position.set(ped.x - 0.03, ped.y + 0.054, ped.z);
    s.foot.rotation.z = -0.12 + 0.16 * sin(a);
    const h = V(hip.x, hip.y - 0.01, hip.z + s.z * 0.09),
      ank = V(ped.x - 0.055, ped.y + 0.115, ped.z),
      kn = joint(h, ank, TH, SH, 1);
    kn.z = s.z * 0.115;
    const cut = h.clone().lerp(kn, 0.72);
    stretch(s.thigh, h, cut);
    stretch(s.thighSkin, cut, kn);
    s.knee.position.copy(kn);
    stretch(s.shin, kn, ank);
    const S = sh.clone().add(V(0, -0.02, s.z * 0.155)),
      H = hood(s.z),
      el = joint(S, H, UA, FA, -1);
    el.z += s.z * 0.045;
    const c2 = S.clone().lerp(el, 0.6);
    stretch(s.upper, S, c2);
    stretch(s.upperSkin, c2, el);
    stretch(s.fore, el, H);
    s.hand.position.copy(H);
  }
}
