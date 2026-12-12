// Renk Sırası — yanan renklerin sırasını hatırla (Simon)
(function () {
  'use strict';
  var PADS = [
    { col: '#3fa34d', f: 330 }, { col: '#e53935', f: 262 },
    { col: '#fdd835', f: 392 }, { col: '#1e88e5', f: 196 }
  ];

  R.register({
    id: 'renk', name: 'Renk Sırası', icon: '🟢', color: '#3fa34d', desc: 'Sırayı tekrar et',
    start: function (stage) {
      var sz = R.size();
      var cs = Math.floor(Math.min(sz.w - 30, sz.h - 80, 380) / 2);
      var box = R.el('div', 'gridbox simon');
      box.style.width = box.style.height = cs * 2 + 'px';
      var els = PADS.map(function (p, i) {
        var e = R.el('div', 'cell');
        e.setAttribute('data-i', i);
        e.style.background = p.col;
        e.style.width = e.style.height = (cs - 12) + 'px';
        R.setTransform(e, (i % 2) * cs + 6, Math.floor(i / 2) * cs + 6);
        box.appendChild(e);
        return e;
      });
      var info = R.el('div', 'muted mt', '');
      info.style.fontSize = '16px';
      stage.appendChild(box); stage.appendChild(info);

      var seq, pos, listening;

      function status() { R.status('Tur ' + (seq ? seq.length : 0) + '<br>En iyi ' + (R.best('renk') || 0)); }
      function light(i, ms) {
        els[i].className = 'cell lit';
        R.beep(PADS[i].f, ms / 1000, 'sine', 0.09);
        R.timeout(function () { els[i].className = 'cell'; }, ms);
      }
      function playSeq() {
        listening = false;
        info.innerHTML = 'İzle…';
        var speed = Math.max(220, 520 - seq.length * 18);
        seq.forEach(function (p, k) {
          R.timeout(function () { light(p, speed * 0.75); }, 600 + k * speed);
        });
        R.timeout(function () { listening = true; pos = 0; info.innerHTML = 'Senin sıran!'; }, 600 + seq.length * speed);
      }
      function nextRound() {
        seq.push(R.rand(4));
        status();
        playSeq();
      }
      function reset() { seq = []; nextRound(); }
      function press(i) {
        if (!listening || R.overlayOpen()) return;
        light(i, 220);
        if (seq[pos] !== i) {
          listening = false;
          R.beep(110, 0.5, 'sawtooth', 0.08);
          var reached = seq.length - 1;
          var best = R.best('renk', reached);
          info.innerHTML = '';
          R.timeout(function () {
            R.overlay('Yanlış!', '<b>' + reached + '</b> tur hatırladın · En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]);
          }, 500);
          return;
        }
        pos++;
        if (pos === seq.length) {
          listening = false;
          info.innerHTML = 'Güzel!';
          R.best('renk', seq.length);
          R.timeout(nextRound, 700);
        }
      }

      R.tap(box, function (t) {
        var v = t && t.getAttribute && t.getAttribute('data-i');
        if (v !== null && v !== undefined) press(+v);
      });
      seq = [];
      status();
      R.overlay('🟢 Renk Sırası', 'Yanan renkleri izle, sonra aynı sırayla dokun. Her turda bir renk eklenir. (Ses açıkken daha kolay!)',
        [{ label: 'Başla', fn: reset }]);
    }
  });
})();
