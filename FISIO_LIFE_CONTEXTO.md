# Contexto del proyecto FisioLife · Pelvi Center
Versión de entrega: 24 de septiembre de 2026.

Este documento sustituye el contexto de la entrega previa. Sirve para continuar el desarrollo y para instalar la aplicación corregida con el dump aportado, sin inventar información clínica.

## Objetivo y alcance
Aplicación local para gestionar pacientes, profesionales, especialidades, citas, tratamientos y evoluciones. El asistente consulta Ollama local para texto o imágenes. La identidad visual usa el logo original Pelvi Center y el título FisioLife.

Esta revisión incluye correcciones de código y una migración ajustada al dump del 22/09/2026. No equivale a una validación clínica de diagnósticos o tratamientos ni demuestra conectividad con servicios que solo existen en el ordenador del usuario.

## Arquitectura
| Capa | Tecnología / ubicación | Función |
| --- | --- | --- |
| Interfaz | Angular 21, frontend/src/app | Formularios, navegación, sesión y solicitudes HTTP |
| Contenedor común | frontend/src/app/layout | Barra lateral persistente, cabecera, menú móvil |
| Diseño | frontend/src/theme.css y frontend/public/pelvi-center.png | Estilos compartidos y logo original |
| API | Express, backend/server.js | CORS, JWT, rutas, errores |
| Datos | mysql2/promise, backend/config/db.js | Pool MySQL y fechas como cadenas |
| Configuración | backend/config/env.js | Carga .env respecto al backend, independiente del directorio de arranque |
| Migración | backend/scripts/migrate.js | Adaptación del esquema y vínculos históricos |
| Diagnóstico | backend/scripts/doctor.js | Verificación local de servicios y esquema |
| IA | backend/routes/ia.routes.js | Peticiones a Ollama, texto e imágenes |
| Base inicial | database/schema.sql | Tablas para instalaciones vacías |
| Pruebas | backend/tests/regression.test.js | Casos HTTP y validaciones con dependencias simuladas |

Consulta `estructura.txt` para la lista completa de archivos. Los lockfiles están incluidos; instala con `npm ci`.

Flujo habitual: login → token JWT → shell de navegación → servicio Angular → API autenticada → MySQL. El asistente llama a Ollama desde el backend; el navegador no necesita hablar directamente con el modelo.

## Configuración local
La entrega incorpora el .env facilitado por el usuario dentro de backend. Las variables son:
- PORT=3000 y FRONTEND_URL=http://localhost:4200.
- DB_HOST=localhost, DB_PORT=3306, DB_NAME=fisiolife; credenciales en .env.
- JWT_SECRET: clave configurada para esta instalación local.
- OLLAMA_URL=http://localhost:11434/api/generate.
- OLLAMA_MODEL_TEXT=llama3.2 y OLLAMA_MODEL_VISION=llava.

No se reproducen contraseñas en este documento. El .env es parte del paquete local solicitado; no publiques ese archivo. `backend/.env.example` sirve de plantilla sin credenciales.

`localhost` significa el ordenador donde se ejecuta cada proceso. La configuración está pensada para iniciar frontend, backend, MySQL y Ollama en la misma máquina. No es una configuración para contenedores o alojamiento remoto.

## Modelo de datos y hallazgos del dump
El análisis del dump encontró 7 usuarios, 14 pacientes, 3 fisioterapeutas, 8 especialidades, 17 citas, 9 tratamientos y 6 evoluciones. Son cantidades históricas del archivo, no contadores actuales de la base.

- Usuarios: identidad de acceso y rol.
- Pacientes: ficha clínica básica; baja lógica mediante estado.
- Fisioterapeutas: perfil profesional separado del usuario de acceso; baja lógica mediante activo.
- Citas: paciente, profesional opcional, fecha, hora, motivo, estado y observaciones.
- Tratamientos: paciente, profesional, nombre, diagnóstico opcional, objetivo, plan, fechas, estado y total de sesiones.
- Evoluciones: tratamiento, número de sesión, fecha, procedimientos y observaciones.
- Especialidades: catálogo. La especialidad del profesional se almacena como texto en el esquema heredado, no como una FK normalizada.
- schema_migrations y migracion_profesionales: versión aplicada y correspondencia histórica auditables.

