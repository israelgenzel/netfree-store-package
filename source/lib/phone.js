/* לוגיקת ניקוי טלפון + חיפוש. משותפת ל-content script, ל-service worker ול-popup. */
(function (root) {
  'use strict';

  var API = 'https://netfree.link/api/auth-vpn/search';

  // ספרות בלבד – מוריד רווחים, מקפים, סוגריים, נקודות, אותיות, תווי RTL וכו'
  function digitsOnly(raw) {
    return String(raw == null ? '' : raw).replace(/\D+/g, '');
  }

  // המרה ל"גרעין" – המספר ללא קידומת בינלאומית וללא האפס המוביל.
  // 054-123-4567 / +972 54 1234567 / 00972541234567 / 0541234567  ->  541234567
  function toCore(raw) {
    var d = digitsOnly(raw);
    if (!d) return '';
    d = d.replace(/^00972/, '').replace(/^972/, '');
    d = d.replace(/^0+/, '');
    return d;
  }

  // הגרעין הסופי לחיפוש: 9 ספרות (אם הוזן מספר מלא)
  function toCore9(raw) {
    var c = toCore(raw);
    return c.length >= 9 ? c.slice(-9) : c;
  }

  // הטלפון הנקי השלם להצגה: 10 ספרות עם אפס מוביל, בלי שום סימן
  function toFull(raw) {
    var c = toCore9(raw);
    return c ? '0' + c : '';
  }

  // האם ערך שמור בטבלה (שם משתמש) הוא אותו טלפון בדיוק
  function sameNumber(username, core9) {
    return !!core9 && toCore9(username) === core9;
  }

  function uniq(arr) {
    var seen = Object.create(null);
    return arr.filter(function (x) {
      if (!x || seen[x]) return false;
      seen[x] = 1;
      return true;
    });
  }

  // מסמן אם ההתאמה מדויקת (אותו מספר בדיוק) או רק "מכיל"
  function tag(row, exact) {
    var copy = {};
    for (var k in row) if (Object.prototype.hasOwnProperty.call(row, k)) copy[k] = row[k];
    copy.__exact = exact;
    return copy;
  }

  // רשומות כפולות (אותו טלפון בפורמט שונה) – מאחדים לפי טלפון+סיסמה+סוג
  function dedupe(rows) {
    var seen = Object.create(null);
    var out = [];
    rows.forEach(function (r) {
      var key = toCore9(r.username) + '|' + (r.password || '') + '|' + (r['class'] || '');
      if (seen[key]) return;
      seen[key] = 1;
      out.push(r);
    });
    out.sort(function (a, b) { return (a.inactive ? 1 : 0) - (b.inactive ? 1 : 0); });
    return out;
  }

  /**
   * חיפוש חכם.
   * searchFn(q) -> Promise<Array>  (עלול לזרוק)
   * מחזיר: {status:'found'|'none'|'error'|'empty', core, full, hits, partial, tried, error}
   * חשוב: אם כל השאילתות נכשלו – מחזיר 'error' ולא 'אין לקוח',
   * כדי שתקלת רשת/התחברות לא תיראה כמו לקוח שלא קיים.
   */
  async function lookup(rawInput, searchFn) {
    var core = toCore(rawInput);
    if (!core) return { status: 'empty' };

    var isFull = core.length >= 9;
    var c9 = isFull ? core.slice(-9) : core;

    // החיפוש בשרת הוא "מכיל" על שם המשתמש כפי שנשמר, בלי ניקוי.
    // בטבלה יש את אותו טלפון בפורמטים שונים (0541234567 / 054-1234567 / 054-123-4567),
    // לכן שולחים כמה גרסאות במקביל ומסננים אצלנו התאמה מדויקת אחרי ניקוי.
    var queries = isFull
      ? uniq([c9, c9.slice(2), c9.slice(-4)])
      : uniq(core.length > 4 ? [core, core.slice(-4)] : [core]);

    var settled = await Promise.all(queries.map(function (q) {
      return Promise.resolve()
        .then(function () { return searchFn(q); })
        .then(
          function (list) { return { ok: true, list: list || [] }; },
          function (err) { return { ok: false, err: (err && err.message) || String(err) }; }
        );
    }));

    var errors = settled.filter(function (s) { return !s.ok; });

    // התאמה מדויקת אחרי ניקוי; ואם אין – התאמה "מכיל", כדי לתפוס רשומות
    // ששמורות עם תוספת (למשל 0501234567-2 או 05012345670)
    var hits = [];
    var rowsSeen = 0;
    settled.forEach(function (s) {
      if (!s.ok) return;
      rowsSeen += s.list.length;
      s.list.forEach(function (r) {
        var d = digitsOnly(r.username);
        if (isFull) {
          if (sameNumber(r.username, c9)) { hits.push(tag(r, true)); }
          else if (d.indexOf(c9) !== -1) { hits.push(tag(r, false)); }
        } else if (d.indexOf(core) !== -1) {
          hits.push(tag(r, true));
        }
      });
    });
    hits = dedupe(hits);
    hits.sort(function (a, b) { return (a.__exact ? 0 : 1) - (b.__exact ? 0 : 1); });

    var base = {
      core: c9,
      full: isFull ? '0' + c9 : '',
      partial: !isFull,
      tried: queries,
      rowsSeen: rowsSeen
    };

    if (hits.length) {
      base.status = 'found';
      base.hits = hits;
      // חלק מהשאילתות נכשלו – ייתכן שרשומה כפולה לא נטענה
      if (errors.length) base.warn = errors[0].err;
      return base;
    }
    if (errors.length) {
      base.status = 'error';
      base.error = errors[0].err;
      return base;
    }
    base.status = 'none';
    return base;
  }

  /* קריאה ל-API של נטפרי – חיפוש בלבד. */
  async function apiSearch(q) {
    var res;
    try {
      res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ search: q })
      });
    } catch (e) {
      throw new Error('הבקשה לשרת נחסמה (' + ((e && e.message) || e) + ')');
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('אין הרשאה – צריך להיות מחובר לנטפרי (' + res.status + ')');
    }
    if (!res.ok) throw new Error('השרת החזיר שגיאה ' + res.status);

    var text = await res.text();
    var data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('התקבל דף במקום נתונים – כנראה לא מחובר לנטפרי');
    }
    if (!data || !Array.isArray(data.list)) {
      throw new Error('תשובה לא צפויה מהשרת');
    }
    return data.list;
  }

  root.NFPhone = {
    API: API,
    digitsOnly: digitsOnly,
    toCore: toCore,
    toCore9: toCore9,
    toFull: toFull,
    sameNumber: sameNumber,
    dedupe: dedupe,
    tag: tag,
    lookup: lookup,
    apiSearch: apiSearch
  };
})(typeof self !== 'undefined' ? self : this);
