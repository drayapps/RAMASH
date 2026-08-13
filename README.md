<div dir="rtl">

# עזר לרמ"ש 🛡️

> אפליקציית ווב לבניית סידורי סיורים ומשמרות אבטחה — עם ייצוא חכם לאקסל, PDF ווואטסאפ.
> נבנתה כ־**Single Page Application** ב־Vanilla JavaScript, ללא תלויות ובלי שרת.

<p align="center">
  <img alt="Vanilla JS" src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-RTL-E34F26?logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-Modular-1572B6?logo=css3&logoColor=white">
  <img alt="No dependencies" src="https://img.shields.io/badge/Dependencies-0-success">
  <img alt="PWA ready" src="https://img.shields.io/badge/Mobile-First-blueviolet">
</p>

---

## 🎯 למחפש/ת עבודה בהייטק — למה הפרויקט הזה בתיק העבודות שלך

הקובץ הזה נכתב במיוחד כך שאפשר להציג אותו בראיון עבודה או בפרופיל GitHub. הוא מדגים
פתרון של **בעיה אמיתית מהשטח** בקוד נקי, מודולרי ותחזוקתי — בלי פריימוורקים שמסתירים
את ההבנה של היסודות.

**מה הפרויקט מוכיח למגייס/ת טכני/ת:**

| יכולת | איפה זה מופיע בקוד |
|-------|-------------------|
| שליטה ב־JavaScript טהור (ES6+) | לוגיקת זמנים, מודול State, מניפולציית DOM |
| חשיבה אלגוריתמית | יצירת תבניות סיור (`genFixed` / `genJitter` / `genRandom`) וחלוקת משמרת |
| ארכיטקטורה מודולרית | הפרדת אחריות בין קבצי `js/*` ו־`style/*` |
| UX ו־RTL בעברית | ממשק Mobile-First, נגיש, מותאם ימין-לשמאל |
| אינטגרציות ייצוא | Excel, PDF ו־WhatsApp מתוך הדפדפן בלבד |
| קוד בלי תלויות | `0` חבילות npm — כל השרשרת מובנת מקצה לקצה |

---

## ✨ יכולות עיקריות

- 🕒 **ניהול משמרות** — בוקר / צהריים / לילה עם שעות התחלה וסיום גמישות.
- 🔁 **תבניות סיור חכמות** — פערים קבועים, קצב ממוצע עם "שב"ש" אקראי, או פערים רנדומליים בלתי־צפויים.
- 👥 **חלוקה אוטומטית** — פיצול המשמרת בין מספר סיירים והקצאה אוטומטית של משימות.
- 📊 **ייצוא לאקסל** — יצירת קובץ `.xlsx` מוכן להדפסה, מהדפדפן.
- 📄 **ייצוא ל־PDF** — פלט מעוצב ומותאם להדפסה.
- 💬 **שיתוף בוואטסאפ** — הפקת הודעת סידור מוכנה לשליחה בקבוצה.
- 📱 **Mobile-First & RTL** — עובד חלק בנייד ומותאם לעברית.

---

## 🏗️ ארכיטקטורה ומבנה הקוד

הפרויקט בנוי בהפרדת אחריות ברורה — כל קובץ אחראי על תחום אחד:

</div>

```text
RAMASH/
├── index.html               # שלד הממשק (RTL, Mobile-First)
├── app.js                   # ליבה: State, utils של זמן, הגדרות משמרת
├── style.css                # סגנון ראשי
├── js/
│   ├── init.js              # אתחול האפליקציה וקישור אירועים
│   ├── templates.js         # אלגוריתמים ליצירת תבניות סיור
│   ├── render.js            # רינדור הטבלה והממשק
│   ├── auto-assign.js       # הקצאה אוטומטית של סיירים
│   ├── utils.js             # פונקציות עזר כלליות
│   ├── excel-export.js      # ייצוא לאקסל
│   ├── pdf-export.js        # ייצוא ל-PDF
│   └── whatsapp-export.js   # הפקת הודעת וואטסאפ
└── style/
    ├── variables.css        # משתני עיצוב (design tokens)
    ├── layout.css           # פריסה
    ├── table.css            # עיצוב הטבלה
    ├── modal.css            # חלונות קופצים
    ├── responsive.css       # התאמה למסכים
    └── print.css            # עיצוב להדפסה
```

<div dir="rtl">

### עקרונות תכנון

- **Separation of Concerns** — לוגיקה, רינדור וייצוא בקבצים נפרדים.
- **Design Tokens** — צבעים ומרווחים מרוכזים ב־`variables.css`.
- **Zero-Build** — נטען ישירות בדפדפן, ללא שלב bundling/transpile.
- **Progressive Enhancement** — נבנה סביב HTML סמנטי ותקין.

---

## 🚀 הרצה מקומית

אין תלויות ואין צורך ב־build. פשוט מגישים את התיקייה כשרת סטטי:

</div>

```bash
# שכפול המאגר
git clone https://github.com/drayapps/ramash.git
cd ramash

# הרצה עם כל שרת סטטי — לדוגמה Python
python3 -m http.server 8080
# ואז נכנסים ל- http://localhost:8080
```

<div dir="rtl">

> אפשר גם פשוט לפתוח את `index.html` ישירות בדפדפן.

---

## 🧠 הצצה לקוד — חשיבה אלגוריתמית

הלוגיקה שמאחורי "שב"ש" (סיורים בלתי־צפויים) — קצב ממוצע קבוע עם רעש אקראי,
כדי שהסיורים לא ייפלו על שעות עגולות וניתנות לחיזוי:

</div>

```javascript
// קצב ממוצע קבוע, שעות אקראיות — שב"ש לא צפוי
function genJitter(start, end, base, jitter) {
  const list = [];
  let cur = t2m(start), en = t2m(end);
  if (en <= cur) en += 1440;            // חציית חצות
  const TYPES = ['רגלי', 'רכוב', 'מעורב'];
  cur += 5 + Math.floor(Math.random() * jitter);
  while (cur <= en) {
    list.push({ time: m2t(cur), type: TYPES[list.length % TYPES.length] });
    const gap = base + Math.round((Math.random() * 2 - 1) * jitter);
    cur += Math.max(12, gap);           // מרווח מינימלי מוגן
  }
  return list;
}
```

<div dir="rtl">

---

## 🛠️ סטאק טכנולוגי

- **JavaScript (ES6+)** — Vanilla, ללא פריימוורק.
- **HTML5** סמנטי עם תמיכת RTL מלאה.
- **CSS3** מודולרי עם CSS Variables.
- **Web APIs** — DOM, Blob, יצוא קבצים בצד הלקוח.

---

## 📌 תובנות ולקחים מהפרויקט

- בניית SPA שלם ותחזוקתי **ללא פריימוורק** מחזקת הבנה של יסודות ה־DOM ומחזור החיים של אפליקציה.
- ייצוא קבצים (Excel/PDF) בצד הלקוח בלבד — עבודה עם `Blob` ו־APIs של הדפדפן.
- עיצוב Mobile-First ו־RTL דורש תשומת לב לפרטים בפריסה ובנגישות.

---

<div align="center">
נבנה בעברית ובאהבה · פרויקט תיק־עבודות להצגת יכולות פרונט־אנד
</div>

</div>
