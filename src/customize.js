import './customize.css';
import { JERSEYS, SKIES, TIMES, WEATHERS, onTheme, setTheme, theme } from './theme.js';

/* The Customize panel. main.js loads this file only while developing (pnpm dev),
   so neither the button nor the panel is part of the deployed site. */

const $ = (id) => document.getElementById(id);

document
  .querySelector('.controls')
  .insertAdjacentHTML(
    'beforeend',
    '<button id="custom" type="button" popovertarget="panel">Customize</button>',
  );
document.body.insertAdjacentHTML(
  'beforeend',
  `<section id="panel" popover aria-label="Customize">
    <form id="options"></form>
    <footer>
      <button id="undo" type="button">Undo</button>
      <button id="save" type="button">Save</button>
    </footer>
  </section>`,
);

const radio = (name, value, label, look) =>
  `<label class="${look ? 'swatch' : 'pill'}" ${look ? `title="${label}"` : ''}>
    <input type="radio" name="${name}" value="${value}" ${look ? `aria-label="${label}"` : ''}>
    <span ${look ? `style="background:${look}"` : ''}>${look ? '' : label}</span></label>`;
const group = (title, name, content) =>
  `<fieldset><legend>${title}</legend><div class="choices" data-name="${name}">${content}</div></fieldset>`;
// A colour picker with its name beside it
const picker = (name, label) =>
  `<label class="pill"><input type="color" name="${name}"><span><i></i>${label}</span></label>`;
const list = (options, fn) => Object.entries(options).map(fn).join('');

/* Build the panel from the lists in theme.js */
const jerseyLook = (j) =>
  j.dots
    ? `radial-gradient(${j.dots} 32%,transparent 36%) 0 0/11px 11px ${j.base}`
    : `linear-gradient(${j.base} 38%,${j.band} 38% 60%,${j.base} 60%)`;
$('options').innerHTML =
  group(
    'Jersey',
    'jersey',
    list(JERSEYS, ([k, j]) => radio('jersey', k, j.label, jerseyLook(j))) +
      `<label class="swatch own" title="Your own colour"><input type="color" id="own" aria-label="Your own jersey colour"><span>+</span></label>`,
  ) +
  group('My wife', 'wife', picker('scarf', 'Hijab') + picker('dress', 'Dress')) +
  group(
    'Sky',
    'sky',
    list(SKIES, ([k, s]) =>
      radio('sky', k, s.label, `linear-gradient(115deg,${s.day[0]} 50%,${s.night[0]} 50%)`),
    ),
  ) +
  group(
    'Weather',
    'weather',
    list(WEATHERS, ([k, label]) => radio('weather', k, label)),
  ) +
  group(
    'Time',
    'time',
    list(TIMES, ([k, label]) => radio('time', k, label)),
  );

$('options').addEventListener('input', (e) => {
  if (e.target.id === 'own') setTheme({ jersey: 'own', ownJersey: e.target.value });
  else setTheme({ [e.target.name]: e.target.value });
});
// Clicking the colour picker again should also bring back a colour chosen earlier
$('own').addEventListener('click', () => setTheme({ jersey: 'own' }));

/* Save writes src/look.json (see vite.config.js). Undo goes back to the last saved look. */
let saved = { ...theme };
$('undo').onclick = () => setTheme(saved);
$('save').onclick = async () => {
  const look = { ...theme };
  const ok = await fetch('/__save-look', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(look),
  }).then(
    (r) => r.ok,
    () => false,
  );
  if (ok) saved = look;
  $('save').textContent = ok ? 'Saved' : 'Not saved. Is pnpm dev running?';
  setTimeout(() => ($('save').textContent = 'Save'), 2200);
};

// Show the current choices in the panel
onTheme(() => {
  for (const input of $('options').querySelectorAll('input[type=radio]'))
    input.checked = theme[input.name] === input.value;
  for (const input of $('options').querySelectorAll('input[type=color][name]')) {
    input.value = theme[input.name];
    input.nextElementSibling.firstChild.style.background = input.value;
  }
  $('own').value = theme.ownJersey;
  $('own').parentElement.classList.toggle('on', theme.jersey === 'own');
  $('own').nextElementSibling.style.background = theme.jersey === 'own' ? theme.ownJersey : '';
});
