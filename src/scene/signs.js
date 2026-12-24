import * as THREE from 'three';
import { spot } from './builder.js';

import { planet } from './terrain.js';

/* Contact signs beside the road. They are built from the links in index.html,
   so contact details only ever need to change in that one place. */
export const SIGN_SPOTS = [0.42, 3.32, 5.255, 0.88]; // places along the road

const WIDTH = 1.75,
  HEIGHT = 0.76,
  LOW = 0.6;

function face(title, value, note) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 445;
  const x = c.getContext('2d');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const draw = () => {
    x.fillStyle = '#0b5d47';
    x.fillRect(0, 0, 1024, 445);
    x.strokeStyle = x.fillStyle = '#fff';
    x.lineWidth = 14;
    x.beginPath();
    x.roundRect(24, 24, 976, 397, 44);
    x.stroke();
    if (note !== undefined) {
      // A job: company, role and years
      x.font = '900 150px Overpass, "Trebuchet MS", sans-serif';
      x.fillText(title, 72, 182, 880);
      x.font = '700 82px Overpass, "Trebuchet MS", sans-serif';
      x.fillText(value, 76, 282, 872);
      x.fillStyle = '#ffd23f';
      x.fillText(note, 76, 378, 872);
      map.needsUpdate = true;
      return;
    }
    x.font = '900 190px Overpass, "Trebuchet MS", sans-serif';
    x.fillText(title, 76, 232, 700);
    x.font = '700 78px Overpass, "Trebuchet MS", sans-serif';
    x.fillText(value, 80, 350, 864);
    // Arrow, as on a direction sign
    x.lineWidth = 34;
    x.beginPath();
    x.moveTo(812, 210);
    x.lineTo(920, 102);
    x.moveTo(832, 98);
    x.lineTo(924, 98);
    x.lineTo(924, 190);
    x.stroke();
    map.needsUpdate = true;
  };
  draw();
  Promise.all(['900 190px Overpass', '700 78px Overpass'].map((f) => document.fonts.load(f))).then(
    draw,
    () => {},
  );
  return map;
}

const post = new THREE.MeshLambertMaterial({ color: '#d8d5e2' });
const back = new THREE.MeshLambertMaterial({ color: '#8d86a3' });

/* A road sign on two posts. `low` is the height of its lower edge. With a note it is a wider job sign. */
export function board(title, value, note, low = LOW) {
  const map = face(title, value, note);
  const size = note === undefined ? 1 : 1.35;
  const front = new THREE.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: '#fff',
    emissiveIntensity: 0.1,
  });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(WIDTH, HEIGHT, 0.05), [
    back,
    back,
    back,
    back,
    front,
    back,
  ]);
  panel.position.set(0, low + (HEIGHT * size) / 2, 0.04);
  panel.scale.set(size, size, 1);
  const group = new THREE.Group();
  for (const x of [-0.55, 0.55]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, low + 0.9, 8), post);
    p.position.set(x, (low + 0.5) / 2, -0.02);
    group.add(p);
  }
  group.add(panel);
  group.traverse((o) => (o.castShadow = o.receiveShadow = true));
  return { group, panel, front, size };
}

export const signs = [...document.querySelectorAll('.sign a')].slice(0, SIGN_SPOTS.length).map((link, i) => {
  const sign = board(link.querySelector('b').textContent, link.querySelector('span').textContent);
  const { position, quaternion, scale } = sign.group;
  spot(SIGN_SPOTS[i], -0.95, 0.22).decompose(position, quaternion, scale);
  planet.add(sign.group);
  return { link, ...sign };
});

const ray = new THREE.Raycaster();
/* Which sign of the list is under this point of the screen? Signs behind the planet do not count. */
export function signAt(clientX, clientY, camera, list) {
  ray.setFromCamera(
    new THREE.Vector2((clientX / innerWidth) * 2 - 1, 1 - (clientY / innerHeight) * 2),
    camera,
  );
  const hit = ray.intersectObjects(
    list.map((s) => s.panel),
    false,
  )[0];
  if (!hit || hit.point.y < -1.6 || hit.face.normal.z < 0.5) return null;
  return list.find((s) => s.panel === hit.object);
}
