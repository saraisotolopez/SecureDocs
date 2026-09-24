const pool = require('../config/db');
const { evaluarPoliticas } = require('../utils/policyEngine');
const { registrarAuditoria } = require('../utils/auditoria');

async function listar(req, res) {
  const [filas] = await pool.query(
    `SELECT d.*, dep.nombre AS departamento, u.nombre AS propietario
     FROM documento d
     JOIN departamento dep ON dep.id = d.departamento_id
     JOIN usuario u ON u.id = d.propietario_id
     ORDER BY d.fecha_creacion DESC, d.id DESC`
  );
  const visibles = filas.filter((documento) => evaluarPoliticas({
    usuario: req.usuario, documento, entorno: req.entorno, accion: 'READ',
  }).permitido);
  await registrarAuditoria(req.usuario.id, 'expedientes', 'READ_LIST', 'PERMITIDO',
    `${visibles.length} expediente(s) visibles de ${filas.length}`, req.entorno);
  return res.json(visibles);
}

async function obtener(req, res) {
  const documento = await buscarDocumento(req.params.id);
  if (!documento) {
    await denegar(req, `expediente-${req.params.id}`, 'READ', 'El expediente no existe');
    return res.status(404).json({ error: 'No se encontró ese expediente.' });
  }
  const decision = evaluarPoliticas({ usuario: req.usuario, documento, entorno: req.entorno, accion: 'READ' });
  await registrarAuditoria(req.usuario.id, `expediente-${documento.id}`, 'READ',
    decision.permitido ? 'PERMITIDO' : 'DENEGADO', decision.motivo || 'Políticas ABAC satisfechas', req.entorno);
  if (!decision.permitido) return res.status(403).json({ error: decision.motivo });
  return res.json(documento);
}

async function crear(req, res) {
  const body = req.body || {};
  const titulo = String(body.titulo || '').trim();
  const nivel = Number(body.nivel_confidencialidad);
  if (!titulo || titulo.length > 160 || !Number.isInteger(nivel) || nivel < 1 || nivel > 5) {
    return res.status(400).json({ error: 'Indica un título y un nivel de confidencialidad del 1 al 5.' });
  }

  // Solo ADMINISTRADOR y GERENTE pueden elegir el departamento del documento;
  // el resto de roles siempre crea en su propio departamento (evita saltarse la Política 1).
  const puedeElegirDepartamento = ['ADMINISTRADOR', 'GERENTE'].includes(req.usuario.rol);
  const departamentoSolicitado = Number(body.departamento_id);
  const departamentoId = puedeElegirDepartamento && Number.isInteger(departamentoSolicitado) && departamentoSolicitado > 0
    ? departamentoSolicitado
    : req.usuario.departamento_id;

  const documentoNuevo = {
    propietario_id: req.usuario.id,
    departamento_id: departamentoId,
    nivel_confidencialidad: nivel,
    estado: 'BORRADOR',
    pais: String(body.pais || req.usuario.pais).trim().toUpperCase(),
  };
  const decision = evaluarPoliticas({ usuario: req.usuario, documento: documentoNuevo,
    entorno: req.entorno, accion: 'CREATE' });
  if (!decision.permitido) {
    await registrarAuditoria(req.usuario.id, 'expediente:nuevo', 'CREATE', 'DENEGADO', decision.motivo, req.entorno);
    return res.status(403).json({ error: decision.motivo });
  }
  const [resultado] = await pool.query(
    `INSERT INTO documento
     (titulo, descripcion, propietario_id, departamento_id, nivel_confidencialidad, estado, pais)
     VALUES (?, ?, ?, ?, ?, 'BORRADOR', ?)`,
    [titulo, String(body.descripcion || '').trim(), req.usuario.id,
      departamentoId, nivel, documentoNuevo.pais]
  );
  await registrarAuditoria(req.usuario.id, `expediente-${resultado.insertId}`, 'CREATE',
    'PERMITIDO', 'Borrador creado por su propietario', req.entorno);
  return res.status(201).json({ id: resultado.insertId, mensaje: 'Borrador creado.' });
}

const ESTADOS_VALIDOS = ['BORRADOR', 'PENDIENTE', 'APROBADO', 'PUBLICADO', 'RECHAZADO'];

