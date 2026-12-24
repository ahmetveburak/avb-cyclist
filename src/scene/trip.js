import * as THREE from 'three';
import './world.js'; // the planet must take its shapes out of the builders first
import { A, B2, L, W, glow, ledA, ledB, snowy } from './builder.js';
import { make } from './props.js';
import { V, max } from './shape.js';
import { board } from './signs.js';

/* The experience road: a straight strip of land that floats in the sky.
   The jobs come from the list in index.html, in the same order. Add as many as you like. */
export const FIRST = 8; // where the first job stands
const GAP = 6.5, // from one job to the next
  AFTER = 4; // road after the last job, before the clouds come

export const trip = new THREE.Group();
trip.visible = false;
const land = snowy('vec3(0.0, 1.0, 0.0)');

function put(name, x, z, { yaw = 0, scale = 1, s = 0 } = {}) {
  const m = new THREE.Matrix4()
    .makeRotationY(yaw)
    .scale(V(scale, scale, scale))
    .setPosition(x, 0, z);
  for (const b of [W, L, A, B2]) b.at(m);
  make[name](s);
}
// Everything put down since the last call, as one mesh per material
function collect(parent) {
  for (const [b, mat] of [
    [W, land],
    [L, glow],
    [A, ledA],
    [B2, ledB],
  ]) {
    if (!b.p.length) continue;
    const m = b.mesh(mat);
    m.castShadow = m.receiveShadow = mat === land;
    parent.add(m);
  }
}

/* ---------- The land: one piece that repeats, so the road never runs out ---------- */
const LONG = 10,
  PIECES = 5,
  BACK = -26; // how far the land reaches behind the rider
const piece = new THREE.Group();
{
  W.at(new THREE.Matrix4());
  W.box(LONG, 0.3, 4.9, 0, -0.3, -0.25, '#74c25a').box(LONG, 0.35, 4.5, 0, -0.65, -0.25, '#a8744f');
  collect(piece);
  // The road stays clear of snow, as on the planet
  W.box(LONG, 0.012, 1.12, 0, 0, 0, '#4b4560');
  for (const z of [-0.49, 0.49]) W.box(LONG, 0.016, 0.035, 0, 0, z, '#fff6ea');
  for (let i = 0; i < 8; i++) W.box(0.5, 0.016, 0.04, (i - 3.5) * 1.25, 0, 0, '#fff6ea');
  const tarmac = W.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
  tarmac.receiveShadow = true;
  piece.add(tarmac);
  // Rocks under the land
  for (const [x, z, r] of [
    [-4, 0.5, 0.8],
    [-2.4, -0.5, 1.1],
    [-0.6, 0.3, 0.9],
    [1.2, -0.3, 1.2],
    [2.9, 0.6, 0.85],
    [4.2, -0.6, 1],
  ])
    W.ball(r, x, -0.35 - r * 0.85, z, '#8a5a44', 1.2, 0.85, 1, 0);
  [
    ['judas', -4.3, -2],
    ['cypress', -3.1, -2.2],
    ['green', -1.6, -2.1],
    ['bush', -0.7, -1.7],
    ['judas', 0.8, -2.2],
    ['cypress', 2.2, -2.1],
    ['green', 3.5, -2.2],
    ['bush', 4.5, -1.5],
    ['tulips', -4.4, 1.1],
    ['bush', -3.3, 1.6],
    ['tulips', -2.2, 0.95],
    ['rock', -1.2, 1.7],
    ['cat', -0.2, 0.95],
    ['tulips', 0.9, 1.5],
    ['bush', 2, 1],
    ['tulips', 3, 1.7],
    ['loaf', 4.1, 1],
    ['lamp', -2.5, -0.75],
    ['lamp', 2.5, -0.75],
  ].forEach(([name, x, z], s) => put(name, x, z, { s, yaw: name === 'cat' ? 0.5 : 0 }));
  collect(piece);
}
const pieces = Array.from({ length: PIECES }, (_, i) => (i ? piece.clone() : piece));
trip.add(...pieces);

/* ---------- One stop per job: a tall sign and something from the city ---------- */
const SIGHTS = [
  ['racks', 0.95],
  ['tram', 0.95],
  ['tower', 0.8],
  ['simit', 1.1],
  ['elephant', 0.95],
  ['ortakoy', 0.75],
];
export const boards = [...document.querySelectorAll('#jobs li')].map((li, i) => {
  const text = (tag) => li.querySelector(tag)?.textContent ?? '';
  // Tall enough to stand above the rider's head
  const b = board(text('b'), text('span'), text('i'), 2);
  b.group.position.set(FIRST + i * GAP, 0, -0.95);
  b.group.rotation.y = 0.22;
  trip.add(b.group);
  const sight = new THREE.Group();
  const [name, scale] = SIGHTS[i % SIGHTS.length];
  put(name, 0, 0, { scale });
  collect(sight);
  sight.position.set(FIRST + i * GAP + 2.2, 0, -1.45);
  trip.add(sight);
  return { link: li, ...b };
});
export const tripLength = FIRST + (boards.length - 1) * GAP + AFTER;

/* Move the land and the signs to where the rider is, `s` along the road */
export function ride(s) {
  pieces.forEach((p, i) => {
    const all = LONG * PIECES,
      x = i * LONG - s;
    p.position.x = ((((x - BACK) % all) + all) % all) + BACK;
  });
  for (const o of trip.children) if (!pieces.includes(o)) o.position.x = (o.userData.x ??= o.position.x) - s;
}
/* 1 when a sign is at the best place to read it, 0 when none is near */
export const reading = (s, at) =>
  max(0, ...boards.map((_, i) => Math.exp(-(((FIRST + i * GAP - s - at) / 0.95) ** 2))));

/* ---------- The clouds that hide the change from one place to the other ---------- */
const DEPTH = 5, // distance from the camera
  STEP = 0.42,
  ROWS = 9,
  MAX = 40;
export const bank = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(0.5, 1),
  new THREE.MeshLambertMaterial({ color: '#fff', flatShading: true }),
  ROWS * MAX,
);
bank.frustumCulled = false;
bank.visible = false;
let reach = 0,
  middle = 0;
/* Make the bank just wide enough for this screen. shiftX, shiftY: how far the picture is moved, as in camera.setViewOffset */
export function sizeBank(camera, shiftX, shiftY) {
  const h = DEPTH * Math.tan((camera.fov * Math.PI) / 360),
    w = h * camera.aspect,
    cols = Math.min(MAX, Math.ceil((2 * w + 1.4) / STEP) + 1),
    wide = ((cols - 1) * STEP) / 2,
    m = new THREE.Matrix4();
  for (let i = 0; i < cols * ROWS; i++) {
    const c = Math.floor(i / ROWS),
      r = i % ROWS,
      size = 1 + ((i * 7) % 5) * 0.09;
    m.makeRotationY(i * 1.7).scale(V(size, size, size));
    m.setPosition(c * STEP - wide + ((r * 5) % 4) * 0.09, (r - (ROWS - 1) / 2) * 0.36, ((i * 3) % 4) * -0.08);
    bank.setMatrixAt(i, m);
  }
  bank.count = cols * ROWS;
  bank.instanceMatrix.needsUpdate = true;
  middle = 2 * w * shiftX;
  bank.position.set(middle, -2 * h * shiftY, -DEPTH);
  reach = w + wide + 0.9;
}
/* p from 0 to 1: the clouds come in from the right, cover everything at 0.5 and leave to the left */
export function sweep(p) {
  bank.visible = p > 0 && p < 1;
  bank.position.x = middle + reach * (1 - 2 * p);
}
