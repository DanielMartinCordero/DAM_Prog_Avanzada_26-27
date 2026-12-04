// Funciones compartidas por todas las páginas.

// Llama a la API y devuelve el JSON. Si el servidor responde con error,
// lanza un Error con el mensaje que manda la API ({ error: "..." }).
async function api(url, opciones = {}) {
  const respuesta = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones,
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(datos.error || `Error ${respuesta.status}`);
  }
  return datos;
}

// Envía los datos de un formulario como JSON por POST.
function enviarFormulario(url, formulario) {
  const datos = {};
  // Los campos vacíos no se envían: así un email opcional en blanco
  // se guarda como NULL y no choca con el UNIQUE de la base de datos.
  for (const [campo, valor] of new FormData(formulario)) {
    if (String(valor).trim() !== '') datos[campo] = String(valor).trim();
  }
  return api(url, { method: 'POST', body: JSON.stringify(datos) });
}

// Muestra un mensaje de éxito o error debajo del formulario.
function mostrarMensaje(texto, tipo) {
  const p = document.getElementById('mensaje');
  p.textContent = texto;
  p.className = `mensaje ${tipo}`;
}

// Pinta las filas de una tabla. "columnas" es una lista de funciones
// que, para cada fila, devuelven el texto de cada celda.
// Se usa textContent (y no innerHTML) para que un texto con código
// HTML escrito por un usuario nunca se ejecute.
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
      tr.insertCell().textContent = columna(fila) ?? '';
    }
  }
}

// '2026-12-04' -> '04/12/2026'
function fechaES(fecha) {
  if (!fecha) return '';
  const [a, m, d] = fecha.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
