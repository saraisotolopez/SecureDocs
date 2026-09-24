require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { adjuntarContexto } = require('./utils/contexto');

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(adjuntarContexto);

app.get('/api/health', (req, res) => res.json({ servicio: 'SecureDocs TechCorp', estado: 'disponible' }));
app.use('/auth', require('./routes/auth.routes'));
app.use('/documentos', require('./routes/documentos.routes'));
app.use('/usuarios', require('./routes/usuarios.routes'));
app.use('/auditoria', require('./routes/auditoria.routes'));
app.use(express.static(path.join(__dirname, '..', 'web')));

app.use((req, res) => res.status(404).json({ error: 'No existe esa ruta.' }));
app.use((error, req, res, next) => {
  console.error('Error de solicitud:', error.message);
  if (res.headersSent) return next(error);
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Ya existe un registro con ese correo o nombre.' });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ error: 'Uno de los valores relacionados no es válido.' });
  }
  return res.status(500).json({ error: 'Ocurrió un error al procesar la solicitud.' });
});

const puerto = Number(process.env.PORT || 3000);
if (require.main === module) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('Configura JWT_SECRET con al menos 32 caracteres en .env.');
    process.exit(1);
  }
  app.listen(puerto, () => {
    console.log(`SecureDocs disponible en http://localhost:${puerto}`);
  });
}

module.exports = app;
