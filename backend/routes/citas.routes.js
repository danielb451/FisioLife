const router=require('express').Router();
const pool=require('../config/db');
const v=require('../middleware/validation');
router.get('/',async(req,res,next)=>{
 try {
  const [rows]=await pool.query(`SELECT c.*,p.nombre AS paciente_nombre,p.apellido AS paciente_apellido,
   p.ci AS paciente_ci,p.telefono AS paciente_telefono,f.nombre AS fisio_nombre,f.apellido AS fisio_apellido
   FROM citas c JOIN pacientes p ON p.id=c.paciente_id
   LEFT JOIN fisioterapeutas f ON f.id=c.fisioterapeuta_id WHERE c.activo=1 ORDER BY c.fecha DESC,c.hora DESC`);
  res.json(rows);
 }catch(e){next(e);}
});
async function save(req,res,next){
 let c;
 try{
  const b=req.body,updating=req.method==='PUT';
  if(updating&&!v.id(req.params.id))return res.status(400).json({mensaje:'ID inválido'});
  if(!v.id(b.paciente_id)||!v.date(b.fecha)||!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(b.hora)||!v.text(b.motivo))
   return res.status(400).json({mensaje:'Paciente, fecha, hora y motivo válidos son obligatorios'});
  const estado=b.estado||'Pendiente';
  if(!['Pendiente','Confirmada','Cancelada','Finalizada'].includes(estado))return res.status(400).json({mensaje:'Estado inválido'});
  if(b.fisioterapeuta_id!=null&&!v.id(b.fisioterapeuta_id))return res.status(400).json({mensaje:'Fisioterapeuta inválido'});
  c=await pool.getConnection();await c.beginTransaction();
  let previous;
  if(updating){
   const [[row]]=await c.execute('SELECT * FROM citas WHERE id=? AND activo=1 FOR UPDATE',[req.params.id]);
   if(!row){await c.rollback();return res.status(404).json({mensaje:'Cita no encontrada'});}previous=row;
  }
  const [[paciente]]=await c.execute('SELECT id,estado FROM pacientes WHERE id=? FOR UPDATE',[b.paciente_id]);
  if(!paciente||(!paciente.estado&&Number(previous?.paciente_id)!==Number(b.paciente_id))){
   await c.rollback();return res.status(400).json({mensaje:'Paciente no disponible'});
  }
  // PUT anterior sin este campo conserva la asignación existente.
  const fisio=b.fisioterapeuta_id===undefined?(previous?.fisioterapeuta_id||null):b.fisioterapeuta_id;
  if(fisio){
   const [[prof]]=await c.execute('SELECT id,activo,estado_laboral FROM fisioterapeutas WHERE id=? FOR UPDATE',[fisio]);
   if(!prof||((!prof.activo||prof.estado_laboral!=='Activo')&&Number(previous?.fisioterapeuta_id)!==Number(fisio))){
    await c.rollback();return res.status(400).json({mensaje:'Fisioterapeuta no disponible'});
   }
  }
  if(['Pendiente','Confirmada'].includes(estado)){
   const [conflicts]=await c.execute(`SELECT id FROM citas WHERE activo=1 AND estado IN ('Pendiente','Confirmada')
    AND fecha=? AND hora=? AND id<>? AND (paciente_id=? OR (fisioterapeuta_id=? AND ? IS NOT NULL))`,
    [b.fecha,b.hora,updating?req.params.id:0,b.paciente_id,fisio,fisio]);
   if(conflicts.length){await c.rollback();return res.status(409).json({mensaje:'El paciente o profesional ya tiene una cita en ese horario'});}
  }
  const values=[b.paciente_id,fisio,b.fecha,b.hora,b.motivo.trim(),estado,b.observaciones||null];
  let result;
  if(updating)[result]=await c.execute('UPDATE citas SET paciente_id=?,fisioterapeuta_id=?,fecha=?,hora=?,motivo=?,estado=?,observaciones=? WHERE id=?',[...values,req.params.id]);
  else [result]=await c.execute('INSERT INTO citas (paciente_id,fisioterapeuta_id,fecha,hora,motivo,estado,observaciones) VALUES (?,?,?,?,?,?,?)',values);
  await c.commit();res.status(updating?200:201).json({mensaje:updating?'Cita actualizada':'Cita registrada',id:updating?Number(req.params.id):result.insertId});
 }catch(e){if(c)await c.rollback();next(e);}finally{if(c)c.release();}
}
router.post('/',save);router.put('/:id',save);
router.delete('/:id',async(req,res,next)=>{
 try{
  if(!v.id(req.params.id))return res.status(400).json({mensaje:'ID inválido'});
  const [r]=await pool.execute('UPDATE citas SET activo=0 WHERE id=? AND activo=1',[req.params.id]);
  if(!r.affectedRows)return res.status(404).json({mensaje:'Cita no encontrada'});
  res.json({mensaje:'Cita eliminada'});
 }catch(e){next(e);}
});
module.exports=router;
