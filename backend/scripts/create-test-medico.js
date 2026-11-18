const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const email = 'medico.prueba@fisiolife.local';
const password = 'FisioLife-Medico-2026!';

async function main() {
  // Mantiene compatibilidad con instalaciones existentes que todavía tienen el ENUM original.
  await pool.query("ALTER TABLE usuarios MODIFY rol ENUM('admin','recepcionista','fisioterapeuta','medico') NOT NULL DEFAULT 'admin'");

  const hash = await bcrypt.hash(password, 12);
  await pool.execute(
    `INSERT INTO usuarios (nombre, email, password, rol, estado)
     VALUES (?, ?, ?, 'medico', 1)
     ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), password=VALUES(password), rol='medico', estado=1`,
    ['Médico de Prueba', email, hash]
  );

  console.log(JSON.stringify({ email, password, rol: 'medico' }));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => pool.end());
