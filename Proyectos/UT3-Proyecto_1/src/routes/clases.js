// Rutas CRUD de /api/clases
const express = require('express');
const pool = require('../db');
const { camposQueFaltan, soloPermitidos, idValido } = require('../validar');

const router = express.Router();

const CAMPOS = ['alumno_id', 'profesor_id', 'fecha', 'hora_inicio', 'duracion_min', 'estado', 'observaciones'];
const OBLIGATORIOS = ['alumno_id', 'profesor_id', 'fecha', 'hora_inicio'];
const ESTADOS = ['programada', 'realizada', 'cancelada'];

// Consulta base: cada clase con el nombre del alumno y del profesor
const SELECT_CLASES = `
  SELECT c.id, c.fecha, c.hora_inicio, c.duracion_min, c.estado, c.observaciones,
         c.alumno_id,   CONCAT(a.nombre, ' ', a.apellidos) AS alumno,
         c.profesor_id, CONCAT(p.nombre, ' ', p.apellidos) AS profesor
  FROM clases c
  JOIN alumnos a    ON a.id = c.alumno_id
  JOIN profesores p ON p.id = c.profesor_id`;

async function buscarPorId(id) {
  const [filas] = await pool.query(`${SELECT_CLASES} WHERE c.id = ?`, [id]);
  return filas[0];
}

router.param('id', (req, res, next, id) => {
  if (!idValido(id)) return res.status(400).json({ error: 'El id debe ser un número entero positivo' });
  next();
});

// GET /api/clases -> lista, con filtros opcionales:
//   ?fecha=2026-12-03  ?alumno_id=1  ?profesor_id=2  ?estado=programada
router.get('/', async (req, res) => {
  const condiciones = [];
  const valores = [];

  if (req.query.fecha) { condiciones.push('c.fecha = ?'); valores.push(req.query.fecha); }
  if (req.query.alumno_id) { condiciones.push('c.alumno_id = ?'); valores.push(req.query.alumno_id); }
  if (req.query.profesor_id) { condiciones.push('c.profesor_id = ?'); valores.push(req.query.profesor_id); }
  if (req.query.estado) {
    if (!ESTADOS.includes(req.query.estado)) {
      return res.status(400).json({ error: `Estado no válido. Usa: ${ESTADOS.join(', ')}` });
    }
    condiciones.push('c.estado = ?');
    valores.push(req.query.estado);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  const [filas] = await pool.query(`${SELECT_CLASES} ${where} ORDER BY c.fecha, c.hora_inicio`, valores);
  res.json(filas);
});

// GET /api/clases/:id
router.get('/:id', async (req, res) => {
  const clase = await buscarPorId(req.params.id);
  if (!clase) return res.status(404).json({ error: 'Clase no encontrada' });
  res.json(clase);
});

// POST /api/clases -> programa una clase nueva
router.post('/', async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  const faltan = camposQueFaltan(datos, OBLIGATORIOS);
  if (faltan.length > 0) return res.status(400).json({ error: `Faltan campos obligatorios: ${faltan.join(', ')}` });
  if (datos.estado && !ESTADOS.includes(datos.estado)) {
    return res.status(400).json({ error: `Estado no válido. Usa: ${ESTADOS.join(', ')}` });
  }

  const [resultado] = await pool.query('INSERT INTO clases SET ?', [datos]);
  res.status(201).json(await buscarPorId(resultado.insertId));
});

// PUT /api/clases/:id -> modifica los campos enviados (p. ej. marcar como realizada)
router.put('/:id', async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  if (Object.keys(datos).length === 0) return res.status(400).json({ error: 'No se ha enviado ningún campo para modificar' });
  const vacios = camposQueFaltan(datos, OBLIGATORIOS.filter((c) => c in datos));
  if (vacios.length > 0) return res.status(400).json({ error: `Estos campos no pueden estar vacíos: ${vacios.join(', ')}` });
  if (datos.estado && !ESTADOS.includes(datos.estado)) {
    return res.status(400).json({ error: `Estado no válido. Usa: ${ESTADOS.join(', ')}` });
  }

  const [resultado] = await pool.query('UPDATE clases SET ? WHERE id = ?', [datos, req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Clase no encontrada' });
  res.json(await buscarPorId(req.params.id));
});

// DELETE /api/clases/:id
router.delete('/:id', async (req, res) => {
  const [resultado] = await pool.query('DELETE FROM clases WHERE id = ?', [req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Clase no encontrada' });
  res.status(204).end();
});

module.exports = router;
