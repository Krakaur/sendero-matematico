# C24 · El camino de la división y el banco de razonamiento 0.5.0

Web 0.27.0. Atiende, en este orden, las dos decisiones del autor del 10 de diciembre de 2026: primero el camino de la división; después, todas las correcciones que la auditoría C23 señaló en el razonamiento. Incluye la música para la sección de razonamiento.

## 1. El arroyo de los repartos (división)

**Decisión de diseño.** La división entra como camino propio, junto a sumas, restas y multiplicación, y no mezclada en un mismo juego. En la práctica intercalada, la evidencia favorece mezclar operaciones cuando el niño ya domina cada una por separado. Por eso la mezcla queda para un modo posterior.

**Dónde aparece.** En los cinco juegos aritméticos, con Android, Windows y web compartiendo el mismo código:

- Copa del río.
- A mi ritmo.
- Río rápido.
- Jugar juntos (salas locales y salas del aula).
- Tareas docentes: ronda de juego y paquete fijo.

**Contenido.**

- Hechos exactos, inversos de las tablas. No hay residuo: el residuo se razona en el banco y en la misión de paquetes.
- Divisor de 2 en adelante y cociente acotado por nivel (3, 5, 8 y 10).
- Dividendo máximo: 100.

**Opciones.** Cada distractor corresponde a un error típico:

- un grupo de más o de menos;
- confundir el cociente con el divisor;
- restar en lugar de dividir;
- duplicar el cociente.

**Apoyo en A mi ritmo.** El modelo reparte el dividendo en tantos grupos como indica el divisor. El niño ajusta cuántos van en cada grupo y ve si sobra o falta. La explicación comprueba con una multiplicación: «Si repartes 24 en 4 grupos iguales, a cada grupo le tocan 6. Comprueba: 4 × 6 = 24».

**Compatibilidad.** Los generadores publicados de los demás caminos no cambian:

- salas del aula (generador v1);
- paquetes fijos de sumas y restas.

La validación de informes acepta la división con su propio límite: dividendo de hasta 100 y respuesta exacta.

## 2. Banco de razonamiento 0.5.0

Las versiones publicadas son inmutables. El juego libre usa ahora solo la 0.5.0. Las versiones 0.3.0 y 0.4.0 siguen cargadas únicamente para validar informes anteriores.

Cifras del banco 0.5.0: 2 760 situaciones, 26 familias y 154 plantillas, en 1.1 MB (se comprime al transmitirse). En la versión anterior eran 6 630 situaciones de 148 plantillas. La fuente es `scripts/build-bank-05.py` y el manifiesto, `docs/BANK-MANIFEST-0.5.0.json`.

### Correcciones de la auditoría C23

| Hallazgo C23 | Corrección |
|---|---|
| V1 · Dato faltante con la misma respuesta y distractores absurdos | «Información suficiente» con cinco formas distintas. Lo que falta cambia según la situación: la cantidad por grupo, el número de grupos, entre cuántos se reparte o cuántos más tiene alguien. También hay situaciones en que no falta nada. Las alternativas son plausibles: un dato que ya se da, lo que se pregunta o un dato que no sirve. |
| V2 · En dos pasos, lo que se quita es igual al número de grupos | Las cantidades son independientes. Hay tres estructuras: grupos y retirada, suma por grupo y luego multiplicación, y compra con cambio. |
| V3 · Comparar números sin la otra cantidad entre las opciones | Las dos cantidades comparadas siempre aparecen entre las opciones. |
| V6 · Patrones que empiezan en el salto y siempre crecen | Hay patrones con desfase, decrecientes, multiplicativos (nivel 4) y con un término faltante en medio. |
| V7 · Distractores sin diagnóstico | Cada opción incorrecta lleva el error que la produce (campo `diagnosis`, 39 tipos). El informe docente muestra los tres errores más frecuentes al primer intento. |
| Non sequiturs | Se reescribieron las situaciones. Una prueba automática rechaza «quedan» junto a verbos de agregar. |
| Lengua | La generación verifica: concordancia («1 hora», «sobra 1»), punto decimal, ningún enunciado que empiece con cifra, «gises» y «losetas», «niñas y niños» y «estudiantes». |
| Clasificación | Se usa el vocabulario de la SEP: agregar, juntar, quitar, parte desconocida, completar, cantidad inicial desconocida, comparar e igualar. También grupos iguales, reparto, agrupamiento y división con residuo; fracciones; tiempo; contorno y superficie; datos. Los contextos son reales (escuela, campo, mar, tienda, cocina, comunidad, biblioteca, deporte). |
| Vacíos de la NEM | Hay cantidad inicial desconocida, residuo (cuántos se llenan, cuántos sobran, cuántos se necesitan), fracciones con nombre y notación (medios a décimos), recta numérica, tiempo con minutos y a. m./p. m., tablas, pictogramas con escala y moda. Del tipo C9 se incorporan al juego libre el contraste contorno–superficie y la proporcionalidad. |

Cuerpos y figuras geométricas siguen sin cubrirse. Requieren otra forma de juego (manipular figuras) y quedan pendientes.

## 3. Talleres, contenido 2

