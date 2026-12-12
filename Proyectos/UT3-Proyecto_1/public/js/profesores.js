const formulario = document.getElementById('formulario');

// Copia local del listado: se pide una vez al servidor y después
// se actualiza en memoria, sin volver a pedir la lista entera.
let profesores = [];

// Mismo orden que el servidor (ORDER BY apellidos, nombre)
const porNombre = (a, b) =>
  a.apellidos.localeCompare(b.apellidos, 'es') || a.nombre.localeCompare(b.nombre, 'es');

function pintarProfesores() {
  pintarTabla('tabla', profesores, [
    (p) => `${p.apellidos}, ${p.nombre}`,
    (p) => p.dni,
    (p) => p.email,
    (p) => p.telefono,
  ], 'Todavía no hay profesores');
}

async function cargarProfesores() {
  try {
    profesores = await api('/api/profesores');
    pintarProfesores();
  } catch (err) {
    mostrarMensaje(`No se pudo cargar el listado: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    // El POST devuelve el profesor ya guardado (con su id y fecha_alta),
    // así que lo añadimos a la lista local en vez de pedirla otra vez.
    const profesor = await enviarFormulario('/api/profesores', formulario);
    profesores.push(profesor);
    profesores.sort(porNombre);
    pintarProfesores();
    mostrarMensaje(`Profesor ${profesor.nombre} ${profesor.apellidos} guardado`, 'ok');
    formulario.reset();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

// Primero se comprueba la sesión (comun.js) y después se cargan los datos
usuarioActual.then(() => cargarProfesores());
