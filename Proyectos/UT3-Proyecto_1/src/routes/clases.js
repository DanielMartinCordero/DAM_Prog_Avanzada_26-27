// Rutas CRUD de /api/clases
const express = require('express');
const pool = require('../db');
const { camposQueFaltan, soloPermitidos, idValido } = require('../validar');
const { requireRol, filtroClasesDe } = require('../middlewares/auth');

const router = express.Router();

const CAMPOS = ['alumno_id', 'profesor_id', 'fecha', 'hora_inicio', 'duracion_min', 'estado', 'observaciones'];
const OBLIGATORIOS = ['alumno_id', 'profesor_id', 'fecha', 'hora_inicio'];
const ESTADOS = ['programada', 'realizada', 'cancelada'];

// Consulta base: cada clase con el nombre del alumno y del profesor,
// si se puede pedir su cancelación (faltan más de 24 h) y el estado y la
// respuesta de su última solicitud de cancelación, si la hay.
const SELECT_CLASES = `
  SELECT c.id, c.fecha, c.hora_inicio, c.duracion_min, c.estado, c.observaciones,
         c.alumno_id,   CONCAT(a.nombre, ' ', a.apellidos) AS alumno,
         c.profesor_id, CONCAT(p.nombre, ' ', p.apellidos) AS profesor,
         TIMESTAMP(c.fecha, c.hora_inicio) > NOW() + INTERVAL 24 HOUR AS mas_de_24h,
         s.estado AS solicitud_estado, s.respuesta AS solicitud_respuesta
  FROM clases c
  JOIN alumnos a    ON a.id = c.alumno_id
  JOIN profesores p ON p.id = c.profesor_id
  LEFT JOIN solicitudes_cancelacion s
         ON s.id = (SELECT MAX(id) FROM solicitudes_cancelacion WHERE clase_id = c.id)`;

// Busca una clase por id, pero solo si el usuario puede verla
async function buscarPorId(id, usuario) {
  const condiciones = ['c.id = ?'];
  const valores = [id];
  const filtro = filtroClasesDe(usuario);
  if (filtro) { condiciones.push(filtro.sql); valores.push(filtro.valor); }
  const [filas] = await pool.query(`${SELECT_CLASES} WHERE ${condiciones.join(' AND ')}`, valores);
  return filas[0];
}

router.param('id', (req, res, next, id) => {
  if (!idValido(id)) return res.status(400).json({ error: 'El id debe ser un número entero positivo' });
  next();
});

// GET /api/clases -> lista, con filtros opcionales:
//   ?fecha=2026-12-03  ?alumno_id=1  ?profesor_id=2  ?estado=programada
// El profesor y el alumno solo reciben sus clases, pongan lo que pongan en la URL.
router.get('/', async (req, res) => {
  const condiciones = [];
  const valores = [];

  const filtro = filtroClasesDe(req.session.usuario);
  if (filtro) { condiciones.push(filtro.sql); valores.push(filtro.valor); }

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

// GET /api/clases/:id -> 404 también si la clase no es tuya (no revelamos que existe)
router.get('/:id', async (req, res) => {
  const clase = await buscarPorId(req.params.id, req.session.usuario);
  if (!clase) return res.status(404).json({ error: 'Clase no encontrada' });
  res.json(clase);
});

// POST /api/clases -> programa una clase nueva (solo admin)
router.post('/', requireRol('admin'), async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  const faltan = camposQueFaltan(datos, OBLIGATORIOS);
  if (faltan.length > 0) return res.status(400).json({ error: `Faltan campos obligatorios: ${faltan.join(', ')}` });
  if (datos.estado && !ESTADOS.includes(datos.estado)) {
    return res.status(400).json({ error: `Estado no válido. Usa: ${ESTADOS.join(', ')}` });
  }

  const [resultado] = await pool.query('INSERT INTO clases SET ?', [datos]);
  res.status(201).json(await buscarPorId(resultado.insertId, req.session.usuario));
});

// PUT /api/clases/:id -> modifica los campos enviados, p. ej. marcar como realizada (solo admin)
router.put('/:id', requireRol('admin'), async (req, res) => {
  const datos = soloPermitidos(req.body ?? {}, CAMPOS);
  if (Object.keys(datos).length === 0) return res.status(400).json({ error: 'No se ha enviado ningún campo para modificar' });
  const vacios = camposQueFaltan(datos, OBLIGATORIOS.filter((c) => c in datos));
  if (vacios.length > 0) return res.status(400).json({ error: `Estos campos no pueden estar vacíos: ${vacios.join(', ')}` });
  if (datos.estado && !ESTADOS.includes(datos.estado)) {
    return res.status(400).json({ error: `Estado no válido. Usa: ${ESTADOS.join(', ')}` });
  }

  const [resultado] = await pool.query('UPDATE clases SET ? WHERE id = ?', [datos, req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Clase no encontrada' });
  res.json(await buscarPorId(req.params.id, req.session.usuario));
});

// DELETE /api/clases/:id (solo admin)
router.delete('/:id', requireRol('admin'), async (req, res) => {
  const [resultado] = await pool.query('DELETE FROM clases WHERE id = ?', [req.params.id]);
  if (resultado.affectedRows === 0) return res.status(404).json({ error: 'Clase no encontrada' });
  res.status(204).end();
});

module.exports = router;
