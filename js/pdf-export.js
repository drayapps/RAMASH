/* ══════════════════════════════════
   pdf-export.js — ייצוא PDF מותאם לסלולר (אנכי, צר)
   עמוד 1: לוח כללי קומפקטי
   עמוד לכל מסייר עמדה 20: זמני סיור אישיים
   ══════════════════════════════════ */

function exportPDF() {
  const date = document.getElementById('f-date').value || '—';
  const mgr  = document.getElementById('f-mgr').value  || '—';
  const sn   = S.shiftName;

  /* ── בניית רשימת אירועים ── */
  const events = [];

  S.parts.forEach(part => {
    events.push({
      key: normKey(part.start), time: part.start, type: 'handoff',
      label: 'חילוף משמרת', partName: part.name, partRange: `${part.start}–${part.end}`,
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

  /* ── helpers ── */
  const rowCls   = t => t === 'handoff' ? 'pr-handoff' : t === 'break' ? 'pr-break' : 'pr-patrol';
  const typeCls  = t => t === 'handoff' ? 'pr-type-handoff' : t === 'break' ? 'pr-type-break' : 'pr-type-patrol';
  const typeDot  = t => `<span class="pr-dot pr-dot-${t}"></span>`;

  /* ══════════════════════════════
     עמוד 1 — לוח כללי קומפקטי (אנכי)
     ══════════════════════════════ */
  const posThs = S.positions.map(p => `<th class="pr-pos-h">${p.lbl}</th>`).join('');

  let sumRows  = '';
  let lastPart = '';
  events.forEach(ev => {
    if (ev.type === 'handoff' && ev.partName !== lastPart) {
      lastPart = ev.partName;
      sumRows += `<tr class="pr-section">
          <td colspan="${S.positions.length + 2}">${ev.partName} · ${ev.partRange}</td>
        </tr>`;
    }
    const posCells = S.positions.map(p =>
      `<td class="pr-pos">${ev.guardMap[p.id] || '—'}</td>`
    ).join('');
    const noteTxt = ev.note ? ` · ${ev.note}` : '';
    sumRows += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time">${ev.time}</td>
        <td class="${typeCls(ev.type)}">${typeDot(ev.type)}${ev.label}${noteTxt}</td>
        ${posCells}
      </tr>`;
  });

  const page1 = `
  <div class="print-page">
    <div class="print-header">
      <div class="print-title">${sn}</div>
      <div class="print-sub">לוח זמנים כללי · ריכוז כוחות</div>
      <div class="print-meta">${date} · ${S.shiftStart}–${S.shiftEnd} · רמ"ש: ${mgr}</div>
    </div>
    <table class="print-table">
      <thead><tr>
        <th class="pr-time-h">שעה</th>
        <th>פעילות</th>
        ${posThs}
      </tr></thead>
      <tbody>${sumRows}</tbody>
    </table>
    <div class="print-footer">הופק ע״י עזר לרמ״ש · ${date}</div>
  </div>`;

  /* ══════════════════════════════════════════
     עמוד לכל מסייר — עמדה שמכילה "20" בלבד
     ══════════════════════════════════════════ */
  const patrolPositions = S.positions.filter(p => p.lbl.includes('20'));

  const guardMap2 = new Map();
  events.forEach(ev => {
    patrolPositions.forEach(pos => {
      const name = ev.guardMap[pos.id];
      if (!name) return;
      if (!guardMap2.has(name)) guardMap2.set(name, []);
      guardMap2.get(name).push({ ...ev, posLbl: pos.lbl });
    });
  });

  const deduped = new Map();
  guardMap2.forEach((evList, name) => {
    const seen = new Set();
    deduped.set(name, evList.filter(ev => {
      const k = ev.time + ev.type;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    }));
  });

  const GUARD_COLORS = ['#4C5FD5', '#3F8E6E', '#C2820A', '#5B6BBF', '#3A7D8C', '#9A5BA0'];
  let guardPages = '';

  [...deduped.keys()].forEach((name, gi) => {
    const evList    = deduped.get(name);
    const color     = GUARD_COLORS[gi % GUARD_COLORS.length];
    const initials  = name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('');
    const posLbls   = [...new Set(evList.map(e => e.posLbl))].join(' · ');
    const patrolCnt = evList.filter(e => e.type === 'patrol').length;

    let lastP = '';
    let rows = '';
    evList.forEach(ev => {
      if (ev.partName !== lastP) {
        lastP = ev.partName;
        rows += `<div class="gc-section">${ev.partName} · ${ev.partRange}</div>`;
      }
      const accent = ev.type === 'handoff' ? '#4C5FD5' : ev.type === 'break' ? '#C2820A' : '#3F8E6E';
      const bg     = ev.type === 'handoff' ? '#F4F6FF' : ev.type === 'break' ? '#FCF8EF' : '#FFFFFF';
      const lbl    = ev.label + (ev.note ? ` — ${ev.note}` : '');
      rows += `
        <div class="gc-row" style="background:${bg};border-right:5px solid ${accent}">
          <div class="gc-time">${ev.time}</div>
          <div class="gc-act"><span class="gc-dot" style="background:${accent}"></span>
            <span class="gc-lbl" style="color:${accent}">${lbl}</span></div>
        </div>`;
    });

    guardPages += `
    <div class="print-page guard-page">
      <div class="gc-head" style="background:${color}">
        <div class="gc-avatar">${initials}</div>
        <div class="gc-id">
          <div class="gc-name">${name}</div>
          <div class="gc-sub">${posLbls} · ${patrolCnt} סיורים</div>
        </div>
      </div>
      <div class="gc-meta">${sn} · ${S.shiftStart}–${S.shiftEnd} · ${date} · רמ"ש: ${mgr}</div>
      <div class="gc-body">${rows}</div>
      <div class="print-footer">לוח הסיורים האישי שלך · עזר לרמ״ש</div>
    </div>`;
  });

  if (!guardPages) {
    const scope = patrolPositions.length ? patrolPositions.map(p => p.lbl).join(' · ') : 'עמדה 20';
    guardPages = `
    <div class="print-page guard-page">
      <div class="gc-empty">לא שובצו מאבטחים לעמדת סיור (${scope}).<br>שבצו שם בעמדה כדי להפיק לוח סיורים אישי.</div>
    </div>`;
  }

  const area = document.getElementById('print-area');
  area.innerHTML = page1 + guardPages;
  window.print();
}