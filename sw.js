// Modern tarayıcılar için çevrimdışı önbellek (iOS 9 bunun yerine offline.appcache kullanır)
var CACHE = 'oyunlar-v11';
var GAMES = ['hikaye_motoru', 'hk_golge', 'hk_vardiya', 'hk_galata', 'hk_ada', 'hk_kis', 'hk_kosk', 'hk_kacis', 'hk_saatci', 'hk_issiz', 'hk_enkaz', 'hk_sehir', 'hk_siper', 'hk_vapur', 'hk_mars', 'hk_kuyu', 'hk_mahkeme', 'hk_korsan', 'hk_casus', 'hk_kale', 'hk_asansor',
  '2048', 'yilan', 'bloklar', 'mayin', 'sudoku', 'kelime', 'kanat', 'tugla', 'hafiza',
  'xox', 'dortlu', 'kaydirmaca', 'kostebek', 'renk', 'isiklar', 'pong', 'ters',
  'adam', 'nonogram', 'kelimeavi', 'sifre', 'su', 'yalniz', 'hanoi', 'matematik', 'reversi', 'mangala', 'solitaire', 'kutu', 'dama', 'uzay', 'kule', 'zipla', 'seker', 'siyahkare', 'kosu', 'yolugec', 'kum', 'refleks',
  'jet', 'asteroit', 'golf', 'tank', 'savunma', 'trafik', 'atestopu', 'helikopter', 'dilim', 'okcu', 'blokpatlat', 'sokoban', 'boru', 'topatar', 'balon',
  'satranc', 'pisti', 'zombi', 'hayalet', 'istilaci', 'labirent', 'spor', 'hiz', 'zeka', 'izgara', 'quiz_motoru', 'quizler'];
var FILES = ['./', 'index.html', 'style.css', 'core.js', 'icon-180.png', 'logo.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest']
  .concat(GAMES.map(function (g) { return 'games/' + g + '.js'; }));

self.addEventListener('install', function (e) {
  // tarayıcının HTTP önbelleğini atla, her dosyanın en yenisini indir
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return r;
    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || caches.match('index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || fetch(e.request); }));
});
