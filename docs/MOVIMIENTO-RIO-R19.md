# Movimiento de las canoas en la Galaxy Tab A8

El autor observó que en Río rápido cada acierto parecía una remada aislada y que, en la tableta, la ladera apenas ayudaba a percibir velocidad. Se registró la partida vertical de Restas, nivel 3 por tiempo, de la APK 0.33.0 r19 en la Galaxy Tab A8. Para comparar las velocidades se siguió la placa de cada canoa y una textura de cada franja del río. La toma dura 23,97 s. Las cuatro placas son visibles durante 22,34 s de carrera.

## Qué se mueve en Río

| Elemento | Movimiento medido en la grabación nativa |
| --- | --- |
| Nube | Avanzó 74,2 px hacia la derecha. Durante 1,35 s su posición varió a lo sumo 2 px. |
| Rayo | Avanzó 55,8 px. Su tramo más largo dentro de 2 px duró 2,85 s. |
| Chispa | Avanzó 88,0 px. Su tramo dentro de 2 px duró hasta 1,50 s. |
| Luma, jugadora | Avanzó 80,6 px. Su tramo dentro de 2 px duró hasta 1,32 s. |
| Panorama superior | La textura pasó a 106,8 px/s hacia la izquierda, mediana de los intervalos medidos. |
| Marcas del borde superior | Pasaron a 181,3 px/s hacia la izquierda. |
| Ondas de un carril central | Pasaron a 86,0 px/s hacia la izquierda. |
| Vegetación inferior | Permaneció en la misma posición durante los 134 intervalos comparados. |
| Cuatro boyas de respuesta | Conservaron la columna de toque a la derecha mientras cambiaban el número y los efectos de cada respuesta. |

Los píxeles de esta tabla son físicos y la pantalla mide 1.200 × 1.920. El avance de cada casco en pantalla equivale al 4,6–7,3 % de su ancho en esos 22,34 s. La distancia entre Nube y la jugadora se redujo 6,4 px y la distancia entre Rayo y la jugadora se redujo 24,8 px. La posición relativa a Chispa cambió en sentido contrario por 7,4 px. Cada placa se siguió respecto de su propia posición inicial para evitar sesgos por el ancho del nombre.

En otra ronda por tiempo se observaron 1.080 cuadros de la WebView en 19,50 s y 14 toques. El 85,1 % del avance horizontal de Luma ocurrió en los 700 ms posteriores a esos toques, ventanas que cubrieron el 50,2 % del tiempo. El primer acierto movió a Luma 9,0 px CSS durante su ventana y el último 4,1. Durante 13,22 s acumulados, dos cuadros consecutivos presentaron la misma X de Luma al décimo de píxel CSS. Los tres rivales continuaron ganando terreno fuera de esas ventanas. Las dos capas de la orilla superior cambiaron de X en los 1.079 intervalos.

El juego dibuja cuatro posiciones de casco, cuatro ciclos de remada y cuatro de balanceo. Los ciclos de dibujo dan vida a los personajes aun cuando el casco mantiene la misma X. La posición de Luma depende de sus aciertos y cada rival actualiza la suya con su propio reloj de respuestas. La cámara superior combina el reloj con el progreso medio de la flota. Las ondas tienen un ciclo propio. Las cuatro estelas acompañan a sus cascos, el minimapa representa esas mismas posiciones y el contador cambia con el reloj. La columna de respuestas y la ecuación conservan un lugar estable.

## Por qué la carrera parece detenerse

En vertical, la escena midió 800 × 1.208 px CSS. El agua de los carriles ocupó 899,6 px de alto (74,5 %). Los orígenes de dos carriles vecinos distaron 224,9 px, frente a los 91,7 px de altura de una canoa. La orilla inferior ocupó sólo 66,8 px (5,5 %) y quedó fija. La franja de marcas móviles de arriba midió 23 px (1,9 %). El panorama superior también contiene agua fotografiada, de modo que solo una parte de su altura muestra tierra. La ecuación y la orilla fija quedan junto a la canoa de Luma, precisamente donde el alumno mira al responder.

En el modo por tiempo la posición en pantalla depende de la proporción `distancia / (12 + distancia)`. Cada punto adicional representa menos píxeles a medida que avanza la ronda. Después de cada acierto el casco se aproxima al nuevo destino y puede pasar varios cuadros en la misma posición mientras continúa la remada. En el modo por meta la posición se calcula de forma lineal. Ambas muestras documentadas aquí pertenecen al modo por tiempo. Durante la muestra instrumentada la mediana entre cuadros fue 16,7 ms y el percentil 95 fue 33,3 ms. La orilla se movió durante las mesetas de los cascos. [Cálculo de posiciones y cámara](../web/arcade-view.js) · [Cronología de las respuestas de los rivales](../web/arcade.js) · [Capas y animaciones](../web/arcade.css)

## Qué relación construye la carrera

