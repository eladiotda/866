const $ = (id) => document.getElementById(id);
const state = { baseURL: localStorage.getItem('apiBaseURL') || 'http://localhost:3800' };

function syncBaseURLLabel(){
  $('baseURLLabel').textContent = state.baseURL + '/api/sexos-biologicos';
  $('baseURL').value = state.baseURL;
}
syncBaseURLLabel();

$('baseURL').addEventListener('change', e=>{
  state.baseURL = e.target.value.trim();
  localStorage.setItem('apiBaseURL', state.baseURL);
  syncBaseURLLabel();
});

$('btnListar').addEventListener('click', listar);
$('btnCrear').addEventListener('click', crear);

async function listar(){
  const idEmpresa   = Number($('idEmpresa').value || 0);
  const soloActivos = $('soloActivos').value; // '', '1', '0'
  const q           = $('q').value.trim();
  if(!idEmpresa){ alert('Debes indicar idEmpresa'); return; }

  const p = new URLSearchParams({ idEmpresa, page:1, pageSize:200 });
  if(soloActivos !== '') p.append('soloActivos', soloActivos);
  if(q) p.append('q', q);

  const res = await fetch(`${state.baseURL}/api/sexos-biologicos?${p.toString()}`);
  const js  = await res.json();
  if(!js.ok){ alert(js.error || 'Error'); return; }

  renderTabla(js.items || []);
}

async function crear(){
  const body = {
    idEmpresa:   Number($('idEmpresa').value || 0),
    codigo:      String(($('codigo').value || '').trim()).toUpperCase(),
    descripcion: ($('descripcion').value || '').trim(),
    orden:       Number($('orden').value || 0),
    usuario:     ($('usuario').value || '').trim()
  };
  if(!body.idEmpresa || body.codigo.length!==2 || !body.descripcion){
    alert('idEmpresa, código (2) y descripción son obligatorios'); return;
  }

  const res = await fetch(`${state.baseURL}/api/sexos-biologicos`, {
    method:'POST',
    headers:{ 'Content-Type':'application/json' },
    body: JSON.stringify(body)
  });
  const js = await res.json();
  if(!js.ok){ alert(js.error || 'Error al crear'); return; }

  $('codigo').value=''; $('descripcion').value=''; $('orden').value='0';
  listar();
}

function renderTabla(rows){
  const tbody = $('tbl').querySelector('tbody');
  tbody.innerHTML = '';

  for(const r of rows){
    const tr = document.createElement('tr');

    const tdId = document.createElement('td'); tdId.textContent = r.Id || r.id; tr.appendChild(tdId);

    const tdCodigo = document.createElement('td');
    tdCodigo.innerHTML = `<input class="cell-input" maxlength="2" value="${r.Codigo || r.codigo}" />`;
    tr.appendChild(tdCodigo);

    const tdDesc = document.createElement('td');
    tdDesc.innerHTML = `<input class="cell-input" maxlength="120" value="${r.Descripcion || r.descripcion}" />`;
    tr.appendChild(tdDesc);

    const isActive = (r.Activo ?? r.activo) ? true : false;
    const tdActivo = document.createElement('td');
    tdActivo.innerHTML = isActive ? '<span class="tag ok">Activo</span>' : '<span class="tag off">Inactivo</span>';
    tr.appendChild(tdActivo);

    const tdOrden = document.createElement('td');
    tdOrden.innerHTML = `<input class="cell-input" type="number" value="${r.Orden ?? r.orden ?? 0}" />`;
    tr.appendChild(tdOrden);

    const tdAcc = document.createElement('td');
    const btnSave = document.createElement('button');
    btnSave.className='btn ghost'; btnSave.textContent='Guardar';
    btnSave.onclick = async ()=>{
      const payload = {
        idEmpresa: r.IdEmpresa || r.idEmpresa,
        codigo: tdCodigo.querySelector('input').value.trim().toUpperCase(),
        descripcion: tdDesc.querySelector('input').value.trim(),
        orden: Number(tdOrden.querySelector('input').value || 0),
        activo: isActive,
        usuario: ($('usuario').value || '').trim() || r.Usuario || null
      };
      const res = await fetch(`${state.baseURL}/api/sexos-biologicos/${r.Id || r.id}`, {
        method: 'PUT',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      });
      const js = await res.json();
      if(!js.ok){ alert(js.error || 'Error al actualizar'); return; }
      listar();
    };

    const btnToggle = document.createElement('button');
    btnToggle.className = isActive ? 'btn warn' : 'btn';
    btnToggle.textContent = isActive ? 'Desactivar' : 'Reactivar';
    btnToggle.onclick = async ()=>{
      const id   = r.Id || r.id;
      const emp  = r.IdEmpresa || r.idEmpresa;
      const user = encodeURIComponent(($('usuario').value || '').trim());

      let url, method;
      if(isActive){
        url = `${state.baseURL}/api/sexos-biologicos/${id}?idEmpresa=${emp}&usuario=${user}`;
        method = 'DELETE';
      }else{
        url = `${state.baseURL}/api/sexos-biologicos/${id}/reactivar?idEmpresa=${emp}&usuario=${user}`;
        method = 'PATCH';
      }
      const res = await fetch(url, { method });
      const js = await res.json();
      if(!js.ok){ alert(js.error || 'Error al cambiar estado'); return; }
      listar();
    };

    const actions = document.createElement('div'); actions.className = 'actions';
    actions.appendChild(btnSave); actions.appendChild(btnToggle);
    tdAcc.appendChild(actions);
    tr.appendChild(tdAcc);

    tbody.appendChild(tr);
  }
}

listar(); // auto-carga inicial
