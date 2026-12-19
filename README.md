# Rad Rider 2

Pseudo-3D motorcycle dodger. This is the starter: the new renderer, sprite pipeline and PWA shell. Gameplay is not ported yet.

## Run it
- **GitHub Pages:** push these files to a repo, then Settings > Pages > deploy from the main branch (root). Open the URL it gives you.
- **Locally:** modules won't load from `file://`, so serve the folder: `python3 -m http.server`, then open http://localhost:8000.

There is no build step. The browser loads the files in `js/` directly.

## Add before deploying
`app-icons/app-icon-192.png` and `app-icons/app-icon-512.png`. The app runs without them, but the install icon will be missing.

## Layout
- `js/scene.js`: the frame renderer (backdrop, depth-sorted objects, fog, night, headlight beams, bloom)
- `js/sprites.js`: PNG sprite loading (magenta key, opaque fill, red-pixel light detection)
- `js/procedural.js`: code-drawn cars, truck and pine. Temporary; replace with PNGs later
- `js/dither.js`, `js/gfx.js`, `js/main.js`
- `sprites/sprites.json`: the list of vehicle sprites and their scale (`k`)
- `docs/sprite-guide.png`: overlay for the 400x400 canvas

## Sprite rules
- One PNG per vehicle on a fixed 400x400 canvas, background transparent or flat magenta (#FF00FF).
- The tire contact point sits at (200, 388). Keep the subject inside the box.
- Any strongly red pixels become lights (dim when off, normal tail light, brighter when braking), so keep red out of the artwork elsewhere.
- Name files `<id>-sprite.png` and list them in `sprites/sprites.json`. Use "Load sprites" on the page to test an edit without touching the code.

## Deploying changes
The service worker caches the app. Bump `CACHE` in `sw.js` on each deploy so installed copies pick up the new files.
