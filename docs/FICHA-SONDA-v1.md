# Ficha del «Reto de la semana» (sonda de seguimiento) · versión 1

Estado: **especificación cerrada con el autor el 11 de diciembre de 2026.** Sustituye al borrador 0. Construido hasta ahora: el generador de formas y el cálculo de resultados (`web/reto.js`), la pantalla en modalidad «solo» (`web/reto-view.js`, `web/reto-run.js`), la colocación, el envío al aula y la exportación (`web/usage.js`), con pruebas. También las opciones del grupo desde el panel y la gráfica por serie (`web/reto-series.js`). Faltan la forma del grado al inicio y al final, el papel y las otras modalidades.

## Qué cambió respecto del borrador 0 y por qué

El borrador 0 proponía quitar el reloj, quitar la corrección y presentar la sonda como algo que «no es un juego». El autor lo objetó con tres argumentos, que esta versión adopta:

1. **El borrador le atribuía una objeción que no hizo.** Lo que dijo fue que tres cifras bajo límite de tiempo eran mucho pedir en tercero. Objetó la dificultad, no el reloj.
2. **Facilitar no es poner un techo.** Si la población tiene dificultades, se toman las medidas para facilitar el aprendizaje, pero no se rebaja la exigencia de antemano. La solución es ampliar el rango: que cuente lo mismo el reto de quien resuelve cuatro que el de quien resuelve cuarenta.
3. **Lo debatible lo decide quien aplica.** Reloj, corrección y competencia son asuntos en los que la pedagogía está dividida. El programa no toma partido: ofrece la opción, con un valor por omisión, y la docente o la familia eligen.

La medición con tiempo fijo es, además, la forma clásica de la medición basada en el currículo, y es el enfoque de las herramientas que inspiran este proyecto.

## 1. Qué es

Un reto breve, una vez por semana, con las mismas actividades de «El nido de los números»: contar, decir qué número sigue y cuál va antes, comparar, formar con grupos de diez y completar la decena. No sustituye a los juegos ni a la práctica: se suma a ellos y ocupa unos minutos.

Su diferencia con la práctica es una sola: **de una semana a otra no cambia nada más que el niño**. Mismo nivel, misma composición, mismas condiciones. Por eso sirve para ver una trayectoria.

Se presenta dentro del juego como «Reto de la semana», con marca personal: cada quien compite primero con su resultado anterior. No se califica.

## 2. Tres variables que no se mezclan

- **Grado escolar** del participante: lo anota la docente por número de lista.
- **Nivel del reto** (N1 hasta 10, N2 hasta 20, N3 hasta 50, N4 hasta 100): decisión didáctica del programa, no nomenclatura de la SEP.
- **Contenido curricular**: en esta versión, estudio del número de primer grado.

## 3. Opciones de quien aplica

| Opción | Por omisión | Alternativas |
|---|---|---|
| Reloj | **Activado**: dos minutos, con el tiempo a la vista | Desactivado: 24 retos, sin tiempo a la vista |
| Corrección | **Señal breve al responder y explicación al terminar**: un sonido y una marca dicen si acertó; al acabar ve sus errores con la respuesta correcta | Sin señal; o corrección completa después de cada reto |
| Compañía | **Solo**, contra su marca anterior | Rivales virtuales; equipo con rivales reales |

**Regla de serie.** La configuración se anota en cada reto. Una serie es un conjunto de retos con la misma configuración; si la docente la cambia, el panel abre una serie nueva y no une las dos en una misma gráfica. La libertad de elegir es completa; lo único que el programa no hace es comparar lo que no es comparable.

Rivales virtuales y equipo existen ya en los juegos (la copa y las salas). En el reto se construyen después de la modalidad «solo» (punto por confirmar).

## 4. Con reloj: tiempo fijo y rango amplio

- Dos minutos. La forma tiene 48 retos, más de los que casi nadie alcanza a responder, para que no haya techo.
- Los retos van en ciclos de ocho que recorren todas las habilidades, de modo que quien responde ocho y quien responde cuarenta han visto la misma mezcla.
- Vale cualquier resultado: cuatro aciertos son un reto cumplido. La medalla es por terminar y por superar la marca propia, no por alcanzar una cifra.

## 5. Sin reloj: 24 retos

Los tres primeros ciclos de la misma forma. El programa mide el tiempo en segundo plano, sin mostrarlo.

## 6. Matriz de la forma

Por cada ciclo de ocho retos, en este orden fijo:

| Posición | N1 (hasta 10) | N2 (hasta 20) | N3 (hasta 50) | N4 (hasta 100) |
|---|---|---|---|---|
| 1 | Contar | Contar | Formar | Formar |
| 2 | Qué sigue | Qué sigue | Qué sigue | Qué sigue |
| 3 | Mayor | Mayor | Mayor | Mayor |
| 4 | Completar | Formar | Sucesión de 2, 5 o 10 | Sucesión de 2, 5 o 10 |
| 5 | Qué va antes | Qué va antes | Qué va antes | Qué va antes |
| 6 | Contar | Completar | Completar | Completar |
| 7 | Menor | Menor | Menor | Menor |
| 8 | Completar | Sucesión de 2, 5 o 10 | Formar | Sucesión de 2, 5 o 10 |

En N3 y N4, uno de cada tres retos de «sigue» y «antes» cruza una decena, y en N4 uno de cada tres de «mayor» y «menor» usa cifras invertidas (47 y 74).

Contar colecciones llega a 20 en esta versión. Con semillas más pequeñas agrupadas de diez en diez se puede llegar a 50 en pantalla; se probará primero en la práctica (niveles 3 y 4 del camino) y, si se lee bien en teléfono, pasará al reto en una versión nueva de la matriz.

## 7. Formas paralelas

