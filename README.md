# Wheel Spinner

A no-ads wheel spinner you can install on your iPhone home screen. Make wheels from your own options, spin, and keep them saved.

- Saved wheels: create, edit, duplicate, delete
- Weights: an option with weight 2 gets twice the slice (and twice the odds) of weight 1
- Tick sounds while spinning plus a chime for the result (speaker button mutes them)
- **Remove & spin** for elimination rounds; **Reset wheel** brings everything back
- Recent spins: the last 20 results for each wheel
- Works offline once installed

## Install on iPhone
1. Open the app's address in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Open it from the new icon. It runs full-screen like an app.

Your wheels are stored on the phone itself, inside the installed app (wheels made in a regular Safari tab stay in Safari). Deleting the app or Safari's website data deletes them.

## Development
No build step. Serve the folder (`python3 -m http.server`) and open it.

- Unit tests: `npm test`
- Browser smoke test: `node tests/e2e.mjs`
- Regenerate icons: `node scripts/make-icons.cjs`
- After changing any file, bump `VERSION` in `sw.js` so installed copies pick up the update.
