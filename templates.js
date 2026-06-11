/* ══════════════════════════════════
   עזר לרמ"ש · templates.js (תבניות סיור)
   ══════════════════════════════════ */

// ייצור סיורים במרווח קבוע קלאסי
function genFixed(start, end, gap) {
  const list=[]; let cur=t2m(start), en=t2m(end);
  if(en<=cur) en+=1440;
  while(cur<=en) { list.push({time:m2t(cur), type:list.length%2===0?'רגלי':'רכוב'}); cur+=gap; }
  return list;
}

// ייצור סיורים במרווחים משתנים מחזוריים (למשל 25, 30, 40)
function genMixedPattern(start, end, intervals) {
  const list = [];
  let cur = t2m(start), en = t2m(end);
  if (en <= cur) en += 1440;
  
  let count = 0;
  while (cur <= en) {
    list.push({
      time: m2t(cur), 
      type: list.length % 2 === 0 ? 'רגלי' : 'רכוב'
    });
    const currentGap = intervals[count % intervals.length];
    cur += currentGap;
    count++;
  }
  return list;
}

// מאגר התבניות הזמינות במערכת
const TEMPLATES = [
  { id:'t1', name:'כל 25 דקות (מוגבר)',  fn:() => genFixed(S.shiftStart, S.shiftEnd, 25) },
  { id:'t2', name:'כל 30 דקות (סטנדרט)', fn:() => genFixed(S.shiftStart, S.shiftEnd, 30) },
  { id:'t3', name:'כל 35 דקות (רגיל)',    fn:() => genFixed(S.shiftStart, S.shiftEnd, 35) },
  { id:'t4', name:'כל 45 דקות (רגוע)',    fn:() => genFixed(S.shiftStart, S.shiftEnd, 45) },
  { id:'t6', name:'משתנה – מעורב (25, 30, 40 דק\')', fn:() => genMixedPattern(S.shiftStart, S.shiftEnd, [25, 30, 40]) },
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