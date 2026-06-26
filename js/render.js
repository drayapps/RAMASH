/* ══════════════════════════════════
   render.js — רינדור טבלה ועמדות
   ══════════════════════════════════ */

/* ══ RENDER POSITIONS ══ */
function renderPositions() {
  document.getElementById('positions-list').innerHTML =
    S.positions.map((p,i)=>{
      const isPatroller = p.lbl.includes('20');
      return `
      <div class="pos-row${isPatroller ? ' is-patroller' : ''}">
        <div class="pos-badge">${i+1}</div>
        <input type="text" value="${p.lbl}" placeholder="שם עמדה"
          onchange="S.positions.find(x=>x.id===${p.id}).lbl=this.value;renderPositions();renderTable()">
        ${isPatroller ? '<span class="pos-tag">🛡️ מסייר</span>' : ''}
        <button class="btn-del" onclick="delPos(${p.id})">✕</button>
      </div>`;
    }).join('');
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

/* ══ RENDER MAIN TABLE ══ */
function renderTable() {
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