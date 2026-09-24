const state = { token: sessionStorage.getItem('securedocs_token'), user: null, view: 'expedientes', roles: [], timer: null };
const byId = (id) => document.getElementById(id);
const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const roleCan = (role) => state.user?.rol === role;
const hasAnyRole = (...roles) => roles.includes(state.user?.rol);

async function api(path, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}), 'x-dispositivo': byId('device-select')?.value || 'PERSONAL', ...(byId('sim-hour')?.value ? { 'x-hora-simulada': byId('sim-hour').value } : {}) };
  const response = await fetch(path, { ...options, headers: { ...headers, ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) closeSession(false);
    throw new Error(data.error || `Error ${response.status}`);
  }
  return data;
}

function showToast(message, error = false) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.classList.toggle('error', error);
  toast.classList.add('visible');
  clearTimeout(state.timer);
  state.timer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

function showApp() {
  byId('login-view').classList.add('hidden');
  byId('app-view').classList.remove('hidden');
  byId('profile-name').textContent = state.user.nombre;
  byId('profile-role').textContent = state.user.rol.replaceAll('_', ' ');
  byId('avatar').textContent = state.user.nombre.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  byId('people-nav').classList.toggle('hidden', !hasAnyRole('ADMINISTRADOR'));
  byId('audit-nav').classList.toggle('hidden', !hasAnyRole('ADMINISTRADOR', 'GERENTE', 'AUDITOR'));
  navigate('expedientes');
}

async function startSession(token, user) {
  state.token = token;
  state.user = user;
  sessionStorage.setItem('securedocs_token', token);
  showApp();
}

async function closeSession(callServer = true) {
  if (callServer && state.token) {
    try { await api('/auth/logout', { method: 'POST' }); } catch (_) { /* La sesión local se cierra aunque el servidor no responda. */ }
  }
  state.token = null;
  state.user = null;
  sessionStorage.removeItem('securedocs_token');
  byId('app-view').classList.add('hidden');
  byId('login-view').classList.remove('hidden');
  byId('login-password').value = '';
}

async function navigate(view) {
  state.view = view;
  document.querySelectorAll('.sd-tab').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  const names = { expedientes: 'Expedientes', personas: 'Personas', bitacora: 'Bitácora' };
  byId('section-name').textContent = names[view];
  const content = byId('content');
  content.innerHTML = '<div class="sd-empty">Abriendo el archivo…</div>';
  try {
    if (view === 'expedientes') await renderExpedientes();
    if (view === 'personas') await renderPersonas();
    if (view === 'bitacora') await renderBitacora();
  } catch (error) {
    content.innerHTML = `<div class="sd-empty"><strong>No se pudo abrir esta sección</strong>${safe(error.message)}</div>`;
  }
}

function pageTitle(kicker, title, subtitle, action = '') {
  return `<div class="sd-page-head"><div><p class="sd-kicker">${kicker}</p><h1>${title}</h1><p class="sd-subtitle">${subtitle}</p></div>${action ? `<div class="sd-page-actions">${action}</div>` : ''}</div>`;
}

