# Río rápido r20 en la Galaxy Tab A8

**Rayo pasó de 80 píxeles detrás de Luma a 153 píxeles delante.** El jugador de prueba había respondido dos veces a gran velocidad. En esta carrera mantuvo el 100 % de precisión a un ritmo menor. La fotografía de la izquierda corresponde a 1,668 s de la grabación y la de la derecha a 5,404 s. El segundo carril es el de Rayo y el inferior el de Luma. Las dos imágenes tienen el mismo recorte y escala. El resultado final de la partida fue 38 puntos y cuarto lugar. [Ver los primeros siete segundos de la carrera](RIO-R20-REBASE-GALAXY.mp4)

![Dos fotogramas de la Galaxy muestran a Rayo detrás de Luma y después delante](RIO-R20-REBASE-GALAXY.jpg)

## Qué cambió en el dibujo y en la carrera

La r19 hacía difícil leer una ventaja pequeña cuando aumentaba el marcador. En la prueba anterior de la Galaxy, Chispa avanzó 88 píxeles y Rayo 55,8 en un tramo de 22,34 s. A pesar de esa diferencia de velocidad, sólo se separaron unos 32 px en una pantalla de 1.200. La vegetación inferior permaneció inmóvil durante los 134 intervalos examinados. [Grabación analizada en r19](MOVIMIENTO-RIO-R19.md)

En r20 los puntos siguen determinando el orden. La cámara coloca los cuatro cascos en el espacio disponible y mantiene la escala de las diferencias de hasta dos puntos entre vecinos. Si se abre una distancia grande, reduce el espacio vacío de manera gradual. Así, una ventaja de un punto sigue siendo visible avanzado el minuto. La orilla próxima y el fondo tienen velocidades distintas incluso mientras el niño piensa. Una respuesta correcta produce una remada y una ganancia de terreno respecto de los demás. Un error cuesta un punto con mínimo de cero. La animación suaviza el paso entre posiciones. La preferencia de movimiento reducido mantiene el puesto, las opciones y la indicación de respuesta. [Cámara](../web/river-course.js) · [Vista de la carrera](../web/arcade-view.js) · [Pruebas de proyección](../tests/river-course.test.js)

Al ensayar los límites del tiempo encontramos también un defecto en el puesto. Un rival podía anotar a 60.038 ms aunque el marcador guardase una carrera de exactamente 60.000. La r20 recorta el último paso antes de procesar los intentos y el tiempo de la pregunta. La prueba distingue el intento posterior a la bocina del que coincide exactamente con ella. [Regresión del último cuadro](../tests/arcade.test.js) · [Patrón reproducible e implicaciones](HISTORIAL-RITMO-Y-PUESTO-R20.md)

## Qué se comprobó en la tableta

Se instaló la APK de laboratorio 0.33.0 r20 en la Galaxy Tab A8 con Android 14. La primera compilación de r20, usada en las pruebas del historial y en los vídeos de rebase, contiene 132 archivos de la web verificados, ocupa 7.054.573 bytes y su SHA-256 es `de478fba98de5e2cc48b43a1e31bd4c2dc10d56c9ad73c865715afdbfe0dfb8a`. En las dos rondas iniciales se jugaron Sumas de nivel 1, sin aula vinculada, sobre el control táctil del dispositivo.

| Medida | Meta en vertical | Misma partida en horizontal | Carrera de 60 s en horizontal |
| --- | ---: | ---: | ---: |
| Tamaño de la escena en px CSS | 800 × 1.208 | 1.280 × 728 | 1.280 × 728 |
| Tiempo de la ventana observada | 27,87 s | 21,75 s | 59,55 s |
| Agua como porcentaje del alto | 56,0 % | 65,9 % | 65,9 % |
| Velocidad mediana de la orilla cercana en los primeros 5 s | 64,00 px CSS/s | 66,47 px CSS/s | 64,00 px CSS/s |
| Velocidad mediana del fondo en los primeros 5 s | 7,78 px CSS/s | 8,00 px CSS/s | 8,00 px CSS/s |
| Deriva del control de respuesta seguido durante cada tramo | 0 px CSS | 0 px CSS | 0 px CSS |
| Llamadas de animación por segundo con instrumentación | 33,9 | 34,3 | 37,1 |

En la escena vertical de la r19 el agua ocupaba alrededor de tres cuartos de la altura. En r20 bajó al 56 %. La medida geométrica del control corresponde a la primera boya. Se comprobaron además las cuatro opciones activables y sin solapamientos en presentaciones de 320 × 568, 568 × 320 y 820 × 1.180. La prueba de modo reducido incluye los dos últimos tamaños. Los píxeles de una imagen codificada, los píxeles CSS de la escena y los píxeles físicos de la pantalla son unidades distintas.

