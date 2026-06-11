/* ══════════════════════════════════
   templates.js — תבניות סיורים + buildParts
   ══════════════════════════════════ */

function genFixed(start, end, gap) {
  const list=[]; let cur=t2m(start), en=t2m(end);
  if(en<=cur) en+=1440;
  while(cur<=en) { list.push({time:m2t(cur), type:list.length%2===0?'רגלי':'רכוב'}); cur+=gap; }
  return list;
}

function genMixedPattern(start, end, intervals) {
  const list = [];
  let cur = t2m(start), en = t2m(end);
  if (en <= cur) en += 1440;
  let count = 0;
  while (cur <= en) {
    list.push({ time: m2t(cur), type: list.length % 2 === 0 ? 'רגלי' : 'רכוב' });
    cur += intervals[count % intervals.length];
    count++;
  }
  return list;
}

const TEMPLATES = [
  { id:'t1', name:'כל 25 דקות (מוגבר)',  fn:() => genFixed(S.shiftStart, S.shiftEnd, 25) },
  { id:'t2', name:'כל 30 דקות (סטנדרט)', fn:() => genFixed(S.shiftStart, S.shiftEnd, 30) },
  { id:'t3', name:'כל 35 דקות (רגיל)',    fn:() => genFixed(S.shiftStart, S.shiftEnd, 35) },
  { id:'t4', name:'כל 45 דקות (רגוע)',    fn:() => genFixed(S.shiftStart, S.shiftEnd, 45) },
  { id:'t6', name:"משתנה – מעורב (25, 30, 40 דק')", fn:() => genMixedPattern(S.shiftStart, S.shiftEnd, [25, 30, 40]) },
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
