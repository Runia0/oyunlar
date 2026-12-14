/*
 * Runia0 Hikaye Motoru — seçimli, zor, çok sonlu hikayeler
 *
 * Hikaye verisi:
 *   R.story({ id, name, icon, color, desc, bg,
 *     stats: { can: 3, ... },               // başlangıç değerleri
 *     show: [['can','❤️'], ...],            // üstte gösterilenler
 *     lethal: ['can'],                       // 0'a düşerse ölüm düğümüne gidilir
 *     death: 'olum',                         // ölüm düğümü
 *     start: 'a1',
 *     nodes: { id: { e:'🌙', t:'metin', c:[seçimler], timer: 8, to:'süre dolunca', end:{ n:'Son adı', k:'good|bad|mid' } } }
 *   })
 * Seçim: { t:'metin', to:'düğüm', fx:{can:-1}, get:'eşya', lose:'eşya', set:'bayrak',
 *          need:'eşya', nf:'gerekli bayrak', no:'olmaması gereken bayrak', min:{stat:değer},
 *          ch:0.5, bonus:'stat', fail:'düğüm' }  — ch: başarı şansı (bonus stat'ın her puanı +%10)
 */
(function () {
  'use strict';

  R.story = function (S) {
    var endIds = [];
    for (var k in S.nodes) if (S.nodes.hasOwnProperty(k) && S.nodes[k].end) endIds.push(k);

    R.register({
      id: 'hk_' + S.id, name: S.name, icon: S.icon, color: S.color, desc: S.desc, cat: 'hikaye',
      bestText: function () {
        var f = R.store.get('hk.' + S.id + '.ends', {}), n = 0;
        for (var e in f) if (f.hasOwnProperty(e)) n++;
        return n ? 'Sonlar: ' + n + '/' + endIds.length : endIds.length + ' farklı son';
      },
      start: function (stage) {
        var sz = R.size();
        var st, node, typing = null, timerLeft = 0, timerMax = 0;
        var wrap = R.el('div', 'hk');
        wrap.style.width = Math.min(sz.w - 16, 520) + 'px';
        wrap.style.height = (sz.h - 16) + 'px';
        if (S.bg) wrap.style.background = S.bg;
        var bar = R.el('div', 'hk-stats');
        var scene = R.el('div', 'hk-scene');
        var emo = R.el('div', 'hk-emo');
        var txt = R.el('div', 'hk-text');
        var tbar = R.el('div', 'hk-timer', '<i></i>');
        tbar.style.display = 'none';
        var choices = R.el('div', 'hk-choices');
        scene.appendChild(emo); scene.appendChild(txt);
        wrap.appendChild(bar); wrap.appendChild(scene); wrap.appendChild(tbar); wrap.appendChild(choices);
        stage.appendChild(wrap);

        function fresh() {
          var s = { stats: {}, items: [], flags: {}, node: S.start, steps: 0 };
          for (var k2 in S.stats) if (S.stats.hasOwnProperty(k2)) s.stats[k2] = S.stats[k2];
          return s;
        }
        function save() { R.store.set('hk.' + S.id + '.save', st); }
        function foundEnds() { return R.store.get('hk.' + S.id + '.ends', {}); }

        function renderStats() {
          var h = '';
          (S.show || []).forEach(function (p) {
            var v = st.stats[p[0]];
            h += '<span class="' + (S.lethal && S.lethal.indexOf(p[0]) >= 0 && v <= 1 ? 'low' : '') + '">' + p[1] + ' ' + v + '</span>';
          });
          if (st.items.length) h += '<span class="inv">🎒 ' + st.items.join(', ') + '</span>';
          bar.innerHTML = h;
          var f = foundEnds(), n = 0; for (var e in f) if (f.hasOwnProperty(e)) n++;
          R.status('Sonlar ' + n + '/' + endIds.length + '<br>Adım ' + st.steps);
        }
        function ok(c) {
          if (c.need && st.items.indexOf(c.need) < 0) return 'need';
          if (c.nf && !st.flags[c.nf]) return 'hide';
          if (c.no && st.flags[c.no]) return 'hide';
          if (c.min) for (var k3 in c.min) if (c.min.hasOwnProperty(k3) && (st.stats[k3] || 0) < c.min[k3]) return 'min';
          return 'ok';
        }
        function chanceOf(c) { return Math.max(0.05, Math.min(0.95, c.ch + (c.bonus ? (st.stats[c.bonus] || 0) * 0.1 : 0))); }

        function typeText(html, done) {
          // harf harf yaz; dokununca hepsi görünür
          clearInterval(typing);
          var plain = html, i = 0;
          txt.innerHTML = '';
          var speed = plain.length > 260 ? 2 : 1;
          typing = setInterval(function () {
            i += speed * 2;
            if (i >= plain.length) { clearInterval(typing); typing = null; txt.innerHTML = plain; done(); return; }
            // etiketleri bölmeden kes
            var cut = plain.slice(0, i), open = cut.lastIndexOf('<'), close = cut.lastIndexOf('>');
            if (open > close) return;
            txt.innerHTML = cut + '<span class="cur">▍</span>';
          }, 16);
          txt.onclick = function () { if (typing) { clearInterval(typing); typing = null; txt.innerHTML = plain; done(); } };
        }

        function go(id, effectMsg) {
          node = S.nodes[id];
          if (!node) { node = { e: '❓', t: 'Hikayede bir boşluk var (' + id + ').', end: { n: 'Kayıp sayfa', k: 'mid' } }; }
          st.node = id; st.steps++;
          save();
          renderStats();
          choices.innerHTML = '';
          tbar.style.display = 'none';
          emo.innerHTML = node.e || '';
          emo.className = 'hk-emo in';
          void emo.offsetWidth;
          var body = (effectMsg ? '<div class="hk-fx">' + effectMsg + '</div>' : '') + node.t;
          if (node.end) {
            var f = foundEnds(), isNew = !f[id];
            f[id] = 1; R.store.set('hk.' + S.id + '.ends', f);
            R.store.set('hk.' + S.id + '.save', null);
            body += '<div class="hk-end ' + node.end.k + '">' + (node.end.k === 'good' ? '🏆' : node.end.k === 'bad' ? '💀' : '🌗') +
              ' SON: ' + node.end.n + (isNew ? ' <b>YENİ!</b>' : '') + '</div>';
            R.beep(node.end.k === 'bad' ? 110 : 660, 0.4, node.end.k === 'bad' ? 'sawtooth' : 'triangle', 0.06);
            typeText(body, function () { showEnd(); });
            return;
          }
          typeText(body, showChoices);
        }

        function showChoices() {
          choices.innerHTML = '';
          node.c.forEach(function (c, i) {
            var o = ok(c);
            if (o === 'hide') return;
            var label = c.t;
            if (c.ch) label += ' <small>🎲 %' + Math.round(chanceOf(c) * 100) + '</small>';
            if (o === 'need') label += ' <small>🔒 ' + c.need + ' gerekli</small>';
            if (o === 'min') { var mk = Object.keys(c.min)[0]; label += ' <small>🔒 ' + statName(mk) + ' ' + c.min[mk] + '+</small>'; }
            var b = R.el('button', 'hk-btn' + (o !== 'ok' ? ' lock' : ''), label);
            b.style.webkitAnimationDelay = b.style.animationDelay = (i * 0.07) + 's';
            if (o === 'ok') b.addEventListener('click', function () { pick(c); }, false);
            choices.appendChild(b);
          });
          if (node.timer) startTimer(node.timer, node.to);
        }
        function statName(k4) {
          var p = (S.show || []).filter(function (x) { return x[0] === k4; })[0];
          return p ? p[1] : k4;
        }
        function startTimer(sec, to) {
          timerMax = timerLeft = sec;
          tbar.style.display = '';
          tbar.firstChild.style.width = '100%';
          clearInterval(R._hkT);
          R._hkT = setInterval(function () {
            timerLeft -= 0.1;
            tbar.firstChild.style.width = Math.max(0, timerLeft / timerMax * 100) + '%';
            if (timerLeft <= 3 && Math.abs(timerLeft - Math.round(timerLeft)) < 0.05) R.beep(880, 0.04, 'square', 0.03);
            if (timerLeft <= 0) { clearInterval(R._hkT); go(to, '⏱️ Süre doldu!'); }
          }, 100);
        }
        function pick(c) {
          clearInterval(R._hkT);
          R.beep(420, 0.05, 'triangle', 0.04);
          var msg = [];
          var to = c.to;
          if (c.ch) {
            var p = chanceOf(c), win = Math.random() < p;
            msg.push(win ? '🎲 Başardın!' : '🎲 Olmadı…');
            if (!win) to = c.fail;
          }
          if (!c.ch || to === c.to) {
            if (c.fx) for (var k5 in c.fx) if (c.fx.hasOwnProperty(k5)) {
              st.stats[k5] = (st.stats[k5] || 0) + c.fx[k5];
              msg.push(statName(k5) + ' ' + (c.fx[k5] > 0 ? '+' : '') + c.fx[k5]);
            }
            if (c.get && st.items.indexOf(c.get) < 0) { st.items.push(c.get); msg.push('🎒 ' + c.get + ' alındı'); }
            if (c.lose) { var ix = st.items.indexOf(c.lose); if (ix >= 0) st.items.splice(ix, 1); }
            if (c.set) st.flags[c.set] = 1;
          } else if (c.ffx) {
            for (var k6 in c.ffx) if (c.ffx.hasOwnProperty(k6)) { st.stats[k6] = (st.stats[k6] || 0) + c.ffx[k6]; msg.push(statName(k6) + ' ' + c.ffx[k6]); }
          }
          // ölüm kontrolü
          if (S.lethal) for (var j = 0; j < S.lethal.length; j++) if (st.stats[S.lethal[j]] <= 0) { to = S.death; break; }
          go(to, msg.join(' · '));
        }
        function showEnd() {
          choices.innerHTML = '';
          var f = foundEnds();
          var list = '';
          endIds.forEach(function (id) {
            var n2 = S.nodes[id].end;
            list += '<div class="hk-el ' + (f[id] ? n2.k : 'unk') + '">' + (f[id] ? n2.n : '???') + '</div>';
          });
          var again = R.el('button', 'hk-btn', '↺ Baştan başla');
          again.addEventListener('click', function () { st = fresh(); go(S.start); }, false);
          var ends = R.el('div', 'hk-ends', '<div class="muted">Bulunan sonlar</div>' + list);
          choices.appendChild(again);
          choices.appendChild(ends);
        }

        this.stop = function () { clearInterval(R._hkT); clearInterval(typing); };

        var saved = R.store.get('hk.' + S.id + '.save', null);
        if (saved && saved.node && S.nodes[saved.node] && !S.nodes[saved.node].end) {
          st = saved;
          R.overlay(S.icon + ' ' + S.name, 'Kaldığın yerden devam etmek ister misin?', [
            { label: 'Yeni başla', ghost: true, fn: function () { st = fresh(); go(S.start); } },
            { label: 'Devam et', fn: function () { st.steps--; go(st.node); } }
          ]);
        } else {
          st = fresh();
          R.overlay(S.icon + ' ' + S.name, (S.intro || S.desc) + '<br><br><span class="small">Kararların kalıcı. Geri alma yok. ' + endIds.length + ' farklı son var.</span>',
            [{ label: 'Başla', fn: function () { go(S.start); } }]);
        }
      }
    });
  };
})();
