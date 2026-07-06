/* ══════════════════════════════════
   templates.js — תבניות סיורים + buildParts
   ══════════════════════════════════ */

function genFixed(start, end, gap) {
  const list=[]; let cur=t2m(start), en=t2m(end);
  if(en<=cur) en+=1440;
  while(cur<=en) { list.push({time:m2t(cur), type:list.length%2===0?'רגלי':'רכוב'}); cur+=gap; }
  return list;
}

/* ── קצב ממוצע קבוע, שעות אקראיות — שב"ש לא צפוי ──
   base = פער ממוצע בדקות, jitter = סטייה אקראית לכל כיוון */
function genJitter(start, end, base, jitter) {
  const list = [];
  let cur = t2m(start), en = t2m(end);
  if (en <= cur) en += 1440;
  const TYPES = ['רגלי','רכוב','מעורב'];
  // גם הסיור הראשון לא נופל בדיוק על תחילת המשמרת
  cur += 5 + Math.floor(Math.random() * jitter);
  while (cur <= en) {
    list.push({ time: m2t(cur), type: TYPES[list.length % TYPES.length] });
    const gap = base + Math.round((Math.random() * 2 - 1) * jitter);
    cur += Math.max(12, gap);
  }
  return list;
}

/* ── רנדום שביש: פערים אקראיים בין min ל-max דקות ── */
function genRandom(start, end, minGap, maxGap) {
  const list = [];
  let cur = t2m(start), en = t2m(end);
  if (en <= cur) en += 1440;
  const TYPES = ['רגלי','רכוב','מעורב'];
  while (cur <= en) {
    list.push({ time: m2t(cur), type: TYPES[list.length % TYPES.length] });
    // פער רנדומלי + רעש של ±3 דק' לשביש אמיתי
    const gap = Math.round(minGap + Math.random() * (maxGap - minGap))
              + (Math.floor(Math.random() * 7) - 3);
    cur += Math.max(minGap - 3, gap);
  }
  return list;
}

const TEMPLATES = [
  { id:'t2h', name:'2 בשעה · רנדומלי (30–40 דק׳)',    fn:() => genJitter(S.shiftStart, S.shiftEnd, 35, 5) },
  { id:'t4h', name:'4 בשעתיים · שעות אקראיות',        fn:() => genJitter(S.shiftStart, S.shiftEnd, 30, 10) },
  { id:'t3h', name:'3 בשעתיים · שעות אקראיות',        fn:() => genJitter(S.shiftStart, S.shiftEnd, 40, 12) },
  { id:'t6', name:'🎲 רנדום שביש – מוגבר (20–35 דק׳)', fn:() => genRandom(S.shiftStart, S.shiftEnd, 20, 35) },
  { id:'t7', name:'🎲 רנדום שביש – מתון (30–45 דק׳)',  fn:() => genRandom(S.shiftStart, S.shiftEnd, 30, 45) },
  { id:'t8', name:'🎲 רנדום שביש – לילה (40–55 דק׳)',  fn:() => genRandom(S.shiftStart, S.shiftEnd, 40, 55) },
  
];

/* ══ BUILD PARTS ══ */
function buildParts(n) {
  let sm = t2m(S.shiftStart), em = t2m(S.shiftEnd);
  if(em <= sm) em += 1440;
  const slice = Math.floor((em-sm)/n);
  const NAMES = {
    2:['חלק ראשון','חלק שני'],
    3:['חלק ראשון','חלק שני','חלק שלישי'],
    4:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי'],
    5:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי','חלק חמישי'],
    6:['חלק ראשון','חלק שני','חלק שלישי','חלק רביעי','חלק חמישי','חלק שישי'],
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