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

1. **Señal breve por omisión: confirmada por el autor** el 11 de diciembre, al autorizar la publicación. El sonido depende del botón general de sonido del juego, que está apagado por omisión; la marca visual aparece siempre.
2. **Nivel y sonido: confirmados por el autor** el 11 de diciembre, después de publicar («están bien como dices, por default»): el nivel lo elige la persona adulta, con nivel 1 por omisión, y el sonido del reto depende del sonido general.

Detalle de lo confirmado y propuesta aún sin confirmar:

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

## 8. Tercera entrega: guardado y envío del reto, registro de uso y colocación

Web 0.31.0, publicada el 12 de diciembre de 2026 con autorización del autor («Fusiono»), que cubrió la fusión, la **migración 0009** de la base del aula (una tabla nueva, sin tocar las existentes) y el **aviso de privacidad versión 2026-12-12**, que vuelve a mostrarse a quien ya había aceptado el anterior. Paso 2 de los cinco, más la colocación de la ficha (sección 13). El autor autorizó construirlo el 11 de diciembre («Ok, adelante»).

### Formato nuevo de informes: `sendero.informe-uso.v1`

Un solo informe por perfil con dos listas:

- **`retos`**: los registros del «Reto de la semana» (`sendero.reto-registro.v1`), completos, incompletos, interrumpidos o abandonados. Ahora llevan el perfil y el propósito (`semanal` o `colocacion`).
- **`usage`**: un registro por cada partida que se empieza (`sendero.uso.v1`): juego (`camino`, `rio`, `reto`), camino, modo, nivel, versión, inicio, fin, estado (`terminada` o `abandonada`), respuestas, tiempo de respuesta y contexto técnico.

**Partidas abandonadas.** Antes, una aventura que se dejaba por otra se borraba sin rastro y una ronda de Río rápido de la que se salía no se guardaba. Ahora queda constancia de que se empezó, cuántas respuestas hubo y cuánto tiempo, sin las respuestas mismas. Una carrera que nunca salió de la pantalla de preparación no cuenta como partida. Si la página se cierra a media ronda, al volver el registro se cierra como abandonado, sin fecha de fin.

**Contexto técnico grueso.** Siete categorías, ninguna identifica un aparato: plataforma (web, web instalada, Android, escritorio), familia del sistema, clase de pantalla (teléfono, tableta, computadora), control (táctil, ratón, mixto), rango de núcleos, rango de memoria y si había conexión. No se guarda el agente de usuario, el modelo, la resolución ni ningún identificador. El validador rechaza cualquier campo de más.

### Validación

`validRetoRecord` reconstruye la forma con la semilla del registro y compara cada respuesta con el reto de su posición; recalcula los resultados con `retoScore` y exige que coincidan. `validUsage` y `validContext` sólo admiten valores de listas cerradas. No cabe texto libre. La misma validación corre en el dispositivo, en el servidor y al recibir en el panel docente.

### Envío al aula

- Servidor: ruta `/use` y capacidad `use-v1`. Tabla nueva `use_records` (migración `0009_use_records.sql`), inmutable por aula, perfil, tipo e identificador, igual que las rondas. Hasta 4 retos y 20 registros de uso por envío.
- Estudiante: al terminar un reto y en cada sincronización se envía lo pendiente; el dispositivo anota el acuse. Un rechazo de contenido no bloquea las demás entregas.
- Docente: recibe por páginas y conserva en su dispositivo (`teacherRetos`, `teacherUsage`). En «Resultados» hay una tabla «Reto de la semana y uso» por estudiante: último reto, aciertos, aciertos por minuto, precisión, retos completos, prueba de nivel, partidas terminadas, partidas dejadas y minutos de juego. La gráfica por serie es el paso 3.
- Sin grupo: en «Mi progreso», el botón «Exportar retos y uso JSON» entrega el mismo informe.

### Investigación

Dos archivos nuevos en «Investigación», sólo para los números con autorización, con código seudónimo, sin nombres, sin perfil y sin hora exacta:

