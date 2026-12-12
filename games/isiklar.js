// Işıklar — tüm ışıkları söndür (Lights Out)
(function () {
  'use strict';
  var N = 5;

  R.register({
    id: 'isiklar', name: 'Işıklar', icon: '💡', color: '#ffcf6b', desc: 'Hepsini söndür',
    bestText: function () {
      var l = R.store.get('isiklar.level', 1);
      return l > 1 ? 'Seviye ' + l : '';
    },
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 24, sz.h - 110, 400) / N);
      var box = R.el('div', 'gridbox lights');
      box.style.width = box.style.height = cs * N + 'px';
      var els = [];
      for (var i = 0; i < N * N; i++) {
        var e = R.el('div', 'cell');
        e.setAttribute('data-i', i);
        e.style.width = e.style.height = (cs - 6) + 'px';
        R.setTransform(e, (i % N) * cs + 3, Math.floor(i / N) * cs + 3);
        box.appendChild(e);
        els.push(e);
      }
      var row = R.el('div', 'row mt');
      var resetBtn = R.el('button', 'btn ghost', '↺ Baştan');
      row.appendChild(resetBtn);
      stage.appendChild(box);
      stage.appendChild(row);
      stage.appendChild(R.el('div', 'muted mt', 'Dokunduğun ışık ve 4 komşusu yer değiştirir'));

      var level = R.store.get('isiklar.level', 1), on, start, moves;

      function toggle(arr, i) {
        var r = Math.floor(i / N), c = i % N;
        [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var rr = r + d[0], cc = c + d[1];
          if (rr >= 0 && rr < N && cc >= 0 && cc < N) arr[rr * N + cc] = !arr[rr * N + cc];
        });
      }
      function gen() {
        // çözümlü bulmaca: kapalı tahtaya rastgele basışlar uygula
        var a = []; for (var k = 0; k < N * N; k++) a.push(false);
        var presses = Math.min(3 + level, 14), used = [];
        while (used.length < presses) {
          var p = R.rand(N * N);
          if (used.indexOf(p) < 0) { used.push(p); toggle(a, p); }
        }
        if (a.indexOf(true) < 0) return gen();
        return a;
      }
      function newPuzzle() { start = gen(); restart(); }
      function restart() { on = start.slice(); moves = 0; render(); }
      function render() {
        for (var k = 0; k < N * N; k++) els[k].className = 'cell' + (on[k] ? ' on' : '');
        R.status('Seviye ' + level + '<br>Hamle ' + moves);
      }
      function press(i) {
        if (R.overlayOpen()) return;
        toggle(on, i); moves++;
        R.beep(on[i] ? 660 : 440, 0.05, 'triangle', 0.04);
        render();
        if (on.indexOf(true) < 0) {
          level++;
          R.store.set('isiklar.level', level);
          R.beep(880, 0.3, 'triangle', 0.06);
          R.timeout(function () {
            R.overlay('Karanlık! 🌑', '<b>' + moves + '</b> hamlede söndürdün.', [{ label: 'Seviye ' + level, fn: newPuzzle }]);
          }, 300);
        }
      }

      R.tap(box, function (t) {
        var v = t && t.getAttribute && t.getAttribute('data-i');
        if (v !== null && v !== undefined) press(+v);
      });
      resetBtn.addEventListener('click', restart, false);
      newPuzzle();
    }
  });
})();
