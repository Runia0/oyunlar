// Bilgi yarışması motoru: R.quiz({ id, name, icon, color, desc, items:[{q, a}], ask:'soru metni', rounds:10, time:10, big:true })
// Her soruda doğru cevap + 3 yanlış seçenek gösterilir. Hızlı ve seri doğru cevaplar daha çok puan verir.
(function () {
  'use strict';
  R.quiz = function (Q) {
    R.register({
      id: Q.id, name: Q.name, icon: Q.icon, color: Q.color, desc: Q.desc, cat: Q.cat || 'kelime',
      start: function (stage) {
        var sz = R.size(), ROUNDS = Q.rounds || 10, TIME = Q.time || 10;
        var bar = R.el('div', 'mbar', '<i></i>'); bar.style.width = Math.min(sz.w - 40, 360) + 'px';
        var q = R.el('div', 'qz-q');
        var a = R.el('div', 'qz-a'); a.style.width = Math.min(sz.w - 24, 380) + 'px';
        stage.appendChild(bar); stage.appendChild(q); stage.appendChild(a);
        var pool, i, score, streak, left, answered, cur, timer;

        function start() {
          pool = R.shuffle(Q.items.slice()).slice(0, ROUNDS);
          i = 0; score = 0; streak = 0; next();
        }
        function next() {
          if (i >= ROUNDS) return finish();
          cur = pool[i];
          var wrong = R.shuffle(Q.items.filter(function (x) { return x.a !== cur.a; })).slice(0, 3).map(function (x) { return x.a; });
          var opts = R.shuffle(wrong.concat([cur.a]));
          q.innerHTML = '<small>' + (i + 1) + '/' + ROUNDS + ' · ' + (Q.ask || '') + '</small><div class="' + (Q.big ? 'big' : '') + '">' + cur.q + '</div>';
          a.innerHTML = '';
          opts.forEach(function (o) {
            var b = R.el('button', 'btn ghost', o);
            b.setAttribute('data-a', o);
            a.appendChild(b);
          });
          left = TIME; answered = false;
          status();
        }
        function status() { R.status('Puan ' + score + '<br>Seri ' + streak); }
        function pick(b, o) {
          if (answered || R.overlayOpen()) return;
          answered = true;
          var ok = o === cur.a;
          if (ok) { streak++; score += 10 + Math.round(left) + Math.min(streak, 5) * 2; b.className = 'btn ok'; R.beep(700 + streak * 40, 0.08, 'triangle', 0.05); }
          else {
            streak = 0; b.className = 'btn bad'; R.beep(160, 0.15, 'square', 0.04);
            var bs = a.querySelectorAll('button');
            for (var k = 0; k < bs.length; k++) if (bs[k].getAttribute('data-a') === cur.a) bs[k].className = 'btn ok';
          }
          status();
          i++;
          R.timeout(next, ok ? 500 : 1100);
        }
        function finish() {
          var best = R.best(Q.id, score);
          R.overlay('Bitti!', '<b>' + score + '</b> puan · En iyi: ' + best, [{ label: 'Tekrar', fn: start }]);
        }
        R.loop(function (dt) {
          if (answered || R.overlayOpen() || !cur) return;
          left -= dt;
          bar.firstChild.style.width = Math.max(0, left / TIME * 100) + '%';
          if (left <= 0) {
            answered = true; streak = 0; R.beep(140, 0.2, 'square', 0.04);
            var bs = a.querySelectorAll('button');
            for (var k = 0; k < bs.length; k++) if (bs[k].getAttribute('data-a') === cur.a) bs[k].className = 'btn ok';
            i++; R.timeout(next, 1100);
          }
        });
        R.tap(a, function (t) { while (t && t !== a && !(t.getAttribute && t.getAttribute('data-a') !== null)) t = t.parentNode; if (t && t !== a) pick(t, t.getAttribute('data-a')); });
        R.keys(function (k) { if (/^[1-4]$/.test(k)) { var bs = a.querySelectorAll('button'); if (bs[+k - 1]) pick(bs[+k - 1], bs[+k - 1].getAttribute('data-a')); return true; } return false; });
        R.overlay(Q.icon + ' ' + Q.name, (Q.intro || Q.desc) + '<br><span class="small">' + ROUNDS + ' soru · soru başına ' + TIME + ' saniye</span>', [{ label: 'Başla', fn: start }]);
      }
    });
  };
})();
