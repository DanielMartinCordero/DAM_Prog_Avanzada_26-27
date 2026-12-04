// Pequeñas utilidades de validación compartidas por las rutas.

// Devuelve la lista de campos obligatorios que faltan o están vacíos.
function camposQueFaltan(datos, obligatorios) {
  return obligatorios.filter((campo) => {
    const valor = datos[campo];
    return valor === undefined || valor === null || String(valor).trim() === '';
  });
}

// Se queda solo con los campos permitidos (evita que nos cuelen columnas como "id").
function soloPermitidos(datos, permitidos) {
  const resultado = {};
  for (const campo of permitidos) {
    if (datos[campo] !== undefined) resultado[campo] = datos[campo];
  }
  return resultado;
}

// Comprueba que el id de la URL es un entero positivo.
function idValido(id) {
  return /^[1-9]\d*$/.test(id);
}

module.exports = { camposQueFaltan, soloPermitidos, idValido };
