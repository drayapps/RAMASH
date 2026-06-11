/* ══════════════════════════════════
   auto-assign.js — שיבוץ אוטומטי
   ══════════════════════════════════ */

function openAutoAssign() {
  const modal    = document.getElementById('auto-assign-modal');
  const inputsDiv = document.getElementById('auto-guard-inputs');
  const hint     = document.getElementById('auto-hint');

  inputsDiv.innerHTML = `
    <div class="auto-quick-section">
      <div class="auto-quick-label">הזן מאבטח לכל עמדה — החלוקה תיעשה לסירוגין לפי חלקי משמרת</div>
      <div class="auto-quick-grid">
        ${S.positions.map(pos => {
          const existing = S.parts.map(p => p.assigns[pos.id]||'').filter(Boolean);
          const defaultVal = existing.length ? existing[0] : '';
          return `<div class="auto-quick-row">
            <div class="auto-pos-badge">${pos.lbl}</div>
            <input type="text" class="auto-input auto-quick-input"
              id="aq-${pos.id}" value="${defaultVal}" placeholder="שם מאבטח...">
          </div>`;
        }).join('')}
      </div>
      <div class="auto-assign-preview" id="auto-preview"></div>
    </div>`;

  inputsDiv.querySelectorAll('.auto-quick-input').forEach(inp => {
    inp.addEventListener('input', updateAutoPreview);
  });

  hint.innerHTML = `<span class="hint-icon">💡</span> ${S.parts.length} חלקים · הסיורים ישויכו אוטומטית לפי החלק שבו הם נמצאים`;
  updateAutoPreview();
  modal.style.display = 'flex';
}

function getAutoNames() {
  return S.positions.map(pos => {
    const el = document.getElementById(`aq-${pos.id}`);
    return el ? el.value.trim() : '';
  });
}

function updateAutoPreview() {
  const names   = getAutoNames();
  const preview = document.getElementById('auto-preview');
  if(!preview) return;

  const filled = names.filter(Boolean);
  if(!filled.length) { preview.innerHTML = ''; return; }

  const rows = S.parts.map((part) => {
    const cells = S.positions.map((pos, posIdx) =>
      `<td>${names[posIdx] || '—'}</td>`
    ).join('');
    return `<tr>
      <td class="prev-part">${part.name}</td>
      <td class="prev-time">${part.start}–${part.end}</td>
      ${cells}
    </tr>`;
  }).join('');

  const posThs = S.positions.map(pos => `<th>${pos.lbl}</th>`).join('');
  preview.innerHTML = `
    <div class="prev-title">תצוגה מקדימה של השיבוץ:</div>
    <table class="prev-table">
      <thead><tr><th>חלק</th><th>שעות</th>${posThs}</tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function applyAutoAssign() {
  const names = getAutoNames();

  S.positions.forEach((pos, posIdx) => {
    const name = names[posIdx] || '';
    S.parts.forEach(part => {
      if(name) part.assigns[pos.id] = name;
    });
  });

  closeAutoModal();
  renderTable();
  toast(`✅ שובצו ${names.filter(Boolean).length} מאבטחים לכל חלקי המשמרת`);
}

function closeAutoModal() {
  document.getElementById('auto-assign-modal').style.display = 'none';
}