- `sendero.research-retos-csv.v1`: un renglón por respuesta del reto; cada renglón repite los resultados del reto con identificador, numerador y denominador (ficha, sección 11).
- `sendero.research-uso-csv.v1`: una partida por renglón, con estado, respuestas, tiempo y contexto técnico.

### Colocación (opcional)

En «Para la docente o la familia», «Buscar el nivel»: forma propia de 24 retos sin reloj por nivel (semana 0), empezando en el nivel 1. Con 20 aciertos o más se ofrece seguir con el nivel siguiente, en la misma sentada (sin repetir el ensayo) u otro día. El nivel de seguimiento es el primero en que se queda por debajo de 20 y queda elegido para el reto de la semana; la persona adulta puede cambiarlo. Una forma incompleta o abandonada no cuenta. La colocación no es marca personal ni ocupa el reto de la semana. Las formas de colocación tienen su propia semilla: generarlas no altera las formas semanales ya publicadas.

No construido: aplicar al inicio y al final la forma que corresponde al grado (ficha, sección 13), que depende del grado anotado por la docente.

### Aviso de privacidad (redactado por el asistente, aprobado por el autor)

Versión nueva `2026-12-12` en `web/privacidad.txt` y `web/condiciones.txt` (sólo cambia la versión de las condiciones). Tres cambios en el aviso: (1) en el dispositivo se guarda el registro de partidas empezadas con datos técnicos generales; (2) al unirse a un grupo también viajan el reto de la semana, el registro de partidas y esos datos técnicos, con la lista de categorías y la aclaración de que no se registra el modelo ni un identificador; (3) los proveedores operan servidores fuera de México. La frase del aviso inicial pasa a «sólo viajan tu número de lista, tus resultados y datos generales del dispositivo». `web/terminos.html` describe lo mismo.

### Verificación

- `npm test`: 419 pruebas, 418 aprobadas, 1 omitida por diseño, 0 fallidas. Nuevas: `tests/c27-uso.test.js` (contexto, registro de uso, validación de retos con 14 alteraciones rechazadas, informe, colocación, exportaciones de investigación) y `tests/c27-worker-use.test.js` (Worker y D1 locales: aceptación, repetición idéntica, inmutabilidad, contenido alterado, perfil ajeno, límites, lectura docente e intercambio completo con el cliente).
- La migración 0009 se aplicó con `wrangler` sobre una base local.
- Recorrido en Chromium sin aula: camino dejado por otro, Río rápido abandonado, prueba de nivel de dos niveles, exportación validada y recarga. 14 comprobaciones, sin fallas.
- Recorrido de extremo a extremo con el aula local (`wrangler dev --local`): la docente crea el grupo, un estudiante entra por el enlace, responde el reto, el envío llega, la docente lo ve en «Resultados» y exporta los dos CSV. 9 comprobaciones, sin fallas; ningún nombre viajó.
- Todo en local. Cuotas de Cloudflare leídas después: sin cambio atribuible.

### Límites

- El registro de uso cubre los caminos, Río rápido y el reto. No cubre talleres, misiones ni «Jugar juntos».
- Del contexto técnico del plan (A4) faltan los cuadros por segundo de la carrera y el tiempo entre toque y respuesta.
- La pantalla docente del reto es una tabla; sin gráfica ni opciones del grupo (paso 3).
- Una partida en pausa sigue «en curso» y no se envía hasta que se termina o se deja por otra.
- El respaldo cifrado conserva estos registros, pero su validación al restaurar no los revisa todavía.
- Un solo navegador (Chromium), sin teléfono físico. El barrido de controles no se volvió a correr.

## 9. Cuarta entrega: opciones del grupo y gráfica por serie

Web 0.32.0, publicada el 12 de diciembre de 2026 con autorización del autor («si»), que cubrió la fusión y la **migración 0010** de la base del aula: una columna nueva (`rooms.reto`), sin tocar datos existentes. Paso 3 de los cinco. El autor autorizó construirlo el mismo día («ok, adelante»). El aviso de privacidad no cambia: las opciones del grupo no son datos personales.

### Opciones del reto para el grupo

