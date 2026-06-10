/* ══ CONFIG ══ */
const SHIFT_CFG = {
  morning:{ name:'משמרת בוקר',  start:'07:00',end:'15:00', periods:[{n:'שליש ראשון',s:'07:00',e:'10:00'},{n:'שליש שני',s:'10:00',e:'13:00'},{n:'שליש שלישי',s:'13:00',e:'15:00'}] },
  noon:   { name:'משמרת צהריים',start:'15:00',end:'23:00', periods:[{n:'שליש ראשון',s:'15:00',e:'18:00'},{n:'שליש שני',s:'18:00',e:'21:00'},{n:'שליש שלישי',s:'21:00',e:'23:00'}] },
  night:  { name:'משמרת לילה',  start:'21:30',end:'06:10', periods:[{n:'שליש ראשון',s:'21:30',e:'00:00'},{n:'שליש שני',s:'00:00',e:'03:00'},{n:'שליש שלישי',s:'03:00',e:'06:10'}] },
};
const PNAMES={2:['חלק ראשון','חלק שני'],3:['שליש ראשון','שליש שני','שליש שלישי'],4:['רבע ראשון','רבע שני','רבע שלישי','רבע רביעי'],5:['ח1','ח2','ח3','ח4','ח5'],6:['ח1','ח2','ח3','ח4','ח5','ח6']};
const COLORS=['#1C3357','#1A4A6B','#15506E','#1E5F5F','#3A2E6B','#5E3020'];
const PTYPES=['רגלי','רכוב','מעורב','קבוע'];

/* ══ TIME HELPERS ══ */
const t2m=t=>{if(!t)return 0;const[h,m]=t.split(':').map(Number);return h*60+m};
const m2t=m=>{const v=((m%1440)+1440)%1440;return`${String(Math.floor(v/60)).padStart(2,'0')}:${String(v%60).padStart(2,'0')}`};
const tdiff=(a,b)=>{let d=t2m(b)-t2m(a);if(d<=0)d+=1440;return d};
const fmtDur=m=>m>=60?`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}שע`:`${m}'`;

/* ══ PATROL TEMPLATES — 3 per shift ══ */
function genFixed(start,end,gap){
  const patrols=[];let cur=t2m(start),en=t2m(end);
  if(en<=cur)en+=1440;
  while(cur<=en){patrols.push({time:m2t(cur),type:patrols.length%2===0?'רגלי':'רכוב'});cur+=gap;}
  return patrols;
}

