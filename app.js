/* ══ CONFIG ══ */
const SHIFT_CFG = {
  morning: { name:'משמרת בוקר',   start:'07:00', end:'15:00',
    periods:[{n:'שליש ראשון',s:'07:00',e:'10:00'},{n:'שליש שני',s:'10:00',e:'13:00'},{n:'שליש שלישי',s:'13:00',e:'15:00'}] },
  noon:    { name:'משמרת צהריים', start:'15:00', end:'23:00',
    periods:[{n:'שליש ראשון',s:'15:00',e:'18:00'},{n:'שליש שני',s:'18:00',e:'21:00'},{n:'שליש שלישי',s:'21:00',e:'23:00'}] },
  night:   { name:'משמרת לילה',   start:'21:30', end:'06:10',
    periods:[{n:'שליש ראשון',s:'21:30',e:'00:00'},{n:'שליש שני',s:'00:00',e:'03:00'},{n:'שליש שלישי',s:'03:00',e:'06:10'}] },
};
const COLORS  = ['#1C3357','#1A4A6B','#15506E','#1E5F5F','#3B2E6B'];
const PTYPES  = ['רגלי','רכוב','מעורב','קבוע'];

/* ══ STATE ══ */
let S = {
  positions: [{id:1,lbl:'עמדה 10'},{id:2,lbl:'עמדה 20 (מבצע סיורים)'}],
  periods: [], pid: 10, posId: 3,
};
const uid    = () => ++S.pid;
const mkPat  = () => ({id:uid(), time:'', gap:'', type:'רגלי', note:''});
const mkPer  = (n,s,e,ci) => ({id:uid(), name:n, start:s, end:e,
  color:COLORS[ci%COLORS.length], open:true, assigns:{}, brk:'',
  patrols:[mkPat(),mkPat(),mkPat()]});
const getP   = id => S.periods.find(p=>p.id===id);
const getPat = (pid,tid) => getP(pid)?.patrols.find(t=>t.id===tid);

/* ══ LOAD SHIFT ══ */
function loadShift(type) {
  const c = SHIFT_CFG[type];
  document.getElementById('cfg-name').value  = c.name;
  document.getElementById('cfg-start').value = c.start;
  document.getElementById('cfg-end').value   = c.end;
  S.periods = c.periods.map((p,i) => mkPer(p.n,p.s,p.e,i));
}

/* ══ RENDER POSITIONS ══ */
function renderPositions() {
  document.getElementById('positions-grid').innerHTML =
    S.positions.map((p,i) => `
      <div class="pos-item">
        <div class="pos-num">${i+1}</div>
        <input type="text" value="${p.lbl}"
          onchange="S.positions.find(x=>x.id==${p.id}).lbl=this.value;renderPeriods()">
        <button class="btn-icon" onclick="delPos(${p.id})">✕</button>
      </div>`).join('');
}
function delPos(id) {
  if(S.positions.length<2){toast('חייבת להישאר לפחות עמדה אחת');return;}
  S.positions=S.positions.filter(p=>p.id!==id);
  renderPositions(); renderPeriods();
}

/* ══ RENDER PERIODS ══ */
function renderPeriods() {
  document.getElementById('periods-wrap').innerHTML =
    S.periods.map((p,pi) => periodHTML(p, pi)).join('');
}

