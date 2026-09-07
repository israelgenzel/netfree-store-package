/* חלונית צפה בדפי נטפרי ובפורטל הדרן.
   קריאה בלבד: חיפוש בנטפרי, ו-GET של דפים קיימים בפורטל. */
(function () {
  'use strict';
  if (window.__nfPhoneLookupLoaded) return;
  window.__nfPhoneLookupLoaded = true;

  // אם ההרכבה נכשלת, עדיף להראות את השגיאה מאשר שכלום לא יופיע
  try {
    build();
  } catch (e) {
    var b = document.createElement('div');
    b.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:2147483647;max-width:340px;' +
      'direction:rtl;font:13px system-ui;background:#fff4e5;border:1px solid #f0cf9a;' +
      'color:#7a4c05;border-radius:10px;padding:10px;box-shadow:0 8px 24px rgba(0,0,0,.2)';
    b.textContent = 'חיפוש לקוח – שגיאת טעינה: ' + ((e && e.message) || e);
    (document.body || document.documentElement).appendChild(b);
    return;
  }

function build() {

  var Net = window.NFNet;
  var Ui = window.NFUi;
  var Flow = window.NFFlow;
  var H = window.NFHadran;
  var VER = 'v1.7';
  var LOGO = chrome.runtime.getURL('icon.svg');

  /* ---------- שירות עבור ה-service worker ----------
     כשהתוסף צריך בקשה מהמקור הזה, הוא מבקש מאיתנו לבצע אותה מהדף. */
  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg) return;
    if (msg.type === 'nf-fetch-page') {
      // חובה לענות בכל מסלול, אחרת הרקע נתקע ומחכה לנו
      var answered = false;
      var reply = function (payload) {
        if (answered) return;
        answered = true;
        try { sendResponse(payload); } catch (e) { /* הרקע כבר נסגר */ }
      };
      var guard = setTimeout(function () { reply({ error: 'הבקשה מהדף נתקעה' }); }, 15000);
      Net.direct(msg.target, msg.path, {
        method: msg.method,
        headers: msg.headers,
        body: msg.body
      }).then(
        function (r) { clearTimeout(guard); reply(r); },
        function (err) { clearTimeout(guard); reply({ error: String((err && err.message) || err) }); }
      );
      return true;
    }
    if (msg.type === 'nf-toggle-panel') { togglePanel(); sendResponse({ ok: true }); }
  });

  /* ---------- ממשק ---------- */
  var HTML = [
    '<div class="wrap">',
    '  <button class="fab" title="חיפוש לקוח (Alt+Shift+P)"><img src="' + LOGO + '" alt=""></button>',
    '  <div class="panel" hidden>',
    '    <div class="hd"><img class="logo" src="' + LOGO + '" alt="">חיפוש לקוח<span class="ver">' + VER + '</span>',
    '      <button class="x" title="סגור">&#10005;</button></div>',
    '    <div class="bd">',
    '      <div class="tabs">',
    '        <button class="t-phone" aria-selected="true">טלפון</button>',
    '        <button class="t-device" aria-selected="false">מזהה מכשיר</button>',
    '      </div>',
    '      <div class="row">',
    '        <input class="q" type="text" />',
    '        <button class="go">חפש</button>',
    '      </div>',
    '      <div class="hint"></div>',
    '      <button class="selftest">בדיקה עצמית</button>',
    '      <div class="out"></div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  var host = document.createElement('div');
  host.id = 'nf-phone-lookup-host';
  host.style.cssText = 'position:fixed;z-index:2147483647;bottom:18px;left:18px;top:auto;right:auto;';
  var shadow = host.attachShadow({ mode: 'open' });
  var styleEl = document.createElement('style');
  styleEl.textContent = Ui.CSS;
  shadow.appendChild(styleEl);
  var holder = document.createElement('div');
  holder.innerHTML = HTML;
  shadow.appendChild(holder);

  if (document.documentElement) document.documentElement.appendChild(host);
  else document.addEventListener('DOMContentLoaded', function () {
    document.documentElement.appendChild(host);
  }, { once: true });

  var $ = function (s) { return shadow.querySelector(s); };
  var panel = $('.panel'), fab = $('.fab'), input = $('.q'), out = $('.out'), hint = $('.hint');
  var tabPhone = $('.t-phone'), tabDevice = $('.t-device');
  var mode = 'phone';

  var MODES = {
    phone: {
      placeholder: 'הדבק טלפון בכל פורמט',
      hint: 'כל פורמט מתקבל – מקפים, רווחים, קידומת בינלאומית, או מספר חלקי'
    },
    device: {
      placeholder: '0806-0812-0509-1406-0204-1204',
      hint: 'מושך מהפורטל את כל הטלפונים של הלקוח ובודק מי מהם רשום בנטפרי'
    }
  };

  function setMode(m) {
    mode = m;
    tabPhone.setAttribute('aria-selected', String(m === 'phone'));
    tabDevice.setAttribute('aria-selected', String(m === 'device'));
    input.placeholder = MODES[m].placeholder;
    hint.textContent = MODES[m].hint;
    input.focus();
  }
  setMode('phone');

  function togglePanel(force) {
    var show = (typeof force === 'boolean') ? force : panel.hidden;
    panel.hidden = !show;
    fab.hidden = show;
    if (show) { input.focus(); input.select(); }
  }

  fab.addEventListener('click', function () { togglePanel(true); });
  $('.x').addEventListener('click', function () { togglePanel(false); });
  tabPhone.addEventListener('click', function () { setMode('phone'); });
  tabDevice.addEventListener('click', function () { setMode('device'); });
  $('.go').addEventListener('click', run);
  $('.selftest').addEventListener('click', async function () {
    out.innerHTML = '<div class="busy">בודק…</div>';
    var box = await Ui.selfTest();
    out.innerHTML = '';
    out.appendChild(box);
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); run(); }
    if (e.key === 'Escape') togglePanel(false);
  });

  async function run() {
    var raw = input.value;
    // הדבקת מזהה מכשיר בלשונית הטלפון עדיין תעבוד
    var use = (mode === 'phone' && H.looksLikeDeviceId(raw)) ? 'device' : mode;
    out.innerHTML = '<div class="busy">' + (use === 'device' ? 'קורא מהפורטל…' : 'מחפש…') + '</div>';
    try {
      var res = await Flow.run(raw, use);
      out.innerHTML = '';
      out.appendChild(res.kind === 'device'
        ? Ui.renderDeviceResult(res.data)
        : Ui.renderPhoneResult(res.res));
    } catch (err) {
      out.innerHTML = '';
      out.appendChild(Ui.errBox((err && err.message) || String(err)));
    }
  }

  window.__nfRun = run;
}
})();
