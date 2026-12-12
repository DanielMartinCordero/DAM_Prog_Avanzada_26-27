const formulario = document.getElementById('formulario');

// Copia local del listado: se pide una vez al servidor y después
// se actualiza en memoria, sin volver a pedir la lista entera.
let clases = [];

// Mismo orden que el servidor (ORDER BY fecha, hora_inicio)
const porFechaYHora = (a, b) =>
  a.fecha.localeCompare(b.fecha) || a.hora_inicio.localeCompare(b.hora_inicio);

// Rellena un <select> con opciones { value: id, texto: nombre }
function rellenarSelect(id, elementos, textoDe) {
  const select = document.getElementById(id);
  select.replaceChildren(new Option('— Elige —', ''));
  for (const e of elementos) {
    select.add(new Option(textoDe(e), e.id));
  }
}

// Los desplegables se cargan de la API: así nunca se escriben ids a mano
async function cargarDesplegables() {
  try {
    const [alumnos, profesores] = await Promise.all([
      api('/api/alumnos'),
      api('/api/profesores'),
    ]);
    rellenarSelect('alumno', alumnos, (a) => `${a.apellidos}, ${a.nombre} (${a.permiso})`);
    rellenarSelect('profesor', profesores, (p) => `${p.apellidos}, ${p.nombre}`);
  } catch (err) {
    mostrarMensaje(`No se pudieron cargar alumnos y profesores: ${err.message}`, 'error');
  }
}

// Cambia el estado de una clase (realizada o cancelada) y actualiza la fila
async function cambiarEstado(clase, estado) {
  try {
    const actualizada = await api(`/api/clases/${clase.id}`, {
      method: 'PUT',
      body: JSON.stringify({ estado }),
    });
    clases[clases.indexOf(clase)] = actualizada;
    pintarClases();
    mostrarMensaje(`Clase del ${fechaES(clase.fecha)} marcada como ${estado}`, 'ok');
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

// Solo las clases programadas tienen acciones
function accionesDe(clase) {
  if (clase.estado !== 'programada') return '';
  return grupo(
    crearBoton('Realizada', () => cambiarEstado(clase, 'realizada')),
    crearBoton('Cancelar', () => cambiarEstado(clase, 'cancelada'), 'peligro'),
  );
}

function pintarClases() {
  pintarTabla('tabla', clases, [
    (c) => fechaES(c.fecha),
    (c) => horaCorta(c.hora_inicio),
    (c) => c.alumno,
    (c) => c.profesor,
    (c) => `${c.duracion_min} min`,
    (c) => etiqueta(c.estado),
    (c) => c.observaciones,
    accionesDe,
  ], 'Todavía no hay clases');
}

// Si se llega desde «Reasignar» (panel de cancelaciones), la URL trae
// el alumno, el profesor y una observación: se rellena el formulario con ellos.
function rellenarDesdeURL() {
  const parametros = new URLSearchParams(location.search);
  let rellenado = false;
  for (const campo of ['alumno_id', 'profesor_id', 'observaciones', 'duracion_min']) {
    const valor = parametros.get(campo);
    if (valor && formulario.elements[campo]) {
      formulario.elements[campo].value = valor;
      rellenado = true;
    }
  }
  if (rellenado) {
    mostrarMensaje('Reasignación: elige la nueva fecha y hora de la clase', 'ok');
    formulario.elements.fecha.focus();
  }
}

async function cargarClases() {
  try {
    clases = await api('/api/clases');
    pintarClases();
  } catch (err) {
    mostrarMensaje(`No se pudo cargar el listado: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    // El POST devuelve la clase ya guardada, con el nombre del alumno y del
    // profesor (el servidor hace el JOIN): la añadimos a la lista local
    const clase = await enviarFormulario('/api/clases', formulario);
    clases.push(clase);
    clases.sort(porFechaYHora);
    pintarClases();
    mostrarMensaje(`Clase programada: ${clase.alumno} con ${clase.profesor}, ${fechaES(clase.fecha)} a las ${clase.hora_inicio.slice(0, 5)}`, 'ok');
    formulario.reset();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

// Primero se comprueba la sesión (comun.js) y después se cargan los datos
usuarioActual.then(async () => {
  await cargarDesplegables(); // antes de rellenar: los <select> necesitan sus opciones
  rellenarDesdeURL();
  cargarClases();
});
