// Boru Ustası — boruları döndür, suyu kaynaktan bütün evlere ulaştır
(function () {
  'use strict';
  // kenar bitleri: 1 yukarı, 2 sağ, 4 aşağı, 8 sol
  function rot(m) { return ((m << 1) | (m >> 3)) & 15; }
  var DX = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0] }, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };

  R.register({
    id: 'boru', name: 'Boru Ustası', icon: '🚰', color: '#29b6f6', desc: 'Suyu evlere ulaştır', cat: 'bulmaca',
    bestText: function () { var l = R.store.get('boru.level', 1); return 'Bölüm ' + l; },
    start: function (stage) {
      var sz = R.size();
      var level = R.store.get('boru.level', 1), N, cells, src, moves, cs, cv, ctx, wet, done;
      var holder = R.el('div'), info = R.el('div', 'muted mt', 'Borulara dokunarak döndür');
      stage.appendChild(holder); stage.appendChild(info);

      function gen() {
        N = Math.min(4 + Math.floor(level / 3), 9);
        // rastgele kapsayan ağaç: tüm hücreler bağlı, tek çözüm yapısı
        cells = []; for (var i = 0; i < N * N; i++) cells.push({ m: 0, house: false });
        src = Math.floor(N / 2) * N + Math.floor(N / 2);
        var seen = {}, st = [src]; seen[src] = 1;
        while (st.length) {
          var c = st[st.length - 1], x = c % N, y = Math.floor(c / N), opts = [];
          [1, 2, 4, 8].forEach(function (d) { var nx = x + DX[d][0], ny = y + DX[d][1]; if (nx >= 0 && ny >= 0 && nx < N && ny < N && !seen[ny * N + nx]) opts.push(d); });
          if (!opts.length) { st.pop(); continue; }
          var d = opts[R.rand(opts.length)], n = (y + DX[d][1]) * N + x + DX[d][0];
          cells[c].m |= d; cells[n].m |= OPP[d]; seen[n] = 1;
          if (Math.random() < 0.3) st.push(n); else st.push(n);
        }
        cells.forEach(function (cl, k) {
          var b = cl.m, cnt = (b & 1) + (b >> 1 & 1) + (b >> 2 & 1) + (b >> 3 & 1);
          if (cnt === 1 && k !== src) cl.house = true;
          var r = R.rand(4); for (var j = 0; j < r; j++) cl.m = rot(cl.m);
        });
        moves = 0; done = false;
        cs = Math.floor(Math.min(sz.w - 16, sz.h - 90, 460) / N);
        holder.innerHTML = '';
        var c2 = R.canvas(cs * N, cs * N); cv = c2.cv; ctx = c2.ctx; holder.appendChild(cv);
        R.tap(cv, function (t, e) {
          var q = e.changedTouches ? e.changedTouches[0] : e, r = cv.getBoundingClientRect();
          var x2 = Math.floor((q.clientX - r.left) / cs), y2 = Math.floor((q.clientY - r.top) / cs);
          if (x2 >= 0 && y2 >= 0 && x2 < N && y2 < N) turn(y2 * N + x2);
        });
        flow(); draw();
      }
      function flow() {
        wet = {}; var q = [src]; wet[src] = 1;
        while (q.length) {
          var c = q.shift(), x = c % N, y = Math.floor(c / N);
          [1, 2, 4, 8].forEach(function (d) {
            if (!(cells[c].m & d)) return;
            var nx = x + DX[d][0], ny = y + DX[d][1], n = ny * N + nx;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N || wet[n]) return;
            if (cells[n].m & OPP[d]) { wet[n] = 1; q.push(n); }
          });
        }
      }
      function turn(i) {
        if (done || R.overlayOpen()) return;
        cells[i].m = rot(cells[i].m); moves++;
        R.beep(400 + (moves % 4) * 40, 0.03, 'triangle', 0.02);
        flow(); draw();
        var all = cells.every(function (c, k) { return !c.house || wet[k]; });
        var total = 0; for (var k in wet) if (wet.hasOwnProperty(k)) total++;
        if (all && total === N * N) {
          done = true; R.beep(880, 0.3, 'triangle', 0.06);
          level++; R.store.set('boru.level', level);
          R.timeout(function () { R.overlay('Su her yere ulaştı! 💧', moves + ' dokunuş', [{ label: 'Bölüm ' + level, fn: gen }]); }, 400);
        }
      }
      function draw() {
        ctx.fillStyle = '#14110f'; ctx.fillRect(0, 0, cs * N, cs * N);
        var houses = 0, wh = 0;
        cells.forEach(function (c, i) {
          var x = (i % N) * cs, y = Math.floor(i / N) * cs, cx = x + cs / 2, cy = y + cs / 2, w = wet[i];
          ctx.fillStyle = '#221d19'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          ctx.strokeStyle = w ? '#29b6f6' : '#6b5e53'; ctx.lineWidth = cs * 0.2; ctx.lineCap = 'round';
          ctx.beginPath();
          [1, 2, 4, 8].forEach(function (d) { if (c.m & d) { ctx.moveTo(cx, cy); ctx.lineTo(cx + DX[d][0] * cs / 2, cy + DX[d][1] * cs / 2); } });
          ctx.stroke();
          if (i === src) { ctx.fillStyle = '#0277bd'; ctx.beginPath(); ctx.arc(cx, cy, cs * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = Math.round(cs * 0.32) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💧', cx, cy); }
          if (c.house) { houses++; if (w) wh++; ctx.font = Math.round(cs * 0.45) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(w ? '🏠' : '🏚️', cx, cy); }
        });
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        R.status('Bölüm ' + level + '<br>🏠 ' + wh + '/' + houses);
      }
      gen();
    }
  });
})();
