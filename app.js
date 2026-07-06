/* ══════════════════════════════════
   עזר לרמ"ש · app.js
   ══════════════════════════════════ */

/* ── TIME UTILS ── */
const t2m = t => { if(!t) return 0; const [h,m] = t.split(':').map(Number); return h*60+m; };
const m2t = m => { const v=((m%1440)+1440)%1440; return `${String(Math.floor(v/60)).padStart(2,'0')}:${String(v%60).padStart(2,'0')}`; };
const tdiff = (a,b) => { let d=t2m(b)-t2m(a); if(d<=0) d+=1440; return d; };
const fmtDur = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}שע`;

/* ── SHIFT DEFAULTS ── */
const SHIFT_CFG = {
  morning: { name:'משמרת בוקר',   start:'07:00', end:'15:00' },
  noon:    { name:'משמרת צהריים', start:'15:00', end:'23:00' },
  night:   { name:'משמרת לילה',   start:'21:30', end:'06:10' },
};

/* ── PATROL TEMPLATES ── */
const PTYPES = ['רגלי','רכוב','מעורב','קבוע'];

function genFixed(start, end, gap) {
  const list=[]; let cur=t2m(start), en=t2m(end);
  if(en<=cur) en+=1440;
  while(cur<=en) { list.push({time:m2t(cur), type:list.length%2===0?'רגלי':'רכוב'}); cur+=gap; }
  return list;
}

const TEMPLATES = [
  { id:'t1', name:'כל 25 דקות (מוגבר)',  patrols:() => genFixed(S.shiftStart, S.shiftEnd, 25) },
  { id:'t2', name:'כל 30 דקות (סטנדרט)', patrols:() => genFixed(S.shiftStart, S.shiftEnd, 30) },
  { id:'t3', name:'כל 35 דקות (רגיל)',    patrols:() => genFixed(S.shiftStart, S.shiftEnd, 35) },
  { id:'t4', name:'כל 45 דקות (רגוע)',    patrols:() => genFixed(S.shiftStart, S.shiftEnd, 45) },
  { id:'t5', name:'משתנה – לילה',
    patrols:() => [
      {time:'23:30',type:'רגלי'},{time:'00:05',type:'רכוב'},{time:'00:25',type:'רגלי'},
      {time:'01:00',type:'רכוב'},{time:'01:23',type:'רגלי'},{time:'02:00',type:'רכוב'},
      {time:'02:40',type:'רגלי'},{time:'03:05',type:'רכוב'},{time:'03:35',type:'רגלי'},
      {time:'04:00',type:'רכוב'},{time:'04:20',type:'רגלי'},{time:'04:55',type:'רכוב'},
      {time:'05:30',type:'רגלי'},{time:'06:00',type:'רגלי'},
    ]
  },
];

/* ── STATE ── */
let S = {
  shiftType:  'night',
  shiftName:  'משמרת לילה',
  shiftStart: '21:30',
  shiftEnd:   '06:10',
  splitN:     4,
  positions:  [ {id:1,lbl:'עמדה 10'}, {id:2,lbl:'עמדה 20'} ],
  parts:      [],   // [{id, name, start, end, assigns:{posId:name}, brk:''}]
  patrols:    [],   // [{id, time, type, note}]  — global patrol list for the shift
  _pid: 100,
};
const uid = () => ++S._pid;

/* ══ INIT PARTS from split ══ */
function buildParts(n) {
  let sm = t2m(S.shiftStart), em = t2m(S.shiftEnd);
  if(em <= sm) em += 1440;
  const slice = Math.floor((em - sm) / n);
  const NAMES = {
    3:['חלק ראשון','חלק שני','חלק שלישי'],
    4:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי'],
    5:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי','חלק חמישי'],
  };
  const names = NAMES[n] || Array.from({length:n},(_,i)=>`חלק ${i+1}`);

  // preserve existing assigns & breaks where possible
  const oldParts = S.parts;
  S.parts = Array.from({length:n}, (_,i) => {
    const s = m2t(sm + i*slice);
    const e = m2t(i===n-1 ? em : sm+(i+1)*slice);
    const old = oldParts[i];
    return {
      id: uid(),
      name: names[i],
      start: s,
      end: e,
      assigns: old ? {...old.assigns} : {},
      brk: old ? old.brk : '',
    };
  });
  S.splitN = n;
}

/* ══ APPLY TEMPLATE ══ */
function applyTemplate(tmplId) {
  const tmpl = TEMPLATES.find(t=>t.id===tmplId);
  if(!tmpl) return;
  S.patrols = tmpl.patrols().map(p => ({id:uid(), time:p.time, type:p.type, note:''}));
  renderTable();
  toast(`✅ תבנית "${tmpl.name}" הוחלה — ${S.patrols.length} סיורים`);
}

/* ══ RENDER POSITIONS SECTION ══ */
function renderPositions() {
  document.getElementById('positions-list').innerHTML =
    S.positions.map((p,i) => `
      <div class="pos-row">
        <div class="pos-badge">${i+1}</div>
        <input type="text" value="${p.lbl}" placeholder="שם עמדה"
          onchange="S.positions.find(x=>x.id===${p.id}).lbl=this.value;renderTable()">
        <button class="btn-del" onclick="delPos(${p.id})" title="הסר עמדה">✕</button>
      </div>`).join('');
}
function delPos(id) {
  if(S.positions.length < 2) { toast('נדרשת לפחות עמדה אחת'); return; }
  S.positions = S.positions.filter(p=>p.id!==id);
  S.parts.forEach(p => { delete p.assigns[id]; });
  renderPositions(); renderTable();
}

/* ══ RENDER SPLIT HINT ══ */
function renderSplitHint(n) {
  let sm = t2m(S.shiftStart), em = t2m(S.shiftEnd);
  if(em <= sm) em += 1440;
  const slice = Math.floor((em-sm)/n);
  document.getElementById('split-hint').textContent =
    `${n} חלקים · ${fmtDur(slice)} כל אחד`;
}

/* ══════════════════════════════════
   MAIN TABLE RENDER
   ══════════════════════════════════
   Rows (in order):
   1. SECTION ROW — part header (name + time range)
   2. HANDOFF ROW — guard assignment per position
   3. BREAK ROW   — break time (if set)
   4. PATROL ROWs — each patrol in this time window
   ... repeat per part ...
*/
function renderTable() {
  const posCount = S.positions.length;

  /* ── thead ── */
  const thCols = S.positions.map(p=>`<th>${p.lbl}</th>`).join('');
  document.getElementById('table-head').innerHTML = `
    <tr>
      <th style="width:64px">שעה</th>
      <th style="width:110px">סוג</th>
      ${thCols}
      <th style="width:80px">פרטים</th>
      <th style="width:36px"></th>
    </tr>`;

  /* ── tbody ── */
  let html = '';

  S.parts.forEach((part, pi) => {
    const partSm = t2m(part.start);
    const partEm_raw = t2m(part.end);
    const partEm = partEm_raw <= partSm ? partEm_raw + 1440 : partEm_raw;

    /* section divider */
    html += `<tr class="section-row">
      <td colspan="${posCount+4}">
        <span class="section-time">${part.start}–${part.end}</span>
        ${part.name}
      </td>
    </tr>`;

    /* handoff row — one guard input per position */
    const guardCells = S.positions.map(pos => `
      <td>
        <input type="text" class="guard-input"
          value="${part.assigns[pos.id]||''}"
          placeholder="${pos.lbl}"
          onchange="S.parts[${pi}].assigns[${pos.id}]=this.value">
      </td>`).join('');

    html += `<tr class="row-handoff" data-part="${part.id}">
      <td class="cell-time">${part.start}</td>
      <td><span class="type-badge badge-handoff">🔄 חילוף</span></td>
      ${guardCells}
      <td></td>
      <td></td>
    </tr>`;

    /* break row */
    const emptyCells = S.positions.map(()=>'<td></td>').join('');
    html += `<tr class="row-break" data-part="${part.id}">
      <td class="cell-time">
        <input type="time" class="break-time-input"
          value="${part.brk||''}"
          onchange="S.parts[${pi}].brk=this.value">
      </td>
      <td><span class="type-badge badge-break">⏸ הפסקה</span></td>
      ${emptyCells}
      <td></td>
      <td></td>
    </tr>`;

    /* patrol rows belonging to this part */
    const myPatrols = S.patrols.filter(pt => {
      if(!pt.time) return pi === 0; // unassigned go to first part
      const pm = t2m(pt.time);
      const pm2 = pm < partSm - 60 ? pm + 1440 : pm;
      return pm2 >= partSm && pm2 < partEm;
    });

    myPatrols.forEach((pt, ti) => {
      const emptyCellsPat = S.positions.map(()=>'<td></td>').join('');
      const typeOpts = PTYPES.map(tp =>
        `<option${tp===pt.type?' selected':''}>${tp}</option>`
      ).join('');
      const icon = pt.type==='רכוב'?'🚗':pt.type==='קבוע'?'📍':'🚶';
      const patIdx = S.patrols.indexOf(pt);

      html += `<tr class="row-patrol" data-pat="${pt.id}">
        <td class="cell-time">
          <input type="time" class="patrol-time-input"
            value="${pt.time}"
            onchange="S.patrols[${patIdx}].time=this.value;renderTable()">
        </td>
        <td>
          <span style="margin-left:4px;font-size:.85rem">${icon}</span>
          <select class="patrol-type-select"
            onchange="S.patrols[${patIdx}].type=this.value;renderTable()">
            ${typeOpts}
          </select>
        </td>
        ${emptyCellsPat}
        <td>
          <input type="text" class="guard-input" style="min-width:70px"
            value="${pt.note||''}"
            placeholder="הערה"
            onchange="S.patrols[${patIdx}].note=this.value">
        </td>
        <td>
          <button class="btn-del-patrol" onclick="delPatrol(${patIdx})" title="מחק סיור">✕</button>
        </td>
      </tr>`;
    });

    /* add patrol button for this part */
    html += `<tr class="row-patrol">
      <td colspan="${posCount+4}" style="padding:4px 8px">
        <button class="btn-add-patrol" onclick="addPatrol('${part.start}','${part.end}')">
          + סיור ל${part.name}
        </button>
      </td>
    </tr>`;
  });

  document.getElementById('table-body').innerHTML = html;
}

function addPatrol(start, end) {
  let sm = t2m(start), em = t2m(end);
  if(em <= sm) em += 1440;
  const mid = m2t(Math.floor((sm + em) / 2));
  S.patrols.push({id:uid(), time:mid, type:'רגלי', note:''});
  renderTable();
}
function delPatrol(idx) {
  S.patrols.splice(idx, 1);
  renderTable();
}

/* ══════════════════════════════════
   PDF EXPORT
   Builds a clean print-ready table:
   One page per guard + one summary page
   ══════════════════════════════════ */
function exportPDF() {
  const date      = document.getElementById('f-date').value || '—';
  const mgr       = document.getElementById('f-mgr').value  || '—';
  const shiftName = S.shiftName;

  /* ── collect all events in chronological order ── */
  // event: { sortKey, time, type:'handoff'|'break'|'patrol', label, guards:[], partName }
  const events = [];

  S.parts.forEach(part => {
    const sm = t2m(part.start);

    // handoff
    const guardList = S.positions.map(pos => part.assigns[pos.id] || pos.lbl).join(', ');
    events.push({
      sortKey: normKey(part.start, sm),
      time: part.start,
      type: 'handoff',
      label: 'חילוף',
      guards: S.positions.map(pos => ({ pos:pos.lbl, name:part.assigns[pos.id]||'' })),
      partName: part.name,
    });

    // break
    if(part.brk) {
      events.push({
        sortKey: normKey(part.brk, sm),
        time: part.brk,
        type: 'break',
        label: 'הפסקה',
        guards: S.positions.map(pos => ({ pos:pos.lbl, name:part.assigns[pos.id]||'' })),
        partName: part.name,
      });
    }
  });

  // patrols
  S.patrols.forEach(pt => {
    if(!pt.time) return;
    const part = findPartForTime(pt.time);
    const icon = pt.type==='רכוב'?'🚗 ':pt.type==='קבוע'?'📍 ':'🚶 ';
    events.push({
      sortKey: normKey(pt.time, t2m(S.shiftStart)),
      time: pt.time,
      type: 'patrol',
      label: `${pt.type}${pt.note ? ' — '+pt.note : ''}`,
      guards: part ? S.positions.map(pos => ({ pos:pos.lbl, name:part.assigns[pos.id]||'' })) : [],
      partName: part ? part.name : '',
    });
  });

  events.sort((a,b) => a.sortKey - b.sortKey);

  /* ── collect unique guards ── */
  const guardNames = [...new Set(
    S.parts.flatMap(p => S.positions.map(pos => p.assigns[pos.id]||'').filter(Boolean))
  )];

  /* ── Summary page (full table) ── */
  const posCols = S.positions.map(p=>`<th>${p.lbl}</th>`).join('');
  let summaryRows = '';
  events.forEach(ev => {
    const rowCls = ev.type==='handoff' ? 'pr-handoff' : ev.type==='break' ? 'pr-break' : 'pr-patrol';
    const typeCls = ev.type==='handoff' ? 'pr-type-handoff' : ev.type==='break' ? 'pr-type-break' : 'pr-type-patrol';
    const guardCells = S.positions.map(pos => {
      const g = ev.guards.find(g=>g.pos===pos.lbl);
      return `<td>${g && g.name ? g.name : ''}</td>`;
    }).join('');
    summaryRows += `<tr class="${rowCls}">
      <td class="pr-time">${ev.time}</td>
      <td class="pr-type ${typeCls}">${ev.label}</td>
      ${guardCells}
      <td style="color:#9AA3B0;font-size:8pt">${ev.partName}</td>
    </tr>`;
  });

  let html = `<div class="print-page">
    <div class="print-header">
      <div>
        <div class="print-title">${shiftName}</div>
        <div class="print-sub">לוח זמנים מלא</div>
      </div>
      <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
    </div>
    <table class="print-table">
      <thead><tr>
        <th style="width:58px">שעה</th>
        <th style="width:90px">פעולה</th>
        ${posCols}
        <th style="width:80px">תקופה</th>
      </tr></thead>
      <tbody>${summaryRows}</tbody>
    </table>
    <div class="print-footer">הופק על-ידי עזר לרמ"ש · ${shiftName} · ${date}</div>
  </div>`;

  /* ── Individual guard pages ── */
  guardNames.forEach(guardName => {
    let rows = '';
    events.forEach(ev => {
      const isMyGuard = ev.type === 'patrol' || ev.guards.some(g=>g.name===guardName);
      if(!isMyGuard) return;
      const rowCls = ev.type==='handoff' ? 'pr-handoff' : ev.type==='break' ? 'pr-break' : 'pr-patrol';
      const typeCls = ev.type==='handoff' ? 'pr-type-handoff' : ev.type==='break' ? 'pr-type-break' : 'pr-type-patrol';
      rows += `<tr class="${rowCls}">
        <td class="pr-time">${ev.time}</td>
        <td class="pr-type ${typeCls}">${ev.label}</td>
        <td>${ev.partName}</td>
      </tr>`;
    });
    if(!rows) return;

    html += `<div class="print-page">
      <div class="print-header">
        <div>
          <div class="print-title">${guardName}</div>
          <div class="print-sub">${shiftName}</div>
        </div>
        <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
      </div>
      <table class="print-table">
        <thead><tr>
          <th style="width:58px">שעה</th>
          <th>פעולה</th>
          <th style="width:90px">תקופה</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="print-footer">${guardName} · ${shiftName} · ${date}</div>
    </div>`;
  });

  /* ── inject & print ── */
  const area = document.getElementById('print-area');
  area.innerHTML = html;
  area.style.display = 'block';
  document.querySelector('.topbar').style.display = 'none';
  document.querySelector('.main').style.display = 'none';

  window.print();

  area.style.display = 'none';
  area.innerHTML = '';
  document.querySelector('.topbar').style.display = '';
  document.querySelector('.main').style.display = '';
  toast('🖨️ PDF נשלח להדפסה');
}

function findPartForTime(time) {
  const tm = t2m(time);
  return S.parts.find(p => {
    const sm = t2m(p.start), em_raw = t2m(p.end);
    const em = em_raw <= sm ? em_raw+1440 : em_raw;
    const tm2 = tm < sm-60 ? tm+1440 : tm;
    return tm2 >= sm && tm2 < em;
  }) || S.parts[S.parts.length-1];
}

function normKey(time, refStart) {
  let m = t2m(time);
  if(m < refStart - 60) m += 1440;
  return m;
}

/* ══ EXCEL EXPORT ══ */
function exportExcel() {
  const date = document.getElementById('f-date').value || 'ללא';
  const mgr  = document.getElementById('f-mgr').value  || '';
  const rows = [[`עזר לרמ"ש — ${S.shiftName}`], [`תאריך: ${date}   רמ"ש: ${mgr}`], []];

  rows.push(['', 'שעה', 'סוג', ...S.positions.map(p=>p.lbl), 'הפסקה', 'תקופה']);

  S.parts.forEach(part => {
    const sm = t2m(part.start);
    rows.push([
      part.name, part.start, 'חילוף',
      ...S.positions.map(pos => part.assigns[pos.id]||''),
      part.brk, `${part.start}–${part.end}`
    ]);
    const myP = S.patrols.filter(pt => {
      if(!pt.time) return false;
      const pm = t2m(pt.time), pm2 = pm < sm-60 ? pm+1440 : pm;
      const em_raw = t2m(part.end), em = em_raw <= sm ? em_raw+1440 : em_raw;
      return pm2 >= sm && pm2 < em;
    });
    myP.forEach(pt => {
      rows.push(['', pt.time, pt.type, ...S.positions.map(()=>''), '', part.name]);
    });
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'שבצ"ק');
  XLSX.writeFile(wb, `שבצק_${date.replace(/\//g,'-')}.xlsx`);
  toast('✅ הקובץ הורד');
}

/* ══ TOAST ══ */
function toast(msg, dur=2400) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), dur);
}

