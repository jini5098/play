// PITCH 11 오프라인 캐시. 인터넷이 되면 항상 새 파일을 먼저 확인한다.
const C = 'pitch11-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

// 인터넷이 되면 새 파일을 받아 캐시에 넣고, 안 되면 캐시로 연다.
// 화면 이동(navigate)은 마지막에 index.html로 되돌아가고, 이미지 같은 파일은 캐시에 없으면 그대로 실패시킨다.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(r => {
        if (r && r.ok) {
          const copy = r.clone();
          caches.open(C).then(c => c.put(req, copy));
        }
        return r;
      })
      .catch(() =>
        caches.match(req).then(hit => {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          throw new Error('offline');
        })
      )
  );
});
