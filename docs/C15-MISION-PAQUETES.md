# C15 · Misión «Preparar paquetes para compartir»

Web 0.20.0, caché `sendero-0.20.0-mission-packets-c15`. Ciclo trabajado el 29 de noviembre de 2026 a partir del relevo C14. Sin cambios en el Worker ni en D1.

## Por qué esta misión

El autor ha señalado que las mejoras se concentraron en la carrera y dejaron atrás el razonamiento. El relevo proponía empezar por la misión M02 de `MISIONES-Y-EVIDENCIAS.md`. Antes de diseñarla se midió el contenido existente: de 6 630 problemas y variantes del banco, las 1 280 situaciones de división eran todas exactas, y el taller «La cosecha compartida» exige siempre un reparto exacto. Ningún contenido jugable pedía interpretar un resto, que es justamente lo que el PDA de cuarto grado nombra («reconoce al cociente y al residuo como resultado de una división») y lo que M02 propone para resistir la asociación superficial entre una palabra y una operación.

Filas de la matriz: F3-G2-C03 (repartos con divisor menor que 10 y dividendo de dos cifras), F4-G3-C03 (reparto y agrupamiento; cuántas veces cabe el divisor) y F4-G4-C03 (cociente y residuo). La correspondencia es parcial: la misión trabaja agrupamiento con resto en contexto, no el algoritmo escrito ni divisores de dos cifras.

## Qué hace el niño

Cada misión tiene cuatro retos, sin reloj ni rivales:

| Papel | Qué cambia | Para qué |
|---|---|---|
| Reto con resto | Una historia con resto y una de tres preguntas | Interpretar el resto en contexto |
| Mismas cantidades, otra pregunta | Mismo total, mismo tamaño, pregunta distinta | Transferencia que exige M02: la respuesta depende de la pregunta, no de la operación |
| Reparto exacto | No sobra nada | Evitar que «siempre sobra algo» se vuelva una regla |
| Situación nueva | Otro contexto y otras cantidades | Comprobar fuera de la historia inicial |

Las tres preguntas para una misma cantidad son: cuántos recipientes llenos salen (cociente), cuántos hacen falta para que todo viaje (cociente más uno) y cuántos objetos sobran (resto). Hay cuatro contextos (sobres de semillas, cajas de frutos, lanchas para cruzar el río y collares de cuentas), cada uno con su propia apariencia. Cada misión incluye siempre un reto en que el resto obliga a usar otro recipiente. Las cantidades se eligen de modo que el cociente, el cociente más uno y el resto sean números distintos, para que cada error típico se distinga del resto.

El niño escribe la respuesta (campo numérico con botones − y +). Puede abrir la **mesa de paquetes** antes de responder: los objetos sueltos pasan a recipientes de uno en uno con «Llenar», y lo que queda puede ponerse o no en un recipiente incompleto. Abrir la mesa no resta. Si responde bien sin la mesa, se le pide mostrarlo en la mesa; esa construcción es la explicación que propone M02. Si la primera respuesta es incorrecta, recibe una orientación específica para su error (por ejemplo, «Con 6 cajas caben 30 frutos, y hay que guardar todos los frutos») y se abre la mesa. Tras una segunda respuesta incorrecta se muestra la solución, centrada y destacada, con su explicación, como pidió el autor en septiembre.

Los niveles 1 a 3 cambian el tamaño de las cantidades (totales hasta 62); no equivalen a grados escolares.

## Qué ve el docente

Cada reto conserva por separado:

- la primera respuesta y su categoría de error (contó los recipientes llenos y dejó fuera lo que sobraba, contó como lleno un recipiente incompleto, respondió con lo que sobra, respondió con los recipientes llenos, respondió con lo que falta para completar otro, añadió un recipiente sin que sobrara nada u otra respuesta);
- si la mesa estaba abierta al responder y cómo estaba en ese momento;
- la mesa presentada después y si coincide con la historia;
- la secuencia completa de acciones.

La lectura del alumno se resume en cuatro etiquetas de respuesta: sin ayuda, con la mesa, tras revisar y no resuelto. «Con la mesa» no es un error. La construcción se informa aparte.

El panel docente agrupa los retos cerrados por tipo de pregunta (lo que sobra obliga a usar otro recipiente, lo que sobra no completa otro, la respuesta es lo que sobra, no sobra nada). Indica cuántos retos y de cuántos perfiles proceden, cómo se reparten las etiquetas, qué primeras respuestas equivocadas aparecieron y una pregunta posible para el aula. Después muestra a cada estudiante por número de lista, grado y grupo, hasta cada acción. Los recuentos son de retos, no de estudiantes, y el panel lo dice.