<<<<<<< HEAD
/* ══════════════════
   INIT
   ══════════════════ */
function init() {
  /* shift type buttons */
  document.querySelectorAll('.stype-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.stype-btn').forEach(x=>x.classList.remove('active'));
=======
/* ══ PDF EXPORT ══ */
function exportPDF(){
  const date = document.getElementById('f-date').value || '—';
  const mgr  = document.getElementById('f-mgr').value  || '—';
  const shiftName = document.getElementById('cfg-name').value || 'משמרת';

  // ── collect all events per guard ──
  // guard key = position label → worker name (from assigns)
  // events: { time, label, type:'patrol'|'handoff'|'break', period, patrolType, note }

  const guardEvents = {}; // guardName → []
  const ensureGuard = name => { if(!guardEvents[name]) guardEvents[name]=[]; };

  S.periods.forEach((p, pi) => {
    const nextP = S.periods[pi+1];

    // worker names for this period
    const workers = S.positions.map(pos => ({
      pos: pos.lbl,
      name: (p.assigns[pos.id]||'').trim() || pos.lbl
    }));

    // ── HANDOFF event: start of period ──
    if(p.start){
      workers.forEach(w => {
        ensureGuard(w.name);
        guardEvents[w.name].push({
          time: p.start,
          label: `כניסה לתפקיד — ${p.name}`,
          type: 'handoff',
          period: p.name,
          sort: t2m(p.start) + (p.start < '06:00' && pi > 0 ? 1440 : 0)
        });
      });
    }

    // ── BREAK event ──
    if(p.brk){
      workers.forEach(w => {
        ensureGuard(w.name);
        guardEvents[w.name].push({
          time: p.brk,
          label: `הפסקה`,
          type: 'break',
          period: p.name,
          sort: t2m(p.brk) + (p.brk < p.start && p.brk < '12:00' ? 1440 : 0)
        });
      });
    }

    // ── PATROL events ──
    p.patrols.forEach((pt, ti) => {
      if(!pt.time) return;
      const typeIcon = pt.type === 'רכוב' ? '🚗 ' : pt.type === 'קבוע' ? '📍 ' : '🚶 ';
      const gapStr   = pt.gap ? ` · ${pt.gap}′` : '';
      workers.forEach(w => {
        ensureGuard(w.name);
        guardEvents[w.name].push({
          time: pt.time,
          label: `סיור ${ti+1} — ${pt.type}${gapStr}${pt.note ? ' · '+pt.note : ''}`,
          type: 'patrol',
          patrolType: pt.type,
          period: p.name,
          sort: t2m(pt.time) + (pt.time < p.start && pt.time < '12:00' ? 1440 : 0)
        });
      });
    });

    // ── HANDOFF OUT: end of period (= start of next) ──
    if(p.end && nextP){
      workers.forEach(w => {
        ensureGuard(w.name);
        guardEvents[w.name].push({
          time: p.end,
          label: `יציאה מתפקיד — ${p.name}`,
          type: 'handoff',
          period: p.name,
          sort: t2m(p.end) + (p.end < p.start && p.end < '12:00' ? 1440 : 0)
        });
      });
    }
  });

  // ── sort each guard's events by sort key ──
  Object.values(guardEvents).forEach(ev => ev.sort((a,b)=>a.sort-b.sort));

  // ── build HTML ──
  const guardNames = Object.keys(guardEvents);

  // page 1: summary — all guards timeline
  let summaryRows = '';
  // collect all unique times
  const allTimes = [...new Set(
    Object.values(guardEvents).flat().map(e=>e.time)
  )].sort((a,b)=> {
    let am=t2m(a), bm=t2m(b);
    if(am<360) am+=1440; if(bm<360) bm+=1440;
    return am-bm;
  });

  allTimes.forEach(time => {
    guardNames.forEach(gn => {
      const evs = guardEvents[gn].filter(e=>e.time===time);
      evs.forEach(ev => {
        const cls = ev.type==='handoff' ? 'pdf-type-handoff' : ev.type==='break' ? 'pdf-type-break' : 'pdf-type-patrol';
        summaryRows += `<tr>
          <td style="font-family:monospace;font-weight:600">${ev.time}</td>
          <td>${gn}</td>
          <td class="${cls}">${ev.label}</td>
          <td style="color:#8591A6;font-size:8pt">${ev.period}</td>
        </tr>`;
      });
    });
  });

  // individual guard pages
  let guardPages = '';
  guardNames.forEach(gn => {
    const evs = guardEvents[gn];
    if(!evs.length) return;
    const rows = evs.map((ev,i) => {
      const cls = ev.type==='handoff' ? 'pdf-type-handoff' : ev.type==='break' ? 'pdf-type-break' : 'pdf-type-patrol';
      return `<tr>
        <td style="font-family:monospace;font-weight:600;text-align:center">${ev.time}</td>
        <td class="${cls}">${ev.label}</td>
        <td style="color:#8591A6;font-size:8pt">${ev.period}</td>
      </tr>`;
    }).join('');

    guardPages += `
    <div class="pdf-page">
      <div class="pdf-header">
        <div>
          <div class="pdf-title">גיליון שירות — ${gn}</div>
          <div style="font-size:9pt;color:#4A5368;margin-top:3px">${shiftName}</div>
        </div>
        <div class="pdf-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
      </div>
      <div class="pdf-guard-name">${gn}</div>
      <table class="pdf-guard-table">
        <thead><tr>
          <th style="width:70px">שעה</th>
          <th>פעולה</th>
          <th style="width:90px">תקופה</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="pdf-badge-foot">הופק על-ידי עזר לרמ"ש · ${shiftName} · ${date}</div>
    </div>`;
  });

  const html = `
  <div class="pdf-page">
    <div class="pdf-header">
      <div class="pdf-title">סיכום משמרת — ${shiftName}</div>
      <div class="pdf-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
    </div>
    <table class="pdf-summary-table">
      <thead><tr>
        <th style="width:65px">שעה</th>
        <th style="width:110px">שם מאבטח</th>
        <th>פעולה</th>
        <th style="width:90px">תקופה</th>
      </tr></thead>
      <tbody>${summaryRows}</tbody>
    </table>
    <div class="pdf-badge-foot">עמוד סיכום · ${shiftName} · ${date} · רמ"ש: ${mgr}</div>
  </div>
  ${guardPages}`;

  const container = document.getElementById('pdf-print-view');
  container.innerHTML = html;
  container.style.display = 'block';

  // hide app during print
  document.querySelector('.app').style.display='none';
  document.querySelector('.bnav') && (document.querySelector('.bnav').style.display='none');

  window.print();

  // restore
  container.style.display='none';
  container.innerHTML='';
  document.querySelector('.app').style.display='flex';
  document.querySelector('.bnav') && (document.querySelector('.bnav').style.display='flex');
  toast('🖨️ PDF נשלח להדפסה');
}

/* ══ INIT ══ */
function init(){
  loadShift('night');
  renderPositions();
  renderPeriods();
  renderTemplateCards();

  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));

  document.querySelectorAll('.shift-btn').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('.shift-btn').forEach(x=>x.classList.remove('active'));
