const router = require('express').Router();
const pool = require('../config/db');
const v = require('../middleware/validation');
router.get('/:tratamiento_id',async(req,res,next)=>{
 try {
  if(!v.id(req.params.tratamiento_id)) return res.status(400).json({mensaje:'ID inválido'});
  const [rows]=await pool.execute('SELECT * FROM evoluciones WHERE tratamiento_id=? AND activo=1 ORDER BY numero_sesion,fecha',[req.params.tratamiento_id]);
  res.json(rows);
 } catch(e) { next(e); }
});
router.post('/',async(req,res,next)=>{
 let c;
 try {
  const b=req.body;
  if(!v.id(b.tratamiento_id)||!v.id(b.numero_sesion)||!v.date(b.fecha)) return res.status(400).json({mensaje:'Tratamiento, sesión entera positiva y fecha válida son obligatorios'});
  c=await pool.getConnection(); await c.beginTransaction();
  const [[t]]=await c.execute('SELECT * FROM tratamientos WHERE id=? AND activo=1 FOR UPDATE',[b.tratamiento_id]);
  if(!t) { await c.rollback(); return res.status(404).json({mensaje:'Tratamiento no encontrado'}); }
  if(['Finalizado','Suspendido'].includes(t.estado)) { await c.rollback(); return res.status(409).json({mensaje:'El tratamiento está finalizado o suspendido'}); }
  if(Number(b.numero_sesion)>Number(t.sesiones_totales)) { await c.rollback(); return res.status(400).json({mensaje:'La sesión excede el total planificado'}); }
  if((t.fecha_inicio && b.fecha<t.fecha_inicio)||(t.fecha_fin && b.fecha>t.fecha_fin)) { await c.rollback(); return res.status(400).json({mensaje:'Fecha fuera del periodo del tratamiento'}); }
  const [duplicates]=await c.execute('SELECT id FROM evoluciones WHERE tratamiento_id=? AND numero_sesion=? AND activo=1',[b.tratamiento_id,b.numero_sesion]);
  if(duplicates.length) { await c.rollback(); return res.status(409).json({mensaje:'Esta sesión ya está registrada'}); }
  const [result]=await c.execute(`INSERT INTO evoluciones (tratamiento_id,numero_sesion,fecha,procedimientos,observaciones,dolor,movilidad,recomendaciones)
   VALUES (?,?,?,?,?,?,?,?)`,[b.tratamiento_id,b.numero_sesion,b.fecha,b.procedimientos||'',b.observaciones||'',String(b.dolor??''),b.movilidad||'',b.recomendaciones||'']);
  await c.commit(); res.status(201).json({mensaje:'Evolución registrada correctamente',id:result.insertId});
 } catch(e) { if(c) await c.rollback(); next(e); } finally { if(c) c.release(); }
});
router.delete('/:id',async(req,res,next)=>{
 let c;
 try {
  if(!v.id(req.params.id)) return res.status(400).json({mensaje:'ID inválido'});
  c=await pool.getConnection(); await c.beginTransaction();
  const [[e]]=await c.execute('SELECT tratamiento_id FROM evoluciones WHERE id=? AND activo=1',[req.params.id]);
  if(!e) { await c.rollback(); return res.status(404).json({mensaje:'Evolución no encontrada'}); }
  await c.execute('SELECT id FROM tratamientos WHERE id=? FOR UPDATE',[e.tratamiento_id]);
  const [result]=await c.execute('UPDATE evoluciones SET activo=0 WHERE id=? AND activo=1',[req.params.id]);
  if(!result.affectedRows) { await c.rollback(); return res.status(404).json({mensaje:'Evolución no encontrada'}); }
  await c.commit(); res.json({mensaje:'Evolución eliminada correctamente'});
 } catch(e) { if(c) await c.rollback(); next(e); } finally { if(c) c.release(); }
});
module.exports=router;
