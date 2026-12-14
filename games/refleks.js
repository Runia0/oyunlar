// Refleks — ekran yeşile dönünce dokun, tepki süreni ölç
(function () {
  'use strict';
  var ROUNDS = 5;

  R.register({
    id: 'refleks', name: 'Refleks', icon: '⚡', color: '#3dff8c', desc: 'Tepki süreni ölç', cat: 'aksiyon',
    bestText: function () { var b = R.best('refleks'); return b === null ? '' : 'En iyi: ' + b + ' ms'; },
    start: function (stage) {
      var sz = R.size();
      var pad = R.el('div', 'rx-pad');
      pad.style.width = Math.min(sz.w - 20, 420) + 'px'; pad.style.height = Math.min(sz.h - 40, 460) + 'px';
      stage.appendChild(pad);
      var state, t0, timer, results;

      function set(cls, html) { pad.className = 'rx-pad ' + cls; pad.innerHTML = html; }
      function idle() { state = 'idle'; results = []; set('idle', '<b>⚡</b><span>Başlamak için dokun</span><small>Ekran yeşile dönünce olabildiğince hızlı dokun. ' + ROUNDS + ' tur.</small>'); }
      function wait() {
        state = 'wait';
        set('wait', '<b>…</b><span>Yeşili bekle</span><small>Tur ' + (results.length + 1) + '/' + ROUNDS + '</small>');
        clearTimeout(timer);
        timer = setTimeout(function () { state = 'go'; t0 = Date.now(); set('go', '<b>DOKUN!</b>'); R.beep(880, 0.05, 'square', 0.04); }, 1200 + Math.random() * 2500);
      }
      function press() {
        if (R.overlayOpen()) return;
        if (state === 'idle' || state === 'result') { if (state === 'result' && results.length >= ROUNDS) results = []; wait(); return; }
        if (state === 'wait') { clearTimeout(timer); state = 'result'; R.beep(150, 0.2, 'sawtooth', 0.05); set('early', '<b>Erken!</b><span>Yeşili beklemelisin</span><small>Tekrar denemek için dokun</small>'); return; }
        if (state === 'go') {
          var ms = Date.now() - t0;
          results.push(ms); state = 'result';
          if (results.length >= ROUNDS) {
            var avg = Math.round(results.reduce(function (a, b) { return a + b; }, 0) / results.length);
            var best = R.best('refleks', avg, true);
            var label = avg < 200 ? 'Şimşek gibi! ⚡' : avg < 260 ? 'Çok iyi! 🔥' : avg < 330 ? 'Fena değil 👍' : 'Biraz uykulu 😴';
            set('done', '<b>' + avg + ' ms</b><span>' + label + '</span><small>Turlar: ' + results.join(' · ') + ' ms<br>En iyi ortalama: ' + best + ' ms<br><br>Tekrar için dokun</small>');
            R.status('Ort. ' + avg + ' ms<br>En iyi ' + best);
          } else {
            set('result', '<b>' + ms + ' ms</b><span>Devam için dokun</span><small>Tur ' + results.length + '/' + ROUNDS + '</small>');
          }
        }
      }
      R.on(pad, 'touchstart', function (e) { e.preventDefault(); press(); });
      R.on(pad, 'mousedown', press);
      R.keys(function (k) { if (k === 'space' || k === 'enter') { press(); return true; } return false; });
      R.on(window, 'blur', function () { clearTimeout(timer); });
      idle();
      R.status('En iyi<br>' + (R.best('refleks') ? R.best('refleks') + ' ms' : '-'));
      // oyundan çıkınca bekleyen zamanlayıcıyı temizle
      this.stop = function () { clearTimeout(timer); };
    }
  });
})();
