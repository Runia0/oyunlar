// Bilgi yarışmaları: bayraklar, başkentler, plakalar, Türkiye bilgileri
(function () {
  'use strict';
  function pairs(s) { return s.split('|').map(function (p) { var x = p.split('='); return { q: x[0], a: x[1] }; }); }

  R.quiz({
    id: 'bayrak', name: 'Bayrak Bil', icon: '🏳️', color: '#e53935', desc: 'Hangi ülkenin bayrağı?', ask: 'Bu hangi ülkenin bayrağı?', big: true,
    items: pairs('🇹🇷=Türkiye|🇩🇪=Almanya|🇫🇷=Fransa|🇮🇹=İtalya|🇪🇸=İspanya|🇬🇧=Birleşik Krallık|🇺🇸=ABD|🇯🇵=Japonya|🇨🇳=Çin|🇰🇷=Güney Kore|' +
      '🇧🇷=Brezilya|🇦🇷=Arjantin|🇲🇽=Meksika|🇨🇦=Kanada|🇷🇺=Rusya|🇺🇦=Ukrayna|🇬🇷=Yunanistan|🇧🇬=Bulgaristan|🇦🇿=Azerbaycan|🇬🇪=Gürcistan|' +
      '🇮🇷=İran|🇮🇶=Irak|🇸🇾=Suriye|🇸🇦=Suudi Arabistan|🇪🇬=Mısır|🇲🇦=Fas|🇳🇬=Nijerya|🇿🇦=Güney Afrika|🇮🇳=Hindistan|🇵🇰=Pakistan|' +
      '🇦🇺=Avustralya|🇳🇿=Yeni Zelanda|🇸🇪=İsveç|🇳🇴=Norveç|🇫🇮=Finlandiya|🇩🇰=Danimarka|🇳🇱=Hollanda|🇧🇪=Belçika|🇨🇭=İsviçre|🇦🇹=Avusturya|' +
      '🇵🇱=Polonya|🇵🇹=Portekiz|🇮🇪=İrlanda|🇨🇿=Çekya|🇭🇺=Macaristan|🇷🇴=Romanya|🇰🇿=Kazakistan|🇺🇿=Özbekistan|🇹🇲=Türkmenistan|🇰🇬=Kırgızistan|' +
      '🇯🇴=Ürdün|🇱🇧=Lübnan|🇶🇦=Katar|🇦🇪=Birleşik Arap Emirlikleri|🇮🇩=Endonezya|🇲🇾=Malezya|🇹🇭=Tayland|🇻🇳=Vietnam|🇵🇭=Filipinler|🇨🇱=Şili|' +
      '🇨🇴=Kolombiya|🇵🇪=Peru|🇨🇺=Küba|🇯🇲=Jamaika|🇮🇸=İzlanda|🇭🇷=Hırvatistan|🇷🇸=Sırbistan|🇧🇦=Bosna-Hersek|🇦🇱=Arnavutluk|🇲🇰=Kuzey Makedonya')
  });

  R.quiz({
    id: 'baskent', name: 'Başkentler', icon: '🏛️', color: '#5c6bc0', desc: 'Ülkelerin başkentleri', ask: 'Başkenti neresi?',
    items: pairs('Türkiye=Ankara|Almanya=Berlin|Fransa=Paris|İtalya=Roma|İspanya=Madrid|Birleşik Krallık=Londra|ABD=Washington|Japonya=Tokyo|Çin=Pekin|' +
      'Güney Kore=Seul|Brezilya=Brasília|Arjantin=Buenos Aires|Kanada=Ottawa|Rusya=Moskova|Ukrayna=Kiev|Yunanistan=Atina|Bulgaristan=Sofya|' +
      'Azerbaycan=Bakü|Gürcistan=Tiflis|İran=Tahran|Irak=Bağdat|Mısır=Kahire|Fas=Rabat|Hindistan=Yeni Delhi|Pakistan=İslamabad|Avustralya=Kanberra|' +
      'İsveç=Stockholm|Norveç=Oslo|Finlandiya=Helsinki|Danimarka=Kopenhag|Hollanda=Amsterdam|Belçika=Brüksel|İsviçre=Bern|Avusturya=Viyana|' +
      'Polonya=Varşova|Portekiz=Lizbon|İrlanda=Dublin|Çekya=Prag|Macaristan=Budapeşte|Romanya=Bükreş|Kazakistan=Astana|Özbekistan=Taşkent|' +
      'Türkmenistan=Aşkabat|Kırgızistan=Bişkek|Ürdün=Amman|Lübnan=Beyrut|Katar=Doha|Endonezya=Cakarta|Tayland=Bangkok|Vietnam=Hanoi|Şili=Santiago|' +
      'Peru=Lima|Küba=Havana|Meksika=Meksiko|İzlanda=Reykjavik|Hırvatistan=Zagreb|Sırbistan=Belgrad|Arnavutluk=Tiran|Nijerya=Abuja|Kenya=Nairobi')
  });

  R.quiz({
    id: 'plaka', name: 'Plaka Bil', icon: '🚘', color: '#1e88e5', desc: '81 ilin plakası', ask: 'Bu plaka hangi ilin?', big: true,
    items: ('Adana Adıyaman Afyonkarahisar Ağrı Amasya Ankara Antalya Artvin Aydın Balıkesir Bilecik Bingöl Bitlis Bolu Burdur Bursa Çanakkale Çankırı Çorum ' +
      'Denizli Diyarbakır Edirne Elazığ Erzincan Erzurum Eskişehir Gaziantep Giresun Gümüşhane Hakkari Hatay Isparta Mersin İstanbul İzmir Kars Kastamonu ' +
      'Kayseri Kırklareli Kırşehir Kocaeli Konya Kütahya Malatya Manisa Kahramanmaraş Mardin Muğla Muş Nevşehir Niğde Ordu Rize Sakarya Samsun Siirt ' +
      'Sinop Sivas Tekirdağ Tokat Trabzon Tunceli Şanlıurfa Uşak Van Yozgat Zonguldak Aksaray Bayburt Karaman Kırıkkale Batman Şırnak Bartın Ardahan ' +
      'Iğdır Yalova Karabük Kilis Osmaniye Düzce').split(' ').map(function (il, k) { return { q: (k < 9 ? '0' : '') + (k + 1), a: il }; })
  });

  R.quiz({
    id: 'turkiye', name: 'Türkiye Bilgi', icon: '🇹🇷', color: '#c62828', desc: 'Türkiye hakkında sorular', ask: '', time: 12,
    items: pairs('Türkiye\'nin en yüksek dağı?=Ağrı Dağı|Türkiye\'nin en büyük gölü?=Van Gölü|Türkiye\'nin en uzun nehri (yalnızca sınırları içinde)?=Kızılırmak|' +
      'Türkiye\'nin en kalabalık şehri?=İstanbul|Türkiye\'nin yüzölçümü en büyük ili?=Konya|Peribacaları hangi bölgede?=Kapadokya|Pamukkale hangi ilde?=Denizli|' +
      'Sümela Manastırı hangi ilde?=Trabzon|Nemrut Dağı heykelleri hangi ilde?=Adıyaman|Göbeklitepe hangi ilde?=Şanlıurfa|Efes Antik Kenti hangi ilde?=İzmir|' +
      'Mevlana Müzesi hangi ilde?=Konya|Safranbolu evleri hangi ilde?=Karabük|Ani Harabeleri hangi ilde?=Kars|Palandöken Dağı hangi ilde?=Erzurum|' +
      'Uludağ hangi ilde?=Bursa|Ölüdeniz hangi ilde?=Muğla|Ayasofya hangi ilde?=İstanbul|Truva Antik Kenti hangi ilde?=Çanakkale|Zeugma Mozaik Müzesi hangi ilde?=Gaziantep|' +
      'Hasankeyf hangi ilde?=Batman|Ishak Paşa Sarayı hangi ilde?=Ağrı|Divriği Ulu Camii hangi ilde?=Sivas|Hattuşa hangi ilde?=Çorum|Akdamar Adası hangi ilde?=Van|' +
      'Cumhuriyet hangi yıl ilan edildi?=1923|TBMM hangi yıl açıldı?=1920|İstiklal Marşı\'nın şairi?=Mehmet Akif Ersoy|Türkiye\'nin başkenti?=Ankara|' +
      'Türkiye kaç ile sahip?=81|Türkiye kaç coğrafi bölgeye ayrılır?=7|İstanbul Boğazı hangi iki denizi bağlar?=Karadeniz ve Marmara|Çanakkale Boğazı hangi iki denizi bağlar?=Marmara ve Ege')
  });
})();
