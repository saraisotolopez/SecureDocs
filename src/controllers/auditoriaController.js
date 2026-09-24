const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');

async function listar(req, res) {
  const [eventos] = await pool.query(
    `SELECT a.id, u.nombre AS usuario, a.recurso, a.accion, a.fecha,
            a.resultado, a.motivo, a.ip, a.ubicacion, a.dispositivo
     FROM auditoria a LEFT JOIN usuario u ON u.id = a.usuario_id
     ORDER BY a.fecha DESC, a.id DESC LIMIT 300`
  );
  await registrarAuditoria(req.usuario.id, 'bitacora', 'READ_LIST', 'PERMITIDO',
    `${eventos.length} evento(s) consultados`, req.entorno);
  return res.json(eventos);
}

module.exports = { listar };