async function renderExpedientes() {
  const docs = await api('/documentos');
  const pending = docs.filter((doc) => doc.estado === 'PENDIENTE').length;
  const confidential = docs.filter((doc) => Number(doc.nivel_confidencialidad) >= 4).length;
  const createAction = hasAnyRole('ADMINISTRADOR', 'GERENTE', 'SUPERVISOR', 'EMPLEADO')
    ? '<button class="sd-btn sd-btn-primary" data-action="new-document">Nuevo expediente</button>' : '';
  const rows = docs.map(documentRow).join('');
  byId('content').innerHTML = `${pageTitle('Archivo de TechCorp', 'Expedientes', 'Cada expediente se filtra según tu rol, tu área, el nivel y el contexto de acceso.', createAction)}
    <div class="sd-metrics"><div class="sd-metric"><span>Visibles para ti</span><strong>${docs.length.toString().padStart(2, '0')}</strong></div><div class="sd-metric"><span>En revisión</span><strong>${pending.toString().padStart(2, '0')}</strong></div><div class="sd-metric"><span>Acceso reforzado</span><strong>${confidential.toString().padStart(2, '0')}</strong></div></div>
    <div id="new-document-slot"></div>
    <section class="sd-card"><div class="sd-card-head"><div><h2>Índice del archivo</h2><p>Los registros que no cumplen las reglas no aparecen aquí.</p></div><div class="sd-filters"><input id="doc-search" class="sd-search" type="search" placeholder="Buscar expediente…" aria-label="Buscar"><select id="doc-state-filter" class="sd-select"><option value="">Todos los estados</option>${['BORRADOR','PENDIENTE','APROBADO','PUBLICADO','RECHAZADO'].map((s) => `<option>${s}</option>`).join('')}</select></div></div>
    <div class="sd-table-wrap"><table><thead><tr><th>Expediente</th><th>Departamento</th><th>Confidencialidad</th><th>Estado</th><th>Responsable</th><th>Acciones</th></tr></thead><tbody id="document-rows">${rows || '<tr><td colspan="6"><div class="sd-empty"><strong>El archivo está en blanco</strong>Crea el primer expediente de tu área.</div></td></tr>'}</tbody></table></div></section>`;
  byId('doc-search').addEventListener('input', filterDocuments);
  byId('doc-state-filter').addEventListener('change', filterDocuments);
}

function documentRow(doc) {
  const actions = [];
  const puedeModificar = ['ADMINISTRADOR', 'GERENTE', 'SUPERVISOR', 'EMPLEADO'].includes(state.user.rol)
    && (hasAnyRole('ADMINISTRADOR', 'GERENTE') || Number(doc.propietario_id) === Number(state.user.id));
  if (hasAnyRole('ADMINISTRADOR', 'GERENTE', 'SUPERVISOR') && doc.estado === 'PENDIENTE') actions.push(`<button class="sd-chip-btn" data-action="approve" data-id="${doc.id}">Aprobar</button>`);
  if (puedeModificar) actions.push(`<button class="sd-chip-btn" data-action="edit" data-id="${doc.id}">Editar</button>`);
  if (hasAnyRole('ADMINISTRADOR', 'GERENTE')) actions.push(`<button class="sd-chip-btn" data-action="delete" data-id="${doc.id}">Quitar</button>`);
  const estadoCelda = puedeModificar
    ? `<select class="sd-inline-select" data-doc-state="${doc.id}" aria-label="Cambiar estado de ${safe(doc.titulo)}">${['BORRADOR','PENDIENTE','APROBADO','PUBLICADO','RECHAZADO'].map((s) => `<option ${s === doc.estado ? 'selected' : ''}>${s}</option>`).join('')}</select>`
    : `<span class="sd-badge sd-badge-${safe(doc.estado.toLowerCase())}">${safe(doc.estado)}</span>`;
  return `<tr class="sd-row" data-search="${safe(`${doc.titulo} ${doc.departamento} ${doc.estado}`.toLowerCase())}" data-state="${safe(doc.estado)}"><td><strong>${safe(doc.titulo)}</strong><small>${safe(doc.descripcion || 'Sin descripción')} — ${safe(doc.pais)}</small></td><td>${safe(doc.departamento)}</td><td><span class="sd-level sd-level-${Number(doc.nivel_confidencialidad)}">Nivel ${Number(doc.nivel_confidencialidad)}</span></td><td>${estadoCelda}</td><td>${safe(doc.propietario)}</td><td><div class="sd-row-actions">${actions.join('') || '<span>—</span>'}</div></td></tr>`;
}

function filterDocuments() {
  const search = byId('doc-search').value.trim().toLowerCase();
  const status = byId('doc-state-filter').value;
  document.querySelectorAll('#document-rows tr[data-search]').forEach((row) => {
    row.classList.toggle('hidden', !row.dataset.search.includes(search) || (status && row.dataset.state !== status));
  });
}

