# Validación de los tiempos de práctica en Android r19

El autor pidió seguir a dos alumnos que comparten la Galaxy y comprobar qué ocurre con el tiempo de cada juego cuando uno cambia de equipo. La prueba se realizó el 13 de diciembre de 2026 sobre la versión 0.33.0 r19, con perfiles sintéticos y el servidor público de Sendero. Las 376 partidas registradas sumaron 1 h 43 min 17,535 s de práctica. La docente y el investigador recuperaron exactamente los tiempos que guardaron los dos equipos, incluido el tiempo de la ronda interrumpida.

## Diseño del ensayo

Dos alumnos sintéticos de primero y cuarto, recibieron tarjetas distintas para jugar en una Galaxy Tab A8. Se usó la APK de laboratorio 0.33.0 r19, firmada para pruebas. La huella SHA-256 de la APK instalada fue `882df791a71c2765b67646d06e3a165995d1523e5f5a4b787ac0942ceb824032`. Se verificaron sus 131 recursos frente a la versión web. Cada partida se jugó mediante los controles de la WebView en la tableta, con lectura del resultado y del uso guardados por la propia app.

| Juego o prueba | Selecciones previstas para cada alumno | Configuraciones |
| --- | --- | ---: |
| Caminos | Siete caminos × cuatro niveles × dos formas de entrada, «Carrera del río» y «A mi ritmo» | 56 |
| Río rápido | Cinco operaciones × cuatro niveles × dos modalidades, a la meta o durante 60 segundos | 40 |
| Taller de las ideas | Cuatro niveles. En cada uno se eligió la serie de ocho proyectos y cada una de las ocho familias por separado | 36 |
| Preparar paquetes para compartir | Una partida en cada uno de los tres niveles disponibles | 3 |
| Reto semanal | Una aplicación en cada nivel, del 1 al 4 | 4 |
| Prueba de colocación | Una progresión que llegó al cuarto nivel | 4 |
| Juntos | Cinco caminos aritméticos × cuatro niveles × carrera o cooperación, más Problemas para pensar en cooperación en sus cuatro niveles. La segunda plaza de la Galaxy participó como invitada | 44 |
| **Total de configuraciones por alumno** | | **187** |

Nido y Problemas para pensar permiten iniciar la partida con ambas selecciones generales de Caminos. Para esos dos caminos, Sendero registra «exploración» en los cuatro niveles. El docente encontró ambas partidas y sus tiempos en cada una de esas ocho series. A partir del modo guardado resulta imposible distinguir qué botón inició cada una. La tabla de prácticas conserva un identificador por actividad. [Selección y registro del modo de Caminos](../web/app.js)

En las tandas de práctica se puso sin conexión el transporte de la WebView mediante el controlador de pruebas. Al entregar, el programa usó el Worker público por HTTPS. Se cotejaron la duración de la actividad guardada por la app en milisegundos, el valor del historial que utiliza la interfaz docente y el valor exportado al investigador. Para la lectura en pantalla se respetó el redondeo de minutos o segundos de cada vista.

Cada juego define qué tiempo cuenta como práctica. Caminos acumula los tiempos de los reactivos. Río rápido mide la duración de la ronda. Juntos usa el tiempo de llegada del participante. Taller y Preparar paquetes miden el tiempo de la actividad visible. La sonda semanal con reloj usa el reloj activo y la colocación sin reloj suma el tiempo de respuesta de los reactivos. La tasa de aciertos por minuto de la sonda utiliza su propia ventana de medición. [Registro de uso](../web/usage.js) · [Reloj de los proyectos](../web/practice-dose.js) · [Sonda semanal](FICHA-SONDA-v1.md)


## Continuidad y entrega

