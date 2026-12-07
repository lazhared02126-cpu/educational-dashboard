// philo/assets/js/counters.js — synchronous visit counters.
// The one deliberate exception to the "always use appData" contract:
// click tracking must complete before navigation fires, so it uses the
// synchronous layer (shared/store.js, data layer: one JSON object, counts kept per user).
//
// Counter key shapes (all prefixed with "philo:" internally; Philo has no category level):
//   visits                                  → app
//   visits:<year>                           → year
//   visits:<year>:<module>                  → module
//   visits:<year>:<module>:<sub>            → submodule (or "_" when direct)
//   visits:<year>:<module>:<sub>:<lesson>   → lesson
//   visits:<year>:<module>:<sub>:<lesson>:<text> → text
// <year> is "<yearId>-<sectionId>" for modules and below, so sections count separately.

import { readCount, bumpCount } from '/shared/store.js';

const APP = 'philo';

export function readSync(key) {
  try { return readCount(APP, key); } catch { return 0; }
}

/** +1 on a counter; the same write also adds one activity event (nav / lesson / text open) for the current user. */
export function bumpSync(key) {
  try {
    const depth = String(key).split(':').length;
    return bumpCount(APP, key, depth >= 6 ? 'textOpen' : depth === 5 ? 'lessonOpen' : 'navOpen');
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