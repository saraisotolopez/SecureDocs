function extraerContexto(req) {
  const ahora = new Date();
  const zonaHoraria = process.env.TIME_ZONE || 'America/Lima';
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: zonaHoraria,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(ahora).map(({ type, value }) => [type, value]));
  const horaIndicada = process.env.NODE_ENV === 'development' && /^([01]\d|2[0-3]):[0-5]\d$/.test(req.get('x-hora-simulada') || '')
    ? req.get('x-hora-simulada')
    : `${partes.hour}:${partes.minute}`;
  return {
    hora: horaIndicada,
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    ip: req.ip || req.socket?.remoteAddress || 'DESCONOCIDA',
    ubicacion: req.get('x-ubicacion') || 'NO_INDICADA',
    dispositivo: req.get('x-dispositivo')?.toUpperCase() || 'PERSONAL',
  };
}

function adjuntarContexto(req, res, next) {
  req.entorno = extraerContexto(req);
  next();
}

module.exports = { extraerContexto, adjuntarContexto };
