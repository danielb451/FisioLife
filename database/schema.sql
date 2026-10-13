-- MySQL 8 / MariaDB. Seleccionar la base antes de ejecutar este archivo.
CREATE TABLE IF NOT EXISTS usuarios (
 id INT AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(100) NOT NULL,
 email VARCHAR(120) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL,
 rol ENUM('admin','recepcionista','fisioterapeuta') DEFAULT 'admin',
 estado TINYINT DEFAULT 1, creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pacientes (
 id INT AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(100) NOT NULL,
 apellido VARCHAR(100) NOT NULL, ci VARCHAR(30), telefono VARCHAR(30),
 email VARCHAR(120), direccion VARCHAR(255), fecha_nacimiento DATE,
 genero VARCHAR(30), motivo_consulta TEXT, estado TINYINT DEFAULT 1,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS especialidades (
 id INT AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(120) NOT NULL,
 descripcion TEXT, estado TINYINT DEFAULT 1,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS fisioterapeutas (
 id INT AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(100) NOT NULL,
 apellido VARCHAR(100) NOT NULL, ci VARCHAR(30), telefono VARCHAR(30),
 email VARCHAR(120), direccion VARCHAR(255), especialidad VARCHAR(120) NOT NULL,
 horario_atencion VARCHAR(255), fecha_contratacion DATE,
 estado_laboral VARCHAR(30) DEFAULT 'Activo', activo TINYINT DEFAULT 1,
 creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS citas (
 id INT AUTO_INCREMENT PRIMARY KEY, paciente_id INT NOT NULL, fisioterapeuta_id INT NULL,
 fecha DATE NOT NULL, hora TIME NOT NULL, motivo TEXT,
 estado VARCHAR(30) DEFAULT 'Pendiente', observaciones TEXT,
 activo TINYINT DEFAULT 1, creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
 FOREIGN KEY (fisioterapeuta_id) REFERENCES fisioterapeutas(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS tratamientos (
 id INT AUTO_INCREMENT PRIMARY KEY, paciente_id INT NOT NULL,
 fisioterapeuta_id INT NULL, nombre VARCHAR(150), descripcion TEXT, cita_id INT NULL,
 diagnostico TEXT, objetivo TEXT,
 plan_tratamiento TEXT, sesiones_totales INT NOT NULL DEFAULT 0,
 -- Campo legado preservado: la API calcula el avance desde evoluciones activas.
 sesiones_realizadas INT NOT NULL DEFAULT 0,
 fecha_inicio DATE, fecha_fin DATE, estado VARCHAR(30) DEFAULT 'Pendiente',
 activo TINYINT DEFAULT 1, creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
 FOREIGN KEY (fisioterapeuta_id) REFERENCES fisioterapeutas(id)
);
CREATE TABLE IF NOT EXISTS evoluciones (
 id INT AUTO_INCREMENT PRIMARY KEY, tratamiento_id INT NOT NULL,
 numero_sesion INT NOT NULL, fecha DATE NOT NULL, procedimientos TEXT,
 observaciones TEXT, dolor VARCHAR(255), movilidad TEXT, recomendaciones TEXT,
 activo TINYINT DEFAULT 1, creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_evolucion_sesion (tratamiento_id, numero_sesion, activo),
 FOREIGN KEY (tratamiento_id) REFERENCES tratamientos(id)
);
