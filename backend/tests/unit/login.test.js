const { test, mock, afterEach, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'secreto-exclusivo-pruebas-unitarias';

// Reemplaza el módulo de BD antes de cargar la ruta: no crea un pool real.
const rutaBD = require.resolve('../../config/db');
const moduloOriginal = require.cache[rutaBD];
const baseSimulada = { execute: async () => { throw new Error('Consulta no simulada'); } };
require.cache[rutaBD] = { id: rutaBD, filename: rutaBD, loaded: true, exports: baseSimulada };
const router = require('../../routes/auth.routes');
const iniciarSesion = router.stack.find(capa => capa.route?.path === '/login').route.stack[0].handle;
afterEach(() => mock.restoreAll());
after(() => {
  if (moduloOriginal) require.cache[rutaBD] = moduloOriginal;
  else delete require.cache[rutaBD];
});

const usuario = { id: 1, nombre: 'Prueba', email: 'prueba@example.test', rol: 'admin', password: 'hash-simulado' };
async function ejecutarLogin(cuerpo) {
  const resultado = { codigo: 200, cuerpo: null };
  const respuesta = {
    status(codigo) { resultado.codigo = codigo; return this; },
    json(datos) { resultado.cuerpo = datos; return this; }
  };
  await iniciarSesion({ body: cuerpo }, respuesta);
  return resultado;
}
test('login exige correo y contraseña sin consultar BD', async () => {
  const consulta = mock.method(baseSimulada, 'execute');
  for (const cuerpo of [{}, { email: usuario.email }, { password: 'clave' }]) {
    const resultado = await ejecutarLogin(cuerpo);
    assert.equal(resultado.codigo, 400);
    assert.equal(resultado.cuerpo.mensaje, 'Correo y contraseña son obligatorios');
  }
  assert.equal(consulta.mock.callCount(), 0);
});
test('login rechaza correo no registrado', async () => {
  mock.method(baseSimulada, 'execute', async () => [[]]);
  const resultado = await ejecutarLogin({ email: usuario.email, password: 'clave' });
  assert.equal(resultado.codigo, 401);
  assert.equal(resultado.cuerpo.mensaje, 'Credenciales incorrectas');
});
test('login rechaza contraseña incorrecta sin emitir token', async () => {
  mock.method(baseSimulada, 'execute', async () => [[usuario]]);
  mock.method(bcrypt, 'compare', async () => false);
  const firma = mock.method(jwt, 'sign', () => 'token-simulado');
  assert.equal((await ejecutarLogin({ email: usuario.email, password: 'incorrecta' })).codigo, 401);
  assert.equal(firma.mock.callCount(), 0);
});
test('login correcto compara hash y devuelve token sin contraseña', async () => {
  const consulta = mock.method(baseSimulada, 'execute', async () => [[usuario]]);
  const comparacion = mock.method(bcrypt, 'compare', async () => true);
  const firma = mock.method(jwt, 'sign', () => 'token-simulado');
  const resultado = await ejecutarLogin({ email: usuario.email, password: 'clave' });
  assert.equal(resultado.codigo, 200);
  assert.equal(resultado.cuerpo.token, 'token-simulado');
  assert.deepEqual(resultado.cuerpo.usuario, { id: 1, nombre: 'Prueba', email: usuario.email, rol: 'admin' });
  assert.equal(Object.hasOwn(resultado.cuerpo.usuario, 'password'), false);
  assert.deepEqual(comparacion.mock.calls[0].arguments, ['clave', usuario.password]);
  assert.match(consulta.mock.calls[0].arguments[0], /estado = 1/);
  assert.deepEqual(consulta.mock.calls[0].arguments[1], [usuario.email]);
  assert.deepEqual(firma.mock.calls[0].arguments[2], { expiresIn: '8h' });
  assert.equal(firma.mock.calls[0].arguments[1], process.env.JWT_SECRET);
});
test('login responde 500 si falla la consulta a BD', async () => {
  mock.method(baseSimulada, 'execute', async () => { throw new Error('BD simulada no disponible'); });
  mock.method(console, 'error', () => {});
  const resultado = await ejecutarLogin({ email: usuario.email, password: 'clave' });
  assert.equal(resultado.codigo, 500);
  assert.deepEqual(resultado.cuerpo, { mensaje: 'Error en el servidor' });
});
test('login responde 500 si falla la comparación de contraseña', async () => {
  mock.method(baseSimulada, 'execute', async () => [[usuario]]);
  mock.method(bcrypt, 'compare', async () => { throw new Error('Comparación simulada fallida'); });
  mock.method(console, 'error', () => {});
  assert.equal((await ejecutarLogin({ email: usuario.email, password: 'clave' })).codigo, 500);
});
