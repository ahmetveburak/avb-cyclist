import * as THREE from 'three';
import { rnd } from './shape.js';

/* Rain and snow fall in a box around the rider and wrap around at its edges */
const SIZE = [15, 9, 9],
  LOW = [-8, -3, -4.5];
const wrap = (v, i) => ((((v - LOW[i]) % SIZE[i]) + SIZE[i]) % SIZE[i]) + LOW[i];
const drops = (n) =>
  Array.from({ length: n }, () => [0, 1, 2].map((i) => LOW[i] + rnd() * SIZE[i]).concat(rnd()));

function points(count, each) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * each * 3), 3));
  return g;
}

const RAIN = drops(650),
  SNOW = drops(620);
const rain = new THREE.LineSegments(
  points(RAIN.length, 2),
  new THREE.LineBasicMaterial({ color: '#f2f7ff', transparent: true, depthWrite: false }),
);

const flake = document.createElement('canvas');
flake.width = flake.height = 32;
{
  const x = flake.getContext('2d');
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(16, 16, 14, 0, 7);
  x.fill();
}
const snow = new THREE.Points(
  points(SNOW.length, 1),
  new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(flake),
    size: 0.13,
    transparent: true,
    depthWrite: false,
  }),
);
rain.frustumCulled = snow.frustumCulled = false;
export const weather = new THREE.Group();
weather.add(rain, snow);

/* wind = how far the rider has come, so that drops blow past him; amounts go from 0 to 1 */
export function fall(time, wind, rainAmount, snowAmount) {
  rain.visible = rainAmount > 0.01;
  snow.visible = snowAmount > 0.01;
  if (rain.visible) {
    const p = rain.geometry.attributes.position;
    RAIN.forEach(([x, y, z, r], i) => {
      const a = wrap(x - wind * 1.2 - time * 1.2, 0),
        b = wrap(y - time * (9 + r * 3), 1);
      p.setXYZ(i * 2, a, b, z);
      p.setXYZ(i * 2 + 1, a + 0.05, b + 0.26 + r * 0.14, z);
    });
    p.needsUpdate = true;
    rain.material.opacity = 0.6 * rainAmount;
  }
  if (snow.visible) {
    const p = snow.geometry.attributes.position;
    SNOW.forEach(([x, y, z, r], i) =>
      p.setXYZ(
        i,
        wrap(x - wind * 0.9 + Math.sin(time * (0.6 + r) + r * 20) * 0.25, 0),
        wrap(y - time * (0.7 + r * 0.6), 1),
        wrap(z + Math.sin(time * 0.7 + r * 40) * 0.2, 2),
      ),
    );
    p.needsUpdate = true;
    snow.material.opacity = snowAmount;
  }
}
