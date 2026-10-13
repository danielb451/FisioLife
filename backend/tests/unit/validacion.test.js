const { test } = require('node:test');
const assert = require('node:assert/strict');
const { id, integer, date, text, treatment } = require('../../middleware/validation');

for (const valor of [1, '2', Number.MAX_SAFE_INTEGER]) {
  test(`id acepta identificador positivo: ${valor}`, () => assert.equal(id(valor), true));
}
for (const valor of [0, -1, 1.5, 'abc', '', null, undefined, Number.MAX_SAFE_INTEGER + 1]) {
  test(`id rechaza identificador inválido: ${valor}`, () => assert.equal(id(valor), false));
}
for (const valor of [0, 5, '12']) {
  test(`integer acepta entero no negativo: ${valor}`, () => assert.equal(integer(valor), true));
}
for (const valor of [-1, 1.5, '', null, undefined, 'abc']) {
  test(`integer rechaza valor inválido: ${valor}`, () => assert.equal(integer(valor), false));
}
for (const valor of ['2024-02-29', '2026-10-07', '2026-12-31']) {
  test(`date acepta fecha real: ${valor}`, () => assert.equal(date(valor), true));
}
for (const valor of ['2026-02-29', '2026-02-30', '2026-13-01', '07/10/2026', '', null]) {
  test(`date rechaza fecha inválida: ${valor}`, () => assert.equal(date(valor), false));
}
test('text acepta texto y rechaza espacios y valores no textuales', () => {
  assert.equal(text(' Rehabilitación '), true);
  for (const valor of ['', '   ', null, undefined, 123]) assert.equal(text(valor), false);
});

const tratamientoValido = {
  paciente_id: 1, fisioterapeuta_id: 2, nombre: 'Rehabilitación',
  sesiones_totales: 10, fecha_inicio: '2026-10-07', fecha_fin: '2026-10-30',
  estado: 'Pendiente'
};
test('treatment acepta tratamiento completo', () => assert.equal(treatment(tratamientoValido), null));
test('treatment acepta diagnóstico en lugar de nombre', () => {
  assert.equal(treatment({ ...tratamientoValido, nombre: '', diagnostico: 'Dolor lumbar' }), null);
});
test('treatment acepta cero sesiones y fechas opcionales vacías', () => {
  assert.equal(treatment({ ...tratamientoValido, sesiones_totales: 0, fecha_inicio: '', fecha_fin: '' }), null);
});
for (const estado of ['Pendiente', 'En tratamiento', 'Finalizado', 'Suspendido']) {
  test(`treatment acepta estado ${estado}`, () => assert.equal(treatment({ ...tratamientoValido, estado }), null));
}
for (const cambio of [{ paciente_id: 0 }, { fisioterapeuta_id: -1 }, { nombre: ' ' }]) {
  test(`treatment exige datos obligatorios: ${JSON.stringify(cambio)}`, () => {
    assert.equal(treatment({ ...tratamientoValido, ...cambio }), 'Paciente, fisioterapeuta y nombre del tratamiento son obligatorios');
  });
}
for (const sesiones of [-1, 2.5, '', null]) {
  test(`treatment rechaza sesiones inválidas: ${sesiones}`, () => {
    assert.equal(treatment({ ...tratamientoValido, sesiones_totales: sesiones }), 'Las sesiones totales deben ser un entero no negativo');
  });
}
test('treatment rechaza fecha inexistente', () => {
  assert.equal(treatment({ ...tratamientoValido, fecha_inicio: '2026-02-30' }), 'Fecha inválida');
});
test('treatment rechaza fecha final anterior al inicio', () => {
  assert.equal(treatment({ ...tratamientoValido, fecha_fin: '2026-10-01' }), 'La fecha final no puede ser anterior al inicio');
});
test('treatment acepta inicio y fin el mismo día', () => {
  assert.equal(treatment({ ...tratamientoValido, fecha_fin: tratamientoValido.fecha_inicio }), null);
});
test('treatment rechaza estado desconocido', () => {
  assert.equal(treatment({ ...tratamientoValido, estado: 'Inventado' }), 'Estado de tratamiento inválido');
});
