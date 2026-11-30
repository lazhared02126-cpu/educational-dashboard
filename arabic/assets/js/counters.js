// arabic/assets/js/counters.js — synchronous visit counters.
// The one deliberate exception to the "always use appData" contract:
// click tracking must complete before navigation fires, so we touch
// localStorage directly with a sync wrapper.
//
// Counter key shapes (all prefixed with "arabic:" internally):
//   visits                                       → app
//   visits:<year>                                → year
//   visits:<year>:<cat>                          → category
//   visits:<year>:<cat>:<module>                 → module
//   visits:<year>:<cat>:<module>:<sub>           → subsection (or "_" when direct)
//   visits:<year>:<cat>:<module>:<sub>:<lesson>  → lesson

const APP = 'arabic';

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
  app:       ()                => 'visits',
  year:      (y)               => `visits:${y}`,
  cat:       (y, c)            => `visits:${y}:${c}`,
  mod:       (y, c, m)         => `visits:${y}:${c}:${m}`,
  sub:       (y, c, m, s)      => `visits:${y}:${c}:${m}:${s}`,
  lesson:    (y, c, m, s, l)   => `visits:${y}:${c}:${m}:${s}:${l}`
};