El dump relacionaba fisioterapeuta_id de citas y tratamientos con usuarios. La aplicación utiliza identidades de la tabla fisioterapeutas. Coincidir por número de ID asignaría personas equivocadas. La migración identifica por correo exacto normalizado, exige una coincidencia única y conserva el ID original.

En este dump: usuario 2 → profesional 1; usuario 3 → profesional 2; usuario 4 → profesional 3. No se incluyen correos ni datos identificativos aquí. Las correspondenciaaaaas no se fijan como constantes: se calculan desde la base.

## Migración
Comando: `cd backend` y `npm run db:migrate`.

Versión: `20260923_pelvi_integration`. El script:
1. Crea tablas faltantes sin eliminar las existentes.
2. Añade los campos que requiere la aplicación.
3. Conserva nombre y descripción; copia descripción a plan cuando se añade ese campo.
4. No inventa diagnósticos ni cantidades de sesiones para registros heredados.
5. Normaliza estados heredados: activo → En tratamiento, finalizado → Finalizado, cancelado → Suspendido.
6. Conserva observacion antigua y copia su contenido a observaciones cuando falta.
7. Guarda fisioterapeuta_usuario_id y migracion_profesionales; cambia las FK para apuntar a fisioterapeutas.
8. Detecta grupos de sesiones duplicadas sin borrarlos.
9. Registra la versión aplicada; repetir una migración completada devuelve alreadyApplied.

Se utiliza un bloqueo de migración para evitar ejecuciones simultáneas. Si no existe correspondencia única de correo, se detiene: hay que revisar la identidad profesional. MySQL confirma cambios DDL individualmente; una interrupción puede dejar una migración parcialmente aplicada. No ejecutes la aplicación entre pasos ni interpretes un error como una reversión automática. Conserva el respaldo y revisa la causa antes de volver a ejecutar.

## Reglas funcionales
### Tratamientos y sesiones
El nombre del tratamiento y el diagnóstico son conceptos distintos. Es posible guardar un tratamiento con nombre sin inventar un diagnóstico. Para guardar desde el formulario se requiere paciente, profesional y total válido; los vínculos heredados se conservan en las lecturas aunque el profesional sea nulo.

El avance se calcula desde las evoluciones activas contando números de sesión distintos. No se toma como verdad un contador legado desactualizado. No se permite crear otra evolución activa para el mismo tratamiento y número de sesión. Se bloquea el registro si el tratamiento está finalizado o suspendido, si la sesión supera el plan o si la fecha queda fuera del período definido.

La migración deja los totales desconocidos en NULL. La interfaz muestra «Sin plan»; el profesional debe definir el total antes de continuar. No se traslada un tratamiento con sesiones a otro paciente, ni se reduce el plan por debajo de las sesiones registradas.

El tratamiento 9 contiene dos registros para la sesión 1. Ambos se conservan y se muestra un aviso de duplicidad. El conteo distinto evita inflar el avance, pero no decide cuál registro clínico es correcto. La API dispone de baja lógica de evoluciones; la resolución del caso debe basarse en revisión profesional.

### Agenda
Se admite profesional opcional y se muestra su nombre. Al editar una cita se conserva la asignación existente si el cliente no envía ese campo. La API valida paciente, fechas, horas y estados; bloquea citas activas pendientes/confirmadas del mismo paciente o profesional a la misma fecha y hora.

La agenda no calcula solapamientos por duración: el esquema no incluye duración. Cancelar o finalizar una cita no finaliza automáticamente un tratamiento.

### IA
Selecciona llama3.2 para texto y llava para imagen. Admite consultas de fisioterapia pélvica. Valida el paciente solicitado y limita imágenes JPEG/PNG/WebP a 5 MB. Distingue errores de servicio no disponible, modelo ausente y timeout. El contexto enviado evita incluir CI y teléfono.

El resultado es apoyo informativo, no una orden médica ni un diagnóstico validado. La IA no modifica automáticamente tratamientos o registros. La disponibilidad de IA es independiente de los módulos CRUD.

