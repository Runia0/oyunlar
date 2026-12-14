// Nonogram — sayı ipuçlarıyla gizli resmi boya
(function () {
  'use strict';
  var SIZES = [5, 8, 10];

  function clues(line) {
    var out = [], run = 0;
    for (var i = 0; i < line.length; i++) {
      if (line[i] === 1) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out.length ? out : [0];
  }

  R.register({
    id: 'nonogram', name: 'Nonogram', icon: '🖼️', color: '#4dd0e1', desc: 'İpuçlarıyla resmi boya', cat: 'bulmaca',
    bestText: function () { var n = R.store.get('nonogram.solved', 0); return n ? 'Çözülen: ' + n : ''; },
    start: function (stage) {
      var sz = R.size();
      var N = R.store.get('nonogram.n', 5);
      var sol, grid, rowC, colC, mode = 1, t0, timer = 0, playing;
      var top = R.el('div', 'row mb');
      var sizeBtns = SIZES.map(function (n) {
        var b = R.el('button', 'btn sm ghost', n + '×' + n);
        b.addEventListener('click', function () { N = n; R.store.set('nonogram.n', n); newPuzzle(); }, false);
        top.appendChild(b);
        return { n: n, b: b };
      });
      var holder = R.el('div');
      var bottom = R.el('div', 'row mt');
      var modeBtn = R.el('button', 'btn ghost', '■ Boya');
      var newBtn = R.el('button', 'btn', 'Yeni');
      bottom.appendChild(modeBtn); bottom.appendChild(newBtn);
      stage.appendChild(top); stage.appendChild(holder); stage.appendChild(bottom);

      var cv, ctx, cs, off, W;

      function newPuzzle() {
        sizeBtns.forEach(function (s) { s.b.className = 'btn sm ' + (s.n === N ? 'on' : 'ghost'); });
        sol = []; grid = [];
        var filled = 0;
        for (var i = 0; i < N * N; i++) { var v = Math.random() < 0.58 ? 1 : 0; sol.push(v); grid.push(0); filled += v; }
        if (filled < N) return newPuzzle();
        rowC = []; colC = [];
        for (var r = 0; r < N; r++) rowC.push(clues(sol.slice(r * N, r * N + N)));
        for (var c = 0; c < N; c++) { var col = []; for (r = 0; r < N; r++) col.push(sol[r * N + c]); colC.push(clues(col)); }
        var maxR = 0, maxC = 0;
        rowC.forEach(function (x) { maxR = Math.max(maxR, x.length); });
        colC.forEach(function (x) { maxC = Math.max(maxC, x.length); });
        var avail = Math.min(sz.w - 16, sz.h - 120);
        cs = Math.floor(avail / (N + Math.max(maxR, maxC) * 0.62));
        off = { x: Math.ceil(maxR * cs * 0.62) + 4, y: Math.ceil(maxC * cs * 0.62) + 4 };
        W = { w: off.x + cs * N + 2, h: off.y + cs * N + 2 };
        holder.innerHTML = '';
        var c2 = R.canvas(W.w, W.h);
        cv = c2.cv; ctx = c2.ctx;
        cv.style.touchAction = 'none';
        holder.appendChild(cv);
        bindCanvas();
        timer = 0; t0 = Date.now(); playing = true;
        draw();
      }
      function lineState(arr) { return clues(arr.map(function (v) { return v === 1 ? 1 : 0; })).join(','); }
      function draw() {
        ctx.clearRect(0, 0, W.w, W.h);
        var fs = Math.max(9, Math.round(cs * 0.45));
        ctx.font = 'bold ' + fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var r, c, i;
        for (r = 0; r < N; r++) {
          var ok = lineState(grid.slice(r * N, r * N + N)) === rowC[r].join(',');
          ctx.fillStyle = ok ? '#58d68d' : '#d8ccc0';
          for (i = 0; i < rowC[r].length; i++) {
            ctx.fillText(String(rowC[r][i]), off.x - (rowC[r].length - i - 0.5) * cs * 0.62, off.y + r * cs + cs / 2);
          }
        }
        for (c = 0; c < N; c++) {
          var col = []; for (r = 0; r < N; r++) col.push(grid[r * N + c]);
          var ok2 = lineState(col) === colC[c].join(',');
          ctx.fillStyle = ok2 ? '#58d68d' : '#d8ccc0';
          for (i = 0; i < colC[c].length; i++) {
            ctx.fillText(String(colC[c][i]), off.x + c * cs + cs / 2, off.y - (colC[c].length - i - 0.5) * cs * 0.62);
          }
        }
        for (i = 0; i < N * N; i++) {
          var x = off.x + (i % N) * cs, y = off.y + Math.floor(i / N) * cs;
          ctx.fillStyle = grid[i] === 1 ? '#4dd0e1' : '#221d19';
          ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          if (grid[i] === 2) {
            ctx.strokeStyle = '#7a6d62'; ctx.lineWidth = 2; ctx.beginPath();
            ctx.moveTo(x + cs * 0.28, y + cs * 0.28); ctx.lineTo(x + cs * 0.72, y + cs * 0.72);
            ctx.moveTo(x + cs * 0.72, y + cs * 0.28); ctx.lineTo(x + cs * 0.28, y + cs * 0.72); ctx.stroke();
          }
        }
        ctx.strokeStyle = '#8a7a6c'; ctx.lineWidth = 2;
        for (i = 0; i <= N; i += 5) {
          ctx.beginPath(); ctx.moveTo(off.x + i * cs, off.y); ctx.lineTo(off.x + i * cs, off.y + N * cs); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(off.x, off.y + i * cs); ctx.lineTo(off.x + N * cs, off.y + i * cs); ctx.stroke();
        }
        R.status(N + '×' + N + '<br>⏱ ' + R.fmtTime(timer));
      }
      function check() {
        for (var r = 0; r < N; r++) if (lineState(grid.slice(r * N, r * N + N)) !== rowC[r].join(',')) return;
        for (var c = 0; c < N; c++) { var col = []; for (r = 0; r < N; r++) col.push(grid[r * N + c]); if (lineState(col) !== colC[c].join(',')) return; }
        playing = false;
        R.store.set('nonogram.solved', R.store.get('nonogram.solved', 0) + 1);
        var best = R.best('nonogram.' + N, Math.round(timer), true);
        R.beep(880, 0.3, 'triangle', 0.06);
        R.timeout(function () {
          R.overlay('Çözdün! 🎉', N + '×' + N + ' · ' + R.fmtTime(timer) + '<br>En iyi: ' + R.fmtTime(best), [{ label: 'Yeni Resim', fn: newPuzzle }]);
        }, 300);
      }
      var paint = null, last = -1;
      function cellAt(clientX, clientY) {
        var rect = cv.getBoundingClientRect();
        var x = clientX - rect.left - off.x, y = clientY - rect.top - off.y;
        if (x < 0 || y < 0 || x >= N * cs || y >= N * cs) return -1;
        return Math.floor(y / cs) * N + Math.floor(x / cs);
      }
      function apply(i) {
        if (i < 0 || i === last || !playing) return;
        last = i;
        if (paint === null) paint = grid[i] === mode ? 0 : mode;
        grid[i] = paint;
        R.beep(paint ? 520 : 380, 0.03, 'triangle', 0.02);
        draw();
      }
      function bindCanvas() {
        cv.addEventListener('touchstart', function (e) { e.preventDefault(); paint = null; last = -1; apply(cellAt(e.touches[0].clientX, e.touches[0].clientY)); }, false);
        cv.addEventListener('touchmove', function (e) { e.preventDefault(); apply(cellAt(e.touches[0].clientX, e.touches[0].clientY)); }, false);
        cv.addEventListener('touchend', function (e) { e.preventDefault(); paint = null; check(); }, false);
        var down = false;
        cv.addEventListener('mousedown', function (e) { down = true; paint = null; last = -1; apply(cellAt(e.clientX, e.clientY)); }, false);
        cv.addEventListener('mousemove', function (e) { if (down) apply(cellAt(e.clientX, e.clientY)); }, false);
        cv.addEventListener('mouseup', function () { down = false; paint = null; check(); }, false);
      }
      modeBtn.addEventListener('click', function () {
        mode = mode === 1 ? 2 : 1;
        modeBtn.innerHTML = mode === 1 ? '■ Boya' : '✕ İşaretle';
        modeBtn.className = 'btn ' + (mode === 2 ? 'on' : 'ghost');
      }, false);
      newBtn.addEventListener('click', newPuzzle, false);
      R.interval(function () { if (playing && !R.overlayOpen()) { timer = (Date.now() - t0) / 1000; R.status(N + '×' + N + '<br>⏱ ' + R.fmtTime(timer)); } }, 500);
      newPuzzle();
      if (!R.store.get('nonogram.seen', false)) {
        R.store.set('nonogram.seen', true);
        R.overlay('🖼️ Nonogram', 'Satır ve sütunlardaki sayılar, o hatta yan yana kaç kare boyanacağını söyler. Örneğin "2 1" = 2 kare, boşluk, 1 kare. Parmağını sürükleyerek boyayabilirsin.', [{ label: 'Anladım' }]);
      }
    }
  });
})();
