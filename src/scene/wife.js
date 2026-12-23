import * as THREE from 'three';
import { onTheme, theme } from '../theme.js';
import { spot } from './builder.js';
import { ball, bend, mesh, paint, tube } from './rider.js';
import { PI, V, cos, max, sin } from './shape.js';
import { planet } from './terrain.js';

/* My wife. She waves from outside our house, where every lap starts and ends. */
export const HOME = [0.07, -0.86]; // place along the road, distance from it

const SKIN = paint('#f6c3a0'),
  SCARF = paint(), // these three get their colours from the Customize panel, see below
  FOLD = paint(),
  DRESS = paint(),
  HEM = paint('#fff6ea'),
  DARK = paint('#1b1430', { roughness: 0.2 }),
  BLUE = paint('#2f8fe8', { roughness: 0.2 }),
  CHEEK = paint('#f08d8d'),
  LOVE = paint('#ff2f55', { roughness: 0.3, emissive: '#ff2f55', emissiveIntensity: 0.45 }); // also seen at night

onTheme(() => {
  SCARF.color.set(theme.scarf);
  DRESS.color.set(theme.dress);
  // The fold is a bit darker than the scarf, or a bit lighter on a very dark one
  const dark = SCARF.color.getHSL({}).l < 0.06;
  FOLD.color.copy(SCARF.color).lerp(new THREE.Color(dark ? '#fff' : '#000'), dark ? 0.08 : 0.25);
});

const her = new THREE.Group();
spot(...HOME, 0.3).decompose(her.position, her.quaternion, her.scale);
planet.add(her);

// Long dress and shoes. She faces +z, the ground is y = 0
for (const x of [-0.08, 0.08]) ball(0.06, HEM, x, 0.05, 0.13, her, 0.9, 0.7, 1.4);
tube(V(0, 0.06), V(0, 0.8), 0.27, DRESS, her, 0.13);
tube(V(0, 0.06), V(0, 0.1), 0.276, HEM, her, 0.268);
ball(0.145, DRESS, 0, 0.78, 0, her, 1.15, 0.8, 0.9);

// The arm that rests, and the arm that waves from the shoulder
const sleeve = (a, b, hand, p) => {
  tube(a, b, 0.05, DRESS, p, 0.06);
  ball(0.05, DRESS, a.x, a.y, a.z, p);
  ball(0.05, SKIN, hand.x, hand.y, hand.z, p, 0.9, 1.15, 0.75);
};
sleeve(V(0.14, 0.79), V(0.25, 0.5, 0.08), V(0.265, 0.455, 0.09), her);
const arm = new THREE.Group();
arm.position.set(-0.14, 0.79, 0.02);
her.add(arm);
sleeve(V(0, 0), V(-0.12, 0.32, 0.04), V(-0.14, 0.385, 0.05), arm);
ball(0.02, SKIN, -0.095, 0.375, 0.06, arm, 1.3, 0.8, 0.8); // thumb

// Head, with the scarf around the face and over the shoulders
const head = new THREE.Group();
head.position.y = 1.08;
her.add(head);
ball(0.235, SCARF, 0, 0.01, -0.03, head, 1, 1.04, 1);
ball(0.19, SKIN, 0, -0.005, 0.052, head, 0.93, 1, 0.92);
tube(V(0, -0.34), V(0, -0.12), 0.215, SCARF, head, 0.15);
ball(0.215, SCARF, 0, -0.34, 0, head, 1, 0.28, 1);
bend(
  [V(-0.15, -0.14, 0.1), V(0, -0.225, 0.19), V(0.15, -0.27, 0.15), V(0.2, -0.33, 0.03)],
  0.022,
  FOLD,
  head,
);
const eyes = [-1, 1].map((x) => {
  ball(0.0085, HEM, x * 0.07 + 0.008, 0.012, 0.236, head);
  ball(0.03, CHEEK, x * 0.108, -0.058, 0.186, head, 1, 0.7, 0.45);
  const eye = ball(0.031, BLUE, x * 0.07, -0.002, 0.211, head, 1, 1.25, 0.6);
  ball(0.016, DARK, 0, 0, 0.0185, eye); // pupil, blinks with the eye
  return eye;
});
const smile = mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 16, PI), DARK, head);
smile.position.set(0, -0.062, 0.217);
smile.rotation.z = PI;

// The heart above her
const shape = new THREE.Shape()
  .moveTo(0, -0.17)
  .bezierCurveTo(-0.08, -0.09, -0.19, -0.02, -0.19, 0.07)
  .bezierCurveTo(-0.19, 0.18, -0.05, 0.2, 0, 0.09)
  .bezierCurveTo(0.05, 0.2, 0.19, 0.18, 0.19, 0.07)
  .bezierCurveTo(0.19, -0.02, 0.08, -0.09, 0, -0.17);
const heart = mesh(
  new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelSize: 0.025,
    bevelThickness: 0.03,
    bevelSegments: 4,
    curveSegments: 16,
  }).center(),
  LOVE,
  her,
);

/* Returns how close the rider is, from 0 to 1. The closer he is, the bigger her heart beats. */
export function greet(time, t) {
  const near = max(0, cos(t - HOME[0])) ** 6;
  arm.rotation.z = 0.08 + sin(time * 8) * 0.3;
  head.rotation.z = sin(time * 2) * 0.06;
  const blink = (time + 1.3) % 4.1 < 0.12 ? 0.12 : 1;
  for (const e of eyes) e.scale.y = 1.25 * blink;
  heart.position.y = 1.62 + sin(time * 2) * 0.03;
  heart.rotation.y = sin(time * 1.4) * 0.35;
  heart.scale.setScalar(1 + (0.06 + 0.1 * near) * max(0, sin(time * 6)));
  return near;
}
