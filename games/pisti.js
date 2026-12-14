// Pişti — bilgisayara karşı klasik Türk kâğıt oyunu (151 puana ilk ulaşan)
(function () {
  'use strict';
  var SU = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function deck() { var d = []; for (var s = 0; s < 4; s++) for (var r = 0; r < 13; r++) d.push({ s: s, r: r }); return R.shuffle(d); }
  function pts(c) { if (c.r === 0 || c.r === 10) return 1; if (c.s === 3 && c.r === 1) return 2; if (c.s === 2 && c.r === 9) return 3; return 0; }
  function cardHtml(c, cls) { return '<div class="pc ' + (cls || '') + (c.s === 1 || c.s === 2 ? ' red' : '') + '"><b>' + RK[c.r] + '</b><i>' + SU[c.s] + '</i></div>'; }

  R.register({
    id: 'pisti', name: 'Pişti', icon: '🃏', color: '#2e7d32', desc: 'Bilgisayara karşı, 151 puan', cat: 'masa',
    bestText: function () { var w = R.store.get('pisti.w', 0); return w ? w + ' galibiyet' : 'Klasik kâğıt oyunu'; },
    start: function (stage) {
      var top = R.el('div', 'pt-ai'), mid = R.el('div', 'pt-mid'), info = R.el('div', 'small pt-info'), hand = R.el('div', 'pt-hand');
      stage.appendChild(top); stage.appendChild(info); stage.appendChild(mid); stage.appendChild(hand);
      var dk, pile, me, ai, myCap, aiCap, myP, aiP, lastTaker, tot = [0, 0], busy, seen;
      function newMatch() { tot = [0, 0]; newHand(); }
      function newHand() {
        dk = deck(); pile = dk.splice(0, 4);
        // ilk açık kart vale olursa değiştir
        while (pile[3].r === 10) { dk.push(pile.pop()); R.shuffle(dk); pile.push(dk.shift()); }
        myCap = []; aiCap = []; myP = 0; aiP = 0; lastTaker = null; busy = false; seen = {};
        pile.slice(3).forEach(function (c) { seen[c.r] = (seen[c.r] || 0) + 1; });
        deal(); render('Kartını seç');
      }
      function deal() { me = dk.splice(0, 4); ai = dk.splice(0, 4); }
      function render(msg) {
        top.innerHTML = ai.map(function () { return '<div class="pc back"></div>'; }).join('');
        var t = pile.length ? pile[pile.length - 1] : null;
        mid.innerHTML = '<div class="pt-pile">' + (pile.length > 1 ? '<div class="pc back under"></div>' : '') + (t ? cardHtml(t) : '<div class="pc empty"></div>') + '<span>' + pile.length + '</span></div>' +
          '<div class="pt-deck">' + (dk.length ? '<div class="pc back"></div><span>' + dk.length + '</span>' : '') + '</div>';
        hand.innerHTML = me.map(function (c, i) { return cardHtml(c, 'mine" data-i="' + i); }).join('');
        info.innerHTML = msg || '';
        R.status('Sen ' + (tot[0]) + ' · YZ ' + tot[1] + '<br>El: ' + score(myCap, myP) + '–' + score(aiCap, aiP));
      }
      function score(cap, p) { var s = p; cap.forEach(function (c) { s += pts(c); }); return s; }
      function play(who, i) {
        var hnd = who === 0 ? me : ai, c = hnd.splice(i, 1)[0], t = pile[pile.length - 1], msg = '';
        seen[c.r] = (seen[c.r] || 0) + 1;
        if (t && (t.r === c.r || c.r === 10)) {
          var pisti = pile.length === 1 && t.r === c.r;
          pile.push(c);
          var cap = who === 0 ? myCap : aiCap;
          pile.forEach(function (x) { cap.push(x); }); pile = [];
          if (pisti) { if (who === 0) myP += c.r === 10 ? 20 : 10; else aiP += c.r === 10 ? 20 : 10; msg = (who === 0 ? 'PİŞTİ! ' : 'YZ pişti yaptı! ') + (c.r === 10 ? '+20' : '+10'); R.beep(990, 0.3, 'triangle', 0.06); }
          else { msg = (who === 0 ? 'Aldın' : 'YZ aldı'); R.beep(who === 0 ? 700 : 300, 0.1, 'triangle', 0.04); }
          lastTaker = who;
        } else { pile.push(c); R.beep(500, 0.03, 'square', 0.02); }
        return msg;
      }
      function aiChoose() {
        var t = pile[pile.length - 1], i, best = -1, bs = -1e9;
        for (i = 0; i < ai.length; i++) {
          var c = ai[i], s = 0;
          if (t && c.r === t.r) { s = 100 + pile.length * 5 + (pile.length === 1 ? 200 : 0); pile.forEach(function (x) { s += pts(x) * 20; }); }
          else if (c.r === 10 && t) { s = pile.length >= 3 ? 60 + pile.length * 5 : -50; pile.forEach(function (x) { s += pts(x) * 20; }); }
          else {
            // rakibin alma ihtimali düşük kartları at: çok görülen değerleri tercih et
            s = (seen[c.r] || 0) * 10 - pts(c) * 30 - (c.r === 10 ? 200 : 0);
            if (!pile.length) s += (seen[c.r] || 0) >= 2 ? 15 : -10;
          }
          if (s > bs) { bs = s; best = i; }
        }
        return best;
      }
      function step(i) {
        if (busy || R.overlayOpen()) return;
        busy = true;
        var m = play(0, i); render(m || '…');
        R.timeout(function () {
          var m2 = play(1, aiChoose());
          if (!me.length && !ai.length) {
            if (dk.length) { deal(); }
            else return finishHand(m2);
          }
          busy = false; render(m2 || 'Sıra sende');
        }, 750);
      }
      function finishHand(m) {
        if (pile.length && lastTaker !== null) { var cap = lastTaker === 0 ? myCap : aiCap; pile.forEach(function (x) { cap.push(x); }); pile = []; }
        var a = score(myCap, myP), b = score(aiCap, aiP);
        if (myCap.length > aiCap.length) a += 3; else if (aiCap.length > myCap.length) b += 3;
        tot[0] += a; tot[1] += b;
        render(m);
        var txt = 'Bu el: Sen ' + a + ' – ' + b + ' YZ<br>Kart: ' + myCap.length + ' – ' + aiCap.length + '<br><b>Toplam: ' + tot[0] + ' – ' + tot[1] + '</b>';
        if (tot[0] >= 151 || tot[1] >= 151) {
          var won = tot[0] > tot[1]; if (won) R.store.set('pisti.w', R.store.get('pisti.w', 0) + 1);
          R.overlay(won ? '🏆 Maçı kazandın!' : 'YZ kazandı', txt, [{ label: 'Yeni maç', fn: newMatch }]);
        } else R.overlay('El bitti', txt, [{ label: 'Sonraki el', fn: newHand }]);
      }
      R.tap(hand, function (t) { while (t && t !== hand && !(t.getAttribute && t.getAttribute('data-i'))) t = t.parentNode; if (t && t !== hand) step(+t.getAttribute('data-i')); });
      R.keys(function (k) { if (/^[1-4]$/.test(k) && me[+k - 1]) { step(+k - 1); return true; } return false; });
      newMatch();
      R.overlay('🃏 Pişti', 'Ortadaki kartla aynı değerde kart atarsan yığını alırsın. Vale (J) her zaman alır. Yerde tek kart varken aynısıyla alırsan PİŞTİ: +10 (valeyle +20).<br>As ve vale 1, ♣2 2 puan, ♦10 3 puan, çok kart alan +3. 151\'e ilk ulaşan kazanır.', [{ label: 'Başla', fn: function () {} }]);
    }
  });
})();
