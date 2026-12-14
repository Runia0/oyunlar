// Zekâ paketi: Sayı Tahmin (Mastermind), Anagram, Renk Tuzağı (Stroop), Sayı Avı (Schulte), Taş Kâğıt Makas
(function () {
  'use strict';

  // ---------------- Sayı Tahmin: 4 farklı rakam, +/- ipuçları ----------------
  R.register({
    id: 'sayitahmin', name: 'Sayı Avcısı', icon: '🔢', color: '#7e57c2', desc: 'Gizli 4 rakamı +/− ipuçlarıyla bul', cat: 'bulmaca',
    bestText: function () { var b = R.best('sayitahmin'); return b ? 'En iyi: ' + b + ' tahmin' : 'Klasik Türk sayı oyunu'; },
    start: function (stage) {
      var sz = R.size();
      var hist = R.el('div', 'st-hist scroll'); hist.style.width = Math.min(sz.w - 20, 340) + 'px'; hist.style.height = Math.max(120, sz.h - 260) + 'px';
      var cur = R.el('div', 'bigtxt'), pad = R.el('div', 'st-pad'); pad.style.width = Math.min(sz.w - 20, 300) + 'px';
      stage.appendChild(hist); stage.appendChild(cur); stage.appendChild(pad);
      var secret, guess, tries;
      '1234567890'.split('').forEach(function (d) { var b = R.el('button', 'btn ghost', d); b.setAttribute('data-k', d); pad.appendChild(b); });
      var del = R.el('button', 'btn ghost', '⌫'); del.setAttribute('data-k', 'del'); pad.appendChild(del);
      var ok = R.el('button', 'btn', 'Tahmin'); ok.setAttribute('data-k', 'ok'); ok.style.width = '47%'; pad.appendChild(ok);
      function reset() {
        var d = R.shuffle('0123456789'.split('')); if (d[0] === '0') { var t = d[0]; d[0] = d[1]; d[1] = t; }
        secret = d.slice(0, 4).join(''); guess = ''; tries = 0; hist.innerHTML = ''; show();
      }
      function show() { cur.innerHTML = (guess + '____').slice(0, 4).split('').join(' '); R.status('Tahmin ' + tries); }
      function key(k) {
        if (R.overlayOpen()) return;
        if (k === 'del') guess = guess.slice(0, -1);
        else if (k === 'ok') return submit();
        else if (guess.length < 4 && guess.indexOf(k) < 0 && !(guess === '' && k === '0')) guess += k;
        R.beep(500, 0.02, 'square', 0.015); show();
      }
      function submit() {
        if (guess.length < 4) return;
        tries++; var plus = 0, minus = 0;
        for (var i = 0; i < 4; i++) { if (guess.charAt(i) === secret.charAt(i)) plus++; else if (secret.indexOf(guess.charAt(i)) >= 0) minus++; }
        var row = R.el('div', 'st-row', '<b>' + guess + '</b><span>' + (plus ? '<i class="p">+' + plus + '</i>' : '') + (minus ? '<i class="m">−' + minus + '</i>' : '') + (!plus && !minus ? '<i>0</i>' : '') + '</span>');
        hist.insertBefore(row, hist.firstChild);
        guess = ''; show();
        if (plus === 4) { var best = R.best('sayitahmin', tries, true); R.beep(990, 0.3, 'triangle', 0.05); R.overlay('Buldun! ' + secret, tries + ' tahminde<br>En iyi: ' + best, [{ label: 'Yeni sayı', fn: reset }]); }
        else R.beep(300, 0.06, 'triangle', 0.03);
      }
      R.tap(pad, function (t) { var k = t && t.getAttribute && t.getAttribute('data-k'); if (k) key(k); });
      R.keys(function (k) { if (/^[0-9]$/.test(k)) { key(k); return true; } if (k === 'backspace') { key('del'); return true; } if (k === 'enter') { key('ok'); return true; } return false; });
      reset();
      R.overlay('🔢 Sayı Avcısı', 'Rakamları farklı, 0 ile başlamayan 4 basamaklı gizli sayıyı bul.<br><b>+</b> doğru rakam doğru yerde, <b>−</b> doğru rakam yanlış yerde.<br>Örn. gizli 1234, tahmin 1325 → +1 −2', [{ label: 'Başla', fn: function () {} }]);
    }
  });

  // ---------------- Anagram ----------------
  var WORDS = ('ARABA BALIK ÇİÇEK DENİZ ELMAS FINDIK GÜNEŞ HAVUÇ KALEM KİTAP LİMON MASAL ORMAN PASTA ROKET SAKSI TAVUK ÜZÜM YILDIZ ZEYTİN ' +
    'BULUT ÇORBA DÜNYA EKMEK FIRIN GÖZLÜK HAYAT ILIK İNSAN KAPLAN KÖPRÜ MERDİVEN NİSAN OKYANUS PENCERE RÜZGAR SOKAK ŞEHİR TELEFON UÇAK ' +
    'VAPUR YAĞMUR ZAMAN BAHÇE CEVİZ DAĞLAR ERİK FENER GİTAR HALI KARPUZ LAMBA MÜZİK NEHİR OYUNCAK PAPATYA RESİM SANDALYE ŞEMSİYE TABLO ' +
    'UZAY VATAN YAZAR KUMSAL KELEBEK MANTAR KARINCA ÇİLEK BİLGİSAYAR SAAT TÜNEL TAVŞAN BAYRAK HEYKEL KUTUP ATLAS KAMYON TREN ŞARKI DOKTOR').split(' ');
  R.register({
    id: 'anagram', name: 'Anagram', icon: '🔤', color: '#ef6c00', desc: 'Karışık harflerden kelimeyi bul', cat: 'kelime',
    start: function (stage) {
      var sz = R.size(), bw = Math.min(sz.w - 20, 380);
      var bar = R.el('div', 'mbar', '<i></i>'); bar.style.width = bw + 'px';
      var ans = R.el('div', 'an-row an-ans'), pool = R.el('div', 'an-row');
      var ctr = R.el('div', 'row mt'), bSkip = R.el('button', 'btn ghost sm', 'Geç (−10 sn)'), bHint = R.el('button', 'btn ghost sm', 'İpucu (−5 sn)'), bClr = R.el('button', 'btn ghost sm', 'Temizle');
      ctr.appendChild(bClr); ctr.appendChild(bHint); ctr.appendChild(bSkip);
      stage.appendChild(bar); stage.appendChild(ans); stage.appendChild(pool); stage.appendChild(ctr);
      var word, letters, picked, score, left, TOTAL = 90, playing, order, oi;
      function next() {
        word = order[oi++ % order.length];
        var l = word.split(''), tries = 0;
        do { R.shuffle(l); tries++; } while (l.join('') === word && tries < 20);
        letters = l.map(function (c, i) { return { c: c, i: i, used: false }; }); picked = [];
        render();
      }
      function render() {
        var sz2 = Math.min(44, Math.floor((bw - 4) / word.length) - 4);
        ans.innerHTML = ''; pool.innerHTML = '';
        for (var i = 0; i < word.length; i++) { var s = R.el('span', 'an-t' + (picked[i] ? (picked[i].hint ? ' hint' : '') : ' empty'), picked[i] ? picked[i].c : ''); s.style.width = s.style.height = sz2 + 'px'; s.style.lineHeight = sz2 + 'px'; s.setAttribute('data-p', i); ans.appendChild(s); }
        letters.forEach(function (L) { var s = R.el('span', 'an-t' + (L.used ? ' used' : ''), L.c); s.style.width = s.style.height = sz2 + 'px'; s.style.lineHeight = sz2 + 'px'; s.setAttribute('data-i', L.i); pool.appendChild(s); });
      }
      function pick(i) {
        var L = letters[i]; if (!L || L.used || !playing) return;
        L.used = true; picked.push({ c: L.c, i: i }); R.beep(600 + picked.length * 40, 0.03, 'triangle', 0.02); render();
        if (picked.length === word.length) check();
      }
      function unpick() { var p = picked.pop(); if (p && !p.hint) { letters[p.i].used = false; } else if (p) picked.push(p); render(); }
      function check() {
        var w = picked.map(function (p) { return p.c; }).join('');
        if (w === word) {
          score += word.length * 10; left = Math.min(TOTAL, left + 4); R.beep(990, 0.15, 'triangle', 0.05);
          ans.className = 'an-row an-ans ok'; R.timeout(function () { ans.className = 'an-row an-ans'; next(); }, 350);
        } else { R.beep(150, 0.2, 'square', 0.04); ans.className = 'an-row an-ans bad'; R.timeout(function () { ans.className = 'an-row an-ans'; clear(); }, 400); }
        status();
      }
      function clear() { picked = picked.filter(function (p) { return p.hint; }); letters.forEach(function (L) { L.used = false; }); picked.forEach(function (p) { letters[p.i].used = true; }); render(); }
      function hint() {
        if (!playing) return; clear();
        var pos = picked.length; if (pos >= word.length - 1) return;
        var need = word.charAt(pos);
        for (var i = 0; i < letters.length; i++) if (!letters[i].used && letters[i].c === need) { letters[i].used = true; picked.push({ c: need, i: i, hint: true }); break; }
        left -= 5; render();
      }
      function status() { R.status('Puan ' + score + '<br>⏱ ' + Math.ceil(left)); }
      function reset() { order = R.shuffle(WORDS.slice()); oi = 0; score = 0; left = TOTAL; playing = true; next(); status(); }
      R.tap(pool, function (t) { var i = t && t.getAttribute && t.getAttribute('data-i'); if (i !== null && i !== undefined) pick(+i); });
      R.tap(ans, function () { unpick(); });
      R.tap(bSkip, function () { if (playing) { left -= 10; next(); } });
      R.tap(bHint, hint); R.tap(bClr, clear);
      R.keys(function (k) {
        if (k === 'backspace') { unpick(); return true; }
        for (var i = 0; i < letters.length; i++) if (!letters[i].used && letters[i].c === k) { pick(i); return true; }
        return false;
      });
      R.loop(function (dt) {
        if (!playing || R.overlayOpen()) return;
        left -= dt; bar.firstChild.style.width = Math.max(0, left / TOTAL * 100) + '%';
        if (Math.floor(left * 4) % 4 === 0) status();
        if (left <= 0) { playing = false; var best = R.best('anagram', score); R.overlay('Süre bitti', 'Puan: <b>' + score + '</b><br>Son kelime: ' + word + '<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }
      });
      R.overlay('🔤 Anagram', 'Harflere sırayla dokunarak kelimeyi kur. Üstteki satıra dokunursan son harf geri gelir. Her doğru kelime +4 saniye. 90 saniye!', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Renk Tuzağı (Stroop) ----------------
  var COLS = [['KIRMIZI', '#e53935'], ['MAVİ', '#1e88e5'], ['YEŞİL', '#43a047'], ['SARI', '#fdd835'], ['MOR', '#8e24aa'], ['TURUNCU', '#fb8c00']];
  R.register({
    id: 'renktuzak', name: 'Renk Tuzağı', icon: '🎨', color: '#ec407a', desc: 'Yazıya değil renge bak!', cat: 'bulmaca',
    start: function (stage) {
      var sz = R.size(), bw = Math.min(sz.w - 20, 360);
      var bar = R.el('div', 'mbar', '<i></i>'); bar.style.width = bw + 'px';
      var q = R.el('div', 'rt-q'), rule = R.el('div', 'small'), ans = R.el('div', 'rt-a'); ans.style.width = bw + 'px';
      stage.appendChild(bar); stage.appendChild(rule); stage.appendChild(q); stage.appendChild(ans);
      var score, left, cur, mode, playing, n, streak;
      function next() {
        n = Math.min(6, 3 + Math.floor(score / 8));
        var w = R.rand(n), c; do { c = R.rand(n); } while (c === w && Math.random() < 0.85);
        mode = score >= 15 && Math.random() < 0.3 ? 'yazi' : 'renk';
        cur = { w: w, c: c };
        rule.innerHTML = mode === 'renk' ? 'Yazının <b>RENGİNİ</b> seç' : '⚠️ Şimdi yazının <b>NE YAZDIĞINI</b> seç';
        q.innerHTML = COLS[w][0]; q.style.color = COLS[c][1];
        ans.innerHTML = '';
        var opts = R.shuffle(COLS.slice(0, n).map(function (x, i) { return i; }));
        opts.forEach(function (i) {
          var b = R.el('button', 'btn', score >= 25 ? '&nbsp;' : COLS[i][0]);
          b.style.background = COLS[i][1]; b.style.color = i === 3 ? '#222' : '#fff'; b.setAttribute('data-i', i); ans.appendChild(b);
        });
      }
      function pick(i) {
        if (!playing || R.overlayOpen()) return;
        var right = mode === 'renk' ? cur.c : cur.w;
        if (i === right) { score++; streak++; left = Math.min(30, left + 0.6); R.beep(600 + Math.min(streak, 12) * 30, 0.05, 'triangle', 0.04); }
        else { streak = 0; left -= 3; R.beep(150, 0.15, 'square', 0.04); }
        R.status('Puan ' + score + '<br>Seri ' + streak); next();
      }
      function reset() { score = 0; left = 30; streak = 0; playing = true; next(); R.status('Puan 0<br>Seri 0'); }
      R.tap(ans, function (t) { var i = t && t.getAttribute && t.getAttribute('data-i'); if (i !== null && i !== undefined) pick(+i); });
      R.loop(function (dt) {
        if (!playing || R.overlayOpen()) return;
        left -= dt; bar.firstChild.style.width = Math.max(0, left / 30 * 100) + '%';
        if (left <= 0) { playing = false; var best = R.best('renktuzak', score); R.overlay('Süre bitti', '<b>' + score + '</b> doğru<br>En iyi: ' + best, [{ label: 'Tekrar', fn: reset }]); }
      });
      R.overlay('🎨 Renk Tuzağı', 'Ekranda bir renk adı çıkar ama başka bir renkle yazılmıştır. Yazının <b>rengini</b> seç! İlerledikçe renkler artar, bazen kural tersine döner. 25 puandan sonra düğmelerde yazı kalmaz.', [{ label: 'Başla', fn: reset }]);
    }
  });

  // ---------------- Sayı Avı (Schulte tablosu) ----------------
  R.register({
    id: 'sayiavi', name: 'Sayı Avı', icon: '🔍', color: '#00897b', desc: '1\'den 25\'e sırayla dokun', cat: 'bulmaca',
    bestText: function () { var b = R.best('sayiavi.5'); return b ? 'En iyi 5×5: ' + b.toFixed(1) + ' sn' : 'Odak ve göz hızı'; },
    start: function (stage) {
      var sz = R.size(), S = Math.min(sz.w - 16, sz.h - 120, 420);
      var box = R.el('div', 'gridgame'); box.style.width = box.style.height = S + 'px';
      var sel = R.el('div', 'row mt');
      stage.appendChild(box); stage.appendChild(sel);
      var N = 5, nextN, t, playing, cells;
      [4, 5, 6, 7].forEach(function (n) { var b = R.el('button', 'btn ghost sm', n + '×' + n); b.setAttribute('data-n', n); sel.appendChild(b); });
      function build() {
        box.innerHTML = ''; cells = [];
        var nums = []; for (var i = 1; i <= N * N; i++) nums.push(i); R.shuffle(nums);
        var cs = S / N;
        nums.forEach(function (v, i) {
          var c = R.el('div', 'gc sa', v); c.style.left = (i % N) * cs + 2 + 'px'; c.style.top = Math.floor(i / N) * cs + 2 + 'px';
          c.style.width = c.style.height = cs - 4 + 'px'; c.style.lineHeight = cs - 4 + 'px'; c.style.fontSize = Math.round(cs * 0.42) + 'px';
          c.style.background = 'hsl(' + R.rand(360) + ',35%,' + (22 + R.rand(14)) + '%)';
          c.setAttribute('data-v', v); box.appendChild(c); cells.push(c);
        });
        nextN = 1; t = 0; playing = false; R.status('Hedef 1<br>' + N + '×' + N);
      }
      function tap(v) {
        if (R.overlayOpen()) return;
        if (v !== nextN) { R.beep(150, 0.1, 'square', 0.03); t += 1; return; }
        if (nextN === 1) playing = true;
        cells.forEach(function (c) { if (+c.getAttribute('data-v') === v) c.style.opacity = '.25'; });
        R.beep(400 + v * 15, 0.03, 'triangle', 0.03);
        nextN++;
        if (nextN > N * N) {
          playing = false; var best = R.best('sayiavi.' + N, Math.round(t * 10) / 10, true);
          R.overlay('Tamam!', t.toFixed(1) + ' saniye<br>En iyi (' + N + '×' + N + '): ' + best.toFixed(1), [{ label: 'Tekrar', fn: build }]);
        } else R.status('Hedef ' + nextN + '<br>' + t.toFixed(1) + ' sn');
      }
      R.tap(box, function (tg) { var v = tg && tg.getAttribute && tg.getAttribute('data-v'); if (v) tap(+v); });
      R.tap(sel, function (tg) { var n = tg && tg.getAttribute && tg.getAttribute('data-n'); if (n) { N = +n; build(); } });
      R.loop(function (dt) { if (playing && !R.overlayOpen()) { t += dt; if (Math.floor(t * 10) % 3 === 0) R.status('Hedef ' + nextN + '<br>' + t.toFixed(1) + ' sn'); } });
      build();
      R.overlay('🔍 Sayı Avı', 'Sayılara 1\'den başlayarak sırayla dokun. Süre ilk dokunuşta başlar, yanlış dokunuş +1 saniye. Altta boyutu değiştirebilirsin.', [{ label: 'Başla', fn: function () {} }]);
    }
  });

  // ---------------- Taş Kâğıt Makas: seni tanıyan yapay zekâ ----------------
  R.register({
    id: 'tkm', name: 'Taş Kâğıt Makas', icon: '✊', color: '#8d6e63', desc: 'Seni öğrenen yapay zekâya karşı', cat: 'masa',
    start: function (stage) {
      var E = ['✊', '✋', '✌️'], N = ['Taş', 'Kâğıt', 'Makas'];
      var arena = R.el('div', 'tkm-arena'), info = R.el('div', 'small'), btns = R.el('div', 'row mt');
      stage.appendChild(arena); stage.appendChild(info); stage.appendChild(btns);
      E.forEach(function (e, i) { var b = R.el('button', 'btn ghost tkm-b', e); b.setAttribute('data-i', i); btns.appendChild(b); });
      var hist, sc, model, busy;
      function reset() { hist = []; sc = [0, 0, 0]; model = {}; busy = false; arena.innerHTML = '<div class="tkm-h">❓</div><div class="tkm-vs">VS</div><div class="tkm-h">❓</div>'; info.innerHTML = 'İlk 5\'e ulaşan kazanır. Yapay zekâ hamle alışkanlıklarını öğreniyor…'; status(); }
      function status() { R.status('Sen ' + sc[0] + ' – ' + sc[1] + ' YZ<br>Berabere ' + sc[2]); }
      function predict() {
        // son 1-3 hamleye göre Markov tahmini; bulamazsa sık seçilen
        for (var L = 3; L >= 1; L--) {
          if (hist.length < L) continue;
          var key = hist.slice(-L).join(''), m = model[key];
          if (m) { var b = 0; for (var i = 1; i < 3; i++) if (m[i] > m[b]) b = i; if (m[b] > 0) return b; }
        }
        return R.rand(3);
      }
      function learn(mv) {
        for (var L = 1; L <= 3; L++) { if (hist.length < L) continue; var key = hist.slice(-L).join(''); if (!model[key]) model[key] = [0, 0, 0]; model[key][mv]++; }
        hist.push(mv);
      }
      function play(me) {
        if (busy || R.overlayOpen()) return; busy = true;
        var guess = predict(), ai = Math.random() < 0.15 ? R.rand(3) : (guess + 1) % 3;
        learn(me);
        arena.innerHTML = '<div class="tkm-h shake">✊</div><div class="tkm-vs">VS</div><div class="tkm-h shake">✊</div>';
        R.beep(300, 0.05, 'square', 0.03); R.timeout(function () { R.beep(300, 0.05, 'square', 0.03); }, 220); R.timeout(function () { R.beep(300, 0.05, 'square', 0.03); }, 440);
        R.timeout(function () {
          var r = (me - ai + 3) % 3, txt;
          if (r === 0) { sc[2]++; txt = 'Berabere'; } else if (r === 1) { sc[0]++; txt = 'Kazandın!'; R.beep(880, 0.15, 'triangle', 0.05); } else { sc[1]++; txt = 'YZ kazandı'; R.beep(160, 0.2, 'square', 0.04); }
          arena.innerHTML = '<div class="tkm-h">' + E[me] + '</div><div class="tkm-vs">' + txt + '</div><div class="tkm-h">' + E[ai] + '</div>';
          info.innerHTML = 'YZ senin <b>' + N[guess] + '</b> atacağını tahmin etti.';
          status(); busy = false;
          if (sc[0] >= 5 || sc[1] >= 5) {
            var won = sc[0] >= 5; if (won) R.store.set('tkm.w', R.store.get('tkm.w', 0) + 1);
            R.timeout(function () { R.overlay(won ? '🏆 YZ\'yi yendin!' : '🤖 YZ seni çözdü', sc[0] + ' – ' + sc[1] + '<br>Toplam galibiyet: ' + R.store.get('tkm.w', 0), [{ label: 'Tekrar', fn: reset }]); }, 600);
          }
        }, 650);
      }
      R.tap(btns, function (t) { var i = t && t.getAttribute && t.getAttribute('data-i'); if (i !== null && i !== undefined) play(+i); });
      R.keys(function (k) { var m = { '1': 0, '2': 1, '3': 2, 'T': 0, 'K': 1, 'M': 2 }[k]; if (m !== undefined) { play(m); return true; } return false; });
      reset();
    }
  });
})();
