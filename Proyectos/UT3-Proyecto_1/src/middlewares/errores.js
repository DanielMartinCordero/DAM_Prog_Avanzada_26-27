// Middlewares para rutas inexistentes y para errores.

function noEncontrado(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

// Traduce los errores de MySQL más habituales a respuestas HTTP claras.
// Express 5 envía aquí automáticamente los errores de las funciones async.
function manejarErrores(err, req, res, next) {
  switch (err.code) {
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ error: 'Ya existe un registro con ese DNI o email' });
    case 'ER_ROW_IS_REFERENCED_2':
      return res.status(409).json({ error: 'No se puede borrar: tiene clases asociadas' });
    case 'ER_NO_REFERENCED_ROW_2':
      return res.status(400).json({ error: 'El alumno o el profesor indicado no existe' });
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
      return res.status(400).json({ error: 'La duración debe estar entre 15 y 180 minutos' });
    case 'WARN_DATA_TRUNCATED':
    case 'ER_TRUNCATED_WRONG_VALUE':
    case 'ER_DATA_TOO_LONG':
      return res.status(400).json({ error: 'Algún campo tiene un valor no válido o demasiado largo' });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { noEncontrado, manejarErrores };
