/* Service worker: מרכזיית הבקשות.
   מנסה להביא בעצמו (יש לו הרשאה לשני האתרים), ואם זה נכשל –
   מבקש מטאב פתוח של אותו אתר לבצע את הבקשה מהדף עצמו.
   הכל קריאה בלבד: חיפוש בנטפרי, ו-GET של דפים קיימים בפורטל הדרן. */

var TARGETS = {
  netfree: { origin: 'https://netfree.link', match: 'https://netfree.link/*' },
  hadran: { origin: 'https://admin-prod.koshersvr.com', match: 'https://admin-prod.koshersvr.com/*' }
};

// רק המסלולים שהתוסף באמת צריך – שומר על כך שהתוסף לא יכול לשמש לשום דבר אחר
function allowed(target, path, method) {
  if (target === 'netfree') {
    return method === 'POST' && path === '/api/auth-vpn/search';
  }
  if (target === 'hadran') {
    return method === 'GET' && (/^\/my\/devices(\?|$)/.test(path) || /^\/my\/customers\/\d+$/.test(path));
  }
  return false;
}

// אף שלב לא נשאר תלוי לנצח – תקיעה הופכת לשגיאה במקום לשתיקה
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error(label + ' לא הגיב תוך ' + (ms / 1000) + ' שניות')); }, ms);
    })
  ]);
}

async function directFetch(target, path, opts) {
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 15000);
  try {
    var res = await fetch(TARGETS[target].origin + path, {
      method: opts.method || 'GET',
      headers: opts.headers || undefined,
      body: opts.body || undefined,
      credentials: 'include',
      signal: ctrl.signal
    });
    var text = await res.text();
    return { status: res.status, url: res.url, text: text };
  } finally {
    clearTimeout(timer);
  }
}

async function findTab(target) {
  var tabs = await chrome.tabs.query({ url: TARGETS[target].match });
  if (!tabs.length) return null;
  return tabs.find(function (t) { return t.active; }) || tabs[0];
}

async function askTab(tabId, msg) {
  try {
    return await withTimeout(chrome.tabs.sendMessage(tabId, msg), 15000, 'הטאב');
  } catch (e) {
    // הדף נפתח לפני התקנת התוסף – מזריקים ומנסים שוב
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['lib/phone.js', 'lib/hadran.js', 'lib/net.js', 'lib/ui.js', 'lib/flow.js', 'content.js']
    });
    return await withTimeout(chrome.tabs.sendMessage(tabId, msg), 15000, 'הטאב');
  }
}

async function viaTab(target, path, opts) {
  var tab = await findTab(target);
  if (!tab) {
    throw new Error('צריך טאב פתוח ומחובר של ' + TARGETS[target].origin.replace('https://', ''));
  }
  var res = await askTab(tab.id, {
    type: 'nf-fetch-page',
    target: target,
    path: path,
    method: opts.method,
    headers: opts.headers,
    body: opts.body
  });
  if (!res) throw new Error('אין תשובה מהטאב');
  if (res.error) throw new Error(res.error);
  return res;
}

/* האם התשובה באמת מהאתר המחובר, ולא דף התחברות?
   ה-service worker לא בהכרח שולח את עוגיית ההתחברות, והאתרים מחזירים אז
   דף HTML עם סטטוס 200 – כלומר בלי הבדיקה הזו זה נראה כמו "אין תוצאות". */
function looksAuthenticated(target, res) {
  if (!res || res.status < 200 || res.status >= 300) return false;
  if (target === 'netfree') {
    try {
      var data = JSON.parse(res.text);
      return !!data && Array.isArray(data.list);
    } catch (e) { return false; }
  }
  // בפורטל: תיבת החיפוש של רשימת המכשירים, או שדות דף הלקוח
  return res.text.indexOf('name="search"') !== -1 ||
         res.text.indexOf('name="partner__name"') !== -1;
}

/* ישירות; ואם נכשל או חזר דף התחברות – דרך טאב פתוח של אותו אתר. */
async function fetchAny(target, path, opts) {
  var directRes = null;
  try {
    directRes = await directFetch(target, path, opts);
    if (looksAuthenticated(target, directRes)) return directRes;
  } catch (e) { /* ננסה דרך טאב */ }

  try {
    return await viaTab(target, path, opts);
  } catch (tabErr) {
    // אין טאב פתוח: מחזירים את התשובה הישירה כדי שהצד הקורא ייתן שגיאה מדויקת
    if (directRes) return directRes;
    throw new Error((tabErr && tabErr.message) || String(tabErr));
  }
}

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg) return;

  if (msg.type === 'nf-ping') {
    // סופרים טאבים פתוחים של שני האתרים – מאמת שאיתור הטאבים עובד
    // גם בלי הרשאת "tabs", מכוח ה-host permissions בלבד
    Promise.all([
      chrome.tabs.query({ url: TARGETS.netfree.match }).catch(function () { return []; }),
      chrome.tabs.query({ url: TARGETS.hadran.match }).catch(function () { return []; })
    ]).then(function (r) {
      sendResponse({
        ok: true,
        version: chrome.runtime.getManifest().version,
        netfreeTabs: (r[0] || []).length,
        hadranTabs: (r[1] || []).length
      });
    }, function () {
      sendResponse({ ok: true, version: chrome.runtime.getManifest().version });
    });
    return true;
  }
  if (msg.type !== 'nf-fetch') return;

  // מרגע זה חובה לענות בכל מסלול – אחרת הצד השני מקבל
  // "The message port closed before a response was received"
  var answered = false;
  function reply(payload) {
    if (answered) return;
    answered = true;
    try { sendResponse(payload); } catch (e) { /* הצד השני כבר נסגר */ }
  }

  try {
    var method = msg.method || 'GET';
    if (!TARGETS[msg.target] || !allowed(msg.target, msg.path, method)) {
      reply({ error: 'בקשה לא מורשית: ' + msg.target + ' ' + method + ' ' + msg.path });
      return true;
    }
    // רשת ביטחון: גם אם שרשרת הניסיונות נתקעת, תמיד תצא תשובה
    var guard = setTimeout(function () { reply({ error: 'הבקשה נתקעה ובוטלה' }); }, 22000);
    fetchAny(msg.target, msg.path, { method: method, headers: msg.headers, body: msg.body })
      .then(
        function (r) { clearTimeout(guard); reply(r); },
        function (err) { clearTimeout(guard); reply({ error: (err && err.message) || String(err) }); }
      );
  } catch (e) {
    reply({ error: (e && e.message) || String(e) });
  }
  return true;
});

/* בלי הרשאת tabs אין לנו את ה-url של הטאב הפעיל, ולכן פשוט מנסים לדבר איתו.
   בדף שאין לנו בו הרשאה גם ההזרקה תיכשל, וזה בסדר – פשוט לא קורה כלום. */
chrome.commands.onCommand.addListener(async function (cmd) {
  if (cmd !== 'toggle-panel') return;
  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var tab = tabs[0];
  if (!tab || !tab.id) return;
  try { await askTab(tab.id, { type: 'nf-toggle-panel' }); } catch (e) { /* לא דף שלנו */ }
});
