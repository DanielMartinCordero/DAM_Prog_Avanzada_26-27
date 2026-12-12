const formulario = document.getElementById('formulario');

// Si ya hay una sesión abierta, no tiene sentido ver el login: a su página de inicio
fetch('/api/yo')
  .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
  .then((usuario) => {
    if (usuario) location.replace(INICIO_DE[usuario.rol]);
  })
  .catch(() => {});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    // Aquí no se usa enviarFormulario: la contraseña no se recorta con trim()
    const datos = Object.fromEntries(new FormData(formulario));
    const usuario = await api('/api/login', { method: 'POST', body: JSON.stringify(datos) });
    location.href = INICIO_DE[usuario.rol];
  } catch (err) {
    mostrarMensaje(err.message, 'error');
    formulario.elements.password.value = '';
    formulario.elements.password.focus();
  }
});
