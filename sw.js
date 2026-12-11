// 앱처럼 쓰기 위한 서비스 워커: 인터넷이 되면 최신 파일, 안 되면(오프라인) 저장해 둔 파일로 실행
const CACHE = 'moonlight-nola';
// 처음 설치할 때 AI 음성 파일을 미리 받아 둬요 (그래야 비행기 모드에서도 원어민 음성이 나와요)
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(
  fetch('audio/list.json').then((r) => r.json()).then((list) => caches.open(CACHE).then((c) =>
    Promise.allSettled(list.map((u) => c.match(u).then((hit) => hit || fetch(u).then((res) => res.ok && c.put(u, res)))))))).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
