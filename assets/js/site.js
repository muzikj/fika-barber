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

  /* Měření běží jen na fika-barber.cz (nastavuje skript Google Analytics v <head>);
     ?ga=test ho zapne na testu jen pro GA v ladicím režimu. */
  var TRACK = window.FIKA_TRACKING || { enabled: false, test: false };

  /* ---------- Meta pixel (jen s vyplněným ID a jen na produkci) ---------- */
  if (CONFIG.metaPixelId && TRACK.enabled && !TRACK.test) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', CONFIG.metaPixelId);
    window.fbq('track', 'PageView');
  }

  function gaEvent(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); }
  function fbEvent(type, name, params) { if (typeof window.fbq === 'function') window.fbq(type, name, params || {}); }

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
    var setPad = function () { document.body.style.setProperty('--sticky-h', bar.offsetHeight + 'px'); };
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
    onScroll();
  }
})();
