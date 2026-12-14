// Labirent — her bölümde büyüyen rastgele labirent, süreye karşı
(function () {
  'use strict';
  R.register({
    id: 'labirent', name: 'Labirent', icon: '🌀', color: '#26a69a', desc: 'Büyüyen labirentlerden çık', cat: 'bulmaca',
    bestText: function () { var b = R.best('labirent'); return b ? 'En iyi bölüm: ' + b : 'Sonsuz bölüm'; },
    start: function (stage) {
      var sz = R.size();
      var S = Math.min(sz.w - 10, sz.h - 120, 460);
      var cv = R.canvas(S, S), ctx = cv.ctx;
      stage.appendChild(cv.cv);
      var pad = R.el('div', 'row pad mt');
      var dirs = { '◀': 'left', '▲': 'up', '▼': 'down', '▶': 'right' };
      for (var k in dirs) if (dirs.hasOwnProperty(k)) { (function (lab, d) { var b = R.el('button', 'btn ghost', lab); R.press(b, function () { move(d); }, 110); pad.appendChild(b); })(k, dirs[k]); }
      stage.appendChild(pad);
      var level = R.store.get('labirent.lvl', 1), N, cell, walls, px, py, t, trail, fog;

      function gen(n) {
        // walls[y][x] = bitmask: 1 üst, 2 sağ, 4 alt, 8 sol
        var w = [], seen = [], x, y;
        for (y = 0; y < n; y++) { w.push([]); seen.push([]); for (x = 0; x < n; x++) { w[y].push(15); seen[y].push(false); } }
        var st = [[0, 0]]; seen[0][0] = true;
        var D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
        while (st.length) {
          var c = st[st.length - 1], opts = [];
          for (var i = 0; i < 4; i++) { var nx = c[0] + D[i][0], ny = c[1] + D[i][1]; if (nx >= 0 && ny >= 0 && nx < n && ny < n && !seen[ny][nx]) opts.push(i); }
          if (!opts.length) { st.pop(); continue; }
          var d = D[opts[R.rand(opts.length)]], ax = c[0] + d[0], ay = c[1] + d[1];
          w[c[1]][c[0]] &= ~d[2]; w[ay][ax] &= ~d[3]; seen[ay][ax] = true; st.push([ax, ay]);
        }
        // biraz döngü ekle (daha az çıkmaz)
        for (i = 0; i < n; i++) { x = R.rand(n - 1); y = R.rand(n); w[y][x] &= ~2; w[y][x + 1] &= ~8; }
        return w;
      }
      function setup() {
        N = Math.min(6 + level * 2, 41); cell = S / N; walls = gen(N);
        px = 0; py = 0; t = 0; trail = {}; fog = level >= 8 && level % 2 === 0;
        status(); draw();
      }
      function limit() { return Math.round(N * N * 0.35 + 10); }
      function status() { R.status('Bölüm ' + level + (fog ? ' 🌫️' : '') + '<br>⏱ ' + Math.max(0, Math.ceil(limit() - t))); }
      function move(d) {
        if (R.overlayOpen()) return;
        var m = { up: [0, -1, 1], right: [1, 0, 2], down: [0, 1, 4], left: [-1, 0, 8] }[d];
        // koridor boyunca kayar (kavşağa kadar)
        var steps = 0;
        do {
          if (walls[py][px] & m[2]) break;
          px += m[0]; py += m[1]; trail[px + ',' + py] = 1; steps++;
          if (px === N - 1 && py === N - 1) break;
          var w = walls[py][px], open = 0;
          for (var b = 1; b <= 8; b *= 2) if (!(w & b)) open++;
        } while (open === 2 && !(w & m[2]));
        if (steps) R.beep(300 + steps * 20, 0.03, 'triangle', 0.02);
        draw();
        if (px === N - 1 && py === N - 1) win();
      }
      function win() {
        R.beep(880, 0.2, 'triangle', 0.05);
        R.best('labirent', level);
        level++; R.store.set('labirent.lvl', level);
        R.overlay('Çıktın!', 'Süre: ' + R.fmtTime(t) + '<br>Sıradaki: ' + (6 + level * 2 > 41 ? 41 : 6 + level * 2) + '×' + (6 + level * 2 > 41 ? 41 : 6 + level * 2), [{ label: 'Devam', fn: setup }]);
      }
      function draw() {
        ctx.fillStyle = '#0d1a18'; ctx.fillRect(0, 0, S, S);
        ctx.fillStyle = 'rgba(38,166,154,.25)';
        for (var k in trail) if (trail.hasOwnProperty(k)) { var p = k.split(','); ctx.fillRect(+p[0] * cell + 1, +p[1] * cell + 1, cell - 2, cell - 2); }
        ctx.fillStyle = '#ffca28'; ctx.fillRect((N - 1) * cell + cell * 0.2, (N - 1) * cell + cell * 0.2, cell * 0.6, cell * 0.6);
        ctx.strokeStyle = '#b2dfdb'; ctx.lineWidth = Math.max(1.5, cell / 9); ctx.lineCap = 'round';
        ctx.beginPath();
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
          var w = walls[y][x], X = x * cell, Y = y * cell;
          if (w & 1) { ctx.moveTo(X, Y); ctx.lineTo(X + cell, Y); }
          if (w & 8) { ctx.moveTo(X, Y); ctx.lineTo(X, Y + cell); }
          if (x === N - 1 && (w & 2)) { ctx.moveTo(X + cell, Y); ctx.lineTo(X + cell, Y + cell); }
          if (y === N - 1 && (w & 4)) { ctx.moveTo(X, Y + cell); ctx.lineTo(X + cell, Y + cell); }
        }
        ctx.stroke();
        ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(px * cell + cell / 2, py * cell + cell / 2, cell * 0.32, 0, 7); ctx.fill();
        if (fog) {
          var cx = px * cell + cell / 2, cy = py * cell + cell / 2, r = cell * 3.2;
          ctx.save(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(0, 0, S, S); ctx.arc(cx, cy, r, 0, 7, true); ctx.fill(); ctx.restore();
        }
      }
      R.swipe(cv.cv, move);
      R.keys(function (k) { if (k === 'up' || k === 'down' || k === 'left' || k === 'right') { move(k); return true; } return false; });
      R.interval(function () {
        if (R.overlayOpen()) return;
        t += 0.25; if (Math.floor(t * 4) % 4 === 0) status();
        if (t >= limit()) R.overlay('Süre doldu', 'Bölüm ' + level + ' tekrar oluşturulacak.', [{ label: 'Tekrar', fn: setup }]);
      }, 250);
      setup();
      R.overlay('🌀 Labirent', 'Kaydır ya da okları kullan: top kavşağa kadar kayar. Sarı kareye ulaş. Bölümler büyür, 8. bölümden sonra bazılarında sis çıkar.', [{ label: 'Bölüm ' + level, fn: function () {} }, { label: 'Baştan', ghost: true, fn: function () { level = 1; R.store.set('labirent.lvl', 1); setup(); } }]);
    }
  });
})();
