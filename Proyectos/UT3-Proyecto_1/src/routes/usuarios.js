// Gestión de usuarios (solo admin; el permiso se comprueba en app.js)
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { idValido } = require('../validar');

const router = express.Router();

const ROLES = ['admin', 'profesor', 'alumno'];
const MIN_PASSWORD = 4;

// Nunca se selecciona password_hash: el hash no sale de la API
const SELECT_USUARIOS = `
  SELECT u.id, u.email, u.rol, u.profesor_id, u.alumno_id, u.activo, u.fecha_alta,
         COALESCE(CONCAT(p.nombre, ' ', p.apellidos),
                  CONCAT(a.nombre, ' ', a.apellidos),
                  'Administración') AS nombre
  FROM usuarios u
  LEFT JOIN profesores p ON p.id = u.profesor_id
  LEFT JOIN alumnos a    ON a.id = u.alumno_id`;

async function buscarPorId(id) {
  const [filas] = await pool.query(`${SELECT_USUARIOS} WHERE u.id = ?`, [id]);
  return filas[0];
}

router.param('id', (req, res, next, id) => {
  if (!idValido(id)) return res.status(400).json({ error: 'El id debe ser un número entero positivo' });
  next();
});

// GET /api/usuarios
router.get('/', async (req, res) => {
  const [filas] = await pool.query(`${SELECT_USUARIOS} ORDER BY FIELD(u.rol, 'admin', 'profesor', 'alumno'), nombre`);
  res.json(filas);
});

// POST /api/usuarios  { email, password, rol, profesor_id | alumno_id }
router.post('/', async (req, res) => {
  const { email, password, rol } = req.body ?? {};

  if (typeof email !== 'string' || !email.trim()) return res.status(400).json({ error: 'Falta el email' });
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` });
  }
  if (!ROLES.includes(rol)) return res.status(400).json({ error: `Rol no válido. Usa: ${ROLES.join(', ')}` });

  // Según el rol, solo se guarda el enlace que le corresponde
  const datos = {
    email: email.trim(),
    password_hash: await bcrypt.hash(password, 10), // nunca se guarda la contraseña
    rol,
    profesor_id: rol === 'profesor' ? req.body.profesor_id : null,
    alumno_id: rol === 'alumno' ? req.body.alumno_id : null
  };
  if (rol === 'profesor' && !idValido(String(datos.profesor_id))) {
    return res.status(400).json({ error: 'Elige el profesor al que pertenece el usuario' });
  }
  if (rol === 'alumno' && !idValido(String(datos.alumno_id))) {
    return res.status(400).json({ error: 'Elige el alumno al que pertenece el usuario' });
  }

  const [resultado] = await pool.query('INSERT INTO usuarios SET ?', [datos]);
  res.status(201).json(await buscarPorId(resultado.insertId));
});

// PUT /api/usuarios/:id  { activo: true|false }  y/o  { password: "nueva" }
router.put('/:id', async (req, res) => {
  const { activo, password } = req.body ?? {};
  const cambios = {};

  if (activo !== undefined) {
    if (typeof activo !== 'boolean') return res.status(400).json({ error: 'activo debe ser true o false' });
    // Si el admin se desactivara a sí mismo, podría quedarse la app sin nadie que la gestione
    if (!activo && Number(req.params.id) === req.session.usuario.id) {
      return res.status(409).json({ error: 'No puedes desactivar tu propio usuario' });
    }
    cambios.activo = activo;
  }
  if (password !== undefined) {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
      return res.status(400).json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` });
    }
    cambios.password_hash = await bcrypt.hash(password, 10);
  }
  if (Object.keys(cambios).length === 0) {
    return res.status(400).json({ error: 'Envía activo o password para modificar' });
  }

  const [resultado] = await pool.query('UPDATE usuarios SET ? WHERE id = ?', [cambios, req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(await buscarPorId(req.params.id));
});

module.exports = router;
