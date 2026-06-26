/* ══════════════════════════════════
   render.js — רינדור עמדות + ציר זמן כרטיסים (סגנון אפליקציה)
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

const PATROL_ICON = t => t==='רכוב'?'🚗':t==='קבוע'?'📍':t==='מעורב'?'🔀':'🚶';

/* ══ RENDER MAIN TIMELINE (כרטיסים) ══ */
function renderTable() {
  document.getElementById('table-head').innerHTML = '';

  /* קיבוץ סיורים לכל חלק עם findPart — תופס הכל כולל חציית חצות */
  const byPart = new Map();
  S.parts.forEach(p => byPart.set(p.id, []));
  S.patrols.forEach(pt => {
    if(!pt.time) return;
    const part = findPart(pt.time) || S.parts[S.parts.length-1];
    if(part) byPart.get(part.id).push(pt);
  });

  let html = '';
  S.parts.forEach((part, pi) => {
    const patrolCount = (byPart.get(part.id)||[]).length;

    /* ── כותרת חלק ── */
    html += `<section class="tl-part">
      <header class="tl-part-head">
        <div class="tl-part-id">
          <span class="tl-part-num">${pi+1}</span>
          <span class="tl-part-name">${part.name}</span>
        </div>
        <div class="tl-part-time">
          <input class="tl-time-edit" type="time" value="${part.start}"
            onchange="S.parts[${pi}].start=this.value;renderTable();renderSplitHint(S.splitN)">
          <span class="tl-dash">–</span>
          <input class="tl-time-edit" type="time" value="${part.end}"
            onchange="S.parts[${pi}].end=this.value;renderTable();renderSplitHint(S.splitN)">
        </div>
        <span class="tl-part-count">${patrolCount} סיורים</span>
      </header>
      <div class="tl-track">`;

    /* ── כרטיס חילוף (עם שיבוץ עמדות inline) ── */
    const chips = S.positions.map(pos=>{
      const isP = pos.lbl.includes('20');
      return `<label class="tl-chip${isP?' tl-chip-patrol':''}">
        <span class="tl-chip-pos">${pos.lbl}</span>
        <input type="text" class="tl-chip-input" value="${part.assigns[pos.id]||''}"
          placeholder="שם מאבטח…"
          onchange="S.parts[${pi}].assigns[${pos.id}]=this.value">
      </label>`;
    }).join('');

    html += `<article class="tl-card tl-handoff">
      <div class="tl-rail"><span class="tl-node"></span></div>
      <div class="tl-card-main">
        <div class="tl-card-top">
          <span class="tl-time">${part.start}</span>
          <span class="tl-tag tl-tag-handoff">🔄 חילוף משמרת</span>
        </div>
        <div class="tl-chips">${chips}</div>
      </div>
    </article>`;

    /* ── כרטיסי סיור ── */
    const mine = (byPart.get(part.id)||[]).slice().sort((a,b)=>normKey(a.time)-normKey(b.time));
    mine.forEach(pt => {
      const idx = S.patrols.indexOf(pt);
      const opts = PTYPES.map(tp=>`<option${tp===pt.type?' selected':''}>${tp}</option>`).join('');
      html += `<article class="tl-card tl-patrol">
        <div class="tl-rail"><span class="tl-node"></span></div>
        <div class="tl-card-main tl-card-row">
          <input type="time" class="tl-time-edit tl-patrol-time" value="${pt.time}"
            onchange="S.patrols[${idx}].time=this.value;renderTable()">
          <div class="tl-patrol-type">
            <span class="tl-patrol-ico">${PATROL_ICON(pt.type)}</span>
            <select onchange="S.patrols[${idx}].type=this.value;renderTable()">${opts}</select>
          </div>
          <input type="text" class="tl-note" value="${pt.note||''}" placeholder="הערה…"
            onchange="S.patrols[${idx}].note=this.value">
          <button class="tl-del" onclick="delPatrol(${idx})" title="מחק">✕</button>
        </div>
      </article>`;
    });

    /* ── כרטיס הפסקה ── */
    html += `<article class="tl-card tl-break">
      <div class="tl-rail"><span class="tl-node"></span></div>
      <div class="tl-card-main tl-card-row">
        <input type="time" class="tl-time-edit tl-break-time" value="${part.brk||''}"
          placeholder="--:--" onchange="S.parts[${pi}].brk=this.value;renderTable()">
        <span class="tl-tag tl-tag-break">⏸ הפסקה</span>
      </div>
    </article>`;

    /* ── הוספת סיור ── */
    html += `<button class="tl-add" onclick="addPatrol(${pi})">＋ סיור</button>`;

    html += `</div></section>`;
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
