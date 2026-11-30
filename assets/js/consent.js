// Vidco 17020 - çerez tercihleri
// KVKK Çerez Uygulamaları Rehberi'ne göre: zorunlu olmayan hiçbir araç (GTM, Yandex Metrica)
// ziyaretçi izin vermeden yüklenmez. "Kabul" ve "Reddet" eşit ağırlıkta sunulur, izin her an
// footer'daki "Çerez Tercihleri" bağlantısından geri alınabilir.
// Bu dosya <head> içinde, defer olmadan yüklenir ki Consent Mode varsayılanı GTM'den önce yazılsın.
(function () {
  var KEY = 'vidco_consent';
  var VERSION = 1;                  // Çerez politikası değişince artırın: herkese yeniden sorulur
  var MAX_AGE = 365 * 24 * 3600e3;  // Tercih 12 ay sonra yeniden sorulur
  var GTM_ID = 'GTM-MTF3KW9V';
  var YM_ID = 101089811;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  // Google Consent Mode v2: her şey kapalı başlar
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'denied',
    personalization_storage: 'denied',
    security_storage: 'granted'
  });
  gtag('set', 'ads_data_redaction', true);

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.v === VERSION && Date.now() - c.t < MAX_AGE) return c;
    } catch (e) { /* localStorage kapalı ya da bozuk kayıt */ }
    return null;
  }

  function write(a, m) {
    var c = { v: VERSION, a: !!a, m: !!m, t: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* yalnızca bu sayfa için geçerli olur */ }
    return c;
  }

  var loaded = {};

  function loadGTM() {
    if (loaded.gtm) return;
    loaded.gtm = true;
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
  }

  function loadYandex() {
    if (loaded.ym) return;
    loaded.ym = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(s);
    window.ym(YM_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }

  function apply(c) {
    gtag('consent', 'update', {
      analytics_storage: c.a ? 'granted' : 'denied',
      ad_storage: c.m ? 'granted' : 'denied',
      ad_user_data: c.m ? 'granted' : 'denied',
      ad_personalization: c.m ? 'granted' : 'denied'
    });
    if (c.a) loadYandex();
    // GTM kapsayıcısı Google Ads dönüşüm/yeniden pazarlama etiketlerini taşıdığı için pazarlama iznine bağlı
    if (c.m) loadGTM();
  }

  var YANDEX = /^(_ym|mdd$|yabs-|yandexuid)/;
  var GOOGLE = /^(_ga|_gid|_gat|_gcl|_fbp|_uet)/;

  // İzin verilmeyen kategorinin çerezlerini ve localStorage kayıtlarını siler.
  // deep: üst alan adlarındaki (.vidco.com.tr) çerezleri de siler; yalnızca ziyaretçi iznini geri aldığında kullanılır,
  // çünkü o çerezleri vidco.com.tr ana sitesi de kullanıyor olabilir.
  function clearTrackers(a, m, deep) {
    var drop = function (name) { return (!a && YANDEX.test(name)) || (!m && GOOGLE.test(name)); };
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (!drop(name)) return;
      document.cookie = name + '=; Max-Age=0; path=/';
      for (var i = 0; i < (deep ? parts.length - 1 : 1); i++) {
        document.cookie = name + '=; Max-Age=0; path=/; domain=.' + parts.slice(i).join('.');
      }
    });
    try {
      Object.keys(localStorage).forEach(function (k) { if (drop(k)) localStorage.removeItem(k); });
    } catch (e) { /* yok say */ }
  }

  var current = read();
  if (current) apply(current);
  // Önceki sürümün izinsiz yazdığı ya da sayfa kapanırken geride kalan kayıtları temizle
  clearTrackers(current && current.a, current && current.m, false);

  // ---- Arayüz ----
  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  var POLICY = '/cerez-politikasi';
  var banner, prefs;

  // Kaç kişinin bildirimi gördüğünü ve neyi seçtiğini, kimseyi tanımlamadan yalnızca toplam olarak sayar
  // (functions/api/consent.js). Çerez ya da kimlik yok, üçüncü tarafa gitmez; bu yüzden izinden önce de çalışır.
  function count(action, where, c) {
    try {
      navigator.sendBeacon('/api/consent', JSON.stringify({
        e: action, w: where, s: c ? 'a' + (c.a ? 1 : 0) + 'm' + (c.m ? 1 : 0) : ''
      }));
    } catch (e) { /* sayım kritik değil */ }
  }

  function save(a, m, action, where) {
    var before = current;
    current = write(a, m);
    count(action, where, current);
    hideBanner();
    if (prefs && prefs.open) prefs.close();
    // Daha önce verilen bir izin geri alındıysa yüklenmiş betikler durdurulamaz: temizleyip sayfayı yenileriz
    if ((loaded.ym && !current.a) || (loaded.gtm && !current.m) || (before && ((before.a && !current.a) || (before.m && !current.m)))) {
      clearTrackers(current.a, current.m, true);
      location.reload();
      return;
    }
    apply(current);
  }

  function showBanner() {
    if (!banner) {
      banner = el(
        '<section class="cc-banner" role="region" aria-label="Çerez bildirimi">' +
          '<p><strong>Çerezleri yalnızca izninizle kullanıyoruz.</strong> Sitenin çalışması için gerekli olanlar dışında, ' +
          'ziyaret istatistikleri (analitik) ve reklam ölçümü (pazarlama) için kullanılan çerezler siz izin verirseniz çalışır. ' +
          'Bu çerezlere izin verdiğinizde verileriniz yurt dışındaki hizmet sağlayıcılara aktarılır. ' +
          'Ayrıntılar <a href="' + POLICY + '">Çerez Politikası</a>\'nda.</p>' +
          '<div class="cc-actions">' +
            '<button class="btn btn-sm cc-btn" type="button" data-cc="reject">Tümünü Reddet</button>' +
            '<button class="cc-link" type="button" data-cc="prefs">Tercihleri Yönet</button>' +
            '<button class="btn btn-sm cc-btn cc-accept" type="button" data-cc="accept">Tümünü Kabul Et</button>' +
          '</div>' +
        '</section>'
      );
      document.body.appendChild(banner);
      count('shown', 'banner');
    }
    banner.hidden = false;
    document.documentElement.classList.add('cc-shown');
  }

  function hideBanner() {
    if (banner) banner.hidden = true;
    document.documentElement.classList.remove('cc-shown');
  }

  function row(id, title, text, locked) {
    return '<div class="cc-row">' +
      '<div><strong>' + title + '</strong><p>' + text + '</p></div>' +
      '<label class="cc-switch">' +
        '<input type="checkbox" name="' + id + '"' + (locked ? ' checked disabled' : '') + '>' +
        '<span aria-hidden="true"></span>' +
        '<em class="sr">' + title + '</em>' +
      '</label>' +
    '</div>';
  }

  function openPrefs() {
    if (!prefs) {
      prefs = el(
        '<dialog class="demo cc-prefs" aria-labelledby="cc-title">' +
          '<form class="demo-inner" method="dialog">' +
            '<button class="demo-close" type="button" aria-label="Kapat" data-cc="close">×</button>' +
            '<p class="eyebrow"><span class="slash">/</span> Gizlilik</p>' +
            '<h2 id="cc-title">Çerez tercihleri</h2>' +
            '<p class="demo-lead">Hangi çerezlere izin verdiğinizi buradan seçebilir, verdiğiniz izni dilediğiniz zaman geri alabilirsiniz. ' +
              'Ayrıntılar <a href="' + POLICY + '">Çerez Politikası</a>\'nda.</p>' +
            '<div class="cc-rows">' +
              row('n', 'Zorunlu', 'Sitenin çalışması, çerez tercihinizin hatırlanması ve demo formunun kötüye kullanıma karşı korunması (Cloudflare Turnstile) için gereklidir. Kapatılamaz.', true) +
              row('a', 'Analitik', 'Yandex Metrica ile sayfaların nasıl kullanıldığını ölçeriz. Oturum kaydı ve tıklama haritası da içerir; form alanlarına yazdıklarınız kaydedilmez. Hizmet sağlayıcı yurt dışında olduğundan veriler yurt dışına aktarılır.') +
              row('m', 'Pazarlama', 'Google Ads reklamlarımızın hangi ziyaret ve taleplere dönüştüğünü ölçmemizi ve sitemizi ziyaret edenlere Google ağında reklam göstermemizi (yeniden pazarlama) sağlar. Hizmet sağlayıcı yurt dışında olduğundan veriler yurt dışına aktarılır.') +
            '</div>' +
            '<div class="cc-actions">' +
              '<button class="btn btn-sm cc-btn" type="button" data-cc="reject">Tümünü Reddet</button>' +
              '<button class="btn btn-sm btn-ghost" type="button" data-cc="save">Seçimlerimi Kaydet</button>' +
              '<button class="btn btn-sm cc-btn cc-accept" type="button" data-cc="accept">Tümünü Kabul Et</button>' +
            '</div>' +
          '</form>' +
        '</dialog>'
      );
      document.body.appendChild(prefs);
      prefs.addEventListener('click', function (e) { if (e.target === prefs) prefs.close(); });
    }
    var f = prefs.querySelector('form');
    f.elements.a.checked = !!(current && current.a);
    f.elements.m.checked = !!(current && current.m);
    if (typeof prefs.showModal === 'function') prefs.showModal(); else prefs.setAttribute('open', '');
  }

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-cc-open]');
    if (opener) { e.preventDefault(); openPrefs(); return; }
    var b = e.target.closest('[data-cc]');
    if (!b) return;
    var act = b.dataset.cc;
    var where = b.closest('.cc-prefs') ? 'prefs' : 'banner';
    if (act === 'accept') save(true, true, act, where);
    else if (act === 'reject') save(false, false, act, where);
    else if (act === 'prefs') openPrefs();
    else if (act === 'close') prefs.close();
    else if (act === 'save') { var f = prefs.querySelector('form'); save(f.elements.a.checked, f.elements.m.checked, act, where); }
  });

  function init() { if (!current) showBanner(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.vidcoConsent = {
    open: openPrefs,
    get: function () { return current; },
    // Demo formundaki isteğe bağlı kutu: yalnızca pazarlama iznini ekler, analitik tercihi olduğu gibi kalır
    grantMarketing: function () { save(!!(current && current.a), true, 'form', 'form'); }
  };
})();
