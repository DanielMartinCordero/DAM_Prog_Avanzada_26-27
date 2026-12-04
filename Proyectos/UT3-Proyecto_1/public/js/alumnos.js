const formulario = document.getElementById('formulario');

async function cargarAlumnos() {
  try {
    const alumnos = await api('/api/alumnos');
    pintarTabla('tabla', alumnos, [
      (a) => `${a.apellidos}, ${a.nombre}`,
      (a) => a.dni,
      (a) => a.permiso,
      (a) => fechaES(a.fecha_nacimiento),
      (a) => a.telefono,
    ], 'Todavía no hay alumnos');
  } catch (err) {
    mostrarMensaje(`No se pudo cargar el listado: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    const alumno = await enviarFormulario('/api/alumnos', formulario);
    mostrarMensaje(`Alumno ${alumno.nombre} ${alumno.apellidos} guardado`, 'ok');
    formulario.reset();
    cargarAlumnos();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

cargarAlumnos();
