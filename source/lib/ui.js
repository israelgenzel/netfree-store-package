/* עיצוב + הרכבת התוצאות. משותף לחלונית בדף ול-popup. */
(function (root) {
  'use strict';

  var NF = root.NFPhone;

  var CSS = [
    ':host,*{box-sizing:border-box}',
    '.wrap{direction:rtl;font-family:system-ui,"Segoe UI",Arial,sans-serif;font-size:14px;color:#12203a}',
    '.fab{width:52px;height:52px;border-radius:50%;border:0;cursor:pointer;background:#1f6feb;color:#fff;font-size:22px;box-shadow:0 6px 20px rgba(16,32,64,.28);display:flex;align-items:center;justify-content:center}',
    '.fab:hover{background:#1a5fd0}',
    '.fab img{width:30px;height:30px;display:block}',
    '.hd .logo{width:20px;height:20px;display:block;background:#fff;border-radius:4px;padding:1px}',
    '.fab[hidden]{display:none}',
    '.panel{width:360px;background:#fff;border-radius:14px;box-shadow:0 12px 40px rgba(16,32,64,.28);overflow:hidden;border:1px solid #dfe6f2}',
    '.hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#1f6feb;color:#fff;font-weight:600}',
    '.ver{margin-inline-start:auto;font-size:11px;font-weight:400;opacity:.75}',
    '.hd .x{background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer;line-height:1;padding:0 2px}',
    '.bd{padding:12px}',
    '.tabs{display:flex;gap:4px;margin-bottom:10px;background:#eef2f8;padding:3px;border-radius:9px}',
    '.tabs button{flex:1;padding:7px 8px;border:0;border-radius:7px;background:transparent;cursor:pointer;font-size:13px;font-family:inherit;color:#44546e}',
    '.tabs button[aria-selected="true"]{background:#fff;color:#12203a;font-weight:600;box-shadow:0 1px 3px rgba(16,32,64,.15)}',
    '.row{display:flex;gap:8px}',
    'input{flex:1;padding:9px 10px;border:1px solid #c9d4e6;border-radius:8px;font-size:15px;direction:ltr;text-align:right;font-family:inherit;outline:none;min-width:0}',
    'input:focus{border-color:#1f6feb;box-shadow:0 0 0 3px rgba(31,111,235,.15)}',
    'button.go{padding:9px 14px;border:0;border-radius:8px;background:#1f6feb;color:#fff;cursor:pointer;font-size:14px;font-family:inherit;white-space:nowrap}',
    'button.go:hover{background:#1a5fd0}',
    '.hint{margin-top:6px;color:#6a7b96;font-size:12px}',
    '.out{margin-top:12px}',
    '.none{background:#fdecec;color:#a1201f;border:1px solid #f5c2c0;border-radius:10px;padding:14px;text-align:center;font-weight:700;font-size:17px}',
    '.card{background:#f2f8f2;border:1px solid #bfe0c2;border-radius:10px;padding:12px;margin-bottom:8px}',
    '.card.off{background:#fff8e8;border-color:#f0d79a}',
    '.grid{display:flex;gap:18px;flex-wrap:wrap}',
    '.lbl{font-size:11px;color:#6a7b96;margin-bottom:2px}',
    '.big{font-size:22px;font-weight:700;direction:ltr;text-align:right;letter-spacing:.5px;font-variant-numeric:tabular-nums}',
    '.pw{font-size:21px;font-weight:700;direction:ltr;font-variant-numeric:tabular-nums}',
    '.meta{margin-top:10px;font-size:12px;color:#44546e;display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.tag{background:#e6edf9;color:#26456f;border-radius:999px;padding:2px 8px;font-size:11px}',
    '.tag.warn{background:#f7dfb0;color:#7a4c05}',
    '.tag.soft{background:#f7dfb0;color:#7a4c05}',
    '.copy{margin-inline-start:auto;background:#fff;border:1px solid #c9d4e6;border-radius:7px;padding:3px 8px;cursor:pointer;font-size:11px;font-family:inherit}',
    '.err{background:#fff4e5;border:1px solid #f0cf9a;color:#7a4c05;border-radius:10px;padding:10px;font-size:13px}',
    '.busy{color:#6a7b96;padding:8px 2px}',
    '.more{font-size:12px;color:#6a7b96;margin-top:6px;text-align:center}',
    /* תוצאת מכשיר */
    '.cust{background:#eef2f8;border:1px solid #dfe6f2;border-radius:10px;padding:10px 12px;margin-bottom:10px}',
    '.cust .nm{font-size:16px;font-weight:700}',
    '.cust .sub{font-size:12px;color:#44546e;margin-top:3px;direction:ltr;text-align:right}',
    '.sum{font-size:12px;color:#44546e;margin:8px 0 6px}',
    '.miss{display:flex;align-items:center;gap:8px;background:#f6f7fa;border:1px solid #e3e8f0;border-radius:10px;padding:9px 12px;margin-bottom:8px;color:#6a7b96}',
    '.miss .num{font-size:16px;font-weight:600;direction:ltr;font-variant-numeric:tabular-nums;color:#44546e}',
    '.miss .why{margin-inline-start:auto;font-size:11px}',
    '.diag{background:#fff;border:1px solid #dfe6f2;border-radius:10px;padding:10px;font-size:12px;line-height:1.7}',
    '.diag div{display:flex;gap:6px;align-items:flex-start}',
    '.diag .k{color:#44546e;min-width:78px}',
    '.diag .v{flex:1;word-break:break-word}',
    '.diag .ok{color:#1a7f37;font-weight:600}',
    '.diag .bad{color:#a1201f;font-weight:600}',
    '.selftest{background:transparent;border:0;color:#6a7b96;cursor:pointer;font-size:11px;font-family:inherit;text-decoration:underline;padding:0;margin-top:6px}',
    '.found{background:#eaf2ff;border:1px solid #c7dbff;border-radius:10px;padding:8px 10px;margin-bottom:10px;font-size:12px;color:#26456f}',
    '.found .ttl{font-weight:600;margin-bottom:6px}',
    '.chips{display:flex;flex-wrap:wrap;gap:6px}',
    '.chip{background:#fff;border:1px solid #c7dbff;border-radius:999px;padding:4px 10px;cursor:pointer;font-size:12px;font-family:inherit;direction:ltr;color:#12203a}',
    '.chip:hover{background:#1f6feb;color:#fff;border-color:#1f6feb}',
    '.chip .t{font-size:10px;opacity:.7;margin-inline-end:4px}'
  ].join('\n');

  function el(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = txt;
    return d;
  }

  function errBox(txt) { return el('div', 'err', txt); }

  function copyButton(text, label) {
    var btn = el('button', 'copy', label || 'העתק');
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = 'הועתק ✓';
        setTimeout(function () { btn.textContent = label || 'העתק'; }, 1400);
      });
    });
    return btn;
  }

  // כרטיס של רשומה מנטפרי: טלפון נקי מלא + סיסמה
  function card(r, sourceLabel) {
    var full = NF.toFull(r.username) || NF.digitsOnly(r.username) || r.username;
    var box = el('div', 'card' + (r.inactive ? ' off' : ''));

    var g = el('div', 'grid');
    var c1 = el('div');
    c1.appendChild(el('div', 'lbl', 'טלפון מלא'));
    c1.appendChild(el('div', 'big', full));
    var c2 = el('div');
    c2.appendChild(el('div', 'lbl', 'סיסמה'));
    c2.appendChild(el('div', 'pw', r.password || '—'));
    g.appendChild(c1);
    g.appendChild(c2);
    box.appendChild(g);

    var meta = el('div', 'meta');
    if (sourceLabel) meta.appendChild(el('span', 'tag', sourceLabel));
    if (r.name) meta.appendChild(el('span', null, r.name));
    if (r['class']) meta.appendChild(el('span', 'tag', r['class']));
    if (r.inactive) meta.appendChild(el('span', 'tag warn', 'מבוטל'));
    if (String(r.username) !== full) meta.appendChild(el('span', 'tag', 'שמור כ: ' + r.username));
    if (r.__exact === false) meta.appendChild(el('span', 'tag soft', 'התאמה חלקית'));
    meta.appendChild(copyButton(full + ' ' + (r.password || '')));
    box.appendChild(meta);
    return box;
  }

  // תוצאת חיפוש טלפון בודד
  function renderPhoneResult(res) {
    var frag = document.createDocumentFragment();
    if (res.status === 'error') {
      frag.appendChild(errBox('החיפוש נכשל: ' + res.error));
      return frag;
    }
    if (res.status !== 'found') {
      frag.appendChild(el('div', 'none', 'אין לקוח'));
      frag.appendChild(el('div', 'more',
        'חיפוש: ' + (res.full || res.core || '') +
        ' · נשלחו ' + res.tried.join(', ') +
        ' · ' + res.rowsSeen + ' שורות מהשרת'));
      return frag;
    }
    var rows = res.hits.slice(0, 20);
    rows.forEach(function (r) { frag.appendChild(card(r)); });
    if (res.hits.length > rows.length) {
      frag.appendChild(el('div', 'more', 'ועוד ' + (res.hits.length - rows.length) + ' תוצאות…'));
    }
    return frag;
  }

  /* תוצאת חיפוש לפי מזהה מכשיר:
     { device, model, customer:{name,city}, results:[{label, full, res}] } */
  function renderDeviceResult(data) {
    var frag = document.createDocumentFragment();

    var head = el('div', 'cust');
    head.appendChild(el('div', 'nm', data.customer.name || 'לקוח ללא שם'));
    var sub = [data.customer.city, data.model, data.device].filter(Boolean).join(' · ');
    head.appendChild(el('div', 'sub', sub));
    frag.appendChild(head);

    if (!data.results.length) {
      frag.appendChild(errBox('לא רשומים טלפונים אצל הלקוח הזה בפורטל.'));
      return frag;
    }

    var found = data.results.filter(function (x) { return x.res.status === 'found'; });
    frag.appendChild(el('div', 'sum',
      'נבדקו ' + data.results.length + ' מספרים · ' + found.length + ' רשומים בנטפרי'));

    data.results.forEach(function (item) {
      if (item.res.status === 'found') {
        item.res.hits.forEach(function (r) { frag.appendChild(card(r, item.label)); });
        return;
      }
      var miss = el('div', 'miss');
      miss.appendChild(el('span', 'num', item.full || item.raw));
      miss.appendChild(el('span', 'tag', item.label));
      miss.appendChild(el('span', 'why',
        item.res.status === 'error' ? 'שגיאה: ' + item.res.error : 'לא רשום'));
      frag.appendChild(miss);
    });
    return frag;
  }

  /* בדיקה עצמית: אומרת בדיוק איזה חלק שבור, במקום "לא עובד". */
  async function selfTest() {
    var box = el('div', 'diag');
    function line(k, okFlag, v) {
      var row = el('div');
      row.appendChild(el('span', 'k', k));
      var val = el('span', 'v ' + (okFlag ? 'ok' : 'bad'), (okFlag ? '✓ ' : '✗ ') + v);
      row.appendChild(val);
      box.appendChild(row);
      return row;
    }

    var mods = ['NFPhone', 'NFHadran', 'NFNet', 'NFUi', 'NFFlow'];
    var missing = mods.filter(function (m) { return !root[m]; });
    line('מודולים', !missing.length, missing.length ? 'חסר: ' + missing.join(', ') : mods.length + ' נטענו');
    line('מקור הדף', true, (typeof location !== 'undefined' ? location.origin : '—'));

    // service worker – שני ניסיונות, כי הראשון לפעמים רק מעיר אותו
    var pong = null, pongErr = null;
    for (var attempt = 0; attempt < 2 && !pong; attempt++) {
      if (attempt) await new Promise(function (r) { setTimeout(r, 250); });
      try {
        pong = await root.NFNet.sendOnce({ type: 'nf-ping' });
      } catch (e) {
        pongErr = e;
      }
    }
    if (pong) {
      line('רקע', true, 'עונה, גרסה ' + pong.version);
      if (typeof pong.netfreeTabs === 'number') {
        line('איתור טאבים', true, 'נטפרי ' + pong.netfreeTabs + ' · הדרן ' + pong.hadranTabs);
      }
    } else {
      line('רקע', false, (pongErr && pongErr.message) || 'לא עונה');
    }

    // נטפרי
    try {
      var list = await root.NFNet.netfreeSearch('502195660');
      line('נטפרי', true, list.length + ' שורות חזרו');
    } catch (e) {
      line('נטפרי', false, (e && e.message) || String(e));
    }

    // פורטל הדרן
    try {
      var html = await root.NFNet.hadranGet('/my/devices?search=zzzz');
      var parsed = root.NFHadran.parseDeviceRows(html);
      line('פורטל', parsed.ok, parsed.ok
        ? 'הדף נקרא (' + html.length + ' תווים)'
        : 'התקבל דף שאינו הפורטל – כנראה לא מחובר');
    } catch (e) {
      line('פורטל', false, (e && e.message) || String(e));
    }

    return box;
  }

  root.NFUi = {
    selfTest: selfTest,
    CSS: CSS,
    el: el,
    errBox: errBox,
    card: card,
    copyButton: copyButton,
    renderPhoneResult: renderPhoneResult,
    renderDeviceResult: renderDeviceResult
  };
})(typeof self !== 'undefined' ? self : this);
