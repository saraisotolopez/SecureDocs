// Registro único de reglas ABAC. Cada regla devuelve true o un motivo legible.
// RBAC se evalúa en su propio middleware antes de llegar a este motor.
const reglas = [
  {
    codigo: 'CUENTA',
    aplica: () => true,
    valida: ({ usuario }) => usuario.estado === 'ACTIVO' || 'La cuenta no está activa (CUENTA)',
  },
  {
    codigo: 'AREA',
    aplica: ({ usuario }) => ['EMPLEADO', 'SUPERVISOR', 'GERENTE'].includes(usuario.rol),
    valida: ({ usuario, documento }) =>
      Number(usuario.departamento_id) === Number(documento.departamento_id) ||
      'El expediente pertenece a otro departamento (AREA)',
  },
  {
    codigo: 'NIVEL',
    aplica: () => true,
    valida: ({ usuario, documento }) =>
      Number(usuario.nivel_seguridad) >= Number(documento.nivel_confidencialidad) ||
      'El nivel de seguridad no alcanza la confidencialidad del expediente (NIVEL)',
  },
  {
    codigo: 'DUENO',
    aplica: ({ usuario, accion }) => accion === 'UPDATE' && !['GERENTE', 'ADMINISTRADOR'].includes(usuario.rol),
    valida: ({ usuario, documento }) =>
      Number(usuario.id) === Number(documento.propietario_id) ||
      'Solo quien creó el expediente puede modificarlo (DUENO)',
  },
  {
    codigo: 'HORARIO',
    aplica: ({ documento, accion }) => accion === 'READ' && Number(documento.nivel_confidencialidad) >= 4,
    valida: ({ entorno }) => {
      const [hora = 0, minuto = 0] = String(entorno.hora || '').split(':').map(Number);
      const minutosDelDia = hora * 60 + minuto;
      return (minutosDelDia >= 8 * 60 && minutosDelDia < 18 * 60) ||
        'Los expedientes de nivel 4 o 5 solo se consultan de 08:00 a 18:00 (HORARIO)';
    },
  },
  {
    codigo: 'PAIS',
    aplica: () => true,
    valida: ({ usuario, documento }) =>
      String(usuario.pais).toUpperCase() === String(documento.pais).toUpperCase() ||
      'La persona y el expediente pertenecen a países distintos (PAIS)',
  },
  {
    codigo: 'EQUIPO',
    aplica: ({ documento, accion }) => accion === 'READ' && Number(documento.nivel_confidencialidad) >= 4,
    valida: ({ entorno }) => entorno.dispositivo === 'CORPORATIVO' ||
      'Un expediente de nivel 4 o 5 requiere un dispositivo corporativo (EQUIPO)',
  },
  {
    codigo: 'VISITA',
    aplica: ({ usuario }) => usuario.rol === 'INVITADO',
    valida: ({ usuario, documento }) =>
      (usuario.tipo_contrato === 'EXTERNO' &&
        Number(documento.nivel_confidencialidad) <= 1 &&
        documento.estado === 'PUBLICADO') ||
      'La cuenta invitada solo puede consultar material externo publicado de nivel 1 (VISITA)',
  },
];

function evaluarPoliticas({ usuario, documento, entorno = {}, accion = 'READ' }) {
  const contexto = { usuario, documento, entorno, accion };
  const evaluadas = [];

  for (const regla of reglas) {
    if (!regla.aplica(contexto)) continue;
    const resultado = regla.valida(contexto);
    evaluadas.push(regla.codigo);
    if (resultado !== true) {
      return { permitido: false, motivo: resultado, politicasEvaluadas: evaluadas };
    }
  }

  return { permitido: true, motivo: null, politicasEvaluadas: evaluadas };
}

module.exports = { evaluarPoliticas, reglas };