Primero terminó 187 configuraciones en la Galaxy y conservó la partida interrumpida durante la pausa. La reposición de la tarjeta permitió continuar en Chrome de una computadora con el mismo folio. Allí resolvió ocho de ocho reactivos de Sumas, nivel 1, en 7.587 ms de práctica. Dos respuestas HTTPS 200 confirmaron la recepción del resultado y de su uso. Al sumar ambos equipos, la trayectoria alcanzó 189 usos (188 terminados y uno abandonado). Cuarto terminó las 187 configuraciones en la misma Galaxy con su propia tarjeta. Los seis contadores de entrega quedaron en cero para ambos alumnos.

Una consulta a D1, limitada al aula sintética, devolvió 745 registros únicos. Se cotejaron 10.430 valores con las fuentes conservadas en los equipos. Los 106 usos guardados al pausar seguían presentes. El total comprende 376 usos, 113 sesiones de Caminos, 80 rondas de Río, 16 retos y colocaciones, 72 proyectos de Taller y 88 partidas de Juntos. Preparar paquetes se reconstruye desde su uso. El canal del investigador reunió las 745 filas en una descarga desde su interfaz. Los tres perfiles de dispositivo se reconciliaron con las dos personas autorizadas. Los tiempos de práctica fueron 3.124.828 ms en primero y 3.072.707 ms en cuarto.

## Tiempos de práctica por juego

| Juego | Primero · usos | Primero · min:s,ms | Cuarto · usos | Cuarto · min:s,ms |
| --- | ---: | ---: | ---: | ---: |
| Caminos | 57 | 05:40,110 | 56 | 05:37,890 |
| Río rápido | 41 | 22:56,918 | 40 | 22:08,542 |
| Taller de las ideas | 36 | 10:32,839 | 36 | 10:48,539 |
| Preparar paquetes | 3 | 00:24,670 | 3 | 00:25,172 |
| Reto semanal | 4 | 01:20,843 | 4 | 01:22,591 |
| Prueba de colocación | 4 | 01:04,761 | 4 | 01:04,926 |
| Juntos | 44 | 10:04,687 | 44 | 09:45,047 |
| **Total** | **189** | **52:04,828** | **187** | **51:12,707** |

La fila de Río en primero incluye los 43.889 ms de la ronda interrumpida de División N4 por tiempo. Su ficha indica «Incompleta», 10 respuestas, 10 aciertos y 43,89 s. Al repetir la configuración, registró 41 respuestas correctas y 60 s. Las dos partidas juntas sumaron 103.889 ms. El juego de Sumas en la laptop está incluido una sola vez en el total de Caminos de primero. La tabla descargable presenta los tiempos exactos, agrupados por grado sintético, juego y nivel. [CSV de 54 filas](TIEMPOS-ANDROID-R19.csv)

## Qué recuperaron la docente y el investigador

En Chrome de la laptop, la docente abrió las **179 series de práctica de cada alumno** en la web pública r19. El relevo reunió los dos perfiles de primero en su misma ficha. En las 358 tarjetas se contrastaron seis indicadores, 2.148 valores en total. Se revisaron las 376 filas de detalle y sus puntos en las gráficas, con su estado, duración y unidad de ritmo. El mapa de operaciones presentó dos alumnos y cinco operaciones. Se abrieron las diez combinaciones de alumno y operación y se descargó el CSV que ofrece el mapa. Ese archivo oficial tiene una finalidad distinta al CSV de tiempos que acompaña este informe.

En Chrome de la Galaxy Tab A8 se abrieron las dos fichas usando una copia del estado autenticado final que la docente había consultado en la laptop. Se bloqueó el acceso al Worker durante esta lectura para comprobar la presentación de los mismos datos en la tableta. A 800 × 1.112 píxeles CSS, ambas fichas cabían en el ancho disponible. Las 179 barras de primero y las 179 de cuarto sumaron 3.124.828 y 3.072.707 ms respectivamente.

La tabla semanal mostró S1 en cada alumno, con 48 aciertos de 48, 100 % de precisión y 24 aciertos/minuto sobre la ventana fija de dos minutos. Cada uno de los cuatro ejes mostraba S1 una vez. Las repeticiones de la sonda en la misma semana y las pruebas de colocación se conservaron con su finalidad en los registros. Los minutos de la tabla de práctica miden exposición a la actividad. El denominador de la tasa semanal corresponde a la ficha de la sonda. [Definición de la sonda](FICHA-SONDA-v1.md)

