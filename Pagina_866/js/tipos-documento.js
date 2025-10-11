// ====== Helpers/Config ======
const qs = (s, root = document) => root.querySelector(s);
const baseURLInput = qs('#baseURL');
const baseURLLabel = qs('#baseURLLabel');
const idEmpresaInput = qs('#idEmpresa');

baseURLInput.value = localStorage.getItem('api_base') || 'http://localhost:3800';
baseURLLabel.textContent = baseURLInput.value;
baseURLInput.addEventListener('change', () => {
  const v = baseURLInput.value.trim();
  localStorage.setItem('api_base', v);
  baseURLLabel.textContent = v;
});

const state = { data: [] };

function url(p) {
  const base = (baseURLInput.value || '').replace(/\/$/, '');
  return base + p;
}

function rowHTML(r) {
  const active = r.Activo === 1 || r.Activo === true;
  return `
<tr data-id="${r.IdTipoDocumento}">
  <td>${r.IdTipoDocumento}</td>
  <td><input value="${r.Codigo || ''}" maxlength="10" class="cell-input" data-field="Codigo"/></td>
  <td><input value="${r.Descripcion || ''}" maxlength="120" class="cell-input" data-field="Descripcion"/></td>
  <td>${active ? '<span class="tag ok">Activo</span>' : '<span class="tag off">Inactivo</span>'}</td>
  <td><input value="${r.Orden ?? 0}" type="number" class="cell-input" data-field="Orden"/></td>
  <td class="actions">
    <button class="btn ghost" data-act="save">Guardar</button>
    ${active ? '<button class="btn warn" data-act="off">Desactivar</button>' : '<button class="btn" data-act="on">Reactivar</button>'}
  </td>
</tr>`;
}

// ====== Listar (con filtro de activos/todos) ======
async function listar() {
  try {
    const idEmpresa = Number(idEmpresaInput.value);
    const filtro = qs('#soloActivos').value; // puede ser '', '1' o '0'
    const param = filtro !== '' ? `&soloActivos=${filtro}` : '';
    const res = await fetch(url(`/api/tipos-documento?idEmpresa=${idEmpresa}${param}`));
    const json = await res.json();

    state.data = json.data || [];
    const tbody = qs('#tbl tbody');
    tbody.innerHTML = state.data.map(rowHTML).join('');
  } catch (err) {
    console.error('Error al listar:', err);
    alert('No se pudo cargar la lista de documentos');
  }
}


// ====== Listar solo activos (endpoint dedicado) ======
async function listarActivos() {
  try {
    const idEmpresa = Number(idEmpresaInput.value);
    const res = await fetch(url(`/api/tipos-documento/activos?idEmpresa=${idEmpresa}`));
    const json = await res.json();
    state.data = json.data || [];
    qs('#tbl tbody').innerHTML = state.data.map(rowHTML).join('');
  } catch (err) {
    alert('Error al listar activos');
    console.error(err);
  }
}

// ====== Crear ======
async function crear() {
  try {
    const body = {
      idEmpresa: Number(idEmpresaInput.value),
      codigo: qs('#codigo').value.trim(),
      descripcion: qs('#descripcion').value.trim(),
      orden: Number(qs('#orden').value || 0),
      usuario: qs('#usuario').value.trim() || null
    };
    const res = await fetch(url('/api/tipos-documento'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const json = await res.json();
    if (!res.ok) { alert(json.error || 'Error al crear'); return; }
    await listar();
    ['codigo', 'descripcion', 'orden'].forEach(id => qs('#' + id).value = id === 'orden' ? 0 : '');
  } catch (err) {
    alert('Error al crear');
    console.error(err);
  }
}

// ====== Guardar (PUT) ======
async function guardar(id) {
  try {
    const tr = qs(`tr[data-id="${id}"]`);
    const payload = {
      idEmpresa: Number(idEmpresaInput.value),
      codigo: qs('[data-field="Codigo"]', tr).value.trim(),
      descripcion: qs('[data-field="Descripcion"]', tr).value.trim(),
      orden: Number(qs('[data-field="Orden"]', tr).value || 0),
      usuario: qs('#usuario').value.trim() || null
    };
    const res = await fetch(url(`/api/tipos-documento/${id}`), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok) { alert(json.error || 'Error al actualizar'); return; }
    await listar();
  } catch (err) {
    alert('Error al actualizar');
    console.error(err);
  }
}

// ====== Desactivar (DELETE) ======
async function desactivar(id) {
  try {
    const payload = { idEmpresa: Number(idEmpresaInput.value), usuario: qs('#usuario').value.trim() || null };
    const res = await fetch(url(`/api/tipos-documento/${id}`), {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok) { alert(json.error || 'No se pudo desactivar'); return; }
    await listar();
  } catch (err) {
    alert('Error al desactivar');
    console.error(err);
  }
}

// ====== Reactivar (PATCH) ======
async function reactivar(id) {
  try {
    const payload = { idEmpresa: Number(idEmpresaInput.value), usuario: qs('#usuario').value.trim() || null };
    const res = await fetch(url(`/api/tipos-documento/${id}/reactivar`), {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok) { alert(json.error || 'No se pudo reactivar'); return; }
    await listar();
  } catch (err) {
    alert('Error al reactivar');
    console.error(err);
  }
}

// ====== Eventos ======
qs('#btnListar')?.addEventListener('click', listar);
qs('#btnCrear')?.addEventListener('click', crear);

// Solo agregar si existe en el DOM
const btnActivosEl = qs('#btnActivos');
if (btnActivosEl) btnActivosEl.addEventListener('click', listarActivos);

// Delegación para los botones de la tabla (Guardar / Desactivar / Reactivar)
qs('#tbl')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button'); if (!btn) return;
  const tr = e.target.closest('tr'); const id = tr?.dataset?.id;
  if (!id) return;
  if (btn.dataset.act === 'save') guardar(id);
  if (btn.dataset.act === 'off') desactivar(id);
  if (btn.dataset.act === 'on') reactivar(id);
});

// Auto-cargar
listar();

