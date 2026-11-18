const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const accounts = [
  { nombre: 'Laura', email: 'laura@fisio.com', rol: 'fisioterapeuta', password: 'FisioLife-Laura-2026!' },
  { nombre: 'Carlos', email: 'carlos@fisio.com', rol: 'fisioterapeuta', password: 'FisioLife-Carlos-2026!' },
  { nombre: 'María', email: 'maria@fisio.com', rol: 'fisioterapeuta', password: 'FisioLife-Maria-2026!' },
  { nombre: 'Juan', email: 'juan@fisio.com', rol: 'fisioterapeuta', password: 'FisioLife-Juan-2026!' },
  { nombre: 'Camila', email: 'camila@fisio.com', rol: 'fisioterapeuta', password: 'FisioLife-Camila-2026!' },
  { nombre: 'Administrador de Prueba', email: 'admin.prueba@fisiolife.local', rol: 'admin', password: 'FisioLife-Admin-2026!' }
];

async function main() {
  for (const account of accounts) {
    const hash = await bcrypt.hash(account.password, 12);
    await pool.execute(
      `INSERT INTO usuarios (nombre, email, password, rol, estado)
       VALUES (?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), password=VALUES(password), rol=VALUES(rol), estado=1`,
      [account.nombre, account.email, hash, account.rol]
    );
  }
  await pool.execute("UPDATE usuarios SET estado=0 WHERE email='medico.prueba@fisiolife.local'");
  console.log(JSON.stringify({ accounts, medicoAnterior: 'desactivado' }, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => pool.end());
