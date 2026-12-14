// Yolu Geç — tavuğu arabalardan ve nehirden geçir (Frogger tarzı)
(function () {
  'use strict';

  R.register({
    id: 'yolugec', name: 'Yolu Geç', icon: '🐔', color: '#ffca28', desc: 'Arabalardan kaç', cat: 'aksiyon',
    start: function (stage) {
      var sz = R.size();
      var COLS = 9, ROWSV = 11;
      var cs = Math.floor(Math.min((sz.w - 10) / COLS, (sz.h - 20) / ROWSV));
      var W = cs * COLS, H = cs * ROWSV;
      var cv = R.canvas(W, H), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var lanes, pl, best, score, playing, camRow, hop;

      function lane(row) {
        if (lanes[row]) return lanes[row];
        var r = Math.random(), diff = Math.min(row / 120, 1), L;
        if (row < 2) L = { t: 'grass', trees: [] };
        else if (r < 0.45) L = { t: 'road', dir: Math.random() < 0.5 ? -1 : 1, sp: (1.2 + Math.random() * 1.6 + diff * 2) * cs, items: [] };
        else if (r < 0.7) L = { t: 'river', dir: Math.random() < 0.5 ? -1 : 1, sp: (0.8 + Math.random() * 1.2 + diff) * cs, items: [] };
        else L = { t: 'grass', trees: [] };
        if (L.t === 'grass') { for (var c = 0; c < COLS; c++) if (row > 1 && c !== 4 && Math.random() < 0.18) L.trees.push(c); }
        else {
          var x = Math.random() * W, n = L.t === 'road' ? 2 + R.rand(2) : 2 + R.rand(2);
          for (var k = 0; k < n; k++) {
            var len = L.t === 'road' ? (Math.random() < 0.25 ? 2 : 1) : 2 + R.rand(2);
            L.items.push({ x: x, len: len, col: ['#ef5350', '#42a5f5', '#ab47bc', '#ffa726'][R.rand(4)] });
            x += (len + 2 + Math.random() * 3) * cs;
          }
        }
        lanes[row] = L; return L;
      }
      function reset() { lanes = {}; pl = { c: 4, r: 0, x: 4 * cs }; score = 0; camRow = 0; hop = 0; playing = true; status(); }
      function status() { R.status('Skor ' + score + '<br>En iyi ' + (R.best('yolugec') || 0)); }
      function move(d) {
        if (!playing || R.overlayOpen()) return;
        var nc = pl.c, nr = pl.r;
        if (d === 'up') nr++; else if (d === 'down') nr = Math.max(0, nr - 1); else if (d === 'left') nc--; else if (d === 'right') nc++;
        if (nc < 0 || nc >= COLS) return;
        var L = lane(nr);
        if (L.t === 'grass' && L.trees.indexOf(nc) >= 0) return;
        pl.c = nc; pl.r = nr; pl.x = nc * cs; hop = 1;
        if (nr > score) { score = nr; status(); }
        R.beep(500 + (nr % 5) * 40, 0.04, 'square', 0.02);
      }
      function die(msg) {
        if (!playing) return;
        playing = false;
        R.beep(130, 0.35, 'sawtooth', 0.06);
        var b = R.best('yolugec', score);
        R.timeout(function () { R.overlay(msg, 'Skor: <b>' + score + '</b> · En iyi: ' + b, [{ label: 'Tekrar', fn: reset }]); }, 500);
      }
      function wrapX(x, len) { var span = W + len * cs + cs * 4; while (x > W + cs * 2) x -= span; while (x < -len * cs - cs * 2) x += span; return x; }
      function update(dt) {
        hop = Math.max(0, hop - dt * 6);
        var target = Math.max(0, pl.r - 3);
        camRow += (target - camRow) * Math.min(1, dt * 5);
        for (var r = Math.floor(camRow) - 1; r < camRow + ROWSV + 1; r++) {
          if (r < 0) continue;
          var L = lane(r);
          if (L.items) L.items.forEach(function (it) { it.x = wrapX(it.x + L.dir * L.sp * dt, it.len); });
        }
        if (!playing) return;
        var cur = lane(pl.r);
        var px = pl.x + cs / 2;
        if (cur.t === 'road') {
          cur.items.forEach(function (it) { if (px > it.x + 4 && px < it.x + it.len * cs - 4) die('Ezildin! 🚗'); });
        } else if (cur.t === 'river') {
          var on = null;
          cur.items.forEach(function (it) { if (px > it.x && px < it.x + it.len * cs) on = it; });
          if (!on) { die('Suya düştün! 🌊'); return; }
          pl.x += cur.dir * cur.sp * dt;
          pl.c = Math.round(pl.x / cs);
          if (pl.x < -cs * 0.5 || pl.x > W - cs * 0.5) die('Akıntıya kapıldın!');
        }
        if (camRow > pl.r + 0.5) die('Çok yavaş kaldın!');
      }
      function draw() {
        for (var i = -1; i <= ROWSV; i++) {
          var r = Math.floor(camRow) + i;
          if (r < 0) continue;
          var L = lane(r), y = H - (r - camRow + 1) * cs;
          ctx.fillStyle = L.t === 'road' ? '#424242' : L.t === 'river' ? '#1e88e5' : (r % 2 ? '#7cb342' : '#8bc34a');
          ctx.fillRect(0, y, W, cs + 1);
          if (L.t === 'road') { ctx.fillStyle = 'rgba(255,255,255,.25)'; for (var x = 0; x < W; x += cs) ctx.fillRect(x + cs * 0.3, y + cs / 2 - 1, cs * 0.4, 2); }
          if (L.t === 'grass') L.trees.forEach(function (c) {
            ctx.fillStyle = '#5d4037'; ctx.fillRect(c * cs + cs * 0.4, y + cs * 0.6, cs * 0.2, cs * 0.35);
            ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(c * cs + cs / 2, y + cs * 0.42, cs * 0.34, 0, Math.PI * 2); ctx.fill();
          });
          if (L.items) L.items.forEach(function (it) {
            if (L.t === 'road') {
              ctx.fillStyle = it.col; ctx.fillRect(it.x + 2, y + cs * 0.18, it.len * cs - 4, cs * 0.64);
              ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(it.x + (L.dir > 0 ? it.len * cs - cs * 0.35 : cs * 0.1), y + cs * 0.26, cs * 0.25, cs * 0.48);
            } else {
              ctx.fillStyle = '#8d6e63'; ctx.fillRect(it.x + 2, y + cs * 0.15, it.len * cs - 4, cs * 0.7);
              ctx.fillStyle = '#a1887f'; ctx.fillRect(it.x + 2, y + cs * 0.25, it.len * cs - 4, cs * 0.1);
            }
          });
        }
        // tavuk
        var py = H - (pl.r - camRow + 1) * cs - hop * cs * 0.25;
        var cx = pl.x + cs / 2, cy = py + cs / 2;
        ctx.fillStyle = '#fafafa'; ctx.fillRect(cx - cs * 0.28, cy - cs * 0.22, cs * 0.56, cs * 0.5);
        ctx.fillStyle = '#e53935'; ctx.fillRect(cx - cs * 0.08, cy - cs * 0.34, cs * 0.16, cs * 0.12);
        ctx.fillStyle = '#ffa000'; ctx.fillRect(cx - cs * 0.06, cy - cs * 0.06, cs * 0.12, cs * 0.1);
        ctx.fillStyle = '#000'; ctx.fillRect(cx - cs * 0.16, cy - cs * 0.14, cs * 0.07, cs * 0.07); ctx.fillRect(cx + cs * 0.09, cy - cs * 0.14, cs * 0.07, cs * 0.07);
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(String(score), 10, 28);
      }
      R.swipe(stage, move, function () { move('up'); });
      R.keys(function (k) { if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { move(k); return true; } return false; });
      R.loop(function (dt) { if (!R.overlayOpen()) update(dt); draw(); });
      reset(); playing = false;
      R.overlay('🐔 Yolu Geç', 'Dokun: ileri · Kaydır: sağa/sola/geri. Arabalardan kaç, nehirde kütüklerin üstünde kal. Çok oyalanırsan ekran seni yakalar!', [{ label: 'Başla', fn: reset }]);
    }
  });
})();
