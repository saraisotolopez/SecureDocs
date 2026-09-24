-- SecureDocs: modelo de expedientes para TechCorp S.A.
-- Compatible con MySQL 8 / MariaDB 10.4+. Ejecutar una vez en una instancia local.
CREATE DATABASE IF NOT EXISTS securedocs_lab
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE securedocs_lab;

CREATE TABLE departamento (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE rol (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE,
  descripcion VARCHAR(180) NOT NULL
);

CREATE TABLE permiso (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL UNIQUE,
  descripcion VARCHAR(180) NOT NULL
);

CREATE TABLE rol_permiso (
  rol_id INT NOT NULL,
  permiso_id INT NOT NULL,
  PRIMARY KEY (rol_id, permiso_id),
  FOREIGN KEY (rol_id) REFERENCES rol(id) ON DELETE CASCADE,
  FOREIGN KEY (permiso_id) REFERENCES permiso(id) ON DELETE CASCADE
);

CREATE TABLE usuario (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(140) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol_id INT NOT NULL,
  departamento_id INT NOT NULL,
  nivel_seguridad TINYINT NOT NULL,
  pais VARCHAR(50) NOT NULL,
  tipo_contrato ENUM('INTERNO','EXTERNO') NOT NULL,
  estado ENUM('ACTIVO','INACTIVO','SUSPENDIDO') NOT NULL DEFAULT 'ACTIVO',
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rol_id) REFERENCES rol(id),
  FOREIGN KEY (departamento_id) REFERENCES departamento(id),
  CHECK (nivel_seguridad BETWEEN 1 AND 5)
);

CREATE TABLE documento (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  descripcion TEXT,
  propietario_id INT NOT NULL,
  departamento_id INT NOT NULL,
  nivel_confidencialidad TINYINT NOT NULL,
  estado ENUM('BORRADOR','PENDIENTE','APROBADO','PUBLICADO','RECHAZADO') NOT NULL DEFAULT 'BORRADOR',
  pais VARCHAR(50) NOT NULL,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (propietario_id) REFERENCES usuario(id),
  FOREIGN KEY (departamento_id) REFERENCES departamento(id),
  CHECK (nivel_confidencialidad BETWEEN 1 AND 5)
);

CREATE TABLE politica (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(12) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT NOT NULL
);

CREATE TABLE auditoria (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NULL,
  recurso VARCHAR(120) NOT NULL,
  accion VARCHAR(40) NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resultado ENUM('PERMITIDO','DENEGADO') NOT NULL,
  motivo VARCHAR(255) NOT NULL,
  ip VARCHAR(64),
  ubicacion VARCHAR(60),
  dispositivo VARCHAR(30),
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL,
  INDEX idx_auditoria_fecha (fecha),
  INDEX idx_auditoria_usuario (usuario_id)
);

CREATE TABLE token_revocado (
  jti CHAR(36) PRIMARY KEY,
  usuario_id INT NOT NULL,
  vence DATETIME NOT NULL,
  revocado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE,
  INDEX idx_token_vence (vence)
);

INSERT INTO departamento (nombre) VALUES
  ('FINANZAS'), ('RRHH'), ('TI'), ('LEGAL'), ('OPERACIONES');

INSERT INTO rol (nombre, descripcion) VALUES
  ('ADMINISTRADOR','Administra cuentas, roles y parámetros de acceso'),
  ('GERENTE','Supervisa expedientes de su departamento'),
  ('SUPERVISOR','Revisa y aprueba expedientes asignados a su área'),
  ('EMPLEADO','Crea, consulta y actualiza expedientes de su área'),
  ('AUDITOR','Consulta expedientes y revisa la bitácora'),
  ('INVITADO','Consulta material público de acceso temporal');

INSERT INTO permiso (nombre, descripcion) VALUES
  ('CREAR_DOCUMENTO','Registrar un expediente nuevo'),
  ('CONSULTAR_DOCUMENTO','Consultar expedientes autorizados'),
  ('MODIFICAR_DOCUMENTO','Editar datos de un expediente'),
  ('ELIMINAR_DOCUMENTO','Eliminar un expediente'),
  ('APROBAR_DOCUMENTO','Aprobar un expediente pendiente'),
  ('VER_AUDITORIA','Consultar la bitácora de accesos'),
  ('GESTIONAR_USUARIOS','Crear y actualizar cuentas'),
  ('ASIGNAR_ROLES','Cambiar el rol de una cuenta');

-- Matriz RBAC requerida por la guía del laboratorio.
INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r CROSS JOIN permiso p
WHERE r.nombre = 'ADMINISTRADOR';

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r CROSS JOIN permiso p
WHERE r.nombre = 'GERENTE'
  AND p.nombre IN ('CREAR_DOCUMENTO','CONSULTAR_DOCUMENTO','MODIFICAR_DOCUMENTO',
                   'ELIMINAR_DOCUMENTO','APROBAR_DOCUMENTO','VER_AUDITORIA');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r CROSS JOIN permiso p
WHERE r.nombre = 'SUPERVISOR'
  AND p.nombre IN ('CREAR_DOCUMENTO','CONSULTAR_DOCUMENTO','MODIFICAR_DOCUMENTO','APROBAR_DOCUMENTO');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r CROSS JOIN permiso p
WHERE r.nombre = 'EMPLEADO'
  AND p.nombre IN ('CREAR_DOCUMENTO','CONSULTAR_DOCUMENTO','MODIFICAR_DOCUMENTO');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r CROSS JOIN permiso p
