# Wheel Spinner — design (short)

**Intent:** A personal, ad-free alternative to wheeldecide.com on iPhone: build wheels from custom options, spin to pick one at random, and keep wheels saved to reuse.

**Goals**
- Saved wheels list (create, rename, duplicate, delete).
- Edit options: label + weight (weight = relative slice size / odds).
- Spin animation (~4s ease-out), pointer at top lands on the winner; result is chosen by weighted random *before* animating, then the wheel is rotated to land inside that slice.
- Result popup: "Spin again", "Remove & spin" (elimination; removal is temporary for the session, with a "Reset" to restore).
- Tick sound as each slice passes the pointer + result chime (Web Audio, mute toggle).
- Spin history per wheel (last 20 results, clearable).
- Installable home-screen web app: manifest, icon, service worker (offline), full-screen standalone, safe-area aware.

**Non-goals:** accounts, cloud sync, sharing, ads, analytics, App Store.

**Anti-goals:** anything that requires network to spin; losing saved wheels on app update.

**Constraints:** No Mac/Xcode available, so native iOS is out. Storage is localStorage on the device (key `wheelspinner.v1`); clearing Safari data removes wheels.

**Approaches considered**
1. Native SwiftUI app: best feel, but requires the user's Mac + re-sign every 7 days on a free Apple ID. Not chosen.
2. Home-screen web app on GitHub Pages: no Mac, true standalone/offline. **Chosen by user.**
3. Claude-hosted artifact page: instant, but needs sign-in/online and isn't standalone. Not chosen.

**Builder's calls:** plain HTML/CSS/JS, no build step, no dependencies; canvas-drawn wheel; auto color palette; 2 sample wheels on first run.
