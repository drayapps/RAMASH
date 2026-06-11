/* ══════════════════════════════════
   עזר לרמ"ש · utils.js (פונקציות זמן)
   ══════════════════════════════════ */

// הפיכת מחרוזת זמן (HH:MM) לדקות כוללות מהבוקר
const t2m = t => { if(!t) return 0; const [h,m] = t.split(':').map(Number); return h*60+m; };

// הפיכת דקות כוללות למחרוזת זמן פורמלית (HH:MM) עם ריפוד אפסים
const m2t = m => { const v=((m%1440)+1440)%1440; return `${String(Math.floor(v/60)).padStart(2,'0')}:${String(v%60).padStart(2,'0')}`; };

// פורמט תצוגה של משך זמן בשעות ודקות
const fmtDur = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} שע'`;