// Solicitudes de cancelación de clases.
//  - El profesor y el alumno piden cancelar SUS clases, con motivo y con más de 24 h de antelación.
//  - El admin las aprueba (la clase pasa a cancelada) o las rechaza.
const express = require('express');
const pool = require('../db');
const { idValido } = require('../validar');
const { requireRol, filtroClasesDe } = require('../middlewares/auth');

const router = express.Router();

const ESTADOS = ['pendiente', 'aprobada', 'rechazada'];

const SELECT_SOLICITUDES = `
  SELECT s.id, s.clase_id, s.motivo, s.estado, s.fecha_solicitud, s.fecha_resolucion, s.respuesta,
         c.fecha, c.hora_inicio, c.estado AS clase_estado,
         c.alumno_id,   CONCAT(a.nombre, ' ', a.apellidos) AS alumno,
         c.profesor_id, CONCAT(p.nombre, ' ', p.apellidos) AS profesor,
         us.rol AS solicitante_rol,
         COALESCE(CONCAT(sp.nombre, ' ', sp.apellidos), CONCAT(sa.nombre, ' ', sa.apellidos)) AS solicitante
  FROM solicitudes_cancelacion s
  JOIN clases c        ON c.id = s.clase_id
  JOIN alumnos a       ON a.id = c.alumno_id
  JOIN profesores p    ON p.id = c.profesor_id
  JOIN usuarios us     ON us.id = s.solicitante_id
  LEFT JOIN profesores sp ON sp.id = us.profesor_id
  LEFT JOIN alumnos sa    ON sa.id = us.alumno_id`;

async function buscarPorId(id) {
  const [filas] = await pool.query(`${SELECT_SOLICITUDES} WHERE s.id = ?`, [id]);
  return filas[0];
}

router.param('id', (req, res, next, id) => {
  if (!idValido(id)) return res.status(400).json({ error: 'El id debe ser un número entero positivo' });
  next();
});

// GET /api/cancelaciones?estado=pendiente
// El admin ve todas; el profesor y el alumno, las de sus clases.
router.get('/', async (req, res) => {
  const condiciones = [];
  const valores = [];

  const filtro = filtroClasesDe(req.session.usuario);
  if (filtro) { condiciones.push(filtro.sql); valores.push(filtro.valor); }

  if (req.query.estado) {
    if (!ESTADOS.includes(req.query.estado)) {
      return res.status(400).json({ error: `Estado no válido. Usa: ${ESTADOS.join(', ')}` });
    }
    condiciones.push('s.estado = ?');
    valores.push(req.query.estado);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  const [filas] = await pool.query(`${SELECT_SOLICITUDES} ${where} ORDER BY s.fecha_solicitud DESC`, valores);
  res.json(filas);
});

// POST /api/cancelaciones  { clase_id, motivo }  (profesor o alumno)
router.post('/', requireRol('profesor', 'alumno'), async (req, res) => {
  const usuario = req.session.usuario;
  const { clase_id } = req.body ?? {};
  const motivo = typeof req.body?.motivo === 'string' ? req.body.motivo.trim() : '';

  if (!idValido(String(clase_id))) return res.status(400).json({ error: 'Indica la clase que quieres cancelar' });
  if (!motivo) return res.status(400).json({ error: 'Escribe el motivo de la cancelación' });
  if (motivo.length > 500) return res.status(400).json({ error: 'El motivo no puede pasar de 500 caracteres' });

  // La clase tiene que ser del usuario; de paso, MySQL calcula si faltan más de 24 h
  // y si ya hay una solicitud pendiente.
  const filtro = filtroClasesDe(usuario);
  const [filas] = await pool.query(`
    SELECT c.id, c.estado,
           TIMESTAMP(c.fecha, c.hora_inicio) <= NOW() AS ya_pasada,
           TIMESTAMP(c.fecha, c.hora_inicio) > NOW() + INTERVAL 24 HOUR AS mas_de_24h,
           EXISTS (SELECT 1 FROM solicitudes_cancelacion
                   WHERE clase_id = c.id AND estado = 'pendiente') AS tiene_pendiente
    FROM clases c
    WHERE c.id = ? AND ${filtro.sql}`, [clase_id, filtro.valor]);
  const clase = filas[0];

  if (!clase) return res.status(404).json({ error: 'Clase no encontrada' });
  if (clase.estado !== 'programada') {
    return res.status(409).json({ error: `Solo se pueden cancelar clases programadas (esta está ${clase.estado})` });
  }
  if (clase.ya_pasada) return res.status(409).json({ error: 'Esa clase ya ha pasado' });
  if (!clase.mas_de_24h) {
    return res.status(409).json({ error: 'Faltan menos de 24 horas: para cancelar, llama a la autoescuela' });
  }
  if (clase.tiene_pendiente) {
    return res.status(409).json({ error: 'Ya hay una solicitud de cancelación pendiente para esta clase' });
  }

  const [resultado] = await pool.query(
    'INSERT INTO solicitudes_cancelacion (clase_id, solicitante_id, motivo) VALUES (?, ?, ?)',
    [clase.id, usuario.id, motivo]
  );
  res.status(201).json(await buscarPorId(resultado.insertId));
});

// PUT /api/cancelaciones/:id  { estado: 'aprobada' | 'rechazada', respuesta }  (solo admin)
router.put('/:id', requireRol('admin'), async (req, res) => {
  const { estado } = req.body ?? {};
  const respuesta = typeof req.body?.respuesta === 'string' ? req.body.respuesta.trim() : '';

  if (!['aprobada', 'rechazada'].includes(estado)) {
    return res.status(400).json({ error: 'El estado debe ser aprobada o rechazada' });
  }
  if (estado === 'rechazada' && !respuesta) {
    return res.status(400).json({ error: 'Al rechazar, explica el motivo en la respuesta' });
  }
  if (respuesta.length > 255) return res.status(400).json({ error: 'La respuesta no puede pasar de 255 caracteres' });

  // Aprobar cambia dos tablas (solicitud y clase): o se hacen las dos o ninguna.
  // Por eso se usa una transacción con una conexión propia del pool.
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    // FOR UPDATE bloquea la fila hasta el commit: si dos admins la resuelven
    // a la vez, el segundo espera y luego ve que ya no está pendiente.
    const [filas] = await conexion.query(
      'SELECT id, clase_id, estado FROM solicitudes_cancelacion WHERE id = ? FOR UPDATE',
      [req.params.id]
    );
    const solicitud = filas[0];
    if (!solicitud) {
      await conexion.rollback();
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }
    if (solicitud.estado !== 'pendiente') {
      await conexion.rollback();
      return res.status(409).json({ error: `Esta solicitud ya está ${solicitud.estado}` });
    }

    await conexion.query(
      `UPDATE solicitudes_cancelacion
       SET estado = ?, respuesta = ?, resuelta_por = ?, fecha_resolucion = NOW()
       WHERE id = ?`,
      [estado, respuesta || null, req.session.usuario.id, solicitud.id]
    );
    if (estado === 'aprobada') {
      await conexion.query("UPDATE clases SET estado = 'cancelada' WHERE id = ?", [solicitud.clase_id]);
    }

    await conexion.commit();
  } catch (err) {
    await conexion.rollback();
    throw err; // lo recoge manejarErrores
  } finally {
    conexion.release(); // devuelve la conexión al pool, pase lo que pase
  }

  res.json(await buscarPorId(req.params.id));
});

module.exports = router;
