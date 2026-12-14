// Matematik Yarışı — 60 saniyede kaç işlem?
(function () {
  'use strict';
  var TIME = 60;

  R.register({
    id: 'matematik', name: 'Matematik Yarışı', icon: '➗', color: '#43a047', desc: '60 saniyede işlem çöz', cat: 'kelime',
    start: function (stage) {
      var sz = R.size();
      var q = R.el('div', 'mq');
      var bar = R.el('div', 'mbar', '<i></i>');
      bar.style.width = Math.min(sz.w - 40, 360) + 'px';
      var ans = R.el('div', 'mans');
      ans.style.width = Math.min(sz.w - 30, 360) + 'px';
      var btns = [];
      for (var i = 0; i < 4; i++) { var b = R.el('button', 'btn ghost'); b.setAttribute('data-k', i); ans.appendChild(b); btns.push(b); }
      stage.appendChild(bar); stage.appendChild(q); stage.appendChild(ans);
      var score, left, streak, answer, playing, lastT;

      function next() {
        var lvl = Math.min(1 + Math.floor(score / 5), 6), a, b, op, r;
        var ops = lvl < 2 ? ['+'] : lvl < 3 ? ['+', '−'] : lvl < 4 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
        op = ops[R.rand(ops.length)];
        var mx = [10, 20, 30, 50, 80, 120][lvl - 1];
        if (op === '+') { a = 1 + R.rand(mx); b = 1 + R.rand(mx); r = a + b; }
        else if (op === '−') { a = 1 + R.rand(mx); b = 1 + R.rand(a); r = a - b; }
        else if (op === '×') { a = 2 + R.rand(Math.min(4 + lvl * 2, 15)); b = 2 + R.rand(9); r = a * b; }
        else { b = 2 + R.rand(9); r = 1 + R.rand(Math.min(4 + lvl * 2, 15)); a = b * r; }
        answer = r;
        q.innerHTML = a + ' ' + op + ' ' + b + ' = ?';
        var opts = [r];
        while (opts.length < 4) {
          var d = r + (R.rand(2) ? 1 : -1) * (1 + R.rand(Math.max(3, Math.round(r * 0.2))));
          if (d >= 0 && opts.indexOf(d) < 0) opts.push(d);
        }
        R.shuffle(opts);
        btns.forEach(function (bt, k) { bt.innerHTML = opts[k]; bt.setAttribute('data-v', opts[k]); bt.className = 'btn ghost'; });
      }
      function status() { R.status('Skor ' + score + '<br>⏱ ' + Math.ceil(left)); }
      function start() { score = 0; streak = 0; left = TIME; playing = true; lastT = 0; next(); status(); }
      function pick(k) {
        if (!playing || R.overlayOpen()) return;
        var v = +btns[k].getAttribute('data-v');
        if (v === answer) {
          score++; streak++;
          if (streak % 5 === 0) left = Math.min(TIME, left + 3);
          btns[k].className = 'btn ok'; R.beep(600 + Math.min(streak, 10) * 40, 0.06, 'triangle', 0.04);
          R.timeout(next, 120);
        } else {
          streak = 0; left = Math.max(0, left - 3);
          btns[k].className = 'btn bad'; R.beep(160, 0.15, 'square', 0.04);
        }
        status();
      }
      R.tap(ans, function (t) { var k = t && t.getAttribute && t.getAttribute('data-k'); if (k !== null && k !== undefined) pick(+k); });
      R.keys(function (k) { if (/^[1-4]$/.test(k)) { pick(+k - 1); return true; } return false; });
      R.loop(function (dt) {
        if (!playing || R.overlayOpen()) return;
        left -= dt;
        bar.firstChild.style.width = Math.max(0, left / TIME * 100) + '%';
        if (left <= 0) {
          playing = false;
          var best = R.best('matematik', score);
          R.overlay('Süre doldu!', '<b>' + score + '</b> doğru · En iyi: ' + best + '<br><span class="small">5 doğru üst üste = +3 sn · Yanlış = −3 sn</span>', [{ label: 'Tekrar', fn: start }]);
        }
        if (Math.ceil(left) !== lastT) { lastT = Math.ceil(left); status(); }
      });
      R.overlay('➗ Matematik Yarışı', '60 saniyede olabildiğince çok işlem çöz. 5 doğru üst üste = +3 saniye, yanlış = −3 saniye.', [{ label: 'Başla', fn: start }]);
    }
  });
})();
