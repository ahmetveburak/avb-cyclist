import look from './look.json';

/* The options for how the site looks. The chosen ones are in look.json, which the Customize
   panel writes when you press Save (pnpm dev only). Visitors get the saved look and no panel.
   Add a line to any list below and it shows up in the panel. */

// base = main colour, band = chest stripe. dots draws a polka dot pattern in that colour.
export const JERSEYS = {
  yellow: { label: 'Yellow', base: '#ffd02e', band: '#fff6ea' },
  coral: { label: 'Coral, like the bike', base: '#ff7463', band: '#231d33' },
  dots: { label: 'Polka dots', base: '#ffffff', band: '#e2232e', dots: '#e2232e' },
  green: { label: 'Green', base: '#1fa463', band: '#fff6ea' },
  blue: { label: 'Blue', base: '#2468e8', band: '#fff6ea' },
  black: { label: 'Black', base: '#2a2438', band: '#ff7463' },
};

// Each sky has a day and a night version: sky colour, text colour, sun or moon colour
export const SKIES = {
  pink: { label: 'Pink', day: ['#f7a8c4', '#3a0f37', '#ffe27a'], night: ['#25144a', '#ffdbe8', '#f3e6ff'] },
  blue: { label: 'Blue', day: ['#8ed3f5', '#0f2a4d', '#ffe27a'], night: ['#0e2150', '#d9ecff', '#eef6ff'] },
  sunset: {
    label: 'Sunset',
    day: ['#ffad66', '#48132f', '#fff0b3'],
    night: ['#3d1244', '#ffe0cc', '#ffe6c9'],
  },
  lilac: { label: 'Lilac', day: ['#c9b6f7', '#2b1654', '#fff1a8'], night: ['#291a63', '#ece2ff', '#f3e6ff'] },
  mint: { label: 'Mint', day: ['#a5ead2', '#0c3a35', '#ffe27a'], night: ['#0a3040', '#d6fff1', '#effff9'] },
};

export const WEATHERS = { clear: 'Clear', rain: 'Rain', snow: 'Snow' };
export const TIMES = { auto: 'Istanbul now', day: 'Day', night: 'Night' };

/* ---------- The current look ---------- */
const allowed = { jersey: { ...JERSEYS, own: 1 }, sky: SKIES, weather: WEATHERS, time: TIMES };
const COLOURS = ['ownJersey', 'scarf', 'dress']; // any colour is fine for these
const valid = (key, value) =>
  COLOURS.includes(key)
    ? /^#[0-9a-f]{6}$/i.test(value)
    : !!allowed[key] && Object.hasOwn(allowed[key], value);

export const theme = {
  jersey: 'yellow',
  ownJersey: '#7a3cff',
  sky: 'pink',
  weather: 'clear',
  time: 'auto',
  scarf: '#ffb3c7',
  dress: '#7a5cc4',
};
const apply = (changes) => {
  for (const [k, v] of Object.entries(changes)) if (valid(k, v)) theme[k] = v;
};
apply(look);

const listeners = [];
export const onTheme = (fn) => {
  listeners.push(fn);
  fn();
};
export function setTheme(changes) {
  apply(changes);
  for (const fn of listeners) fn();
}

/* ---------- What the choices mean ---------- */
export const jerseyColours = () =>
  theme.jersey === 'own' ? { base: theme.ownJersey, band: '#fff6ea' } : JERSEYS[theme.jersey];

export function isNight() {
  if (theme.time !== 'auto') return theme.time === 'night';
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(),
  );
  return hour < 7 || hour >= 19;
}
