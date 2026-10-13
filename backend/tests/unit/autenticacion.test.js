const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'secreto-exclusivo-pruebas-unitarias';
const verificarToken = require('../../middleware/auth.middleware');

function ejecutarMiddleware(authorization) {
  const solicitud = { headers: authorization === undefined ? {} : { authorization } };
  const resultado = { codigo: null, cuerpo: null, llamadasNext: 0 };
  const respuesta = {
    status(codigo) { resultado.codigo = codigo; return this; },
    json(cuerpo) { resultado.cuerpo = cuerpo; return this; }
  };
  verificarToken(solicitud, respuesta, () => resultado.llamadasNext++);
  return { solicitud, ...resultado };
}
test('rechaza solicitud sin cabecera Authorization', () => {
  const resultado = ejecutarMiddleware();
  assert.equal(resultado.codigo, 401);
  assert.deepEqual(resultado.cuerpo, { mensaje: 'Token no enviado' });
  assert.equal(resultado.llamadasNext, 0);
});
test('rechaza esquema distinto de Bearer', () => {
  const resultado = ejecutarMiddleware('Basic abc');
  assert.equal(resultado.codigo, 401);
  assert.equal(resultado.llamadasNext, 0);
});
test('rechaza Bearer sin token', () => {
  const resultado = ejecutarMiddleware('Bearer ');
  assert.equal(resultado.codigo, 401);
  assert.deepEqual(resultado.cuerpo, { mensaje: 'Token invalido o expirado' });
  assert.equal(resultado.llamadasNext, 0);
});
test('rechaza token malformado', () => {
  const resultado = ejecutarMiddleware('Bearer token-falso');
  assert.equal(resultado.codigo, 401);
  assert.equal(resultado.llamadasNext, 0);
});
test('rechaza token firmado con otro secreto', () => {
  const token = jwt.sign({ id: 1 }, 'otro-secreto');
  const resultado = ejecutarMiddleware(`Bearer ${token}`);
  assert.equal(resultado.codigo, 401);
  assert.equal(resultado.llamadasNext, 0);
});
test('rechaza token expirado', () => {
  const token = jwt.sign({ id: 1, exp: 1 }, process.env.JWT_SECRET);
  const resultado = ejecutarMiddleware(`Bearer ${token}`);
  assert.equal(resultado.codigo, 401);
  assert.equal(resultado.llamadasNext, 0);
});
test('token válido incorpora usuario y ejecuta next una sola vez', () => {
  const usuario = { id: 3, nombre: 'Usuario de prueba', rol: 'admin' };
  const token = jwt.sign(usuario, process.env.JWT_SECRET, { expiresIn: '1h' });
  const resultado = ejecutarMiddleware(`Bearer ${token}`);
  assert.equal(resultado.codigo, null);
  assert.equal(resultado.cuerpo, null);
  assert.equal(resultado.llamadasNext, 1);
  assert.equal(resultado.solicitud.usuario.id, usuario.id);
  assert.equal(resultado.solicitud.usuario.nombre, usuario.nombre);
  assert.equal(resultado.solicitud.usuario.rol, usuario.rol);
});
