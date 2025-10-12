// js/discapacidades.js  (FRONTEND – Página)
const el = (id) => document.getElementById(id);
const $tbody = document.querySelector("#tbl tbody");

// Regla: exactamente 2 alfanuméricos (A–Z, 0–9)
const CODIGO2_REGEX = /^[A-Z0-9]{2}$/;

// Normaliza: trim, upper, si es 1 dígito numérico -> padStart(2,'0'), corta a 2
const norm2 = (s) => {
  const t = String(s || "").trim().toUpperCase();
  if (/^[0-9]$/.test(t)) return t.padStart(2, "0"); // '9' -> '09'
  return t.slice(0, 2);
};

// ---------- helpers ----------
async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });

  let data = null;
  try { data = await res.json(); } catch { /* puede no traer json */ }

  if (!res.ok || (data && data.ok === false)) {
    const msg = (data && (data.error || data.message)) || res.statusText || "Error";
    throw new Error(msg);
  }
  return data || {};
}

function tagActivo(v) {
  return `<span class="tag ${v ? "ok" : "off"}">${v ? "Activo" : "Inactivo"}</span>`;
}

function savePrefs() {
  localStorage.setItem("baseURL", el("baseURL").value.trim());
  localStorage.setItem("idEmpresa", el("idEmpresa").value.trim());
  localStorage.setItem("soloActivos", el("soloActivos").value);
}

function loadPrefs() {
  const baseURL = localStorage.getItem("baseURL") || "http://localhost:3800";
  const idEmpresa = localStorage.getItem("idEmpresa") || "1";
  const soloActivos = localStorage.getItem("soloActivos") || "";
  el("baseURL").value = baseURL;
  el("idEmpresa").value = idEmpresa;
  el("soloActivos").value = soloActivos;
  el("baseURLLabel").textContent = baseURL;
}

// ---------- UI builders ----------
function codigoInputHTML(value) {
  const val = norm2(value);
  return `
    <input class="cell-input codigo"
           value="${val.replaceAll('"','&quot;')}"
           maxlength="2"
           pattern="[A-Z0-9]{2}"
           title="2 caracteres alfanuméricos (A–Z, 0–9)" />
  `;
}

function filaHTML(it) {
  return `
  <tr data-id="${it.Id}">
    <td>${it.Id}</td>
    <td>${codigoInputHTML(it.Codigo)}</td>
    <td><input class="cell-input desc" value="${(it.Descripcion || "").replaceAll('"', "&quot;")}" maxlength="100"></td>
    <td data-activo="${it.Activo ? 1 : 0}">${tagActivo(!!it.Activo)}</td>
    <td><input class="cell-input ord" type="number" value="${it.Orden ?? 0}"></td>
    <td class="actions">
      <button class="btn" data-accion="guardar">Guardar</button>
      ${it.Activo
        ? `<button class="btn warn" data-accion="desactivar">Desactivar</button>`
        : `<button class="btn ghost" data-accion="reactivar">Reactivar</button>`
      }
    </td>
  </tr>`;
}

// ---------- acciones ----------
async function listar() {
  try {
    savePrefs();
    const base = el("baseURL").value.trim();
    const idEmpresa = el("idEmpresa").value.trim();
    const soloActivos = el("soloActivos").value;
    const q = (el("q")?.value || "").trim();

    const url = new URL(`${base}/api/discapacidades`);
    url.searchParams.set("idEmpresa", idEmpresa);
    if (soloActivos !== "") url.searchParams.set("soloActivos", soloActivos);
    if (q) url.searchParams.set("q", q);

    const data = await fetchJSON(url.toString());
    const items = data.items || [];
    $tbody.innerHTML =
      items.map(filaHTML).join("") ||
      `<tr><td colspan="6" class="muted">Sin resultados</td></tr>`;
  } catch (err) {
    alert("Error al listar: " + err.message);
  }
}

async function crear() {
  try {
    savePrefs();
    const base = el("baseURL").value.trim();
    const idEmpresa = Number(el("idEmpresa").value.trim());
    const codigo = norm2(el("codigo").value);
    const descripcion = el("descripcion").value.trim();
    const orden = Number(el("orden").value || 0);
    const usuario = el("usuario").value.trim();

    if (!CODIGO2_REGEX.test(codigo)) {
      alert("Código inválido. Debe tener exactamente 2 caracteres alfanuméricos (ej: 09, AA, A1).");
      return;
    }
    if (!usuario) {
      alert("Debes indicar usuario.");
      return;
    }

    // reflejar normalización en el input
    el("codigo").value = codigo;

    const body = { idEmpresa, codigo, descripcion, orden, usuario };
    await fetchJSON(`${base}/api/discapacidades`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    el("descripcion").value = "";
    el("orden").value = "0";
    await listar();
  } catch (err) {
    alert("Error al crear: " + err.message);
  }
}

async function guardar(id, row) {
  try {
    const base = el("baseURL").value.trim();
    const idEmpresa = Number(el("idEmpresa").value.trim());
    const codigo = norm2(row.querySelector("input.codigo").value);
    const descripcion = row.querySelector("input.desc").value.trim();
    const orden = Number(row.querySelector("input.ord").value || 0);
    const activo = row.querySelector('td[data-activo]').dataset.activo === "1";
    const usuario = el("usuario").value.trim() || "system";

    if (!CODIGO2_REGEX.test(codigo)) {
      alert("Código inválido. Debe tener exactamente 2 caracteres alfanuméricos.");
      return;
    }

    const body = { idEmpresa, codigo, descripcion, orden, activo, usuario };
    await fetchJSON(`${base}/api/discapacidades/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
    await listar();
  } catch (err) {
    alert("Error al guardar: " + err.message);
  }
}

async function desactivar(id) {
  try {
    const base = el("baseURL").value.trim();
    const idEmpresa = Number(el("idEmpresa").value.trim());
    const usuario = el("usuario").value.trim() || "system";

    const url = new URL(`${base}/api/discapacidades/${id}`);
    url.searchParams.set("idEmpresa", idEmpresa);
    url.searchParams.set("usuario", usuario);

    await fetchJSON(url.toString(), { method: "DELETE" });
    await listar();
  } catch (err) {
    alert("Error al desactivar: " + err.message);
  }
}

async function reactivar(id) {
  try {
    const base = el("baseURL").value.trim();
    const idEmpresa = Number(el("idEmpresa").value.trim());
    const usuario = el("usuario").value.trim() || "system";

    const url = new URL(`${base}/api/discapacidades/${id}/reactivar`);
    url.searchParams.set("idEmpresa", idEmpresa);
    url.searchParams.set("usuario", usuario);

    await fetchJSON(url.toString(), { method: "PATCH" });
    await listar();
  } catch (err) {
    alert("Error al reactivar: " + err.message);
  }
}

// ---------- wiring ----------
function wire() {
  el("btnListar").addEventListener("click", listar);
  el("btnCrear").addEventListener("click", crear);

  $tbody.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-accion]");
    if (!btn) return;
    const accion = btn.dataset.accion;
    const row = btn.closest("tr");
    const id = row.dataset.id;

    if (accion === "guardar") guardar(id, row);
    if (accion === "desactivar") desactivar(id);
    if (accion === "reactivar") reactivar(id);
  });

  // Refresca label de baseURL
  el("baseURL").addEventListener("input", () => {
    el("baseURLLabel").textContent = el("baseURL").value.trim();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadPrefs();
  wire();
  listar();
});