- **Docente:** en «Tareas», la tarjeta «Reto de la semana: opciones del grupo». Primero elige quién decide el reloj y la corrección: ella, para todo el grupo, o cada familia en su dispositivo (así empieza todo grupo). Si decide ella, elige reloj (dos minutos o 24 retos sin reloj) y corrección (señal breve, sin señal o respuesta correcta después de cada reto). La tarjeta dice siempre qué rige ahora y avisa que cambiar una opción abre una serie nueva.
- **Estudiante:** su dispositivo recibe las opciones en la siguiente sincronización, junto con las tareas y sin otra solicitud al servidor. En la preparación del reto, reloj y corrección quedan fijos, con el aviso «Tu docente eligió el reloj y la corrección para todo el grupo». Las opciones propias del dispositivo se conservan por si sale del grupo.
- **El nivel no es del grupo:** lo encuentra la prueba de nivel o lo elige la persona adulta en cada dispositivo, como confirmó el autor.
- **Servidor:** capacidad `reto-options-v1`; la lectura de `/tasks` añade el campo `reto`; la docente escribe por `/reto`. Sólo se aceptan los dos campos, con valores de listas cerradas.

### Gráfica por serie

En «Resultados», la tarjeta «Reto de la semana». Regla de la ficha (sección 3): una serie es un mismo nivel con las mismas opciones, y el panel no une dos series en una gráfica.

- Un bloque por serie, con su nombre («Nivel 1 · dos minutos · señal breve»), de la más reciente a la más antigua. Quien cambió de nivel o de opciones aparece en dos bloques.
- Por estudiante, en orden de lista: aciertos por minuto por semana y, al lado, la precisión (ficha, sección 11). Son dos gráficas, cada una con su escala; no hay dos escalas en un mismo eje.
- Dentro de una serie, las gráficas de aciertos por minuto comparten escala. La línea une sólo semanas seguidas: una semana sin reto deja un hueco. El último valor va rotulado.
- Cada punto se lee al pasar el puntero o al enfocarlo con el teclado («Semana 4: 3 aciertos por minuto (6 aciertos)»). «Ver los datos de esta serie» despliega la tabla completa.
- Sólo entran los retos que cuentan (completos y no repetidos); la nota al pie dice cuántos quedaron fuera. La prueba de nivel no entra.
- La tabla anterior queda como «Uso de los juegos»: último reto, retos completos, prueba de nivel, partidas terminadas, partidas dejadas y minutos.
- Colores comprobados con un validador de paletas (separación para daltonismo y contraste sobre el fondo). La medida nunca depende sólo del color: cada gráfica lleva su rótulo.

Archivos: `web/reto-series.js` (series y gráfica, funciones puras), `cloudflare/migrations/0010_reto_options.sql`; cambios en `web/reto.js`, `web/reto-view.js`, `web/aula-view.js`, `web/aula.css`, `web/classroom.js` y `cloudflare/worker.mjs`.

### Defecto anterior corregido

El panel docente se desbordaba a lo ancho en teléfono: en «Resultados», la página medía más del doble de la pantalla y había que desplazarla de lado. Ahora cada tabla se desplaza dentro de su tarjeta y la página no.

### Verificación

- `npm test`: 423 pruebas, 422 aprobadas, 1 omitida por diseño, 0 fallidas. Nuevas: `tests/c27-series.test.js` (opciones del grupo, prioridad del grupo sobre el dispositivo, series, gráfica) y más casos en `tests/c27-worker-use.test.js` (quién puede fijar opciones, rechazos, entrega al estudiante, devolución de la elección a cada dispositivo).
- La migración 0010 se aplicó con `wrangler` sobre una base local.
- Recorrido en Chromium con el aula local, 17 comprobaciones sin fallas: la docente fija «sin reloj · corrección completa»; el estudiante la recibe, ve las opciones fijas y responde los 24 retos; la docente ve la serie con su punto. Después, con datos sintéticos de cinco semanas, cuatro estudiantes y dos series: series separadas, orden de lista, lectura por puntero y por teclado, hueco en la semana que faltó, tabla de datos, teléfono sin desbordes y escritorio sin cambios.
- Regresión: los recorridos de los pasos 1 y 2 siguen pasando.
- Todo en local. Cuotas de Cloudflare leídas después: sin cambio atribuible.

### Límites

