const { test } = require('node:test');
const assert = require('node:assert/strict');
const { matchProfessional } = require('../../services/migration-map');

test('vincula al profesional cuyo correo coincide', () => {
  const profesional = { id: 7, email: 'fisio@example.test' };
  assert.equal(matchProfessional({ email: 'fisio@example.test' }, [profesional]), profesional);
});
test('normaliza mayúsculas y espacios del correo en ambos registros', () => {
  const profesional = { id: 7, email: ' FISIO@example.test ' };
  assert.equal(matchProfessional({ email: ' fisio@EXAMPLE.test ' }, [profesional]), profesional);
});
test('no vincula por ID si el correo es distinto', () => {
  assert.equal(matchProfessional({ id: 7, email: 'otro@example.test' }, [{ id: 7, email: 'fisio@example.test' }]), null);
});
test('rechaza coincidencias ambiguas después de normalizar', () => {
  assert.equal(matchProfessional({ email: 'fisio@example.test' }, [
    { id: 1, email: 'FISIO@example.test' }, { id: 2, email: ' fisio@example.test ' }
  ]), null);
});
test('devuelve null si la lista de profesionales está vacía', () => {
  assert.equal(matchProfessional({ email: 'fisio@example.test' }, []), null);
});
test('usuario sin correo no se vincula con profesionales sin correo', () => {
  for (const usuario of [{}, { email: null }, { email: '   ' }]) {
    assert.equal(matchProfessional(usuario, [{ id: 1 }]), null);
  }
});
test('ignora profesionales sin correo y encuentra la única coincidencia', () => {
  const profesional = { id: 2, email: 'fisio@example.test' };
  assert.equal(matchProfessional({ email: 'fisio@example.test' }, [{ id: 1 }, profesional]), profesional);
});
