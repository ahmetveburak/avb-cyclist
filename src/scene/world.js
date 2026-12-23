import * as THREE from 'three';
import { A, B2, Builder, L, W, glow, ledA, ledB, plain, solid, spot } from './builder.js';
import { make } from './props.js';
import { PI, R, STRAIT, UP, V, abs, asin, dir, ground, max, rnd, road, sin, water } from './shape.js';
import { SIGN_SPOTS } from './signs.js';
import { planet } from './terrain.js';
import { HOME } from './wife.js';

/* ---------- Where everything stands ---------- */
const taken = [];
function put(name, t, off, o = {}) {
  const { yaw = 0, scale = 1, room = 0.45, lift = 0, s = 0 } = o,
    n = dir(t, road(t) + off / R),
    m = spot(t, off, yaw, scale, lift);
  for (const b of [W, L, A, B2]) b.at(m);
  make[name](s);
  taken.push([n, room / R]);
}
const float = (n) => R - 0.12 - ground(n); // lift from the sea bed up to the surface
function sail(name, t, lat, yaw, scale, s) {
  const off = (lat - road(t)) * R;
  put(name, t, off, { yaw, scale, s, room: 0.7, lift: float(dir(t, lat)) });
}

// Keep the ground around the contact signs free
for (const t of SIGN_SPOTS) taken.push([dir(t, road(t) - 0.95 / R), 0.7 / R]);
taken.push([dir(HOME[0], road(HOME[0]) + HOME[1] / R), 0.32 / R]); // and around my wife

// Landmarks. t is the place along the road (0 to 6.28); the second number is the distance from the road (minus = far side)
put('hagia', 1.02, -2.35, { room: 1.45 });
put('ortakoy', 1.97, -1.5, { room: 0.75 });
put('tower', 2.98, -1.5, { room: 0.6 });
put('tram', 3.75, -1.0, { room: 0.65 });
put('racks', 4.52, -1.25, { room: 0.8, yaw: 0.1 });
put('elephant', 5.78, -1.3, { room: 0.7, yaw: -0.2 });
put('simit', 1.52, -1.0, { room: 0.45 });
[
  [-0.02, -1.25],
  [1.68, -1.55],
  [3.98, -1.35],
  [4.2, -1.25],
  [4.86, -1.3],
  [6.05, -1.3],
  [0.42, -2.3],
  [1.62, -2.5],
  [3.3, -2.2],
  [3.62, -2],
  [5.2, -2.1],
  [5.45, -2.3],
].forEach(([t, o], i) => put('house', t, o, { s: i, room: 0.5 }));
[
  [0.7, 2.5],
  [3.3, 2.6],
  [3.55, 2.9],
  [4.7, 2.5],
  [4.95, 2.8],
  [5.9, 2.6],
].forEach(([t, o], i) => put('house', t, o, { s: i + 1, room: 0.55, yaw: PI, scale: 0.85 }));
put('racks', 1.05, 2.6, { room: 0.8, yaw: PI, scale: 0.8 });
[
  [0.3, 0.82],
  [0.75, -0.76],
  [1.2, 0.8],
  [1.36, -0.76],
  [1.85, 0.8],
  [3.15, 0.8],
  [3.5, -0.78],
  [4.2, 0.78],
  [4.95, -0.8],
  [5.65, 0.8],
  [6.1, 0.78],
].forEach(([t, o], i) => put('cat', t, o, { s: i, room: 0.2, yaw: i * 0.9 - 1 }));
[
  [0.95, 0.95],
  [1.75, -0.78],
  [4.02, -0.8],
  [4.6, 0.85],
  [5.35, 0.8],
].forEach(([t, o], i) => put('loaf', t, o, { s: i + 1, room: 0.2, yaw: i * 0.8 }));
for (let i = 0; i < 13; i++) {
  const t = 0.18 + (i * 2 * PI) / 13;
  if (water(dir(t, road(t))) < -0.12) put('lamp', t, -0.72, { room: 0.14 });
}
sail('boat', STRAIT + 0.04, -0.5, 1.3, 1, 0);
sail('boat', STRAIT - 0.02, 0.62, 1.5, 1.1, 0);
sail('boat', 1.0, 1.25, 0.4, 1, 1);
sail('boat', 4.3, 1.27, 2.5, 1.1, 0);
sail('maiden', STRAIT + 0.35, 1.2, PI, 1.1, 0);

// Fill the rest with trees, keeping the near side of the road low so that nothing hides the bike
for (let i = 0, made = 0; i < 2600 && made < 250; i++) {
  const z = rnd() * 1.75 - 0.85,
    t = rnd() * 2 * PI,
    lat = asin(z),
    off = (lat - road(t)) * R,
    n = dir(t, lat);
  if (abs(off) < 0.72 || water(n) > -0.07) continue;
  const low = off > 0 && off < 2.1,
    room = low ? 0.16 : 0.24;
  if (taken.some(([q, r]) => q.angleTo(n) < r + room / R)) continue;
  const k = rnd();
  put(
    low
      ? k < 0.42
        ? 'tulips'
        : k < 0.85
          ? 'bush'
          : 'rock'
      : k < 0.42
        ? 'judas'
        : k < 0.66
          ? 'green'
          : k < 0.82
            ? 'cypress'
            : k < 0.94
              ? 'bush'
              : 'rock',
    t,
    off,
    { room, s: made, scale: 0.8 + rnd() * 0.45, yaw: rnd() * 6 },
  );
  made++;
}