Los talleres libres y los de Jugar juntos usan un contenido nuevo. Las sesiones guardadas con el contenido 1 siguen siendo válidas. Las tareas asignadas por el docente conservan su contrato publicado (`assigned-workshop.js`).

- **Varias consignas por proyecto.**
  - Tres contextos por taller: balanza, canicas o semillas; mangos, lápices o semillas; vivero, sillas o huevos; pan, tortilla o amaranto; huerto, mantel o corral; cuatro conjuntos de datos; tres series; refugio, tianguis o lancha.
  - En «Datos» ya no se pide siempre «Manzanas y Peras» ni las dos primeras columnas. Unas veces se pregunta una diferencia y otras un total.
- **Explicaciones sin delatar la correcta.**
  - Las tres opciones tienen la misma forma y llevan números. La diferencia de longitud es de tres palabras como máximo.
  - Cada error es diagnóstico, por ejemplo: sumar en lugar de multiplicar, intercambiar filas y columnas, contar los cuadros en vez de la orilla, invertir la fracción o seguir el patrón en sentido contrario.
- **Progresión real.**
  - Las cantidades crecen con el nivel.
  - En el nivel 4 de fracciones aparece la equivalencia: separar 3/4 de un pan dividido en 8.
  - Los patrones bajan desde el nivel 3.
  - Las rutas tienen tres opciones por etapa desde el nivel 3, con una sola combinación correcta.

## 4. Problemas para pensar: visible, con voz y con música

- **Entrada propia.** El sendero «Problemas para pensar» de Explorar abre directamente el juego. Antes llevaba a los talleres. Los talleres conservan su propia entrada.
- **Pantalla del niño.**
  - Cabe en una sola pantalla, también en un teléfono de 320 × 568.
  - Ya no muestra etiquetas internas como «Relacionar cantidades».
  - El botón 🔊, junto al enunciado, lee el problema y sus opciones.
  - Los textos están dirigidos al niño: «Ver cómo se resuelve».
- **Música para pensar** (`web/music.js`):
  - Composición original, sintetizada en el propio juego. No usa archivos MIDI ni grabaciones, no requiere conexión y no depende de licencias de terceros. No es una copia de King of Math.
  - Pulso de 92 por minuto, re mayor y forma de 16 compases. Un tema breve se repite y la segunda parte varía en cada vuelta.
  - Bajo, arpegio tipo marimba, colchón suave y una sonaja discreta. No hay batería ni letra.
  - Mientras habla 🔊, la música baja al 20 %.
  - Suena solo con el sonido activado y se puede apagar aparte con ♫. Se detiene al salir del juego o al ocultar la app.

## 5. Verificación

- **Pruebas Node:** 373 en total (372 aprobadas, 1 omitida por diseño, 0 fallidas). Las nuevas son:
  - `c24-division`: generación, validación, rondas, tareas, salas y modelo de reparto.
  - `c24-bank-05`: coherencia y diagnóstico de cada situación, lengua, atajos de la C23, compatibilidad y validez de cada situación dentro de un informe.
  - `c24-workshops`: variedad, forma de las explicaciones, progresión y sesiones completas con el contenido 1 y el 2.
  - `c24-music`: tonalidad, forma, variación, prioridad de la voz y detención.
- **Banco de pruebas en navegador** (Chromium, Firefox y WebKit; cinco vistas; condiciones adversas):
  - División: 24 casos, sin errores de JavaScript y con respuesta en los cuatro juegos.
  - Problemas para pensar, talleres y misión: 18 casos, sin hallazgos.
  - Humo de los demás juegos: 8 casos.
- **Hallazgos ya conocidos que siguen presentes:**
  - Jugar juntos con cuatro jugadores en teléfono (C21 n.º 10).
  - En A mi ritmo, horizontal y después de un error, hay que desplazar para llegar a «Comprobar» (C21 n.º 8).
  - Cuadros largos en WebKit sin GPU (C21 n.º 12).
  - En la Copa, con el almacenamiento lleno simulado, los barcos se desplazan cuando aparece el aviso de guardado.
- **Cuotas de Cloudflare** (antes y después, en `qa-private/c24-2026-12-11/`): sin solicitudes al Worker público. D1 sin consultas en 24 horas, 311.3 kB.
- **Tamaño del Worker.** El Worker valida los informes con el mismo código del banco, así que crece:
  - Paquete subido, según el registro de despliegue de Cloudflare: de 3 758.76 KiB a 4 968.18 KiB (gzip: de 258.36 KiB a 375.80 KiB).
  - Arranque medido por Cloudflare al desplegar: de 11 ms a 19 ms.
  - Los límites vigentes de Workers Free son 64 MiB sin comprimir y 1 s de arranque (documentación de Cloudflare consultada el 10 de diciembre de 2026).
  - Medido tras el despliegue del 11 de diciembre (GitHub Actions 48812313231).

## 6. Pendiente

- Revisión del banco 0.5.0 por al menos dos docentes de primaria antes del piloto, como pide la C23.
- Versión 2 de los talleres asignados por el docente. Requiere un nuevo contrato de tarea.
- Cuerpos y figuras geométricas.
- La APK nativa (`native-android`) no incluye esta versión. La web y la APK de vista web sí.
- Observar en el piloto si la música atrae, sostiene o molesta.