const SHIFT_TEMPLATES = {
  morning:[
    { id:'m1',shift:'morning',name:'בוקר א – כל 30 דקות',desc:"16 סיורים · מרווח קבוע 30 דק'",
      patrols:genFixed('07:00','15:00',30) },
    { id:'m2',shift:'morning',name:'בוקר ב – משתנה (ביקורת+רגיל)',desc:"13 סיורים · מרווחים 25–45 דק'",
      patrols:[
        {time:'07:00',type:'רגלי'},{time:'07:30',type:'רכוב'},{time:'08:00',type:'רגלי'},
        {time:'08:45',type:'רכוב'},{time:'09:15',type:'רגלי'},{time:'09:40',type:'קבוע'},
        {time:'10:20',type:'רגלי'},{time:'11:00',type:'רכוב'},{time:'11:35',type:'רגלי'},
        {time:'12:10',type:'רכוב'},{time:'12:50',type:'רגלי'},{time:'13:30',type:'רכוב'},
        {time:'14:15',type:'רגלי'},
      ]},
    { id:'m3',shift:'morning',name:'בוקר ג – כל 45 דקות (רגוע)',desc:"11 סיורים · מרווח קבוע 45 דק'",
      patrols:genFixed('07:00','15:00',45) },
  ],
  noon:[
    { id:'n1',shift:'noon',name:'צהריים א – כל 30 דקות',desc:"16 סיורים · מרווח קבוע 30 דק'",
      patrols:genFixed('15:00','23:00',30) },
    { id:'n2',shift:'noon',name:'צהריים ב – משתנה (שעות עומס)',desc:"14 סיורים · צפוף 17:00–20:00",
      patrols:[
        {time:'15:00',type:'רגלי'},{time:'15:40',type:'רכוב'},{time:'16:20',type:'רגלי'},
        {time:'17:00',type:'רכוב'},{time:'17:25',type:'רגלי'},{time:'17:50',type:'רכוב'},
        {time:'18:20',type:'רגלי'},{time:'18:50',type:'רכוב'},{time:'19:20',type:'רגלי'},
        {time:'19:55',type:'רכוב'},{time:'20:30',type:'רגלי'},{time:'21:10',type:'רכוב'},
        {time:'21:50',type:'רגלי'},{time:'22:30',type:'רכוב'},
      ]},
    { id:'n3',shift:'noon',name:'צהריים ג – כל 35 דקות',desc:"14 סיורים · מרווח קבוע 35 דק'",
      patrols:genFixed('15:00','23:00',35) },
  ],
  night:[
    { id:'l1',shift:'night',name:'לילה א – משתנה (מהדוגמה)',desc:"14 סיורים · מרווחים 20–40 דק'",
      patrols:[
        {time:'23:30',type:'רגלי'},{time:'00:05',type:'רכוב'},{time:'00:25',type:'רגלי'},
        {time:'01:00',type:'רכוב'},{time:'01:23',type:'רגלי'},{time:'02:00',type:'רכוב'},
        {time:'02:40',type:'רגלי'},{time:'03:05',type:'רכוב'},{time:'03:35',type:'רגלי'},
        {time:'04:00',type:'רכוב'},{time:'04:20',type:'רגלי'},{time:'04:55',type:'רכוב'},
        {time:'05:30',type:'רגלי'},{time:'06:00',type:'רגלי'},
      ]},
    { id:'l2',shift:'night',name:'לילה ב – כל 25 דקות (מוגבר)',desc:"21 סיורים · מרווח קבוע 25 דק'",
      patrols:genFixed('21:30','06:10',25) },
    { id:'l3',shift:'night',name:'לילה ג – כל 35 דקות (רגיל)',desc:"15 סיורים · מרווח קבוע 35 דק'",
      patrols:genFixed('21:30','06:10',35) },
  ],
};

/* ══ STATE ══ */
let S = {
  positions:[{id:1,lbl:'עמדה 10'},{id:2,lbl:'עמדה 20'}],
  periods:[], pid:20, posId:3,
  shiftType:'night',
  get templates(){ return SHIFT_TEMPLATES[this.shiftType]; },
  selectedTemplate:'l1',
};
const uid    = ()=>++S.pid;
const mkPat  = (time='',type='רגלי')=>({id:uid(),time,gap:'',type,note:''});
const mkPer  = (n,s,e,ci)=>({id:uid(),name:n,start:s,end:e,color:COLORS[ci%COLORS.length],open:false,assigns:{},brk:'',patrols:[mkPat(),mkPat(),mkPat()]});
const getP   = id=>S.periods.find(p=>p.id===id);
const getPat = (pid,tid)=>getP(pid)?.patrols.find(t=>t.id===tid);
const getTmpl= id=>Object.values(SHIFT_TEMPLATES).flat().find(t=>t.id===id);

/* ══ LOAD SHIFT ══ */
function loadShift(type){
  const c=SHIFT_CFG[type];
  document.getElementById('cfg-name').value=c.name;
  document.getElementById('cfg-start').value=c.start;
  document.getElementById('cfg-end').value=c.end;
  S.shiftType=type;
  S.periods=c.periods.map((p,i)=>mkPer(p.n,p.s,p.e,i));
  // pick first template of this shift type as default
  S.selectedTemplate=S.templates[0].id;
  updateSplitHint(3);
  renderTemplateCards();
}

