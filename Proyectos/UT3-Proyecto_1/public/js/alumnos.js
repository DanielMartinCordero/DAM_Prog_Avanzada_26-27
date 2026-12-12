const formulario = document.getElementById('formulario');

// Copia local del listado: se pide una vez al servidor y después
// se actualiza en memoria, sin volver a pedir la lista entera.
let alumnos = [];

// Mismo orden que el servidor (ORDER BY apellidos, nombre)
const porNombre = (a, b) =>
  a.apellidos.localeCompare(b.apellidos, 'es') || a.nombre.localeCompare(b.nombre, 'es');

function pintarAlumnos() {
  pintarTabla('tabla', alumnos, [
    (a) => `${a.apellidos}, ${a.nombre}`,
    (a) => a.dni,
    (a) => a.permiso,
    (a) => fechaES(a.fecha_nacimiento),
    (a) => a.telefono,
  ], 'Todavía no hay alumnos');
}

async function cargarAlumnos() {
  try {
    alumnos = await api('/api/alumnos');
    pintarAlumnos();
  } catch (err) {
    mostrarMensaje(`No se pudo cargar el listado: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    // El POST devuelve el alumno ya guardado: lo añadimos a la lista local
    const alumno = await enviarFormulario('/api/alumnos', formulario);
    alumnos.push(alumno);
    alumnos.sort(porNombre);
    pintarAlumnos();
    mostrarMensaje(`Alumno ${alumno.nombre} ${alumno.apellidos} guardado`, 'ok');
    formulario.reset();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

// Primero se comprueba la sesión (comun.js) y después se cargan los datos
usuarioActual.then(() => cargarAlumnos());