>>>>>>> 0bfc72a640be22e071eada6b5055c2e463ae1561
    b.classList.add('active');
    const cfg = SHIFT_CFG[b.dataset.type];
    S.shiftType  = b.dataset.type;
    S.shiftName  = cfg.name;
    S.shiftStart = cfg.start;
    S.shiftEnd   = cfg.end;
    document.getElementById('cfg-start').value = cfg.start;
    document.getElementById('cfg-end').value   = cfg.end;
    document.getElementById('cfg-name').value  = cfg.name;
    S.patrols = [];
    buildParts(S.splitN);
    renderTable();
    renderSplitHint(S.splitN);
  }));

  /* hours change */
  ['cfg-start','cfg-end'].forEach(id => document.getElementById(id).addEventListener('change', () => {
    S.shiftStart = document.getElementById('cfg-start').value;
    S.shiftEnd   = document.getElementById('cfg-end').value;
    buildParts(S.splitN);
    renderTable();
    renderSplitHint(S.splitN);
  }));

  /* shift name */
  document.getElementById('cfg-name').addEventListener('change', e => { S.shiftName = e.target.value; });

  /* split buttons */
  document.querySelectorAll('.split-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const n = parseInt(b.dataset.n);
    buildParts(n);
    renderTable();
    renderSplitHint(n);
  }));

  /* add position */
  document.getElementById('add-pos-btn').addEventListener('click', () => {
    S.positions.push({id:uid(), lbl:`עמדה ${S.positions.length+1}`});
    renderPositions();
    renderTable();
  });

  /* template select + apply */
  const sel = document.getElementById('tmpl-select');
  sel.innerHTML = TEMPLATES.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
  document.getElementById('btn-apply-tmpl').addEventListener('click', () => {
    applyTemplate(sel.value);
  });

