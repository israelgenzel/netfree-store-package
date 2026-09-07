'use strict';
/* אותו ממשק כמו החלונית בדף. כאן אין מקור משותף עם האתרים,
   ולכן כל בקשה עוברת דרך ה-service worker. */

var Ui = window.NFUi;
var Flow = window.NFFlow;
var H = window.NFHadran;
var Scan = window.NFScan;

// אותו עיצוב בדיוק כמו החלונית
var st = document.createElement('style');
st.textContent = Ui.CSS;
document.head.appendChild(st);

var $ = function (s) { return document.querySelector(s); };
var input = $('.q'), out = $('.out'), hint = $('.hint');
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

tabPhone.addEventListener('click', function () { setMode('phone'); });
tabDevice.addEventListener('click', function () { setMode('device'); });
$('.go').addEventListener('click', run);
document.querySelector('.selftest').addEventListener('click', async function () {
  out.innerHTML = '<div class="busy">בודק…</div>';
  var box = await Ui.selfTest();
  out.innerHTML = '';
  out.appendChild(box);
});
input.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); run(); }
});

var detected = document.querySelector('.detected');

/* בפתיחת ה-popup: סורק את הדף שעליו עומדים (גלסיקס או כל דף אחר)
   ומריץ אוטומטית – אבל רק כשאין ספק מה נבחר. */
(async function autoDetect() {
  var res;
  try {
    res = await Scan.scanActiveTab();
  } catch (e) {
    return; // דף שאי אפשר לסרוק – פשוט מתנהגים כרגיל
  }

  var devices = res.devices || [];
  var phones = res.phones || [];
  var selD = res.selDevices || [];
  var selP = res.selPhones || [];
  var anchored = res.anchored || [];
  var ticketNote = res.ticket ? ' (קריאה #' + res.ticket + ')' : '';
  if (!devices.length && !phones.length) return;

  function go(title, mode, value) {
    showFound(title, devices, phones);
    setMode(mode);
    input.value = value;
    run();
  }

  // 1. סימנת טקסט? הכרעה מפורשת שלך, גוברת על הכל
  if (selD.length === 1) { go('לפי מה שסימנת בדף', 'device', selD[0]); return; }
  if (!selD.length && selP.length === 1) { go('לפי מה שסימנת בדף', 'phone', selP[0]); return; }

  // 2. השדה "מזהה מכשיר" בכרטיס השיחה – זה המזהה של השיחה הנוכחית,
  //    להבדיל ממזהה שמישהו סתם הזכיר בהתכתבות
  if (anchored.length === 1) {
    go('מהשדה "מזהה מכשיר" בכרטיס' + ticketNote, 'device', anchored[0]);
    return;
  }

  // 3. מזהה אחד ויחיד בכל הדף
  if (devices.length === 1) { go('נמצא בדף מזהה מכשיר אחד', 'device', devices[0]); return; }

  // 4. אין מזהים כלל, וטלפון אחד ויחיד
  if (!devices.length && phones.length === 1) { go('נמצא בדף טלפון אחד', 'phone', phones[0]); return; }

  // 5. יותר מאחד – לא מנחשים
  showFound('נמצאו כמה ערכים בדף – בחר אחד' + ticketNote, devices, phones);
})();

function showFound(title, devices, phones) {
  detected.innerHTML = '';
  var box = Ui.el('div', 'found');
  box.appendChild(Ui.el('div', 'ttl', title));
  var chips = Ui.el('div', 'chips');

  function addChip(value, kind) {
    var b = Ui.el('button', 'chip');
    b.appendChild(Ui.el('span', 't', kind));
    b.appendChild(document.createTextNode(value));
    b.addEventListener('click', function () {
      setMode(kind === 'מכשיר' ? 'device' : 'phone');
      input.value = value;
      run();
    });
    chips.appendChild(b);
  }

  devices.forEach(function (d) { addChip(d, 'מכשיר'); });
  phones.forEach(function (p) { addChip(p, 'טלפון'); });
  box.appendChild(chips);
  detected.appendChild(box);
}

async function run() {
  var raw = input.value;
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