- **Calendario:** las semanas se cuentan desde el lunes 4 de enero de 2027 (ficha). Hasta esa fecha todo es «semana 1»: en diciembre sólo cuenta un reto por participante y la gráfica tendrá un punto. No se cambió; es decisión de la ficha.
- La gráfica está en el panel docente. «Mi progreso» del estudiante sigue con la lista de sus últimos retos.
- Las opciones del grupo son reloj y corrección. La docente no fija el nivel de cada estudiante ni anota el grado desde el panel.
- Un dispositivo sin conexión sigue con las opciones anteriores hasta que sincronice; sus retos quedarán en la serie anterior, que es lo correcto.
- La gráfica se probó con datos sintéticos de varias semanas; con datos reales sólo hay una semana.
- Un solo navegador (Chromium), sin teléfono físico ni lector de pantalla. El barrido de controles no se volvió a correr.

## 10. Primera prueba en un teléfono real

El 12 de diciembre de 2026, a petición del autor, se probó la web 0.32.0 publicada en un teléfono suyo conectado por USB: un Moto G7 Power (Android 10, Snapdragon 632, 3.66 GB de memoria, pantalla de 720 × 1520 que Chrome presenta como 360 × 629 con la barra de direcciones a la vista, Chrome 153). El recorrido lo hizo un guion desde la computadora, con toques inyectados por las herramientas de depuración de Chrome y de Android; no sustituye la prueba con el dedo de una niña o un niño, ni se oyó el sonido.

**Resultado: 28 comprobaciones bien y 2 por revisar, sin errores de página y sin una sola petición al servidor del aula.**

- El aviso es la versión 2026-12-12 y se acepta con dos toques. Con autorización expresa del autor para estas pruebas, el guion marcó la casilla de persona adulta; al terminar se borraron los datos de prueba y el aviso volvió a quedar sin aceptar.
- Reto de la semana: la pregunta y el teclado caben sin deslizar (teclas de 99 × 52 px); dos minutos de reloj midieron 118.5 s; salir de Chrome pausa el reto y el ítem a la vista queda como interrumpido; el registro, el resumen y el informe de uso pasan la validación, y el contexto técnico del aparato real se clasifica como teléfono, Android, táctil, 5 a 8 núcleos y 4 GB.
- Río rápido a 59 cuadros por segundo (mediana de 16.7 ms por cuadro, 3 cuadros de más de 33 ms). La partida abandonada queda registrada como tal.
- Del toque al cuadro siguiente: mediana de 15 ms, máximo de 44 ms en 27 toques.
- Ninguna sección se desborda a lo ancho.
- Primera carga con una conexión que Chrome clasificó como 3G (1.5 Mbps): primera pintura en 1.1 s y carga completa en 7.1 s, con 898 kB transferidos. La copia para jugar sin conexión (115 archivos, 10 MB) tardó entre 31 s y 2 min en completarse; después, la carga toma 0.6 s y la aplicación abre con la red apagada (red apagada por emulación, no con el modo avión).

**Por revisar 1, corregido en la 0.32.1.** En esa pantalla el botón «Aceptar y jugar» del aviso se veía a la mitad (53 %) y había que deslizar el aviso para alcanzarlo. En pantallas de menos de 700 px de alto el aviso ahora ocupa hasta 94 % del alto y lleva menos márgenes: en 360 × 629 el botón queda entero a la vista. En pantallas aún más bajas (320 × 568, teléfono apaisado) sigue haciendo falta deslizar; la casilla sí queda a la vista. Se descartó fijar el botón al borde inferior porque en esas pantallas tapaba la casilla.

**Por revisar 2, descartado.** El reloj pareció avanzar 2 s durante una ausencia de 8 s. Una segunda medición, tomada dentro de la página en el instante en que se oculta y en el que vuelve, dio el mismo valor en ambos (1:55) y un tiempo activo de 7.8 s en el registro tras 7.7 s de ausencia: el reloj se detiene al ocultarse. La diferencia de la primera medición era la demora de la orden enviada desde la computadora.

