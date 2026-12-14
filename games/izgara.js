// Izgara bulmacaları: Takuzu (ikili bulmaca), Mozaik (renk yayma), Patlat (aynı renk grupları)
(function () {
  'use strict';

  // ---------------- Takuzu ----------------
  function takuzuSolve(g, n, limit) {
    // geri izleme ile çöz; çözüm sayısını (limit'e kadar) döndürür
    var count = 0, sol = null;
    function ok(r, c) {
      var v = g[r][c], i, k, row = 0, col = 0;
      if (c >= 2 && g[r][c - 1] === v && g[r][c - 2] === v) return false;
      if (r >= 2 && g[r - 1][c] === v && g[r - 2][c] === v) return false;
      for (i = 0; i < n; i++) { if (g[r][i] === v) row++; if (g[i][c] === v) col++; }
      if (row > n / 2 || col > n / 2) return false;
      if (c === n - 1) for (k = 0; k < r; k++) if (g[k].join('') === g[r].join('')) return false;
      if (r === n - 1) { var cs = ''; for (i = 0; i < n; i++) cs += g[i][c]; for (k = 0; k < c; k++) { var o = ''; for (i = 0; i < n; i++) o += g[i][k]; if (o === cs) return false; } }
      return true;
    }
    function rec(p) {
      if (count >= limit) return;
      if (p === n * n) { count++; if (!sol) sol = g.map(function (r) { return r.slice(); }); return; }
      var r = Math.floor(p / n), c = p % n;
      if (g[r][c] !== -1) { if (ok(r, c)) rec(p + 1); return; }
      var order = Math.random() < 0.5 ? [0, 1] : [1, 0];
      for (var i = 0; i < 2; i++) { g[r][c] = order[i]; if (ok(r, c)) rec(p + 1); g[r][c] = -1; }
    }
    rec(0);
    return { count: count, sol: sol };
  }
  function takuzuGen(n) {
    var g = [], r, c;
    for (r = 0; r < n; r++) { g.push([]); for (c = 0; c < n; c++) g[r].push(-1); }
    var full = takuzuSolve(g, n, 1).sol, puz = full.map(function (x) { return x.slice(); });
    var cellsL = []; for (r = 0; r < n; r++) for (c = 0; c < n; c++) cellsL.push([r, c]);
    R.shuffle(cellsL);
    cellsL.forEach(function (p) {
      var keep = puz[p[0]][p[1]]; puz[p[0]][p[1]] = -1;
      var test = puz.map(function (x) { return x.slice(); });
      if (takuzuSolve(test, n, 2).count !== 1) puz[p[0]][p[1]] = keep;
    });
    return { puz: puz, sol: full };
  }
  R.register({
    id: 'takuzu', name: 'Takuzu', icon: '⚫', color: '#546e7a', desc: 'İkili mantık bulmacası', cat: 'bulmaca',
    bestText: function () { var b = R.store.get('takuzu.solved', 0); return b ? b + ' bulmaca çözüldü' : 'Mantık bulmacası'; },
    start: function (stage) {
      var sz = R.size(), S = Math.min(sz.w - 16, sz.h - 110, 420);
      var box = R.el('div', 'gridgame'); box.style.width = box.style.height = S + 'px';
      var sel = R.el('div', 'row mt'); stage.appendChild(box); stage.appendChild(sel);
      var n = Math.min(R.store.get('takuzu.n', 6), 8), puz, sol, cur, fixed, t, done;
      [6, 8].forEach(function (k) { var b = R.el('button', 'btn ghost sm', k + '×' + k); b.setAttribute('data-n', k); sel.appendChild(b); });
      var hb = R.el('button', 'btn ghost sm', 'Kontrol'); hb.setAttribute('data-n', 'chk'); sel.appendChild(hb);
      function newPuzzle() {
        var p = takuzuGen(n); puz = p.puz; sol = p.sol;
        cur = puz.map(function (r) { return r.slice(); }); fixed = puz.map(function (r) { return r.map(function (v) { return v !== -1; }); });
        t = 0; done = false; render();
      }
      function render(errs) {
        box.innerHTML = ''; var cs = S / n;
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
          var v = cur[r][c], e = R.el('div', 'gc tk' + (fixed[r][c] ? ' fx' : '') + (errs && errs[r + ',' + c] ? ' err' : ''));
          e.style.left = c * cs + 2 + 'px'; e.style.top = r * cs + 2 + 'px'; e.style.width = e.style.height = cs - 4 + 'px';
          e.style.background = v === -1 ? '#2a2420' : v === 0 ? '#eceff1' : '#263238';
          if (v !== -1) e.style.border = '2px solid ' + (v === 0 ? '#b0bec5' : '#78909c');
          e.setAttribute('data-p', r * n + c); box.appendChild(e);
        }
        R.status(n + '×' + n + '<br>' + R.fmtTime(t));
      }
      function tap(p) {
        if (done || R.overlayOpen()) return;
        var r = Math.floor(p / n), c = p % n; if (fixed[r][c]) return;
        cur[r][c] = cur[r][c] === -1 ? 0 : cur[r][c] === 0 ? 1 : -1;
        R.beep(cur[r][c] === 1 ? 320 : 520, 0.03, 'triangle', 0.02); render();
        for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (cur[i][j] !== sol[i][j]) return;
        done = true; R.store.set('takuzu.solved', R.store.get('takuzu.solved', 0) + 1);
        var best = R.best('takuzu.' + n, Math.floor(t), true);
        R.beep(990, 0.3, 'triangle', 0.05);
        R.overlay('Çözdün!', R.fmtTime(t) + '<br>En iyi (' + n + '×' + n + '): ' + R.fmtTime(best), [{ label: 'Yeni bulmaca', fn: newPuzzle }]);
      }
      function check() {
        var errs = {}, k = 0;
        for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (cur[i][j] !== -1 && cur[i][j] !== sol[i][j]) { errs[i + ',' + j] = 1; k++; }
        t += 15; render(errs); R.beep(k ? 200 : 700, 0.1, 'triangle', 0.04);
      }
      R.tap(box, function (tg) { var p = tg && tg.getAttribute && tg.getAttribute('data-p'); if (p !== null && p !== undefined) tap(+p); });
      R.tap(sel, function (tg) { var v = tg && tg.getAttribute && tg.getAttribute('data-n'); if (v === 'chk') check(); else if (v) { n = +v; R.store.set('takuzu.n', n); newPuzzle(); } });
      R.interval(function () { if (!done && !R.overlayOpen()) { t++; R.status(n + '×' + n + '<br>' + R.fmtTime(t)); } }, 1000);
      newPuzzle();
      R.overlay('⚫ Takuzu', 'Her kareyi beyaz ya da siyah yap (dokun: beyaz → siyah → boş).<br>• Yan yana ya da alt alta en fazla 2 aynı renk<br>• Her satır ve sütunda eşit sayıda beyaz ve siyah<br>• Hiçbir iki satır (ya da sütun) aynı olamaz<br>Her bulmacanın tek çözümü var. Kontrol +15 sn ceza.', [{ label: 'Başla', fn: function () {} }]);
    }
  });

  // ---------------- Mozaik (Flood-It) ----------------
  var PAL = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];
  R.register({
    id: 'mozaik', name: 'Mozaik', icon: '🟪', color: '#ab47bc', desc: 'Tüm tahtayı tek renge boya', cat: 'bulmaca',
    start: function (stage) {
      var sz = R.size(), S = Math.min(sz.w - 16, sz.h - 120, 420);
      var cv = R.canvas(S, S), ctx = cv.ctx; stage.appendChild(cv.cv);
      var bar = R.el('div', 'row mt'); stage.appendChild(bar);
      PAL.forEach(function (c, i) { var b = R.el('button', 'btn mz-b'); b.style.background = c; b.setAttribute('data-i', i); bar.appendChild(b); });
      var N, g, moves, limit, lvl = R.store.get('mozaik.lvl', 1), over;
      function setup() {
        N = Math.min(8 + Math.floor((lvl - 1) / 2) * 2, 18);
        var k = Math.min(4 + Math.floor((lvl - 1) / 3), 6);
        g = []; for (var i = 0; i < N * N; i++) g.push(R.rand(k));
        moves = 0; over = false;
        // limit: açgözlü çözücünün sonucu + biraz pay
        limit = greedy(k) + Math.max(1, 4 - Math.floor(lvl / 4));
        for (i = 0; i < PAL.length; i++) bar.childNodes[i].style.display = i < k ? '' : 'none';
        draw(); status();
      }
      function region(grid) {
        var seen = {}, st = [0], c = grid[0], out = [];
        seen[0] = 1;
        while (st.length) {
          var p = st.pop(); out.push(p);
          var x = p % N, y = Math.floor(p / N), nb = [];
          if (x > 0) nb.push(p - 1); if (x < N - 1) nb.push(p + 1); if (y > 0) nb.push(p - N); if (y < N - 1) nb.push(p + N);
          nb.forEach(function (q) { if (!seen[q] && grid[q] === c) { seen[q] = 1; st.push(q); } });
        }
        return out;
      }
      function fill(grid, c) { region(grid).forEach(function (p) { grid[p] = c; }); }
      function greedy(k) {
        var gg = g.slice(), m = 0;
        while (region(gg).length < N * N && m < 200) {
          var best = -1, bs = -1;
          for (var c = 0; c < k; c++) { if (c === gg[0]) continue; var t = gg.slice(); fill(t, c); var s = region(t).length; if (s > bs) { bs = s; best = c; } }
          fill(gg, best); m++;
        }
        return m;
      }
      function status() { R.status('Hamle ' + moves + '/' + limit + '<br>Bölüm ' + lvl); }
      function draw() { var cs = S / N; for (var i = 0; i < N * N; i++) { ctx.fillStyle = PAL[g[i]]; ctx.fillRect((i % N) * cs, Math.floor(i / N) * cs, cs + 0.5, cs + 0.5); } ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, cs - 2, cs - 2); }
      function pick(c) {
        if (over || R.overlayOpen() || c === g[0]) return;
        fill(g, c); moves++; R.beep(300 + c * 80, 0.05, 'triangle', 0.03); draw(); status();
        if (region(g).length === N * N) {
          over = true; lvl++; R.store.set('mozaik.lvl', lvl); R.best('mozaik', lvl - 1);
          R.overlay('Boyandı!', moves + ' hamlede<br>Sıradaki bölüm: ' + lvl, [{ label: 'Devam', fn: setup }]);
        } else if (moves >= limit) {
          over = true; R.overlay('Hamle bitti', 'Bu bölüm ' + limit + ' hamlede bitmeliydi.', [{ label: 'Tekrar dene', fn: setup }]);
        }
      }
      R.tap(bar, function (t) { var i = t && t.getAttribute && t.getAttribute('data-i'); if (i !== null && i !== undefined) pick(+i); });
      R.tap(cv.cv, function (t, e) { var tt = e && e.changedTouches ? e.changedTouches[0] : e; if (!tt) return; var r = cv.cv.getBoundingClientRect(), cs = S / N; var x = Math.floor((tt.clientX - r.left) / cs), y = Math.floor((tt.clientY - r.top) / cs); if (x >= 0 && y >= 0 && x < N && y < N) pick(g[y * N + x]); });
      R.keys(function (k) { if (/^[1-6]$/.test(k)) { pick(+k - 1); return true; } return false; });
      setup();
      R.overlay('🟪 Mozaik', 'Sol üst köşeden başlayan bölgeyi bir renge boya; aynı renkteki komşular bölgeye katılır. Tüm tahtayı hamle sınırı içinde tek renge çevir. Bir renge dokunmak yerine tahtadaki bir kareye de dokunabilirsin.', [{ label: 'Bölüm ' + lvl, fn: function () {} }]);
    }
  });

  // ---------------- Patlat (SameGame) ----------------
  R.register({
    id: 'patlat', name: 'Patlat', icon: '💥', color: '#ff7043', desc: 'Grupları patlat, tahtayı temizle', cat: 'bulmaca',
    start: function (stage) {
      var sz = R.size(), COLS_ = 10, ROWS = 12;
      var cs = Math.floor(Math.min((sz.w - 10) / COLS_, (sz.h - 30) / ROWS));
      var W = cs * COLS_, H = cs * ROWS, cv = R.canvas(W, H), ctx = cv.ctx; stage.appendChild(cv.cv);
      var COL = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc'];
      var g, score, sel, anim, pops;
      function reset() {
        g = []; for (var x = 0; x < COLS_; x++) { g.push([]); for (var y = 0; y < ROWS; y++) g[x].push({ c: R.rand(COL.length), oy: 0 }); }
        score = 0; sel = null; pops = []; draw(); status();
      }
      function at(x, y) { return g[x] && g[x][y]; }
      function group(x, y) {
        var c = at(x, y); if (!c) return [];
        var seen = {}, st = [[x, y]], out = []; seen[x + ',' + y] = 1;
        while (st.length) {
          var p = st.pop(); out.push(p);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = p[0] + d[0], ny = p[1] + d[1], q = at(nx, ny); if (q && q.c === c.c && !seen[nx + ',' + ny]) { seen[nx + ',' + ny] = 1; st.push([nx, ny]); } });
        }
        return out;
      }
      function anyMove() { for (var x = 0; x < g.length; x++) for (var y = 0; y < g[x].length; y++) { var c = g[x][y]; if ((at(x + 1, y) && at(x + 1, y).c === c.c) || (at(x, y + 1) && at(x, y + 1).c === c.c)) return true; } return false; }
      function status() { var n = 0; g.forEach(function (col) { n += col.length; }); R.status('Puan ' + score + '<br>Kalan ' + n); }
      function pop(gr) {
        var rm = {}; gr.forEach(function (p) { rm[p[0] + ',' + p[1]] = 1; pops.push({ x: p[0], y: p[1], c: g[p[0]][p[1]].c, t: 0.3 }); });
        for (var x = 0; x < g.length; x++) {
          var keep = [], removedBelow = 0;
          for (var y = 0; y < g[x].length; y++) { if (rm[x + ',' + y]) removedBelow++; else { g[x][y].oy += removedBelow; keep.push(g[x][y]); } }
          g[x] = keep;
        }
        g = g.filter(function (col) { return col.length; });
        score += (gr.length - 2) * (gr.length - 2);
        R.beep(300 + Math.min(gr.length, 20) * 30, 0.08, 'triangle', 0.04);
        status();
        if (!g.length) { score += 1000; return end('Tahta temizlendi! +1000'); }
        if (!anyMove()) { var left = 0; g.forEach(function (col) { left += col.length; }); return end('Hamle kalmadı · ' + left + ' blok'); }
      }
      function end(m) { var best = R.best('patlat', score); R.timeout(function () { R.overlay('Bitti', m + '<br>Puan: <b>' + score + '</b><br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }, 400); }
      function tap(px, py) {
        if (R.overlayOpen()) return;
        var x = Math.floor(px / cs), y = ROWS - 1 - Math.floor(py / cs), gr = group(x, y);
        if (gr.length < 2) { sel = null; return; }
        var same = sel && sel.length === gr.length && sel[0][0] === gr[0][0] && sel[0][1] === gr[0][1];
        if (same || true) { pop(gr); sel = null; }
      }
      function draw(dt) {
        ctx.fillStyle = '#151018'; ctx.fillRect(0, 0, W, H);
        for (var x = 0; x < g.length; x++) for (var y = 0; y < g[x].length; y++) {
          var b = g[x][y]; if (b.oy > 0) b.oy = Math.max(0, b.oy - (dt || 0) * 14);
          var X = x * cs, Y = (ROWS - 1 - y - b.oy) * cs;
          ctx.fillStyle = COL[b.c]; ctx.fillRect(X + 1.5, Y + 1.5, cs - 3, cs - 3);
          ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(X + 3, Y + 3, cs - 6, cs * 0.25);
        }
        pops.forEach(function (p) { p.t -= dt || 0; var k = p.t / 0.3; ctx.globalAlpha = Math.max(0, k); ctx.fillStyle = COL[p.c]; var r = cs * (1.4 - k * 0.4) / 2; ctx.fillRect(p.x * cs + cs / 2 - r, (ROWS - 1 - p.y) * cs + cs / 2 - r, r * 2, r * 2); });
        ctx.globalAlpha = 1; pops = pops.filter(function (p) { return p.t > 0; });
      }
      R.tap(cv.cv, function (t, e) { var tt = e && e.changedTouches ? e.changedTouches[0] : e; if (!tt) return; var r = cv.cv.getBoundingClientRect(); tap(tt.clientX - r.left, tt.clientY - r.top); });
      R.loop(function (dt) { draw(dt); });
      reset();
      R.overlay('💥 Patlat', 'Aynı renkteki en az 2 bitişik bloğa dokun, patlasınlar. Büyük gruplar katlanarak puan verir: (n−2)². Boşalan sütunlar sola kayar. Tahtayı tamamen temizlersen +1000!', [{ label: 'Başla', fn: function () {} }]);
    }
  });
})();
