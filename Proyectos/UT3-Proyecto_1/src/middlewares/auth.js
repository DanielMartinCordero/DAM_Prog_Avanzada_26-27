// Middlewares de autenticación y autorización.
// 401 = no has iniciado sesión · 403 = has iniciado sesión, pero tu rol no puede hacer eso

function requireLogin(req, res, next) {
  if (!req.session.usuario) return res.status(401).json({ error: 'No has iniciado sesión' });
  next();
}

// Uso: requireRol('admin')  o  requireRol('profesor', 'alumno')
function requireRol(...roles) {
  return (req, res, next) => {
    const usuario = req.session.usuario;
    if (!usuario) return res.status(401).json({ error: 'No has iniciado sesión' });
    if (!roles.includes(usuario.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para hacer esto' });
    }
    next();
  };
}

// Devuelve la condición SQL que limita las clases a las del usuario:
// el admin ve todas, el profesor las suyas y el alumno las suyas.
// "alias" es el alias de la tabla clases en la consulta (normalmente "c").
function filtroClasesDe(usuario, alias = 'c') {
  if (usuario.rol === 'profesor') return { sql: `${alias}.profesor_id = ?`, valor: usuario.profesor_id };
  if (usuario.rol === 'alumno') return { sql: `${alias}.alumno_id = ?`, valor: usuario.alumno_id };
  return null; // admin: sin filtro
}

module.exports = { requireLogin, requireRol, filtroClasesDe };
