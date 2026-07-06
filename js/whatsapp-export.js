/* ══════════════════════════════════
   whatsapp-export.js — כרטיס סיור אישי כתמונה (PNG)
   מותאם לשליחה בוואטסאפ — אנכי, קומפקטי, קריא בטלפון
   ══════════════════════════════════ */

/* ── בניית רשימת אירועים (זהה ללוגיקת ה-PDF) ── */
function buildEventList() {
  const events = [];
  S.parts.forEach(part => {
    events.push({
      key: normKey(part.start), time: part.start, type: 'handoff',
      label: 'עלייה למשמרת', partName: part.name, partRange: `${part.start}–${part.end}`,
      guardMap: Object.fromEntries(S.positions.map(p => [p.id, part.assigns[p.id] || ''])),
    });
    if (part.brk) events.push({
      key: normKey(part.brk), time: part.brk, type: 'break',
      label: 'הפסקה', partName: part.name, partRange: `${part.start}–${part.end}`,
      guardMap: Object.fromEntries(S.positions.map(p => [p.id, part.assigns[p.id] || ''])),
    });
  });
  S.patrols.forEach(pt => {
    if (!pt.time) return;
    const part = findPart(pt.time);
    events.push({
      key: normKey(pt.time), time: pt.time, type: 'patrol',
      label: `סיור ${pt.type}`, note: pt.note || '',
      partName: part ? part.name : '', partRange: part ? `${part.start}–${part.end}` : '',
      guardMap: part ? Object.fromEntries(S.positions.map(p => [p.id, part.assigns[p.id] || ''])) : {},
    });
  });
  events.sort((a, b) => a.key - b.key);
  return events;
}