La partida a la meta terminó en 50,016 s, con 13 sumas resueltas, 12 correctas a la primera y primer puesto. En la grabación vertical, entre los segundos 10,9 y 14,3, se ve el error en 5 + 3, el descenso de tres a dos puntos, el 7 que se atenúa, el 8 resaltado y la recuperación del tercer punto. Tras el giro se siguió jugando en horizontal. La partida por tiempo terminó primera con 48 soluciones, todas a la primera, en 60 s. Las respuestas y los resultados quedaron en el perfil de laboratorio. La orientación se cambió por software en la tableta mientras la ronda seguía abierta. Los vídeos de meta muestran el juego sostenido a ambos lados de ese giro.

## Cómo se verificó el rebase

Una lectura de las imágenes del vídeo vertical de 672 × 1.072 siguió los píxeles de los cascos, con los controles y el marcador fuera de la medición. A 1,668 s las medianas horizontales de Luma y Rayo fueron 248 y 168. A 5,404 s fueron 237 y 390. El orden ya se había invertido entre 3,103 y 4,101 s. En otro vídeo horizontal los rivales también intercambiaron posición. Rayo pasó de 133 px detrás de Chispa a 83 delante entre los segundos 5,215 y 7,514 de ese archivo. En los dos pares de imágenes las franjas que contenían el 90 % central de los píxeles medidos en cada casco quedaron separadas.

La gráfica recoge por otra vía el comienzo de la ronda horizontal de 60 s. Cada serie representa la ventaja horizontal de Luma sobre un rival. Cero significa que sus cascos están a la par. Los cruces de Luma de los segundos 6 a 8 proceden de la geometría registrada por la aplicación. La filmación de esa carrera comenzó más tarde. Son pruebas complementarias con relojes propios.

![Ventaja horizontal de Luma respecto de los tres rivales al comenzar la carrera](RIO-R20-REBASAR.png)

## Por qué iba a tirones y cómo quedó la entrega

En una carrera vertical de la misma Galaxy se alternaron cinco condiciones de 7,2 s sin grabador. La escena dibujó **38,30 cuadros de animación por segundo** al inicio. Fijar la orilla inferior dio 59,86. Al conservar las dos riberas en movimiento y aislar su composición se alcanzaron **60,00**. Una textura simplificada dio 59,72. Al volver al estilo inicial bajó a 42,26. Con este resultado se conservó la ilustración completa y se aisló su pintura y composición en WebView. El cambio final sólo afectó la hoja de estilo. [CSS de la escena](../web/arcade.css)

Después se compiló e instaló otra vez la **APK final r20**, SHA-256 `d80c69587cdeec7cfa0422f2dac2a828fa202715719a0e4a0b7ef0cf6a30b90a`, 7.054.573 bytes. En la misma partida el probador contestó durante unos 30 s en vertical, giró la tableta y siguió jugando en horizontal hasta el fin. Las cuatro boyas permanecieron activas. Se verificó la recepción en el control previsto de 59 acciones táctiles, incluidas las de navegación. El panel y el registro guardado coincidieron en 50 sumas acertadas al primer intento, 60.000 ms y primer lugar. El perfil inicial se restauró.

| Medida en la APK final | Vertical | Horizontal |
| --- | ---: | ---: |
| Ventana de juego sin grabador | 11,33 s | 12,63 s |
| Llamadas de animación por segundo en esa ventana | **59,74** | **59,61** |
| Intervalo que cubre al 95 % de los cuadros | 16,8 ms | 16,8 ms |
| Llamadas por segundo durante el tramo con grabación | 57,86 | 50,93 |
| Fotogramas por segundo codificados en el MP4 | 43,86 | 50,01 |
| Desplazamiento en un segundo de vídeo, orilla cercana / fondo | 72 / 9 px | 71 / 8 px |

La pausa más larga durante el cambio de orientación fue de **217 ms**. Se aprecia en la transición y la partida conserva la continuidad de las respuestas. El contador de animación de la aplicación, los cuadros que consiguió codificar el grabador y la experiencia del niño son tres observaciones distintas. Los dos vídeos siguientes corresponden a la compilación final. [Jugada en vertical](RIO-R20-VERTICAL.mp4) · [Jugada en horizontal](RIO-R20-HORIZONTAL.mp4)

## Alcance didáctico y de laboratorio

La nueva escena permite ver la relación entre remada, movimiento de la orilla, separación entre cascos y posición final. Las dos secuencias adicionales de cinco y seis carreras mostraron cómo cambia esa posición al variar el historial, la espera y los errores. Se usaron perfiles sintéticos y se restauró el perfil inicial de la tableta. El estudio de aula pendiente es observar si un alumno de primero identifica quién rebasó a quién sin leer el numeral, explica por qué perdió un punto y resuelve de nuevo la suma sin ayuda. El ensayo de r20 acredita la mecánica en esta Galaxy. El recorrido HTTPS con profesor, investigador y cambio de dispositivo se documentó en r19. [Efecto del historial](HISTORIAL-RITMO-Y-PUESTO-R20.md) · [Trayectorias y cotejo de r19](VALIDACION-ANDROID-R19.md) · [Selección y comparación de juegos de primero](PRIMERO-ARCADEMICS-R20.md)
