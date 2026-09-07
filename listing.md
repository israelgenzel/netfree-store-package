# טקסטים להעלאה לחנות — Unlisted

העתק־הדבק לשדות ב‑Chrome Web Store Developer Dashboard.

---

## Store listing

**Name** (מקסימום 75 תווים)

```
חיפוש לקוח – נטפרי + הדרן
```

**Summary / תיאור קצר** (מקסימום 132 תווים)

```
טלפון בכל פורמט או מזהה מכשיר, ומקבלים מיד מי רשום בנטפרי, עם הטלפון הנקי והסיסמה. קריאה בלבד.
```

**Description / תיאור מלא**

```
כלי פנימי לצוות התמיכה. עונה על שאלה אחת: מי רשום בנטפרי, ומה הסיסמה.

שלוש דרכים לשאול:

• טלפון — בכל פורמט. מקפים, רווחים, קידומת בינלאומית, או מספר חלקי. התוסף מנקה
  ל-9 ספרות, מחפש, ומציג את הטלפון הנקי השלם ואת הסיסמה. אם אין — כתוב "אין לקוח".

• מזהה מכשיר — התוסף מושך מפורטל הדרן את הלקוח של המכשיר ואת כל מספרי הטלפון שלו,
  בודק כל אחד מהם בנטפרי, ומציג מי רשום ומי לא.

• אוטומטי מגלסיקס — לחיצה על סמל התוסף בזמן שאתה עומד על קריאה מזהה את המזהה של
  אותה קריאה מהשדה "מזהה מכשיר" בכרטיס השיחה, ומריצה אותו מיד.

למה זה לא סתם חיפוש רגיל: החיפוש בנטפרי הוא "מכיל" על שם המשתמש כפי שנשמר, בלי ניקוי,
ואותו טלפון מופיע בטבלה בפורמטים שונים. התוסף שולח כמה גרסאות של המספר במקביל ומסנן
התאמה מדויקת אחרי ניקוי, כך שלקוח קיים לא מתפספס בגלל מקף.

קריאה בלבד. התוסף לא יוצר, לא מוחק ולא משנה דבר באף מערכת:
• נטפרי — רק בקשת החיפוש, בדיוק זו שהאתר שולח בלחיצה על "חפש".
• הדרן — רק צפייה בדף המכשירים ובדף הלקוח. שום טופס לא נשלח.
• גלסיקס — קריאת טקסט בלבד, ורק ברגע שלוחצים על הסמל.

ההגבלה נאכפת בקוד: כל בקשה אחרת נדחית לפני שהיא יוצאת.

אין איסוף מידע, אין שמירה, אין שרת חיצוני ואין אנליטיקה.
```

**Category:** Workflow & Planning
**Language:** עברית (Hebrew)

**Visibility:** **Unlisted** — לא מופיע בחיפוש ובקטגוריות; ההתקנה רק דרך הקישור הישיר.

**Privacy policy URL:** קישור לעמוד שתעלו מ‑`privacy-policy.html`

---

## Privacy practices — הצדקות הרשאות

לכל שדה בטופס "Privacy practices". תרגום עברי מופיע אחרי כל תשובה, לנוחותכם.

**Single purpose description**

```
The extension answers one question for our support team: is this customer registered
in our NetFree VPN user table, and what is their password. It accepts a phone number
in any format, or a device ID, and returns the matching record.
```
> מטרה יחידה: לבדוק אם לקוח רשום בטבלת משתמשי ה‑VPN של נטפרי, ולהציג את הטלפון והסיסמה.

**`activeTab` justification**

```
When the user clicks the extension icon while viewing a support ticket, the extension
reads the visible text of that one page to find the device ID of the ticket, so the
user does not have to copy it manually. activeTab is used instead of a permanent host
permission so the extension has no standing access to any site, and reads a page only
at the moment the user explicitly invokes it.
```
> נבחר במכוון במקום הרשאה קבועה, כדי שלא תהיה גישה עומדת לשום אתר.

**`scripting` justification**

```
Used for two things: (1) injecting the read-only scan function into the active tab
after the user clicks the icon, to locate a device ID or phone number on the page;
(2) re-injecting the extension's own content script into an already-open netfree.link
or admin-prod.koshersvr.com tab that was loaded before the extension was installed.
No remote code is executed; all injected code ships inside the package.
```

**Host permission `https://netfree.link/*` justification**

```
The extension performs the same search request the site itself performs
(POST /api/auth-vpn/search) using the user's existing session, and displays the result.
This is the core function of the extension.
```

**Host permission `https://admin-prod.koshersvr.com/*` justification**

```
When searching by device ID, the extension reads two existing pages of our own admin
portal with GET requests — the device list and the customer page — to obtain the
customer's phone numbers, which are then checked against NetFree. It never submits
any form and never modifies portal data.
```

**Remote code:** No, I am not using remote code — כל הקוד ארוז בתוסף.

---

## Data usage — מה לסמן

| שאלה | תשובה |
|---|---|
| Personally identifiable information | **כן** — שמות ומספרי טלפון של לקוחות |
| Authentication information | **כן** — סיסמאות המשתמש ב‑VPN מוצגות למשתמש |
| Health / Financial / Location / Web history / User activity | **לא** |
| Personal communications | **לא** — טקסט ההתכתבות נסרק לאיתור תבנית בלבד, ולא נקרא, לא נשמר ולא נשלח |

**שלוש ההצהרות בתחתית — לסמן את שלושתן:**

- אינני מוכר או מעביר נתוני משתמש לצדדים שלישיים שאינם מאושרים ✔
- אינני משתמש בנתוני משתמש למטרות שאינן קשורות לפונקציה היחידה של התוסף ✔
- אינני משתמש בנתוני משתמש לקביעת כשירות אשראי או להלוואות ✔

כולן נכונות: המידע מוצג למשתמש ונעלם עם סגירת החלון. אין שמירה, אין שליחה, אין שרת.

---

## צעדי ההעלאה

1. להירשם ב‑`https://chrome.google.com/webstore/devconsole` — אגרה חד־פעמית של 5$.
2. להעלות את `netfree-phone-lookup-1.7.0.zip`.
3. למלא Store listing מהטקסטים למעלה, ולהעלות **צילום מסך אחד לפחות** (1280×800 או 640×400).
4. Privacy practices — ההצדקות למעלה + קישור למדיניות הפרטיות.
5. **Visibility → Unlisted.**
6. Submit for review. בדרך כלל כמה ימי עבודה.

**לגבי צילום המסך:** צלם את התוסף בפעולה — פותחים את החלונית ומחפשים מספר.
כדאי להשתמש במספר בדיקה ולא בלקוח אמיתי, כי הצילום נשמר אצל גוגל.
בווינדוס: `Win+Shift+S`, ואז לחתוך ל‑1280×800.

## אחרי האישור

הקישור שתקבלו הוא היחיד שמתקין את התוסף. שלחו אותו לצוות. עדכון גרסה בעתיד:
להעלות ZIP חדש עם `version` גבוה יותר ב‑`manifest.json` — הכרום של הצוות יתעדכן לבד.
