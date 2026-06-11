/* ══════════════════════════════════
   auto-assign.js — שיבוץ אוטומטי
   ══════════════════════════════════ */

function openAutoAssign() {
  const modal     = document.getElementById('auto-assign-modal');
  const inputsDiv = document.getElementById('auto-guard-inputs');
  const hint      = document.getElementById('auto-hint');



  // שלוף שמות קיימים אם כבר מולאו
  const pos0 = S.positions[0], pos1 = S.positions[1];
  const existingA = pos0 ? S.parts.map(p => p.assigns[pos0.id]||'').find(Boolean)||'' : '';
  const existingB = pos1 ? S.parts.map(p => p.assigns[pos1.id]||'').find(Boolean)||'' : '';

  inputsDiv.innerHTML = `
    <div class="auto-guards-grid">
      <div class="auto-guard-card auto-guard-a">
        <div class="auto-guard-card-header">
          <span class="auto-guard-badge badge-a">מאבטח א׳</span>
        </div>
        <input type="text" class="auto-input auto-quick-input"
          id="aq-guard-a" value="${existingA}" placeholder="שם המאבטח הראשון...">
      </div>
      <div class="auto-guard-card auto-guard-b">
        <div class="auto-guard-card-header">
          <span class="auto-guard-badge badge-b">מאבטח ב׳</span>
        </div>
        <input type="text" class="auto-input auto-quick-input"
          id="aq-guard-b" value="${existingB}" placeholder="שם המאבטח השני...">
      </div>
    </div>
    <div class="auto-assign-preview" id="auto-preview"></div>`;

  inputsDiv.querySelectorAll('.auto-quick-input').forEach(inp => {
    inp.addEventListener('input', updateAutoPreview);
  });

  hint.innerHTML = `<span class="hint-icon">💡</span> בכל חלק המאבטחים מתחלפים בין העמדות`;
  updateAutoPreview();
  modal.style.display = 'flex';
}

function getAutoGuards() {
  const elA = document.getElementById('aq-guard-a');
  const elB = document.getElementById('aq-guard-b');
  return {
    nameA: elA ? elA.value.trim() : '',
    nameB: elB ? elB.value.trim() : '',
  };
}

function updateAutoPreview() {
  const { nameA, nameB } = getAutoGuards();
  const preview = document.getElementById('auto-preview');
  if(!preview) return;

  if(!nameA && !nameB) { preview.innerHTML = ''; return; }

  const posThs = S.positions.map(p => `<th>${p.lbl}</th>`).join('');

  const rows = S.parts.map((part, pi) => {
    // חלק זוגי (0,2,4): עמדה ראשונה=א', שנייה=ב'
    // חלק אי-זוגי (1,3,5): עמדה ראשונה=ב', שנייה=א'
    const posCells = S.positions.map((pos, posIdx) => {
      const isA = (pi + posIdx) % 2 === 0;
      const name = isA ? (nameA || '—') : (nameB || '—');
      return `<td class="${isA ? 'prev-name-a' : 'prev-name-b'}">${name}</td>`;
    }).join('');

    return `<tr>
      <td class="prev-part">${part.name}</td>
      <td class="prev-time">${part.start}–${part.end}</td>
      ${posCells}
    </tr>`;
  }).join('');

  preview.innerHTML = `
    <div class="prev-title">תצוגה מקדימה:</div>
    <table class="prev-table">
      <thead><tr><th>חלק</th><th>שעות</th>${posThs}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="prev-legend">
      <span class="legend-a">■ ${nameA || 'מאבטח א׳'}</span>
      <span class="legend-b">■ ${nameB || 'מאבטח ב׳'}</span>
    </div>`;
}

function applyAutoAssign() {
  const { nameA, nameB } = getAutoGuards();

  if(!nameA && !nameB) {
    toast('⚠️ יש להזין לפחות שם מאבטח אחד');
    return;
  }

  S.parts.forEach((part, pi) => {
    S.positions.forEach((pos, posIdx) => {
      const isA = (pi + posIdx) % 2 === 0;
      const name = isA ? nameA : nameB;
      if(name) part.assigns[pos.id] = name;
    });
  });

  closeAutoModal();
  renderTable();
  toast(`✅ שובצו: ${[nameA, nameB].filter(Boolean).join(' ו')} — חילוף בין עמדות`);
}

function closeAutoModal() {
  document.getElementById('auto-assign-modal').style.display = 'none';
}