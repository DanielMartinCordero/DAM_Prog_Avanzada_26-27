-- ============================================================
-- Autoescuela · Sprint 1 · Datos de prueba
-- Ejecutar DESPUÉS de schema.sql. Datos inventados.
-- ============================================================

-- Asegura que tildes y ñ se guardan bien, se ejecute desde donde se ejecute
SET NAMES utf8mb4;

USE autoescuela;

INSERT INTO profesores (nombre, apellidos, dni, email, telefono) VALUES
  ('Laura',  'Gómez Ruiz',      '12345678Z', 'laura.gomez@autoescuela.test',  '600111222'),
  ('Javier', 'Martín Pérez',    '87654321X', 'javier.martin@autoescuela.test', '600333444'),
  ('Marta',  'Sánchez Delgado', '11223344B', 'marta.sanchez@autoescuela.test', '600555666');

INSERT INTO alumnos (nombre, apellidos, dni, email, telefono, fecha_nacimiento, permiso) VALUES
  ('Pablo',  'Fernández López', '22334455Y', 'pablo.fl@correo.test',   '611000001', '2007-03-14', 'B'),
  ('Lucía',  'Navarro Gil',     '33445566R', 'lucia.ng@correo.test',   '611000002', '2006-11-02', 'B'),
  ('Hugo',   'Romero Castro',   '44556677L', NULL,                     '611000003', '2009-06-20', 'AM'),
  ('Carmen', 'Ortiz Molina',    '55667788Z', 'carmen.om@correo.test',  '611000004', '2005-01-28', 'A2'),
  ('Daniel', 'Vega Herrera',    '66778899D', 'daniel.vh@correo.test',  '611000005', '2008-09-09', 'B');

INSERT INTO clases (alumno_id, profesor_id, fecha, hora_inicio, duracion_min, estado, observaciones) VALUES
  (1, 1, '2026-12-01', '09:00', 45, 'realizada',  'Primera clase: arranque y aparcamiento'),
  (2, 2, '2026-12-01', '10:00', 45, 'cancelada',  'Avisó enferma'),
  (1, 1, '2026-12-03', '09:00', 45, 'programada', NULL),
  (4, 3, '2026-12-03', '11:00', 60, 'programada', 'Circuito cerrado moto'),
  (5, 2, '2026-12-04', '17:00', 45, 'programada', NULL),
  (3, 3, '2026-12-05', '10:00', 45, 'programada', 'Ciclomotor, primera práctica');

-- ============================================================
-- Sprint 2 · Usuarios (contraseña de todos: 1234)
-- ============================================================
SET @hash = '$2b$10$EjMZGdDUFVf9Jyj8Sk2.XOGvoZyt7cIPx6vKjX/SRbevkvSuz6faK';

INSERT INTO usuarios (email, password_hash, rol, profesor_id, alumno_id) VALUES
  ('admin@autoescuela.test',         @hash, 'admin',    NULL, NULL),
  ('laura.gomez@autoescuela.test',   @hash, 'profesor', 1,    NULL),
  ('javier.martin@autoescuela.test', @hash, 'profesor', 2,    NULL),
  ('marta.sanchez@autoescuela.test', @hash, 'profesor', 3,    NULL),
  ('pablo.fl@correo.test',           @hash, 'alumno',   NULL, 1),
  ('lucia.ng@correo.test',           @hash, 'alumno',   NULL, 2),
  ('carmen.om@correo.test',          @hash, 'alumno',   NULL, 4),
  ('daniel.vh@correo.test',          @hash, 'alumno',   NULL, 5);
-- Hugo (alumno 3) no tiene email: está matriculado pero sin acceso a la app

-- ============================================================
-- Sprint 2 · Clases futuras para probar cancelaciones
-- Fechas relativas: valen el día que se ejecute el script
-- ============================================================
INSERT INTO clases (alumno_id, profesor_id, fecha, hora_inicio, duracion_min, observaciones) VALUES
  (1, 1, CURDATE() + INTERVAL 3 DAY, '09:00', 45, NULL),
  (2, 2, CURDATE() + INTERVAL 4 DAY, '10:00', 45, NULL),
  (4, 3, CURDATE() + INTERVAL 5 DAY, '11:00', 60, 'Circuito cerrado moto'),
  (5, 2, DATE(NOW() + INTERVAL 12 HOUR), TIME_FORMAT(NOW() + INTERVAL 12 HOUR, '%H:00'), 45,
   'Dentro de unas 12 h: NO se puede cancelar desde la app');

-- ============================================================
-- Sprint 2 · Solicitudes de cancelación de ejemplo
-- Se buscan la clase y el usuario por sus datos, no por id fijo
-- ============================================================
-- Ya resuelta: la clase cancelada de Lucía del 1 de diciembre
INSERT INTO solicitudes_cancelacion
  (clase_id, solicitante_id, motivo, estado, fecha_solicitud, resuelta_por, fecha_resolucion, respuesta) VALUES (
  (SELECT id FROM clases   WHERE alumno_id = 2 AND fecha = '2026-12-01'),
  (SELECT id FROM usuarios WHERE email = 'lucia.ng@correo.test'),
  'Estoy enferma, tengo fiebre', 'aprobada', '2026-11-28 18:00:00',
  (SELECT id FROM usuarios WHERE email = 'admin@autoescuela.test'),
  '2026-11-29 09:00:00', 'Recupérate, te llamamos para recolocarla'
);

-- Pendiente: Lucía pide cancelar su clase de dentro de 4 días
INSERT INTO solicitudes_cancelacion (clase_id, solicitante_id, motivo) VALUES (
  (SELECT id FROM clases   WHERE alumno_id = 2 AND fecha = CURDATE() + INTERVAL 4 DAY),
  (SELECT id FROM usuarios WHERE email = 'lucia.ng@correo.test'),
  'Tengo un examen en el instituto esa mañana'
);
