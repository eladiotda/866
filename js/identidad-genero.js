const $ = (id) => document.getElementById(id);
const state = { baseURL: localStorage.getItem('apiBaseURL') || 'http://localhost:3800' };

function syncBaseURLLabel(){
  $('baseURLLabel').textContent = state.baseURL + '/api/identidades-genero';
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
  const idEmpresa = Number($('idEmpresa').value || 0);
  const soloActivos = $('soloActivos').value;
  const q = $('q').value.trim();
  if(!idEmpresa){ alert('Debes indicar idEmpresa'); return; }

  const p = new URLSearchParams({ idEmpresa, page:1, pageSize:200 });
  if(soloActivos !== '') p.append('soloActivos', soloActivos);
  if(q) p.append('q', q);

  const url = `${state.baseURL}/api/identidades-genero?${p.toString()}`;
  const res = await fetch(url);
  const js  = await res.json();
  if(!js.ok){ alert(js.error||'Error'); return; }
  renderTabla(js.items || []);
}

async function crear(){
  const body = {
    idEmpresa: Number($('idEmpresa').value || 0),
    codigo: String(($('codigo').value||'').trim()).toUpperCase(),
    descripcion: ($('descripcion').value||'').trim(),
    orden: Number($('orden').value || 0),
    usuario: ($('usuario').value||'').trim()
  };
  if(!body.idEmpresa || body.codigo.length!==2 || !body.descripcion){ alert('idEmpresa, código(2) y descripción'); return; }

  const url = `${state.baseURL}/api/identidades-genero`;
  const res = await fetch(url,{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
  const js = await res.json();
  if(!js.ok){ alert(js.error||'Error al crear'); return; }

  $('codigo').value=''; $('descripcion').value=''; $('orden').value='0';
  listar();
}

function renderTabla(rows){
  const tbody = $('tbl').querySelector('tbody'); tbody.innerHTML='';
  for(const r of rows){
    const tr = document.createElement('tr');

    const tdId = document.createElement('td'); tdId.textContent=r.Id||r.id; tr.appendChild(tdId);

    const tdCod = document.createElement('td');
    tdCod.innerHTML = `<input class="cell-input" maxlength="2" value="${r.Codigo||r.codigo}" />`; tr.appendChild(tdCod);

    const tdDesc = document.createElement('td');
    tdDesc.innerHTML = `<input class="cell-input" maxlength="120" value="${r.Descripcion||r.descripcion}" />`; tr.appendChild(tdDesc);

    const tdAct = document.createElement('td');
    const activo = (r.Activo ?? r.activo) ? true : false;
    tdAct.innerHTML = activo ? '<span class="tag ok">Activo</span>' : '<span class="tag off">Inactivo</span>';
    tr.appendChild(tdAct);

    const tdOrd = document.createElement('td');
    tdOrd.innerHTML = `<input class="cell-input" type="number" value="${r.Orden ?? r.orden ?? 0}" />`; tr.appendChild(tdOrd);

    const tdAcc = document.createElement('td');
    const btnSave = document.createElement('button');
    btnSave.className='btn ghost'; btnSave.textContent='Guardar';
    btnSave.onclick = async ()=>{
      const url = `${state.baseURL}/api/identidades-genero/${r.Id||r.id}`;
      const payload = {
        idEmpresa: r.IdEmpresa||r.idEmpresa,
        codigo: tdCod.querySelector('input').value.trim().toUpperCase(),
        descripcion: tdDesc.querySelector('input').value.trim(),
        orden: Number(tdOrd.querySelector('input').value||0),
        activo: activo,
        usuario: ($('usuario').value||'').trim() || r.Usuario || null
      };
      const res = await fetch(url,{ method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
      const js = await res.json();
      if(!js.ok){ alert(js.error||'Error al actualizar'); return; }
      listar();
    };

    const btnToggle = document.createElement('button');
    btnToggle.className = activo ? 'btn warn' : 'btn';
    btnToggle.textContent = activo ? 'Desactivar' : 'Reactivar';
    btnToggle.onclick = async ()=>{
      if(activo){
        const url = `${state.baseURL}/api/identidades-genero/${r.Id||r.id}?idEmpresa=${r.IdEmpresa||r.idEmpresa}&usuario=${encodeURIComponent(($('usuario').value||'').trim())}`;
        const res = await fetch(url,{ method:'DELETE' });
        const js = await res.json();
        if(!js.ok){ alert(js.error||'Error al desactivar'); return; }
      }else{
        const url = `${state.baseURL}/api/identidades-genero/${r.Id||r.id}/reactivar?idEmpresa=${r.IdEmpresa||r.idEmpresa}&usuario=${encodeURIComponent(($('usuario').value||'').trim())}`;
        const res = await fetch(url,{ method:'PATCH' });
        const js = await res.json();
        if(!js.ok){ alert(js.error||'Error al reactivar'); return; }
      }
      listar();
    };

    const box = document.createElement('div'); box.className='actions';
    box.appendChild(btnSave); box.appendChild(btnToggle);
    tdAcc.appendChild(box); tr.appendChild(tdAcc);

    tbody.appendChild(tr);
  }
}

listar(); // auto-carga
