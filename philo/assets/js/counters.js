// philo/assets/js/counters.js — synchronous visit counters.
// The one deliberate exception to the "always use appData" contract:
// click tracking must complete before navigation fires, so we touch
// localStorage directly with a sync wrapper.
//
// Counter key shapes (all prefixed with "philo:" internally; Philo has no category level):
//   visits                                  → app
//   visits:<year>                           → year
//   visits:<year>:<module>                  → module
//   visits:<year>:<module>:<sub>            → submodule (or "_" when direct)
//   visits:<year>:<module>:<sub>:<lesson>   → lesson
//   visits:<year>:<module>:<sub>:<lesson>:<text> → text
// <year> is "<yearId>-<sectionId>" for modules and below, so sections count separately.

const APP = 'philo';

export function readSync(key) {
  try {
    const raw = localStorage.getItem(`${APP}:${key}`);
    if (raw == null) return 0;
    const v = JSON.parse(raw);
    return typeof v === 'number' && isFinite(v) ? v : 0;
  } catch { return 0; }
}

export function bumpSync(key) {
  try {
    const n = readSync(key) + 1;
    localStorage.setItem(`${APP}:${key}`, JSON.stringify(n));
    return n;
  } catch { return 0; }
}

export function fmt(n) {
  if (!n) return '0';
  if (n < 1000) return String(n);
  return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
}

export const keys = {
  app:       ()              => 'visits',
  year:      (y)             => `visits:${y}`,
  mod:       (y, m)          => `visits:${y}:${m}`,
  sub:       (y, m, s)       => `visits:${y}:${m}:${s}`,
  lesson:    (y, m, s, l)    => `visits:${y}:${m}:${s}:${l}`,
  text:      (y, m, s, l, x) => `visits:${y}:${m}:${s}:${l}:${x}`
};