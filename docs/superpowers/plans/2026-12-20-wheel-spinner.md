# Wheel Spinner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline, ad-free wheel-spinner web app with saved wheels, weights, tick sounds and spin history, hosted on GitHub Pages.

**Architecture:** Static site, no build step. Pure logic (weighted pick, landing angle, storage normalisation) lives in ES modules tested with `node --test`; UI in `js/app.js` draws the wheel on a `<canvas>`; a service worker caches all files for offline use.

**Tech Stack:** HTML/CSS/vanilla JS (ES modules), Web Audio API, Canvas 2D, Service Worker, `node:test`, Playwright (pre-installed) for a smoke test.

**Spec:** `docs/superpowers/specs/2026-12-20-wheel-spinner-design.md`

## Global Constraints
- No runtime dependencies, no network calls; every file is relative-path so it works under `https://<user>.github.io/<repo>/`.
- localStorage key `wheelspinner.v1`; history capped at 20 per wheel.
- Spin duration ~4 s, ease-out; winner chosen before the animation starts.
- 44px tap targets, 16px inputs (no iOS zoom), safe-area padding, works in light and dark.

## Review Focus
- Wheel with 0 options or 1 option: Spin disabled for 0; 1 option still spins and wins.
- Weight typed as blank, 0, negative or text: treated as 1 if invalid/≤0 (clamped 0.1–100); never NaN slices.
- Corrupt or missing localStorage: app loads sample wheels instead of crashing.
- Double-tap Spin during a spin: ignored.
- "Remove & spin" down to the last option: last one is announced as the winner, no spin with 0; Reset restores all.

---

### Task 1: Wheel logic module
**Files:** Create `js/wheel.js`, Test `tests/wheel.test.mjs`
**Interfaces — Produces:**
- `normWeight(w: any) -> number` (invalid/≤0 → 1; clamp 0.1–100)
- `pickWeighted(options: {label, weight}[], rand=Math.random) -> number` index
- `sliceAngles(options) -> {start, end}[]` radians, clockwise from 0, summing to 2π
- `landingRotation(options, index, currentRot: number, rand=Math.random, turns=6) -> number` absolute rotation (radians) such that pointer at top (−π/2) sits inside slice `index`, at least `turns` full turns past `currentRot`, landing 10–90% into the slice.
- `sliceAtPointer(options, rotation) -> number` index under the pointer.

- [ ] Write tests: `pickWeighted` with rand 0 → 0, rand 0.999 → last, weights [1,3] rand 0.3 → 1; `normWeight("x")===1`, `normWeight(-2)===1`, `normWeight(500)===100`; for 200 random (options,index) pairs `sliceAtPointer(opts, landingRotation(opts,i,r)) === i` and result ≥ r + 6·2π; single option works.
- [ ] Run `node --test tests/` → FAIL (module missing).
- [ ] Implement.
- [ ] Run `node --test tests/` → PASS. Commit.

### Task 2: Storage module
**Files:** Create `js/store.js`, Test `tests/store.test.mjs`
**Interfaces — Produces:** `normalizeState(raw: any) -> {wheels: Wheel[]}` where `Wheel = {id, name, options:{label, weight}[], history:{label, at:number}[]}`; `loadState(storage=globalThis.localStorage) -> state`; `saveState(state, storage)`; `sampleState() -> state` (2 wheels: "Dinner tonight", "Yes or no").
- [ ] Tests: `normalizeState(null)` and `normalizeState("garbage")` → sample wheels; drops options with empty labels; history trimmed to 20; `loadState` with a throwing storage → sample state.
- [ ] Run → FAIL; implement (try/catch around JSON + storage); run → PASS. Commit.

### Task 3: App UI, sound, PWA shell
**Files:** Create `index.html`, `css/app.css`, `js/app.js`, `js/sound.js`, `manifest.webmanifest`, `sw.js`, `icons/icon-180.png`, `icons/icon-512.png`, `tests/e2e.mjs`
**Interfaces — Consumes:** Tasks 1–2.
**Behaviour:** Views by hash-free in-page state: List (wheels, + New, tap to open, ⋯ menu rename/duplicate/delete with an in-page confirm) → Wheel (canvas, pointer, SPIN, Edit, History, mute) → Edit (name, rows label+weight, add/remove, Done). Result sheet: winner, Spin again, Remove & spin, Close; "Reset (n removed)" chip when eliminated. `sound.js`: `tick()` short click, `chime()`; AudioContext created on first tap. Ticks fire when `sliceAtPointer` changes during animation. Spin locked while animating. SW caches all files (cache name versioned `ws-v1`).
- [ ] Write `tests/e2e.mjs` (Playwright, served by `python3 -m http.server`): loads, shows 2 sample wheels; open wheel, tap Spin, wait 5 s, result sheet shows a label from the wheel; history gains 1 entry; create new wheel with 2 options, reload page, wheel persists; no console errors.
- [ ] Run → FAIL; implement; run → PASS; take a phone screenshot and check the look. Commit.

### Task 4: Publish
- [ ] Offer new GitHub repo, push `main`, enable Pages (root), verify the live URL loads. Write install steps in `README.md`.
