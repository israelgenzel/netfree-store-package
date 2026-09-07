/* קריאת פורטל הדרן (admin-prod.koshersvr.com) – קריאה בלבד.
   רק GET של דפים קיימים; שום טופס לא נשלח ושום דבר לא משתנה בפורטל. */
(function (root) {
  'use strict';

  var ORIGIN = 'https://admin-prod.koshersvr.com';

  // שדות הטלפון בדף הלקוח, לפי הסדר שבו הם מוצגים
  var PHONE_FIELDS = [
    { name: 'partner__phone', label: 'טלפון נייד עיקרי' },
    { name: 'partner__phone2', label: 'טלפון נייח' },
    { name: 'partner__mobile', label: 'נייד' },
    { name: 'partner__mobile2', label: 'נייד נוסף' },
    { name: 'partner__whatsapp_no', label: 'וואטסאפ' }
  ];

  // מזהה מכשיר: 6 קבוצות של 4 ספרות (0806-0812-0509-1406-0204-1204).
  // גם הדבקה בלי מקפים נתפסת – טלפון לעולם לא יגיע ל-16 ספרות.
  function looksLikeDeviceId(raw) {
    var s = String(raw || '').trim();
    if (/^\d{4}([-\s]\d{4}){5}$/.test(s)) return true;
    return s.replace(/\D+/g, '').length >= 16;
  }

  // נרמול לצורת החיפוש בפורטל: 6 קבוצות מופרדות במקף
  function normalizeDeviceId(raw) {
    var s = String(raw || '').trim();
    if (/^\d{4}([-\s]\d{4}){5}$/.test(s)) return s.replace(/\s/g, '-');
    var d = s.replace(/\D+/g, '');
    if (d.length === 24) return d.match(/.{4}/g).join('-');
    return s;
  }

  function parse(html) {
    return new DOMParser().parseFromString(html, 'text/html');
  }

  function devicesUrl(deviceId) {
    return '/my/devices?search=' + encodeURIComponent(normalizeDeviceId(deviceId));
  }

  /**
   * שורות מטבלת המכשירים.
   * מחזיר {ok:false} אם הדף לא נראה כמו דף הפורטל (למשל לא מחוברים).
   */
  function parseDeviceRows(html) {
    var doc = parse(html);
    // דף הפורטל תמיד מכיל את תיבת החיפוש; דף התחברות לא
    if (!doc.querySelector('input[name="search"]')) return { ok: false };

    var rows = Array.prototype.slice.call(doc.querySelectorAll('table tr')).slice(1);
    var out = [];
    rows.forEach(function (tr) {
      var tds = Array.prototype.slice.call(tr.querySelectorAll('td'))
        .map(function (td) { return td.textContent.trim(); });
      if (!tds.length) return;
      var a = tr.querySelector('a[href^="/my/customers/"]');
      out.push({
        device: tds[0] || '',
        model: tds[1] || '',
        displayName: tds[2] || '',
        customerName: tds[3] || (a ? a.textContent.trim() : ''),
        city: tds[4] || '',
        customerHref: a ? a.getAttribute('href') : null
      });
    });
    return { ok: true, rows: out };
  }

  /**
   * פרטי לקוח + כל שדות הטלפון שלו.
   * מחזיר {ok:false} אם הדף לא נראה כמו דף לקוח.
   */
  function parseCustomer(html) {
    var doc = parse(html);
    var nameEl = doc.querySelector('[name="partner__name"]');
    if (!nameEl) return { ok: false };

    var phones = [];
    PHONE_FIELDS.forEach(function (f) {
      var el = doc.querySelector('[name="' + f.name + '"]');
      var v = el ? String(el.value || el.getAttribute('value') || '').trim() : '';
      if (v) phones.push({ label: f.label, raw: v });
    });

    var cityEl = doc.querySelector('[name="partner__city"]');
    return {
      ok: true,
      name: String(nameEl.value || '').trim(),
      city: cityEl ? String(cityEl.value || '').trim() : '',
      phones: phones
    };
  }

  root.NFHadran = {
    ORIGIN: ORIGIN,
    PHONE_FIELDS: PHONE_FIELDS,
    looksLikeDeviceId: looksLikeDeviceId,
    normalizeDeviceId: normalizeDeviceId,
    devicesUrl: devicesUrl,
    parseDeviceRows: parseDeviceRows,
    parseCustomer: parseCustomer
  };
})(typeof self !== 'undefined' ? self : this);
