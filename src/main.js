import '@fontsource/overpass/latin-500.css';
import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-900.css';
import './style.css';
import { SKIES, isNight, onTheme, theme } from './theme.js';

/* Page basics. These work even if the 3D scene cannot load. */
const $ = (id) => document.getElementById(id);

const istanbul = (options) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hourCycle: 'h23', ...options }).format(
    new Date(),
  );

/* Sky, text and sun colours. The 3D scene follows the same choices. */
function paintPage() {
  const root = document.documentElement;
  const night = isNight();
  const [sky, ink, disc] = SKIES[theme.sky][night ? 'night' : 'day'];
  root.classList.toggle('night', night);
  root.dataset.weather = theme.weather;
  for (const [k, v] of Object.entries({ sky, ink, disc })) root.style.setProperty(`--${k}`, v);
  document.querySelector('meta[name=theme-color]').content = sky;
}
onTheme(paintPage);

const showTime = () => {
  $('clock').textContent = `It is ${istanbul({ hour: '2-digit', minute: '2-digit' })} here in Istanbul.`;
};
showTime();
setInterval(() => {
  showTime();
  paintPage(); // day turns to night while the page is open
}, 10000);

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('mail').textContent);
    $('copy').textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren($('mail'));
    $('copy').textContent = 'Selected';
  }
  setTimeout(() => ($('copy').textContent = 'Copy'), 1800);
};

// The scene is a separate file, so the name and contact details show first
import('./scene/index.js').then((scene) => scene.start()).catch(console.error);

// Only for you, while running pnpm dev. The build leaves this out completely.
if (import.meta.env.DEV) import('./customize.js');