**Instalación.** No existe una APK al día: la última publicada es la nativa 0.4.0, de septiembre, y la envoltura de `android/` se compiló por última vez el 15 de septiembre (su verificación exige menos de 5 MB y `web/` pesa hoy 10.5 MB). Chrome reconoce la web como instalable, pero la instalación como aplicación (ventana propia) no se completó: la tienda del teléfono la rechazó con el mensaje «WebAPK service unknown_account». Quedó un acceso directo «Sendero» en la pantalla principal, que abre la web en Chrome con su barra y funciona sin conexión.

## 11. Web 0.32.1 publicada y APK instalada por USB

**Web 0.32.1**, publicada el 12 de diciembre de 2026 con autorización del autor («Si, pero…»): el aviso inicial compacto de la sección 10. Sin migraciones ni cambios en los textos legales. Pruebas: 424, 423 aprobadas y 1 omitida. El flujo de publicación terminó bien en sus tres etapas; los archivos públicos `core.js` y `sw.js` dicen 0.32.1 y `research-notice.css` coincide byte a byte con la fuente.

**APK.** El autor precisó que la conexión del teléfono es para probar la APK, instalada directamente por USB y sin tienda. La envoltura de `android/` (identificador `org.krakaur.sendero`) se puso al día: `versionCode` 3, `versionName` 0.32.1, el artefacto toma su nombre de la versión de la web, y la verificación compara todos los archivos de `web/` (también los de `assets/` y `vendor/`), exige que la versión de la APK sea la de la web y sube el límite de tamaño de 5 a 8 MB. La edición nativa (`org.krakaur.sendero.nativo`) pide Android 14 y no se instala en este teléfono (Android 10).

El flujo «Android package», que firma con la clave de publicación, no pudo lanzarse desde la sesión del asistente. La APK instalada se compiló aparte, con las mismas órdenes y versiones del SDK, y lleva una **clave de prueba**: 5 548 035 bytes, 118 archivos de la web idénticos a la fuente, sin permisos ni bibliotecas nativas, SHA-256 `23f0ff10…724b757`. Sirve para probar; para sustituirla por la firmada con la clave de publicación habrá que desinstalarla antes, porque Android no acepta una actualización con otra firma.

**Prueba de la APK en el Moto G7 Power** (toques por coordenadas; la APK de publicación no expone su WebView a la depuración):

- Instalación por `adb install`: correcta, sin avisos de la tienda.
- Arranque en frío en 1.0 a 1.35 s. Memoria total del proceso: 131 MB.
- El aviso inicial cabe entero, con el botón y la nota del responsable a la vista, y se acepta con dos toques. Tras cerrar la aplicación a la fuerza y abrirla de nuevo, no vuelve a aparecer: lo guardado persiste.
- Inicio, tarjeta del reto, pantalla de preparación y primer ítem con el teclado completo a la vista. Al salir con el botón de inicio y volver, el reto está en pausa.
- **Sin voz:** al tocar «Escuchar» aparece «Sin voz en español: pide que te lo lean.» El WebView de Android no ofrece síntesis de voz, así que la APK no lee las preguntas en ningún teléfono mientras la envoltura no traiga su propio puente de voz. El mensaje desplaza el teclado unos 33 px hacia abajo cuando aparece.
- **Sin red por diseño:** la envoltura no declara permiso de internet y bloquea toda petición que no sea a sus archivos. «¿Tienes una tarjeta con código?», «Crea tu grupo» y el envío de retos al grupo se muestran pero no pueden funcionar dentro de la APK; los informes salen sólo por archivo.
- Los botones de navegación del sistema casi no se distinguen sobre la barra inferior clara.

Al terminar se borraron los datos de la aplicación en el teléfono (`pm clear`), de modo que el aviso queda sin aceptar.

## 12. Android 10 en adelante: barras, icono, versión mínima y edición nativa

El 12 de diciembre de 2026 el autor pidió corregir el contraste de los botones del sistema, distinguir con iconos la aplicación del acceso directo de la web y dejar listas las ediciones de Android «por si encontramos Android 10, 11, 12, hasta la última versión vigente». La versión vigente es Android 17 (API 37); Android 18 está en beta.

**Envoltura (`org.krakaur.sendero`, compilación 4 de la 0.32.1).**