Arcademics organiza dos situaciones sociales distintas. En Grand Prix cada vehículo tiene su puesto. En una partida previa del proyecto, los tiempos de los dos primeros fueron 54,52 y 55,32 s. La pantalla mostró también la precisión (100 %), la tasa individual (20 por minuto), las preguntas falladas y la opción de volver a jugar. Ganar por 0,80 s describe esa carrera y ese grupo. El alumno puede mejorar su tasa y acabar más atrás si cambia de adversarios. La ficha docente gana valor cuando permite reconstruir ambos hechos. [Grand Prix Multiplication](https://www.arcademics.com/games/grand-prix)

En Canoe Penguins la meta es colectiva dentro de la canoa y competitiva entre canoas. Para entender su efecto conviene preguntar qué relación ve el niño entre su respuesta, el movimiento compartido y la distancia al rival próximo. Compartir resultado crea una interdependencia que puede existir incluso si los dos participantes resuelven los cálculos por separado. La contribución individual, la coordinación de tiempos y una explicación matemática entre compañeros son observaciones diferentes. [Canoe Penguins](https://www.arcademics.com/games/canoe-penguins) · [Interdependencia social y aprendizaje cooperativo](https://doi.org/10.3102/0013189X09339057)

En Río el propio rendimiento estimado fija las velocidades iniciales de los tres rivales. Se reparten factores de 0,85, 1,10 y 1,40, y se distribuyen por separado probabilidades de acierto del 75 %, 85 % y 95 %. Desde los ocho segundos, el ritmo de intentos de cada rival incluye el ritmo que lleva el alumno en esta misma carrera. Por ejemplo, con una referencia de 10 por minuto y un ritmo actual de 10, las tres cadencias teóricas de intentos pasan de 8,5, 11 y 14 a 9,25, 10,5 y 12 por minuto, antes de los errores y la variación de cada intervalo. Si el niño se detiene, los rivales conservan una cadencia mínima. Este ajuste permite disputar la carrera a diferentes velocidades de cálculo. Unido a la compresión del desplazamiento, puede también restar visibilidad a una remontada. El puesto, por sí solo, no permite comparar la fluidez de dos alumnos que corrieron con rivales calibrados de forma distinta. [Modelo de rival](../web/arcade.js)

La prueba de diseño que proponemos para Río consiste en ocultar momentáneamente el numeral del puesto en una grabación y pedir al observador que identifique a quién está alcanzando Luma, quién la rebasa y cuándo cambia su ventaja. Conviene repetirla con un tramo sin contestar, un solo acierto y una secuencia rápida. Una orilla próxima con referencias reconocibles ayudaría a leer el avance común. La distancia entre cascos debería hacer legible el adelanto producido por el cálculo. La posición final, el ritmo personal y los errores son tres resultados que el profesor puede interpretar por separado. Una prueba con alumnos permitirá establecer si el último puesto invita a probar otra vez, lleva a adivinar o hace que el niño abandone.

## Movimiento comparado con Canoe Penguins

La prueba pública se jugó en Chrome de la misma Galaxy en vertical. Arcademics conservó una escena apaisada de aproximadamente 1.150 × 660 px físicos. En la salida había cuatro cascos y ocho pingüinos. La canoa roja del participante se mantuvo visualmente anclada en x ≈ 92 px. Sin contestar durante la primera pregunta, el bote azul ganó 34 px, el verde 44 y el amarillo 56 en unos 23 s respecto de la pantalla. En otra carrera con doce respuestas entre los segundos 7 y 28, el rojo permaneció en ese punto, mientras el verde pasó de x = 356 a 96 y el amarillo de 432 a 224. El azul alcanzó el límite izquierdo de la zona de medición. El cambio de ventaja es visible aunque la canoa propia permanezca en el mismo lugar del encuadre.

| Qué se contó en la escena de Arcademics | Lo que se observó |
| --- | --- |
| Cuatro trayectorias de equipo | Tres rivales cambian su posición respecto de la canoa enfocada. Ocho palistas comparten cuatro cascos y el jugador de prueba ocupa uno de los ocho puestos. |
| Dos capas ambientales persistentes | Sin una sola respuesta del niño, los reflejos recorrieron unos 80 px/s y la montaña lejana unos 2,84 px/s en sentido contrario al avance. Con respuestas espaciadas fueron aproximadamente 89 y 3,20 px/s. El primer plano pasó unas 28 veces más rápido que el horizonte en ambas muestras. |
| Una referencia que atraviesa la escena | El pórtico de salida, sus apoyos y su sombra pasan delante de las canoas y terminan saliendo del campo. Se distingue un solo objeto de recorrido aunque tenga varias piezas dibujadas. |
| Ocho regiones de palistas animadas | Los dibujos de los ocho cambiaron de pose o apariencia por intervalos, incluso mientras el jugador esperaba. El solapamiento de personajes, remos y cascos impide asignar a cada remo un temporizador independiente. |
| Pregunta, cuatro respuestas y minimapa | El enunciado cambió tras los aciertos. El marco de las respuestas permaneció fijo. Los cuatro indicadores del minimapa representan los mismos equipos. El minimapa se actualizó durante la espera del jugador. |

El dato más instructivo para Sendero es que **un río con poca tierra visible también puede transmitir velocidad**. En Canoe Penguins se solapan las embarcaciones, el casco próximo es mayor que el lejano, la salida cruza el encuadre y se ve a un rival ganar o perder sitio al lado del jugador. Ensanchar la ladera de Río sería una vía para ganar referencias, en particular junto al carril de Luma. También importa conservar la distancia visible ganada con cada acierto tardío y distinguir la remada, que es un impulso, del desplazamiento continuo de la escena. El agua, el horizonte y tres rivales pueden seguir contando lo que ocurre durante la pausa para calcular. La zona de respuestas puede conservar su estabilidad.

![Avance de los cuatro cascos y ventanas posteriores a los toques en Río](RIO-R19-AVANCE-CANOAS.png)

La gráfica corresponde a otra ventana de Río por tiempo. Cada línea parte de su posición inicial. Las franjas inferiores marcan los 700 ms posteriores a los 14 contactos del jugador. Los tramos horizontales son observables aunque el navegador siga animando las demás capas. El expediente de comparación documenta también cómo se gana, se pierde o se empata en cada juego y qué aporta el sonido. [Competencia, práctica matemática y sonido](COMPARACION-ARCADEMICS-R19.md)
