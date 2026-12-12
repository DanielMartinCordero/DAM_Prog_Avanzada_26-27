# UT3 - Proyecto 1 · API de una autoescuela

API REST con **Node.js + Express + MySQL (mysql2)** para gestionar profesores, alumnos y clases prácticas.

## Puesta en marcha

1. Instalar dependencias: `npm install`
2. Crear la base de datos (borra la anterior si existe):
   `mysql -u root -p < db/schema.sql` y después `mysql -u root -p < db/seed.sql`
   (o abrir los dos scripts en MySQL Workbench y ejecutarlos en ese orden).
3. Copiar `.env.example` como `.env`, poner la contraseña de MySQL en `DB_PASSWORD` y un texto largo y aleatorio en `SESSION_SECRET`
   (se genera con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
4. Arrancar: `npm run dev` (se reinicia al guardar) o `npm start`.
5. Comprobar: abrir http://localhost:3000/api/salud → `{"estado":"ok", ...}`
6. Entrar en http://localhost:3000/login.html. Usuarios de prueba (contraseña `1234`):
   `admin@autoescuela.test` (admin), `javier.martin@autoescuela.test` (profesor), `lucia.ng@correo.test` (alumna).

## Roles (sprint 2)

- **admin**: gestiona profesores, alumnos, usuarios y clases, y aprueba o rechaza las cancelaciones.
- **profesor** y **alumno**: ven solo sus clases y pueden pedir que se cancele una, con motivo, si faltan más de 24 h.

## Estructura

```
db/            schema.sql (tablas) y seed.sql (datos de prueba)
src/app.js     servidor Express y montaje de rutas
src/db.js      pool de conexiones a MySQL
src/validar.js utilidades de validación
src/routes/    profesores.js, alumnos.js, clases.js, auth.js, usuarios.js, cancelaciones.js
src/middlewares/errores.js   404 y traducción de errores de MySQL
src/middlewares/auth.js      requireLogin, requireRol y filtro de clases por usuario
pruebas.http   peticiones de ejemplo (extensión REST Client)
docs/          esquema de funcionamiento (http://localhost:3000/docs/)
```

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salud` | Comprueba la conexión con la BD |
| GET | `/api/profesores` · `/api/alumnos` · `/api/clases` | Listar |
| GET | `/api/{recurso}/:id` | Ver uno |
| POST | `/api/{recurso}` | Crear (JSON en el cuerpo) |
| PUT | `/api/{recurso}/:id` | Modificar los campos enviados |
| DELETE | `/api/{recurso}/:id` | Borrar |

Todas piden sesión salvo `/api/salud`, `/api/login` y `/api/logout`. Profesores, alumnos y usuarios son solo para el admin.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/login` · `/api/logout` | Iniciar y cerrar sesión |
| GET | `/api/yo` | Usuario que ha iniciado sesión |
| GET · POST · PUT | `/api/usuarios` | Gestión de usuarios (admin) |
| GET | `/api/cancelaciones?estado=` | Solicitudes de cancelación |
| POST | `/api/cancelaciones` | Pedir cancelación `{ clase_id, motivo }` (profesor, alumno) |
| PUT | `/api/cancelaciones/:id` | Aprobar o rechazar `{ estado, respuesta }` (admin) |

`GET /api/clases` admite filtros: `?fecha=AAAA-MM-DD`, `?alumno_id=`, `?profesor_id=`, `?estado=programada|realizada|cancelada`, y devuelve el nombre del alumno y del profesor.

### Campos obligatorios al crear
- **Profesor:** nombre, apellidos, dni, email (telefono opcional)
- **Alumno:** nombre, apellidos, dni, fecha_nacimiento (email, telefono y permiso `AM|A2|B` opcionales)
- **Clase:** alumno_id, profesor_id, fecha, hora_inicio (duracion_min 15-180, por defecto 45; estado; observaciones)

### Códigos de respuesta
`200` OK · `201` creado · `204` borrado · `400` datos no válidos · `404` no existe ·
`409` DNI/email repetido o borrar alguien con clases · `503` sin conexión a la BD · `500` error interno
