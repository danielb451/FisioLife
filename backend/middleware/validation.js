const id = x => /^\d+$/.test(String(x)) && Number.isSafeInteger(Number(x)) && Number(x) > 0;
const integer = x => x !== '' && x != null && Number.isInteger(Number(x)) && Number(x) >= 0;
function date(x) {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(x + 'T12:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x;
}
const text = x => typeof x === 'string' && x.trim().length > 0;
function treatment(b) {
  if (!id(b.paciente_id) || !id(b.fisioterapeuta_id) || (!text(b.nombre) && !text(b.diagnostico))) return 'Paciente, fisioterapeuta y nombre del tratamiento son obligatorios';
  if (!integer(b.sesiones_totales)) return 'Las sesiones totales deben ser un entero no negativo';
  if ((b.fecha_inicio && !date(b.fecha_inicio)) || (b.fecha_fin && !date(b.fecha_fin))) return 'Fecha inválida';
  if (b.fecha_inicio && b.fecha_fin && b.fecha_fin < b.fecha_inicio) return 'La fecha final no puede ser anterior al inicio';
  if (b.estado && !['Pendiente','En tratamiento','Finalizado','Suspendido'].includes(b.estado)) return 'Estado de tratamiento inválido';
  return null;
}
module.exports = { id, integer, date, text, treatment };
