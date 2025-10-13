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

// ---- Helper: fetch con manejo de JSON/204 y fallback opcional ----
async function fetchJSON(input, init = {}, tryFallback = null) {
  try {
    const res = await fetch(input, {
      headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
      ...init
    });

    // 204 No Content
    if (res.status === 204) return { ok: true };

    // Intenta leer JSON; si no hay, devuelve texto
    const ct = res.headers.get('content-type') || '';
    const body = ct.includes('application/json') ? await res.json() : await res.text().catch(() => '');

    if (!res.ok) {
      const err = new Error((body && body.error) || `HTTP ${res.status}`);
      err.status = res.status;
      err.body = body;
      throw err;
    }
    return body ?? {};
  } catch (err) {
    // Si hay fallback definido (p.ej. CORS bloquea PATCH/DELETE), inténtalo
    if (typeof tryFallback === 'function') {
      return tryFallback(err);
    }
    throw err;
  }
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
    const filtro = qs('#soloActivos')?.value ?? ''; // '', '1' o '0'
    const param = filtro !== '' ? `&soloActivos=${encodeURIComponent(filtro)}` : '';
    const res = await fetchJSON(url(`/api/tipos-documento?idEmpresa=${idEmpresa}${param}`), { method: 'GET' });

    // Soporta {data:[...]} o arreglo plano
    state.data = Array.isArray(res) ? res : (res.data || []);
    const tbody = qs('#tbl tbody');
    if (tbody) tbody.innerHTML = state.data.map(rowHTML).join('');
  } catch (err) {
    console.error('Error al listar:', err);
    alert('No se pudo cargar la lista de documentos');
  }
}

// ====== Listar solo activos (endpoint dedicado) ======
async function listarActivos() {
  try {
    const idEmpresa = Number(idEmpresaInput.value);
    const res = await fetchJSON(url(`/api/tipos-documento/activos?idEmpresa=${idEmpresa}`), { method: 'GET' });
    state.data = Array.isArray(res) ? res : (res.data || []);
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
    const res = await fetchJSON(url('/api/tipos-documento'), {
      method: 'POST',
      body: JSON.stringify(body)
    });
    if (res?.ok === false) { alert(res.error || 'Error al crear'); return; }
    await listar();
    ['codigo', 'descripcion', 'orden'].forEach(id => qs('#' + id).value = id === 'orden' ? 0 : '');
  } catch (err) {
    alert(err.body?.error || 'Error al crear');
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
    const res = await fetchJSON(url(`/api/tipos-documento/${id}`), {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    if (res?.ok === false) { alert(res.error || 'Error al actualizar'); return; }
    await listar();
  } catch (err) {
    alert(err.body?.error || 'Error al actualizar');
    console.error(err);
  }
}

// ====== Desactivar (DELETE con fallbacks CORS) ======
async function desactivar(id) {
  const idEmpresa = Number(idEmpresaInput.value);
  const usuario = qs('#usuario').value.trim() || null;

  try {
    // 1) Intento DELETE con body (servidores que lo aceptan)
    await fetchJSON(
      url(`/api/tipos-documento/${id}`),
      { method: 'DELETE', body: JSON.stringify({ idEmpresa, usuario }) },
      // 2) Fallback si CORS/405/415: POST /:id/desactivar
      async () => {
        // 2.a) POST dedicado
        try {
          return await fetchJSON(url(`/api/tipos-documento/${id}/desactivar`), {
            method: 'POST',
            body: JSON.stringify({ idEmpresa, usuario })
          });
        } catch (e2) {
          // 2.b) Último intento: DELETE sin body con querystring
          return await fetchJSON(url(`/api/tipos-documento/${id}?idEmpresa=${idEmpresa}&usuario=${encodeURIComponent(usuario || '')}`), {
            method: 'DELETE'
          });
        }
      }
    );
    await listar();
  } catch (err) {
    alert(err.body?.error || 'Error al desactivar');
    console.error(err);
  }
}

// ====== Reactivar (PATCH con fallbacks CORS) ======
async function reactivar(id) {
  const idEmpresa = Number(idEmpresaInput.value);
  const usuario = qs('#usuario').value.trim() || null;

  try {
    // 1) Intento PATCH (ideal)
    await fetchJSON(
      url(`/api/tipos-documento/${id}/reactivar`),
      { method: 'PATCH', body: JSON.stringify({ idEmpresa, usuario }) },
      // 2) Fallback si CORS/405: POST /:id/reactivar
      async () => {
        // 2.a) POST dedicado
        try {
          return await fetchJSON(url(`/api/tipos-documento/${id}/reactivar`), {
            method: 'POST',
            body: JSON.stringify({ idEmpresa, usuario })
          });
        } catch (e2) {
          // 2.b) Último intento: X-HTTP-Method-Override (servidores que lo soportan)
          return await fetchJSON(url(`/api/tipos-documento/${id}/reactivar`), {
            method: 'POST',
            headers: { 'X-HTTP-Method-Override': 'PATCH' },
            body: JSON.stringify({ idEmpresa, usuario })
          });
        }
      }
    );
    await listar();
  } catch (err) {
    alert(err.body?.error || 'Error al reactivar');
    console.error(err);
  }
}

// ====== Eventos ======
qs('#btnListar')?.addEventListener('click', listar);
qs('#btnCrear')?.addEventListener('click', crear);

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
