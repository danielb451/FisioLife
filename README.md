# FisioLife · Pelvi Center
Entrega local actualizada el 24/09/2026. Angular 21, Express y MySQL, con asistente Ollama.

## Arranque con tu base existente
El archivo `backend/.env` incluye la configuración local que proporcionaste. Conserva una copia de seguridad de tu base `fisiolife` y detén la aplicación antes de migrar. No vuelvas a importar el dump encima de una base con datos nuevos.

Necesitas Node 20.19+, 22.12+ o 24+, npm, MySQL y Ollama. El requisito exacto de Angular es `^20.19.0 || ^22.12.0 || >=24.0.0`. La entrega no incluye node_modules.

En una terminal:
```bash
cd backend
npm ci
npm run db:migrate
npm run doctor
npm start
```

En otra:
```bash
cd frontend
npm ci
npm start
```

Abre http://localhost:4200 e inicia sesión con tu usuario existente. Backend: http://localhost:3000. La migración no cambia tus contraseñas.

Ollama debe estar iniciado localmente. Comprueba los modelos:
```bash
ollama list
ollama pull llama3.2
ollama pull llava
```
Los comandos pull solo son necesarios si falta el modelo. Si Ollama está apagado, la gestión clínica sigue disponible y el panel muestra el problema de conexión.

## Primera ejecución
- Ejecuta la migración antes de iniciar el backend. Las operaciones DDL de MySQL no se revierten juntas: conserva el respaldo hasta verificar los datos.
- Revisa `npm run doctor`: verifica base, versión de esquema, referencias y modelos. Sale con código 1 si falta un servicio o hay problemas de configuración.
- Los planes históricos sin número de sesiones aparecen como «Sin plan». Define el total real antes de registrar nuevas evoluciones.
- El tratamiento 9 del dump tiene dos registros activos para la sesión 1. Se conservan ambos, se avisa en pantalla y el avance cuenta una sesión distinta. Un profesional debe revisar qué representan esos registros.
- En una instalación vacía, crea primero la base `fisiolife`, ejecuta la migración y usa `npm run admin:create` con las variables ADMIN indicadas en ese script. No necesitas crear otro administrador en tu base actual.

## Documentación y pruebas
[FISIO_LIFE_CONTEXTO.md](FISIO_LIFE_CONTEXTO.md) describe estructura, contratos, migración, cambios y limitaciones.
`estructura.txt` enumera los archivos entregados.
`docs/VERIFICACION.txt` contiene los resultados de esta revisión.

Backend: `npm test`. Frontend: `npm run build -- --configuration production`.

Las pruebas automatizadas de backend utilizan MySQL/Ollama simulados. No se ha ejecutado esta migración contra tu servidor local ni se ha consultado tu Ollama desde este entorno. Completa la comprobación local indicada en el documento de contexto.

## Práctica COCOMO
El PDF resuelto y el JSON en `docs/` corresponden a la estimación anterior al rediseño Pelvi Center. Se conservan como referencia, no como medición del código actualizado. `tools/cocomo.py` permite repetir el conteo; cambiar el alcance exige revisar los supuestos del cálculo.
