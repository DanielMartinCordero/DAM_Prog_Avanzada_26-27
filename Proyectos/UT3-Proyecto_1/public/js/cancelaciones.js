// Panel del admin: aprobar o rechazar solicitudes de cancelación y reasignar la clase
const filtro = document.getElementById('filtro');
let solicitudes = [];

// Enlace a «Clases» con el formulario ya rellenado para programar otra clase
function enlaceReasignar(s) {
  const parametros = new URLSearchParams({
    alumno_id: s.alumno_id,
    profesor_id: s.profesor_id,
    observaciones: `Recolocación de la clase del ${fechaES(s.fecha)}`,
  });
  const a = document.createElement('a');
  a.href = `/clases.html?${parametros}`;
  a.className = 'boton pequeno';
  a.textContent = 'Reasignar';
  return a;
}

async function resolver(solicitud, estado) {
  const respuesta = await pedirTexto({
    titulo: estado === 'aprobada' ? 'Aprobar la cancelación' : 'Rechazar la cancelación',
    etiqueta: estado === 'aprobada' ? 'Mensaje para quien la pidió (opcional)' : 'Explica por qué se rechaza',
    boton: estado === 'aprobada' ? 'Aprobar' : 'Rechazar',
    obligatorio: estado === 'rechazada',
    maximo: 255,
  });
  if (respuesta === null) return;

  try {
    const resuelta = await api(`/api/cancelaciones/${solicitud.id}`, {
      method: 'PUT',
      body: JSON.stringify({ estado, respuesta }),
    });
    solicitudes[solicitudes.indexOf(solicitud)] = resuelta;
    pintarSolicitudes();
    mostrarMensaje(
      estado === 'aprobada'
        ? `Aprobada: la clase de ${resuelta.alumno} queda cancelada. Pulsa «Reasignar» para darle otra.`
        : `Rechazada: la clase de ${resuelta.alumno} sigue en pie.`,
      'ok'
    );
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

function accionesDe(s) {
  if (s.estado === 'pendiente') {
    return grupo(
      crearBoton('Aprobar', () => resolver(s, 'aprobada')),
      crearBoton('Rechazar', () => resolver(s, 'rechazada'), 'peligro'),
    );
  }
  if (s.estado === 'aprobada') return enlaceReasignar(s);
  return '';
}

function pintarSolicitudes() {
  pintarTabla('tabla', solicitudes, [
    (s) => fechaES(s.fecha_solicitud),
    (s) => `${fechaES(s.fecha)} ${horaCorta(s.hora_inicio)}`,
    (s) => s.alumno,
    (s) => s.profesor,
    (s) => `${s.solicitante} (${s.solicitante_rol})`,
    (s) => s.motivo,
    (s) => grupo(etiqueta(s.estado), s.respuesta ? document.createTextNode(` ${s.respuesta}`) : null),
    accionesDe,
  ], 'No hay solicitudes');
}

async function cargarSolicitudes() {
  try {
    const estado = filtro.value;
    solicitudes = await api(`/api/cancelaciones${estado ? `?estado=${estado}` : ''}`);
    pintarSolicitudes();
  } catch (err) {
    mostrarMensaje(`No se pudieron cargar las solicitudes: ${err.message}`, 'error');
  }
}

filtro.addEventListener('change', cargarSolicitudes);
usuarioActual.then(() => cargarSolicitudes());
