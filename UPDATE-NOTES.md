# Rad Rider 2 v0.6.1 patch

## Changes
- Removed the duplicate legacy HUD and title/game-over overlays from `js/game.js`. `js/ui.js` is now the sole owner of the HUD and screens, eliminating the ghosted score/time text.
- Restored the original infinite-life presentation: the life counter displays `∞`, and the score display is hidden while the infinite-life cheat is active. Tour route/time display is retained, matching the original game's route HUD behavior.
- Normal lives, score, route progress, speed, and pause indicator remain unchanged.

## Install
Copy the contents of `rr2-patch/` over the matching files in the Rad Rider 2 project. Only `js/game.js`, `js/ui.js`, and `version.js` are included. No graphics or `sw.js` changes are required; `sw.js` imports `version.js` to build its cache name.
