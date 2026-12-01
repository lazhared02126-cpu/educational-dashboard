# Edu Dash — TODO and state notes

Moved out of versions.log in 0.0.23 so that the log contains version entries only (the PDF footer reads
the last entry). The text below is kept as it was written; several items are done since:
Year 7 paths and manifest shortcuts (0.0.23, now y7b), 'Replace placeholder names' (0.0.16 / structure only),
Philo terms (0.0.21 replaced the term model).

```text
# ────────────────────────────────────────────────────────────────────────
# Current state
# ────────────────────────────────────────────────────────────────────────
  All public pages share the reference visual language:
    warm-cream base · gradient sticky header · pill controls ·
    crossfading sun/moon toggle · connection dot ·
    3-column footer with animated accent bar.
  Root launcher uses per-card hue-derived shadows and reads from
    data_apps.js (kept in sync with apps.json).
  Both apps have:
    • 5-level curriculum (with optional subsections)
    • synchronous visit counters at every level
    • styled sign-in / sign-up / sign-out modal
  backends: CONFIG.backend = 'local' remains the default.
  Supabase migration path unchanged (docs/SUPABASE.md).

# ────────────────────────────────────────────────────────────────────────
# Outstanding manual edits (not in a version yet)
# ────────────────────────────────────────────────────────────────────────
  • (paths fixed in 0.0.14 — verify the files were moved)
  • [was] Move arabic/year7/module1/* → arabic/year7/catLiterature/module1/*
      and update internal data-include / <link> / <script src> paths
      inside lesson1.html and lesson2.html.
  • Update arabic/manifest.webmanifest `shortcuts` URLs to the new path.
  • tools/add-app.mjs should also append to data_apps.js
      (currently only writes apps.json).
  • Replace placeholder lesson/module names in arabic/data_curriculum.js
      with real titles (done structurally in 0.0.16).
  • Populate philo/data_curriculum.js Terms 2 and 3.

# ────────────────────────────────────────────────────────────────────────
# Next version ideas (optional, not started)
# ────────────────────────────────────────────────────────────────────────
  • A third app scaffold via `node tools/add-app.mjs math …`
    — once add-app.mjs is updated to write data_apps.js too.
  • Optional common-i18n.js per module when page count grows past ~5.
  • Offline-write outbox for Supabase mode (IndexedDB + Background Sync).
  • Maskable icon variants per app.
  • Per-app filter / search on the year-card grid once a year has
    many categories (e.g. Y3 letters, arabic final year).
```
