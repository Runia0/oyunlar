// Adam Asmaca — Türkçe kelimelerle
(function () {
  'use strict';
  var CATS = {
    'Hayvan': 'ASLAN KAPLAN ZÜRAFA PENGUEN TİMSAH KELEBEK KARINCA YUNUS BAYKUŞ KANGURU SİNCAP ÖRDEK TAVŞAN KAPLUMBAĞA AHTAPOT GERGEDAN ÇİTA DEVEKUŞU',
    'Meyve & Sebze': 'KARPUZ ÇİLEK PORTAKAL MANDALİNA ANANAS BÖĞÜRTLEN PATLICAN ISPANAK BROKOLİ ENGİNAR KAYISI ŞEFTALİ AVOKADO SALATALIK',
    'Şehir': 'ERZURUM TRABZON ESKİŞEHİR GAZİANTEP DİYARBAKIR ÇANAKKALE ŞANLIURFA KASTAMONU ADANA İZMİR MARDİN NEVŞEHİR KAYSERİ MUĞLA',
    'Meslek': 'ASTRONOT HEYKELTIRAŞ ECZACI İTFAİYECİ MİMAR MÜHENDİS AŞÇI PİLOT BERBER MARANGOZ GAZETECİ ARKEOLOG VETERİNER',
    'Eşya': 'BUZDOLABI ŞEMSİYE MERDİVEN DÜRBÜN PUSULA ANAHTAR YASTIK TELESKOP KUMBARA SAKSI AYNA ÇEKİÇ'
  };
  var LETTERS = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');
  var MAX = 6;

  R.register({
    id: 'adam', name: 'Adam Asmaca', icon: '🪢', color: '#d8ccc0', desc: 'Harf harf kelimeyi bul', cat: 'kelime',
    bestText: function () { var w = R.store.get('adam.wins', 0); return w ? 'Bilinen: ' + w : ''; },
    start: function (stage) {
      var sz = R.size();
      var W = Math.min(sz.w - 20, 300), H = Math.min(Math.round(W * 0.55), sz.h - 260);
      var cv = R.canvas(W, H), ctx = cv.ctx;
      var catEl = R.el('div', 'muted', '');
      var wordEl = R.el('div', 'hm-word');
      var kb = R.el('div', 'hm-kb');
      var kw = Math.floor(Math.min((sz.w - 16) / 10 - 4, 34));
      var keys = {};
      LETTERS.forEach(function (l) {
        var b = R.el('button', 'hm-key', l);
        b.style.width = kw + 'px'; b.style.height = Math.round(kw * 1.2) + 'px';
        b.setAttribute('data-k', l);
        kb.appendChild(b); keys[l] = b;
      });
      stage.appendChild(cv.cv); stage.appendChild(catEl); stage.appendChild(wordEl); stage.appendChild(kb);

      var word, cat, guessed, wrong, done;

      function reset() {
        var names = Object.keys(CATS);
        cat = names[R.rand(names.length)];
        var list = CATS[cat].split(' ');
        word = list[R.rand(list.length)];
        guessed = {}; wrong = 0; done = false;
        LETTERS.forEach(function (l) { keys[l].className = 'hm-key'; keys[l].disabled = false; });
        catEl.innerHTML = 'Kategori: <b>' + cat + '</b> · ' + word.length + ' harf';
        render();
      }
      function render() {
        var h = '';
        for (var i = 0; i < word.length; i++) {
          var c = word[i];
          h += '<span class="' + (guessed[c] ? 'ok' : '') + (done && !guessed[c] ? ' miss' : '') + '">' + (guessed[c] || done ? c : '') + '</span>';
        }
        wordEl.innerHTML = h;
        R.status('Hata ' + wrong + '/' + MAX + '<br>Seri ' + R.store.get('adam.streak', 0));
        draw();
      }
      function draw() {
        ctx.clearRect(0, 0, W, H);
        var s = H / 10, x0 = W / 2 - s * 3;
        ctx.strokeStyle = '#8a7a6c'; ctx.lineWidth = Math.max(3, s * 0.35); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0 - s, H - s * 0.5); ctx.lineTo(x0 + s * 3, H - s * 0.5);
        ctx.moveTo(x0, H - s * 0.5); ctx.lineTo(x0, s * 0.6); ctx.lineTo(x0 + s * 4, s * 0.6); ctx.lineTo(x0 + s * 4, s * 1.8);
        ctx.stroke();
        ctx.strokeStyle = wrong >= MAX ? '#ff6b6b' : '#f4ece4'; ctx.lineWidth = Math.max(2, s * 0.25);
        var cx = x0 + s * 4;
        ctx.beginPath();
        if (wrong > 0) { ctx.moveTo(cx + s * 0.9, s * 2.7); ctx.arc(cx, s * 2.7, s * 0.9, 0, Math.PI * 2); }
        if (wrong > 1) { ctx.moveTo(cx, s * 3.6); ctx.lineTo(cx, s * 6.4); }
        if (wrong > 2) { ctx.moveTo(cx, s * 4.2); ctx.lineTo(cx - s * 1.3, s * 5.4); }
        if (wrong > 3) { ctx.moveTo(cx, s * 4.2); ctx.lineTo(cx + s * 1.3, s * 5.4); }
        if (wrong > 4) { ctx.moveTo(cx, s * 6.4); ctx.lineTo(cx - s * 1.1, s * 8.3); }
        if (wrong > 5) { ctx.moveTo(cx, s * 6.4); ctx.lineTo(cx + s * 1.1, s * 8.3); }
        ctx.stroke();
      }
      function guess(l) {
        if (done || guessed[l] || R.overlayOpen()) return;
        guessed[l] = l;
        keys[l].disabled = true;
        if (word.indexOf(l) >= 0) { keys[l].className = 'hm-key good'; R.beep(660, 0.06, 'triangle', 0.04); }
        else { keys[l].className = 'hm-key bad'; wrong++; R.beep(180, 0.12, 'square', 0.04); }
        var all = true;
        for (var i = 0; i < word.length; i++) if (!guessed[word[i]]) all = false;
        if (all || wrong >= MAX) {
          done = true;
          var streak = all ? R.store.get('adam.streak', 0) + 1 : 0;
          R.store.set('adam.streak', streak);
          if (all) R.store.set('adam.wins', R.store.get('adam.wins', 0) + 1);
          render();
          R.timeout(function () {
            R.overlay(all ? 'Bildin! 🎉' : 'Asıldı 😵', 'Kelime: <b>' + word + '</b><br>Seri: ' + streak, [{ label: 'Yeni Kelime', fn: reset }]);
          }, 600);
          return;
        }
        render();
      }
      R.tap(kb, function (t) { var k = t && t.getAttribute && t.getAttribute('data-k'); if (k) guess(k); });
      R.keys(function (k) { if (k.length === 1 && LETTERS.indexOf(k) >= 0) { guess(k); return true; } return false; });
      reset();
    }
  });
})();
