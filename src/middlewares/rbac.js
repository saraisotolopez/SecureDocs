const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');

function rbac(permisoRequerido) {
  return async (req, res, next) => {
    try {
      const [rows] = await pool.query(
        `SELECT 1 FROM rol_permiso rp
         JOIN permiso p ON p.id = rp.permiso_id
         WHERE rp.rol_id = ? AND p.nombre = ? LIMIT 1`,
        [req.usuario.rol_id, permisoRequerido]
      );

      if (rows.length === 0) {
        const motivo = `El rol ${req.usuario.rol} no tiene el permiso ${permisoRequerido} (RBAC)`;
        await registrarAuditoria(req.usuario.id, req.originalUrl, permisoRequerido,
          'DENEGADO', motivo, req.entorno);
        return res.status(403).json({ error: motivo });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { rbac };
