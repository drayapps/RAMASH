/* ══════════════════════════════════
   עזר לרמ"ש · pdf-export.js (ייצוא PDF)
   ══════════════════════════════════ */

function exportPDF() {
  const date = document.getElementById('f-date').value || '—';
  const mgr  = document.getElementById('f-mgr').value || '—';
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
      guardMap: Object.fromEntries(S.positions.map(pos => [pos.id, part.assigns[pos.id] || ''])),
    });
    if(part.brk) events.push({
      key: normKey(part.brk),
      time: part.brk,
      type: 'break',
      label: 'הפסקה',
      partName: part.name,
      partRange: `${part.start}–${part.end}`,
      guardMap: Object.fromEntries(S.positions.map(pos => [pos.id, part.assigns[pos.id] || ''])),
    });
  });

  S.patrols.forEach(pt => {
    if(!pt.time) return;
    const part = findPart(pt.time);
    events.push({
      key: normKey(pt.time),
      time: pt.time,
      type: 'patrol',
      label: `סיור ${pt.type}${pt.note ? ' — ' + pt.note : ''}`,
      partName: part ? part.name : '',
      partRange: part ? `${part.start}–${part.end}` : '',
      guardMap: part ? Object.fromEntries(S.positions.map(pos => [pos.id, part.assigns[pos.id] || ''])) : {},
    });
  });
  
  events.sort((a,b) => a.key - b.key);

  const rowCls  = t => t === 'handoff' ? 'pr-handoff' : t === 'break' ? 'pr-break' : 'pr-patrol';
  const typeCls = t => t === 'handoff' ? 'pr-type-handoff' : t === 'break' ? 'pr-type-break' : 'pr-type-patrol';

  const posThs = S.positions.map(p => `<th>${p.lbl}</th>`).join('');
  let sumRows = '';
  let lastPart = '';
  
  events.forEach(ev => {
    if(ev.type === 'handoff' && ev.partName !== lastPart) {
      lastPart = ev.partName;
      sumRows += `<tr class="pr-section">
        <td colspan="${S.positions.length+3}">${ev.partName} &nbsp;·&nbsp; ${ev.partRange}</td>
      </tr>`;
    }
    const posCells = S.positions.map(pos => `<td>${ev.guardMap[pos.id] || '—'}</td>`).join('');
    sumRows += `<tr class="${rowCls(ev.type)}">
      <td class="pr-time">${ev.time}</td>
      <td class="${typeCls(ev.type)}">${ev.label}</td>
      ${posCells}
      <td class="pr-part">${ev.type !== 'handoff' ? ev.partName : ''}</td>
    </tr>`;
  });

  const seen = new Set();
  const guardList = [];
  S.parts.forEach(part => {
    S.positions.forEach(pos => {
      const n = part.assigns[pos.id];
      if(n && !seen.has(n)) { seen.add(n); guardList.push({name:n}); }
    });
  });

  let guardPages = '';
  guardList.forEach(g => {
    let rows = '';
    let lastP = '';
    events.forEach(ev => {
      const currentPosId = Object.keys(ev.guardMap).find(k => ev.guardMap[k] === g.name);
      if(!currentPosId) return;

      const posLabel = S.positions.find(p => p.id == currentPosId)?.lbl || 'עמדה';

      if(ev.partName !== lastP) {
        lastP = ev.partName;
        rows += `<tr class="pr-section">
          <td colspan="4">${ev.partName} &nbsp;·&nbsp; ${ev.partRange} (שיבוץ: ${posLabel})</td>
        </tr>`;
      }

      let personalLabel = ev.label;
      if (ev.type === 'handoff') {
        personalLabel = `כניסה לתפקיד ב${posLabel}`;
      } else if (ev.type === 'break') {
        personalLabel = `⏸️ יציאה להפסקה`;
      } else if (ev.type === 'patrol') {
        personalLabel = `🛡️ סיור מתוך ${posLabel} (${ev.label})`;
      }

      rows += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time">${ev.time}</td>
        <td class="${typeCls(ev.type)}">${personalLabel}</td>
        <td><strong>${posLabel}</strong></td>
        <td class="pr-part">${ev.partName}</td>
      </tr>`;
    });
    if(!rows) return;

    guardPages += `<div class="print-page">
      <div class="print-header">
        <div>
          <div class="print-title">לוח משימות אישי: ${g.name}</div>
          <div class="print-sub">${sn}</div>
        </div>
        <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
      </div>
      <table class="print-table">
        <thead><tr>
          <th style="width:80px">שעה</th>
          <th>משימה / פעילות מתוכננת</th>
          <th style="width:140px">מיקום פעיל</th>
          <th style="width:120px">חלק משמרת</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="print-footer">מאבטח: ${g.name} · ${sn} · ${date} · עזר לרמ"ש Dray_Apps</div>
    </div>`;
  });

  const posCols = `<th style="width:80px">שעה</th><th style="width:160px">סוג פעילות</th>${posThs}<th style="width:120px">חלק משמרת</th>`;
  const area = document.getElementById('print-area');
  area.innerHTML = `
  <div class="print-page">
    <div class="print-header">
      <div>
        <div class="print-title">${sn} — לוח זמנים כללי ומרוכז</div>
        <div class="print-sub">כל האירועים לפי סדר הזמנים</div>
      </div>
      <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
    </div>
    <table class="print-table">
      <thead><tr>${posCols}</tr></thead>
      <tbody>${sumRows}</tbody>
    </table>
    <div class="print-footer">הופק על-ידי Dray_Apps · ${sn} · ${date}</div>
  </div>
  ${guardPages}`;

  area.style.display = 'block';
  document.querySelector('.topbar').style.display='none';
  document.querySelector('.main').style.display='none';
  
  setTimeout(() => {
    window.print();
    area.style.display='none';
    area.innerHTML='';
    document.querySelector('.topbar').style.display='flex';
    document.querySelector('.main').style.display='flex';
    toast('🖨️ PDF נשלח להדפסה');
  }, 80);
}