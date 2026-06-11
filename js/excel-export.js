/* ══════════════════════════════════
   excel-export.js — ייצוא Excel
   ══════════════════════════════════ */

function exportExcel() {
  const date = document.getElementById('f-date').value||'ללא';
  const mgr  = document.getElementById('f-mgr').value||'';
  const rows = [[`עזר לרמ"ש — ${S.shiftName}`],[`תאריך: ${date}   רמ"ש: ${mgr}`],[]];
  rows.push(['תקופה','שעה','סוג',...S.positions.map(p=>p.lbl),'הערה']);

  S.parts.forEach(part => {
    rows.push([part.name, part.start, 'חילוף', ...S.positions.map(pos=>part.assigns[pos.id]||''), '']);
    if(part.brk) rows.push([part.name, part.brk, 'הפסקה', ...S.positions.map(()=>''), '']);
    const mine = S.patrols.filter(pt => {
      if(!pt.time) return false;
      const k=normKey(pt.time), sm=normKey(part.start);
      const em_raw=t2m(part.end); let em=em_raw<=t2m(part.start)?em_raw+1440:em_raw;
      return k>=sm && k<em;
    });
    mine.forEach(pt => rows.push([part.name, pt.time, pt.type, ...S.positions.map(()=>''), pt.note]));
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'שבצ"ק');
  XLSX.writeFile(wb, `שבצק_${date.replace(/\//g,'-')}.xlsx`);
  toast('✅ הקובץ הורד');
}
