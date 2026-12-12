// Rutas de autenticación: login, logout y "quién soy"
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');

const router = express.Router();

// Mismo mensaje si el email no existe, si la cuenta está desactivada o si la
// contraseña falla: así nadie puede averiguar qué emails están registrados.
const ERROR_LOGIN = 'Email o contraseña incorrectos';

// Busca el usuario por email junto con su nombre (de profesores o de alumnos)
const SELECT_USUARIO = `
  SELECT u.id, u.email, u.password_hash, u.rol, u.profesor_id, u.alumno_id, u.activo,
         COALESCE(CONCAT(p.nombre, ' ', p.apellidos),
                  CONCAT(a.nombre, ' ', a.apellidos),
                  'Administración') AS nombre
  FROM usuarios u
  LEFT JOIN profesores p ON p.id = u.profesor_id
  LEFT JOIN alumnos a    ON a.id = u.alumno_id
  WHERE u.email = ?`;

// express-session usa callbacks: los convertimos en promesas para usar await
function regenerarSesion(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

// POST /api/login  { "email": "...", "password": "..." }
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: 'Escribe el email y la contraseña' });
  }

  const [filas] = await pool.query(SELECT_USUARIO, [email.trim()]);
  const usuario = filas[0];

  // bcrypt.compare calcula el hash de lo escrito y lo compara con el guardado
  const correcto = usuario && usuario.activo && (await bcrypt.compare(password, usuario.password_hash));
  if (!correcto) return res.status(401).json({ error: ERROR_LOGIN });

  // Sesión nueva al entrar: evita que alguien nos "cuele" un id de sesión suyo
  await regenerarSesion(req);

  // Solo lo necesario, y nunca el hash de la contraseña
  req.session.usuario = {
    id: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    rol: usuario.rol,
    profesor_id: usuario.profesor_id,
    alumno_id: usuario.alumno_id
  };
  res.json(req.session.usuario);
});

// POST /api/logout
router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid'); // nombre por defecto de la cookie de express-session
    res.status(204).end();
  });
});

// GET /api/yo -> el usuario que ha iniciado sesión
router.get('/yo', (req, res) => {
  if (!req.session.usuario) return res.status(401).json({ error: 'No has iniciado sesión' });
  res.json(req.session.usuario);
});

module.exports = router;
