// Funciones compartidas por todas las páginas.

// Página de inicio de cada rol
const INICIO_DE = { admin: '/', profesor: '/mis-clases.html', alumno: '/mis-clases.html' };

const EN_LOGIN = location.pathname === '/login.html';

// Llama a la API y devuelve el JSON. Si el servidor responde con error,
// lanza un Error con el mensaje que manda la API ({ error: "..." }).
// Si la respuesta es 401 (sesión caducada o sin iniciar), manda al login.
async function api(url, opciones = {}) {
  const respuesta = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones,
  });
  if (respuesta.status === 401 && !EN_LOGIN) {
    location.href = '/login.html';
    return new Promise(() => {}); // promesa que nunca termina: la página se va y no pinta errores
  }
  if (respuesta.status === 204) return null; // sin contenido (p. ej. logout)
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(datos.error || `Error ${respuesta.status}`);
  }
  return datos;
}

// Lee los campos de un formulario como objeto. Los vacíos no se incluyen:
// así un email opcional en blanco se guarda como NULL y no choca con el UNIQUE.
function datosFormulario(formulario) {
  const datos = {};
  for (const [campo, valor] of new FormData(formulario)) {
    if (String(valor).trim() !== '') datos[campo] = String(valor).trim();
  }
  return datos;
}

// Envía los datos de un formulario como JSON por POST.
function enviarFormulario(url, formulario) {
  return api(url, { method: 'POST', body: JSON.stringify(datosFormulario(formulario)) });
}

// Muestra un mensaje de éxito o error en el párrafo #mensaje.
function mostrarMensaje(texto, tipo) {
  const p = document.getElementById('mensaje');
  p.textContent = texto;
  p.className = `mensaje ${tipo}`;
}

// Pinta las filas de una tabla. "columnas" es una lista de funciones
// que, para cada fila, devuelven el texto de cada celda o un elemento HTML
// (por ejemplo, botones). Los textos se ponen con textContent (y no con
// innerHTML) para que un texto con código HTML escrito por un usuario
// nunca se ejecute.
function pintarTabla(idTbody, filas, columnas, textoVacio) {
  const tbody = document.getElementById(idTbody);
  tbody.replaceChildren();
  if (filas.length === 0) {
    const tr = tbody.insertRow();
    const td = tr.insertCell();
    td.colSpan = columnas.length;
    td.className = 'vacio';
    td.textContent = textoVacio;
    return;
  }
  for (const fila of filas) {
    const tr = tbody.insertRow();
    for (const columna of columnas) {
      const valor = columna(fila);
      const td = tr.insertCell();
      if (valor instanceof Node) td.append(valor);
      else td.textContent = valor ?? '';
    }
  }
}

// Crea un botón pequeño para las tablas
function crearBoton(texto, alPulsar, clase = '') {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  boton.className = `pequeno ${clase}`.trim();
  boton.addEventListener('click', alPulsar);
  return boton;
}

// Agrupa varios elementos (botones, textos) en una sola celda
function grupo(...elementos) {
  const span = document.createElement('span');
  span.className = 'grupo';
  span.append(...elementos.filter(Boolean));
  return span;
}

// Etiqueta de color para un estado (programada, pendiente, aprobada...)
function etiqueta(texto) {
  const span = document.createElement('span');
  span.className = `etiqueta ${texto}`;
  span.textContent = texto;
  return span;
}

// Ventana para pedir un texto (motivo, respuesta, contraseña...).
// Usa <dialog> en vez de prompt(): se le puede dar estilo y no bloquea la página.
// Devuelve el texto escrito, o null si se cancela.
function pedirTexto({ titulo, etiqueta: textoEtiqueta, boton = 'Aceptar', obligatorio = true, tipo = 'textarea', maximo = 500 }) {
  return new Promise((resolve) => {
    const dialogo = document.createElement('dialog');
    dialogo.className = 'dialogo';
    const form = document.createElement('form');
    form.method = 'dialog';

    const h2 = document.createElement('h2');
    h2.textContent = titulo;

    const label = document.createElement('label');
    label.textContent = textoEtiqueta;
    const campo = tipo === 'textarea' ? document.createElement('textarea') : document.createElement('input');
    if (tipo !== 'textarea') campo.type = tipo;
    campo.required = obligatorio;
    campo.maxLength = maximo;
    if (tipo === 'textarea') campo.rows = 4;
    label.append(campo);

    const acciones = document.createElement('div');
    acciones.className = 'acciones';
    const cancelar = crearBoton('Cancelar', () => dialogo.close(''));
    cancelar.className = 'secundario';
    const aceptar = document.createElement('button');
    aceptar.type = 'submit';
    aceptar.value = 'ok';
    aceptar.textContent = boton;
    acciones.append(cancelar, aceptar);

    form.append(h2, label, acciones);
    dialogo.append(form);
    document.body.append(dialogo);

    dialogo.addEventListener('close', () => {
      const texto = dialogo.returnValue === 'ok' ? campo.value.trim() : null;
      dialogo.remove();
      resolve(texto);
    });
    dialogo.showModal();
    campo.focus();
  });
}

// '2026-12-04' -> '04/12/2026'
function fechaES(fecha) {
  if (!fecha) return '';
  const [a, m, d] = fecha.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

// '09:00:00' -> '09:00'
function horaCorta(hora) {
  return hora ? hora.slice(0, 5) : '';
}

// Pide a la API quién ha iniciado sesión y prepara la página:
//  - si la página no es para su rol, lo manda a su página de inicio
//  - enseña solo los enlaces del menú de su rol
//  - pinta su nombre y el botón «Salir»
async function cargarUsuario() {
  const usuario = await api('/api/yo');

  const rolesPagina = document.body.dataset.roles;
  if (rolesPagina && !rolesPagina.split(' ').includes(usuario.rol)) {
    location.replace(INICIO_DE[usuario.rol]);
    return new Promise(() => {});
  }

  for (const enlace of document.querySelectorAll('nav [data-rol]')) {
    if (enlace.dataset.rol.split(' ').includes(usuario.rol)) enlace.classList.add('visible');
  }
  const marca = document.querySelector('.marca');
  if (marca) marca.href = INICIO_DE[usuario.rol];

  const zona = document.createElement('div');
  zona.className = 'usuario';
  const nombre = document.createElement('span');
  nombre.textContent = `${usuario.nombre} · ${usuario.rol}`;
  const salir = crearBoton('Salir', async () => {
    await api('/api/logout', { method: 'POST' });
    location.href = '/login.html';
  }, 'secundario');
  zona.append(nombre, salir);
  document.querySelector('.cabecera')?.append(zona);

  return usuario;
}

// Todas las páginas menos el login esperan a saber quién es el usuario
// antes de cargar sus datos:  usuarioActual.then((usuario) => { ... })
const usuarioActual = EN_LOGIN ? Promise.resolve(null) : cargarUsuario();
