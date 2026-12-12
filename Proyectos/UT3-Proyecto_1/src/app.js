// Punto de entrada de la API de la autoescuela
require('dotenv').config({ quiet: true });
const path = require('path');
const express = require('express');
const session = require('express-session');
const pool = require('./db');
const { noEncontrado, manejarErrores } = require('./middlewares/errores');
const { requireLogin, requireRol } = require('./middlewares/auth');

// Sin secreto las cookies de sesión se podrían falsificar: mejor no arrancar
if (!process.env.SESSION_SECRET) {
  console.error('Falta SESSION_SECRET en el .env (ver .env.example). El servidor no arranca.');
  process.exit(1);
}

const app = express();
app.use(express.json());

// Sesiones: el servidor recuerda quién ha iniciado sesión y el navegador
// solo guarda una cookie con el id de la sesión.
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,             // no vuelve a guardar la sesión si no ha cambiado
  saveUninitialized: false,  // no crea sesión (ni cookie) hasta que alguien inicia sesión
  cookie: {
    httpOnly: true,          // el JavaScript del navegador no puede leer la cookie
    sameSite: 'lax',         // la cookie no viaja en peticiones lanzadas desde otras webs
    maxAge: 2 * 60 * 60 * 1000 // 2 horas
  }
}));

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

// Login, logout y "quién soy" (/api/login, /api/logout, /api/yo)
app.use('/api', require('./routes/auth'));

// Solo el admin gestiona profesores, alumnos y usuarios
app.use('/api/profesores', requireLogin, requireRol('admin'), require('./routes/profesores'));
app.use('/api/alumnos', requireLogin, requireRol('admin'), require('./routes/alumnos'));
app.use('/api/usuarios', requireLogin, requireRol('admin'), require('./routes/usuarios'));

// Clases y cancelaciones: cualquiera con sesión; cada ruta afina qué puede hacer cada rol
app.use('/api/clases', requireLogin, require('./routes/clases'));
app.use('/api/cancelaciones', requireLogin, require('./routes/cancelaciones'));

app.use(noEncontrado);
app.use(manejarErrores);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Autoescuela en marcha: http://localhost:${PORT}`);
});
