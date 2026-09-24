const pool = require('../config/db');

async function registrarAuditoria(usuarioId, recurso, accion, resultado, motivo, entorno = {}) {
  try {
    await pool.query(
      `INSERT INTO auditoria
       (usuario_id, recurso, accion, resultado, motivo, ip, ubicacion, dispositivo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        usuarioId || null,
        String(recurso).slice(0, 120),
        String(accion).slice(0, 40),
        resultado,
        String(motivo || '').slice(0, 255),
        entorno.ip || null,
        entorno.ubicacion || null,
        entorno.dispositivo || null,
      ]
    );
  } catch (error) {
    // Mantiene disponible el servicio; informa al operador si la bitácora falla.
    console.error('No se pudo guardar el evento de auditoría:', error.message);
  }
}

module.exports = { registrarAuditoria };