/* Suspension bridge over the strait */
export function bridge() {
  const I = new THREE.Matrix4();
  W.at(I);
  L.at(I);
  const at = (t, o, h) => dir(t, road(t) + o / R).multiplyScalar(R + h),
    a = STRAIT - 0.36,
    b = STRAIT + 0.36,
    T = 0.2,
    H = 2.35,
    c = '#d5322f';
  for (const o of [-0.64, 0.64]) {
    const N = 24,
      cable = (u) => {
        const d = abs(u);
        return d > T ? 0.1 + (H - 0.1) * (1 - (d - T) / (0.36 - T)) ** 1.35 : 0.5 + (H - 0.5) * (d / T) ** 2;
      };
    for (let i = 0; i < N; i++) {
      const t0 = a + ((b - a) * i) / N,
        t1 = a + ((b - a) * (i + 1)) / N;
      W.seg(at(t0, o, -0.03), at(t1, o, -0.03), 0.055, c).seg(at(t0, o, 0.2), at(t1, o, 0.2), 0.014, '#fff');
      W.seg(at(t0, o, cable(t0 - STRAIT)), at(t1, o, cable(t1 - STRAIT)), 0.022, '#fff6ea');
      if (i) W.seg(at(t0, o, 0), at(t0, o, cable(t0 - STRAIT)), 0.008, '#fff6ea', 3);
    }
    for (const s of [-T, T]) {
      W.seg(at(STRAIT + s, o, -0.5), at(STRAIT + s, o, H), 0.06, c, 6);
      L.ball(0.045, ...at(STRAIT + s, o, H + 0.09).toArray(), '#fff');
    }
  }
  for (const s of [-T, T])
    for (const h of [2.12, 2.3]) W.seg(at(STRAIT + s, -0.64, h), at(STRAIT + s, 0.64, h), 0.045, c);
}
bridge();

const world = W.mesh(solid);
world.castShadow = world.receiveShadow = true;
planet.add(world, L.mesh(glow), A.mesh(ledA), B2.mesh(ledB));

/* Clouds drift on their own, slower than the ground */
export const clouds = new THREE.Group();
clouds.position.y = -R;
{
  const C = new Builder();
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * 2 * PI + rnd() * 0.3,
      lat = -0.35 - rnd() * 0.35,
      n = dir(t, lat);
    C.at(
      new THREE.Matrix4().compose(
        n.clone().multiplyScalar(R + 2.5 + rnd() * 0.7),
        new THREE.Quaternion().setFromUnitVectors(UP, n),
        V(1, 1, 1),
      ),
    );
    C.ball(0.3, 0, 0, 0, '#fff', 1.3, 0.8, 0.9)
      .ball(0.22, 0.36, -0.04, 0.04, '#fff', 1.2, 0.8, 1)
      .ball(0.2, -0.36, -0.05, 0, '#fff', 1.2, 0.8, 1);
  }
  clouds.add(C.mesh(plain));
}

/* Seagulls glide beside the rider */
export const gulls = [
  [-1.5, 2.1, -1.1, 1],
  [-2.15, 1.75, -1.6, 0.8],
  [1.75, 2.2, -1.9, 0.85],
].map(([x, y, z, s], i) => {
  const g = new THREE.Group(),
    b = new Builder().at(new THREE.Matrix4());
  b.ball(0.07, 0, 0, 0, '#fff', 2, 0.85, 0.9)
    .ball(0.045, 0.14, 0.035, 0, '#fff')
    .cyl(0, 0.014, 0.06, 4, 0.2, 0.0, 0, '#ffb01f', 0, 0, -PI / 2)
    .box(0.1, 0.012, 0.07, -0.17, 0, 0, '#cfd6e4');
  for (const e of [-1, 1]) b.ball(0.008, 0.165, 0.05, e * 0.035, '#1b1430');
  g.add(b.mesh(plain));
  g.wings = [-1, 1].map((e) => {
    const w = new Builder().at(new THREE.Matrix4());
    w.box(0.12, 0.012, 0.26, 0, 0, e * 0.13, '#e3e8f2')
      .box(0.08, 0.011, 0.2, -0.025, 0, e * 0.34, '#aeb9cf', 0, e * 0.2)
      .box(0.05, 0.011, 0.07, -0.055, 0, e * 0.46, '#2c2540', 0, e * 0.3);
    const m = w.mesh(plain);
    g.add(m);
    m.side = e;
    return m;
  });
  g.scale.setScalar(s);
  g.home = V(x, y, z);
  g.phase = i * 2.1;
  return g;
});
export function flyGulls(time) {
  for (const g of gulls) {
    const p = time + g.phase,
      flap = sin(p * 7) * (0.25 + 0.35 * max(0, sin(p * 0.9)));
    g.position.copy(g.home);
    g.position.x += sin(p * 0.5) * 0.35;
    g.position.y += sin(p * 0.8) * 0.14;
    g.rotation.set(sin(p * 0.5) * 0.15, 0, sin(p * 0.8 + 1) * 0.08);
    for (const w of g.wings) w.rotation.x = -w.side * (0.12 + flap);
  }
}
