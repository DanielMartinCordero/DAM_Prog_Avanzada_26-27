-- ============================================================
-- Autoescuela · Sprint 1 · Esquema de la base de datos
-- Crea la BD desde cero: CUIDADO, borra la BD si ya existe.
-- Ejecutar: en Workbench (File > Open SQL Script + rayo)
--           o en consola: mysql -u root -p < db/schema.sql
-- ============================================================

-- Asegura que tildes y ñ se guardan bien, se ejecute desde donde se ejecute
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS autoescuela;
CREATE DATABASE autoescuela
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_spanish_ci;
USE autoescuela;

-- ------------------------------------------------------------
-- Profesores de la autoescuela
-- ------------------------------------------------------------
CREATE TABLE profesores (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(50)  NOT NULL,
  apellidos   VARCHAR(100) NOT NULL,
  dni         CHAR(9)      NOT NULL,
  email       VARCHAR(100) NOT NULL,
  telefono    VARCHAR(15),
  fecha_alta  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_profesores_dni   UNIQUE (dni),
  CONSTRAINT uq_profesores_email UNIQUE (email)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Alumnos matriculados
-- ------------------------------------------------------------
CREATE TABLE alumnos (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  nombre            VARCHAR(50)  NOT NULL,
  apellidos         VARCHAR(100) NOT NULL,
  dni               CHAR(9)      NOT NULL,
  email             VARCHAR(100),
  telefono          VARCHAR(15),
  fecha_nacimiento  DATE         NOT NULL,
  permiso           ENUM('AM','A2','B') NOT NULL DEFAULT 'B',
  fecha_alta        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_alumnos_dni   UNIQUE (dni),
  CONSTRAINT uq_alumnos_email UNIQUE (email)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Clases prácticas: un alumno + un profesor en una fecha y hora
-- ------------------------------------------------------------
CREATE TABLE clases (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  alumno_id      INT          NOT NULL,
  profesor_id    INT          NOT NULL,
  fecha          DATE         NOT NULL,
  hora_inicio    TIME         NOT NULL,
  duracion_min   SMALLINT     NOT NULL DEFAULT 45,
  estado         ENUM('programada','realizada','cancelada') NOT NULL DEFAULT 'programada',
  observaciones  VARCHAR(255),
  CONSTRAINT fk_clases_alumno   FOREIGN KEY (alumno_id)   REFERENCES alumnos(id)    ON DELETE RESTRICT,
  CONSTRAINT fk_clases_profesor FOREIGN KEY (profesor_id) REFERENCES profesores(id) ON DELETE RESTRICT,
  CONSTRAINT ck_clases_duracion CHECK (duracion_min BETWEEN 15 AND 180)
) ENGINE=InnoDB;

-- Acelera el listado de clases, que se ordena por fecha y hora
CREATE INDEX idx_clases_fecha ON clases (fecha, hora_inicio);

-- ============================================================
-- Sprint 2 · Usuarios con rol y solicitudes de cancelación
-- ============================================================

-- ------------------------------------------------------------
-- Cuentas de acceso a la app. El admin no está enlazado a nadie;
-- el profesor apunta a su profesor y el alumno a su alumno.
-- ------------------------------------------------------------
CREATE TABLE usuarios (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  email          VARCHAR(100) NOT NULL,
  password_hash  CHAR(60)     NOT NULL,
  rol            ENUM('admin','profesor','alumno') NOT NULL,
  profesor_id    INT NULL,
  alumno_id      INT NULL,
  activo         BOOLEAN      NOT NULL DEFAULT TRUE,
  fecha_alta     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_usuarios_email    UNIQUE (email),
  CONSTRAINT uq_usuarios_profesor UNIQUE (profesor_id),
  CONSTRAINT uq_usuarios_alumno   UNIQUE (alumno_id),
  CONSTRAINT fk_usuarios_profesor FOREIGN KEY (profesor_id) REFERENCES profesores(id) ON DELETE RESTRICT,
  CONSTRAINT fk_usuarios_alumno   FOREIGN KEY (alumno_id)   REFERENCES alumnos(id)    ON DELETE RESTRICT,
  CONSTRAINT ck_usuarios_rol CHECK (
    (rol = 'admin'    AND profesor_id IS NULL     AND alumno_id IS NULL) OR
    (rol = 'profesor' AND profesor_id IS NOT NULL AND alumno_id IS NULL) OR
    (rol = 'alumno'   AND alumno_id   IS NOT NULL AND profesor_id IS NULL)
  )
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Solicitudes de cancelación de clases (las aprueba o rechaza el admin)
-- ------------------------------------------------------------
CREATE TABLE solicitudes_cancelacion (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  clase_id          INT          NOT NULL,
  solicitante_id    INT          NOT NULL,   -- usuario que la pide
  motivo            VARCHAR(500) NOT NULL,
  estado            ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  fecha_solicitud   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resuelta_por      INT NULL,                -- admin que la resuelve
  fecha_resolucion  TIMESTAMP NULL,
  respuesta         VARCHAR(255),
  CONSTRAINT fk_solicitudes_clase       FOREIGN KEY (clase_id)       REFERENCES clases(id)   ON DELETE RESTRICT,
  CONSTRAINT fk_solicitudes_solicitante FOREIGN KEY (solicitante_id) REFERENCES usuarios(id) ON DELETE RESTRICT,
  CONSTRAINT fk_solicitudes_admin       FOREIGN KEY (resuelta_por)   REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
