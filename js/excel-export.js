/* ══════════════════════════════════
   excel-export.js — ייצוא Excel יוקרתי (ExcelJS)
   טבלה מעוצבת, מקודדת בצבע, קריאה גם במובייל
   ══════════════════════════════════ */

/* ── טעינת ExcelJS בעת הצורך ── */
function loadExcelJS() {
  return new Promise((resolve, reject) => {
    if (window.ExcelJS) return resolve(window.ExcelJS);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
    s.onload = () => resolve(window.ExcelJS);
    s.onerror = () => reject(new Error('ExcelJS load failed'));
    document.head.appendChild(s);
  });
}

/* ── פלטה (תואמת לעיצוב האפליקציה) ── */
const XL = {
  ink:      'FF1C2433',
  inkSoft:  'FF525C70',
  white:    'FFFFFFFF',
  accent:   'FF4C5FD5',
  accentSf: 'FFEEF0FC',
  handoff:  'FF3A4BB8',
  handoffSf:'FFF4F6FF',
  break:    'FFC2820A',
  breakSf:  'FFFCF8EF',
  patrol:   'FF3F8E6E',
  patrolSf: 'FFFFFFFF',
  line:     'FFE8ECF2',
  line2:    'FFF1F4F8',
  band:     'FFFBFCFD',
  muted:    'FF8A93A6',
};

const thin = c => ({ style: 'thin', color: { argb: c } });

