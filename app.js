/* ══════════════════════════════════
   עזר לרמ"ש · app.js (ניהול ורנדור)
   ══════════════════════════════════ */

/* ── STATE ── */
let S = {
  shiftType:'night', shiftName:'משמרת לילה', shiftStart:'21:30', shiftEnd:'06:10',
  splitN:4,
  positions:[{id:1,lbl:'עמדה 10'},{id:2,lbl:'עמדה 20'}],
  parts:[],    
  patrols:[],  
  _pid:100,
};
const uid = () => ++S._pid;

function normKey(time) {
  let m = t2m(time);
  const ref = t2m(S.shiftStart);
  if(m < ref - 120) m += 1440;
  return m;
}

function findPart(time) {
  const tm = normKey(time);
  return S.parts.find(p => {
    const sm = normKey(p.start);
    const em_raw = t2m(p.end);
    let em = em_raw <= t2m(p.start) ? em_raw+1440 : em_raw;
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

/* ── SPLIT HINT ── */
function renderSplitHint(n) {
  let sm=t2m(S.shiftStart),em=t2m(S.shiftEnd);
  if(em<=sm)em+=1440;
  document.getElementById('split-hint').textContent=`${n} חלקים · ${fmtDur(Math.floor((em-sm)/n))} כל אחד`;
}

/* ── RENDER MAIN TABLE ── */
function renderTable() {
  const pc = S.positions.length;
  const cols = `90px 148px ${S.positions.map(()=>'1fr').join(' ')} 1fr 44px`;

  document.getElementById('table-head').innerHTML =
    `<div class="tg-header" style="grid-template-columns:${cols}">
      <div class="th">שעה</div>
      <div class="th">סוג פעילות</div>
      ${S.positions.map(p=>`<div class="th">${p.lbl}</div>`).join('')}
      <div class="th">הערה</div>
      <div class="th"></div>
    </div>`;

  let html = '';
  S.parts.forEach((part, pi) => {
    const sm = normKey(part.start);
    const em_raw = t2m(part.end);
    let em = em_raw <= t2m(part.start) ? em_raw+1440 : em_raw;
    if(em < t2m(S.shiftStart)-120) em+=1440;

    html += `<div class="tg-section">
      <div class="section-left">
        <input class="part-time-inp" type="time" value="${part.start}"
          onchange="S.parts[${pi}].start=this.value;renderTable();renderSplitHint(S.splitN)">
        <span class="section-dash">–</span>
        <input class="part-time-inp" type="time" value="${part.end}"
          onchange="S.parts[${pi}].end=this.value;renderTable();renderSplitHint(S.splitN)">
      </div>
      <div class="section-name">${part.name}</div>
    </div>`;

    const guardCells = S.positions.map(pos=>
      `<div class="td"><input type="text" class="guard-input"
        value="${part.assigns[pos.id]||''}" placeholder="שם המאבטח..."
        onchange="S.parts[${pi}].assigns[${pos.id}]=this.value"></div>`).join('');

    html += `<div class="tg-row row-handoff" style="grid-template-columns:${cols}">
      <div class="td cell-time">${part.start}</div>
      <div class="td"><span class="type-badge badge-handoff">🔄 חילוף</span></div>
      ${guardCells}
      <div class="td"></div><div class="td"></div>
    </div>`;

    const emptyCells = S.positions.map(()=>'<div class="td"></div>').join('');
    html += `<div class="tg-row row-break" style="grid-template-columns:${cols}">
      <div class="td">
        <input type="time" class="break-time-input" value="${part.brk||''}"
          onchange="S.parts[${pi}].brk=this.value">
      </div>
      <div class="td"><span class="type-badge badge-break">⏸ הפסקה</span></div>
      ${emptyCells}<div class="td"></div><div class="td"></div>
    </div>`;

    const mine = S.patrols.filter(pt => {
      if(!pt.time) return pi===0;
      const k = normKey(pt.time);
      return k >= sm && k < em;
    });

    mine.forEach(pt => {
      const idx = S.patrols.indexOf(pt);
      const icon = pt.type==='רכוב'?'🚗':pt.type==='קבוע'?'📍':'🚶';
      const opts = PTYPES.map(tp=>`<option${tp===pt.type?' selected':''}>${tp}</option>`).join('');

      html += `<div class="tg-row row-patrol" style="grid-template-columns:${cols}">
        <div class="td cell-time">
          <input type="time" class="patrol-time-input" value="${pt.time}"
            onchange="S.patrols[${idx}].time=this.value;renderTable()">
        </div>
        <div class="td">
          <div class="patrol-select-wrapper">
            <span class="patrol-icon">${icon}</span>
            <select class="patrol-type-select"
              onchange="S.patrols[${idx}].type=this.value;renderTable()">${opts}</select>
          </div>
        </div>
        ${S.positions.map(()=>'<div class="td"></div>').join('')}
        <div class="td"><input type="text" class="guard-input" value="${pt.note||''}" placeholder="הערה..."
          onchange="S.patrols[${idx}].note=this.value"></div>
        <div class="td"><button class="btn-del-patrol" onclick="delPatrol(${idx})">✕</button></div>
      </div>`;
    });

    html += `<div class="tg-row row-add-action">
      <div class="td" style="grid-column:1/-1">
        <button class="btn-add-patrol" onclick="addPatrol(${pi})">＋ הוספת סיור ל${part.name}</button>
      </div>
    </div>`;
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

  ['cfg-start','cfg-end'].forEach(id=>document.getElementById(id).addEventListener('change',()=>{
    S.shiftStart=document.getElementById('cfg-start').value;
    S.shiftEnd=document.getElementById('cfg-end').value;
    buildParts(S.splitN); renderTable(); renderSplitHint(S.splitN);
  }));
  document.getElementById('cfg-name').addEventListener('change',e=>{S.shiftName=e.target.value;});

  document.querySelectorAll('.split-btn').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const n=parseInt(b.dataset.n);
    buildParts(n); renderTable(); renderSplitHint(n);
  }));

  document.getElementById('add-pos-btn').addEventListener('click',()=>{
    S.positions.push({id:uid(),lbl:`עמדה ${(S.positions.length+1)*10}`});
    renderPositions(); renderTable();
  });

  const sel=document.getElementById('tmpl-select');
  sel.innerHTML=TEMPLATES.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
  document.getElementById('btn-apply-tmpl').addEventListener('click',()=>applyTemplate(sel.value));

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