async function showCreateForm() {
  const puedeElegirDepartamento = hasAnyRole('ADMINISTRADOR', 'GERENTE');
  if (!state.departments) state.departments = await api('/usuarios/departamentos');
  const opcionesDepartamento = state.departments
    .map((d) => `<option value="${d.id}" ${Number(d.id) === Number(state.user.departamento_id) ? 'selected' : ''}>${safe(d.nombre)}</option>`)
    .join('');
  const nombreDepartamentoUsuario = state.departments.find((d) => Number(d.id) === Number(state.user.departamento_id))?.nombre || 'Tu área';
  const campoDepartamento = puedeElegirDepartamento
    ? `<div class="sd-field"><label for="doc-department">Departamento</label><select id="doc-department" name="departamento_id">${opcionesDepartamento}</select></div>`
    : `<div class="sd-field"><label for="doc-department">Departamento</label><select id="doc-department" name="departamento_id" disabled><option>${safe(nombreDepartamentoUsuario)}</option></select></div>`;
  byId('new-document-slot').innerHTML = `<form id="new-document-form" class="sd-card sd-form-card"><h2>Nuevo borrador</h2><div class="sd-form-grid"><div class="sd-field"><label for="doc-title">Nombre del expediente</label><input id="doc-title" name="titulo" maxlength="160" required></div><div class="sd-field"><label for="doc-description">Descripción</label><input id="doc-description" name="descripcion" maxlength="800"></div>${campoDepartamento}<div class="sd-field"><label for="doc-level">Confidencialidad</label><select id="doc-level" name="nivel_confidencialidad"><option value="1">Nivel 1 · Público</option><option value="2">Nivel 2 · Interno</option><option value="3">Nivel 3 · Restringido</option><option value="4">Nivel 4 · Confidencial</option><option value="5">Nivel 5 · Reservado</option></select></div><div class="sd-field sd-field-actions"><button class="sd-btn sd-btn-primary" type="submit">Crear borrador</button></div></div><p class="sd-hint">${puedeElegirDepartamento ? 'Puedes crear el borrador en cualquier departamento que administres.' : 'El borrador queda a tu nombre y en tu departamento. El sistema comprobará tu nivel de acceso.'}</p></form>`;
  byId('doc-title').focus();
}