- **Barras del sistema en verde bosque** (`#163E35`, el `theme_color` de la web) con iconos claros, arriba y abajo. Es un solo aspecto desde Android 6: hasta Android 14 lo pinta el tema; desde Android 15, donde el sistema obliga a dibujar de borde a borde, la actividad pinta ella misma las franjas bajo las barras. Sin velo automático desde Android 10.
- **Icono propio y adaptable**: amanecer claro con montañas verdes y el sendero dorado, a sangre en la máscara del lanzador, con capa monocroma para los iconos temáticos de Android 13 y un dibujo plano para Android 6 y 7. El de la web sigue siendo el oscuro, así que el acceso directo de Chrome y la aplicación ya no se confunden.
- **Versión mínima del motor**: la web usa `structuredClone` y `Object.hasOwn`, que no existen antes de Chromium 98; con un WebView más viejo la pantalla quedaba en blanco 20 segundos. Ahora la envoltura lee la versión y, si es menor, explica a la persona adulta qué actualizar. El 98 sale de un repaso estático del código, no de una prueba con motores viejos; entre 98 y 107 algunas reglas de estilo (`:has`, `dvh`) no se aplican. Android 10, 11 y 12 salieron de fábrica con un WebView anterior al 98 (dato de memoria del asistente, que la matriz de emuladores confirmará), de modo que en esos teléfonos todo depende de que el componente se haya actualizado; en el teléfono de prueba, sin cuenta en la tienda, está en la 153.
- **Prueba instrumentada reescrita** para el juego actual (la anterior llevaba meses desfasada) y **matriz de emuladores** en el flujo «Android package»: Android 10, 11, 12, 13, 14, 15, 16 y 17. En las imágenes con WebView anterior al mínimo comprueba el aviso de actualización; en las demás, que el juego abre, acepta el aviso, entra al reto y conserva lo guardado tras recargar. Los pasos se validaron contra la web en una simulación de la envoltura; la matriz misma no se ha ejecutado todavía.
- Comportamientos por versión ya cubiertos y revisados: visibilidad de paquetes (Android 11), actividad exportada y reglas de copia (12), gesto de retroceso (13 y 16), borde a borde (15 y 16). De los cambios de Android 17 que alcanzan a todas las aplicaciones (límites de memoria por aplicación, audio en segundo plano), ninguno toca lo que hace la envoltura, que pausa el WebView al salir; no se ha probado todavía en un Android 17. Apuntar a la API 37 queda para cuando Google Play lo exija.

Instalada en el Moto G7 Power (Android 10) sobre la anterior: las barras y el icono se ven como se describe.

**Edición nativa (`org.krakaur.sendero.nativo`, 0.4.1).** El mínimo baja de Android 14 a **Android 10** (API 29). No usaba ninguna función posterior: compila y pasa Lint y sus 8 pruebas unitarias sin cambios de código. Se añadieron botones oscuros sobre su barra crema. Instalada en el mismo teléfono: abre en la pantalla de perfiles, sin caídas. Su contenido sigue siendo el de septiembre.

Ambas APK llevan la clave de prueba.

**Voz.** Android tiene síntesis de voz del sistema desde la versión 1.6 (API 4, 2009), con español entre sus cinco idiomas de origen. El teléfono de prueba trae el motor de Google como aplicación del sistema, actualizado ese mismo día, con el sistema en español; Chrome en ese teléfono ofreció voces locales `es-ES` y `es-US`. Lo que falta en la APK no es la voz sino el paso: el WebView no la expone a la página.

**Red: la contradicción y su salida propuesta.** El aviso que la propia APK muestra dice que, si hay grupo, viajan el número de lista y los resultados; pero la envoltura no puede enviar nada. Propuesta, pendiente de decisión del autor: red sólo hacia el servidor del aula y sólo cuando una persona adulta vincula el dispositivo a un grupo; todo lo demás sigue bloqueado. Pide el permiso de internet (no muestra ventana al instalar), una lista de un solo servidor en la envoltura, añadir el origen de la APK a los orígenes permitidos del servidor y ocultar en la APK «Jugar juntos» por enlace, que depende de un tercero.

