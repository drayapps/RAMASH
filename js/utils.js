/* ══════════════════════════════════
   utils.js — כלי עזר זמן + state
   ══════════════════════════════════ */

/* ── TIME UTILS ── */
const t2m = t => { if(!t) return 0; const [h,m] = t.split(':').map(Number); return h*60+m; };
const m2t = m => { const v=((m%1440)+1440)%1440; return `${String(Math.floor(v/60)).padStart(2,'0')}:${String(v%60).padStart(2,'0')}`; };
const fmtDur = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} שע'`;

/* ── SHIFT DEFAULTS ── */
const SHIFT_CFG = {
  morning: { name:'משמרת בוקר',   start:'07:00', end:'15:00' },
  noon:    { name:'משמרת צהריים', start:'15:00', end:'23:00' },
  night:   { name:'משמרת לילה',   start:'21:30', end:'06:10' },
};

/* ── PATROL TYPES ── */
const PTYPES = ['רגלי','רכוב','מעורב','קבוע'];

/* ── GLOBAL STATE ── */
let S = {
  shiftType:'night', shiftName:'משמרת לילה', shiftStart:'21:30', shiftEnd:'06:10',
  splitN:4,
  positions:[{id:1,lbl:'עמדה 10'},{id:2,lbl:'עמדה 20'}],
  parts:[],
  patrols:[],
  _pid:100,
};
const uid = () => ++S._pid;

/* ── KEY / PART HELPERS ── */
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

/* ── TOAST ── */
function toast(msg, dur=2400) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), dur);
}