async function renderPersonas() {
  const [people, roles, departments] = await Promise.all([api('/usuarios'), api('/usuarios/roles'), api('/usuarios/departamentos')]);
  state.roles = roles;
  state.departments = departments;
  const rows = people.map((person) => `<tr class="sd-row"><td><strong>${safe(person.nombre)}</strong><small>${safe(person.correo)}</small></td><td><select class="sd-inline-select" data-user-field="departamento_id" data-user-id="${person.id}" aria-label="Área de ${safe(person.nombre)}">${departments.map((department) => `<option value="${department.id}" ${Number(department.id) === Number(person.departamento_id) ? 'selected' : ''}>${safe(department.nombre)}</option>`).join('')}</select></td><td><select class="sd-inline-select" data-user-field="nivel_seguridad" data-user-id="${person.id}" aria-label="Nivel de ${safe(person.nombre)}">${[1,2,3,4,5].map((level) => `<option value="${level}" ${level === Number(person.nivel_seguridad) ? 'selected' : ''}>Nivel ${level}</option>`).join('')}</select></td><td><select class="sd-inline-select" data-user-field="estado" data-user-id="${person.id}" aria-label="Estado de ${safe(person.nombre)}">${['ACTIVO','INACTIVO','SUSPENDIDO'].map((status) => `<option ${status === person.estado ? 'selected' : ''}>${status}</option>`).join('')}</select></td><td><select class="sd-inline-select" data-role-user="${person.id}" aria-label="Rol de ${safe(person.nombre)}">${roles.map((role) => `<option value="${role.id}" ${Number(role.id) === Number(person.rol_id) ? 'selected' : ''}>${safe(role.nombre)}</option>`).join('')}</select></td></tr>`).join('');
  const action = '<button class="sd-btn sd-btn-primary" data-action="new-person">Nueva persona</button>';
  byId('content').innerHTML = `${pageTitle('Administración de acceso', 'Personas', 'La identidad define los atributos; el rol define qué operaciones puede hacer.', action)}<div id="new-person-slot"></div><section class="sd-card"><div class="sd-card-head"><div><h2>Directorio de TechCorp</h2><p>Los atributos se guardan al cambiarlos; el rol exige el permiso ASIGNAR_ROLES.</p></div><span class="sd-badge">${people.length} cuentas</span></div><div class="sd-table-wrap"><table><thead><tr><th>Persona</th><th>Departamento</th><th>Nivel</th><th>Estado</th><th>Rol — se guarda al cambiar</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

function showCreatePersonForm() {
  byId('new-person-slot').innerHTML = `<form id="new-person-form" class="sd-card sd-form-card"><h2>Registrar persona</h2><div class="sd-form-grid"><div class="sd-field"><label>Nombre</label><input name="nombre" required></div><div class="sd-field"><label>Correo</label><input name="correo" type="email" required></div><div class="sd-field"><label>Clave inicial — mínimo 10 caracteres</label><input name="password" type="password" minlength="10" required></div><div class="sd-field"><label>Rol inicial</label><select name="rol_id">${state.roles.map((role) => `<option value="${role.id}">${safe(role.nombre)}</option>`).join('')}</select></div><div class="sd-field"><label>Departamento</label><select name="departamento_id">${state.departments.map((department) => `<option value="${department.id}">${safe(department.nombre)}</option>`).join('')}</select></div><div class="sd-field"><label>Nivel de seguridad</label><select name="nivel_seguridad">${[1,2,3,4,5].map((level) => `<option value="${level}">Nivel ${level}</option>`).join('')}</select></div><div class="sd-field"><label>Tipo de contrato</label><select name="tipo_contrato"><option>INTERNO</option><option>EXTERNO</option></select></div><div class="sd-field"><label>País</label><input name="pais" value="PERU" required></div><div class="sd-field sd-field-actions"><button class="sd-btn sd-btn-primary" type="submit">Crear cuenta</button></div></div><p class="sd-hint">El alta y su rol inicial requieren GESTIONAR_USUARIOS y ASIGNAR_ROLES.</p></form>`;
}

async function renderBitacora() {
  const events = await api('/auditoria');
  const rows = events.map((event) => `<tr class="sd-row"><td><strong>${safe(event.usuario || 'Cuenta desconocida')}</strong><small>${safe(formatDate(event.fecha))}</small></td><td>${safe(event.accion)}</td><td>${safe(event.recurso)}</td><td><span class="sd-badge sd-badge-${safe(event.resultado.toLowerCase())}">${safe(event.resultado)}</span></td><td><span class="sd-reason">${safe(event.motivo)}</span></td><td><small>${safe(event.dispositivo || '—')} — ${safe(event.ubicacion || '—')}</small></td></tr>`).join('');
  byId('content').innerHTML = `${pageTitle('Trazabilidad', 'Bitácora', 'Cada intento registra actor, operación, recurso, decisión y motivo.')}<section class="sd-card"><div class="sd-card-head"><div><h2>Actividad reciente</h2><p>Se muestran los últimos ${Math.min(events.length, 300)} eventos.</p></div><span class="sd-badge">Solo lectura</span></div><div class="sd-table-wrap"><table><thead><tr><th>Quién — cuándo</th><th>Acción</th><th>Recurso</th><th>Decisión</th><th>Motivo</th><th>Contexto</th></tr></thead><tbody>${rows || '<tr><td colspan="6"><div class="sd-empty">Todavía no hay eventos de auditoría.</div></td></tr>'}</tbody></table></div></section>`;
}

function formatDate(value) {
  if (!value) return 'fecha no disponible';
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

byId('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  byId('login-error').textContent = '';
  const form = new FormData(event.currentTarget);
  try {
    const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ correo: form.get('correo'), password: form.get('password') }) });
    await startSession(result.token, result.usuario);
  } catch (error) { byId('login-error').textContent = error.message; }
});

document.querySelectorAll('.sd-tab').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.view)));
byId('logout-button').addEventListener('click', () => closeSession(true));

byId('content').addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  try {
    if (action === 'new-document') return await showCreateForm();
    if (action === 'new-person') return showCreatePersonForm();
    if (action === 'approve') await api(`/documentos/${id}/aprobar`, { method: 'POST', body: '{}' });
    if (action === 'delete') {
      if (!window.confirm('¿Quitar este expediente del archivo?')) return;
      await api(`/documentos/${id}`, { method: 'DELETE' });
    }
    if (action === 'edit') {
      const title = window.prompt('Nuevo título del expediente:');
      if (title === null) return;
      const description = window.prompt('Descripción breve:');
      await api(`/documentos/${id}`, { method: 'PUT', body: JSON.stringify({ titulo: title, descripcion: description ?? '' }) });
    }
    showToast(action === 'approve' ? 'Expediente aprobado.' : action === 'delete' ? 'Expediente retirado.' : 'Expediente actualizado.');
    await renderExpedientes();
  } catch (error) { showToast(error.message, true); }
});

byId('content').addEventListener('submit', async (event) => {
  if (event.target.id === 'new-person-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    const payload = Object.fromEntries(form.entries());
    payload.rol_id = Number(payload.rol_id);
    payload.departamento_id = Number(payload.departamento_id);
    payload.nivel_seguridad = Number(payload.nivel_seguridad);
    try {
      const result = await api('/usuarios', { method: 'POST', body: JSON.stringify(payload) });
      showToast(`Cuenta ${result.id} creada con su rol inicial.`);
      await renderPersonas();
    } catch (error) { showToast(error.message, true); }
    return;
  }
  if (event.target.id !== 'new-document-form') return;
  event.preventDefault();
  const form = new FormData(event.target);
  const departmentField = byId('doc-department');
  const payload = {
    titulo: form.get('titulo'),
    descripcion: form.get('descripcion'),
    nivel_confidencialidad: Number(form.get('nivel_confidencialidad')),
  };
  if (departmentField && !departmentField.disabled) {
    payload.departamento_id = Number(form.get('departamento_id'));
  }
  try {
    await api('/documentos', { method: 'POST', body: JSON.stringify(payload) });
    showToast('Borrador añadido a tu área.');
    await renderExpedientes();
  } catch (error) { showToast(error.message, true); }
});

byId('content').addEventListener('change', async (event) => {
  const select = event.target.closest('[data-role-user]');
  const attribute = event.target.closest('[data-user-field]');
  const docState = event.target.closest('[data-doc-state]');
  if (!select && !attribute && !docState) return;
  try {
    if (select) {
      const result = await api(`/usuarios/${select.dataset.roleUser}/rol`, { method: 'PATCH', body: JSON.stringify({ rol_id: Number(select.value) }) });
      showToast(result.mensaje);
      await renderPersonas();
    } else if (attribute) {
      const key = attribute.dataset.userField;
      const value = ['departamento_id', 'nivel_seguridad'].includes(key) ? Number(attribute.value) : attribute.value;
      const result = await api(`/usuarios/${attribute.dataset.userId}`, { method: 'PUT', body: JSON.stringify({ [key]: value }) });
      showToast(result.mensaje);
      await renderPersonas();
    } else if (docState) {
      const result = await api(`/documentos/${docState.dataset.docState}`, { method: 'PUT', body: JSON.stringify({ estado: docState.value }) });
      showToast(result.mensaje);
      await renderExpedientes();
    }
  } catch (error) {
    showToast(error.message, true);
    if (select || attribute) await renderPersonas();
    if (docState) await renderExpedientes();
  }
});

async function restoreSession() {
  if (!state.token) return;
  try {
    const result = await api('/auth/me');
    state.user = result.usuario;
    showApp();
  } catch (_) { closeSession(false); }
}

restoreSession();