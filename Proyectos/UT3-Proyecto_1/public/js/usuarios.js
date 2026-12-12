// Gestión de usuarios (solo admin)
const formulario = document.getElementById('formulario');
const selectRol = document.getElementById('rol');
const selectPersona = document.getElementById('persona');
const campoPersona = document.getElementById('campo-persona');

let usuarios = [];
let yo = null;
const personas = { profesor: [], alumno: [] }; // para el desplegable «Persona»

// Rellena «Persona» según el rol elegido. Solo salen los que aún no tienen usuario.
function actualizarPersonas() {
  const rol = selectRol.value;
  const esAdmin = rol === 'admin';
  campoPersona.hidden = esAdmin;
  selectPersona.required = !esAdmin;
  if (esAdmin) return;

  const conUsuario = new Set(usuarios.map((u) => (rol === 'profesor' ? u.profesor_id : u.alumno_id)));
  selectPersona.replaceChildren(new Option('— Elige —', ''));
  for (const p of personas[rol]) {
    if (!conUsuario.has(p.id)) {
      const opcion = new Option(`${p.apellidos}, ${p.nombre}`, p.id);
      opcion.dataset.email = p.email ?? '';
      selectPersona.add(opcion);
    }
  }
}

// Al elegir la persona, se propone su email de la ficha
selectPersona.addEventListener('change', () => {
  const email = selectPersona.selectedOptions[0]?.dataset.email;
  if (email) formulario.elements.email.value = email;
});
selectRol.addEventListener('change', actualizarPersonas);

async function cambiarActivo(usuario) {
  try {
    const actualizado = await api(`/api/usuarios/${usuario.id}`, {
      method: 'PUT',
      body: JSON.stringify({ activo: !usuario.activo }),
    });
    usuarios[usuarios.indexOf(usuario)] = actualizado;
    pintarUsuarios();
    mostrarMensaje(`${actualizado.nombre}: usuario ${actualizado.activo ? 'activado' : 'desactivado'}`, 'ok');
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function cambiarPassword(usuario) {
  const password = await pedirTexto({
    titulo: `Nueva contraseña para ${usuario.nombre}`,
    etiqueta: 'Contraseña (mínimo 4 caracteres)',
    boton: 'Guardar',
    tipo: 'password',
    maximo: 100,
  });
  if (password === null) return;
  try {
    await api(`/api/usuarios/${usuario.id}`, { method: 'PUT', body: JSON.stringify({ password }) });
    mostrarMensaje(`Contraseña de ${usuario.nombre} cambiada`, 'ok');
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

function pintarUsuarios() {
  pintarTabla('tabla', usuarios, [
    (u) => u.nombre,
    (u) => u.email,
    (u) => u.rol,
    (u) => etiqueta(u.activo ? 'activo' : 'inactivo'),
    (u) => fechaES(u.fecha_alta),
    (u) => grupo(
      u.id === yo.id ? null : crearBoton(u.activo ? 'Desactivar' : 'Activar', () => cambiarActivo(u), u.activo ? 'peligro' : ''),
      crearBoton('Contraseña', () => cambiarPassword(u), 'secundario'),
    ),
  ], 'No hay usuarios');
}

async function cargarDatos() {
  try {
    [usuarios, personas.profesor, personas.alumno] = await Promise.all([
      api('/api/usuarios'),
      api('/api/profesores'),
      api('/api/alumnos'),
    ]);
    pintarUsuarios();
    actualizarPersonas();
  } catch (err) {
    mostrarMensaje(`No se pudieron cargar los datos: ${err.message}`, 'error');
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(formulario);
  datos.password = formulario.elements.password.value; // la contraseña, tal cual (sin trim)
  // «persona» se envía como profesor_id o alumno_id según el rol
  if (datos.rol === 'profesor') datos.profesor_id = Number(datos.persona);
  if (datos.rol === 'alumno') datos.alumno_id = Number(datos.persona);
  delete datos.persona;

  try {
    const nuevo = await api('/api/usuarios', { method: 'POST', body: JSON.stringify(datos) });
    usuarios.push(nuevo);
    pintarUsuarios();
    formulario.reset();
    actualizarPersonas();
    mostrarMensaje(`Usuario creado para ${nuevo.nombre}`, 'ok');
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
});

usuarioActual.then((u) => {
  yo = u;
  cargarDatos();
});
