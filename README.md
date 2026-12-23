# Rad Rider 2

Pseudo-3D motorcycle dodger. The simulation is ported from the original with its logic unchanged; the renderer, sprites and lighting are new.

## Run it
- **GitHub Pages:** push these files to a repo, then Settings > Pages > deploy from the main branch (root).
- **Locally:** modules won't load from `file://`, so serve the folder: `python3 -m http.server`, then open http://localhost:8000.

There is no build step. The browser loads the files in `js/` directly.

## Pages
- `index.html`: the game.
- `lab.html`: the sprite lab. Use "Load sprites" there to test an edited `sport.png` or `miata.png` without touching code.

## Controls
- **Touch:** left half of the screen steers left, right half steers right, both halves together brake.
- **Keyboard:** arrow keys or WASD. Down/S brakes. Enter or Space starts.

## URL options (for testing)
- `?bike=chopper`: choose the bike (`sport`, `chopper`, `crx`, `miata`)
- `?time=day|night|cycle`: force day or night; `cycle` is the default (about 70s of day, then dusk, night, dawn)
- `?dither=4`: color-depth + dither pass, in bits per channel (slower on phones)

## Tuning the headlights
`BEAM` at the top of `js/game.js` controls translucency, fade, base roundness and edge softness. A vehicle's beam size and strength (`hw`, `len`, `zf`, `a`) are set where it is built: bikes in `js/sprites.js`, cars and truck in `js/procedural.js`.

## Tuning the environment
The environment block in `js/game.js` (palettes `GRN`, `DIRT`, `ASPH` and friends, the meadow patch edges `US`, stripe length `BZ`, draw distance `FARZ`, and `CLOUDS`) controls the ground, road and sky colors. Trees are drawn in `js/procedural.js` (`pine`, `oak`, `bush`). Sun, moon and dusk glow are in `drawSky`. `FOG_AMOUNT` at the top of `js/game.js` is the one fog dial (1 = thick, 0 = none).

## Cities
City zones, the rider limit, building heights and the window-lighting rules are ported from the original (`js/city.js`, shared by the simulation and the renderer). The look is in `drawBuilding` and the `FACADES`, `AWN`, `SIDEW` and `CURB` colors in `js/game.js`.

## Traffic sprites (cars and trucks)
Add any number of car and truck PNGs (same 400x400 rules as the bikes) and list them in `sprites/sprites.json` under `traffic.cars` and `traffic.trucks`. Each car or truck gets one at random when it first appears, so 3 cars and 3 trucks (or 10) all work. An empty list keeps the code-drawn ones.
- `k`: scale. A car should come out about 96 units wide, so `k` = 96 / (the car's width in pixels on the 400x400 canvas).
- Optional per vehicle: `sw` (shadow half-width) and `hl` (headlight beam `{hw,len,zf,a}`). The same options work for the bikes under `vehicles`.

## Add before deploying
`app-icons/app-icon-192.png` and `app-icons/app-icon-512.png`. The app runs without them, but the install icon will be missing.

## Layout
- `js/sim.js`: simulation (speed, steering, traffic, collisions, difficulty, day/night clock), ported from the original
- `js/track.js`: seeded track and curves, ported unchanged
- `js/game.js`: the game renderer (road scanlines, sprites, fog, night, headlight beams, light bloom, HUD)
- `js/input.js`, `js/game-main.js`: input and the fixed-step loop
- `js/sprites.js`: PNG sprite loading (magenta key, opaque fill, red-pixel light detection)
- `js/procedural.js`: code-drawn cars, truck and pine. Temporary; replace with PNGs later
- `js/scene.js`, `js/lab.js`: the sprite lab
- `sprites/sprites.json`: the vehicle sprite list and their scale (`k`)
- `docs/sprite-guide.png`: overlay for the 400x400 canvas

## Sprite rules
- One PNG per vehicle on a fixed 400x400 canvas, background transparent or flat magenta (#FF00FF).
- The tire contact point sits at (200, 388). Keep the subject inside the box.
- Pure red (#FF0000) pixels become lights (dim when off, as drawn for tail lights, brighter when braking). Other reds are ordinary artwork. The eight largest red areas get a glow.
- Secret vehicles: `"hidden": true` keeps one out of the chooser, and `"secret": "<id>"` on another lets a one-second press on its title-screen sprite swap to it (and back). CRX hides behind the Miata.
- Player vehicle options: `"lean": false` stops tilting when steering; `"hit"` is the collision reach (default 0.4, cars use 0.55).
- Name files `<id>.png` and list them in `sprites/sprites.json`.

## Deploying changes
The service worker caches the app. `sw.js` imports `version.js` and uses `self.BUILD` in its cache name; advance that build identifier on each deploy so installed copies pick up the new files.
