/* 冒險者之書 V2 · Service Worker（統一儀表板） */
const CACHE = 'dnd-v2-v54';
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './manifest.json',
  '../assets/ui/parchment-bg.jpg',
  '../tomi-avatar.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  '../shared/character-schema.js',
  '../shared/class-resource-rules.js',
  '../shared/store.js',
  '../shared/services/dice.js',
  '../shared/services/backup.js',
  '../shared/firebase-config.js',
  '../shared/room.js',
  '../shared/services/auth.js',
  '../shared/services/cloud-backup.js',
  '../shared/familiar-presets.js',
  '../shared/level-rules.js',
  '../shared/levelup-wizard.js',
  '../shared/creation-wizard.js',
  '../shared/level-history.js',
  './plush-tw.js',
  './plush-theme.css',
  '../shared/plush/parts-race-extras.js',
  '../shared/plush/parts-race-forms.js',
  '../shared/plush/parts-race-feats.js',
  '../shared/plush/parts-race.js',
  '../shared/plush/parts-race-more.js',
  '../shared/plush/parts-race-dataset.js',
  '../shared/plush/parts-race-subs.js',
  '../shared/plush/parts-race-subs-3.js',
  '../shared/plush/parts-race-subs-4.js',
  '../shared/plush/parts-race-subs-5.js',
  '../shared/plush/parts-race-subs-6.js',
  '../shared/plush/parts-race-subs-7.js',
  '../shared/plush/parts-race-subs-8.js',
  '../shared/plush/parts-race-subs-9.js',
  '../shared/plush/parts-race-subs-10.js',
  '../shared/plush/parts-race-subs-2.js',
  '../shared/plush/class-fighter.js',
  '../shared/plush/subs-fighter.js',
  '../shared/plush/class-wizard.js',
  '../shared/plush/class-rogue.js',
  '../shared/plush/subs-rogue.js',
  '../shared/plush/class-artificer.js',
  '../shared/plush/subs-artificer.js',
  '../shared/plush/class-barbarian.js',
  '../shared/plush/subs-barbarian.js',
  '../shared/plush/class-bard.js',
  '../shared/plush/subs-bard.js',
  '../shared/plush/class-cleric.js',
  '../shared/plush/subs-cleric.js',
  '../shared/plush/class-druid.js',
  '../shared/plush/subs-druid.js',
  '../shared/plush/class-monk.js',
  '../shared/plush/subs-monk.js',
  '../shared/plush/class-paladin.js',
  '../shared/plush/subs-paladin.js',
  '../shared/plush/class-ranger.js',
  '../shared/plush/subs-ranger.js',
  '../shared/plush/class-sorcerer.js',
  '../shared/plush/subs-sorcerer.js',
  '../shared/plush/class-warlock.js',
  '../shared/plush/subs-warlock.js',
  '../shared/plush/subs-wizard.js',
  '../shared/plush/subs-wizard-transform.js',
  '../shared/plush/class-generic.js',
  '../shared/plush/doll.js',
  '../shared/plush/icons.js',
  '../shared/plush/icons-2.js',
  '../shared/plush/icons-3.js',
  '../shared/plush/subclass-alias.js',
  '../shared/plush/adapter.js',
  '../data/class-choices.json',
  '../data/option-summaries.json',
  '../data/spell-summaries.json',
  '../data/races.json',
  '../data/spells.json',
  '../data/items.json',
  '../data/sources.json',
  '../data/classes.json',
  '../data/feats.json',
  'https://unpkg.com/vue@3/dist/vue.global.prod.js',
  'https://cdn.tailwindcss.com'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(ASSETS.map((u) => c.add(u).catch(() => null)))
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin) {
    // 同源：network-first —— 先抓網路（成功就更新快取），失敗才回快取。
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((hit) => {
            if (hit) return hit;
            if (e.request.mode === 'navigate') return caches.match('./');
            return Response.error();
          })
        )
    );
    return;
  }

  // 跨源 CDN（Vue / Tailwind）：cache-first，離線必需。
  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          return res;
        })
        .catch(() => Response.error());
    })
  );
});