async function exportExcel() {
  const date = document.getElementById('f-date').value || 'ללא';
  const mgr  = document.getElementById('f-mgr').value  || '—';
  const sn   = S.shiftName;

  toast('📊 מכין קובץ אקסל…', 6000);

  let ExcelJS;
  try { ExcelJS = await loadExcelJS(); }
  catch (e) { toast('⚠️ לא ניתן לטעון את מנוע האקסל — בדקו חיבור'); return; }

  const wb = new ExcelJS.Workbook();
  wb.creator = 'עזר לרמ"ש';
  wb.created = new Date();

  const ws = wb.addWorksheet('שבצ"ק', {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 4 }],
    properties: { defaultRowHeight: 22, tabColor: { argb: 'FF4C5FD5' } },
    pageSetup: {
      orientation: 'portrait', paperSize: 9,
      fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      printTitlesRow: '4:4',
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
    },
  });

  const posLbls = S.positions.map(p => p.lbl);
  const headers = ['שעה', 'סוג פעילות', ...posLbls, 'הערה'];
  const lastCol = headers.length;
  const colLetter = n => {
    let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s;
  };
  const L = colLetter(lastCol);

  /* ══ שורה 1 — כותרת ממותגת ══ */
  ws.mergeCells(`A1:${L}1`);
  const title = ws.getCell('A1');
  title.value = `עזר לרמ"ש  ·  ${sn}`;
  title.font = { name: 'Arial', size: 18, bold: true, color: { argb: XL.white } };
  title.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.accent } };
  ws.getRow(1).height = 38;

  /* ══ שורה 2 — מטא ══ */
  ws.mergeCells(`A2:${L}2`);
  const meta = ws.getCell('A2');
  meta.value = `תאריך: ${date}        רמ"ש: ${mgr}        ${S.shiftStart}–${S.shiftEnd}`;
  meta.font = { name: 'Arial', size: 11, color: { argb: XL.inkSoft } };
  meta.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
  meta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.accentSf } };
  ws.getRow(2).height = 26;

  /* ══ שורה 3 — ריווח ══ */
  ws.getRow(3).height = 8;

  /* ══ שורה 4 — כותרות עמודות ══ */
  const headRow = ws.getRow(4);
  headers.forEach((h, i) => {
    const c = headRow.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Arial', size: 11, bold: true, color: { argb: XL.white } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.ink } };
    c.alignment = { horizontal: i === 0 ? 'right' : 'center', vertical: 'middle' };
    c.border = { bottom: thin(XL.ink), top: thin(XL.ink), left: thin(XL.line), right: thin(XL.line) };
  });
  headRow.height = 30;

  /* ══ גוף — שורות מקודדות בצבע ══ */
  let r = 5;

  const styleRow = (row, kind) => {
    const sf = kind === 'handoff' ? XL.handoffSf : kind === 'break' ? XL.breakSf
             : kind === 'section' ? XL.accentSf : XL.white;
    const accent = kind === 'handoff' ? XL.handoff : kind === 'break' ? XL.break
                 : kind === 'patrol' ? XL.patrol : XL.ink;
    for (let ci = 1; ci <= lastCol; ci++) {
      const c = row.getCell(ci);
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sf } };
      c.border = { bottom: thin(XL.line2), left: thin(XL.line2), right: thin(XL.line2) };
      if (!c.font) c.font = { name: 'Arial', size: 11, color: { argb: XL.ink } };
      c.alignment = c.alignment || { vertical: 'middle', horizontal: 'center' };
    }
    // time cell (col 1)
    const t = row.getCell(1);
    t.font = { name: 'Arial', size: 12, bold: true, color: { argb: XL.ink } };
    t.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
    // type cell (col 2)
    const ty = row.getCell(2);
    ty.font = { name: 'Arial', size: 11, bold: kind !== 'patrol', color: { argb: accent } };
    ty.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
  };

  /* ── קיבוץ סיורים לפי חלק עם findPart (תופס הכל, כולל חציית חצות) ── */
  const patrolsByPart = new Map();
  S.parts.forEach(p => patrolsByPart.set(p.id, []));
  S.patrols.forEach(pt => {
    if (!pt.time) return;
    const part = findPart(pt.time) || S.parts[S.parts.length - 1];
    if (!part) return;
    if (!patrolsByPart.has(part.id)) patrolsByPart.set(part.id, []);
    patrolsByPart.get(part.id).push(pt);
  });

  S.parts.forEach(part => {
    /* כותרת חלק (שורת מקטע ממוזגת) */
    ws.mergeCells(`A${r}:${L}${r}`);
    const sec = ws.getRow(r);
    const sc = sec.getCell(1);
    sc.value = `▸  ${part.name}   ·   ${part.start}–${part.end}`;
    sc.font = { name: 'Arial', size: 11, bold: true, color: { argb: XL.handoff } };
    sc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.accentSf } };
    sc.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
    sec.height = 24;
    for (let ci = 1; ci <= lastCol; ci++) sec.getCell(ci).border = { bottom: thin(XL.line), top: thin(XL.line) };
    r++;

    /* חילוף */
    const ho = ws.getRow(r);
    ho.getCell(1).value = part.start;
    ho.getCell(2).value = 'חילוף משמרת';
    S.positions.forEach((pos, i) => { ho.getCell(3 + i).value = part.assigns[pos.id] || '—'; });
    ho.getCell(lastCol).value = '';
    ho.height = 24;
    styleRow(ho, 'handoff');
    // guard names bold
    S.positions.forEach((pos, i) => {
      ho.getCell(3 + i).font = { name: 'Arial', size: 11, bold: true, color: { argb: XL.ink } };
    });
    r++;

    /* הפסקה */
    if (part.brk) {
      const br = ws.getRow(r);
      br.getCell(1).value = part.brk;
      br.getCell(2).value = 'הפסקה';
      S.positions.forEach((pos, i) => { br.getCell(3 + i).value = ''; });
      br.height = 22;
      styleRow(br, 'break');
      r++;
    }

    /* סיורים בחלק (כל הסיורים — ממוינים לפי שעה) */
    const mine = (patrolsByPart.get(part.id) || [])
      .slice()
      .sort((a, b) => normKey(a.time) - normKey(b.time));

    mine.forEach(pt => {
      const pr = ws.getRow(r);
      pr.getCell(1).value = pt.time;
      pr.getCell(2).value = `סיור ${pt.type}`;
      S.positions.forEach((pos, i) => { pr.getCell(3 + i).value = ''; });
      pr.getCell(lastCol).value = pt.note || '';
      pr.height = 22;
      styleRow(pr, 'patrol');
      r++;
    });
  });

  /* ══ שורת סיכום ══ */
  ws.mergeCells(`A${r}:${L}${r}`);
  const sumRow = ws.getRow(r);
  const sumCell = sumRow.getCell(1);
  sumCell.value = `סה"כ: ${S.parts.length} חלקים · ${S.patrols.length} סיורים · ${S.positions.length} עמדות`;
  sumCell.font = { name: 'Arial', size: 10, bold: true, color: { argb: XL.muted } };
  sumCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.band } };
  sumCell.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
  sumRow.height = 22;
  for (let ci = 1; ci <= lastCol; ci++) sumRow.getCell(ci).border = { top: thin(XL.line) };
  r++;

  /* ══ רוחב עמודות (מותאם לקריאות) ══ */
  ws.getColumn(1).width = 11;             // שעה
  ws.getColumn(2).width = 22;             // סוג פעילות
  S.positions.forEach((_, i) => { ws.getColumn(3 + i).width = 16; }); // עמדות
  ws.getColumn(lastCol).width = 20;       // הערה

  /* גבול חיצוני לטבלה */
  for (let ci = 1; ci <= lastCol; ci++) {
    ws.getCell(`${colLetter(ci)}4`).border = {
      ...ws.getCell(`${colLetter(ci)}4`).border, top: thin(XL.ink), bottom: thin(XL.ink),
    };
  }

  /* ══ הורדה ══ */
  try {
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `שבצק_${date.replace(/\//g, '-')}.xlsx`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('✅ קובץ האקסל הורד');
  } catch (e) {
    toast('⚠️ שגיאה בהפקת הקובץ');
  }
}