/* ══ APPLY TEMPLATE TO ALL PERIODS ══ */
function applyTemplate(tmplId){
  const tmpl=getTmpl(tmplId);
  if(!tmpl)return;
  S.selectedTemplate=tmplId;

  // distribute patrols across periods by time range
  S.periods.forEach(p=>{
    const sm=t2m(p.start), em_raw=t2m(p.end);
    const em=em_raw<=sm?em_raw+1440:em_raw;
    const mine=tmpl.patrols.filter(pt=>{
      const pm=t2m(pt.time);
      // handle cross-midnight
      const pm2=pm<sm?pm+1440:pm;
      return pm2>=sm && pm2<em;
    });
    p.patrols=mine.length>0
      ? mine.map(pt=>mkPat(pt.time,pt.type))
      : [mkPat('',tmpl.patrols[0]?.type||'רגלי')];
    // compute gaps
    p.patrols.forEach((pt,i)=>{
      if(i>0){const prev=p.patrols[i-1];pt.gap=prev.time&&pt.time?String(tdiff(prev.time,pt.time)):''}
    });
  });

  renderPeriods();
  renderTemplateCards();
  toast(`✅ תבנית "${tmpl.name}" הוחלה`);
}

/* ══ TEMPLATE CARDS ══ */
function renderTemplateCards(){
  const shiftLabel={morning:'🌅 בוקר',noon:'☀️ צהריים',night:'🌙 לילה'}[S.shiftType]||'';
  document.getElementById('template-cards').innerHTML=
    `<div style="font-size:.7rem;color:var(--t3);margin-bottom:6px;font-weight:700">תבניות עבור ${shiftLabel}</div>`+
    S.templates.map(t=>`
    <div class="tmpl-card${S.selectedTemplate===t.id?' selected':''}" id="tmpl-card-${t.id}">
      <div class="tmpl-head" onclick="selectTemplate('${t.id}')">
        <div class="tmpl-radio"></div>
        <div class="tmpl-info">
          <div class="tmpl-name">${t.name}</div>
          <div class="tmpl-desc">${t.desc}</div>
        </div>
        <button class="tmpl-apply-btn" onclick="event.stopPropagation();applyTemplate('${t.id}')">החל</button>
      </div>
      <div class="tmpl-timeline">
        <div class="timeline-scroll">${timelineHTML(t)}</div>
      </div>
    </div>`).join('');
}
function selectTemplate(id){
  S.selectedTemplate=id;
  renderTemplateCards();
}
function timelineHTML(t){
  return t.patrols.map((pt,i)=>{
    const gap=i>0&&t.patrols[i-1].time&&pt.time?tdiff(t.patrols[i-1].time,pt.time):null;
    const sep=gap?`<div class="tl-sep">·${gap}'</div>`:'';
    return `${sep}<div class="tl-dot"><div class="tl-circle">${i+1}</div><div class="tl-time">${pt.time||'--:--'}</div><div class="tl-gap">${pt.type==='רכוב'?'🚗':'🚶'}</div></div>`;
  }).join('');
}

