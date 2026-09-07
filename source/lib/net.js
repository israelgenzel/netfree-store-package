/* תעבורה: מביא דפים/נתונים משני האתרים, עם נפילה אוטומטית בין המסלולים.
   כל הבקשות כאן הן קריאה בלבד – חיפוש בנטפרי, ו-GET של דפים קיימים בפורטל הדרן. */
(function (root) {
  'use strict';

  var TARGETS = {
    netfree: 'https://netfree.link',
    hadran: 'https://admin-prod.koshersvr.com'
  };

  function originOf(target) { return TARGETS[target]; }

  function sameOrigin(target) {
    return typeof location !== 'undefined' && location.origin === TARGETS[target];
  }

  // בקשה ישירה מההקשר הנוכחי
  async function direct(target, path, opts) {
    opts = opts || {};
    var res = await fetch(TARGETS[target] + path, {
      method: opts.method || 'GET',
      headers: opts.headers || undefined,
      body: opts.body || undefined,
      credentials: 'include'
    });
    var text = await res.text();
    return { status: res.status, url: res.url, text: text };
  }

  var MSG_TIMEOUT = 25000;

  // שליחת הודעה אחת ל-service worker, עם תקרת זמן משלה
  function sendOnce(payload) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('אין תשובה מהתוסף בזמן'));
      }, MSG_TIMEOUT);

      try {
        chrome.runtime.sendMessage(payload, function (res) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (chrome.runtime.lastError) { reject(new Error(chrome.runtime.lastError.message)); return; }
          if (!res) { reject(new Error('אין תשובה מהתוסף')); return; }
          if (res.error) { reject(new Error(res.error)); return; }
          resolve(res);
        });
      } catch (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(e);
      }
    });
  }

  /* בקשה דרך ה-service worker.
     ב-MV3 ה-service worker נרדם, וההודעה הראשונה שמעירה אותו נופלת לפעמים
     ב-"The message port closed before a response was received".
     לכן: ניסיון שני אחרי השהיה קצרה, שכבר פוגש worker ער. */
  async function viaBackground(target, path, opts) {
    var payload = {
      type: 'nf-fetch',
      target: target,
      path: path,
      method: (opts && opts.method) || 'GET',
      headers: (opts && opts.headers) || null,
      body: (opts && opts.body) || null
    };
    try {
      return await sendOnce(payload);
    } catch (first) {
      var msg = String((first && first.message) || first);
      // שגיאה שמגיעה מהשרת עצמו – אין טעם לנסות שוב
      if (msg.indexOf('message port closed') === -1 &&
          msg.indexOf('Could not establish connection') === -1 &&
          msg.indexOf('אין תשובה מהתוסף') === -1) {
        throw first;
      }
      await new Promise(function (r) { setTimeout(r, 250); });
      try {
        return await sendOnce(payload);
      } catch (second) {
        throw new Error('הרקע של התוסף לא עונה (' + ((second && second.message) || second) +
          '). נסה לרענן את התוסף ב-chrome://extensions ואת הדף.');
      }
    }
  }

  /* אם אנחנו כבר על האתר הנכון – בקשה ישירה (אותו מקור, ההתחברות הקיימת).
     אחרת, או אם זה נכשל – דרך ה-service worker. */
  async function request(target, path, opts) {
    if (!TARGETS[target]) throw new Error('יעד לא מוכר: ' + target);
    if (sameOrigin(target)) {
      try { return await direct(target, path, opts); } catch (e) { /* ננסה דרך הרקע */ }
    }
    return viaBackground(target, path, opts);
  }

  /* חיפוש בנטפרי – בדיוק אותה בקשה שהאתר עצמו שולח בלחיצה על "חפש" */
  async function netfreeSearch(q) {
    var res = await root.NFNet.request('netfree', '/api/auth-vpn/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ search: q })
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error('אין הרשאה – צריך להיות מחובר לנטפרי (' + res.status + ')');
    }
    if (res.status < 200 || res.status >= 300) {
      throw new Error('נטפרי החזיר שגיאה ' + res.status);
    }
    var data;
    try { data = JSON.parse(res.text); }
    catch (e) { throw new Error('התקבל דף במקום נתונים – כנראה לא מחובר לנטפרי'); }
    if (!data || !Array.isArray(data.list)) throw new Error('תשובה לא צפויה מנטפרי');
    return data.list;
  }

  /* GET של דף בפורטל הדרן – קריאה בלבד */
  async function hadranGet(path) {
    var res = await root.NFNet.request('hadran', path);
    if (res.status < 200 || res.status >= 300) {
      throw new Error('הפורטל החזיר שגיאה ' + res.status);
    }
    return res.text;
  }

  root.NFNet = {
    TARGETS: TARGETS,
    originOf: originOf,
    sameOrigin: sameOrigin,
    direct: direct,
    sendOnce: sendOnce,
    request: request,
    netfreeSearch: netfreeSearch,
    hadranGet: hadranGet
  };
})(typeof self !== 'undefined' ? self : this);
