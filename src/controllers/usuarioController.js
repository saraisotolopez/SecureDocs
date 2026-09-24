const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');

async function listar(req, res) {
  const [usuarios] = await pool.query(
    `SELECT u.id, u.nombre, u.correo, u.rol_id, r.nombre AS rol,
            u.departamento_id, d.nombre AS departamento, u.nivel_seguridad,
            u.pais, u.tipo_contrato, u.estado, u.fecha_creacion
     FROM usuario u JOIN rol r ON r.id = u.rol_id
     JOIN departamento d ON d.id = u.departamento_id
     ORDER BY u.nombre`
  );
  await registrarAuditoria(req.usuario.id, 'personas', 'READ_LIST', 'PERMITIDO',
    `${usuarios.length} cuentas consultadas`, req.entorno);
  return res.json(usuarios);
}

async function listarRoles(req, res) {
  const [roles] = await pool.query('SELECT id, nombre, descripcion FROM rol ORDER BY id');
  await registrarAuditoria(req.usuario.id, 'catalogo-roles', 'READ_LIST', 'PERMITIDO', `${roles.length} roles consultados`, req.entorno);
  return res.json(roles);
}

async function listarDepartamentos(req, res) {
  const [departamentos] = await pool.query('SELECT id, nombre FROM departamento ORDER BY nombre');
  await registrarAuditoria(req.usuario.id, 'catalogo-departamentos', 'READ_LIST', 'PERMITIDO', `${departamentos.length} áreas consultadas`, req.entorno);
  return res.json(departamentos);
}

async function crear(req, res) {
  const { nombre, correo, password, rol_id, departamento_id, nivel_seguridad, pais, tipo_contrato } = req.body || {};
  const correoNormalizado = String(correo || '').trim().toLowerCase();
  const nivel = Number(nivel_seguridad);
  const rol = Number(rol_id);
  const departamento = Number(departamento_id);
  if (!String(nombre || '').trim() || String(nombre).trim().length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado) || String(password || '').length < 10 ||
      !Number.isInteger(rol) || rol < 1 || !Number.isInteger(departamento) || departamento < 1 ||
      !Number.isInteger(nivel) || nivel < 1 || nivel > 5 || !['INTERNO', 'EXTERNO'].includes(tipo_contrato) ||
      !String(pais || 'PERU').trim() || String(pais || 'PERU').trim().length > 50) {
    await registrarAuditoria(req.usuario.id, 'persona:nueva', 'CREATE', 'DENEGADO', 'Datos de cuenta incompletos o inválidos', req.entorno);
    return res.status(400).json({ error: 'Revisa nombre, correo, clave (10 caracteres mínimo), nivel (1–5) y contrato.' });
  }
  const hash = await bcrypt.hash(password, 10);
  const [resultado] = await pool.query(
    `INSERT INTO usuario
     (nombre, correo, password_hash, rol_id, departamento_id, nivel_seguridad, pais, tipo_contrato)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [String(nombre).trim(), correoNormalizado, hash, rol, departamento,
      nivel, String(pais || 'PERU').trim().toUpperCase(), tipo_contrato]
  );
  await registrarAuditoria(req.usuario.id, `persona-${resultado.insertId}`, 'CREATE', 'PERMITIDO',
    'Cuenta creada con asignación inicial de rol', req.entorno);
  return res.status(201).json({ id: resultado.insertId, mensaje: 'Cuenta creada.' });
}

async function actualizar(req, res) {
  const body = req.body || {};
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Identificador de cuenta inválido.' });
  const [filas] = await pool.query('SELECT * FROM usuario WHERE id = ?', [id]);
  const actual = filas[0];
  if (!actual) return res.status(404).json({ error: 'No se encontró esa cuenta.' });

  const nivel = body.nivel_seguridad === undefined ? actual.nivel_seguridad : Number(body.nivel_seguridad);
  const estado = body.estado === undefined ? actual.estado : body.estado;
  const department = body.departamento_id === undefined ? actual.departamento_id : Number(body.departamento_id);
  const name = String(body.nombre ?? actual.nombre).trim();
  const country = String(body.pais ?? actual.pais).trim().toUpperCase();
  const contract = body.tipo_contrato ?? actual.tipo_contrato;
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > 5 || !Number.isInteger(department) || department < 1 ||
      !name || name.length > 100 || !country || country.length > 50 ||
      !['INTERNO', 'EXTERNO'].includes(contract) || !['ACTIVO', 'INACTIVO', 'SUSPENDIDO'].includes(estado)) {
    await registrarAuditoria(req.usuario.id, `persona-${id}`, 'UPDATE', 'DENEGADO', 'Atributos de cuenta inválidos', req.entorno);
    return res.status(400).json({ error: 'Nivel debe ser 1–5 y estado ACTIVO, INACTIVO o SUSPENDIDO.' });
  }
  await pool.query(
    `UPDATE usuario SET nombre = ?, departamento_id = ?, nivel_seguridad = ?,
     pais = ?, tipo_contrato = ?, estado = ? WHERE id = ?`,
    [name, department, nivel, country, contract, estado, id]
  );
  await registrarAuditoria(req.usuario.id, `persona-${id}`, 'UPDATE', 'PERMITIDO',
    'Atributos de cuenta actualizados', req.entorno);
  return res.json({ mensaje: 'Cuenta actualizada.' });
}

async function asignarRol(req, res) {
  const id = Number(req.params.id);
  const rolId = Number(req.body?.rol_id);
  if (!Number.isInteger(id) || id < 1 || !Number.isInteger(rolId) || rolId < 1) {
    return res.status(400).json({ error: 'Indica identificadores de cuenta y rol válidos.' });
  }
  const [usuarios] = await pool.query('SELECT id FROM usuario WHERE id = ?', [id]);
  const [roles] = await pool.query('SELECT id, nombre FROM rol WHERE id = ?', [rolId]);
  if (!usuarios[0] || !roles[0]) return res.status(404).json({ error: 'No se encontró la cuenta o el rol.' });

  await pool.query('UPDATE usuario SET rol_id = ? WHERE id = ?', [rolId, id]);
  await registrarAuditoria(req.usuario.id, `persona-${id}`, 'ASSIGN_ROLE', 'PERMITIDO',
    `Rol asignado: ${roles[0].nombre}`, req.entorno);
  return res.json({ mensaje: `Rol ${roles[0].nombre} asignado.` });
}

module.exports = { listar, listarRoles, listarDepartamentos, crear, actualizar, asignarRol };