/* ── איסוף מסיירי עמדה 20 → אירועים אישיים ── */
function collectPatrollers() {
  const events = buildEventList();
  const patrolPositions = S.positions.filter(p => p.lbl.includes('20'));
  const map = new Map(); // name → { posLbl, events:[] }

  events.forEach(ev => {
    patrolPositions.forEach(pos => {
      const name = ev.guardMap[pos.id];
      if (!name) return;
      if (!map.has(name)) map.set(name, { posLbl: pos.lbl, events: [] });
      map.get(name).events.push({ ...ev, posLbl: pos.lbl });
    });
  });

  // דדופ לפי time+type
  map.forEach(rec => {
    const seen = new Set();
    rec.events = rec.events.filter(ev => {
      const k = ev.time + ev.type;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
  });
  return map;
}

/* ── HTML של כרטיס בודד (אנכי, רוחב קבוע לוואטסאפ) ── */
function buildCardHTML(name, rec, meta) {
  const { date, mgr, sn } = meta;
  const patrols = rec.events.filter(e => e.type === 'patrol');
  const initials = name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('');

  const rowAccent = t => t === 'handoff' ? '#4C5FD5' : t === 'break' ? '#C2820A' : '#3F8E6E';
  const rowBg     = t => t === 'handoff' ? '#F4F6FF' : t === 'break' ? '#FCF8EF' : '#FFFFFF';

  let lastPart = '';
  let rows = '';
  rec.events.forEach(ev => {
    if (ev.partName !== lastPart) {
      lastPart = ev.partName;
      rows += `<div class="wc-section">${ev.partName} · ${ev.partRange}</div>`;
    }
    const lbl = ev.label + (ev.note ? ` — ${ev.note}` : '');
    rows += `
      <div class="wc-row" style="background:${rowBg(ev.type)};border-right:5px solid ${rowAccent(ev.type)}">
        <div class="wc-time">${ev.time}</div>
        <div class="wc-act">
          <span class="wc-dot" style="background:${rowAccent(ev.type)}"></span>
          <span class="wc-lbl" style="color:${rowAccent(ev.type)}">${lbl}</span>
        </div>
      </div>`;
  });

  return `
    <div class="wa-card" id="wa-card">
      <div class="wa-head">
        <div class="wa-avatar">${initials}</div>
        <div class="wa-id">
          <div class="wa-name">${name}</div>
          <div class="wa-pos">${rec.posLbl} · ${patrols.length} סיורים</div>
        </div>
      </div>
      <div class="wa-meta">
        <span class="wa-chip">${sn}</span>
        <span class="wa-chip">${S.shiftStart}–${S.shiftEnd}</span>
        <span class="wa-chip">${date}</span>
        <span class="wa-chip">רמ"ש: ${mgr}</span>
      </div>
      <div class="wa-body">${rows}</div>
      <div class="wa-foot">לוח הסיורים האישי שלך · הופק ע״י עזר לרמ״ש</div>
    </div>`;
}

/* ── CSS מוטמע לכרטיס (כדי ש-html2canvas יתפוס הכל) ── */
const WA_CARD_CSS = `
  .wa-stage { position: fixed; top: -10000px; right: -10000px; }
  .wa-card {
    width: 720px; box-sizing: border-box;
    background: #FBFCFD; border: 1px solid #E8ECF2;
    border-radius: 22px; overflow: hidden;
    font-family: 'IBM Plex Sans','Arial Hebrew',Arial,sans-serif;
    direction: rtl; color: #1C2433;
  }
  .wa-head {
    display: flex; align-items: center; gap: 18px;
    padding: 28px 30px 22px; background: #4C5FD5;
  }
  .wa-avatar {
    width: 64px; height: 64px; border-radius: 18px;
    background: rgba(255,255,255,.2); color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: 26px; font-weight: 700; flex-shrink: 0;
  }
  .wa-name { font-size: 30px; font-weight: 700; color: #fff; line-height: 1.15; }
  .wa-pos  { font-size: 17px; color: rgba(255,255,255,.85); margin-top: 3px; font-family:'IBM Plex Mono',monospace; }
  .wa-meta {
    display: flex; flex-wrap: wrap; gap: 8px;
    padding: 16px 30px; background: #fff; border-bottom: 1px solid #E8ECF2;
  }
  .wa-chip {
    font-size: 15px; font-weight: 600; color: #525C70;
    background: #F1F4F8; border-radius: 999px; padding: 6px 14px;
    font-family: 'IBM Plex Mono',monospace;
  }
  .wa-body { padding: 14px 22px 6px; }
  .wc-section {
    font-size: 16px; font-weight: 700; color: #3A4BB8;
    background: #EEF0FC; border-radius: 10px;
    padding: 9px 16px; margin: 14px 0 9px;
  }
  .wc-row {
    display: flex; align-items: center; gap: 16px;
    border: 1px solid #EEF1F6; border-radius: 12px;
    padding: 13px 16px; margin-bottom: 8px;
  }
  .wc-time {
    font-family: 'IBM Plex Mono',monospace; font-weight: 700;
    font-size: 25px; color: #1C2433; min-width: 78px;
  }
  .wc-act { display: flex; align-items: center; gap: 10px; flex: 1; }
  .wc-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
  .wc-lbl { font-size: 19px; font-weight: 600; }
  .wa-foot {
    text-align: center; font-size: 14px; color: #B4BCC9;
    padding: 16px 20px 22px; font-family: 'IBM Plex Mono',monospace;
  }
`;

/* ── טעינת html2canvas בעת הצורך ── */
function loadHtml2Canvas() {
  return new Promise((resolve, reject) => {
    if (window.html2canvas) return resolve(window.html2canvas);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.onload = () => resolve(window.html2canvas);
    s.onerror = () => reject(new Error('html2canvas load failed'));
    document.head.appendChild(s);
  });
}

/* ── רינדור כרטיס יחיד ל-canvas ── */
async function renderCardToCanvas(html) {
  const stage = document.createElement('div');
  stage.className = 'wa-stage';
  stage.innerHTML = `<style>${WA_CARD_CSS}</style>` + html;
  document.body.appendChild(stage);

  // המתנה קצרה לציור פונטים
  await new Promise(r => setTimeout(r, 60));

  const node = stage.querySelector('#wa-card');
  const canvas = await window.html2canvas(node, {
    scale: 2, backgroundColor: '#FBFCFD', useCORS: true, logging: false,
  });
  document.body.removeChild(stage);
  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ── ייצוא ראשי ── */
async function exportWhatsApp() {
  const map = collectPatrollers();
  if (map.size === 0) {
    toast('⚠️ אין מאבטחים בעמדת סיור (20) לשיבוץ');
    return;
  }

  const meta = {
    date: document.getElementById('f-date').value || '—',
    mgr:  document.getElementById('f-mgr').value  || '—',
    sn:   S.shiftName,
  };

  toast('🖼️ מכין כרטיסים…', 8000);

  try {
    await loadHtml2Canvas();
  } catch (e) {
    toast('⚠️ לא ניתן לטעון את מנוע התמונות — בדקו חיבור אינטרנט');
    return;
  }

  const names = [...map.keys()];
  const dateSafe = meta.date.replace(/[\/:]/g, '-');

  // ניסיון שיתוף נייטיב (טלפון) אם אפשר — אחרת הורדה
  const blobs = [];
  for (const name of names) {
    const html = buildCardHTML(name, map.get(name), meta);
    const canvas = await renderCardToCanvas(html);
    const blob = await canvasToBlob(canvas);
    const safe = name.trim().replace(/\s+/g, '_');
    blobs.push({ name, blob, filename: `סיורים_${safe}_${dateSafe}.png` });
  }

  // אם המכשיר תומך בשיתוף קבצים (מובייל) — נציע שיתוף ישיר
  const files = blobs.map(b => new File([b.blob], b.filename, { type: 'image/png' }));
  if (navigator.canShare && navigator.canShare({ files })) {
    try {
      await navigator.share({
        files,
        title: 'לוחות סיור אישיים',
        text: `לוחות סיור — ${meta.sn} · ${meta.date}`,
      });
      toast(`✅ ${blobs.length} כרטיסים מוכנים לשיתוף`);
      return;
    } catch (e) {
      // המשתמש ביטל או נכשל — ניפול להורדה
    }
  }

  // הורדה רגילה (דסקטופ)
  blobs.forEach((b, i) => setTimeout(() => downloadBlob(b.blob, b.filename), i * 400));
  toast(`✅ ${blobs.length} כרטיסים הורדו — מוכנים לשליחה בוואטסאפ`);
}
