/*
 * Runia0 Oyunlar — çekirdek
 * ES5 ile yazıldı: iOS 9 (iPhone 4S) dahil eski tarayıcılarda çalışır.
 * Her oyun R.register({...}) ile kendini kaydeder.
 */
(function () {
  'use strict';

  var R = window.R = { games: [] };

  function $(id) { return document.getElementById(id); }

  R.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined && html !== null) e.innerHTML = html;
    return e;
  };

  R.register = function (g) { R.games.push(g); };

  R.store = {
    get: function (k, d) {
      try {
        var v = window.localStorage.getItem('r0.' + k);
        return v === null ? d : JSON.parse(v);
      } catch (e) { return d; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem('r0.' + k, JSON.stringify(v)); } catch (e) { /* yoksay */ }
    }
  };

  // En iyi skor: low=true ise küçük olan daha iyi (süre, hamle)
  R.best = function (id, val, low) {
    var k = 'best.' + id;
    var b = R.store.get(k, null);
    if (val !== undefined && val !== null && (b === null || (low ? val < b : val > b))) {
      b = val;
      R.store.set(k, b);
    }
    return b;
  };

  R.fmtTime = function (s) {
    s = Math.floor(s);
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  };

  R.shuffle = function (a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  R.rand = function (n) { return Math.floor(Math.random() * n); };

  R.setTransform = function (el, x, y, extra) {
    var v = 'translate(' + x + 'px,' + y + 'px)' + (extra ? ' ' + extra : '');
    el.style.webkitTransform = v;
    el.style.transform = v;
  };

  // ---------- Ekran elemanları ----------
  var menuEl = $('menu'), cardsEl = $('cards'), gameEl = $('game'),
      stageEl = $('stage'), titleEl = $('g-title'), statusEl = $('g-status'),
      overlayEl = $('overlay'), soundBtn = $('sound');

  var current = null;
  var cleanups = [];

  // Oyundan çıkınca otomatik temizlenen yardımcılar
  R.on = function (t, ev, fn, cap) {
    t.addEventListener(ev, fn, !!cap);
    cleanups.push(function () { t.removeEventListener(ev, fn, !!cap); });
  };
  R.timeout = function (fn, ms) {
    var id = setTimeout(fn, ms);
    cleanups.push(function () { clearTimeout(id); });
    return id;
  };
  R.interval = function (fn, ms) {
    var id = setInterval(fn, ms);
    cleanups.push(function () { clearInterval(id); });
    return id;
  };
  R.loop = function (fn) {
    var running = true, last = 0, raf = 0;
    function frame(t) {
      if (!running) return;
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;
      fn(dt);
      if (running) raf = window.requestAnimationFrame(frame);
    }
    raf = window.requestAnimationFrame(frame);
    var stop = function () { running = false; window.cancelAnimationFrame(raf); };
    cleanups.push(stop);
    return stop;
  };

  R.size = function () { return { w: stageEl.clientWidth, h: stageEl.clientHeight }; };

  R.canvas = function (w, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var c = document.createElement('canvas');
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    var ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    return { cv: c, ctx: ctx, w: w, h: h };
  };

  R.status = function (html) { statusEl.innerHTML = html; };

  R.overlay = function (title, text, buttons) {
    overlayEl.innerHTML = '';
    var box = R.el('div', 'ov-box');
    box.appendChild(R.el('div', 'ov-title', title));
    if (text) box.appendChild(R.el('div', 'ov-text', text));
    var row = R.el('div', 'ov-btns');
    (buttons || []).forEach(function (b) {
      var btn = R.el('button', 'btn' + (b.ghost ? ' ghost' : ''), b.label);
      btn.addEventListener('click', function () {
        if (!b.keep) R.hideOverlay();
        if (b.fn) b.fn();
      }, false);
      row.appendChild(btn);
    });
    box.appendChild(row);
    overlayEl.appendChild(box);
    overlayEl.style.display = '';
  };
  R.hideOverlay = function () { overlayEl.style.display = 'none'; };
  R.overlayOpen = function () { return overlayEl.style.display !== 'none'; };

  // Kaydırma: cb('left'|'right'|'up'|'down'), tap(touch) isteğe bağlı
  R.swipe = function (el, cb, tap) {
    var s = null;
    R.on(el, 'touchstart', function (e) {
      if (e.touches.length !== 1) { s = null; return; }
      s = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    });
    R.on(el, 'touchmove', function (e) { e.preventDefault(); });
    R.on(el, 'touchend', function (e) {
      if (!s) return;
      var t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      s = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) { if (tap) tap(t, e); return; }
      cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
  };

  // Hızlı dokunma (iOS'taki tıklama gecikmesi olmadan). hold = basılı tutma
  R.tap = function (el, fn, hold) {
    var s = null, timer = null, held = false;
    R.on(el, 'touchstart', function (e) {
      var t = e.touches[0];
      s = { x: t.clientX, y: t.clientY, target: e.target };
      held = false;
      if (hold) {
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (s) { held = true; hold(s.target); }
        }, 380);
      }
    });
    R.on(el, 'touchmove', function (e) {
      if (!s) return;
      var t = e.touches[0];
      if (Math.abs(t.clientX - s.x) > 10 || Math.abs(t.clientY - s.y) > 10) {
        s = null; clearTimeout(timer);
      }
      e.preventDefault();
    });
    R.on(el, 'touchend', function (e) {
      clearTimeout(timer);
      e.preventDefault(); // tıklamanın iki kez gelmesini önler
      if (!s) return;
      var target = s.target;
      s = null;
      if (held) return;
      fn(target, e);
    });
    R.on(el, 'click', function (e) { fn(e.target, e); });
    if (hold) {
      R.on(el, 'contextmenu', function (e) { e.preventDefault(); hold(e.target); });
    }
  };

  // Basılı tuttukça tekrar eden düğme (Bloklar gibi oyunlar için)
  R.press = function (el, fn, repeat) {
    var t1 = null, t2 = null;
    function stop() { clearTimeout(t1); clearInterval(t2); el.className = el.className.replace(' down', ''); }
    function start(e) {
      e.preventDefault();
      stop();
      el.className += ' down';
      fn();
      if (repeat) {
        t1 = setTimeout(function () { t2 = setInterval(fn, repeat); }, 220);
      }
    }
    R.on(el, 'touchstart', start);
    R.on(el, 'touchend', stop);
    R.on(el, 'touchcancel', stop);
    R.on(el, 'mousedown', start);
    R.on(el, 'mouseup', stop);
    R.on(el, 'mouseleave', stop);
    cleanups.push(stop);
  };

  // Klavye: fn(isim) — 'left','right','up','down','space','enter','backspace' veya harf
  R.keys = function (fn) {
    R.on(document, 'keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var c = e.keyCode || e.which;
      var special = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 32: 'space', 13: 'enter', 8: 'backspace' };
      var wasd = { 87: 'up', 65: 'left', 83: 'down', 68: 'right' };
      var k = special[c];
      var letter = (e.key && e.key.length === 1) ? e.key : (c >= 65 && c <= 90 ? String.fromCharCode(c) : '');
      if (!k && !letter) return;
      // Önce harf olarak sor; oyun kullanmazsa (false dönerse) WASD yönü olarak dene
      var handled = k ? fn(k, e) : fn(letter.toLocaleUpperCase ? letter.toLocaleUpperCase('tr-TR') : letter.toUpperCase(), e);
      if (handled === false && !k && wasd[c]) handled = fn(wasd[c], e);
      if (special[c] && handled !== false) e.preventDefault();
    });
  };

  // ---------- Ses ----------
  var actx = null;
  R.sound = R.store.get('sound', true);
  function unlockAudio() {
    if (actx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      actx = new AC();
      var b = actx.createBuffer(1, 1, 22050);
      var s = actx.createBufferSource();
      s.buffer = b;
      s.connect(actx.destination);
      if (s.start) s.start(0); else s.noteOn(0);
    } catch (e) { actx = null; }
  }
  document.addEventListener('touchend', unlockAudio, false);
  document.addEventListener('mousedown', unlockAudio, false);

  R.beep = function (freq, dur, type, vol) {
    if (!actx || !R.sound) return;
    try {
      dur = dur || 0.12;
      vol = vol || 0.08;
      var o = actx.createOscillator();
      var g = actx.createGain ? actx.createGain() : actx.createGainNode();
      o.type = type || 'sine';
      o.frequency.value = freq;
      o.connect(g);
      g.connect(actx.destination);
      var t = actx.currentTime;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      if (o.start) { o.start(t); o.stop(t + dur); } else { o.noteOn(t); o.noteOff(t + dur); }
    } catch (e) { /* yoksay */ }
  };

  function updateSoundBtn() { soundBtn.innerHTML = R.sound ? '🔊' : '🔇'; }
  soundBtn.addEventListener('click', function () {
    R.sound = !R.sound;
    R.store.set('sound', R.sound);
    updateSoundBtn();
    if (R.sound) { unlockAudio(); R.beep(660, 0.1); }
  }, false);
  updateSoundBtn();

  // ---------- Menü ----------
  function bestText(g) {
    if (g.bestText) return g.bestText() || '';
    var b = R.best(g.id);
    return b === null ? '' : 'En iyi: ' + b;
  }

  // Kategoriler: oyun kaydında cat verilmemişse buradan bulunur
  var FILTERS = [
    { id: 'hepsi', name: 'Hepsi' }, { id: 'hikaye', name: '📖 Hikaye' }, { id: 'aksiyon', name: '⚡ Aksiyon' }, { id: 'bulmaca', name: '🧩 Bulmaca' },
    { id: 'masa', name: '♟️ Masa & Kart' }, { id: 'kelime', name: '🔤 Kelime & Zekâ' }
  ];
  var DEFAULT_CAT = {
    '2048': 'bulmaca', yilan: 'aksiyon', bloklar: 'aksiyon', mayin: 'bulmaca', sudoku: 'bulmaca', kelime: 'kelime',
    kanat: 'aksiyon', tugla: 'aksiyon', hafiza: 'kelime', xox: 'masa', dortlu: 'masa', kaydirmaca: 'bulmaca',
    kostebek: 'aksiyon', renk: 'kelime', isiklar: 'bulmaca', pong: 'aksiyon', ters: 'bulmaca'
  };
  var filter = R.store.get('filter', 'hepsi');
  var filtersEl = $('filters');

  function buildFilters() {
    if (!filtersEl) return;
    filtersEl.innerHTML = '';
    FILTERS.forEach(function (f) {
      var n = f.id === 'hepsi' ? R.games.length : R.games.filter(function (g) { return catOf(g) === f.id; }).length;
      var b = R.el('button', 'fchip' + (f.id === filter ? ' on' : ''), f.name + ' <span>' + n + '</span>');
      b.addEventListener('click', function () {
        filter = f.id;
        R.store.set('filter', filter);
        buildMenu();
        menuEl.scrollTop = 0;
      }, false);
      filtersEl.appendChild(b);
    });
  }
  function catOf(g) { return g.cat || DEFAULT_CAT[g.id] || 'bulmaca'; }

  function buildMenu() {
    buildFilters();
    cardsEl.innerHTML = '';
    R.games.forEach(function (g) {
      if (filter !== 'hepsi' && catOf(g) !== filter) return;
      var c = R.el('div', 'card');
      c.style.borderTopColor = g.color;
      c.appendChild(R.el('div', 'card-icon', g.icon));
      c.appendChild(R.el('div', 'card-name', g.name));
      c.appendChild(R.el('div', 'card-desc', g.desc));
      var bt = bestText(g);
      if (bt) c.appendChild(R.el('div', 'card-best', bt));
      c.addEventListener('click', function () { openGame(g); }, false);
      cardsEl.appendChild(c);
    });
  }

  function openGame(g) {
    current = g;
    menuEl.style.display = 'none';
    gameEl.style.display = '';
    titleEl.innerHTML = g.name;
    statusEl.innerHTML = '';
    stageEl.innerHTML = '';
    R.hideOverlay();
    R.store.set('last', g.id);
    try { g.start(stageEl); } catch (e) {
      stageEl.innerHTML = '<p class="err">Oyun açılamadı: ' + e.message + '</p>';
    }
  }

  function closeGame() {
    if (current && current.stop) { try { current.stop(); } catch (e) { /* yoksay */ } }
    while (cleanups.length) { try { cleanups.pop()(); } catch (e) { /* yoksay */ } }
    current = null;
    stageEl.innerHTML = '';
    R.hideOverlay();
    gameEl.style.display = 'none';
    menuEl.style.display = '';
    buildMenu();
  }
  R.exit = closeGame;

  $('back').addEventListener('click', closeGame, false);

  // Ana ekrandan açılınca sayfanın lastik gibi kaymasını engelle (menü listesi hariç)
  // (kaydırılabilir alanlar hariç: hikaye metni, seçimler, açılır pencereler)
  function scrollable(t) {
    while (t && t !== document.body) {
      if (t.id === 'overlay' || (t.className && /(^| )(hk-scene|hk-choices|scroll)( |$)/.test(t.className))) return t.scrollHeight > t.clientHeight || t.id === 'overlay';
      t = t.parentNode;
    }
    return false;
  }
  document.addEventListener('touchmove', function (e) {
    if (gameEl.style.display !== 'none' && !scrollable(e.target)) e.preventDefault();
  }, false);

  R.init = function () {
    buildMenu();
    // Yeni sürüm indirildiyse sayfayı kendiliğinden yenile (eski önbellekte takılı kalmasın)
    var ac = window.applicationCache;
    if (ac && !('serviceWorker' in navigator)) {
      ac.addEventListener('updateready', function () {
        try { ac.swapCache(); } catch (e) { /* yoksay */ }
        window.location.reload();
      }, false);
    }
    if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (hadController) window.location.reload();
      });
      navigator.serviceWorker.register('sw.js').then(function (reg) { reg.update(); }).catch(function () { /* yoksay */ });
    }
  };
})();
