const formulario = document.getElementById('formulario');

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

async function cargarClases() {
  try {
    const clases = await api('/api/clases');
    pintarTabla('tabla', clases, [
      (c) => fechaES(c.fecha),
      (c) => c.hora_inicio.slice(0, 5),
      (c) => c.alumno,
      (c) => c.profesor,
      (c) => `${c.duracion_min} min`,
      (c) => c.estado,
      (c) => c.observaciones,
    ], 'Todavía no hay clases');
  } catch (err) {
    mostrarMensaje(`No se pudo cargar el listado: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    const clase = await enviarFormulario('/api/clases', formulario);
    mostrarMensaje(`Clase programada: ${clase.alumno} con ${clase.profesor}, ${fechaES(clase.fecha)} a las ${clase.hora_inicio.slice(0, 5)}`, 'ok');
    formulario.reset();
    cargarClases();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

cargarDesplegables();
cargarClases();
