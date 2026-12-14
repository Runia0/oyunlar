// Kelime Avı — harf tablosunda gizli kelimeleri bul
(function () {
  'use strict';
  var THEMES = {
    'Hayvanlar': ['ASLAN', 'KEDİ', 'KÖPEK', 'TAVŞAN', 'KARTAL', 'YILAN', 'BALIK', 'AYI', 'KURT', 'TİLKİ', 'ZEBRA', 'MAYMUN', 'FİL', 'KOYUN'],
    'Yiyecekler': ['EKMEK', 'PEYNİR', 'ZEYTİN', 'ÇORBA', 'PİLAV', 'KEBAP', 'BÖREK', 'BAKLAVA', 'SİMİT', 'AYRAN', 'LAHMACUN', 'MANTI', 'DOLMA'],
    'Doğa': ['DAĞ', 'DENİZ', 'ORMAN', 'NEHİR', 'BULUT', 'GÜNEŞ', 'YAĞMUR', 'KAR', 'RÜZGAR', 'TOPRAK', 'ÇİÇEK', 'AĞAÇ', 'GÖL', 'VADİ'],
    'Okul': ['KALEM', 'DEFTER', 'KİTAP', 'SİLGİ', 'ÇANTA', 'TAHTA', 'SINIF', 'ÖDEV', 'SINAV', 'ZİL', 'MASA', 'HARİTA', 'CETVEL'],
    'Spor': ['FUTBOL', 'TENİS', 'YÜZME', 'KOŞU', 'GÜREŞ', 'BOKS', 'KAYAK', 'VOLEYBOL', 'BASKET', 'GOL', 'TOP', 'HAKEM', 'KUPA']
  };
  var FILL = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
  var LEVELS = [{ n: 7, words: 5, dirs: 2 }, { n: 9, words: 7, dirs: 4 }, { n: 10, words: 9, dirs: 8 }];
  var D8 = [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1]];

  R.register({
    id: 'kelimeavi', name: 'Kelime Avı', icon: '🔎', color: '#ffd54f', desc: 'Tabloda kelime bul', cat: 'kelime',
    bestText: function () { var n = R.store.get('kelimeavi.solved', 0); return n ? 'Bitirilen: ' + n : ''; },
    start: function (stage) {
      var sz = R.size();
      var li = R.store.get('kelimeavi.level', 0);
      var top = R.el('div', 'row mb');
      var lvBtns = ['Kolay', 'Orta', 'Zor'].map(function (nm, i) {
        var b = R.el('button', 'btn sm ghost', nm);
        b.addEventListener('click', function () { li = i; R.store.set('kelimeavi.level', i); build(); }, false);
        top.appendChild(b); return b;
      });
      var holder = R.el('div');
      var list = R.el('div', 'wa-list');
      stage.appendChild(top); stage.appendChild(holder); stage.appendChild(list);
      var L, grid, words, found, cs, cv, ctx, Wd, theme, sel = null, t0;

      function place(word, n, dirs) {
        for (var tries = 0; tries < 200; tries++) {
          var d = D8[R.rand(dirs)];
          var x = R.rand(n), y = R.rand(n);
          var ex = x + d[0] * (word.length - 1), ey = y + d[1] * (word.length - 1);
          if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue;
          var ok = true;
          for (var k = 0; k < word.length; k++) {
            var c = grid[(y + d[1] * k) * n + x + d[0] * k];
            if (c && c !== word[k]) { ok = false; break; }
          }
          if (!ok) continue;
          for (k = 0; k < word.length; k++) grid[(y + d[1] * k) * n + x + d[0] * k] = word[k];
          return { w: word, x: x, y: y, d: d };
        }
        return null;
      }
      function build() {
        lvBtns.forEach(function (b, i) { b.className = 'btn sm ' + (i === li ? 'on' : 'ghost'); });
        L = LEVELS[li];
        var names = Object.keys(THEMES);
        theme = names[R.rand(names.length)];
        var pool = R.shuffle(THEMES[theme].filter(function (w) { return w.length <= L.n; }).slice());
        grid = []; for (var i = 0; i < L.n * L.n; i++) grid.push('');
        words = [];
        pool.sort(function (a, b) { return b.length - a.length; });
        for (i = 0; i < pool.length && words.length < L.words; i++) {
          var p = place(pool[i], L.n, L.dirs);
          if (p) words.push(p);
        }
        for (i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = FILL[R.rand(FILL.length)];
        found = [];
        cs = Math.floor(Math.min(sz.w - 16, sz.h - 160, 420) / L.n);
        Wd = cs * L.n;
        holder.innerHTML = '';
        var c = R.canvas(Wd, Wd); cv = c.cv; ctx = c.ctx;
        holder.appendChild(cv);
        bind();
        t0 = Date.now();
        draw(); renderList();
      }
      function renderList() {
        var h = '<div class="muted">Tema: <b>' + theme + '</b></div>';
        words.forEach(function (w) { h += '<span class="' + (found.indexOf(w) >= 0 ? 'done' : '') + '">' + w.w + '</span>'; });
        list.innerHTML = h;
        R.status(found.length + '/' + words.length + '<br>' + ['Kolay', 'Orta', 'Zor'][li]);
      }
      var COLORS = ['rgba(255,138,61,.45)', 'rgba(77,208,225,.45)', 'rgba(88,214,141,.45)', 'rgba(186,104,200,.45)', 'rgba(255,213,79,.45)', 'rgba(229,115,115,.45)'];
      function band(x1, y1, x2, y2, col) {
        ctx.strokeStyle = col; ctx.lineWidth = cs * 0.78; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo((x1 + 0.5) * cs, (y1 + 0.5) * cs); ctx.lineTo((x2 + 0.5) * cs, (y2 + 0.5) * cs); ctx.stroke();
      }
      function draw() {
        ctx.fillStyle = '#221d19'; ctx.fillRect(0, 0, Wd, Wd);
        found.forEach(function (w, i) {
          band(w.x, w.y, w.x + w.d[0] * (w.w.length - 1), w.y + w.d[1] * (w.w.length - 1), COLORS[i % COLORS.length]);
        });
        if (sel && sel.end) band(sel.x, sel.y, sel.end.x, sel.end.y, 'rgba(255,255,255,.25)');
        ctx.fillStyle = '#f4ece4'; ctx.font = 'bold ' + Math.round(cs * 0.52) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (var i = 0; i < grid.length; i++) ctx.fillText(grid[i], (i % L.n + 0.5) * cs, (Math.floor(i / L.n) + 0.55) * cs);
      }
      function pt(cx, cy) {
        var r = cv.getBoundingClientRect();
        var x = Math.floor((cx - r.left) / cs), y = Math.floor((cy - r.top) / cs);
        return { x: Math.max(0, Math.min(L.n - 1, x)), y: Math.max(0, Math.min(L.n - 1, y)) };
      }
      function startSel(p) { sel = { x: p.x, y: p.y, end: p }; draw(); }
      function moveSel(p) {
        if (!sel) return;
        var dx = p.x - sel.x, dy = p.y - sel.y, ax = Math.abs(dx), ay = Math.abs(dy);
        // en yakın 8 yöne kilitle
        if (ax > ay * 2) dy = 0;
        else if (ay > ax * 2) dx = 0;
        else {
          var m = Math.max(ax, ay), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
          // tablo dışına taşmasın
          while (m > 0 && (sel.x + sx * m < 0 || sel.x + sx * m >= L.n || sel.y + sy * m < 0 || sel.y + sy * m >= L.n)) m--;
          dx = sx * m; dy = sy * m;
        }
        sel.end = { x: sel.x + dx, y: sel.y + dy };
        draw();
      }
      function endSel() {
        if (!sel) return;
        var e = sel.end, dx = e.x - sel.x, dy = e.y - sel.y, len = Math.max(Math.abs(dx), Math.abs(dy));
        var s = '';
        if (len) {
          var ux = dx / len, uy = dy / len;
          for (var k = 0; k <= len; k++) s += grid[(sel.y + uy * k) * L.n + sel.x + ux * k];
        }
        var hit = null;
        words.forEach(function (w) {
          if (found.indexOf(w) >= 0) return;
          var rev = s.split('').reverse().join('');
          if (s === w.w || rev === w.w) hit = w;
        });
        sel = null;
        if (hit) {
          found.push(hit);
          R.beep(700 + found.length * 40, 0.1, 'triangle', 0.05);
          renderList();
          if (found.length === words.length) {
            var secs = (Date.now() - t0) / 1000;
            R.store.set('kelimeavi.solved', R.store.get('kelimeavi.solved', 0) + 1);
            R.timeout(function () {
              R.overlay('Hepsini buldun! 🎉', words.length + ' kelime · ' + R.fmtTime(secs), [{ label: 'Yeni Tablo', fn: build }]);
            }, 400);
          }
        }
        draw();
      }
      function bind() {
        cv.addEventListener('touchstart', function (e) { e.preventDefault(); startSel(pt(e.touches[0].clientX, e.touches[0].clientY)); }, false);
        cv.addEventListener('touchmove', function (e) { e.preventDefault(); moveSel(pt(e.touches[0].clientX, e.touches[0].clientY)); }, false);
        cv.addEventListener('touchend', function (e) { e.preventDefault(); endSel(); }, false);
        var down = false;
        cv.addEventListener('mousedown', function (e) { down = true; startSel(pt(e.clientX, e.clientY)); }, false);
        cv.addEventListener('mousemove', function (e) { if (down) moveSel(pt(e.clientX, e.clientY)); }, false);
        cv.addEventListener('mouseup', function () { down = false; endSel(); }, false);
      }
      build();
    }
  });
})();
