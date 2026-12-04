// Rutas CRUD de /api/alumnos
const express = require('express');
const pool = require('../db');
const { camposQueFaltan, soloPermitidos, idValido } = require('../validar');

const router = express.Router();

const CAMPOS = ['nombre', 'apellidos', 'dni', 'email', 'telefono', 'fecha_nacimiento', 'permiso'];
const OBLIGATORIOS = ['nombre', 'apellidos', 'dni', 'fecha_nacimiento'];

// Comprueba el :id de la URL en todas las rutas que lo llevan
router.param('id', (req, res, next, id) => {
  if (!idValido(id)) return res.status(400).json({ error: 'El id debe ser un número entero positivo' });
  next();
});

// GET /api/alumnos -> lista todos
router.get('/', async (req, res) => {
  const [filas] = await pool.query('SELECT * FROM alumnos ORDER BY apellidos, nombre');
  res.json(filas);
});

// GET /api/alumnos/:id -> uno concreto
router.get('/:id', async (req, res) => {
  const [filas] = await pool.query('SELECT * FROM alumnos WHERE id = ?', [req.params.id]);
  if (filas.length === 0) return res.status(404).json({ error: 'Alumno no encontrado' });
  res.json(filas[0]);
});

// POST /api/alumnos -> crea uno nuevo
router.post('/', async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  const faltan = camposQueFaltan(datos, OBLIGATORIOS);
  if (faltan.length > 0) return res.status(400).json({ error: `Faltan campos obligatorios: ${faltan.join(', ')}` });

  const [resultado] = await pool.query('INSERT INTO alumnos SET ?', [datos]);
  const [filas] = await pool.query('SELECT * FROM alumnos WHERE id = ?', [resultado.insertId]);
  res.status(201).json(filas[0]);
});

// PUT /api/alumnos/:id -> modifica los campos que se envíen
router.put('/:id', async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  if (Object.keys(datos).length === 0) return res.status(400).json({ error: 'No se ha enviado ningún campo para modificar' });
  const vacios = camposQueFaltan(datos, OBLIGATORIOS.filter((c) => c in datos));
  if (vacios.length > 0) return res.status(400).json({ error: `Estos campos no pueden estar vacíos: ${vacios.join(', ')}` });

  const [resultado] = await pool.query('UPDATE alumnos SET ? WHERE id = ?', [datos, req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Alumno no encontrado' });
  const [filas] = await pool.query('SELECT * FROM alumnos WHERE id = ?', [req.params.id]);
  res.json(filas[0]);
});

// DELETE /api/alumnos/:id -> borra (falla con 409 si tiene clases)
router.delete('/:id', async (req, res) => {
  const [resultado] = await pool.query('DELETE FROM alumnos WHERE id = ?', [req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Alumno no encontrado' });
  res.status(204).end();
});

module.exports = router;
