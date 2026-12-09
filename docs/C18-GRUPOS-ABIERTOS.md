# C18 · Grupos abiertos: un enlace y un toque

Consigna del responsable del proyecto: la instalación y el ingreso deben tener los mínimos pasos posibles; esta consigna está por encima de las demás. Docentes con poca experiencia digital y niñas y niños con conectividad precaria no resuelven configuraciones, códigos ni archivos. Se acepta, como en los juegos abiertos de referencia, ceder algo de privacidad y seguridad a cambio de sencillez.

## Flujo

- **Primera apertura:** sin crear perfil ni contraseña. Se crea un perfil abierto («Jugador») y se juega de inmediato; las aperturas siguientes vuelven a ese perfil sin preguntar. Los perfiles con contraseña siguen funcionando igual.
- **Docente (3 toques):** «¿Eres docente? Crea tu grupo» → nombre del grupo y lista de nombres → «Crear grupo». Obtiene un solo enlace y el botón «Enviar por WhatsApp». No hay invitaciones por archivo ni autorización de un administrador.
- **Estudiante (2 toques más el aviso de investigación):** toca el enlace en WhatsApp → «¿Quién eres?» con su nombre en botón grande → «Sí, soy yo». El dispositivo lo recuerda; las rondas y partidas se envían solas cuando hay señal.
- **Corrección:** si alguien eligió un nombre ajeno, la docente toca «Liberar nombre» y la persona correcta vuelve a tocar el enlace.
- Las tarjetas con código quedan como opción secundaria.

## Servidor

- `POST /groups` (público): crea aula, acceso docente y una plaza por nombre. Presupuesto diario propio (`MAX_DAILY_GROUPS`, 150).
- `GET /groups/<id>` (público): nombre del grupo y nombres, con «ya entró».
- `POST /groups/<id>/claim` (público): toma un nombre libre para un perfil; un nombre por perfil; devuelve la invitación de estudiante. Presupuesto de visitas `MAX_DAILY_GROUP_VISITS` (6000).
- Docente: `POST /students/release` (liberar nombre), `POST /students/seats` (agregar nombres); `GET /students` devuelve nombres y el enlace del grupo.
- Migración D1 `0006_open_groups.sql`: `rooms.join_id` (único), `access.label`, `access.list_number`.

## Contrapartidas aceptadas

- Los nombres de la lista se guardan en el servidor (D1). Se recomienda usar nombres de pila o apodos.
- Cualquiera con el enlace puede elegir un nombre libre. El enlace tiene 10 caracteres aleatorios; no se puede adivinar, pero se puede reenviar.
- Cualquier persona puede crear un grupo; el abuso se contiene con presupuestos diarios, no con permisos.

## Verificación (local)

`tests/c18-open-groups.test.js` (lista de nombres, enlace, receptor local y Worker en Miniflare) y recorrido en Chromium: docente en escritorio y dos teléfonos; el segundo ve el nombre de Ana deshabilitado. Al reabrir, el teléfono de Ana entra directo a jugar.
