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
  const rowCls  = t => t === 'handoff' ? 'pr-handoff'  : t === 'break' ? 'pr-break'  : 'pr-patrol';
  const typeCls = t => t === 'handoff' ? 'pr-type-handoff' : t === 'break' ? 'pr-type-break' : 'pr-type-patrol';

  /* ── icon לסוג ── */
  const typeIcon = t => t === 'handoff' ? '🔄' : t === 'break' ? '☕' : '🚶';

  /* ── חישוב רוחב עמדות ──
     A4 landscape תוכן: 297mm – 18mm margins = 279mm
     עמודות קבועות: שעה=16mm, סוג=38mm, חלק=18mm → סה"כ 72mm
     עמדות: 207mm / מספר עמדות, מינימום 14mm, מקסימום 38mm          */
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
      ${S.positions.map(() => `<col style="width:${posColMM}mm">`).join('\n      ')}
      <col style="width:18mm">
    </colgroup>`;

  const totalCols = posCount + 3;

  /* ── מקרא — בתוך ה-header ── */
  const legendInline = `
    <div class="print-legend-inline">
      <span class="print-legend-dot dot-handoff"></span><span>חילוף</span>
      <span class="print-legend-dot dot-break"></span><span>הפסקה</span>
      <span class="print-legend-dot dot-patrol"></span><span>סיור</span>
    </div>`;

  /* ── שורות הטבלה הכללית ── */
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

  /* ── דפי מאבטח אישי (עמדה 20) ── */
  const targetPosObj = S.positions.find(p => p.lbl.includes('20'));
  const targetPosId  = targetPosObj ? targetPosObj.id : null;
  const guardList    = [];

  if (targetPosId) {
    const seen = new Set();
    S.parts.forEach(part => {
      const n = part.assigns[targetPosId];
      if (n && !seen.has(n)) { seen.add(n); guardList.push({ name: n }); }
    });
  }

  let guardPages = '';

  guardList.forEach(g => {
    let rows  = '';
    let lastP = '';

    events.forEach(ev => {
      if (ev.guardMap[targetPosId] !== g.name) return;

      if (ev.partName !== lastP) {
        lastP = ev.partName;
        rows += `<tr class="pr-section">
            <td colspan="4">▸ ${ev.partName} &nbsp;|&nbsp; ${ev.partRange}</td>
          </tr>`;
      }

      let lbl = ev.label;
      if      (ev.type === 'handoff') lbl = `🔄 עלייה לתפקיד — ${targetPosObj.lbl}`;
      else if (ev.type === 'break')   lbl = `☕ יציאה להפסקה`;
      else if (ev.type === 'patrol')  lbl = `🚶 סיור מ${targetPosObj.lbl} — ${ev.label.replace(/^סיור /, '')}`;

      rows += `<tr class="${rowCls(ev.type)}">
          <td class="pr-time">${ev.time}</td>
          <td class="${typeCls(ev.type)}">${lbl}</td>
          <td class="pr-pos"><strong>${targetPosObj.lbl}</strong></td>
          <td class="pr-part">${ev.partName}</td>
        </tr>`;
    });

    if (!rows) return;

    guardPages += `
    <div class="print-page portrait-page">
      <div class="print-header">
        <div class="print-header-body">
          <div>
            <div class="print-title">📋 ${g.name}</div>
            <div class="print-sub">${sn} · גזרת ${targetPosObj.lbl}</div>
          </div>
          ${legendInline}
          <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
        </div>
      </div>
      <table class="print-table">
        <colgroup>
          <col style="width:55pt">
          <col style="width:auto">
          <col style="width:90pt">
          <col style="width:70pt">
        </colgroup>
        <thead><tr>
          <th>שעה</th>
          <th>פעילות</th>
          <th>עמדה</th>
          <th>חלק משמרת</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="print-footer">
        ${g.name} · ${targetPosObj.lbl} · ${sn} · ${date} &nbsp;|&nbsp; Dray_Apps
      </div>
    </div>`;
  });

  /* ── דף כללי ── */
  const area = document.getElementById('print-area');
  area.innerHTML = `
  <div class="print-page">
    <div class="print-header">
      <div class="print-header-body">
        <div>
          <div class="print-title">📋 ${sn} — לוח זמנים כללי</div>
          <div class="print-sub">ריכוז כלל העמדות וחלוקת הכוחות</div>
        </div>
        ${legendInline}
        <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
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
  </div>
  ${guardPages}`;

  window.print();
}