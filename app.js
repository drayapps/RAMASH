/* ══════════════════════════════════
   עזר לרמ"ש · app.js
   ══════════════════════════════════ */

/* ── TIME UTILS ── */
const t2m = t => { if(!t) return 0; const [h,m] = t.split(':').map(Number); return h*60+m; };
const m2t = m => { const v=((m%1440)+1440)%1440; return `${String(Math.floor(v/60)).padStart(2,'0')}:${String(v%60).padStart(2,'0')}`; };
const fmtDur = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}שע`;

/* ── SHIFT DEFAULTS ── */
const SHIFT_CFG = {
  morning: { name:'משמרת בוקר',   start:'07:00', end:'15:00' },
  noon:    { name:'משמרת צהריים', start:'15:00', end:'23:00' },
  night:   { name:'משמרת לילה',   start:'21:30', end:'06:10' },
};

/* ── PATROL TYPES ── */
const PTYPES = ['רגלי','רכוב','מעורב','קבוע'];

function genFixed(start, end, gap) {
  const list=[]; let cur=t2m(start), en=t2m(end);
  if(en<=cur) en+=1440;
  while(cur<=en) { list.push({time:m2t(cur), type:list.length%2===0?'רגלי':'רכוב'}); cur+=gap; }
  return list;
}

const TEMPLATES = [
  { id:'t1', name:'כל 25 דקות (מוגבר)',  fn:() => genFixed(S.shiftStart, S.shiftEnd, 25) },
  { id:'t2', name:'כל 30 דקות (סטנדרט)', fn:() => genFixed(S.shiftStart, S.shiftEnd, 30) },
  { id:'t3', name:'כל 35 דקות (רגיל)',    fn:() => genFixed(S.shiftStart, S.shiftEnd, 35) },
  { id:'t4', name:'כל 45 דקות (רגוע)',    fn:() => genFixed(S.shiftStart, S.shiftEnd, 45) },
  { id:'t5', name:'משתנה – לילה',
    fn:() => [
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
  shiftType:'night', shiftName:'משמרת לילה', shiftStart:'21:30', shiftEnd:'06:10',
  splitN:4,
  positions:[{id:1,lbl:'עמדה 10'},{id:2,lbl:'עמדה 20'}],
  parts:[],    // [{id,name,start,end,assigns:{posId:guardName},brk}]
  patrols:[],  // [{id,time,type,note}]
  _pid:100,
};
const uid = () => ++S._pid;

/* ── normalise time key relative to shift start ── */
function normKey(time) {
  let m = t2m(time);
  const ref = t2m(S.shiftStart);
  /* if time looks like it's past midnight and ref is evening, push it forward */
  if(m < ref - 120) m += 1440;
  return m;
}

/* ── find which part owns a patrol time ── */
function findPart(time) {
  const tm = normKey(time);
  return S.parts.find(p => {
    const sm = normKey(p.start);
    const em_raw = t2m(p.end);
    let em = em_raw <= t2m(p.start) ? em_raw+1440 : em_raw;
    /* normalise em relative to shift start too */
    if(em < t2m(S.shiftStart)-120) em += 1440;
    return tm >= sm && tm < em;
  }) || S.parts[S.parts.length-1];
}

/* ══ BUILD PARTS ══ */
function buildParts(n) {
  let sm = t2m(S.shiftStart), em = t2m(S.shiftEnd);
  if(em <= sm) em += 1440;
  const slice = Math.floor((em-sm)/n);
  const NAMES = {
    3:['חלק ראשון','חלק שני','חלק שלישי'],
    4:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי'],
    5:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי','חלק חמישי'],
  };
  const names = NAMES[n] || Array.from({length:n},(_,i)=>`חלק ${i+1}`);
  const old = S.parts;
  S.parts = Array.from({length:n}, (_,i) => {
    const s = m2t(sm+i*slice), e = m2t(i===n-1?em:sm+(i+1)*slice);
    const o = old[i];
    return { id:uid(), name:names[i], start:s, end:e, assigns:o?{...o.assigns}:{}, brk:o?o.brk:'' };
  });
  S.splitN = n;
}

/* ══ APPLY TEMPLATE ══ */
function applyTemplate(id) {
  const t = TEMPLATES.find(x=>x.id===id); if(!t) return;
  S.patrols = t.fn().map(p=>({id:uid(),time:p.time,type:p.type,note:''}));
  renderTable();
  toast(`✅ תבנית "${t.name}" — ${S.patrols.length} סיורים`);
}

/* ══ RENDER POSITIONS ══ */
function renderPositions() {
  document.getElementById('positions-list').innerHTML =
    S.positions.map((p,i)=>`
      <div class="pos-row">
        <div class="pos-badge">${i+1}</div>
        <input type="text" value="${p.lbl}" placeholder="שם עמדה"
          onchange="S.positions.find(x=>x.id===${p.id}).lbl=this.value;renderTable()">
        <button class="btn-del" onclick="delPos(${p.id})">✕</button>
      </div>`).join('');
}
function delPos(id) {
  if(S.positions.length<2){toast('נדרשת לפחות עמדה אחת');return;}
  S.positions=S.positions.filter(p=>p.id!==id);
  S.parts.forEach(p=>delete p.assigns[id]);
  renderPositions(); renderTable();
}

/* ══ SPLIT HINT ══ */
function renderSplitHint(n) {
  let sm=t2m(S.shiftStart),em=t2m(S.shiftEnd);
  if(em<=sm)em+=1440;
  document.getElementById('split-hint').textContent=`${n} חלקים · ${fmtDur(Math.floor((em-sm)/n))} כל אחד`;
}

/* ══════════════════════════════════════
   MAIN TABLE
   Structure per part:
     • SECTION ROW  — part name + editable start/end times
     • HANDOFF ROW  — guard inputs per position
     • BREAK ROW    — break time input
     • PATROL ROWs  — patrols in this time window
     • ADD PATROL   — button
══════════════════════════════════════ */
function renderTable() {
  const pc = S.positions.length;
  /* thead */
  document.getElementById('table-head').innerHTML = `<tr>
    <th style="width:70px">שעה</th>
    <th style="width:115px">סוג</th>
    ${S.positions.map(p=>`<th>${p.lbl}</th>`).join('')}
    <th style="width:90px">הערה</th>
    <th style="width:34px"></th>
  </tr>`;

  let html = '';
  S.parts.forEach((part,pi) => {
    const sm = normKey(part.start);
    const em_raw = t2m(part.end);
    let em = em_raw <= t2m(part.start) ? em_raw+1440 : em_raw;
    if(em < t2m(S.shiftStart)-120) em+=1440;

    /* ── SECTION ROW with editable times ── */
    html += `<tr class="section-row">
      <td colspan="${pc+4}">
        <div class="section-inner">
          <div class="section-left">
            <input class="part-time-inp" type="time" value="${part.start}"
              title="שעת התחלה"
              onchange="S.parts[${pi}].start=this.value;renderTable();renderSplitHint(S.splitN)">
            <span class="section-dash">–</span>
            <input class="part-time-inp" type="time" value="${part.end}"
              title="שעת סיום"
              onchange="S.parts[${pi}].end=this.value;renderTable();renderSplitHint(S.splitN)">
          </div>
          <div class="section-name">${part.name}</div>
        </div>
      </td>
    </tr>`;

    /* ── HANDOFF ROW ── */
    const guardCells = S.positions.map(pos=>`
      <td><input type="text" class="guard-input"
        value="${part.assigns[pos.id]||''}" placeholder="${pos.lbl}"
        onchange="S.parts[${pi}].assigns[${pos.id}]=this.value"></td>`).join('');
    html += `<tr class="row-handoff">
      <td class="cell-time">${part.start}</td>
      <td><span class="type-badge badge-handoff">🔄 חילוף</span></td>
      ${guardCells}
      <td></td><td></td>
    </tr>`;

    /* ── BREAK ROW ── */
    const empties = S.positions.map(()=>'<td></td>').join('');
    html += `<tr class="row-break">
      <td class="cell-time">
        <input type="time" class="break-time-input" value="${part.brk||''}"
          onchange="S.parts[${pi}].brk=this.value">
      </td>
      <td><span class="type-badge badge-break">⏸ הפסקה</span></td>
      ${empties}<td></td><td></td>
    </tr>`;

    /* ── PATROL ROWS ── */
    const mine = S.patrols.filter(pt => {
      if(!pt.time) return pi===0;
      const k = normKey(pt.time);
      return k >= sm && k < em;
    });
    mine.forEach(pt => {
      const idx = S.patrols.indexOf(pt);
      const icon = pt.type==='רכוב'?'🚗':pt.type==='קבוע'?'📍':'🚶';
      const opts = PTYPES.map(tp=>`<option${tp===pt.type?' selected':''}>${tp}</option>`).join('');
      html += `<tr class="row-patrol">
        <td class="cell-time">
          <input type="time" class="patrol-time-input" value="${pt.time}"
            onchange="S.patrols[${idx}].time=this.value;renderTable()">
        </td>
        <td>
          <span style="font-size:.85rem;margin-left:3px">${icon}</span>
          <select class="patrol-type-select"
            onchange="S.patrols[${idx}].type=this.value;renderTable()">${opts}</select>
        </td>
        ${S.positions.map(()=>'<td></td>').join('')}
        <td><input type="text" class="guard-input" value="${pt.note||''}" placeholder="הערה"
          onchange="S.patrols[${idx}].note=this.value"></td>
        <td><button class="btn-del-patrol" onclick="delPatrol(${idx})">✕</button></td>
      </tr>`;
    });

    /* ── ADD PATROL ── */
    html += `<tr class="row-patrol"><td colspan="${pc+4}" style="padding:3px 10px">
      <button class="btn-add-patrol" onclick="addPatrol(${pi})">＋ סיור ל${part.name}</button>
    </td></tr>`;
  });

  document.getElementById('table-body').innerHTML = html;
}

function addPatrol(pi) {
  const part = S.parts[pi];
  let sm=normKey(part.start), em_raw=t2m(part.end);
  let em = em_raw<=t2m(part.start)?em_raw+1440:em_raw;
  if(em<t2m(S.shiftStart)-120)em+=1440;
  const mid = m2t(Math.floor((sm+em)/2));
  S.patrols.push({id:uid(),time:mid,type:'רגלי',note:''});
  renderTable();
}
function delPatrol(idx) { S.patrols.splice(idx,1); renderTable(); }

/* ══════════════════════════════════════
   PDF EXPORT
   Page 1 — כל האירועים לפי סדר זמנים
            עמודות: שעה | סוג | כל עמדה | חלק
   Page N — לכל מאבטח: אירועים שלו בלבד
            שעה | סוג/משימה | חלק
══════════════════════════════════════ */
function exportPDF() {
  const date = document.getElementById('f-date').value||'—';
  const mgr  = document.getElementById('f-mgr').value||'—';
  const sn   = S.shiftName;

  /* ── build sorted event list ── */
  const events = [];
  const ref = t2m(S.shiftStart);

  S.parts.forEach(part => {
    /* handoff */
    events.push({
      key: normKey(part.start),
      time: part.start,
      type: 'handoff',
      label: 'חילוף משמרת',
      partName: part.name,
      partRange: `${part.start}–${part.end}`,
      guardMap: Object.fromEntries(S.positions.map(pos=>[pos.id, part.assigns[pos.id]||''])),
    });
    /* break */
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

  /* ── helper: row class & label colour ── */
  const rowCls  = t => t==='handoff'?'pr-handoff':t==='break'?'pr-break':'pr-patrol';
  const typeCls = t => t==='handoff'?'pr-type-handoff':t==='break'?'pr-type-break':'pr-type-patrol';

  /* ══ PAGE 1: SUMMARY — all events × all positions ══ */
  const posThs = S.positions.map(p=>`<th>${p.lbl}</th>`).join('');
  let sumRows = '';

  let lastPart = '';
  events.forEach(ev => {
    /* part section separator row */
    if(ev.type==='handoff' && ev.partName !== lastPart) {
      lastPart = ev.partName;
      sumRows += `<tr class="pr-section">
        <td colspan="${S.positions.length+3}">${ev.partName} &nbsp;·&nbsp; ${ev.partRange}</td>
      </tr>`;
    }
    const posCells = S.positions.map(pos=>`<td>${ev.guardMap[pos.id]||''}</td>`).join('');
    sumRows += `<tr class="${rowCls(ev.type)}">
      <td class="pr-time">${ev.time}</td>
      <td class="${typeCls(ev.type)}">${ev.label}</td>
      ${posCells}
      <td class="pr-part">${ev.type!=='handoff'?ev.partName:''}</td>
    </tr>`;
  });

  /* ══ GUARD PAGES ══ */
  /* collect unique guard names in the order they first appear */
  const seen = new Set();
  const guardList = [];
  S.parts.forEach(part => {
    S.positions.forEach(pos => {
      const n = part.assigns[pos.id];
      if(n && !seen.has(n)) { seen.add(n); guardList.push({name:n,posLbl:pos.lbl}); }
    });
  });

  let guardPages = '';
  guardList.forEach(g => {
    let rows = '';
    let lastP = '';
    events.forEach(ev => {
      /* does this event involve this guard? */
      const isGuard = (ev.type==='handoff'||ev.type==='break')
        ? Object.values(ev.guardMap).includes(g.name)
        : Object.values(ev.guardMap).includes(g.name); /* patrols: show if guard is in that part */

      if(!isGuard && ev.type==='patrol') {
        /* show patrol only if guard is assigned to this part */
        const partGuards = Object.values(ev.guardMap);
        if(!partGuards.includes(g.name)) return;
      } else if(!isGuard) return;

      if(ev.partName !== lastP) {
        lastP = ev.partName;
        rows += `<tr class="pr-section">
          <td colspan="3">${ev.partName} &nbsp;·&nbsp; ${ev.partRange}</td>
        </tr>`;
      }
      rows += `<tr class="${rowCls(ev.type)}">
        <td class="pr-time">${ev.time}</td>
        <td class="${typeCls(ev.type)}">${ev.label}</td>
        <td class="pr-part">${ev.type==='handoff'?'כניסה לתפקיד':ev.type==='break'?'הפסקה':ev.partName}</td>
      </tr>`;
    });
    if(!rows) return;

    guardPages += `<div class="print-page">
      <div class="print-header">
        <div>
          <div class="print-title">${g.name}</div>
          <div class="print-sub">${sn}</div>
        </div>
        <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
      </div>
      <table class="print-table">
        <thead><tr>
          <th style="width:60px">שעה</th>
          <th>משימה</th>
          <th style="width:100px">תקופה</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="print-footer">${g.name} · ${sn} · ${date} · רמ"ש: ${mgr}</div>
    </div>`;
  });

  /* ── inject & print ── */
  const posCols = `<th style="width:60px">שעה</th><th style="width:100px">סוג</th>${posThs}<th style="width:80px">חלק</th>`;
  const area = document.getElementById('print-area');
  area.innerHTML = `
  <div class="print-page">
    <div class="print-header">
      <div>
        <div class="print-title">${sn} — לוח זמנים כללי</div>
        <div class="print-sub">כל האירועים לפי סדר הזמנים</div>
      </div>
      <div class="print-meta">תאריך: ${date}<br>רמ"ש: ${mgr}</div>
    </div>
    <table class="print-table">
      <thead><tr>${posCols}</tr></thead>
      <tbody>${sumRows}</tbody>
    </table>
    <div class="print-footer">הופק על-ידי עזר לרמ"ש · ${sn} · ${date}</div>
  </div>
  ${guardPages}`;

  area.style.display = 'block';
  document.querySelector('.topbar').style.display='none';
  document.querySelector('.main').style.display='none';
  window.print();
  area.style.display='none';
  area.innerHTML='';
  document.querySelector('.topbar').style.display='';
  document.querySelector('.main').style.display='';
  toast('🖨️ PDF נשלח להדפסה');
}

/* ══ EXCEL ══ */
function exportExcel() {
  const date=document.getElementById('f-date').value||'ללא';
  const mgr=document.getElementById('f-mgr').value||'';
  const rows=[[`עזר לרמ"ש — ${S.shiftName}`],[`תאריך: ${date}   רמ"ש: ${mgr}`],[]];
  rows.push(['תקופה','שעה','סוג',...S.positions.map(p=>p.lbl),'הערה']);
  S.parts.forEach(part => {
    rows.push([part.name,part.start,'חילוף',...S.positions.map(pos=>part.assigns[pos.id]||''),'']);
    if(part.brk) rows.push([part.name,part.brk,'הפסקה',...S.positions.map(()=>''),'']);
    const mine = S.patrols.filter(pt=>{
      if(!pt.time)return false;
      const k=normKey(pt.time), sm=normKey(part.start);
      const em_raw=t2m(part.end); let em=em_raw<=t2m(part.start)?em_raw+1440:em_raw;
      return k>=sm&&k<em;
    });
    mine.forEach(pt=>rows.push([part.name,pt.time,pt.type,...S.positions.map(()=>''),pt.note]));
  });
  const wb=XLSX.utils.book_new(), ws=XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb,ws,'שבצ"ק');
  XLSX.writeFile(wb,`שבצק_${date.replace(/\//g,'-')}.xlsx`);
  toast('✅ הקובץ הורד');
}

/* ══ TOAST ══ */
function toast(msg,dur=2400) {
  const el=document.getElementById('toast');
  el.textContent=msg; el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'),dur);
}

/* ══ INIT ══ */
function init() {
  /* shift type */
  document.querySelectorAll('.stype-btn').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('.stype-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const c=SHIFT_CFG[b.dataset.type];
    S.shiftType=b.dataset.type; S.shiftName=c.name; S.shiftStart=c.start; S.shiftEnd=c.end;
    document.getElementById('cfg-start').value=c.start;
    document.getElementById('cfg-end').value=c.end;
    document.getElementById('cfg-name').value=c.name;
    S.patrols=[];
    buildParts(S.splitN); renderTable(); renderSplitHint(S.splitN);
  }));

  /* hours */
  ['cfg-start','cfg-end'].forEach(id=>document.getElementById(id).addEventListener('change',()=>{
    S.shiftStart=document.getElementById('cfg-start').value;
    S.shiftEnd=document.getElementById('cfg-end').value;
    buildParts(S.splitN); renderTable(); renderSplitHint(S.splitN);
  }));
  document.getElementById('cfg-name').addEventListener('change',e=>{S.shiftName=e.target.value;});

  /* split */
  document.querySelectorAll('.split-btn').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const n=parseInt(b.dataset.n);
    buildParts(n); renderTable(); renderSplitHint(n);
  }));

  /* add position */
  document.getElementById('add-pos-btn').addEventListener('click',()=>{
    S.positions.push({id:uid(),lbl:`עמדה ${S.positions.length+1}`});
    renderPositions(); renderTable();
  });

  /* templates */
  const sel=document.getElementById('tmpl-select');
  sel.innerHTML=TEMPLATES.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
  document.getElementById('btn-apply-tmpl').addEventListener('click',()=>applyTemplate(sel.value));

  /* actions */
  document.getElementById('btn-excel').addEventListener('click',exportExcel);
  document.getElementById('btn-pdf').addEventListener('click',exportPDF);
  document.getElementById('btn-reset').addEventListener('click',()=>{
    if(!confirm('לאפס הכל?'))return;
    document.getElementById('f-date').value='';
    document.getElementById('f-mgr').value='';
    S.patrols=[];
    S.shiftType='night'; S.shiftName='משמרת לילה'; S.shiftStart='21:30'; S.shiftEnd='06:10';
    document.getElementById('cfg-start').value='21:30';
    document.getElementById('cfg-end').value='06:10';
    document.getElementById('cfg-name').value='משמרת לילה';
    document.querySelectorAll('.stype-btn').forEach(x=>x.classList.remove('active'));
    document.querySelector('.stype-btn[data-type="night"]').classList.add('active');
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    document.querySelector('.split-btn[data-n="4"]').classList.add('active');
    buildParts(4); renderTable(); renderSplitHint(4);
    toast('🔄 אופס');
  });

  buildParts(4); renderPositions(); renderTable(); renderSplitHint(4);
}

init();
