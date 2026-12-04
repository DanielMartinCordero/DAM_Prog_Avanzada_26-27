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
