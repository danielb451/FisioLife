const router = require('express').Router();
const pool = require('../config/db');
const v = require('../middleware/validation');
const select = `SELECT t.id,t.nombre,t.descripcion,t.cita_id,t.paciente_id,t.fisioterapeuta_id,t.diagnostico,t.objetivo,
 t.plan_tratamiento,t.sesiones_totales,t.fecha_inicio,t.fecha_fin,t.estado,t.creado_en,
 (SELECT COUNT(DISTINCT numero_sesion) FROM evoluciones e WHERE e.tratamiento_id=t.id AND e.activo=1) AS sesiones_realizadas,
 (SELECT COUNT(*)-COUNT(DISTINCT numero_sesion) FROM evoluciones e WHERE e.tratamiento_id=t.id AND e.activo=1) AS sesiones_duplicadas,
 p.nombre AS paciente_nombre,p.apellido AS paciente_apellido,
 f.nombre AS fisio_nombre,f.apellido AS fisio_apellido
 FROM tratamientos t JOIN pacientes p ON p.id=t.paciente_id
 LEFT JOIN fisioterapeutas f ON f.id=t.fisioterapeuta_id WHERE t.activo=1`;
router.get('/', async (req,res,next) => {
 try { const [rows] = await pool.query(select + ' ORDER BY t.id DESC'); res.json(rows); } catch(e) { next(e); }
});
router.get('/:id', async (req,res,next) => {
 try {
  if (!v.id(req.params.id)) return res.status(400).json({mensaje:'ID inválido'});
  const [rows] = await pool.execute(select + ' AND t.id=?',[req.params.id]);
  if (!rows.length) return res.status(404).json({mensaje:'Tratamiento no encontrado'});
  res.json(rows[0]);
 } catch(e) { next(e); }
});
async function save(req,res,next) {
 let c;
 try {
  const b=req.body, error=v.treatment(b), updating=req.method==='PUT';
  if (error) return res.status(400).json({mensaje:error});
  if (updating && !v.id(req.params.id)) return res.status(400).json({mensaje:'ID inválido'});
  c=await pool.getConnection(); await c.beginTransaction();
  let previous;
  if (updating) {
   const [rows]=await c.execute('SELECT * FROM tratamientos WHERE id=? AND activo=1 FOR UPDATE',[req.params.id]);
   if (!rows.length) { await c.rollback(); return res.status(404).json({mensaje:'Tratamiento no encontrado'}); }
   previous=rows[0];
   const [[sessions]]=await c.execute('SELECT COUNT(DISTINCT numero_sesion) AS total, COALESCE(MAX(numero_sesion),0) AS maxima FROM evoluciones WHERE tratamiento_id=? AND activo=1',[req.params.id]);
   if (Number(b.sesiones_totales)<Math.max(sessions.total,sessions.maxima)) {
    await c.rollback(); return res.status(409).json({mensaje:'El plan no puede ser menor que las sesiones registradas'});
   }
   if (sessions.total && Number(previous.paciente_id)!==Number(b.paciente_id)) {
    await c.rollback(); return res.status(409).json({mensaje:'No se puede trasladar un historial de sesiones a otro paciente'});
   }
  }
  // Permitir conservar vínculos históricos; validar vínculos nuevos.
  if (!previous || Number(previous.paciente_id)!==Number(b.paciente_id)) {
   const [p]=await c.execute('SELECT id FROM pacientes WHERE id=? AND estado=1',[b.paciente_id]);
   if (!p.length) { await c.rollback(); return res.status(400).json({mensaje:'Paciente no disponible'}); }
  }
  if (!previous || Number(previous.fisioterapeuta_id)!==Number(b.fisioterapeuta_id)) {
   const [f]=await c.execute("SELECT id FROM fisioterapeutas WHERE id=? AND activo=1 AND estado_laboral='Activo'",[b.fisioterapeuta_id]);
   if (!f.length) { await c.rollback(); return res.status(400).json({mensaje:'Fisioterapeuta no disponible'}); }
  }
  const values=[b.paciente_id,b.fisioterapeuta_id,(b.diagnostico||'').trim()||null,b.objetivo||null,b.plan_tratamiento||null,
   Number(b.sesiones_totales),b.fecha_inicio||null,b.fecha_fin||null,b.estado||'Pendiente'];
  let result;
  if (updating) {
   [result]=await c.execute(`UPDATE tratamientos SET paciente_id=?,fisioterapeuta_id=?,diagnostico=?,objetivo=?,
    plan_tratamiento=?,sesiones_totales=?,fecha_inicio=?,fecha_fin=?,estado=? WHERE id=?`,[...values,req.params.id]);
  } else {
   [result]=await c.execute(`INSERT INTO tratamientos (paciente_id,fisioterapeuta_id,diagnostico,objetivo,
    plan_tratamiento,sesiones_totales,fecha_inicio,fecha_fin,estado) VALUES (?,?,?,?,?,?,?,?,?)`,values);
  }
  await c.execute('UPDATE tratamientos SET nombre=? WHERE id=?',
    [(b.nombre||'').trim()||previous?.nombre||null,updating?req.params.id:result.insertId]);
  await c.commit(); res.status(updating?200:201).json({mensaje:updating?'Tratamiento actualizado':'Tratamiento registrado',id:updating?Number(req.params.id):result.insertId});
 } catch(e) { if(c) await c.rollback(); next(e); } finally { if(c) c.release(); }
}
router.post('/',save); router.put('/:id',save);
router.delete('/:id',async(req,res,next)=>{
 try {
  if(!v.id(req.params.id)) return res.status(400).json({mensaje:'ID inválido'});
  const [result]=await pool.execute('UPDATE tratamientos SET activo=0 WHERE id=? AND activo=1',[req.params.id]);
  if(!result.affectedRows) return res.status(404).json({mensaje:'Tratamiento no encontrado'});
  res.json({mensaje:'Tratamiento eliminado'});
 } catch(e) { next(e); }
});
module.exports=router;
