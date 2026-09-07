/* התזמור: מקלט אחד -> טלפון או מזהה מכשיר, ומשם עד התוצאה. */
(function (root) {
  'use strict';

  var NF = root.NFPhone;
  var H = root.NFHadran;
  var Net = root.NFNet;

  /* מזהה מכשיר -> לקוח בפורטל -> כל הטלפונים שלו -> מי מהם רשום בנטפרי.
     הפורטל נקרא בלבד: שני GET של דפים קיימים, שום טופס לא נשלח. */
  async function deviceLookup(rawId) {
    var id = H.normalizeDeviceId(rawId);

    var listHtml = await Net.hadranGet(H.devicesUrl(id));
    var parsed = H.parseDeviceRows(listHtml);
    if (!parsed.ok) {
      throw new Error('לא הצלחתי לקרוא את הפורטל – ודא שאתה מחובר ל-admin-prod.koshersvr.com');
    }
    if (!parsed.rows.length) throw new Error('לא נמצא מכשיר עם המזהה ' + id);

    var row = parsed.rows.filter(function (r) { return r.device === id; })[0] || parsed.rows[0];
    if (!row.customerHref) {
      throw new Error('למכשיר ' + row.device + ' לא משויך לקוח בפורטל');
    }

    var custHtml = await Net.hadranGet(row.customerHref);
    var cust = H.parseCustomer(custHtml);
    if (!cust.ok) throw new Error('לא הצלחתי לקרוא את דף הלקוח בפורטל');

    // מספרים ייחודיים: אותו מספר בשני שדות (למשל "+972 50-411-0726" ו-"0504110726") נספר פעם אחת
    var byCore = Object.create(null);
    var items = [];
    cust.phones.forEach(function (p) {
      var core = NF.toCore9(p.raw);
      if (!core || core.length < 7) return; // לא נראה כמו טלפון
      if (byCore[core]) { byCore[core].label += ' + ' + p.label; return; }
      var item = { label: p.label, raw: p.raw, core: core, full: NF.toFull(p.raw) };
      byCore[core] = item;
      items.push(item);
    });

    // בזה אחר זה, כדי לא להציף את השרת של נטפרי
    for (var i = 0; i < items.length; i++) {
      items[i].res = await NF.lookup(items[i].raw, Net.netfreeSearch);
    }

    return {
      device: row.device,
      model: row.model,
      customer: {
        name: cust.name || row.customerName,
        city: cust.city || row.city
      },
      results: items
    };
  }

  function phoneLookup(raw) {
    return NF.lookup(raw, Net.netfreeSearch);
  }

  /* מקלט חופשי: מזהה טלפון מול מזהה מכשיר לבד.
     mode: 'auto' | 'phone' | 'device' */
  async function run(raw, mode) {
    var s = String(raw || '').trim();
    if (!s) throw new Error('הזן טלפון או מזהה מכשיר.');

    var isDevice = mode === 'device' || (mode !== 'phone' && H.looksLikeDeviceId(s));
    if (isDevice) {
      return { kind: 'device', data: await deviceLookup(s) };
    }
    if (!NF.digitsOnly(s)) throw new Error('הזן מספר טלפון.');
    return { kind: 'phone', res: await phoneLookup(s) };
  }

  root.NFFlow = {
    run: run,
    deviceLookup: deviceLookup,
    phoneLookup: phoneLookup
  };
})(typeof self !== 'undefined' ? self : this);