El investigador abrió la vista de resultados con las dos autorizaciones sintéticas vigentes y descargó 745 filas en JSON. La vista y la descarga solicitaron 39 páginas cada una. Los registros de Juntos se conciliaron con la secuencia correspondiente en D1. El cotejo independiente de dispositivos, almacén, panel y descarga reunió **20.545 comprobaciones y cero diferencias** en los campos, métricas y conjuntos examinados. Por separado se verificaron las 54 filas del CSV público contra D1 en nueve cantidades por fila, 486 comparaciones y cero diferencias. Los cotejos reutilizan las mismas partidas. D1 conserva 359 combinaciones cuando se distingue el perfil de origen y el panel presenta 358 al reunir al alumno que cambió de equipo.

## Recursos y alcance de la prueba

Se presupuestaron 850 solicitudes de aplicación. Después de las primeras 325 series, el conjunto de altas y consultas docentes había consumido su asignación de 505. Durante la lectura, la ficha abierta actualizaba siete rutas periódicamente. Se conservaron las series leídas, se comprobó de nuevo la cuota y se elevó a 900 el techo de la misma intervención para completar las 33 restantes, la sonda y el CSV. Esa continuación usó 50 de las 72 solicitudes adicionales previstas para la docente.

El recuento conservador fue de **877 solicitudes de aplicación**. Correspondieron 237 a la Galaxy con respuesta, siete al alumno en la laptop, 555 a las altas y la interfaz docente, y 78 al investigador. Se registraron aparte 54 intentos GET de la Galaxy mientras la WebView permanecía sin red y las solicitudes de preflight. En el corte final del día UTC, la cuenta de Cloudflare mostraba 2.541 de 100.000 solicitudes. D1 mostraba 42,67 mil de cinco millones de filas leídas, 8,97 mil de 100.000 escritas y 2,78 MB almacenados. En la vista del Worker de las últimas 24 horas, la CPU marcó 2,61, 4,73 y 6,96 ms en los percentiles 50, 90 y 99, con cero excesos de CPU o memoria. Son cifras de la cuenta, con las ventanas y redondeos del proveedor. [Control de cuotas](CONTROL-CUOTAS-PRUEBAS.md)

La incidencia táctil abierta se localizó en otra partida de Río, División N3 por tiempo. El controlador observó 48 contactos y marcó uno por su comprobación conjunta de destino, confianza y tipo de puntero. Se contaron 43 envíos de respuesta desde la interfaz y se conservaron 42 reactivos, todos con un primer intento correcto. La traza disponible deja por identificar el contacto concreto y si ocurrió antes o después de agotarse el tiempo.

Esta validación sustenta **TRL 4 técnico** para el recorrido integrado de laboratorio que abarcó captura, conservación de la exposición al juego, entrega HTTPS, atribución tras cambiar de dispositivo, lectura docente y exportación autorizada. Se usaron respuestas automatizadas y dos identidades sintéticas. Taller y Misión registran tiempo visible de actividad, y Juntos se jugó en un solo dispositivo. Quedan abiertos la reproducción humana independiente, el ensayo en aula, la experiencia de los niños y el estudio de aprendizaje y validez de los indicadores. La sala multijugador entre equipos, las tareas asignadas por un profesor y una revocación posterior pertenecen a otras comprobaciones. [Consolidación y alcance de TRL 4](C27-CONSOLIDACION-TRL4.md) · [Código de la versión ensayada](https://github.com/Krakaur/sendero-matematico/commit/c1eff4ade58a1109b1cbea56a4a7584a98e8e975)

El movimiento percibido de las canoas se documentó con grabaciones y mediciones propias de Río y de la referencia de diseño. [Movimiento de Río en la Galaxy](MOVIMIENTO-RIO-R19.md) · [Comparación con Arcademics](COMPARACION-ARCADEMICS-R19.md)