## API
Prefijo local: http://localhost:3000/api. Las rutas clínicas requieren Authorization: Bearer con token válido.
| Recurso | Operaciones principales |
| --- | --- |
| /auth/login | POST, inicio de sesión |
| /dashboard | GET, indicadores |
| /pacientes | GET, POST; PUT y DELETE /:id |
| /fisioterapeutas | GET, POST; PUT y DELETE /:id |
| /especialidades | GET, POST; PUT y DELETE /:id |
| /citas | GET, POST; PUT y DELETE /:id |
| /tratamientos | GET, POST; GET, PUT y DELETE /:id |
| /evoluciones/:tratamiento_id | GET, sesiones activas |
| /evoluciones | POST, registrar sesión |
| /evoluciones/:id | DELETE, baja lógica |
| /system/status | GET, base, esquema, Ollama y modelos |
| /ia/consulta | POST multipart/form-data, consulta y opcionalmente imagen |

Las respuestas de error usan mensaje; errores de validación devuelven 400, conflictos relevantes 409 y esquema no disponible 503. No todos los módulos poseen idéntica política de borrado: las entidades clínicas principales tienen baja lógica; especialidades conserva el comportamiento del catálogo heredado.

## Diseño y navegación
La barra lateral pertenece a un shell compartido y permanece visible al cambiar de módulo en escritorio. En móvil se abre con el botón de navegación y se cierra al cambiar de ruta. Tiene desplazamiento propio en pantallas de poca altura.

Logo: archivo original proporcionado, sin regenerarlo. Paleta basada en morado, rosa y verde suave; superficies blancas, tablas y formularios compactos. Se eliminaron enlaces repetidos de volver al panel, tarjetas redundantes y textos explicativos innecesarios. El login no rellena credenciales por defecto.

El dashboard muestra el estado de conexión que devuelve la API. Un indicador verde requiere respuesta del servicio correspondiente; no se sustituye por un estado fijo en la aplicación.

## Arranque y comprobación local
Sigue README.md. Con la aplicación detenida, conserva un respaldo, instala dependencias, ejecuta la migración y después doctor. Inicia backend y frontend por separado. Usa tus credenciales existentes.

Después de iniciar:
1. Revisa las cuatro comprobaciones del dashboard y el resultado de doctor.
2. Abre las ocho secciones y confirma que la navegación permanece disponible.
3. Comprueba los profesionales de citas/tratamientos contra tu respaldo.
4. Crea un paciente de prueba, una cita y un tratamiento con un total pequeño de sesiones.
5. Registra una evolución y comprueba el avance; intenta repetir su número para verificar el rechazo.
6. Prueba una consulta de texto y una imagen válida con ambos modelos instalados.
7. Revisa manualmente el caso histórico duplicado antes de modificarlo.

## Validación de esta entrega
Se ejecutó una compilación Angular de producción correcta y 19 pruebas de backend correctas. Los resultados están en docs/VERIFICACION.txt. Las pruebas de backend simulan MySQL y Ollama: comprueban lógica y contratos, no ejecución del SQL en un servidor real ni calidad de respuestas clínicas.

Las comprobaciones de navegador, cuando figuran en ese informe, usan datos ficticios y respuestas API simuladas. No deben interpretarse como conexión a tu base.

No fue posible ejecutar tu MySQL ni tu Ollama desde este entorno. La migración se revisó contra el esquema del dump y se probó la selección de identidades por correo; falta su ejecución real en tu instalación. El comando doctor y la lista anterior permiten comprobar ese paso.

## Límites y continuidad
- No se afirma que la aplicación carezca de cualquier bug: la cobertura y las pruebas reales pendientes se describen arriba.
- JWT protege el acceso; no se añadió una matriz completa de autorización por rol.
- No incluye despliegue público, HTTPS, auditoría clínica completa ni recuperación automática de respaldos.
- El borrado lógico no sustituye una política de historia clínica.
- La relación especialidad–profesional continúa como texto; normalizarla requiere otra migración.
- Los registros con datos clínicos ausentes requieren revisión humana, no valores inventados.
- Mantén una copia del dump original fuera del código. No se incorpora un import automático destructivo.

## Práctica de cálculo
docs/COCOMO_II_FisioLife_Resuelto.pdf y docs/cocomo_resultados.json conservan la solución de la entrega anterior. El conteo corresponde a aquel código y no incluye este rediseño. Para una estimación nueva usa tools/cocomo.py y revisa los factores, alcance y supuestos antes de actualizar el PDF.
