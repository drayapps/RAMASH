/* ══════════════════════════════════
   init.js — אתחול האפליקציה
   ══════════════════════════════════ */

function init() {
  /* ── סוג משמרת ── */
  document.querySelectorAll('.stype-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.stype-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const c = SHIFT_CFG[b.dataset.type];
    S.shiftType = b.dataset.type; S.shiftName = c.name;
    S.shiftStart = c.start; S.shiftEnd = c.end;
    document.getElementById('cfg-start').value = c.start;
    document.getElementById('cfg-end').value   = c.end;
    document.getElementById('cfg-name').value  = c.name;
    S.patrols = [];
    buildParts(S.splitN); renderTable(); renderSplitHint(S.splitN);
  }));

  /* ── שעות ושם משמרת ── */
  ['cfg-start','cfg-end'].forEach(id => document.getElementById(id).addEventListener('change', () => {
    S.shiftStart = document.getElementById('cfg-start').value;
    S.shiftEnd   = document.getElementById('cfg-end').value;
    buildParts(S.splitN); renderTable(); renderSplitHint(S.splitN);
  }));
  document.getElementById('cfg-name').addEventListener('change', e => { S.shiftName = e.target.value; });

  /* ── חלוקת משמרת ── */
  document.querySelectorAll('.split-btn').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.split-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const n = parseInt(b.dataset.n);
    buildParts(n); renderTable(); renderSplitHint(n);
  }));

  /* ── הוספת עמדה ── */
  document.getElementById('add-pos-btn').addEventListener('click', () => {
    S.positions.push({id:uid(), lbl:`עמדה ${(S.positions.length+1)*10}`});
    renderPositions(); renderTable();
  });

  /* ── תבנית סיורים ── */
  const sel = document.getElementById('tmpl-select');
  sel.innerHTML = TEMPLATES.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
  document.getElementById('btn-apply-tmpl').addEventListener('click', () => applyTemplate(sel.value));

  /* ── כפתורי פעולה ── */
  document.getElementById('btn-excel').addEventListener('click', exportExcel);
  document.getElementById('btn-pdf').addEventListener('click', exportPDF);
  document.getElementById('btn-wa').addEventListener('click', exportWhatsApp);

  /* ── שיבוץ אוטומטי ── */
  document.getElementById('btn-auto-assign').addEventListener('click', openAutoAssign);
  document.getElementById('modal-close').addEventListener('click', closeAutoModal);
  document.getElementById('modal-cancel').addEventListener('click', closeAutoModal);
  document.getElementById('modal-apply').addEventListener('click', applyAutoAssign);
  document.getElementById('auto-assign-modal').addEventListener('click', e => {
    if(e.target === document.getElementById('auto-assign-modal')) closeAutoModal();
  });

  /* ── איפוס ── */
  document.getElementById('btn-reset').addEventListener('click', () => {
    if(!confirm('לאפס הכל?')) return;
    document.getElementById('f-date').value = '';
    document.getElementById('f-mgr').value  = '';
    S.patrols = [];
    S.shiftType = 'night'; S.shiftName = 'משמרת לילה';
    S.shiftStart = '21:30'; S.shiftEnd = '06:10';
    document.getElementById('cfg-start').value = '21:30';
    document.getElementById('cfg-end').value   = '06:10';
    document.getElementById('cfg-name').value  = 'משמרת לילה';
    document.querySelectorAll('.stype-btn').forEach(x => x.classList.remove('active'));
    document.querySelector('.stype-btn[data-type="night"]').classList.add('active');
    document.querySelectorAll('.split-btn').forEach(x => x.classList.remove('active'));
    document.querySelector('.split-btn[data-n="4"]').classList.add('active');
    buildParts(4); renderTable(); renderSplitHint(4);
    toast('🔄 אופס');
  });

  /* ── הפעלה ראשונית ── */
  buildParts(4); renderPositions(); renderTable(); renderSplitHint(4);
}

init();
