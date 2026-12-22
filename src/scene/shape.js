import { Vector3 } from 'three';

export const { sin, cos, PI, abs, min, max, hypot, atan2, asin } = Math;
export const V = (x, y, z = 0) => new Vector3(x, y, z);
export const clamp = (x, a, b) => min(b, max(a, x));
export const UP = V(0, 1, 0);

// Repeatable random numbers: the planet looks the same on every visit
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- The planet's shape ----------
   Every spot has t (angle around the planet, along the road) and lat (angle sideways).
   The road winds in lat; the planet turns so that the road is always under the bike. */
export const R = 4.5,
  STRAIT = 2.5;
export const road = (t) => 0.16 * sin(2 * t) + 0.045 * sin(3 * t),
  roadD = (t) => 0.32 * cos(2 * t) + 0.135 * cos(3 * t);
export const dir = (t, lat) => V(cos(lat) * sin(t), cos(lat) * cos(t), sin(lat));
export function water(n) {
  // > 0 means water
  const t = atan2(n.x, n.y),
    lat = asin(clamp(n.z, -1, 1));
  const strait = cos(t - STRAIT) > 0 ? 0.23 + 0.035 * sin(lat * 8) - abs(cos(lat) * sin(t - STRAIT)) : -1;
  return max(strait, lat - (0.98 + 0.09 * sin(3 * t) + 0.05 * sin(5 * t + 1)));
}
export function ground(n) {
  const t = atan2(n.x, n.y),
    lat = asin(clamp(n.z, -1, 1)),
    s = water(n);
  if (s > -0.04) return R - min(0.4, (s + 0.04) * 2.4);
  const away = clamp((abs(lat - road(t)) - 0.32) * 3, 0, 1) * clamp((-s - 0.04) * 5, 0, 1);
  return R + away * 0.16 * (1 + sin(5 * t + 3 * lat) * cos(6 * lat));
}
