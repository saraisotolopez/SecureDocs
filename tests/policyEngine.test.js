const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluarPoliticas } = require('../src/utils/policyEngine');

function usuario(overrides = {}) {
  return {
    id: 10,
    rol: 'EMPLEADO',
    departamento_id: 1,
    nivel_seguridad: 3,
    pais: 'PERU',
    tipo_contrato: 'INTERNO',
    estado: 'ACTIVO',
    ...overrides,
  };
}

function documento(overrides = {}) {
  return {
    id: 50,
    propietario_id: 10,
    departamento_id: 1,
    nivel_confidencialidad: 2,
    pais: 'PERU',
    estado: 'PUBLICADO',
    ...overrides,
  };
}

test('ABAC permite a un empleado activo de la misma área con nivel suficiente', () => {
  const decision = evaluarPoliticas({
    usuario: usuario(),
    documento: documento(),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, true);
});

test('ABAC deniega cuando el empleado pertenece a otra área', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ departamento_id: 2 }),
    documento: documento({ departamento_id: 1 }),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /AREA/);
});

test('ABAC deniega cuando el nivel de seguridad es insuficiente', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ nivel_seguridad: 2 }),
    documento: documento({ nivel_confidencialidad: 4 }),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /NIVEL/);
});

test('ABAC deniega la modificación de un documento ajeno a un empleado', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ id: 11 }),
    documento: documento({ propietario_id: 10 }),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'UPDATE',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /DUENO/);
});

test('ABAC permite a un gerente modificar un documento ajeno', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ id: 11, rol: 'GERENTE', nivel_seguridad: 5 }),
    documento: documento({ propietario_id: 10, nivel_confidencialidad: 4 }),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'UPDATE',
  });

  assert.equal(decision.permitido, true);
});

test('ABAC deniega un expediente de nivel 4 fuera del horario permitido', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ nivel_seguridad: 5 }),
    documento: documento({ nivel_confidencialidad: 4 }),
    entorno: { hora: '20:00', dispositivo: 'CORPORATIVO' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /HORARIO/);
});

test('ABAC deniega un expediente sensible desde un dispositivo personal', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ nivel_seguridad: 5 }),
    documento: documento({ nivel_confidencialidad: 4 }),
    entorno: { hora: '10:00', dispositivo: 'PERSONAL' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /EQUIPO/);
});

test('ABAC deniega cuando usuario y documento pertenecen a países distintos', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ pais: 'PERU' }),
    documento: documento({ pais: 'CHILE' }),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /PAIS/);
});

test('ABAC deniega una cuenta inactiva', () => {
  const decision = evaluarPoliticas({
    usuario: usuario({ estado: 'INACTIVO' }),
    documento: documento(),
    entorno: { hora: '10:00', dispositivo: 'CORPORATIVO' },
    accion: 'READ',
  });

  assert.equal(decision.permitido, false);
  assert.match(decision.motivo, /CUENTA/);
});

test('ABAC limita al invitado a material externo publicado de nivel 1', () => {
  const permitido = evaluarPoliticas({
    usuario: usuario({
      id: 99,
      rol: 'INVITADO',
      tipo_contrato: 'EXTERNO',
      departamento_id: 9,
      nivel_seguridad: 2,
    }),
    documento: documento({
      propietario_id: 10,
      departamento_id: 1,
      nivel_confidencialidad: 1,
      estado: 'PUBLICADO',
    }),
    entorno: { hora: '10:00', dispositivo: 'PERSONAL' },
    accion: 'READ',
  });

  const denegado = evaluarPoliticas({
    usuario: usuario({
      id: 99,
      rol: 'INVITADO',
      tipo_contrato: 'EXTERNO',
      departamento_id: 9,
      nivel_seguridad: 2,
    }),
    documento: documento({
      nivel_confidencialidad: 2,
      estado: 'PUBLICADO',
    }),
    entorno: { hora: '10:00', dispositivo: 'PERSONAL' },
    accion: 'READ',
  });

  assert.equal(permitido.permitido, true);
  assert.equal(denegado.permitido, false);
  assert.match(denegado.motivo, /VISITA/);
});
