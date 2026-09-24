const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');

async function login(req, res) {
  const body = req.body || {};
  const correo = String(body.correo || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!correo || !password) {
    await registrarAuditoria(null, 'auth/login', 'LOGIN', 'DENEGADO', 'Faltan correo o contraseña', req.entorno);
    return res.status(400).json({ error: 'Indica correo y contraseña.' });
  }

  const [rows] = await pool.query(
    `SELECT u.*, r.nombre AS rol FROM usuario u
     JOIN rol r ON r.id = u.rol_id WHERE u.correo = ?`, [correo]
  );
  const usuario = rows[0];

  if (!usuario) {
    await registrarAuditoria(null, 'auth/login', 'LOGIN', 'DENEGADO', 'Correo no registrado', req.entorno);
    return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
  }
  if (usuario.estado !== 'ACTIVO') {
    await registrarAuditoria(usuario.id, 'auth/login', 'LOGIN', 'DENEGADO', 'Cuenta inactiva o suspendida (CUENTA)', req.entorno);
    return res.status(403).json({ error: 'La cuenta está inactiva o suspendida.' });
  }

  const claveValida = await bcrypt.compare(password, usuario.password_hash);
  if (!claveValida) {
    await registrarAuditoria(usuario.id, 'auth/login', 'LOGIN', 'DENEGADO', 'Contraseña incorrecta', req.entorno);
    return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
  }

  const token = jwt.sign({ id: usuario.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    jwtid: randomUUID(),
  });
  await registrarAuditoria(usuario.id, 'auth/login', 'LOGIN', 'PERMITIDO', 'Sesión iniciada', req.entorno);
  return res.json({ token, usuario: resumirUsuario(usuario) });
}

async function perfil(req, res) {
  await registrarAuditoria(req.usuario.id, 'auth/me', 'IDENTIFY', 'PERMITIDO', 'Perfil autenticado consultado', req.entorno);
  return res.json({ usuario: resumirUsuario(req.usuario) });
}

async function logout(req, res) {
  await pool.query('INSERT INTO token_revocado (jti, usuario_id, vence) VALUES (?, ?, ?)',
    [req.tokenId, req.usuario.id, new Date(req.tokenExp * 1000)]);
  await registrarAuditoria(req.usuario.id, 'auth/logout', 'LOGOUT', 'PERMITIDO', 'Token retirado por el cliente', req.entorno);
  return res.json({ mensaje: 'Sesión cerrada y token revocado.' });
}

function resumirUsuario(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol,
    rol_id: usuario.rol_id,
    departamento_id: usuario.departamento_id,
    nivel_seguridad: usuario.nivel_seguridad,
    pais: usuario.pais,
  };
}

module.exports = { login, perfil, logout };