/* ══ TEMPLATE EDITOR ══ */
let editingTmplId=null;
function openTemplateEditor(id){
  editingTmplId=id;
  const t=getTmpl(id);
  document.getElementById('modal-title').textContent=`עריכת: ${t.name}`;
  renderModalBody(t);
  document.getElementById('modal-overlay').classList.add('open');
  document.getElementById('template-modal').classList.add('open');
}
function renderModalBody(t){
  document.getElementById('modal-body').innerHTML=`
    <div class="modal-tmpl-name-row">
      <label>שם:</label>
      <input type="text" id="modal-tmpl-name" value="${t.name}">
    </div>
    <div class="modal-patrol-list" id="modal-patrol-list">
      ${t.patrols.map((pt,i)=>modalPatrolRow(pt,i,t.patrols)).join('')}
    </div>
    <button class="modal-add-patrol" onclick="modalAddPatrol()">＋ הוסף סיור לתבנית</button>
  `;
}
function modalPatrolRow(pt,i,all){
  const gap=i>0&&all[i-1].time&&pt.time?`${tdiff(all[i-1].time,pt.time)}'`:'';
  return `
    <div class="modal-patrol-row" data-idx="${i}">
      <div class="mpr-n">${i+1}</div>
      <input class="mpr-time" type="time" value="${pt.time}" onchange="modalUpdatePt(${i},'time',this.value)">
      <select class="mpr-type" onchange="modalUpdatePt(${i},'type',this.value)">
        ${PTYPES.map(tp=>`<option${tp===pt.type?' selected':''}>${tp}</option>`).join('')}
      </select>
      <span class="mpr-gap">${gap}</span>
      <button class="mpr-del" onclick="modalDelPt(${i})">✕</button>
    </div>`;
}
function modalUpdatePt(idx,field,val){
  const t=getTmpl(editingTmplId);
  t.patrols[idx][field]=val;
  // re-render gaps only
  const rows=document.querySelectorAll('.modal-patrol-row');
  rows.forEach((row,i)=>{
    if(i===0){row.querySelector('.mpr-gap').textContent='';return;}
    const prev=t.patrols[i-1],cur=t.patrols[i];
    row.querySelector('.mpr-gap').textContent=prev.time&&cur.time?`${tdiff(prev.time,cur.time)}'`:'';
  });
}
function modalDelPt(idx){
  const t=getTmpl(editingTmplId);
  if(t.patrols.length<2)return;
  t.patrols.splice(idx,1);
  renderModalBody(t);
}
function modalAddPatrol(){
  const t=getTmpl(editingTmplId);
  t.patrols.push({time:'',type:'רגלי'});
  renderModalBody(t);
  // scroll to bottom
  const mb=document.getElementById('modal-body');
  setTimeout(()=>mb.scrollTo({top:mb.scrollHeight,behavior:'smooth'}),50);
}
function saveTemplateEdit(){
  const t=getTmpl(editingTmplId);
  const newName=document.getElementById('modal-tmpl-name').value.trim();
  if(newName) t.name=newName;
  // update desc
  t.desc=`${t.patrols.length} סיורים`;
  closeTemplateEditor();
  renderTemplateCards();
  toast('✅ תבנית עודכנה');
}
function closeTemplateEditor(){
  document.getElementById('modal-overlay').classList.remove('open');
  document.getElementById('template-modal').classList.remove('open');
  editingTmplId=null;
}

/* ══ SPLIT ══ */
function splitPeriods(n){
  const s0=document.getElementById('cfg-start').value;
  const e0=document.getElementById('cfg-end').value;
  if(!s0||!e0){toast('הגדר שעות משמרת קודם');return;}
  let sm=t2m(s0),em=t2m(e0);
  if(em<=sm)em+=1440;
  const slice=Math.floor((em-sm)/n);
  const names=PNAMES[n]||Array.from({length:n},(_,i)=>`חלק ${i+1}`);
  S.periods=Array.from({length:n},(_,i)=>mkPer(names[i],m2t(sm+i*slice),m2t(i===n-1?em:sm+(i+1)*slice),i));
  renderPeriods(); updateSplitHint(n);
}
function updateSplitHint(n){
  const s0=document.getElementById('cfg-start').value;
  const e0=document.getElementById('cfg-end').value;
  const el=document.getElementById('split-hint');
  if(!s0||!e0){el.textContent='';return;}
  let sm=t2m(s0),em=t2m(e0);if(em<=sm)em+=1440;
  const slice=Math.floor((em-sm)/n);
  const label={2:'חלקים',3:'שלישים',4:'רבעים',5:'חמישיות',6:'חלקים'}[n]||'חלקים';
  el.textContent=`${n} ${label} · ${fmtDur(slice)} כל אחד`;
}

