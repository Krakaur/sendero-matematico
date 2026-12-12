# C27 · Identidad y medición — primera entrega

Web 0.29.2, publicada el 11 de diciembre de 2026 con autorización del autor («Fusiona ahora»). El autor arrancó C27 el 11 de diciembre de 2026 con dos indicaciones: resolver en el ciclo lo que fuera factible hacer bien, y probar cada juego de varias maneras: «¿revisaste que TODOS los botones, de todas las secciones funcionen?».

La respuesta era no. Hasta esta fecha se habían probado los juegos con recorridos dirigidos y con tres niños simulados, pero nadie había pulsado sistemáticamente cada control de cada sección. Esta entrega construye esa prueba, corrige lo que encontró y deja la sonda especificada para decisión del autor.

## 1. Barrido de controles

`tools/qa-botones/barrido.py` abre cada sección, enumera todos los botones, enlaces, selectores, casillas y desplegables visibles, y pulsa cada uno **desde un estado limpio**. Compara la página antes y después (dirección, contenido, diálogos, almacenamiento, anuncios, valores) y registra errores de página, diálogos de confirmación, descargas, ventanas nuevas y respuestas fallidas del servidor. Las pantallas nuevas que aparecen al pulsar (una partida, un panel, un diálogo) se recorren también, un nivel hacia dentro. Trabaja por tandas y continúa donde se quedó.

Cinco puntos de partida: perfil nuevo en teléfono; perfil con una partida terminada; escritorio; docente con un grupo en un aula local; estudiante que entró a ese grupo. Sólo servidores locales.

### Resultado

2 163 controles en 145 pantallas.

| Resultado | Controles | Lectura |
|---|---|---|
| Con efecto observable | 1 709 | Navegan, cambian la pantalla, abren un diálogo, descargan o guardan |
| Enlaces a archivos del propio juego | 242 de 242 responden | Ninguno roto |
| Omitidos por diseño | 299 | Campos de texto, controles deshabilitados y enlaces externos, que no se abren |
| Formularios que piden datos | 36 | Al enviarse vacíos, el navegador pide los datos; no se llenaron |
| Sin efecto observable | 71 | Todos explicados: enlace a la sección en la que ya se está, enlace de salto, casilla de condiciones ya aceptada, «Imprimir» (no observable sin impresora) |
| No reproducibles | 31 | Contenido aleatorio (talleres, razonamiento) o listas que cambian entre cargas |
| No pulsables por la herramienta | 12 | Río rápido: las boyas se mueven sin parar; se comprobó aparte que un toque real sí responde |
| **Con error** | **5** | **Un defecto real** (abajo) |

### Defecto encontrado y corregido

**«Quitar» fallaba para un número que nadie había tomado.** En «Mi grupo», quitar un lugar libre —o una tarjeta con código sin usar— respondía con error 503. El servidor intentaba cortar la presencia de ese lugar en la sala en vivo, pero un lugar libre no tiene huella de acceso y la sala rechazaba la solicitud. Sólo ocurre con las salas en vivo activas, que es la configuración de producción; las pruebas anteriores usaban lugares ya tomados o las salas apagadas. En producción no había grupos, así que nadie lo sufrió.

Corregido en `cloudflare/worker.mjs`: la sala sólo se consulta cuando el lugar tiene una huella real. Prueba nueva (`tests/c27-revoke-pending.test.js`) que falla sin la corrección, y comprobación en la interfaz contra el aula local.

### Observaciones menores, sin corregir

- Durante una ronda de Río rápido, el botón de sonido queda tapado por el juego: no se ve, pero el teclado puede llegar a él. No hay forma de apagar el sonido a media ronda.
- La casilla de condiciones, una vez aceptada, no se puede desmarcar al volver a abrir el diálogo. Es coherente, pero parece un control vivo.

### Lo que el barrido no cubre

- Los formularios no se llenaron ni se escribió en campos de texto: crear perfil, recuperar cuenta, registrar un estudio.
- Controles de contenido aleatorio (talleres y parte de razonamiento): cambian entre cargas y la herramienta no los vuelve a encontrar.
- Cada camino en modo carrera: las pantallas de preparación son iguales y se recorrió una.
- Segundo nivel de las secciones de docente y de estudiante en grupo: quedaron 16 y 57 pantallas en cola cuando se cerró la tanda. El primer nivel de ambas sí se completó.
- El barrido del estudiante en grupo se ejecutó a la vez que el de la docente, que quitó a ese estudiante: sus pantallas muestran una respuesta 401. Es interferencia de la prueba; queda por revisar qué ve un niño cuando lo quitan del grupo.
- Un solo navegador (Chromium), sin lector de pantalla y sin teléfono físico.
- Pulsar un botón y ver un cambio no demuestra que el cambio sea el correcto. Eso lo cubren las pruebas de cada función.

Un recorrido completo tarda cerca de una hora en este equipo.

## 2. Otras correcciones

- **Teléfono apaisado:** después de un error, el botón Comprobar (o la respuesta destacada) quedaba fuera de la vista. Ahora la pantalla se desplaza hasta él. Comprobado con el banco `tools/qa-condiciones`.
- **Historial de vínculos (auditoría, O09):** si un grupo acumulara más de 400 cambios, se conservan los más recientes en lugar de los más antiguos.

## 3. Ficha de la sonda

`docs/FICHA-SONDA-v1.md`. El borrador 0 proponía quitar el reloj y la corrección; el autor lo objetó y la versión 1 adopta su criterio: reloj activado por omisión y configurable, corrección configurable, tres modalidades de compañía, rango amplio en lugar de exigencia rebajada, y una regla de serie para no comparar configuraciones distintas. Quedan dos puntos por confirmar.

## 4. Publicación formal

- `docs/PROTOCOLO-DE-PUBLICACION.md`: regla del autor de adjuntar, en cada publicación formal, la declaración de uso de IA y la bitácora de autoría.
- `docs/DECLARACION-IA.md`: borrador de la declaración, para su revisión.
- `tools/release/adjuntos.py`: genera ambos documentos en PDF.
- `docs/imprimibles/ZENODO.md`: datos propuestos para el registro de las hojas y la guía, sin afiliación institucional.

## 5. Verificación

- `npm test`: 393 pruebas, 392 aprobadas, 1 omitida por diseño, 0 fallidas.
- Banco `tools/qa-condiciones`, respuesta escrita en teléfono apaisado y en teléfono chico: sin hallazgos.
- Todo en local. No se tomaron lecturas de cuotas de Cloudflare para estas corridas; se tomarán antes y después de publicar.

## 6. Lo que sigue en C27

Con la ficha cerrada: sonda en pantalla y en papel, tarjeta personal como enlace de un solo uso con QR, partidas abandonadas y contexto técnico (un solo cambio del formato de informes para las tres cosas), canal de investigación y aviso de privacidad.
