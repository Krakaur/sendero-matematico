# C15 · Misión «Preparar paquetes para compartir»

Web 0.20.0, caché `sendero-0.20.0-mission-packets-c15`. Ciclo del 29 de noviembre de 2026, a partir del relevo C14. Sin cambios en el Worker ni en D1. El cambio de entrada que acompaña a esta versión está en [C16 · Entrada a la versión publicada](C16-ENTRADA.md).

## Por qué esta misión

El autor ha señalado que las mejoras se concentraron en la carrera y dejaron atrás el razonamiento. El relevo proponía empezar por la misión M02 de `MISIONES-Y-EVIDENCIAS.md`. Antes de diseñarla se midió el contenido existente:

- de 6 630 problemas y variantes del banco, las 1 280 situaciones de división eran todas exactas;
- el taller «La cosecha compartida» exige siempre un reparto exacto.

Ningún contenido jugable pedía interpretar un resto. Es justamente lo que nombra el PDA de cuarto grado («reconoce al cociente y al residuo como resultado de una división»). También es lo que M02 propone para resistir la asociación superficial entre una palabra y una operación.

Filas de la matriz: F3-G2-C03, F4-G3-C03 y F4-G4-C03. La correspondencia es parcial, porque la misión trabaja agrupamiento con resto en contexto. No cubre el algoritmo escrito, los divisores de dos cifras, el reparto entre personas ni la elección entre multiplicar y dividir.

## Qué hace el niño

Cada misión tiene cuatro retos, sin reloj ni rivales:

| Papel (sólo lo ve el docente) | Qué cambia | Para qué |
|---|---|---|
| Con resto | Una historia con resto y una de tres preguntas | Interpretar el resto en contexto |
| Mismas cantidades, otra pregunta | El mismo total y el mismo tamaño, con otra pregunta | La transferencia que pide M02: la respuesta depende de la pregunta |
| Sin resto | No sobra nada | Evitar que «siempre sobra algo» se vuelva regla |
| Situación nueva | Otro contexto; la mitad de las veces conserva el total y cambia el tamaño | Comprobar fuera de la historia inicial |

Para una misma cantidad, las tres preguntas posibles piden:

- cuántos recipientes salen llenos (el cociente);
- cuántos recipientes hacen falta para que todo viaje (el cociente más uno);
- cuántos objetos sobran (el resto).

Cada pregunta tiene tres redacciones por contexto, elegidas según la semilla, para que ninguna palabra lleve siempre a la misma operación. Hay cuatro contextos: sobres de semillas, cajas de naranjas, lanchas para cruzar el río y collares de cuentas.

El generador descarta las cantidades ambiguas. La respuesta nunca coincide con el total ni con el tamaño del recipiente. El cociente, el cociente más uno, el resto y lo que falta para completar otro recipiente son números distintos, así que cada error típico se distingue de la respuesta correcta y de los demás errores.

Antes de responder, la etiqueta del reto dice siempre «Lee y responde»: no delata si hay resto.

El niño escribe la respuesta. Puede abrir antes la **mesa de paquetes**, donde agrupa los objetos y decide qué hacer con lo que queda. Abrir la mesa no resta.

- **Si acierta sin la mesa,** se le pide mostrarlo en ella. Esa construcción es la explicación que propone M02. Cuando la pregunta es por recipientes llenos o por lo que sobra, también se acepta poner el resto en un recipiente incompleto, y se registra cuál de los dos arreglos presentó.
- **Si se equivoca la primera vez,** recibe una orientación específica para su error.
- **Tras la segunda respuesta incorrecta,** se muestra la solución destacada y el niño la arma en la mesa antes de seguir.

Los niveles 1 a 3 cambian las cantidades: cocientes de 2–5, 3–7 y 5–9, y totales de hasta 79. No equivalen a grados escolares. Al terminar una misión se puede volver a elegir nivel. La pantalla final muestra cuántas historias resolvió y cuántas mesas armó, sin recuentos de déficit.

## Qué ve el docente

Cada reto conserva por separado:

- la primera respuesta y su categoría de error;
- si la mesa estaba abierta al responder;
- la mesa presentada después y si coincide con la historia;
- la secuencia completa de acciones.

Las etiquetas dicen qué pasó: «Correcta al primer intento», «Correcta al primer intento, con la mesa abierta», «Correcta al segundo intento, con orientación» y «Solución mostrada».

El panel docente cuenta sólo la última misión cerrada de cada estudiante, para que nadie pese más por jugar más. Una misión que llega con dos códigos de perfil se cuenta una vez. El panel muestra:

- Si cada estudiante dio el mismo número a las dos preguntas con las mismas cantidades, señal de responder sin leer qué se pregunta, o si las distinguió.
- Tarjetas por tipo de pregunta, con la respuesta y la mesa por separado. El reto «mismas cantidades» se informa aparte, porque llega después de una explicación que muestra el cociente y el resto.
- Una tabla de estudiantes por tipo de pregunta, con el número que dio cada uno, el esperado y qué pasó después. La tabla se desplaza dentro de su recuadro en pantallas pequeñas.
- Cada misión desplegada hasta la acción concreta.

