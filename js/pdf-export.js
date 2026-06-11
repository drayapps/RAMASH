/* ══════════════════════════════════
   pdf-export.js — ייצוא PDF / הדפסה
   ══════════════════════════════════ */

function exportPDF() {
  const date = document.getElementById('f-date').value||'—';
  const mgr  = document.getElementById('f-mgr').value||'—';
  const sn   = S.shiftName;

  const events = [];
  S.parts.forEach(part => {
    events.push({
      key: normKey(part.start),
      time: part.start,
      type: 'handoff',
      label: 'חילוף משמרת',
      partName: part.name,
      partRange: `${part.start}–${part.end}`,
      guardMap: Object.fromEntries(S.positions.map(pos=>[pos.id, part.assigns[pos.id]||''])),
    });
    if(part.brk) events.push({
      key: normKey(part.brk),
      time: part.brk,
      type: 'break',
      label: 'הפסקה',
      partName: part.name,
      partRange: `${part.start}–${part.end}`,
      guardMap: Object.fromEntries(S.positions.map(pos=>[pos.id, part.assigns[pos.id]||''])),
    });
  });

  S.patrols.forEach(pt => {
    if(!pt.time) return;
    const part = findPart(pt.time);
    events.push({
      key: normKey(pt.time),
      time: pt.time,
      type: 'patrol',
      label: `סיור ${pt.type}${pt.note?' — '+pt.note:''}`,
      partName: part?part.name:'',
      partRange: part?`${part.start}–${part.end}`:'',
      guardMap: part ? Object.fromEntries(S.positions.map(pos=>[pos.id, part.assigns[pos.id]||''])) : {},
    });
  });
  events.sort((a,b)=>a.key-b.key);

  const rowCls  = t => t==='handoff'?'pr-handoff':t==='break'?'pr-break':'pr-patrol';
  const typeCls = t => t==='handoff'?'pr-type-handoff':t==='break'?'pr-type-break':'pr-type-patrol';

  /* חישוב רוחב עמדות דינמי */
  const posColW = Math.max(90, Math.floor((595 - 80 - 150 - 110) / S.positions.length));
  const posThs = S.positions.map(p=>`<th style="width:${posColW}px">${p.lbl}</th>`).join('');
  const posColgroup = `<colgroup>
    <col style="width:80px">
    <col style="width:150px">
    ${S.positions.map(()=>`<col style="width:${posColW}px">`).join('')}
    <col style="width:110px">
  </colgroup>`;
  const totalCols = S.positions.length + 3;

  let sumRows = '';
  let lastPart = '';

  events.forEach(ev => {
    if(ev.type==='handoff' && ev.partName !== lastPart) {
      lastPart = ev.partName;
      sumRows += `<tr class="pr-section">
        <td colspan="${totalCols}">${ev.partName} &nbsp;·&nbsp; ${ev.partRange}</td>
      </tr>`;
    }
    const posCells = S.positions.map(pos=>`<td style="text-align:right;word-break:break-word">${ev.guardMap[pos.id]||'—'}</td>`).join('');
    sumRows += `<tr class="${rowCls(ev.type)}">
      <td class="pr-time">${ev.time}</td>
      <td class="${typeCls(ev.type)}" style="word-break:break-word">${ev.label}</td>
      ${posCells}
      <td class="pr-part">${ev.type!=='handoff'?ev.partName:''}</td>
    </tr>`;
  });

  /* ── דפי מאבטחי עמדה 20 ── */
  const targetPosObj = S.positions.find(p => p.lbl.includes('20'));
  const targetPosId = targetPosObj ? targetPosObj.id : null;
  const guardList = [];

  if (targetPosId) {
    const seen = new Set();
    S.parts.forEach(part => {
      const n = part.assigns[targetPosId];
      if(n && !seen.has(n)) { seen.add(n); guardList.push({name:n}); }
    });
  }

  let guardPages = '';
  guardList.forEach(g => {
    let rows = '';
    let lastP = '';
    events.forEach(ev => {
      const guardInPos20 = ev.guardMap[targetPosId];
      if(guardInPos20 !== g.name) return;

      if(ev.partName !== lastP) {
        lastP = ev.partName;
        rows += `<tr class="pr-section">
          <td colspan="4">${ev.partName} &nbsp;·&nbsp; ${ev.partRange} (מיקום: ${targetPosObj.lbl})</td>
        </tr>`;
      }

      let personalLabel = ev.label;
      if (ev.type === 'handoff')      personalLabel = `עלייה לתפקיד ב${targetPosObj.lbl}`;
      else if (ev.type === 'break')   personalLabel = `⏸️ יציאה להפסקה`;
      else if (ev.type === 'patrol')  personalLabel = `🛡️ ביצוע סיור מתוך ${targetPosObj.lbl} (${ev.label})`;

      rows += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time">${ev.time}</td>
        <td class="${typeCls(ev.type)}">${personalLabel}</td>
        <td><strong>${targetPosObj.lbl}</strong></td>
        <td class="pr-part">${ev.partName}</td>
      </tr>`;
    });
    if(!rows) return;

    guardPages += `<div class="print-page">
      <div class="print-header">
        <div>
          <div class="print-title">לוח זמנים וסיורים אישי: ${g.name}</div>
          <div class="print-sub">${sn} — גזרת ${targetPosObj.lbl}</div>
        </div>
        <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
      </div>
      <table class="print-table">
        <colgroup>
          <col style="width:80px">
          <col style="width:245px">
          <col style="width:150px">
          <col style="width:120px">
        </colgroup>
        <thead><tr>
          <th>שעה</th>
          <th>פירוט פעילות / סיור</th>
          <th>עמדה מיועדת</th>
          <th>חלק משמרת</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="print-footer">מאבטח: ${g.name} · ${targetPosObj.lbl} · עזר לרמ"ש Dray_Apps</div>
    </div>`;
  });

  const posCols = `<th>שעה</th><th>סוג פעילות</th>${posThs}<th>חלק משמרת</th>`;
  const area = document.getElementById('print-area');

  area.innerHTML = `
  <div class="print-page">
    <div class="print-header">
      <div>
        <div class="print-title">${sn} — לוח זמנים כללי ומרוכז</div>
        <div class="print-sub">ריכוז כלל העמדות וחלוקת הכוחות</div>
      </div>
      <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
    </div>
    <table class="print-table">
      ${posColgroup}
      <thead><tr>${posCols}</tr></thead>
      <tbody>${sumRows}</tbody>
    </table>
    <div class="print-footer">הופק על-ידי Dray_Apps · ${sn} · ${date}</div>
  </div>
  ${guardPages}`;

  window.print();
}
