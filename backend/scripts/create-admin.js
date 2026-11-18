const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const nombre = process.env.ADMIN_NAME || 'Administrador Nuevo';
const email = process.env.ADMIN_EMAIL || 'admin.nuevo@fisio.com';
const password = process.env.ADMIN_PASSWORD || `FisioLife-${crypto.randomBytes(12).toString('base64url')}!`;

async function main() {
  const hash = await bcrypt.hash(password, 12);
  await pool.execute(
    `INSERT INTO usuarios (nombre, email, password, rol, estado)
     VALUES (?, ?, ?, 'admin', 1)
     ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), password=VALUES(password), rol='admin', estado=1`,
    [nombre, email, hash]
  );

  const [rows] = await pool.execute(
    'SELECT id, nombre, email, rol, estado FROM usuarios WHERE email = ?',
    [email]
  );
  console.log(JSON.stringify({ usuario: rows[0], password }, null, 2));
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