WHERE r.nombre = 'AUDITOR' AND p.nombre IN ('CONSULTAR_DOCUMENTO','VER_AUDITORIA');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r CROSS JOIN permiso p
WHERE r.nombre = 'INVITADO' AND p.nombre = 'CONSULTAR_DOCUMENTO';

INSERT INTO politica (codigo, nombre, descripcion) VALUES
  ('AREA','Área de trabajo','Empleados, supervisores y gerentes solo consultan expedientes de su departamento.'),
  ('NIVEL','Nivel de seguridad','El nivel del usuario debe ser igual o superior al nivel de confidencialidad.'),
  ('DUENO','Propiedad','En las modificaciones, solo el propietario puede editar; gerente y administrador están exceptuados.'),
  ('HORARIO','Ventana de consulta','Los expedientes de nivel 4 o 5 solo se consultan entre las 08:00 y las 18:00.'),
  ('PAIS','Residencia de datos','El país registrado para la persona debe coincidir con el país del expediente.'),
  ('EQUIPO','Dispositivo corporativo','Los expedientes de nivel 4 o 5 requieren un dispositivo corporativo.'),
  ('CUENTA','Cuenta habilitada','Solo las cuentas activas pueden iniciar sesión o realizar operaciones.'),
  ('VISITA','Acceso de invitado','Un invitado externo solo consulta expedientes publicados de nivel 1 o menor.');

-- Clave local de demostración para todas estas cuentas: Segura2026!
-- Sustituye estas cuentas y contraseñas antes de cualquier uso real.
INSERT INTO usuario (nombre, correo, password_hash, rol_id, departamento_id, nivel_seguridad, pais, tipo_contrato, estado) VALUES
  ('Inés Valdivia','ines.admin@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='ADMINISTRADOR'),(SELECT id FROM departamento WHERE nombre='TI'),5,'PERU','INTERNO','ACTIVO'),
  ('Mateo Salazar','mateo.gerencia@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='GERENTE'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),5,'PERU','INTERNO','ACTIVO'),
  ('Sol Cárdenas','sol.supervision@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='SUPERVISOR'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),4,'PERU','INTERNO','ACTIVO'),
  ('Luz Paredes','luz.finanzas@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='EMPLEADO'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),2,'PERU','INTERNO','ACTIVO'),
  ('Omar Huamán','omar.auditoria@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='AUDITOR'),(SELECT id FROM departamento WHERE nombre='LEGAL'),5,'PERU','INTERNO','ACTIVO'),
  ('Visita Externa','visita@externo.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='INVITADO'),(SELECT id FROM departamento WHERE nombre='OPERACIONES'),1,'PERU','EXTERNO','ACTIVO'),
  ('Eva Rojas','eva.rrhh@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='EMPLEADO'),(SELECT id FROM departamento WHERE nombre='RRHH'),2,'PERU','INTERNO','ACTIVO'),
  ('Nora Quispe','nora.finanzas@techcorp.test','$2a$10$C8jVzEsPhmEMcLMMXlNsDuBoHIwIcG2iAT.6NDJobVwqRYNJIoo5m',(SELECT id FROM rol WHERE nombre='EMPLEADO'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),3,'PERU','INTERNO','ACTIVO');

INSERT INTO documento (titulo, descripcion, propietario_id, departamento_id, nivel_confidencialidad, estado, pais) VALUES
  ('Guía de rendición de viáticos','Instrucciones internas para reportar gastos de viaje.',(SELECT id FROM usuario WHERE correo='luz.finanzas@techcorp.test'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),1,'PUBLICADO','PERU'),
  ('Solicitud de compra de equipos','Compra de licencias y equipos pendiente de aprobación.',(SELECT id FROM usuario WHERE correo='luz.finanzas@techcorp.test'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),3,'PENDIENTE','PERU'),
  ('Proyección de caja trimestral','Estimación confidencial de flujo de caja.',(SELECT id FROM usuario WHERE correo='mateo.gerencia@techcorp.test'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),4,'APROBADO','PERU'),
  ('Manual de inducción','Guía publicada para nuevas incorporaciones.',(SELECT id FROM usuario WHERE correo='eva.rrhh@techcorp.test'),(SELECT id FROM departamento WHERE nombre='RRHH'),1,'PUBLICADO','PERU'),
  ('Hoja de ruta de sistemas','Cambios programados para herramientas internas.',(SELECT id FROM usuario WHERE correo='ines.admin@techcorp.test'),(SELECT id FROM departamento WHERE nombre='TI'),2,'BORRADOR','PERU'),
  ('Cierre mensual de gastos','Resumen mensual por conciliar del área de finanzas.',(SELECT id FROM usuario WHERE correo='mateo.gerencia@techcorp.test'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),1,'BORRADOR','PERU'),
  ('Contrato regional de proveedor','Ficha de convenio con sede registrada en Chile.',(SELECT id FROM usuario WHERE correo='mateo.gerencia@techcorp.test'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),1,'PUBLICADO','CHILE'),
  ('Directorio de finanzas','Directorio interno publicado para el equipo financiero.',(SELECT id FROM usuario WHERE correo='mateo.gerencia@techcorp.test'),(SELECT id FROM departamento WHERE nombre='FINANZAS'),2,'PUBLICADO','PERU');
