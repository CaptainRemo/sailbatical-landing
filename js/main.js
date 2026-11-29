/* SailBatical landing page – language switch, form validation & lead submission. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
   * CONFIG – set FORM_ENDPOINT before going live.
   * Works with any endpoint that accepts a JSON POST, e.g. Formspree
   * ("https://formspree.io/f/xxxxxx"), Basin, Make/Zapier webhook or your CRM.
   * While empty, the form runs in DEMO mode: it validates, logs the payload
   * to the console and shows the success message, but sends nothing.
   * ------------------------------------------------------------------ */
  var CONFIG = {
    FORM_ENDPOINT: '',
    // Optional Google Ads conversion, e.g. 'AW-123456789/AbCdEfGhIjk'. Requires gtag.js in <head>.
    ADS_CONVERSION_SEND_TO: ''
  };

  var I18N = window.SB_I18N || { en: {}, de: {} };
  var STORAGE_KEY = 'sb-locale';
  var originals = new Map(); // element -> captured English values
  var current = 'en';

  /* ---------------- Language ---------------- */
  function storeGet() { try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } }
  function storeSet(v) { try { localStorage.setItem(STORAGE_KEY, v); } catch (e) { /* ignore */ } }

  function detectLang() {
    var param = new URLSearchParams(location.search).get('lang');
    if (param === 'de' || param === 'en') return param;
    var saved = storeGet();
    if (saved === 'de' || saved === 'en') return saved;
    return 'en'; // English is the default for this campaign
  }

  function capture(el, key, value) {
    if (!originals.has(el)) originals.set(el, {});
    var o = originals.get(el);
    if (!(key in o)) o[key] = value;
    return o[key];
  }

  function applyLang(lang) {
    current = lang;
    var dict = I18N[lang] || {};
    var useOriginal = lang === 'en';

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var orig = capture(el, 'text', el.textContent);
      var k = el.getAttribute('data-i18n');
      el.textContent = (!useOriginal && dict[k]) ? dict[k] : orig;
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var orig = capture(el, 'html', el.innerHTML);
      var k = el.getAttribute('data-i18n-html');
      el.innerHTML = (!useOriginal && dict[k]) ? dict[k] : orig; // trusted, static strings only
    });
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(',').forEach(function (pair) {
        var parts = pair.split(':'), attr = parts[0].trim(), k = parts[1].trim();
        var orig = capture(el, 'attr:' + attr, el.getAttribute(attr));
        el.setAttribute(attr, (!useOriginal && dict[k]) ? dict[k] : orig);
      });
    });
    document.querySelectorAll('[data-i18n-list]').forEach(function (el) {
      var orig = capture(el, 'list', Array.prototype.map.call(el.children, function (li) { return li.textContent; }));
      var items = (!useOriginal && dict[el.getAttribute('data-i18n-list')]) || orig;
      el.textContent = '';
      items.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; el.appendChild(li); });
    });
    document.querySelectorAll('[data-href-de]').forEach(function (el) {
      var orig = capture(el, 'href', el.getAttribute('href'));
      el.setAttribute('href', lang === 'de' ? el.getAttribute('data-href-de') : orig);
    });

    // Privacy link inside consent label follows the language too
    var pl = document.querySelector('[data-i18n="privacyLink"]');
    if (pl) pl.setAttribute('href', lang === 'de' ? 'https://sailbatical.life/de-CH/datenschutz' : 'https://sailbatical.life/en-CH/privacy');

    document.documentElement.lang = lang === 'de' ? 'de-CH' : 'en';
    var meta = I18N[lang] || {};
    if (meta._title) document.title = meta._title;
    var md = document.querySelector('meta[name="description"]');
    if (md && meta._description) md.setAttribute('content', meta._description);
    var ol = document.querySelector('meta[property="og:locale"]');
    if (ol && meta._locale) ol.setAttribute('content', meta._locale);

    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    var langField = document.querySelector('input[name="language"]');
    if (langField) langField.value = lang;
  }

  function t(key) { return (I18N[current] && I18N[current][key]) || I18N.en[key] || key; }

  /* ---------------- Attribution (gclid / UTM) ---------------- */
  function fillAttribution(form) {
    var params = new URLSearchParams(location.search);
    ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term'].forEach(function (k) {
      var v = params.get(k);
      try {
        if (v) sessionStorage.setItem('sb-' + k, v); else v = sessionStorage.getItem('sb-' + k);
      } catch (e) { /* ignore */ }
      if (v && form.elements[k]) form.elements[k].value = v.slice(0, 200);
    });
  }

  /* ---------------- Form ---------------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateField(el) {
    var ok = true;
    if (el.type === 'checkbox') ok = el.checked;
    else if (el.type === 'email') ok = EMAIL_RE.test(el.value.trim());
    else if (el.required) ok = el.value.trim().length > 0;
    el.classList.toggle('is-invalid', !ok);
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  }

  function setStatus(box, type, msg) {
    box.className = 'form-status mt-3' + (type ? ' is-' + type : '');
    box.textContent = msg;
  }

  function initForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;
    var status = document.getElementById('form-status');
    var btn = document.getElementById('submit-btn');
    var spinner = btn.querySelector('.spinner-border');
    var required = Array.prototype.slice.call(form.querySelectorAll('[required]'));

    fillAttribution(form);

    // Validate on blur once the user has interacted; clear error as soon as it's fixed
    required.forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value || el.type === 'checkbox') validateField(el); });
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () {
        if (el.classList.contains('is-invalid')) validateField(el);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = required.filter(function (el) { return !validateField(el); });
      if (invalid.length) {
        setStatus(status, 'error', t('msgInvalid'));
        invalid[0].focus();
        return;
      }
      if (form.elements.website.value) return; // honeypot hit – silently drop

      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== 'website') data[k] = typeof v === 'string' ? v.trim() : v; });
      data.consent = true;
      data.page = location.href.split('#')[0];
      data.submitted_at = new Date().toISOString();

      btn.disabled = true;
      spinner.classList.remove('d-none');
      setStatus(status, '', t('msgSending'));

      var request = CONFIG.FORM_ENDPOINT
        ? fetch(CONFIG.FORM_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(data)
          }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
        : new Promise(function (resolve) {
            console.warn('[SailBatical] DEMO mode – set CONFIG.FORM_ENDPOINT in js/main.js. Payload:', data);
            setTimeout(resolve, 600);
          });

      request.then(function () {
        setStatus(status, 'success', t('msgSuccess'));
        form.reset();
        fillAttribution(form);
        form.elements.language.value = current;
        trackLead(data);
      }).catch(function (err) {
        console.error(err);
        setStatus(status, 'error', t('msgError'));
      }).finally(function () {
        btn.disabled = false;
        spinner.classList.add('d-none');
        status.focus();
      });
    });
  }

  function trackLead(data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'generate_lead', lead_passage: data.passage, lead_miles: data.miles_needed, language: data.language });
    if (CONFIG.ADS_CONVERSION_SEND_TO && typeof window.gtag === 'function') {
      window.gtag('event', 'conversion', { send_to: CONFIG.ADS_CONVERSION_SEND_TO });
    }
  }

  /* ---------------- Mobile sticky CTA: hide while form is visible ---------------- */
  function initStickyCta() {
    var cta = document.querySelector('.sticky-cta');
    var target = document.getElementById('contact');
    if (!cta || !target || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        cta.classList.toggle('is-hidden', en.isIntersecting);
        cta.setAttribute('aria-hidden', String(en.isIntersecting));
        cta.tabIndex = en.isIntersecting ? -1 : 0;
      });
    }, { threshold: 0.15 }).observe(target);
  }

  /* ---------------- Init ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('year').textContent = new Date().getFullYear();
    applyLang(detectLang());
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var lang = b.getAttribute('data-lang');
        applyLang(lang);
        storeSet(lang);
        var url = new URL(location.href);
        url.searchParams.set('lang', lang);
        history.replaceState(null, '', url);
      });
    });
    initForm();
    initStickyCta();
  });
})();
