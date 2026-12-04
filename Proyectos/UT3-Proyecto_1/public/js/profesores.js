const formulario = document.getElementById('formulario');

async function cargarProfesores() {
  try {
    const profesores = await api('/api/profesores');
    pintarTabla('tabla', profesores, [
      (p) => `${p.apellidos}, ${p.nombre}`,
      (p) => p.dni,
      (p) => p.email,
      (p) => p.telefono,
    ], 'Todavía no hay profesores');
  } catch (err) {
    mostrarMensaje(`No se pudo cargar el listado: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    const profesor = await enviarFormulario('/api/profesores', formulario);
    mostrarMensaje(`Profesor ${profesor.nombre} ${profesor.apellidos} guardado`, 'ok');
    formulario.reset();
    cargarProfesores();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

cargarProfesores();
