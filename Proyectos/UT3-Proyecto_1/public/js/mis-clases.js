// Clases del profesor o del alumno que ha iniciado sesión.
// La API ya filtra: solo devuelve las clases de este usuario.

let usuario = null;
let clases = [];

// La «otra persona» de la clase: el profesor ve al alumno y el alumno al profesor
const otraPersona = (c) => (usuario.rol === 'profesor' ? c.alumno : c.profesor);

const yaEmpezo = (c) => new Date(`${c.fecha.slice(0, 10)}T${c.hora_inicio}`) <= new Date();

// Columna «Cancelación»: estado de la última solicitud y la respuesta del admin
function solicitudDe(clase) {
  if (!clase.solicitud_estado) return '';
  const respuesta = document.createElement('small');
  respuesta.textContent = clase.solicitud_respuesta ? ` ${clase.solicitud_respuesta}` : '';
  return grupo(etiqueta(clase.solicitud_estado), respuesta);
}

// Botón para pedir la cancelación, solo si se cumplen las condiciones.
// El servidor lo vuelve a comprobar todo: esto es solo para no enseñar botones inútiles.
function accionDe(clase) {
  if (clase.estado !== 'programada' || clase.solicitud_estado === 'pendiente') return '';
  if (!clase.mas_de_24h) {
    const aviso = document.createElement('small');
    aviso.className = 'suave';
    aviso.textContent = 'Menos de 24 h: llama a la autoescuela';
    return aviso;
  }
  return crearBoton('Solicitar cancelación', () => solicitarCancelacion(clase), 'peligro');
}

async function solicitarCancelacion(clase) {
  const motivo = await pedirTexto({
    titulo: `Cancelar la clase del ${fechaES(clase.fecha)} a las ${horaCorta(clase.hora_inicio)}`,
    etiqueta: 'Motivo (lo leerá la administración)',
    boton: 'Enviar solicitud',
  });
  if (motivo === null) return; // ha pulsado «Cancelar»

  try {
    await api('/api/cancelaciones', {
      method: 'POST',
      body: JSON.stringify({ clase_id: clase.id, motivo }),
    });
    mostrarMensaje('Solicitud enviada. La administración la revisará pronto.', 'ok');
    await cargarClases();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

function pintarClases() {
  const proximas = clases.filter((c) => c.estado === 'programada' && !yaEmpezo(c));
  const historial = clases.filter((c) => !proximas.includes(c)).reverse(); // lo más reciente arriba

  const columnas = [
    (c) => fechaES(c.fecha),
    (c) => horaCorta(c.hora_inicio),
    otraPersona,
    (c) => `${c.duracion_min} min`,
    (c) => etiqueta(c.estado),
    solicitudDe,
  ];
  pintarTabla('proximas', proximas, [...columnas, accionDe], 'No tienes clases programadas');
  pintarTabla('historial', historial, columnas, 'Todavía no hay clases pasadas');
}

async function cargarClases() {
  try {
    clases = await api('/api/clases');
    pintarClases();
  } catch (err) {
    mostrarMensaje(`No se pudieron cargar tus clases: ${err.message}`, 'error');
  }
}

usuarioActual.then((u) => {
  usuario = u;
  const titulo = usuario.rol === 'profesor' ? 'Alumno' : 'Profesor';
  document.getElementById('col-persona').textContent = titulo;
  document.getElementById('col-persona-2').textContent = titulo;
  cargarClases();
});
