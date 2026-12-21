/* Fika Barber – sdílený skript (homepage, /vouchery, EN verze) */
(function () {
  'use strict';

  /* ===== NASTAVENÍ =====
     metaPixelId: ID Meta (Facebook) pixelu z Meta Business Suite. Prázdné = pixel se nenačte. */
  var CONFIG = {
    metaPixelId: '268373826887819',
    stickyAfter: 500 // px scrollu, po kterých se vysune spodní lišta
  };

  /* ---------- Náhled ze souboru (file://): odkazy na složky doplnit o index.html ---------- */
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/^(https?:|mailto:|tel:|#)/.test(h)) return;
      var parts = h.split('#');
      if (parts[0] === '' || parts[0].slice(-1) === '/') {
        a.setAttribute('href', parts[0] + 'index.html' + (parts.length > 1 ? '#' + parts[1] : ''));
      }
    });
  }

  /* Měření běží jen na fika-barber.cz a jen se souhlasem z cookie lišty (prostředí a souhlas
     načítá skript Google Analytics v <head>); ?ga=test ho zapne na testu jen pro GA v ladicím režimu. */
  var TRACK = window.FIKA_TRACKING || { enabled: false, test: false, consent: null, loadGA: function () { } };
  // starší stránka z cache bez načtení souhlasu v <head>: přečíst souhlas zde
  if (!('consent' in TRACK)) {
    try {
      var cm = document.cookie.match(/(?:^|; )fika_consent=([^;]*)/);
      var cv = JSON.parse(cm ? decodeURIComponent(cm[1]) : localStorage.getItem('fikaConsent'));
      TRACK.consent = cv && cv.v === 1 && Date.now() - cv.ts < 365 * 864e5 ? cv : null;
    } catch (e) { TRACK.consent = null; }
  }
  if (typeof TRACK.loadGA !== 'function') TRACK.loadGA = function () { };

  /* ---------- Meta pixel (jen s vyplněným ID, na produkci a se souhlasem s marketingem) ---------- */
  function loadPixel() {
    if (!CONFIG.metaPixelId || !TRACK.enabled || TRACK.test || window.fbq) return;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', CONFIG.metaPixelId);
    window.fbq('track', 'PageView');
  }

  function gaEvent(name, params) { if (TRACK.gaLoaded) window.gtag('event', name, params || {}); }
  function fbEvent(type, name, params) { if (typeof window.fbq === 'function') window.fbq(type, name, params || {}); }

  /* ---------- Cookie lišta (souhlas s analytickými a marketingovými cookies) ----------
     Volba se ukládá do cookie "fika_consent" (a localStorage) na 12 měsíců; změnit jde odkazem v patičce. */
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  var T = EN ? {
    label: 'Cookie consent', title: 'Cookies',
    text: 'This site uses essential cookies to work. Analytics (Google Analytics) and marketing (Meta Pixel) cookies are used only with consent – they show how the site is used and measure ads on Facebook and Instagram. The choice can be changed anytime via “Cookie settings” in the footer.',
    accept: 'Accept all', reject: 'Reject all', settings: 'Settings', save: 'Save choices',
    nec: 'Essential', necD: 'Stores the cookie choice. Always on.',
    ana: 'Analytics', anaD: 'Google Analytics: site traffic and booking clicks. Data is processed by Google.',
    mkt: 'Marketing', mktD: 'Meta Pixel: measuring and targeting ads on Facebook and Instagram. Data is processed by Meta.'
  } : {
    label: 'Souhlas s cookies', title: 'Cookies',
    text: 'Web používá nezbytné cookies pro svůj chod. Analytické (Google Analytics) a marketingové (Meta pixel) cookies se použijí jen se souhlasem – ukazují, jak se web používá, a měří reklamu na Facebooku a Instagramu. Volbu jde kdykoli změnit odkazem „Nastavení cookies“ v patičce.',
    accept: 'Přijmout vše', reject: 'Odmítnout vše', settings: 'Nastavení', save: 'Uložit výběr',
    nec: 'Nezbytné', necD: 'Uložení volby cookies. Vždy zapnuté.',
    ana: 'Analytické', anaD: 'Google Analytics: návštěvnost webu a kliky na rezervaci. Data zpracovává Google.',
    mkt: 'Marketingové', mktD: 'Meta pixel: měření a cílení reklam na Facebooku a Instagramu. Data zpracovává Meta.'
  };

  function applyConsent(c) {
    if (c && c.analytics) TRACK.loadGA();
    if (c && c.marketing) loadPixel();
  }

  function clearTrackingCookies() {
    var host = location.hostname, domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    document.cookie.split(';').forEach(function (kv) {
      var name = kv.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_fbp|_fbc)/.test(name)) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function saveConsent(analytics, marketing) {
    var prev = TRACK.consent;
    var c = { v: 1, ts: Date.now(), analytics: !!analytics, marketing: !!marketing };
    // uložit do cookie (sdílí se mezi všemi stránkami webu) i do localStorage jako zálohu
    document.cookie = 'fika_consent=' + encodeURIComponent(JSON.stringify(c)) + '; Max-Age=31536000; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    try { localStorage.setItem('fikaConsent', JSON.stringify(c)); } catch (e) { }
    TRACK.consent = c;
    closeBanner();
    var revoked = prev && ((prev.analytics && !c.analytics) || (prev.marketing && !c.marketing));
    if (revoked && (TRACK.gaLoaded || window.fbq)) {
      // odvolaný souhlas: smazat cookies měření a načíst stránku znovu bez skriptů měření
      clearTrackingCookies();
      location.reload();
      return;
    }
    if (revoked) clearTrackingCookies();
    applyConsent(c);
  }

  var banner = null;
  function closeBanner() {
    if (!banner) return;
    banner.remove();
    banner = null;
    document.body.classList.remove('has-cookie-banner');
  }

  function openBanner(showSettings) {
    closeBanner();
    var c = TRACK.consent || { analytics: false, marketing: false };
    banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', T.label);
    banner.innerHTML =
      '<div class="inner">' +
        '<div class="cookie-text"><h2>' + T.title + '</h2><p>' + T.text + '</p></div>' +
        '<div class="cookie-options"' + (showSettings ? '' : ' hidden') + '>' +
          '<label><input type="checkbox" checked disabled> <span><b>' + T.nec + '</b>' + T.necD + '</span></label>' +
          '<label><input type="checkbox" name="analytics"' + (c.analytics ? ' checked' : '') + '> <span><b>' + T.ana + '</b>' + T.anaD + '</span></label>' +
          '<label><input type="checkbox" name="marketing"' + (c.marketing ? ' checked' : '') + '> <span><b>' + T.mkt + '</b>' + T.mktD + '</span></label>' +
        '</div>' +
        '<div class="cookie-actions">' +
          '<button type="button" class="btn cookie-btn" data-c="accept">' + T.accept + '</button>' +
          '<button type="button" class="btn cookie-btn" data-c="reject">' + T.reject + '</button>' +
          '<button type="button" class="btn cookie-btn cookie-btn-alt" data-c="' + (showSettings ? 'save' : 'settings') + '">' + (showSettings ? T.save : T.settings) + '</button>' +
        '</div>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]');
      if (!b) return;
      var act = b.getAttribute('data-c');
      if (act === 'accept') saveConsent(true, true);
      else if (act === 'reject') saveConsent(false, false);
      else if (act === 'settings') {
        banner.querySelector('.cookie-options').hidden = false;
        b.setAttribute('data-c', 'save');
        b.textContent = T.save;
        banner.querySelector('input[name="analytics"]').focus();
      } else if (act === 'save') {
        saveConsent(banner.querySelector('input[name="analytics"]').checked, banner.querySelector('input[name="marketing"]').checked);
      }
    });
    document.body.appendChild(banner);
    document.body.classList.add('has-cookie-banner');
  }

  document.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
    b.addEventListener('click', function () { openBanner(true); if (banner) banner.querySelector('h2').scrollIntoView({ block: 'nearest' }); });
  });

  if (TRACK.consent) applyConsent(TRACK.consent);
  else openBanner(false);

  /* ---------- Měření kliků: data-track="booking" | "voucher" ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-track]') : null;
    if (!el) return;
    var kind = el.getAttribute('data-track');
    var where = el.getAttribute('data-track-location') || '';
    if (kind === 'booking') {
      gaEvent('booking_click', { link_url: el.href, location: where, service: el.getAttribute('data-service') || '' });
      fbEvent('track', 'Schedule', { content_name: el.getAttribute('data-service') || 'booking' });
    } else if (kind === 'voucher') {
      var value = parseFloat(el.getAttribute('data-value')) || undefined;
      var name = el.getAttribute('data-voucher') || 'voucher';
      gaEvent('begin_checkout', { currency: 'CZK', value: value, items: [{ item_name: 'Voucher – ' + name, price: value, quantity: 1 }] });
      fbEvent('track', 'InitiateCheckout', { currency: 'CZK', value: value, content_name: 'Voucher – ' + name });
    }
  });

  /* ---------- Děkovací stránka po nákupu voucheru ---------- */
  if (document.body.hasAttribute('data-voucher-purchase')) {
    gaEvent('purchase', { currency: 'CZK', transaction_id: new URLSearchParams(location.search).get('session_id') || undefined });
    fbEvent('track', 'Purchase', { currency: 'CZK', value: 0 });
  }

  /* ---------- Mobilní menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Hero video: načíst jen jednu verzi podle šířky obrazovky ---------- */
  var video = document.querySelector('[data-hero-video]');
  if (video) {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    if (!reduced && !saveData) {
      var mobile = window.matchMedia('(max-width: 767px), (orientation: portrait) and (max-width: 1024px)').matches;
      video.poster = mobile ? video.getAttribute('data-poster-mobile') : video.getAttribute('data-poster-desktop');
      video.src = mobile ? video.getAttribute('data-src-mobile') : video.getAttribute('data-src-desktop');
      video.addEventListener('playing', function () { video.classList.add('is-playing'); }, { once: true });
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* autoplay zablokován – zůstane statický obrázek */ });
    } else {
      video.remove();
    }
  }

  /* ---------- Sticky lišta rezervace ---------- */
  var bar = document.querySelector('.sticky-cta');
  if (bar) {
    var shown = false;
    // výška lišty se měří až v dalším snímku, aby čtení rozměrů nevynutilo přepočet rozvržení
    var setPad = function () {
      requestAnimationFrame(function () { document.body.style.setProperty('--sticky-h', bar.offsetHeight + 'px'); });
    };
    var onScroll = function () {
      if (!shown && window.scrollY > CONFIG.stickyAfter) {
        shown = true; // po vysunutí zůstává viditelná
        bar.classList.add('is-visible');
        document.body.classList.add('has-sticky');
        bar.removeAttribute('aria-hidden');
        bar.querySelectorAll('a').forEach(function (a) { a.removeAttribute('tabindex'); });
        window.removeEventListener('scroll', onScroll);
      }
    };
    setPad();
    window.addEventListener('resize', setPad);
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(onScroll);
  }
})();
