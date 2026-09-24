const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');

async function autenticar(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    await registrarAuditoria(null, req.originalUrl, 'AUTHENTICATE', 'DENEGADO', 'Token Bearer no proporcionado', req.entorno);
    return res.status(401).json({ error: 'Envía un token Bearer para continuar.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.jti || !payload.exp) {
      await registrarAuditoria(Number(payload.id) || null, req.originalUrl, 'AUTHENTICATE', 'DENEGADO', 'Token sin identificador de sesión', req.entorno);
      return res.status(401).json({ error: 'La sesión debe volver a iniciarse.' });
    }
    const [revocados] = await pool.query('SELECT 1 FROM token_revocado WHERE jti = ? AND vence > NOW()', [payload.jti]);
    if (revocados.length) {
      await registrarAuditoria(Number(payload.id) || null, req.originalUrl, 'AUTHENTICATE', 'DENEGADO', 'La sesión ya fue cerrada', req.entorno);
      return res.status(401).json({ error: 'La sesión ya fue cerrada.' });
    }
    const [rows] = await pool.query(
      `SELECT u.*, r.nombre AS rol
       FROM usuario u JOIN rol r ON r.id = u.rol_id WHERE u.id = ?`,
      [payload.id]
    );
    const usuario = rows[0];
    if (!usuario) {
      await registrarAuditoria(null, req.originalUrl, 'AUTHENTICATE', 'DENEGADO', 'La cuenta del token ya no existe', req.entorno);
      return res.status(401).json({ error: 'La cuenta del token ya no existe.' });
    }

    if (usuario.estado !== 'ACTIVO') {
      await registrarAuditoria(usuario.id, req.originalUrl, 'AUTHORIZATION', 'DENEGADO',
        'La cuenta está inactiva o suspendida (CUENTA)', req.entorno);
      return res.status(403).json({ error: 'La cuenta está inactiva o suspendida.' });
    }

    req.usuario = usuario;
    req.tokenId = payload.jti;
    req.tokenExp = payload.exp;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      await registrarAuditoria(null, req.originalUrl, 'AUTHENTICATE', 'DENEGADO', 'Token no válido o expirado', req.entorno);
      return res.status(401).json({ error: 'El token no es válido o ya expiró.' });
    }
    return next(error);
  }
}

module.exports = { autenticar };
