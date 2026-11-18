const express = require('express');
const cors = require('cors');
require('./config/env');

const pool = require('./config/db');
const verificarToken = require('./middleware/auth.middleware');

const authRoutes = require('./routes/auth.routes');
const pacientesRoutes = require('./routes/pacientes.routes');
const citasRoutes = require('./routes/citas.routes');
const fisioterapeutasRoutes = require('./routes/fisioterapeutas.routes');
const tratamientosRoutes = require('./routes/tratamientos.routes');
const evolucionesRoutes = require('./routes/evoluciones.routes');
const especialidadesRoutes = require('./routes/especialidades.routes');
const iaRoutes = require('./routes/ia.routes');

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true
}));

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    mensaje: 'API FisioLife funcionando correctamente',
    rutas: {
      login: '/api/auth/login',
      perfil: '/api/auth/perfil',
      dashboard: '/api/dashboard'
    }
  });
});

// Solo el login es público dentro de /api.
app.use('/api/auth', authRoutes);
app.use('/api', verificarToken);
app.use('/api/system', require('./routes/system.routes'));

// Prueba de conexión a MySQL
app.get('/api/test-db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS conectado');
    res.json({
      ok: true,
      mensaje: 'Conexión a MySQL correcta',
      data: rows[0]
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      mensaje: 'Error conectando a MySQL',
      error: error.message
    });
  }
});

// Dashboard
app.get('/api/dashboard', async (req, res) => {
  try {
    const isFisio = req.usuario.rol === 'fisioterapeuta';
    const professionalFilter = isFisio
      ? ` AND fisioterapeuta_id = (SELECT id FROM fisioterapeutas WHERE LOWER(email)=LOWER(?) AND activo=1 LIMIT 1)`
      : '';
    const professionalParam = isFisio ? [req.usuario.email] : [];

    const [[pacientes]] = await pool.query(`
      SELECT COUNT(DISTINCT paciente_id) AS total FROM citas
      WHERE activo=1 AND paciente_id IS NOT NULL ${professionalFilter}
    `, professionalParam);

    const [[citasHoy]] = await pool.query(`
      SELECT COUNT(*) AS total 
      FROM citas 
      WHERE fecha = CURDATE()
      AND activo = 1 AND estado <> 'Cancelada' ${professionalFilter}
    `, professionalParam);

    const [[tratamientos]] = await pool.query(`
      SELECT COUNT(*) AS total 
      FROM tratamientos WHERE activo = 1 AND estado IN ('Pendiente','En tratamiento') ${professionalFilter}
    `, professionalParam);

    const [[usuarios]] = await pool.query(`
      SELECT COUNT(*) AS total 
      FROM usuarios 
      WHERE estado = 1
    `);

    res.json({
      pacientes: isFisio ? (pacientes.total || 0) : (await contarPacientesActivos()),
      citasHoy: citasHoy.total || 0,
      tratamientos: tratamientos.total || 0,
      usuarios: usuarios.total || 0
    });
  } catch (error) {
    console.error('Error dashboard:', error);

    res.status(500).json({
      mensaje: 'Error al cargar datos del dashboard',
      error: error.message
    });
  }
});

async function contarPacientesActivos() {
  const [[row]] = await pool.query('SELECT COUNT(*) AS total FROM pacientes WHERE estado=1');
  return row.total || 0;
}

app.use('/api/pacientes', pacientesRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/fisioterapeutas', fisioterapeutasRoutes);
app.use('/api/tratamientos', tratamientosRoutes);
app.use('/api/evoluciones', evolucionesRoutes);
app.use('/api/especialidades', especialidadesRoutes);
app.use('/api/ia', iaRoutes);

const PORT = process.env.PORT || 3000;

app.use((error, req, res, next) => {
  console.error(error.message);
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({mensaje:'Ya existe un registro con esos datos'});
  if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({mensaje:'El registro relacionado no existe'});
  if (['ER_BAD_FIELD_ERROR','ER_NO_SUCH_TABLE'].includes(error.code)) return res.status(503).json({mensaje:'La base necesita actualizarse. Ejecuta npm run db:migrate en backend.'});
  res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : (error.status || 500))
    .json({ mensaje: error.code === 'LIMIT_FILE_SIZE' ? 'La imagen supera 5 MB' : (error.status ? error.message : 'Error en el servidor') });
});

if (require.main === module) {
if (!process.env.JWT_SECRET) throw new Error('Configura JWT_SECRET en backend/.env');
app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});
}
module.exports = app;
