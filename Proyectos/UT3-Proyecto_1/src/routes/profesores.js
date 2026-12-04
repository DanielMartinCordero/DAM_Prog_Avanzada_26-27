// Rutas CRUD de /api/profesores
const express = require('express');
const pool = require('../db');
const { camposQueFaltan, soloPermitidos, idValido } = require('../validar');

const router = express.Router();

const CAMPOS = ['nombre', 'apellidos', 'dni', 'email', 'telefono'];
const OBLIGATORIOS = ['nombre', 'apellidos', 'dni', 'email'];

// Comprueba el :id de la URL en todas las rutas que lo llevan
router.param('id', (req, res, next, id) => {
  if (!idValido(id)) return res.status(400).json({ error: 'El id debe ser un número entero positivo' });
  next();
});

// GET /api/profesores -> lista todos
router.get('/', async (req, res) => {
  const [filas] = await pool.query('SELECT * FROM profesores ORDER BY apellidos, nombre');
  res.json(filas);
});

// GET /api/profesores/:id -> uno concreto
router.get('/:id', async (req, res) => {
  const [filas] = await pool.query('SELECT * FROM profesores WHERE id = ?', [req.params.id]);
  if (filas.length === 0) return res.status(404).json({ error: 'Profesor no encontrado' });
  res.json(filas[0]);
});

// POST /api/profesores -> crea uno nuevo
router.post('/', async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  const faltan = camposQueFaltan(datos, OBLIGATORIOS);
  if (faltan.length > 0) return res.status(400).json({ error: `Faltan campos obligatorios: ${faltan.join(', ')}` });

  const [resultado] = await pool.query('INSERT INTO profesores SET ?', [datos]);
  const [filas] = await pool.query('SELECT * FROM profesores WHERE id = ?', [resultado.insertId]);
  res.status(201).json(filas[0]);
});

// PUT /api/profesores/:id -> modifica los campos que se envíen
router.put('/:id', async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  if (Object.keys(datos).length === 0) return res.status(400).json({ error: 'No se ha enviado ningún campo para modificar' });
  const vacios = camposQueFaltan(datos, OBLIGATORIOS.filter((c) => c in datos));
  if (vacios.length > 0) return res.status(400).json({ error: `Estos campos no pueden estar vacíos: ${vacios.join(', ')}` });

  const [resultado] = await pool.query('UPDATE profesores SET ? WHERE id = ?', [datos, req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Profesor no encontrado' });
  const [filas] = await pool.query('SELECT * FROM profesores WHERE id = ?', [req.params.id]);
  res.json(filas[0]);
});

// DELETE /api/profesores/:id -> borra (falla con 409 si tiene clases)
router.delete('/:id', async (req, res) => {
  const [resultado] = await pool.query('DELETE FROM profesores WHERE id = ?', [req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Profesor no encontrado' });
  res.status(204).end();
});

module.exports = router;
