import * as THREE from 'three';
import { isNight, jerseyColours, onTheme, theme } from '../theme.js';
import { cover, glow, ledA, ledB, plain } from './builder.js';
import { PI, R, V, abs, atan2, clamp, cos, hypot, max, min, rnd, road, roadD, sin } from './shape.js';
import { WR, pose, rider, wear, wheels } from './rider.js';
import { signAt, signs } from './signs.js';
import { planet } from './terrain.js';
import { fall, weather } from './weather.js';
import { FIRST, bank, boards, reading, ride, sizeBank, sweep, trip, tripLength } from './trip.js';
import { greet } from './wife.js';
import { clouds, flyGulls, gulls } from './world.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

const SPEED = 1.55; // normal riding speed
const SPRINT = 2.6; // extra speed while sprinting

const DAY = { sky: '#fff3ee', gnd: '#d99bb0', hi: 2.0, sun: '#fff4d8', si: 2.3, win: '#6a93ab' };
const NIGHT = { sky: '#9a86ff', gnd: '#3b2467', hi: 1.35, sun: '#b9b4ff', si: 0.95, win: '#ffd666' };

export function start() {
  const canvas = $('scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
  } catch {
    return; // no WebGL: the page still works without the scene
  }
  root.classList.remove('noscene');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 60);
  const spin = new THREE.Group();
  spin.add(planet);
  spin.position.y = -R;
  scene.add(spin, clouds, rider, weather, trip, camera, ...gulls);
  camera.add(bank);

  /* ---------- Light ---------- */
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.position.set(-2.5, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -5, near: 1, far: 20 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0005;
  const beam = new THREE.SpotLight('#fff0b8', 0, 7, 0.42, 0.6, 1);
  beam.position.set(0.62, 0.95, 0);
  beam.target.position.set(3, -1, 0);
  rider.add(beam, beam.target);
  const starPoints = Array.from({ length: 220 }, () => [
    (rnd() - 0.5) * 44,
    rnd() * 24 - 8,
    -20 - rnd() * 4,
  ]).flat();
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPoints, 3)),
    new THREE.PointsMaterial({
      color: '#ffe9f2',
      size: 2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
    }),
  );
  scene.add(hemi, sun, stars);

  const night$ = {};
  for (const k of ['sky', 'gnd', 'sun', 'win'])
    night$[k] = [new THREE.Color(DAY[k]), new THREE.Color(NIGHT[k])];
  const mix = (target, k, n) => target.copy(night$[k][0]).lerp(night$[k][1], n);
  function light(n) {
    mix(hemi.color, 'sky', n);
    mix(hemi.groundColor, 'gnd', n);
    mix(sun.color, 'sun', n);
    mix(glow.color, 'win', n);
    hemi.intensity = DAY.hi + (NIGHT.hi - DAY.hi) * n;
    sun.intensity = DAY.si + (NIGHT.si - DAY.si) * n;
    beam.intensity = 26 * n;
    // Rain dims the light and greys the clouds; both rain and snow hide the stars
    hemi.intensity *= 1 - 0.12 * rain;
    sun.intensity *= 1 - 0.55 * rain - 0.2 * snow;
    plain.color.setScalar(1 - 0.28 * rain);
    stars.material.opacity = n * (1 - 0.85 * max(rain, snow));
    cover.value = snow;
    for (const s of [...signs, ...boards]) s.front.emissiveIntensity = 0.1 + 0.45 * n;
  }

  /* ---------- Camera and size ---------- */
  let dpr = min(devicePixelRatio || 1, 2);
  let wide = true;
  function size() {
    const w = innerWidth,
      h = innerHeight;
    wide = w > 760;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Put the rider beside the text on wide screens, and between the name and the sign on phones
    const x = wide ? -w * (w > 1100 ? 0.13 : 0.17) : 0;
    const y = wide ? -h * 0.05 : -h * 0.035;
    camera.setViewOffset(w, h, x, y, w, h);
    camera.updateProjectionMatrix();
    sizeBank(camera, x / w, y / h);
  }
  addEventListener('resize', () => {
    size();
    draw();
  });
  size();

  /* ---------- State ---------- */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !still;
  let held = false; // sprinting
  let t = -0.15; // place on the road, 0 to 2π. Starts just before home, so she is the first thing you see
  let distance = 0; // never wraps, so the clouds never jump
  let crank = 0.6,
    roll = 0,
    effort = 0,
    lean = 0,
    time = 1,
    slow = 0;
  // The experience road. The address decides: with #experience he goes there, without it he comes home
  const ROAD = '#experience';
  const wanted = () => boards.length > 0 && location.hash === ROAD;
  // Where a sign is easiest to read: ahead of the rider, or above him on a phone
  const readAt = () => (wide ? 0.9 : -0.1);
  let away = wanted(), // on the experience road now
    clouds$ = 0, // the clouds passing, from 0 to 1
    along = still ? FIRST - readAt() : 0; // how far along the experience road
  let night = isNight() ? 1 : 0;
  let rain = theme.weather === 'rain' ? 1 : 0,
    snow = theme.weather === 'snow' ? 1 : 0;
  let changed = false; // a jersey change needs one new picture, also while paused
  let mouse = null,
    hovered = null; // pointer position, sign under it
  let px = 0,
    py = 0,
    cx = 0,
    cy = 0; // camera follows the mouse a little

  function draw() {
    const lat = road(t);
    spin.visible = !away;
    trip.visible = away;
    if (away) ride(along);
    sweep(clouds$);
    planet.rotation.z = t; // roll the road under the wheels
    spin.rotation.set(-lat, atan2(roadD(t), cos(lat)), 0, 'YXZ'); // keep it centred and pointing forward
    for (const w of wheels) w.rotation.z = -roll;
    const near = away ? 0.5 * reading(along, readAt()) : greet(time, t);
    pose(-crank, effort, time, 0.42 + cx * 0.25 - near * 0.9); // he turns his head to her, or to a sign
    rider.rotation.x = lean;
    clouds.rotation.z = distance * 0.35 + time * 0.01;
    flyGulls(time);
    fall(time, distance * R, rain, snow);
    ledA.color.setScalar(sin(time * 5) > -0.2 ? 1 : 0.25);
    ledB.color.setScalar(sin(time * 3.3 + 1) > 0 ? 1 : 0.25);
    const az = 0.5 + cx * 0.3,
      el = 0.27 - cy * 0.1;
    const d = (wide ? 12.2 : max(12, 9.9 / min(1, camera.aspect * 1.45))) - effort * 0.7;
    camera.position.set(sin(az) * cos(el) * d, 0.35 + sin(el) * d, cos(az) * cos(el) * d);
    camera.lookAt(0, 0.35, 0);
    light(night);
    renderer.render(scene, camera);
  }

  function move(to) {
    away = to;
    along = still ? FIRST - readAt() : 0; // without motion, start at the first sign
    lean = 0;
    if (!to) t = -0.6; // just before home, so that she is there when the clouds are gone
    root.classList.toggle('away', to);
  }
  function step(dt) {
    const leaving = clouds$ > 0 && clouds$ < 0.5; // he sprints into the clouds
    effort += ((held || leaving ? 1 : 0) - effort) * min(1, dt * 3.5);
    slow += ((hovered ? 1 : 0) - slow) * min(1, dt * 5); // nearly stop so that a sign is easy to click
    const v = (SPEED + effort * SPRINT) * (1 - 0.92 * slow);
    roll += (v * dt) / WR;
    crank += ((v * dt) / WR) * (0.95 - effort * 0.12);
    time += dt;
    if (away) {
      const d = v * dt * (1 - 0.78 * reading(along, readAt()) * (1 - effort));
      along += d;
      distance += d / R;
      if (along > tripLength && wanted()) goTo(false);
      return;
    }
    const heading = (a) => atan2(roadD(a), cos(road(a)));
    const before = heading(t),
      turn = (v * dt) / (R * hypot(cos(road(t)), roadD(t)));
    t += turn;
    distance += turn;
    const rate = (heading(t) - before) / max(dt, 0.001);
    t %= 2 * PI;
    lean += (clamp(rate * (0.5 + 0.2 * effort), -0.3, 0.3) - lean) * min(1, dt * 4);
  }

  let last = 0,
    late = 0;
  function frame(now) {
    const raw = (now - last) / 1000;
    last = now;
    const dt = min(raw, 0.05),
      k = min(1, dt * 3);
    const wasHovered = hovered;
    hovered = mouse && !held ? signAt(mouse.x, mouse.y, camera, away ? boards : signs) : null;
    canvas.style.cursor = hovered ? 'pointer' : '';
    let busy = hovered !== wasHovered || changed || abs(px - cx) + abs(py - cy) > 0.002;
    changed = false;
    // Move smoothly towards the chosen time and weather
    const towards = (from, to) => {
      if (from === to) return to;
      busy = true;
      return abs(to - from) > 0.002 ? from + (to - from) * k : to;
    };
    night = towards(night, isNightNow ? 1 : 0);
    rain = towards(rain, theme.weather === 'rain' ? 1 : 0);
    snow = towards(snow, theme.weather === 'snow' ? 1 : 0);
    cx += (px - cx) * k;
    cy += (py - cy) * k;
    for (const s of [...signs, ...boards]) {
      const want = s.size * (s === hovered ? 1.08 : 1),
        now = s.panel.scale.x;
      if (abs(want - now) > 0.001) {
        s.panel.scale.setScalar(now + (want - now) * min(1, dt * 12));
        busy = true;
      }
    }
    if (clouds$ > 0 || away !== wanted()) {
      const before = clouds$;
      clouds$ += dt / 2;
      if (before < 0.5 && clouds$ >= 0.5 && away !== wanted()) move(!away);
      if (clouds$ >= 1) clouds$ = 0;
      busy = true;
    }
    if (playing && !$('job').open) step(dt); // he waits while you read
    if (playing || busy) draw();
    // If the device cannot keep up, lower the resolution instead of dropping frames
    if (playing && raw < 0.5) {
      late = raw > 0.026 ? late + 1 : max(0, late - 1);
      if (late > 45 && dpr > 0.8) {
        dpr = max(0.8, dpr * 0.8);
        late = 0;
        size();
      }
    }
  }
  let isNightNow = false;
  onTheme(() => {
    wear(jerseyColours());
    isNightNow = isNight();
    changed = true;
  });
  setInterval(() => (isNightNow = isNight()), 10000);
  draw();
  canvas.classList.add('on');
  renderer.setAnimationLoop(frame);

  /* ---------- Controls ---------- */
  const setPlaying = (p) => {
    playing = p;
    $('pause').textContent = p ? 'Pause' : 'Play';
  };
  const sprint = (h) => {
    held = h;
    $('sprint').classList.toggle('held', h);
    if (h && !playing && !still) setPlaying(true);
  };
  setPlaying(playing);

  // Go to the experience road or come home. The address changes too, so Back and shared links work
  function goTo(there) {
    if (there) location.hash = ROAD;
    else history.replaceState(null, '', location.pathname + location.search);
    route();
  }
  function route() {
    $('trip').textContent = wanted() ? 'Back home' : 'Experience';
    if (still) {
      if (away !== wanted()) move(!away); // reduced motion: no passing clouds
      changed = true;
    } else if (away !== wanted()) setPlaying(true);
  }
  $('trip').hidden = !boards.length;
  $('trip').onclick = () => goTo(!wanted());
  // A job sign opens its job, copied from the list in index.html
  for (const { link } of boards)
    link.onclick = () => {
      $('job').firstElementChild.replaceChildren(...link.cloneNode(true).childNodes);
      $('job').ariaLabel = link.querySelector('b').textContent;
      $('job').showModal();
    };
  // A click on the dialog itself, not on something in it, is a click outside the window
  $('job').onclick = (e) => {
    if (e.target === $('job')) $('job').close();
  };
  addEventListener('hashchange', route);
  root.classList.toggle('away', away);
  route();
  $('pause').onclick = () => setPlaying(!playing);

  // On the scene: a click on a sign opens it, holding anywhere else sprints
  let pressed = null;
  canvas.addEventListener('pointerdown', (e) => {
    pressed = signAt(e.clientX, e.clientY, camera, away ? boards : signs);
    if (!pressed) sprint(true);
  });
  canvas.addEventListener('click', () => {
    pressed?.link.click();
    pressed = null;
  });
  canvas.addEventListener('pointerleave', () => (mouse = null));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  $('sprint').addEventListener('pointerdown', () => sprint(true));
  $('sprint').addEventListener('contextmenu', (e) => e.preventDefault());
  $('sprint').addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    sprint(true);
  });
  $('sprint').addEventListener('keyup', () => sprint(false));
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => sprint(false));
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse = e.target === canvas ? { x: e.clientX, y: e.clientY } : null;
    if (still) return;
    px = (e.clientX / innerWidth) * 2 - 1;
    py = (e.clientY / innerHeight) * 2 - 1;
  });

  // Development only: lets you jump to any place, e.g. __scene.show({ t: 1.02, night: 1 })
  if (import.meta.env.DEV) {
    window.__scene = {
      show(o) {
        renderer.setAnimationLoop(null);
        ({ t, crank, effort, night, distance, rain, snow, away, along, clouds$ } = {
          t,
          crank,
          effort,
          night,
          distance,
          rain,
          snow,
          away,
          along,
          clouds$,
          ...o,
        });
        draw();
      },
      step,
      draw,
      state: () => ({
        t,
        away,
        along,
        tripLength,
        distance,
        clouds: clouds.rotation.z,
        lean,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      }),
      stop: () => renderer.setAnimationLoop(null),
      play: () => renderer.setAnimationLoop(frame),
      screen: (i) => {
        const p = (away ? boards : signs)[i].panel.getWorldPosition(V(0, 0, 0)).project(camera);
        return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
      },
    };
  }
}
