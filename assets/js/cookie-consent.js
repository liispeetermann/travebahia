/* Cookie consent banner + Google Consent Mode v2.
   Default consent (everything off except security) is set in each page's <head>,
   before Google Tag Manager loads. This file shows the banner, saves the visitor's
   choice in localStorage ("lp_consent") and tells Google Tag Manager about it.
   Reopen the banner from any page with a link that has data-cookie-settings. */
(function () {
  var KEY = 'lp_consent';
  var VERSION = 1;            // bump to ask everyone again (e.g. after adding new tools)
  var MAX_AGE_DAYS = 365;     // ask again after a year

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || c.v !== VERSION) return null;
      if (Date.now() - c.ts > MAX_AGE_DAYS * 864e5) return null;
      return c;
    } catch (e) { return null; }
  }

  function apply(c) {
    var g = function (on) { return on ? 'granted' : 'denied'; };
    gtag('consent', 'update', {
      functionality_storage: g(c.functional),
      personalization_storage: g(c.functional),
      analytics_storage: g(c.analytics),
      ad_storage: g(c.marketing),
      ad_user_data: g(c.marketing),
      ad_personalization: g(c.marketing)
    });
    window.dataLayer.push({
      event: 'cookie_consent_update',
      consent_functional: !!c.functional,
      consent_analytics: !!c.analytics,
      consent_marketing: !!c.marketing
    });
  }

  function save(choice) {
    var c = { v: VERSION, ts: Date.now(), functional: !!choice.functional, analytics: !!choice.analytics, marketing: !!choice.marketing };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    apply(c);
    close();
  }

  var root, lastFocus;

  function policyHref() {
    var a = document.querySelector('a[href$="cookie-policy/"]');
    return a ? a.getAttribute('href') : '/cookie-policy/';
  }

  function build(current) {
    var c = current || { functional: false, analytics: false, marketing: false };
    root = document.createElement('div');
    root.className = 'cc-banner';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'false');
    root.setAttribute('aria-labelledby', 'cc-title');
    root.innerHTML =
      '<div class="cc-inner">' +
        '<h2 id="cc-title" class="cc-title">Your privacy</h2>' +
        '<p class="cc-text">I use cookies to keep this site working and, with your permission, to understand how it’s used and to measure my marketing. You can change your mind anytime under “Cookie settings” at the bottom of every page. <a href="' + policyHref() + '">Read the Cookie Policy</a>.</p>' +
        '<div class="cc-prefs" hidden>' +
          row('necessary', 'Strictly necessary', 'Keep the site secure and remember your cookie choice. Always on.', true, true) +
          row('functional', 'Functional', 'Remember preferences and support embedded features.', c.functional) +
          row('analytics', 'Analytics', 'Help me understand which pages and articles are useful.', c.analytics) +
          row('marketing', 'Marketing', 'Measure ads and campaigns, for example with Google Ads or Meta.', c.marketing) +
        '</div>' +
        '<div class="cc-actions">' +
          '<button type="button" class="cc-btn" data-cc="reject">Reject all</button>' +
          '<button type="button" class="cc-btn" data-cc="accept">Accept all</button>' +
          '<button type="button" class="cc-btn cc-btn-outline" data-cc="customize">Customize</button>' +
          '<button type="button" class="cc-btn cc-btn-outline" data-cc="save" hidden>Save choices</button>' +
        '</div>' +
      '</div>';
    (document.querySelector('.lp') || document.body).appendChild(root);

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cc]');
      if (!b) return;
      var act = b.getAttribute('data-cc');
      if (act === 'accept') save({ functional: true, analytics: true, marketing: true });
      if (act === 'reject') save({});
      if (act === 'customize') {
        root.querySelector('.cc-prefs').hidden = false;
        b.hidden = true;
        root.querySelector('[data-cc="save"]').hidden = false;
        var first = root.querySelector('#cc-functional');
        if (first) first.focus();
      }
      if (act === 'save') save({
        functional: root.querySelector('#cc-functional').checked,
        analytics: root.querySelector('#cc-analytics').checked,
        marketing: root.querySelector('#cc-marketing').checked
      });
    });
  }

  function row(id, label, desc, checked, locked) {
    return '<label class="cc-row" for="cc-' + id + '">' +
      '<span class="cc-row-text"><strong>' + label + '</strong><span>' + desc + '</span></span>' +
      '<input type="checkbox" id="cc-' + id + '"' + (checked ? ' checked' : '') + (locked ? ' disabled' : '') + '>' +
      '<span class="cc-switch" aria-hidden="true"></span>' +
    '</label>';
  }

  function open(withPrefs) {
    if (root) close(true);
    lastFocus = document.activeElement;
    build(read());
    if (withPrefs) root.querySelector('[data-cc="customize"]').click();
  }

  function close(silent) {
    if (!root) return;
    root.remove();
    root = null;
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  window.lpCookieSettings = function () { open(true); };

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-cookie-settings]');
    if (!a) return;
    e.preventDefault();
    open(true);
  });

  var existing = read();
  if (existing) {
    window.dataLayer.push({
      event: 'cookie_consent_update',
      consent_functional: !!existing.functional,
      consent_analytics: !!existing.analytics,
      consent_marketing: !!existing.marketing
    });
  } else {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { open(false); });
    else open(false);
  }
})();
