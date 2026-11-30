# K2K Drive UI redesign — task list

Design reference (mockups, clickable): https://claude.ai/artifact/AykaTXBVQdtJYAyUaY1Ujo — page "Modern direction".
Three screens: **Home**, **Ctrl K command palette**, **Live compress + share sheet**.

The frontend has already been split into `frontend/src/features/*` and `frontend/src/shared/*`.
This plan builds on that structure. Do the phases in order; each phase should ship on its own.

---

## Phase 0 — Design tokens and dark theme (frontend only)

Replace `frontend/src/shared/styles/tokens.css` with the dark palette. Everything else reads these variables.

```css
:root {
  /* surfaces */
  --bg: #09090B;            /* page */
  --surface-1: #111113;     /* cards, panels */
  --surface-2: #141416;     /* dialogs, popovers */
  --surface-3: #18181B;     /* inputs, raised controls */
  --hairline: rgba(255,255,255,0.07);
  --hairline-strong: rgba(255,255,255,0.12);
  --hover: rgba(255,255,255,0.08);

  /* text */
  --text: #F4F4F5;
  --text-2: #A1A1AA;        /* secondary */
  --text-3: #71717A;        /* hints, counts */

  /* roles */
  --accent: #7C6DFF;        /* selection, primary focus, active states */
  --accent-soft: rgba(124,109,255,0.16);
  --accent-text: #C9C2FF;
  --saved: #9BF0B5;         /* ALWAYS means "space saved by compression" */
  --ok: #4ADE80;
  --warn: #FDBA74;          /* e.g. share link expiring soon */
  --danger: #FCA5A5;
  --danger-soft: rgba(248,113,113,0.14);

  /* shape */
  --radius-sm: 10px;
  --radius: 14px;
  --radius-lg: 24px;
  --radius-pill: 999px;
  --shadow-float: 0 30px 80px rgba(0,0,0,0.5);

  /* type */
  --font: 'Geist', Inter, system-ui, sans-serif;
  --font-mono: 'Geist Mono', ui-monospace, monospace;
}
```

Tasks
- [ ] Load Geist + Geist Mono (Google Fonts or self-host in `web/assets`).
- [ ] Rewrite `tokens.css` as above; update `base.css` (body bg, font, focus ring = `0 0 0 2px var(--accent)`).
- [ ] Button variants in one place: `primary` (light fill `#F4F4F5`, dark text — max one per view), `accent` (violet fill), `ghost` (transparent + hairline border, `--hover` on hover), `danger` (text in `--danger`, soft red bg).
- [ ] All sizes, ratios, counts and expiry times use `--font-mono`.
- [ ] Rule: mint `--saved` is used only for compression savings. Violet is used only for selection/active state.
- [ ] Restyle `BaseDialog.vue`, `ConfirmDialog.vue`, `ToastStack.vue` with the new surfaces (dialogs on `--surface-2`, backdrop `rgba(0,0,0,0.55)`).
- [ ] Restyle the login page (`web/admin/login.html` + `login.css`) to match: centered card on `--surface-1`.

Done when: the existing app works unchanged but is fully dark, with no hard-coded light colours left (`grep -r "#fff\|#e2e8f0\|#eef2ff" frontend/src` is empty).

---

## Phase 1 — App shell: header + floating dock (frontend only)

Mockup: Home screen, top and bottom.

- [ ] `app/TopBar.vue`: logo · centered search pill ("Search files or type a command", `Ctrl K` hint; opens the palette from Phase 3) · "Synced"/"Reconnecting" pill from `realtime.store` · avatar button.
- [ ] New `app/AccountMenu.vue` (avatar dropdown): View logs, Download logs, Clear logs, Live streams, Log out. Removes those buttons from the top bar.
- [ ] New `app/Dock.vue`: floating pill, bottom-center, `backdrop-filter: blur(16px)`, items Home · Files · Shared · Live · **Upload** (accent). Icons + labels; labels hide below 640px.
- [ ] Simple routing between Home and Files views (vue-router or a `view` ref in a store; Files = the current `FileBrowser`).

---

## Phase 2 — Files view cleanup (frontend only)