/* ══ POSITIONS ══ */
function renderPositions(){
  document.getElementById('positions-grid').innerHTML=
    S.positions.map((p,i)=>`
      <div class="pos-item">
        <div class="pos-num">${i+1}</div>
        <input type="text" value="${p.lbl}" placeholder="שם עמדה"
          onchange="S.positions.find(x=>x.id==${p.id}).lbl=this.value;renderPeriods()">
        <button class="btn-icon-sm" onclick="delPos(${p.id})">✕</button>
      </div>`).join('');
}
function delPos(id){
  if(S.positions.length<2){toast('נדרשת לפחות עמדה אחת');return;}
  S.positions=S.positions.filter(p=>p.id!==id);
  renderPositions();renderPeriods();
}

/* ══ RENDER PERIODS ══ */
function renderPeriods(){
  document.getElementById('periods-wrap').innerHTML=S.periods.map(p=>periodHTML(p)).join('');
}
function guardChipsHTML(p){
  const chips=S.positions.map(pos=>{
    const v=p.assigns[pos.id]||'';
    return `<span class="guard-chip${v?'':' empty'}">${v||pos.lbl}</span>`;
  }).join('');
  return `<div class="guard-chips">${chips}</div>`;
}
function patrolRowsHTML(p){
  return p.patrols.map((pt,i)=>`
    <tr>
      <td class="row-n">${i+1}</td>
      <td><input type="time" value="${pt.time}" onchange="getPat(${p.id},${pt.id}).time=this.value;refreshGap(${p.id},${pt.id})"></td>
      <td style="color:var(--t3);font-size:.8rem;text-align:center" id="gap-d-${p.id}-${pt.id}">${pt.gap?pt.gap+"'":''}</td>
      <td><select onchange="getPat(${p.id},${pt.id}).type=this.value">${PTYPES.map(t=>`<option${t===pt.type?' selected':''}>${t}</option>`).join('')}</select></td>
      <td><input type="text" value="${pt.note}" placeholder="הערה..." onchange="getPat(${p.id},${pt.id}).note=this.value"></td>
      <td><button class="btn-icon-sm" onclick="delPat(${p.id},${pt.id})">✕</button></td>
    </tr>`).join('');
}
function mobilePatrolRowsHTML(p){
  return p.patrols.map((pt,i)=>`
    <div class="patrol-row-mobile">
      <div class="patrol-n">${i+1}</div>
      <input type="time" value="${pt.time}" onchange="getPat(${p.id},${pt.id}).time=this.value;refreshGap(${p.id},${pt.id})">
      <span class="prm-gap" id="gap-m-${p.id}-${pt.id}">${pt.gap?pt.gap+"'":'·'}</span>
      <select onchange="getPat(${p.id},${pt.id}).type=this.value">${PTYPES.map(t=>`<option${t===pt.type?' selected':''}>${t}</option>`).join('')}</select>
      <button class="btn-icon-sm" onclick="delPat(${p.id},${pt.id})">✕</button>
    </div>`).join('');
}
function refreshGap(pid,tid){
  const p=getP(pid); if(!p)return;
  const idx=p.patrols.findIndex(pt=>pt.id===tid);
  if(idx<1)return;
  const prev=p.patrols[idx-1],cur=p.patrols[idx];
  if(!prev.time||!cur.time)return;
  const g=tdiff(prev.time,cur.time);
  cur.gap=String(g);
  const dEl=document.getElementById(`gap-d-${pid}-${tid}`);
  const mEl=document.getElementById(`gap-m-${pid}-${tid}`);
  if(dEl)dEl.textContent=g+"'";
  if(mEl)mEl.textContent=g+"'";
}

