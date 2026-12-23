importScripts('version.js');
const CACHE = 'rad-rider-' + self.BUILD;
const ASSETS = ['./',
				'app-icons/app-icon-192.png',
				'app-icons/app-icon-512.png',
				'js/city.js',
				'js/dither.js',
				'js/game-main.js',
				'js/game.js',
				'js/gfx.js',
				'js/input.js',
				'js/lab.js',
				'js/procedural.js',
				'js/scene.js',
				'js/sim.js',
				'js/sprites.js',
				'js/track.js',
				'js/ui.js',
				'sprites/sport.png',
				'sprites/chopper.png',
				'sprites/crx.png',
				'sprites/miata.png',
				'sprites/truck_bus.png',
				'sprites/truck_uhaul.png',
				'sprites/truck_ups.png',
				'sprites/sprites.json',
				'index.html',
				'lab.html',
				'style.css',
				'manifest.json',
				'version.js'];

// Each asset is added on its own, so a file that doesn't exist yet (an icon or sprite you haven't added) can't break the install.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: serve from cache instantly, refresh in the background.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).searchParams.has('ping')) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req).then(res => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      return hit || (await net) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
    })
  );
});