Las misiones se entregan **por archivo** (`sendero-misiones.json`), igual que los proyectos del taller. Las copias idénticas se cuentan una vez. La validación reproduce la lista de eventos desde una misión en blanco, así que un registro alterado se rechaza. Si un archivo es inválido, la importación dice cuál y no incorpora ninguno. La entrega automática por aula requeriría ampliar el Worker y queda fuera de este ciclo.

## Revisión independiente

Tres revisores trabajaron sin conocer la valoración del coordinador. Los tres dieron el mismo veredicto: **aceptar con reservas**.

- **Profesor.** La aceptó como actividad sobre el significado del resto en problemas de agrupamiento, no como M02 completa. Señaló cuatro problemas: la etiqueta previa delataba la respuesta, las redacciones fijas recreaban la asociación entre palabra y operación, las etiquetas docentes se prestaban a malentendidos y los niveles no estaban bien graduados. También notó que no hay reparto entre personas ni multiplicación.
- **Crítico.** Probó 6 000 misiones aleatorias, que suman 765 816 estados, y la validación nunca rechazó una sesión legítima. Encontró cuatro problemas: en el 41 % de las misiones la respuesta coincidía con un número del enunciado, un informe podía alterarse sin que la validación lo notara, el nivel quedaba fijo tras la primera misión y una misión importada con dos códigos contaba doble.
- **Diseñador.** A 360×640, «Responder» quedaba bajo el pliegue, acertar se veía igual que equivocarse y el «¡Lo lograste!» quedaba fuera de la vista. Propuso un teclado propio, animaciones de trayecto e ilustraciones por contexto.

Todo lo anterior se corrigió, salvo lo que se indica en «Límites conocidos».

**Desacuerdos que se conservan:**

- El diseñador pidió quitar la construcción obligatoria tras un acierto de memoria, porque repetir toques no aporta razonamiento. El profesor la considera la evidencia de construcción que pide M02. Se mantuvo, y se aceptó además el arreglo con un recipiente incompleto.
- El crítico sostiene que un recuento sin denominador por estudiante se leerá como porcentaje de la clase. Por eso el panel cuenta ahora la última misión de cada estudiante y dice de cuántos estudiantes proceden los datos.

## Verificación

**Pruebas automáticas.** `npm test` da 333 pruebas: 332 aprobadas, 0 fallidas y 1 opcional omitida, la misma que antes del ciclo. Incluyen `tests/c15-mission-packets.test.js` (misión) y `tests/c16-entry.test.js` (entrada).

**Navegador.** Chromium con un servidor local en loopback y perfiles sintéticos 000150–000158, sin aula vinculada. Hubo dos recorridos:

- **Primera versión.** Cuatro estudiantes con trayectorias distintas y una docente que importó sus cuatro archivos. Reimportar no duplicó nada, y la recarga a mitad de misión no la alteró.
- **Versión integrada.** Un estudiante completó una misión a 360×640 y una docente importó su informe a 320 px. En ambos recorridos:
  - no hubo errores de página ni solicitudes a otros orígenes;
  - no hubo desbordamiento horizontal;
  - ningún control midió menos de 44 px.

**Transición.** Las mediciones de la entrada están en [C16](C16-ENTRADA.md):

- de 0.19.0 a esta versión, la primera apertura muestra 0.20.0 y conserva la respuesta pendiente, con 270 KB de descarga en lugar de 9,2 MB;
- con la red colgada, la versión guardada arranca en 0,26 s;
- con conexión parcial no se mezclan versiones.

## Límites conocidos

- No hay problemas de reparto entre personas ni de multiplicación, así que el niño todavía no elige entre operaciones. Tampoco está el ejemplo de M02 «24 semillas en sobres de 4 y de 6». Es el siguiente paso curricular.
- La misión no pide representar la división escrita (a ÷ b = c) ni usar divisores de dos cifras.
- Siguen pendientes las propuestas visuales mayores del diseñador: un teclado numérico propio, objetos que viajan de la bandeja al recipiente, el cierre del recipiente por contexto e ilustraciones por contexto.
- La entrega es por archivo; no hay recepción automática en el aula.
- La primera apertura de un jugador que todavía tiene la versión 0.19 y una conexión parcial la sirve el service worker publicado de 0.19, que no puede corregirse desde aquí. Ver C16.
- Las etiquetas describen esta misión con perfiles sintéticos. No acreditan comprensión infantil, preferencia ni aprendizaje: eso requiere el estudio que el autor decida.
- La barra superior desbordaba 4 px a 320 px en todas las páginas antes del ciclo. Se corrigió con una regla para pantallas de 340 px o menos.

## Consumo y cuotas

Todo el trabajo fue local: pruebas de Node, servidores en 127.0.0.1 y Chromium. Ninguna solicitud llegó al Worker `sendero-aula` ni a D1. El CI del pull request ejecutó `npm test` y un despliegue simulado de Wrangler, que no usa la cuenta. Esta sesión no tiene acceso al panel de Cloudflare, así que **no se registraron lecturas de cuota antes ni después**, como exige `AGENTS.md`. El consumo atribuible es cero por diseño, pero no está comprobado en el panel. Fusionar con `main` despliega el Worker y publica la web; antes de hacerlo, alguien con acceso al panel debe registrar solicitudes, CPU, almacenamiento y operaciones de D1.
