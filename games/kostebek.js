// Köstebek Vur — 30 saniyede en çok köstebeği yakala
(function () {
  'use strict';
  var TIME = 30;

  R.register({
    id: 'kostebek', name: 'Köstebek', icon: '🐹', color: '#a1887f', desc: 'Hızlı ol, vur!',
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 20, sz.h - 60, 420) / 3);
      var box = R.el('div', 'gridbox mole');
      box.style.width = box.style.height = cs * 3 + 'px';
      var holes = [];
      for (var i = 0; i < 9; i++) {
        var e = R.el('div', 'cell');
        e.setAttribute('data-i', i);
        e.style.width = e.style.height = (cs - 14) + 'px';
        e.style.fontSize = Math.round(cs * 0.5) + 'px';
        R.setTransform(e, (i % 3) * cs + 7, Math.floor(i / 3) * cs + 7);
        box.appendChild(e);
        holes.push({ el: e, kind: null, until: 0 });
      }
      stage.appendChild(box);
      stage.appendChild(R.el('div', 'muted mt', '🐹 +1 · ⭐ +3 · 💣 −3'));

      var score, left, playing, nextSpawn;

      function status() { R.status('Skor ' + score + '<br>⏱ ' + Math.ceil(left)); }
      function reset() {
        score = 0; left = TIME; playing = true; nextSpawn = 0;
        holes.forEach(function (h) { h.kind = null; h.el.innerHTML = ''; });
        status();
      }
      function spawn(now) {
        var free = holes.filter(function (h) { return !h.kind; });
        if (!free.length) return;
        var h = free[R.rand(free.length)];
        var r = Math.random();
        h.kind = r < 0.1 ? 'star' : r < 0.22 ? 'bomb' : 'mole';
        var progress = 1 - left / TIME;
        h.until = now + (h.kind === 'star' ? 650 : 1100 - progress * 500);
        h.el.innerHTML = '<span>' + (h.kind === 'star' ? '⭐' : h.kind === 'bomb' ? '💣' : '🐹') + '</span>';
      }
      function hit(i) {
        if (!playing || R.overlayOpen()) return;
        var h = holes[i];
        if (!h.kind) return;
        if (h.kind === 'mole') { score += 1; R.beep(700, 0.06, 'square', 0.04); }
        else if (h.kind === 'star') { score += 3; R.beep(1100, 0.12, 'triangle', 0.05); }
        else { score = Math.max(0, score - 3); R.beep(120, 0.25, 'sawtooth', 0.06); }
        h.kind = null; h.el.innerHTML = '';
        status();
      }
      function end() {
        playing = false;
        holes.forEach(function (h) { h.kind = null; h.el.innerHTML = ''; });
        var best = R.best('kostebek', score);
        R.overlay('Süre doldu!', 'Skor: <b>' + score + '</b> · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]);
      }

      R.tap(box, function (t) {
        while (t && t !== box && !t.getAttribute('data-i')) t = t.parentNode;
        if (t && t !== box) hit(+t.getAttribute('data-i'));
      });
      R.loop(function (dt) {
        if (!playing || R.overlayOpen()) return;
        var now = Date.now();
        left -= dt;
        if (left <= 0) { left = 0; status(); end(); return; }
        holes.forEach(function (h) { if (h.kind && now > h.until) { h.kind = null; h.el.innerHTML = ''; } });
        if (now >= nextSpawn) {
          spawn(now);
          var progress = 1 - left / TIME;
          nextSpawn = now + 650 - progress * 350 + Math.random() * 200;
        }
        status();
      });

      reset();
      playing = false;
      R.overlay('🐹 Köstebek Vur', '30 saniyen var. Köstebeklere ve yıldızlara dokun, bombalardan uzak dur!',
        [{ label: 'Başla', fn: reset }]);
    }
  });
})();
