const { test } = require('node:test');
const assert = require('node:assert/strict');
const validation = require('../middleware/validation');

test('UT01 - valida identificadores positivos', () => {
  assert.equal(validation.id(1), true);
  assert.equal(validation.id('25'), true);
  assert.equal(validation.id(0), false);
  assert.equal(validation.id(-3), false);
  assert.equal(validation.id('abc'), false);
});

test('UT02 - valida fechas reales en formato YYYY-MM-DD', () => {
  assert.equal(validation.date('2024-02-29'), true);
  assert.equal(validation.date('2026-09-23'), true);
  assert.equal(validation.date('2026-02-30'), false);
  assert.equal(validation.date('23/09/2026'), false);
});

test('UT03 - valida los datos de un tratamiento', () => {
  const tratamientoValido = {
    paciente_id: 1,
    fisioterapeuta_id: 1,
    diagnostico: 'Dolor lumbar',
    sesiones_totales: 10,
    fecha_inicio: '2026-09-01',
    fecha_fin: '2026-09-30',
    estado: 'En tratamiento'
  };

  assert.equal(
    validation.treatment(tratamientoValido),
    null
  );

  assert.equal(
    validation.treatment({
      ...tratamientoValido,
      sesiones_totales: 2.5
    }),
    'Las sesiones totales deben ser un entero no negativo'
  );

  assert.equal(
    validation.treatment({
      ...tratamientoValido,
      fecha_inicio: '2026-10-01',
      fecha_fin: '2026-09-30'
    }),
    'La fecha final no puede ser anterior al inicio'
  );
});