- [ ] `FileCard.vue`: thumbnail + name + one line: `stored size · −38%` (the percentage in `--saved`). Remove the 4 metadata lines and 4 buttons.
- [ ] Card actions move to a right-click / `···` menu: Open, Share, Download, Move to…, Delete.
- [ ] Selected card: 2px `--accent` border. Ctrl/Shift-click to multi-select (already supported).
- [ ] `BatchBar.vue` → floating bar at bottom-center (same style as the dock, appears only when ≥1 selected): "N selected · Move to… · Download · Share · Delete · ✕". "Move to…" opens `FolderPicker.vue` as a popover.
- [ ] `MoveFolderDialog.vue`: replace the numeric parent-ID input with `FolderPicker`.
- [ ] `FilePreview.vue` becomes a slide-in drawer (opens on click, closes with ✕/Esc) instead of a permanent third column. It shows a compression card: original → stored, mint bar, "N% smaller".
- [ ] Remove the always-visible drop-zone banner; `useFileDrop.ts` shows a full-page overlay only while dragging files.
- [ ] Hide (don't disable) Rename/Move/Delete folder actions at Root.
- [ ] Filters as pills (All · Images · Videos · Docs) + sort dropdown; drop the stats-chip row (moved to Home).
- [ ] `Space` on a selected file = quick look (opens `FileLightbox`).

---

## Phase 3 — Ctrl K command palette (frontend only)

Mockup: "2 — Ctrl K command palette".

- [ ] New `features/command/CommandPalette.vue` + `command.store.ts`. Opens on `Ctrl K` / `Cmd K` and from the header search pill.
- [ ] Groups:
  - **Actions** (shown when files are selected): Move N files to…, Share, Download, Delete (red).
  - **Files**: name matches. Start with the files already loaded in `files.store`. Phase 5 adds server search.
  - **Go to**: folders (from `folders.store`), Live streams, Logs.
- [ ] Keyboard: ↑/↓ move highlight, Enter run, Esc close; mouse hover moves the highlight. The highlighted row has an inset 2px violet left edge.
- [ ] Empty state: `Nothing matches "…". Try a file name or an action like "share".`

---

## Phase 4 — Live upload + share sheet

Mockup: "3 — Live compress + share sheet".

### Upload tray (frontend + small backend change)
- [ ] `UploadQueue.vue` → dark floating panel, bottom-right, minimisable. Per file: status icon, name, size text, progress bar.
- [ ] States and visuals:
  - `uploading`: white bar fills with XHR upload progress (`uploads.api.ts` must use `XMLHttpRequest`/`onUploadProgress` to get byte progress).
  - `compressing`: violet bar, pulsing label. When `upload.completed` arrives, animate the bar **shrinking** from 100% to `compressed_size / original_size`.
  - `done`: mint bar + "N% smaller", size text `3.4 → 2.1 MB`.
  - `failed`: red, show the error, plus **Retry** and **Keep original** links.
- [ ] Footer: "X of Y done · Z saved so far".
- [ ] **Backend:** emit a new realtime event `upload.processing` `{ job_id, original_name, folder_id, status: "processing" }` when the worker starts compressing (`src/events/upload.rs` + `src/services/upload_job_worker.rs`). Today there is only `queued` → `completed`/`failed`. The frontend can treat "upload finished, not yet completed" as compressing, but the explicit event is more accurate.
- [ ] (Optional backend) "Keep original": a way to store a failed file uncompressed. Skip if not trivial.

### Share sheet (frontend + backend)
- [ ] `ShareDialog.vue` → sheet with a preview header, name, "N% smaller" line.
- [ ] Expiry as pills: 1 hour · 24 hours · 7 days · 30 days (send hours: 1/24/168/720). Remove the number input.
- [ ] "Allow download of the original" switch.
- [ ] Link field (mono) + "Copy link" button that turns green "Copied ✓"; helper text "Anyone with the link can open it until …".
- [ ] **Backend:** add `allow_download BOOLEAN NOT NULL DEFAULT TRUE` to file shares (migration + `FileShareRecord`, `NewFileShareRecord`, `create_file_share` request body). `view_shared_file` must refuse the download endpoint when false, while still allowing view.

---

## Phase 5 — Home screen (frontend + backend)

Mockup: "1 — Home".

Tiles (bento grid, `grid-auto-rows: 190px`, 16px gap, `--radius-lg` cards):
- [ ] **Recent**: last 5 uploads; first tile is large. Each tile shows a name pill + `−N%` pill. Videos get a play button.
- [ ] **Saved by compression**: mint ring + original / stored / freed. Uses the existing `GET /api/files/summary` (`total_files`, `total_original_size`, stored size). No backend work.
- [ ] **Shared links**: active links with time left (amber when under 24h).
- [ ] **Largest files**: top 3 by size with relative bars + "Review" link.
- [ ] **Smart collections**: pills Photos · Videos · Screenshots · Documents · Shared with links · This week, each with a count. Clicking opens the Files view filtered across all folders.
- [ ] **Drop tile**: dashed, "Drop anywhere on the page".
- [ ] Headline: "Everything, smaller." ("smaller." in `--saved`).

Backend needed (today `GET /api/files` only takes `folder_id`, `cursor`, `limit`; filtering is client-side per folder):
- [x] `GET /api/files` new optional query params: `kind` (image|video|audio|doc|other), `sort` (newest|oldest|largest), `created_within_days`, `q` (name search), `shared=true`, `all_folders=true`, `offset`. This powers Recent, Largest, the collections and palette search.
- [ ] `GET /api/files/collections` → `[{ key, label, count }]` for the collection pills (one grouped count query).
- [x] `GET /api/shares` → active links `[{ uuid, file_id, folder_id, original_name, expires_at, allow_download, url }]`.
- [x] `DELETE /api/shares/:uuid` to revoke a link (Shared screen).

---

## Notes for whoever builds this

- Keep it responsive: the dock collapses to icons below 640px, the bento grid falls to 1 column, drawers become full-screen sheets on phones.
- Respect `prefers-reduced-motion`: turn off the shrink/pulse animations.
- Contrast: secondary text is `#A1A1AA` on `#09090B` (passes AA). Don't go dimmer than `--text-3` for anything that must be read.
- Icons: pick one outline icon set (e.g. Lucide or Tabler) instead of text glyphs.
- Tiles in the mockup use placeholder colours where real thumbnails will go. Keep the `−N%` pills on top of real thumbnails with a dark translucent background.
