// Kelime — 6 denemede 5 harfli Türkçe kelimeyi bul
(function () {
  'use strict';
  var WORDS = ('KİTAP KALEM MASAL DENİZ BULUT ÇİÇEK ARABA BAHÇE ELMAS KÖPEK TAVUK ŞEKER BİBER LİMON KİRAZ ' +
    'ARMUT HAVUÇ SOĞAN ROMAN ŞARKI MÜZİK RESİM SINIF KAŞIK ÇATAL TABAK PERDE YATAK DUVAR BALIK ASLAN ' +
    'TİLKİ KARGA MARTI SERÇE BÖCEK ÇEKİÇ KUMAŞ CEKET ÇORAP KAZAK ŞAPKA ORMAN NEHİR GÜNEŞ BAHAR SABAH ' +
    'AKŞAM ÖĞLEN HAFTA YARIN BUGÜN DÜNYA EVREN ROKET KÖPRÜ SOKAK ŞEHİR PAZAR FIRIN EKMEK ÇORBA PİLAV ' +
    'KEBAP BÖREK TATLI PASTA SALÇA TEYZE EVLAT İNSAN KADIN ERKEK ÇOCUK BEBEK YAŞLI GÜZEL HIZLI YAVAŞ ' +
    'BÜYÜK KÜÇÜK SICAK SOĞUK TEMİZ KİRLİ BEYAZ SİYAH YEŞİL GÜMÜŞ ALTIN DEMİR BAKIR TAHTA KAĞIT SİLGİ ' +
    'ÇANTA BANKA KASAP TERZİ ŞOFÖR PİLOT POLİS ASKER HAKİM MEMUR PRENS SARAY VATAN TARİH SINAV TAKIM ' +
    'TENİS YÜZME HABER DERGİ POSTA EKRAN ZAFER HAYAT HUZUR MUTLU ÜZGÜN KORKU CESUR CEVAP HAYAL DOĞRU ' +
    'KOLAY NOKTA ÇİZGİ DAİRE RAKAM CÜMLE METİN YAZAR FIRÇA TUVAL KALIP ÇAMUR DALGA YUNUS ZEBRA KİRPİ ' +
    'SİNEK ÖRDEK HOROZ KAZAN KAHVE ÇİLEK KAVUN İNCİR CEVİZ BADEM MISIR PAMUK TARLA KOYUN KATIR AYGIR ' +
    'BARIŞ SEVGİ BİLGİ GÖREV ŞANSLI MERAK ÇABUK DOLAP KOLTUK MUTFAK BALON KUTU DÜDÜK ZİL ' +
    'TOPAÇ UÇURTMA KAYAK KIZAK BEBEK OYNAK GÜLÜŞ SEVİNÇ HEYKEL MERDİVEN ÇATI BACA KAPAK SEPET KAVAL ' +
    'DAVUL ZURNA KEMAN BAĞLAMA PİYANO GİTAR SAHNE PERON VAGON İSKELE LİMAN ADALAR KUMSAL TEPE ' +
    'YAMAÇ VADİ GEÇİT KURAK BEREKET HASAT FİDAN TOHUM YAPRAK DALLAR KÖKÜ ÇINAR SÖĞÜT LEYLAK ' +
    'MENEKŞE LALE PAPATYA KEKİK NANE ROKA MARUL ISPANAK PATATES DOMATES KABAK PATLICAN BAMYA')
    .split(' ').filter(function (w) { return w.length === 5; });

  var ROWS_KB = [
    ['E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'],
    ['⏎', 'Z', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç', '⌫']
  ];
  var LETTERS = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

  R.register({
    id: 'kelime', name: 'Kelime', icon: '🔤', color: '#3fa34d', desc: 'Gizli kelimeyi bul',
    bestText: function () {
      var w = R.store.get('kelime.wins', 0);
      return w ? 'Kazanılan: ' + w : '';
    },
    start: function (stage) {
      var sz = R.size();
      var kw = Math.floor(Math.min((sz.w - 10) / 11 - 4, 34));
      var kh = Math.round(Math.min(kw * 1.45, 46));
      var cs = Math.floor(Math.min((sz.w - 40) / 5, (sz.h - kh * 3 - 50) / 6, 58));
      var answer, guesses, curRow, cur, done, keyEls = {}, tiles = [];

      var box = R.el('div', 'gridbox wgrid');
      box.style.width = (cs * 5) + 'px';
      box.style.height = (cs * 6) + 'px';
      for (var i = 0; i < 30; i++) {
        var e = R.el('div', 'cell');
        e.style.width = e.style.height = (cs - 5) + 'px';
        e.style.fontSize = Math.round(cs * 0.5) + 'px';
        R.setTransform(e, (i % 5) * cs, Math.floor(i / 5) * cs);
        box.appendChild(e);
        tiles.push(e);
      }
      var kb = R.el('div', 'kb');
      ROWS_KB.forEach(function (row) {
        var r = R.el('div', 'kr');
        row.forEach(function (k) {
          var b = R.el('button', 'key', k);
          var wide = k === '⏎' || k === '⌫';
          b.style.width = (wide ? Math.round(kw * 1.5) : kw) + 'px';
          b.style.height = kh + 'px';
          if (wide) b.style.fontSize = '18px';
          b.setAttribute('data-k', k);
          r.appendChild(b);
          if (!wide) keyEls[k] = b;
        });
        kb.appendChild(r);
      });
      stage.appendChild(box);
      stage.appendChild(kb);

      function reset() {
        var last = R.store.get('kelime.last', '');
        do { answer = WORDS[R.rand(WORDS.length)]; } while (answer === last && WORDS.length > 1);
        R.store.set('kelime.last', answer);
        guesses = []; curRow = 0; cur = ''; done = false;
        tiles.forEach(function (t) { t.className = 'cell'; t.innerHTML = ''; });
        for (var k in keyEls) if (keyEls.hasOwnProperty(k)) keyEls[k].className = 'key';
        status();
      }
      function status() {
        R.status('Seri ' + R.store.get('kelime.streak', 0) + '<br>Toplam ' + R.store.get('kelime.wins', 0));
      }
      function drawRow() {
        for (var j = 0; j < 5; j++) {
          var t = tiles[curRow * 5 + j];
          t.innerHTML = cur[j] || '';
          t.className = 'cell' + (cur[j] ? ' full' : '');
        }
      }
      function score(guess) {
        var res = ['wx', 'wx', 'wx', 'wx', 'wx'], left = {}, j;
        for (j = 0; j < 5; j++) {
          if (guess[j] === answer[j]) res[j] = 'wg';
          else left[answer[j]] = (left[answer[j]] || 0) + 1;
        }
        for (j = 0; j < 5; j++) {
          if (res[j] === 'wg') continue;
          if (left[guess[j]]) { res[j] = 'wy'; left[guess[j]]--; }
        }
        return res;
      }
      function rank(c) { return c === 'wg' ? 3 : c === 'wy' ? 2 : c === 'wx' ? 1 : 0; }
      function submit() {
        if (done) return;
        if (cur.length < 5) { shake(); return; }
        var res = score(cur), row = curRow, word = cur;
        for (var j = 0; j < 5; j++) {
          (function (j2) {
            R.timeout(function () {
              tiles[row * 5 + j2].className = 'cell ' + res[j2];
              R.beep(400 + rank(res[j2]) * 120, 0.05, 'triangle', 0.03);
            }, j2 * 140);
          })(j);
          var key = keyEls[word[j]];
          if (key) {
            var old = key.className.split(' ')[1] || '';
            if (rank(res[j]) > rank(old)) key.className = 'key ' + res[j];
          }
        }
        guesses.push(word);
        curRow++; cur = '';
        var win = res.join() === 'wg,wg,wg,wg,wg';
        if (win || curRow === 6) {
          done = true;
          var wins = R.store.get('kelime.wins', 0), streak = R.store.get('kelime.streak', 0);
          if (win) { wins++; streak++; } else streak = 0;
          R.store.set('kelime.wins', wins); R.store.set('kelime.streak', streak);
          R.timeout(function () {
            status();
            R.overlay(win ? 'Bildin! 🎉' : 'Olmadı 😕',
              (win ? curRow + '. denemede buldun.' : 'Kelime: <b>' + answer + '</b>') + '<br>Seri: ' + streak,
              [{ label: 'Yeni Kelime', fn: reset }]);
          }, 900);
        }
      }
      function shake() {
        R.beep(150, 0.1, 'square', 0.04);
        for (var j = 0; j < 5; j++) tiles[curRow * 5 + j].style.borderColor = '#ff6b6b';
        R.timeout(function () { for (var j2 = 0; j2 < 5; j2++) tiles[curRow * 5 + j2].style.borderColor = ''; }, 400);
      }
      function press(k) {
        if (done || R.overlayOpen()) return;
        if (k === '⏎') submit();
        else if (k === '⌫') { cur = cur.slice(0, -1); drawRow(); }
        else if (cur.length < 5 && LETTERS.indexOf(k) >= 0) { cur += k; drawRow(); }
      }

      R.tap(kb, function (t) {
        var k = t && t.getAttribute && t.getAttribute('data-k');
        if (k) press(k);
      });
      R.keys(function (k) {
        if (k === 'enter') press('⏎');
        else if (k === 'backspace') press('⌫');
        else if (k.length === 1 && LETTERS.indexOf(k) >= 0) press(k);
        else return false;
        return true;
      });

      reset();
    }
  });
})();