Las misiones se entregan **por archivo** (`sendero-misiones.json`), igual que los proyectos del taller: «Descargar mis misiones» en el alumno y «Recibir misiones de estudiantes» en el docente. Las copias idénticas se cuentan una vez y un registro alterado se rechaza. La entrega automática por aula requeriría ampliar el Worker y queda fuera de este ciclo.

## Verificación

**Pruebas automáticas.** `tests/c15-mission-packets.test.js` añade siete casos. Recorren 9 000 semillas (tres niveles × 3 000) comprobando la estructura de los cuatro retos y que las respuestas típicas sean distinguibles. También cubren las tres preguntas sobre una misma cantidad; tres trayectorias sintéticas que el docente distingue; la solución tras dos errores; el rechazo de acciones imposibles y registros alterados; la fusión de informes y el respaldo cifrado; y el escape de texto en las vistas. Batería completa (`npm test`): 320 pruebas, 319 aprobadas, ninguna fallida, una opcional omitida (la misma que antes del ciclo).

**Recorrido en navegador.** Chromium, servidor local en loopback, perfiles sintéticos 000150–000155, sin aula vinculada. Cuatro estudiantes jugaron misiones completas con trayectorias distintas:

| Perfil | Trayectoria | Resultado registrado |
|---|---|---|
| 000151 | Responde de memoria y luego arma la mesa | 4 sin ayuda; 4 construcciones coinciden |
| 000152 | Abre la mesa, arma y responde | 4 con la mesa; 4 coinciden |
| 000153 | Primero ignora el resto y luego revisa con la mesa | 3 tras revisar, 1 con la mesa |
| 000154 | Dos errores en el primer reto, recarga a mitad de misión y presenta dos mesas incorrectas | 1 no resuelto, 3 sin ayuda; 2 construcciones coinciden |

La recarga no alteró la misión y una segunda recarga no duplicó el cierre. La docente 000150 importó los cuatro archivos: 4 misiones de 4 perfiles. Reimportarlos no duplicó nada. Sin errores de página y sin solicitudes a otros orígenes. Sin desbordamiento horizontal a 360 px ni a 320 px. Ningún control de la misión mide menos de 44 px.

**Transición desde la versión publicada.** En un banco local con service worker, un navegador con 0.19.0 instalada y una respuesta pendiente abrió el enlace después de publicar 0.20.0. La primera apertura mostró 0.20.0 sin aviso de actualización y la respuesta pendiente se conservó. La actualización descargó de nuevo la caché completa: 9,2 MB en 97 respuestas.

## Límites conocidos

- **Conexión parcial al actualizar.** Con una conexión construida que entrega `index.html`, `app.js` y las hojas de estilo, pero corta los demás módulos, 0.20.0 no arranca durante tres aperturas seguidas; los datos se conservan. Lo mismo ocurre con cualquier versión que añada un módulo, porque el service worker de 0.19.0 elige red o caché archivo por archivo. Es el hallazgo C14.LEGACY_SW_TRANSITION y conviene resolverlo con un cambio de versión coherente (manifiesto de versión, descarga de lo modificado y cambio completo) antes de publicar o junto con esta versión.
- La entrega es por archivo; no hay recepción automática en el aula.
- La misión no pide todavía representar la división escrita (a ÷ b = c) ni divisores de dos cifras.
- Las etiquetas describen esta misión con perfiles sintéticos. No acreditan comprensión infantil, preferencia ni aprendizaje; eso requiere el estudio que el autor decida.
- La barra superior desbordaba 4 px a 320 px en todas las páginas antes del ciclo; se corrigió con una regla para pantallas de 340 px o menos.

## Consumo y cuotas

Todo el trabajo fue local: pruebas Node, servidor `python -m http.server` en 127.0.0.1 y un servidor de pruebas Node propio. Ninguna solicitud llegó al Worker `sendero-aula` ni a D1. Esta sesión no tiene acceso al panel de Cloudflare, así que **no se registraron lecturas de cuota antes ni después**, como exige `AGENTS.md`. El consumo atribuible es cero por diseño, pero no está comprobado en el panel. Antes de publicar, alguien con acceso al panel debe registrar solicitudes, CPU, almacenamiento y operaciones de D1. La única salida a la red fue una lectura de `core.js` en GitHub Pages para confirmar la versión publicada.

## Revisión

Pendiente de completar con los dictámenes del profesor, el diseñador y el crítico.
