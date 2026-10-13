// Reportero del ejecutor nativo de Node: emite un registro JSON por resultado real.
module.exports = async function* reportero(eventos) {
  for await (const evento of eventos) {
    if (!['test:pass', 'test:fail'].includes(evento.type)) continue;
    const datos = evento.data;
    const error = datos.details?.error;
    yield JSON.stringify({
      nombre: datos.name,
      archivo: datos.file || '',
      linea: datos.line || null,
      estado: datos.skip ? 'omitida' : datos.todo ? 'pendiente' : evento.type === 'test:pass' ? 'aprobada' : 'fallida',
      duracionMs: datos.details?.duration_ms || 0,
      error: error ? { mensaje: error.message, detalle: error.cause?.stack || error.stack || String(error) } : null
    }) + '\n';
  }
};