Cada semana se genera una forma con una semilla (nivel, semana): misma matriz, sin retos repetidos dentro de la forma y sin repetir el de la misma posición de la semana anterior. En N1 los números llegan sólo a 10 y no hay 48 retos distintos: en la forma larga algunos se repiten; es un límite del nivel, no un defecto de la semilla. La equivalencia entre formas es un supuesto de construcción; se comprobará con el ensayo simulado de C29 y en el piloto.

## 8. Respuesta

Escrita, con un teclado numérico grande en pantalla; en mayor y menor se toca uno de los números mostrados. Escribir cifras es contenido de primer grado y elimina el acierto por azar de las opciones. En papel, misma matriz y respuesta escrita. Pantalla y papel no se tratan como equivalentes: cada serie usa una sola modalidad.

## 9. Apoyos y corrección

- Permitido: el botón Escuchar o la lectura en voz alta por la docente. Se anota cuál se usó.
- No permitido durante el reto: pistas, solución, ayuda de otra persona, objetos para contar.
- Antes del primer reto hay tres de ensayo, con corrección, que no cuentan.
- **Señal breve y explicación al terminar** (por omisión): al responder, un sonido corto y una marca indican acierto o error, sin mostrar la respuesta correcta; al acabar, el niño ve cuántos acertó, su ritmo y cada error con la respuesta correcta y su explicación. Es el modelo que el autor describe en los juegos de referencia: dos sonidos breves y distintos durante la partida, y el detalle al final.
- **Sin señal** (opción): cada respuesta se confirma sin decir si fue correcta.
- **Corrección completa inmediata** (opción): tras cada reto se muestra la respuesta correcta. El tiempo de leerla no cuenta para el ritmo.

Por qué la explicación va al final por omisión: con reloj, quien se equivoca perdería tiempo leyéndola, y el resultado mezclaría precisión con velocidad de lectura; además, cada explicación enseña algo para el reto siguiente. La señal breve no tiene esos costos: no se lee y no revela la respuesta. En la práctica y en los juegos la corrección sigue siendo inmediata y completa, como hasta ahora.

## 10. Interrupciones y abandono

- Si la pantalla se oculta o pasan más de 60 segundos en un reto, ese reto se marca como interrumpido.
- Un reto de la semana con más de tres interrupciones se marca como interrumpido.
- Sin reloj, menos de 20 respuestas es un reto incompleto: se guarda, se exporta y no entra en la serie.
- Uno por semana y por participante. Si se repite, el segundo queda marcado como repetición.

## 11. Resultados

Tres, cada uno con nombre e identificador propios. Así no se confunden con los indicadores que ya muestra el juego, que usan otras fórmulas.

| Nombre en pantalla | Identificador | Definición |
|---|---|---|
| Aciertos por minuto, con reloj | `reto.ritmo.v2` | Primeras respuestas correctas divididas entre dos minutos, incluso al terminar la forma antes del límite. El registro guarda también el tiempo transcurrido. |
| Aciertos por minuto, sin reloj | `reto.ritmo.v1` | Primeras respuestas correctas de los retos no interrumpidos con tiempo conocido, divididas entre sus minutos de respuesta, incluidos los errores. |
| Precisión | `reto.precision.v1` | Retos con la primera respuesta correcta, entre los retos respondidos |
| Por habilidad | `reto.perfil.v1` | Aciertos y respondidos en cada fila de la matriz |

Los registros anteriores con reloj y `reto.ritmo.v1` conservan la tasa original, calculada con el tiempo transcurrido hasta un máximo de dos minutos. Esa serie histórica se presenta por separado.

La gráfica semanal usa los aciertos por minuto; la precisión va al lado. Cada dato exportado lleva el identificador, el numerador y el denominador. Los 4 aciertos por minuto del proyecto son la línea base del autor para el nivel más básico y no se usan como norma ni como regla de colocación.

## 12. Lo que el reto no cubre

Sucesión oral hasta 120, conteo de colecciones grandes y explicación de estrategias. Para eso, una **rúbrica breve para la docente** (tres renglones, una vez por semana), capturada junto al número de lista y exportada en tabla aparte. Se incluye de forma provisional y se revisará.

## 13. Colocación

En la semana 0, cada participante responde la forma de 24 retos sin reloj, empezando en N1. Con 20 aciertos o más pasa a la siguiente. Su nivel de seguimiento es el primero en el que queda por debajo de 20, y no cambia durante la serie. Además, al inicio y al final se aplica la forma que corresponde a su grado.

El corte de 20 de 24 es provisional: se revisará buscando efecto de suelo y de techo.

## 14. Registro, versión y exportación

- Cada reto de la semana lleva: versión de la matriz (`reto-numero-1`), nivel, semilla, configuración (reloj, corrección, compañía), modalidad, apoyo usado, fecha, estado y versión del juego.
- Cada respuesta lleva: posición, habilidad, números, respuesta escrita, acierto, tiempo hasta la primera respuesta e interrupción.
- Un cambio en la matriz o en las reglas crea otra versión; las series de versiones distintas no se unen.
- Se exporta sólo para los números con autorización y asentimiento.

## 15. Límites del análisis

Muchas respuestas por niño mejoran la resolución de cada trayectoria; no convierten a seis niños en una muestra grande. El análisis respeta caso, fase y dependencia temporal. Si se usa línea base múltiple, el escalonamiento se define antes de empezar.

## Acuerdos de cierre

El autor confirmó el 11 de diciembre: la explicación al terminar como valor por omisión, con la inmediata como opción; y construir primero la modalidad «solo» con marca personal, y después rivales virtuales y equipo. La señal breve al responder se añadió por su observación sobre cómo retroalimentan los juegos de referencia; el autor la confirmó como valor por omisión el 11 de diciembre, al autorizar la web 0.30.0.