function periodHTML(p){
  const assignRows=S.positions.map(pos=>`
    <div class="assign-row">
      <div class="assign-label">${S.positions.indexOf(pos)+1}</div>
      <input type="text" value="${p.assigns[pos.id]||''}" placeholder="${pos.lbl}"
        onchange="getP(${p.id}).assigns[${pos.id}]=this.value;renderPeriodHead(${p.id})">
    </div>`).join('');

  return `
  <div class="period-card" id="pcard-${p.id}">
    <div class="period-head" onclick="togglePer(${p.id})">
      <div class="period-left-bar" style="background:${p.color}"></div>
      <div class="period-info">
        <div class="period-name">${p.name}</div>
        <div class="period-time">${p.start||'--:--'} – ${p.end||'--:--'}</div>
      </div>
      <div class="period-summary">
        ${guardChipsHTML(p)}
        <span class="patrol-badge">⚡ ${p.patrols.length}</span>
      </div>
      <div class="chevron-icon ${p.open?'open':''}">›</div>
    </div>
    <div class="period-body" ${p.open?'':'style="display:none"'}>
      <div class="period-edit-row">
        <input type="text" value="${p.name}" onchange="getP(${p.id}).name=this.value;renderPeriodHead(${p.id})">
        <div class="period-time-row">
          <input type="time" value="${p.start}" onchange="getP(${p.id}).start=this.value;renderPeriodHead(${p.id})">
          <span class="period-time-sep">–</span>
          <input type="time" value="${p.end}"   onchange="getP(${p.id}).end=this.value;renderPeriodHead(${p.id})">
        </div>
        <button class="btn-del-period" onclick="delPer(${p.id})">הסר</button>
      </div>
      <div class="assign-section">
        <div class="assign-section-title">שיבוץ עובדים</div>
        <div class="assign-grid">${assignRows}</div>
        <div class="break-row">
          <span class="break-label">⏸ הפסקה</span>
          <input type="time" value="${p.brk}" onchange="getP(${p.id}).brk=this.value">
        </div>
      </div>
      <div class="patrol-section">
        <div class="patrol-section-title">סיורים</div>
        <div class="patrol-table-wrap">
          <table class="patrol-table">
            <thead><tr><th>#</th><th>שעה</th><th>מרווח</th><th>סוג</th><th>הערות</th><th></th></tr></thead>
            <tbody id="ptbody-${p.id}">${patrolRowsHTML(p)}</tbody>
          </table>
        </div>
        <div class="patrol-mobile-list" id="pmobile-${p.id}">${mobilePatrolRowsHTML(p)}</div>
        <button class="btn-add-patrol" onclick="addPat(${p.id})">＋ הוסף סיור</button>
      </div>
    </div>
  </div>`;
}
function renderPeriodHead(pid){
  const p=getP(pid);if(!p)return;
  const card=document.getElementById(`pcard-${pid}`);if(!card)return;
  card.querySelector('.period-name').textContent=p.name;
  card.querySelector('.period-time').textContent=`${p.start||'--:--'} – ${p.end||'--:--'}`;
  card.querySelector('.period-summary').innerHTML=guardChipsHTML(p)+`<span class="patrol-badge">⚡ ${p.patrols.length}</span>`;
}

/* ══ ACTIONS ══ */
function togglePer(id){
  const p=getP(id);if(!p)return;
  p.open=!p.open;
  document.querySelector(`#pcard-${id} .period-body`).style.display=p.open?'':'none';
  document.querySelector(`#pcard-${id} .chevron-icon`).classList.toggle('open',p.open);
}
function delPer(id){
  if(S.periods.length<2){toast('חייב להישאר לפחות תקופה');return;}
  S.periods=S.periods.filter(p=>p.id!==id);renderPeriods();
}
function addPat(pid){
  const p=getP(pid);if(!p)return;
  p.patrols.push(mkPat());
  document.getElementById(`ptbody-${pid}`).innerHTML=patrolRowsHTML(p);
  document.getElementById(`pmobile-${pid}`).innerHTML=mobilePatrolRowsHTML(p);
  renderPeriodHead(pid);
}
function delPat(pid,tid){
  const p=getP(pid);if(!p||p.patrols.length<2)return;
  p.patrols=p.patrols.filter(pt=>pt.id!==tid);
  document.getElementById(`ptbody-${pid}`).innerHTML=patrolRowsHTML(p);
  document.getElementById(`pmobile-${pid}`).innerHTML=mobilePatrolRowsHTML(p);
  renderPeriodHead(pid);
}