function periodHTML(p) {
  /* ── assign columns ── */
  const assignTH  = S.positions.map(pos=>`<th>${pos.lbl}</th>`).join('') + '<th>הפסקה (30\')</th>';
  const assignTDs = S.positions.map(pos=>`
    <td class="${pos.id===2?'break-col':''}">
      <input type="text" value="${p.assigns[pos.id]||''}" placeholder="[שם]"
        onchange="getP(${p.id}).assigns[${pos.id}]=this.value">
    </td>`).join('') + `
    <td class="break-col">
      <input type="time" value="${p.brk}" onchange="getP(${p.id}).brk=this.value">
    </td>`;

  /* ── patrol table rows ── */
  const patRows = p.patrols.map((pt,i)=>`
    <tr>
      <td class="row-n">${i+1}</td>
      <td><input type="time" value="${pt.time}" onchange="getPat(${p.id},${pt.id}).time=this.value"></td>
      <td><input type="text" value="${pt.gap}" placeholder="—" style="width:70px;text-align:center"
        onchange="getPat(${p.id},${pt.id}).gap=this.value"></td>
      <td>
        <select onchange="getPat(${p.id},${pt.id}).type=this.value">
          ${PTYPES.map(t=>`<option${t===pt.type?' selected':''}>${t}</option>`).join('')}
        </select>
      </td>
      <td><input type="text" value="${pt.note}" placeholder="הערה..." onchange="getPat(${p.id},${pt.id}).note=this.value"></td>
      <td><button class="btn-icon" onclick="delPat(${p.id},${pt.id})">✕</button></td>
    </tr>`).join('');

  /* ── mobile assign cards ── */
  const mobileAssign = `
    <div class="assign-cards">
      ${S.positions.map(pos=>`
        <div class="assign-card">
          <h4>${pos.lbl}</h4>
          <input type="text" value="${p.assigns[pos.id]||''}" placeholder="[שם עובד]"
            onchange="getP(${p.id}).assigns[${pos.id}]=this.value">
        </div>`).join('')}
      <div class="assign-card" style="background:#FFFBEB">
        <h4>⏸ הפסקה (30 דק')</h4>
        <input type="time" value="${p.brk}" onchange="getP(${p.id}).brk=this.value">
      </div>
    </div>`;

  /* ── mobile patrol cards ── */
  const mobilePatrols = `
    <div class="patrol-cards">
      ${p.patrols.map((pt,i)=>`
        <div class="patrol-card">
          <div class="patrol-card-head">
            <span class="patrol-num-badge">סיור ${i+1}</span>
            <button class="btn-icon" onclick="delPat(${p.id},${pt.id})">✕</button>
          </div>
          <div class="patrol-field">
            <label>שעת תחילת סיור</label>
            <input type="time" value="${pt.time}" onchange="getPat(${p.id},${pt.id}).time=this.value">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div class="patrol-field">
              <label>מרווח (דק')</label>
              <input type="text" value="${pt.gap}" placeholder="—" onchange="getPat(${p.id},${pt.id}).gap=this.value">
            </div>
            <div class="patrol-field">
              <label>סוג סיור</label>
              <select onchange="getPat(${p.id},${pt.id}).type=this.value">
                ${PTYPES.map(t=>`<option${t===pt.type?' selected':''}>${t}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="patrol-field">
            <label>הערות</label>
            <input type="text" value="${pt.note}" placeholder="הערה אופציונלית..." onchange="getPat(${p.id},${pt.id}).note=this.value">
          </div>
        </div>`).join('')}
      <button class="btn-add-row" style="display:block;margin-top:4px" onclick="addPat(${p.id})">＋ הוסף סיור</button>
    </div>`;

  return `
    <div class="period-card">
      <div class="period-head" onclick="togglePer(${p.id})">
        <div class="period-dot" style="background:${p.color}"></div>
        <input type="text" value="${p.name}" onclick="event.stopPropagation()"
          onchange="getP(${p.id}).name=this.value">
        <div class="time-range" onclick="event.stopPropagation()">
          <input type="time" value="${p.start}" onchange="getP(${p.id}).start=this.value">
          <span class="time-sep">–</span>
          <input type="time" value="${p.end}"   onchange="getP(${p.id}).end=this.value">
        </div>
        <button class="btn-del-period" onclick="event.stopPropagation();delPer(${p.id})">הסר</button>
        <div class="chevron ${p.open?'open':''}">▼</div>
      </div>
      <div class="period-body" style="${p.open?'':'display:none'}">
        <!-- desktop assign table -->
        <div class="tbl-wrap">
          <table><thead><tr>${assignTH}</tr></thead>
          <tbody><tr>${assignTDs}</tr></tbody></table>
        </div>
        <!-- mobile assign cards -->
        ${mobileAssign}
        <!-- desktop patrol table -->
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>#</th><th>שעת תחילת סיור</th><th>מרווח (דק')</th><th>סוג סיור</th><th>הערות</th><th></th></tr></thead>
            <tbody>${patRows}</tbody>
          </table>
          <button class="btn-add-row" onclick="addPat(${p.id})">＋ הוסף סיור</button>
        </div>
        <!-- mobile patrol cards -->
        ${mobilePatrols}
      </div>
    </div>`;
}

/* ══ ACTIONS ══ */
function togglePer(id) { const p=getP(id); if(p){p.open=!p.open;renderPeriods();} }
function delPer(id) {
  if(S.periods.length<2){toast('חייב להישאר לפחות שליש אחד');return;}
  S.periods=S.periods.filter(p=>p.id!==id); renderPeriods();
}
function addPat(pid) { const p=getP(pid); if(p){p.patrols.push(mkPat());renderPeriods();} }
function delPat(pid,tid) {
  const p=getP(pid);
  if(!p||p.patrols.length<2)return;
  p.patrols=p.patrols.filter(pt=>pt.id!==tid); renderPeriods();
}

/* ══ NAVIGATE ══ */
function navigate(pg) {
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('.nav-btn,.bnav-btn').forEach(x=>x.classList.remove('active'));
  document.getElementById('page-'+pg).classList.add('active');
  document.querySelectorAll(`[data-page="${pg}"]`).forEach(x=>x.classList.add('active'));
  const titles = {shabzak:'📋 שבצ"ק',incidents:'🚨 אירועים',guards:'👥 כוח אדם',reports:'📊 דוחות',procedures:'📖 נהלים'};
  document.getElementById('page-title').textContent = titles[pg] || pg;
  document.getElementById('export-bar').style.display = pg==='shabzak' ? 'flex' : 'none';
  window.scrollTo(0,0);
}

/* ══ EXPORT EXCEL ══ */
function exportExcel() {
  const date = document.getElementById('f-date').value;
  const mgr  = document.getElementById('f-mgr').value;
  const name = document.getElementById('cfg-name').value;
  const rows = [[`עזר לרמ"ש — ${name}`],[`תאריך: ${date}   רמ"ש: ${mgr}`],[]];
  S.periods.forEach(p => {
    rows.push([`${p.name} | ${p.start} – ${p.end}`]);
    rows.push(['', ...S.positions.map(x=>x.lbl), 'הפסקה']);
    rows.push(['', ...S.positions.map(x=>p.assigns[x.id]||''), p.brk]);
    rows.push([]);
    rows.push(['','#','שעת תחילת סיור','מרווח (דק\')','סוג סיור','הערות']);
    p.patrols.forEach((pt,i)=>rows.push(['',i+1,pt.time,pt.gap,pt.type,pt.note]));
    rows.push([]);
  });
  const wb=XLSX.utils.book_new();
  const ws=XLSX.utils.aoa_to_sheet(rows);
  ws['!cols']=[16,8,...S.positions.map(()=>({wch:20})),14,8,16,12,22].map(w=>typeof w==='number'?{wch:w}:w);
  XLSX.utils.book_append_sheet(wb,ws,'שבצ"ק');
  XLSX.writeFile(wb,`שבצק_${(date||'ללא_תאריך').replace(/\//g,'-')}.xlsx`);
  toast('✅ הקובץ הורד');
}

/* ══ TOAST ══ */
function toast(msg) {
  const t=document.getElementById('toast');
  t.textContent=msg; t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2500);
}

/* ══ SPLIT PERIODS ══ */
const PERIOD_NAMES = {
  2: ['חלק ראשון','חלק שני'],
  3: ['שליש ראשון','שליש שני','שליש שלישי'],
  4: ['רבע ראשון','רבע שני','רבע שלישי','רבע רביעי'],
  5: ['חמישית ראשונה','חמישית שנייה','חמישית שלישית','חמישית רביעית','חמישית חמישית'],
  6: ['חלק 1','חלק 2','חלק 3','חלק 4','חלק 5','חלק 6'],
};

function timeToMins(t) {
  if (!t) return null;
  const [h,m] = t.split(':').map(Number);
  return h * 60 + m;
}
function minsToTime(m) {
  // handle cross-midnight
  const total = ((m % 1440) + 1440) % 1440;
  return String(Math.floor(total/60)).padStart(2,'0') + ':' + String(total%60).padStart(2,'0');
}

function splitPeriods(n) {
  const startStr = document.getElementById('cfg-start').value;
  const endStr   = document.getElementById('cfg-end').value;
  if (!startStr || !endStr) { toast('הגדר שעת התחלה וסיום למשמרת קודם'); return; }

  let startM = timeToMins(startStr);
  let endM   = timeToMins(endStr);
  // handle overnight: if end <= start, add 24h
  if (endM <= startM) endM += 1440;

  const totalM = endM - startM;
  const sliceM = Math.floor(totalM / n);
  const names  = PERIOD_NAMES[n] || Array.from({length:n},(_,i)=>`חלק ${i+1}`);

  S.periods = Array.from({length: n}, (_, i) => {
    const s = startM + i * sliceM;
    const e = i === n-1 ? endM : s + sliceM;
    return mkPer(names[i], minsToTime(s), minsToTime(e), i);
  });

  renderPeriods();
  toast(`✅ המשמרת חולקה ל-${n} חלקים`);
}

/* ══ INIT ══ */
function init() {
  loadShift('night');
  renderPositions();
  renderPeriods();
  document.querySelector('.split-btn[data-n="3"]').classList.add('active');

  document.querySelectorAll('[data-page]').forEach(b =>
    b.addEventListener('click', () => navigate(b.dataset.page)));

  document.querySelectorAll('.shift-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.shift-btn').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.split-btn').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    loadShift(b.dataset.type);
    document.querySelector('.split-btn[data-n="3"]').classList.add('active');
    renderPeriods();
  }));

  document.getElementById('add-pos-btn').addEventListener('click', () => {
    S.positions.push({id:S.posId++,lbl:`עמדה ${S.posId-1}`});
    renderPositions(); renderPeriods();
  });
  /* split buttons */
  document.querySelectorAll('.split-btn').forEach(b => b.addEventListener('click', () => {
    const n = parseInt(b.dataset.n);
    document.querySelectorAll('.split-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    splitPeriods(n);
  }));

  document.getElementById('add-period-btn').addEventListener('click', () => {
    document.querySelectorAll('.split-btn').forEach(x => x.classList.remove('active'));
    S.periods.push(mkPer(`תקופה ${S.periods.length + 1}`, '', '', S.periods.length));
    renderPeriods();
  });
  document.getElementById('btn-excel').addEventListener('click', exportExcel);
  document.getElementById('btn-pdf').addEventListener('click', ()=>window.print());
  document.getElementById('btn-reset').addEventListener('click', () => {
    if(!confirm('לאפס את כל הנתונים?'))return;
    document.getElementById('f-date').value='';
    document.getElementById('f-mgr').value='';
    loadShift('night'); renderPeriods(); toast('🔄 אופס');
  });
}

init();
