// Kaydırmaca — 15 bulmacası
(function () {
  'use strict';

  R.register({
    id: 'kaydirmaca', name: 'Kaydırmaca', icon: '🧩', color: '#f2b179', desc: 'Sayıları sıraya diz',
    bestText: function () {
      var b = R.best('kaydirmaca.4');
      return b === null ? '' : 'En az ' + b + ' hamle';
    },
    start: function (stage) {
      var sz = R.size();
      var N = R.store.get('kaydirmaca.n', 4);
      var tiles, empty, moves, t0, timer, playing, els, cs;

      var top = R.el('div', 'row mb');
      var sizes = [3, 4, 5].map(function (n) {
        var b = R.el('button', 'btn sm ghost', n + '×' + n);
        b.addEventListener('click', function () { N = n; R.store.set('kaydirmaca.n', n); build(); }, false);
        top.appendChild(b);
        return { n: n, b: b };
      });
      var box = R.el('div', 'gridbox slide');
      var newBtn = R.el('button', 'btn mt', 'Karıştır');
      stage.appendChild(top); stage.appendChild(box); stage.appendChild(newBtn);

      function build() {
        sizes.forEach(function (s) { s.b.className = 'btn sm ' + (s.n === N ? 'on' : 'ghost'); });
        cs = Math.floor(Math.min(sz.w - 24, sz.h - 120, 400) / N);
        box.style.width = box.style.height = cs * N + 6 + 'px';
        box.innerHTML = ''; els = {};
        tiles = [];
        for (var i = 0; i < N * N - 1; i++) tiles.push(i + 1);
        tiles.push(0);
        empty = N * N - 1;
        // geçerli hamlelerle karıştır (her zaman çözülebilir)
        var last = -1;
        for (var k = 0; k < N * N * 25; k++) {
          var opts = nbs(empty).filter(function (x) { return x !== last; });
          var pick = opts[R.rand(opts.length)];
          tiles[empty] = tiles[pick]; tiles[pick] = 0; last = empty; empty = pick;
        }
        for (i = 0; i < tiles.length; i++) {
          if (!tiles[i]) continue;
          var e = R.el('div', 'cell', String(tiles[i]));
          e.setAttribute('data-v', tiles[i]);
          e.style.width = e.style.height = (cs - 6) + 'px';
          e.style.fontSize = Math.round(cs * 0.4) + 'px';
          box.appendChild(e);
          els[tiles[i]] = e;
        }
        moves = 0; timer = 0; t0 = 0; playing = true;
        render(); status();
      }
      function nbs(i) {
        var r = Math.floor(i / N), c = i % N, out = [];
        if (r > 0) out.push(i - N);
        if (r < N - 1) out.push(i + N);
        if (c > 0) out.push(i - 1);
        if (c < N - 1) out.push(i + 1);
        return out;
      }
      function render() {
        for (var i = 0; i < tiles.length; i++) {
          var v = tiles[i];
          if (!v) continue;
          R.setTransform(els[v], 6 + (i % N) * cs, 6 + Math.floor(i / N) * cs);
          els[v].className = 'cell' + (v === i + 1 ? ' ok' : '');
        }
      }
      function status() { R.status('Hamle ' + moves + '<br>⏱ ' + R.fmtTime(timer)); }
      function tapTile(v) {
        if (!playing) return;
        var i = tiles.indexOf(v);
        var r = Math.floor(i / N), c = i % N, er = Math.floor(empty / N), ec = empty % N;
        if (r !== er && c !== ec) return;
        // aynı satır/sütundaki tüm taşları boşluğa doğru kaydır
        var step = r === er ? (c < ec ? -1 : 1) : (r < er ? -N : N);
        while (empty !== i) {
          var from = empty + step;
          tiles[empty] = tiles[from]; tiles[from] = 0; empty = from;
          moves++;
        }
        if (!t0) t0 = Date.now();
        R.beep(500, 0.04, 'triangle', 0.03);
        render(); status(); check();
      }
      function check() {
        for (var i = 0; i < tiles.length - 1; i++) if (tiles[i] !== i + 1) return;
        playing = false;
        var best = R.best('kaydirmaca.' + N, moves, true);
        R.beep(880, 0.3, 'triangle', 0.06);
        R.timeout(function () {
          R.overlay('Çözdün! 🎉', N + '×' + N + ' · <b>' + moves + '</b> hamle · ' + R.fmtTime(timer) + '<br>En iyi: ' + best + ' hamle',
            [{ label: 'Tekrar', fn: build }]);
        }, 300);
      }
      function slideDir(d) {
        // kaydırma yönü: boşluğun tersindeki taşı boşluğa it
        var er = Math.floor(empty / N), ec = empty % N, t = -1;
        if (d === 'left' && ec < N - 1) t = empty + 1;
        if (d === 'right' && ec > 0) t = empty - 1;
        if (d === 'up' && er < N - 1) t = empty + N;
        if (d === 'down' && er > 0) t = empty - N;
        if (t >= 0) tapTile(tiles[t]);
      }

      R.tap(box, function (t) {
        var v = t && t.getAttribute && t.getAttribute('data-v');
        if (v) tapTile(+v);
      });
      R.keys(function (k) {
        if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { slideDir(k); return true; }
        return false;
      });
      newBtn.addEventListener('click', build, false);
      R.interval(function () { if (playing && t0) { timer = (Date.now() - t0) / 1000; status(); } }, 500);
      build();
    }
  });
})();
