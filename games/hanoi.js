// Hanoi Kuleleri — diskleri en az hamleyle taşı
(function () {
  'use strict';
  var COLS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#ec407a'];

  R.register({
    id: 'hanoi', name: 'Hanoi Kulesi', icon: '🗼', color: '#fb8c00', desc: 'Diskleri taşı', cat: 'bulmaca',
    bestText: function () { var n = R.store.get('hanoi.n', 3); return n > 3 ? n + ' disk' : ''; },
    start: function (stage) {
      var sz = R.size();
      var N = R.store.get('hanoi.n', 3);
      var W = Math.min(sz.w - 16, 460), H = Math.min(sz.h - 110, 300);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      var row = R.el('div', 'row mt');
      var minus = R.el('button', 'btn sm ghost', '− Disk'), plus = R.el('button', 'btn sm ghost', '+ Disk'), re = R.el('button', 'btn sm', 'Yeniden');
      row.appendChild(minus); row.appendChild(re); row.appendChild(plus);
      stage.appendChild(cv.cv); stage.appendChild(row);
      stage.appendChild(R.el('div', 'muted mt', 'Büyük disk küçüğün üstüne konamaz'));
      var pegs, sel, moves;

      function reset() {
        pegs = [[], [], []];
        for (var i = N; i >= 1; i--) pegs[0].push(i);
        sel = -1; moves = 0; draw();
      }
      function draw() {
        ctx.clearRect(0, 0, W, H);
        var pw = W / 3, base = H - 14, dh = Math.min(26, (H - 50) / N);
        ctx.fillStyle = '#5a4a3e'; ctx.fillRect(6, base, W - 12, 8);
        for (var p = 0; p < 3; p++) {
          var cx = pw * p + pw / 2;
          ctx.fillStyle = p === sel ? '#ffcf6b' : '#5a4a3e';
          ctx.fillRect(cx - 4, base - dh * (N + 1) - 4, 8, dh * (N + 1) + 4);
          for (var k = 0; k < pegs[p].length; k++) {
            var d = pegs[p][k], w = (pw - 14) * (0.3 + 0.7 * d / N);
            var y = base - (k + 1) * dh;
            if (p === sel && k === pegs[p].length - 1) y -= 16;
            ctx.fillStyle = COLS[(d - 1) % COLS.length];
            ctx.fillRect(cx - w / 2, y + 1, w, dh - 2);
            ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(cx - w / 2, y + 1, w, 3);
          }
        }
        R.status('Hamle ' + moves + '<br>En az ' + (Math.pow(2, N) - 1));
      }
      function tapPeg(p) {
        if (R.overlayOpen()) return;
        if (sel < 0) { if (pegs[p].length) sel = p; draw(); return; }
        if (p === sel) { sel = -1; draw(); return; }
        var d = pegs[sel][pegs[sel].length - 1], top = pegs[p][pegs[p].length - 1];
        if (top && top < d) { R.beep(150, 0.08, 'square', 0.03); sel = -1; draw(); return; }
        pegs[p].push(pegs[sel].pop()); sel = -1; moves++;
        R.beep(300 + d * 60, 0.06, 'triangle', 0.04);
        draw();
        if (pegs[2].length === N) {
          var min = Math.pow(2, N) - 1, perfect = moves === min;
          if (N < 8) { N++; R.store.set('hanoi.n', N); }
          R.timeout(function () {
            R.overlay(perfect ? 'Kusursuz! 🏆' : 'Tamamlandı! 🎉', moves + ' hamle · En az ' + min, [{ label: (N) + ' disk ile devam', fn: reset }]);
          }, 300);
        }
      }
      R.tap(cv.cv, function (t, e) {
        var x = (e.changedTouches ? e.changedTouches[0].clientX : e.clientX) - cv.cv.getBoundingClientRect().left;
        tapPeg(Math.max(0, Math.min(2, Math.floor(x / (W / 3)))));
      });
      R.keys(function (k) { if (k === '1' || k === '2' || k === '3') { tapPeg(+k - 1); return true; } return false; });
      minus.addEventListener('click', function () { if (N > 3) { N--; R.store.set('hanoi.n', N); reset(); } }, false);
      plus.addEventListener('click', function () { if (N < 8) { N++; R.store.set('hanoi.n', N); reset(); } }, false);
      re.addEventListener('click', reset, false);
      reset();
    }
  });
})();
