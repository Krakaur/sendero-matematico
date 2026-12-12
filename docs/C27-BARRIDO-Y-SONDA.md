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

## 7. Segunda entrega: pantalla del «Reto de la semana» en modalidad «solo»

Web 0.30.0, publicada el 11 de diciembre de 2026 con autorización del autor («Publica»). Paso 1 de los cinco de `PENDIENTES.md`, según `FICHA-SONDA-v1.md`.

### Qué hace

- **Entrada:** una tarjeta «Reto de la semana» en la pantalla de inicio, debajo de la portada, y la ruta `#reto`. La tarjeta dice si ya se hizo el reto de la semana y cuál fue el resultado anterior.
- **Preparación:** el resultado anterior de la misma serie («La vez anterior: 9 aciertos») o, si no hay, «Cualquier resultado cuenta». Un desplegable «Para la docente o la familia» con nivel (1 a 4), reloj (dos minutos o 24 retos sin reloj) y corrección (señal breve, sin señal, o respuesta correcta después de cada reto). Por omisión: nivel 1, reloj, señal breve. Cambiar una opción abre otra serie y se dice en pantalla.
- **Ensayo:** tres retos (uno de escribir, uno de tocar y otro de escribir), con corrección y explicación, que no cuentan. Después, un aviso «Ahora va el reto de verdad» y el botón que arranca el reloj.
- **Reto:** teclado numérico grande en pantalla; en mayor y menor se toca uno de los cuatro números. También responde al teclado físico. Reloj de dos minutos a la vista. Señal breve: una marca ✓ o ✗ sobre el reto y un sonido corto, sin mostrar la respuesta y sin detener el ritmo. Botón Escuchar permitido y anotado; sin pistas ni solución.
- **Resultados:** medalla por terminar y otra por superar el resultado anterior de la misma serie; aciertos, aciertos por minuto (`reto.ritmo.v1`) y precisión (`reto.precision.v1`), cada uno con su nombre; cada error con la respuesta correcta y su explicación. Sin calificación.
- **Reglas de la ficha (sección 10):** pantalla oculta o más de 60 segundos en un reto lo marcan como interrumpido, y el reloj se detiene mientras la pantalla está oculta; más de tres interrupciones marcan el reto como interrumpido; sin reloj, menos de 20 respuestas es incompleto; el segundo reto de la misma semana es repetición y no cambia la marca. Una partida que se deja a medias (salir, cambiar de sección o cerrar la página) se anota como abandonada con lo respondido.
- **Registro (sección 14):** cada reto guarda matriz, nivel, semilla, configuración, modalidad, apoyo usado, fechas, estado, versión del juego y cada respuesta con posición, habilidad, números, respuesta escrita, acierto, tiempo hasta la primera respuesta e interrupción. Se guarda en el dispositivo (`state.retos`, hasta 120 registros). Exportarlo y enviarlo es el paso 2.
- **Mi progreso:** lista de los últimos ocho retos. La gráfica por serie es el paso 3.

Archivos: `web/reto-run.js` (partida, funciones puras), `web/reto-view.js` (pantalla), `web/reto.css`; `web/reto.js` añade `retoTrial`; `web/bases.js` añade `basesDrawingHTML` para dibujar retos que se responden escribiendo.

### Decisiones

1. **Señal breve por omisión: confirmada por el autor** el 11 de diciembre, al autorizar la publicación. El sonido depende del botón general de sonido del juego, que está apagado por omisión; la marca visual aparece siempre. Queda por decidir si el sonido del reto debe encenderse solo.

Propuestas del asistente que el autor aún no ha confirmado:

- **Nivel.** Lo elige la persona adulta en el desplegable (por omisión, nivel 1). La colocación de la semana 0 (sección 13: forma de 24 sin reloj desde N1, avanzar con 20 o más) no se construyó en este paso.
- **Opciones en el dispositivo.** El desplegable para la docente o la familia anticipa una parte del paso 3, porque sin él una familia no podría cambiar el reloj ni la corrección. El paso 3 añadirá las opciones del grupo desde el panel docente.

### Defectos encontrados y corregidos al probar

- Con teclado físico, al comparar 1 con 10, escribir «1» quedaba esperando otra cifra sin límite. Ahora espera 450 ms y elige el 1.
- Si el niño tocaba una tecla de la pantalla con el ratón y luego pulsaba Enter, el foco seguía en esa tecla y Enter la repetía. Ahora las teclas no retienen el foco y Enter siempre envía la respuesta.

### Verificación

- `npm test`: 411 pruebas, 410 aprobadas, 1 omitida por diseño, 0 fallidas. Nuevas: `tests/c27-reto-run.test.js` (ensayo, respuestas, interrupciones, repetición, abandono, marca por serie, disponibilidad sin conexión).
- Recorridos en Chromium con el reloj de la página controlado: teléfono vertical (390 × 844), apaisado (844 × 390), escritorio (1280 × 800), sin reloj con corrección completa, pantalla oculta 30 s, salida, recarga a media partida, teclado físico, medalla por superarse y repetición semanal. En cada uno coinciden los aciertos y respondidos guardados con los esperados y no hubo errores de página.
- Todo en local. Cuotas de Cloudflare leídas antes y después: sin cambio.

### Límites

- Un solo navegador (Chromium). Sin teléfono físico, sin lector de pantalla, sin Firefox ni WebKit.
- El barrido de controles (`tools/qa-botones`) no se volvió a correr; la pantalla nueva no está en su recorrido.
- El reto no se envía todavía al aula ni se exporta: el formato de informes es el paso 2.

