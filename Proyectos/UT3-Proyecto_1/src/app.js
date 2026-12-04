// Punto de entrada de la API de la autoescuela
require('dotenv').config({ quiet: true });
const path = require('path');
const express = require('express');
const pool = require('./db');
const { noEncontrado, manejarErrores } = require('./middlewares/errores');

const app = express();
app.use(express.json());

// Interfaz web (HTML, CSS y JS del navegador) y página de documentación
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/docs', express.static(path.join(__dirname, '..', 'docs')));

// Comprobación rápida de que la API y la base de datos responden
app.get('/api/salud', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ estado: 'ok', baseDeDatos: 'conectada' });
  } catch (err) {
    res.status(503).json({
      estado: 'error',
      baseDeDatos: 'sin conexión',
      detalle: err.code,
      error: `No se puede conectar con MySQL (${err.code}). Revisa el .env y reinicia el servidor`
    });
  }
});

app.use('/api/profesores', require('./routes/profesores'));
app.use('/api/alumnos', require('./routes/alumnos'));
app.use('/api/clases', require('./routes/clases'));

app.use(noEncontrado);
app.use(manejarErrores);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Autoescuela en marcha: http://localhost:${PORT}`);
});