/* ══ NAVIGATE ══ */
function navigate(pg){
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.remove('active'));
  document.getElementById('page-'+pg).classList.add('active');
  document.querySelectorAll(`[data-page="${pg}"]`).forEach(x=>x.classList.add('active'));
  const titles={shabzak:'📋 שבצ"ק',incidents:'🚨 אירועים',guards:'👥 כוח אדם',reports:'📊 דוחות',procedures:'📖 נהלים'};
  document.getElementById('page-title').textContent=titles[pg]||pg;
  document.getElementById('action-bar').style.display=pg==='shabzak'?'flex':'none';
  window.scrollTo(0,0);
}

/* ══ EXPORT ══ */
function exportExcel(){
  const date=document.getElementById('f-date').value;
  const mgr=document.getElementById('f-mgr').value;
  const name=document.getElementById('cfg-name').value;
  const rows=[[`עזר לרמ"ש — ${name}`],[`תאריך: ${date}   רמ"ש: ${mgr}`],[]];
  S.periods.forEach(p=>{
    rows.push([`${p.name} | ${p.start} – ${p.end}`]);
    rows.push(['', ...S.positions.map(x=>x.lbl),'הפסקה']);
    rows.push(['', ...S.positions.map(x=>p.assigns[x.id]||''),p.brk]);
    rows.push([]);
    rows.push(['','#','שעה','מרווח','סוג','הערות']);
    p.patrols.forEach((pt,i)=>rows.push(['',i+1,pt.time,pt.gap?pt.gap+"'":'',pt.type,pt.note]));
    rows.push([]);
  });
  const wb=XLSX.utils.book_new();
  const ws=XLSX.utils.aoa_to_sheet(rows);
  ws['!cols']=[16,8,...S.positions.map(()=>({wch:18})),12,8,14,10,20].map(w=>typeof w==='number'?{wch:w}:w);
  XLSX.utils.book_append_sheet(wb,ws,'שבצ"ק');
  XLSX.writeFile(wb,`שבצק_${(date||'ללא').replace(/\//g,'-')}.xlsx`);
  toast('✅ הקובץ הורד');
}

/* ══ TOAST ══ */
function toast(msg,dur=2400){
  const t=document.getElementById('toast');
  t.textContent=msg;t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),dur);
}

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
    b.classList.add('active');
    loadShift(b.dataset.type);
    document.querySelector('.split-btn[data-n="3"]').classList.add('active');
    renderPeriods();
  }));

  document.querySelectorAll('.split-btn').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    splitPeriods(parseInt(b.dataset.n));
  }));

  ['cfg-start','cfg-end'].forEach(id=>document.getElementById(id).addEventListener('change',()=>{
    const a=document.querySelector('.split-btn.active');
    updateSplitHint(a?parseInt(a.dataset.n):3);
  }));

  document.getElementById('add-pos-btn').addEventListener('click',()=>{
    S.positions.push({id:S.posId++,lbl:`עמדה ${S.posId-1}`});
    renderPositions();renderPeriods();
  });
  document.getElementById('add-period-btn').addEventListener('click',()=>{
    S.periods.push(mkPer(`תקופה ${S.periods.length+1}`,'','',S.periods.length));
    renderPeriods();
    setTimeout(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'}),80);
  });

  document.getElementById('btn-edit-templates').addEventListener('click',()=>{
    openTemplateEditor(S.selectedTemplate);
  });
  document.getElementById('modal-save-btn').addEventListener('click',saveTemplateEdit);

  document.getElementById('btn-excel').addEventListener('click',exportExcel);
  document.getElementById('btn-pdf').addEventListener('click',()=>exportPDF());
  document.getElementById('btn-reset').addEventListener('click',()=>{
    if(!confirm('לאפס הכל?'))return;
    document.getElementById('f-date').value='';
    document.getElementById('f-mgr').value='';
    S.shiftType='night';loadShift('night');renderPeriods();document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));document.querySelector('.split-btn[data-n="3"]').classList.add('active');toast('🔄 אופס');
  });
}

init();
