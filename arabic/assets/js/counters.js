// arabic/assets/js/counters.js — synchronous visit counters.
// The one deliberate exception to the "always use appData" contract:
// click tracking must complete before navigation fires, so it uses the
// synchronous layer (shared/store.js, data layer: one JSON object, counts kept per user).
//
// Counter key shapes (all prefixed with "arabic:" internally):
//   visits                                       → app
//   visits:<year>                                → year
//   visits:<year>:<cat>                          → category
//   visits:<year>:<cat>:<module>                 → module
//   visits:<year>:<cat>:<module>:<sub>           → subsection (or "_" when direct)
//   visits:<year>:<cat>:<module>:<sub>:<lesson>  → lesson

import { readCount, bumpCount } from '/shared/store.js';

const APP = 'arabic';

export function readSync(key) {
  try { return readCount(APP, key); } catch { return 0; }
}

/** +1 on a counter; the same write also adds one activity event (nav / lesson / text open) for the current user. */
export function bumpSync(key) {
  try {
    const depth = String(key).split(':').length;
    return bumpCount(APP, key, depth >= 6 ? 'lessonOpen' : 'navOpen');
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