async function modificar(req, res) {
  const body = req.body || {};
  const documento = await buscarDocumento(req.params.id);
  if (!documento) {
    await denegar(req, `expediente-${req.params.id}`, 'UPDATE', 'El expediente no existe');
    return res.status(404).json({ error: 'No se encontró ese expediente.' });
  }
  const decision = evaluarPoliticas({ usuario: req.usuario, documento, entorno: req.entorno, accion: 'UPDATE' });
  await registrarAuditoria(req.usuario.id, `expediente-${documento.id}`, 'UPDATE',
    decision.permitido ? 'PERMITIDO' : 'DENEGADO', decision.motivo || 'Políticas ABAC satisfechas', req.entorno);
  if (!decision.permitido) return res.status(403).json({ error: decision.motivo });

  const titulo = body.titulo === undefined ? documento.titulo : String(body.titulo).trim();
  const descripcion = body.descripcion === undefined ? documento.descripcion : String(body.descripcion).trim();
  if (!titulo || titulo.length > 160) return res.status(400).json({ error: 'El título debe tener entre 1 y 160 caracteres.' });

  let estado = documento.estado;
  if (body.estado !== undefined) {
    if (!ESTADOS_VALIDOS.includes(body.estado)) {
      return res.status(400).json({ error: `El estado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.` });
    }
    estado = body.estado;
  }

  // El cliente no puede cambiar propietario, nivel, departamento o país por esta ruta.
  await pool.query('UPDATE documento SET titulo = ?, descripcion = ?, estado = ? WHERE id = ?',
    [titulo, descripcion, estado, documento.id]);
  return res.json({ mensaje: 'Expediente actualizado.' });
}

async function eliminar(req, res) {
  const documento = await buscarDocumento(req.params.id);
  if (!documento) {
    await denegar(req, `expediente-${req.params.id}`, 'DELETE', 'El expediente no existe');
    return res.status(404).json({ error: 'No se encontró ese expediente.' });
  }
  const decision = evaluarPoliticas({ usuario: req.usuario, documento, entorno: req.entorno, accion: 'DELETE' });
  if (!decision.permitido) {
    await registrarAuditoria(req.usuario.id, `expediente-${documento.id}`, 'DELETE', 'DENEGADO', decision.motivo, req.entorno);
    return res.status(403).json({ error: decision.motivo });
  }
  await pool.query('DELETE FROM documento WHERE id = ?', [documento.id]);
  await registrarAuditoria(req.usuario.id, `expediente-${documento.id}`, 'DELETE', 'PERMITIDO',
    'Expediente eliminado', req.entorno);
  return res.json({ mensaje: 'Expediente eliminado.' });
}

async function aprobar(req, res) {
  const documento = await buscarDocumento(req.params.id);
  if (!documento) {
    await denegar(req, `expediente-${req.params.id}`, 'APPROVE', 'El expediente no existe');
    return res.status(404).json({ error: 'No se encontró ese expediente.' });
  }
  const decision = evaluarPoliticas({ usuario: req.usuario, documento, entorno: req.entorno, accion: 'APPROVE' });
  if (!decision.permitido) {
    await registrarAuditoria(req.usuario.id, `expediente-${documento.id}`, 'APPROVE', 'DENEGADO', decision.motivo, req.entorno);
    return res.status(403).json({ error: decision.motivo });
  }
  if (documento.estado !== 'PENDIENTE') {
    await denegar(req, `expediente-${documento.id}`, 'APPROVE', 'Solo se aprueban expedientes pendientes');
    return res.status(409).json({ error: 'Solo se pueden aprobar expedientes pendientes.' });
  }
  await pool.query("UPDATE documento SET estado = 'APROBADO' WHERE id = ?", [documento.id]);
  await registrarAuditoria(req.usuario.id, `expediente-${documento.id}`, 'APPROVE', 'PERMITIDO',
    'Expediente aprobado', req.entorno);
  return res.json({ mensaje: 'Expediente aprobado.' });
}

async function buscarDocumento(id) {
  if (!/^\d+$/.test(String(id))) return null;
  const [rows] = await pool.query(
    `SELECT d.*, dep.nombre AS departamento, u.nombre AS propietario
     FROM documento d JOIN departamento dep ON dep.id = d.departamento_id
     JOIN usuario u ON u.id = d.propietario_id WHERE d.id = ?`, [Number(id)]
  );
  return rows[0] || null;
}

function denegar(req, recurso, accion, motivo) {
  return registrarAuditoria(req.usuario.id, recurso, accion, 'DENEGADO', motivo, req.entorno);
}

module.exports = { listar, obtener, crear, modificar, eliminar, aprobar };