<<<<<<< HEAD
  /* action buttons */
  document.getElementById('btn-excel').addEventListener('click', exportExcel);
  document.getElementById('btn-pdf').addEventListener('click', exportPDF);
  document.getElementById('btn-reset').addEventListener('click', () => {
    if(!confirm('לאפס הכל?')) return;
    document.getElementById('f-date').value = '';
    document.getElementById('f-mgr').value  = '';
    S.patrols = [];
    S.shiftType='night'; S.shiftName='משמרת לילה'; S.shiftStart='21:30'; S.shiftEnd='06:10';
    document.getElementById('cfg-start').value = '21:30';
    document.getElementById('cfg-end').value   = '06:10';
    document.getElementById('cfg-name').value  = 'משמרת לילה';
    document.querySelectorAll('.stype-btn').forEach(x=>x.classList.remove('active'));
    document.querySelector('.stype-btn[data-type="night"]').classList.add('active');
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    document.querySelector('.split-btn[data-n="4"]').classList.add('active');
    buildParts(4);
    renderTable();
    renderSplitHint(4);
    toast('🔄 אופס');
=======
  document.getElementById('btn-excel').addEventListener('click',exportExcel);
  document.getElementById('btn-pdf').addEventListener('click',()=>exportPDF());
  document.getElementById('btn-reset').addEventListener('click',()=>{
    if(!confirm('לאפס הכל?'))return;
    document.getElementById('f-date').value='';
    document.getElementById('f-mgr').value='';
    S.shiftType='night';loadShift('night');renderPeriods();document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));document.querySelector('.split-btn[data-n="3"]').classList.add('active');toast('🔄 אופס');
>>>>>>> 0bfc72a640be22e071eada6b5055c2e463ae1561
  });

  /* first render */
  buildParts(4);
  renderPositions();
  renderTable();
  renderSplitHint(4);
}

init();
