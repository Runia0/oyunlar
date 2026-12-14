// Şifre Kır — 4 renkli gizli şifreyi 8 denemede bul (Mastermind)
(function () {
  'use strict';
  var COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00'];
  var LEN = 4, TRIES = 8;

  R.register({
    id: 'sifre', name: 'Şifre Kır', icon: '🔐', color: '#8e24aa', desc: 'Renk şifresini çöz', cat: 'kelime',
    bestText: function () { var b = R.best('sifre'); return b === null ? '' : 'En az ' + b + ' deneme'; },
    start: function (stage) {
      var sz = R.size();
      var ps = Math.floor(Math.min((sz.h - 150) / TRIES - 8, (sz.w - 120) / LEN - 8, 34));
      var board = R.el('div', 'mm-board');
      var palette = R.el('div', 'row mt');
      var actions = R.el('div', 'row mt');
      var del = R.el('button', 'btn sm ghost', '⌫ Sil'), ok = R.el('button', 'btn sm', 'Kontrol ✓');
      actions.appendChild(del); actions.appendChild(ok);
      COLORS.forEach(function (c, i) {
        var b = R.el('button', 'mm-pick');
        b.style.background = c; b.setAttribute('data-c', i);
        b.style.width = b.style.height = Math.max(34, ps + 4) + 'px';
        palette.appendChild(b);
      });
      stage.appendChild(board); stage.appendChild(palette); stage.appendChild(actions);
      var secret, rows, cur, done;

      function reset() {
        secret = []; for (var i = 0; i < LEN; i++) secret.push(R.rand(COLORS.length));
        rows = []; cur = []; done = false;
        render();
      }
      function peg(c, small) {
        return '<i style="width:' + (small ? Math.round(ps * 0.35) : ps) + 'px;height:' + (small ? Math.round(ps * 0.35) : ps) + 'px;' +
          (c === null ? '' : 'background:' + c + ';border-color:' + c) + '"></i>';
      }
      function render() {
        var h = '';
        for (var r = 0; r < TRIES; r++) {
          var row = rows[r], active = r === rows.length && !done;
          h += '<div class="mm-row' + (active ? ' act' : '') + '"><span class="mm-n">' + (r + 1) + '</span>';
          for (var k = 0; k < LEN; k++) {
            var c = row ? row.g[k] : active ? cur[k] : undefined;
            h += peg(c === undefined ? null : COLORS[c]);
          }
          h += '<span class="mm-fb">';
          if (row) {
            for (k = 0; k < row.b; k++) h += peg('#f4ece4', true);
            for (k = 0; k < row.w; k++) h += peg('#7a6d62', true);
          }
          h += '</span></div>';
        }
        board.innerHTML = h;
        R.status('Deneme ' + Math.min(rows.length + 1, TRIES) + '/' + TRIES + '<br>⚪ doğru yer');
      }
      function check() {
        if (done || cur.length < LEN) { R.beep(160, 0.08, 'square', 0.03); return; }
        var b = 0, w = 0, sc = {}, gc = {}, k;
        for (k = 0; k < LEN; k++) {
          if (cur[k] === secret[k]) b++;
          else { sc[secret[k]] = (sc[secret[k]] || 0) + 1; gc[cur[k]] = (gc[cur[k]] || 0) + 1; }
        }
        for (k in gc) if (gc.hasOwnProperty(k) && sc[k]) w += Math.min(gc[k], sc[k]);
        rows.push({ g: cur, b: b, w: w });
        cur = [];
        R.beep(400 + b * 120, 0.1, 'triangle', 0.04);
        if (b === LEN || rows.length === TRIES) {
          done = true;
          var win = b === LEN;
          if (win) R.best('sifre', rows.length, true);
          render();
          var sh = ''; secret.forEach(function (c) { sh += peg(COLORS[c]); });
          R.timeout(function () {
            R.overlay(win ? 'Şifre kırıldı! 🔓' : 'Kilitli kaldı 🔒', '<div class="mm-row show">' + sh + '</div>' +
              (win ? rows.length + ' denemede buldun.' : 'Şifre buydu.'), [{ label: 'Yeni Şifre', fn: reset }]);
          }, 400);
          return;
        }
        render();
      }
      R.tap(palette, function (t) {
        var c = t && t.getAttribute && t.getAttribute('data-c');
        if (c === null || c === undefined || done || cur.length >= LEN) return;
        cur.push(+c); R.beep(500 + (+c) * 60, 0.04, 'sine', 0.03); render();
      });
      del.addEventListener('click', function () { cur.pop(); render(); }, false);
      ok.addEventListener('click', check, false);
      reset();
      if (!R.store.get('sifre.seen', false)) {
        R.store.set('sifre.seen', true);
        R.overlay('🔐 Şifre Kır', '4 renkli gizli bir şifre var (renkler tekrar edebilir). Her denemeden sonra:<br>⚪ beyaz = doğru renk, doğru yer<br>🟤 kahve = doğru renk, yanlış yer', [{ label: 'Başla' }]);
      }
    }
  });
})();
