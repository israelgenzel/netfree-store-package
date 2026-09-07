/* סריקת הדף שעליו עומדים (גלסיקס או כל דף אחר) אחרי מזהה מכשיר או טלפון.

   scanPage מוזרקת לדף דרך chrome.scripting, ולכן חייבת להיות עצמאית לגמרי –
   בלי שום התייחסות למשתנים מבחוץ. */
(function (root) {
  'use strict';

  /* רצה בתוך הדף. */
  function scanPage() {
    var DEVICE_RE = /\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}\b/g;
    // טלפון ישראלי נייד: 05x עם/בלי מקפים ורווחים, או +972
    var PHONE_RE = /(?:\+?972[-\s]?|\b0)5\d[-\s]?\d{3}[-\s]?\d{4}\b/g;

    function deviceKey(d) { return d.replace(/\D/g, ''); }
    function phoneKey(p) {
      return p.replace(/\D/g, '').replace(/^972/, '').replace(/^0+/, '').slice(-9);
    }

    function grab(re, hay) {
      var found = [];
      var m;
      re.lastIndex = 0;
      while ((m = re.exec(hay)) !== null) {
        found.push(m[0]);
        if (found.length > 200) break;
      }
      return found;
    }

    // אותו ערך בשתי צורות כתיבה נספר פעם אחת
    function uniq(arr, keyFn) {
      var seen = Object.create(null);
      var out = [];
      arr.forEach(function (x) {
        var k = keyFn(x);
        if (!k || seen[k]) return;
        seen[k] = 1;
        out.push(x);
      });
      return out;
    }

    /* השדה הייעודי "מזהה מכשיר" בכרטיס השיחה של גלסיקס.
       זה המזהה של השיחה שעליה עומדים – בניגוד למזהה שסתם הוזכר בהתכתבות.
       חשוב: קוראים דרך innerText ולא textContent. גלסיקס מרנדר את הערך פעמיים,
       ובלי מעברי השורה של innerText שני העותקים נדבקים ושוברים את התבנית. */
    function anchoredDevices() {
      var out = [];
      function fromBox(box) {
        if (!box) return;
        var t = box.innerText || box.textContent || '';
        try {
          var ins = box.querySelectorAll('input, textarea');
          for (var i = 0; i < ins.length; i++) if (ins[i].value) t += '\n' + ins[i].value;
        } catch (e) { /* ignore */ }
        grab(DEVICE_RE, t).forEach(function (x) { out.push(x); });
      }

      // המבנה של גלסיקס: <p id="ticket-dynamic-field-N-name">מזהה מכשיר</p> והערך באותו מיכל
      try {
        var labels = document.querySelectorAll('[id^="ticket-dynamic-field-"][id$="-name"]');
        for (var i = 0; i < labels.length; i++) {
          if (/מזהה\s*מכשיר/.test(labels[i].textContent || '')) fromBox(labels[i].parentElement);
        }
      } catch (e) { /* ignore */ }

      // גיבוי אם גלסיקס ישנה מזהי אלמנטים: כל תווית שהטקסט שלה הוא "מזהה מכשיר"
      if (!out.length) {
        try {
          var all = document.querySelectorAll('p, span, div, label, dt, th, strong, b');
          for (var k = 0; k < all.length && k < 4000; k++) {
            var e2 = all[k];
            if (e2.children.length === 0 && /^\s*מזהה\s*מכשיר\s*:?\s*$/.test(e2.textContent || '')) {
              fromBox(e2.parentElement);
              if (!out.length && e2.parentElement) fromBox(e2.parentElement.parentElement);
            }
          }
        } catch (e) { /* ignore */ }
      }
      return uniq(out, deviceKey).slice(0, 4);
    }

    // גם ערכים של שדות – המזהה יושב לפעמים בשדה ולא בטקסט
    var fields = [];
    try {
      var els = document.querySelectorAll('input, textarea');
      for (var i = 0; i < els.length && i < 400; i++) {
        if (els[i].value) fields.push(String(els[i].value));
      }
    } catch (e) { /* ignore */ }

    var selection = '';
    try { selection = String(window.getSelection ? window.getSelection() : ''); } catch (e) { selection = ''; }

    var bodyText = '';
    try { bodyText = document.body ? (document.body.innerText || document.body.textContent || '') : ''; } catch (e) { bodyText = ''; }

    var anchored = anchoredDevices();
    var ticket = '';
    try { ticket = (location.pathname.match(/\/tickets\/(\d+)/) || [])[1] || ''; } catch (e) { ticket = ''; }

    // מה שמסומן נסרק ראשון, כדי שיופיע ראשון ברשימה
    var hay = (selection ? selection + '\n' : '') + bodyText + '\n' + fields.join('\n');

    return {
      // המזהה מהשדה הייעודי – הכי אמין
      anchored: anchored,
      ticket: ticket,
      devices: uniq(anchored.concat(grab(DEVICE_RE, hay)), deviceKey).slice(0, 12),
      phones: uniq(grab(PHONE_RE, hay), phoneKey).slice(0, 12),
      // מה שנמצא בתוך הסימון בלבד – זה מה שמכריע כשיש כמה ערכים בדף
      selDevices: selection ? uniq(grab(DEVICE_RE, selection), deviceKey).slice(0, 4) : [],
      selPhones: selection ? uniq(grab(PHONE_RE, selection), phoneKey).slice(0, 4) : [],
      selection: selection.slice(0, 120),
      title: document.title || '',
      url: location.href.split('?')[0]
    };
  }

  /* מריץ את הסריקה בטאב הפעיל, בכל המסגרות, ומאחד.
     משתמש בהרשאת activeTab – שנפתחת רק בלחיצה על סמל התוסף,
     ולכן התוסף לא קורא שום דף שלא ביקשת ממנו במפורש. */
  async function scanActiveTab() {
    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    var tab = tabs[0];
    if (!tab || !tab.id) throw new Error('אין טאב פעיל');
    if (/^(chrome|edge|about|chrome-extension):/.test(tab.url || '')) {
      throw new Error('אי אפשר לסרוק את הדף הזה');
    }

    var results;
    try {
      results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: scanPage
      });
    } catch (e) {
      throw new Error('לא ניתן לקרוא את הדף (' + ((e && e.message) || e) + ')');
    }

    function dKey(d) { return d.replace(/\D/g, ''); }
    function pKey(p) {
      return p.replace(/\D/g, '').replace(/^972/, '').replace(/^0+/, '').slice(-9);
    }
    function uniqBy(arr, keyFn) {
      var seen = Object.create(null);
      var out = [];
      arr.forEach(function (x) {
        var k = keyFn(x);
        if (!k || seen[k]) return;
        seen[k] = 1;
        out.push(x);
      });
      return out;
    }

    var devices = [], phones = [], selDevices = [], selPhones = [], anchored = [];
    var selection = '', ticket = '';
    (results || []).forEach(function (r) {
      if (!r || !r.result) return;
      devices = devices.concat(r.result.devices || []);
      phones = phones.concat(r.result.phones || []);
      selDevices = selDevices.concat(r.result.selDevices || []);
      selPhones = selPhones.concat(r.result.selPhones || []);
      anchored = anchored.concat(r.result.anchored || []);
      if (!selection && r.result.selection) selection = r.result.selection;
      if (!ticket && r.result.ticket) ticket = r.result.ticket;
    });

    return {
      anchored: uniqBy(anchored, dKey),
      ticket: ticket,
      devices: uniqBy(devices, dKey),
      phones: uniqBy(phones, pKey),
      selDevices: uniqBy(selDevices, dKey),
      selPhones: uniqBy(selPhones, pKey),
      selection: selection,
      title: tab.title || '',
      url: tab.url || ''
    };
  }

  root.NFScan = {
    scanPage: scanPage,
    scanActiveTab: scanActiveTab
  };
})(typeof self !== 'undefined' ? self : this);
