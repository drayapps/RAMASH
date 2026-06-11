/* ══════════════════════════════════
   pdf-export.js — ייצוא PDF / הדפסה
   ══════════════════════════════════ */

function exportPDF() {
  const date = document.getElementById('f-date').value || '—';
  const mgr  = document.getElementById('f-mgr').value  || '—';
  const sn   = S.shiftName;

  /* ── בניית רשימת אירועים ── */
  const events = [];

  S.parts.forEach(part => {
    events.push({
      key:       normKey(part.start),
      time:      part.start,
      type:      'handoff',
      label:     'חילוף משמרת',
      partName:  part.name,
      partRange: `${part.start}–${part.end}`,
      guardMap:  Object.fromEntries(S.positions.map(p => [p.id, part.assigns[p.id] || ''])),
    });
    if (part.brk) events.push({
      key:       normKey(part.brk),
      time:      part.brk,
      type:      'break',
      label:     'הפסקה',
      partName:  part.name,
      partRange: `${part.start}–${part.end}`,
      guardMap:  Object.fromEntries(S.positions.map(p => [p.id, part.assigns[p.id] || ''])),
    });
  });

  S.patrols.forEach(pt => {
    if (!pt.time) return;
    const part = findPart(pt.time);
    events.push({
      key:       normKey(pt.time),
      time:      pt.time,
      type:      'patrol',
      label:     `סיור ${pt.type}${pt.note ? ' — ' + pt.note : ''}`,
      partName:  part ? part.name : '',
      partRange: part ? `${part.start}–${part.end}` : '',
      guardMap:  part ? Object.fromEntries(S.positions.map(p => [p.id, part.assigns[p.id] || ''])) : {},
    });
  });

  events.sort((a, b) => a.key - b.key);

  /* ── helpers ── */
  const rowCls  = t => t === 'handoff' ? 'pr-handoff' : t === 'break' ? 'pr-break' : 'pr-patrol';
  const typeCls = t => t === 'handoff' ? 'pr-type-handoff' : t === 'break' ? 'pr-type-break' : 'pr-type-patrol';
  const typeIcon = t => t === 'handoff' ? '🔄' : t === 'break' ? '☕' : '🚶';

  /* ── חישוב רוחב עמדות ── */
  const TOTAL_MM = 279;
  const FIXED_MM = 16 + 38 + 18;
  const posCount  = S.positions.length;
  const posColMM  = Math.min(38, Math.max(14, Math.floor((TOTAL_MM - FIXED_MM) / posCount)));

  const posThs = S.positions.map(p =>
    `<th style="width:${posColMM}mm">${p.lbl}</th>`
  ).join('');

  const posColgroup = `<colgroup>
      <col style="width:16mm">
      <col style="width:38mm">
      ${S.positions.map(() => `<col style="width:${posColMM}mm;">`).join('\n      ')}
      <col style="width:18mm">
    </colgroup>`;

  const totalCols = posCount + 3;

  /* ══════════════════════════════
     עמוד 1 — לוח כללי (landscape)
     ══════════════════════════════ */
  let sumRows  = '';
  let lastPart = '';

  events.forEach(ev => {
    if (ev.type === 'handoff' && ev.partName !== lastPart) {
      lastPart = ev.partName;
      sumRows += `<tr class="pr-section">
          <td colspan="${totalCols}">▸ ${ev.partName} &nbsp;|&nbsp; ${ev.partRange}</td>
        </tr>`;
    }
    const posCells = S.positions.map(p =>
      `<td class="pr-pos">${ev.guardMap[p.id] || '—'}</td>`
    ).join('');

    sumRows += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time">${ev.time}</td>
        <td class="${typeCls(ev.type)}">${typeIcon(ev.type)} ${ev.label}</td>
        ${posCells}
        <td class="pr-part">${ev.type !== 'handoff' ? ev.partName : ''}</td>
      </tr>`;
  });

  const page1 = `
  <div class="print-page">
    <div class="print-header">
      <div class="print-header-body">
        <div class="ph-right">
          <span class="print-title">${sn} — לוח זמנים כללי</span>
          <span class="print-sub">ריכוז כלל העמדות וחלוקת הכוחות</span>
        </div>
        <span class="print-meta">תאריך: ${date} &nbsp;|&nbsp; רמ"ש: ${mgr}</span>
      </div>
    </div>
    <table class="print-table">
      ${posColgroup}
      <thead><tr>
        <th>שעה</th>
        <th>סוג פעילות</th>
        ${posThs}
        <th>חלק משמרת</th>
      </tr></thead>
      <tbody>${sumRows}</tbody>
    </table>
    <div class="print-footer">
      הופק על-ידי Dray_Apps &nbsp;|&nbsp; ${sn} &nbsp;|&nbsp; ${date}
    </div>
  </div>`;

  /* ══════════════════════════════════════════
     עמוד 2 — לוח + כרטיסי מאבטח (portrait)
     ══════════════════════════════════════════ */

  /* איסוף כל המאבטחים הייחודיים לפי עמדה */
  const guardMap2 = new Map(); // name → { pos-label → [events] }

  events.forEach(ev => {
    S.positions.forEach(pos => {
      const name = ev.guardMap[pos.id];
      if (!name) return;
      if (!guardMap2.has(name)) guardMap2.set(name, []);
      guardMap2.get(name).push({ ...ev, posLbl: pos.lbl });
    });
  });

  /* דדופ — שורה אחת לכל (time+type) לכל שם */
  const deduped = new Map();
  guardMap2.forEach((evList, name) => {
    const seen = new Set();
    const uniq = evList.filter(ev => {
      const k = ev.time + ev.type;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    deduped.set(name, uniq);
  });

  /* בניית כרטיסי מאבטח — 2 עמודות */
  const guardNames = [...deduped.keys()];
  const GUARD_COLORS = ['#1E3A5F','#177A4F','#7C3F00','#5B2D8E','#8B0000','#1a5276'];

  let cardCells = '';
  guardNames.forEach((name, gi) => {
    const evList = deduped.get(name);
    const color  = GUARD_COLORS[gi % GUARD_COLORS.length];
    const initials = name.trim().split(/\s+/).map(w => w[0]).slice(0,2).join('');

    let cardRows = '';
    let lastP2 = '';
    evList.forEach(ev => {
      if (ev.partName !== lastP2) {
        lastP2 = ev.partName;
        cardRows += `<tr class="gc-section"><td colspan="3">${ev.partName} · ${ev.partRange}</td></tr>`;
      }
      cardRows += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time gc-time">${ev.time}</td>
        <td class="${typeCls(ev.type)} gc-lbl">${typeIcon(ev.type)} ${ev.label}</td>
        <td class="gc-pos">${ev.posLbl}</td>
      </tr>`;
    });

    cardCells += `
      <div class="guard-card">
        <div class="gc-head" style="background:${color}">
          <div class="gc-avatar">${initials}</div>
          <span class="gc-name">${name}</span>
        </div>
        <table class="gc-table">
          <thead><tr>
            <th style="width:36pt">שעה</th>
            <th>פעילות</th>
            <th style="width:42pt">עמדה</th>
          </tr></thead>
          <tbody>${cardRows}</tbody>
        </table>
      </div>`;
  });

  /* לוח תמציתי לעמוד 2 */
  let sumRows2 = '';
  let lastPart2 = '';
  events.forEach(ev => {
    if (ev.type === 'handoff' && ev.partName !== lastPart2) {
      lastPart2 = ev.partName;
      sumRows2 += `<tr class="pr-section">
          <td colspan="${totalCols}">▸ ${ev.partName} &nbsp;|&nbsp; ${ev.partRange}</td>
        </tr>`;
    }
    const posCells2 = S.positions.map(p =>
      `<td class="pr-pos">${ev.guardMap[p.id] || '—'}</td>`
    ).join('');
    sumRows2 += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time">${ev.time}</td>
        <td class="${typeCls(ev.type)}">${typeIcon(ev.type)} ${ev.label}</td>
        ${posCells2}
        <td class="pr-part">${ev.type !== 'handoff' ? ev.partName : ''}</td>
      </tr>`;
  });

  const page2 = `
  <div class="print-page portrait-page">
    <div class="print-header">
      <div class="print-header-body">
        <div class="ph-right">
          <span class="print-title">${sn} — ריכוז כוחות</span>
          <span class="print-sub">לוח כללי + כרטיס לכל מאבטח</span>
        </div>
        <span class="print-meta">תאריך: ${date} &nbsp;|&nbsp; רמ"ש: ${mgr}</span>
      </div>
    </div>

    <table class="print-table p2-summary">
      ${posColgroup}
      <thead><tr>
        <th>שעה</th><th>סוג פעילות</th>${posThs}<th>חלק</th>
      </tr></thead>
      <tbody>${sumRows2}</tbody>
    </table>

    <div class="guards-grid">
      ${cardCells}
    </div>

    <div class="print-footer">
      הופק על-ידי Dray_Apps &nbsp;|&nbsp; ${sn} &nbsp;|&nbsp; ${date}
    </div>
  </div>`;

  /* ── הדפסה ── */
  const area = document.getElementById('print-area');
  area.innerHTML = page1 + page2;
  window.print();
}