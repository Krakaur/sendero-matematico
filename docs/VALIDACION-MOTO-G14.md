# Teléfonos, tabletas y redacción de Sendero

## 0.33.0 r21 a r21.3 · 13 de diciembre de 2026

Un usuario externo señaló que la Galaxy desaprovechaba superficie, que varias consignas eran difíciles de leer y que los frijoles se percibían como iconos. También señaló la baja intensidad musical y el uso de «construcción» en una actividad de siembra. La observación se registró como retroalimentación de uso. La ejecución de pruebas posteriores se hizo con perfiles ficticios.

| Revisión | Qué cambió y cómo se comprobó |
| --- | --- |
| r21 | Se incorporaron once ilustraciones originales, se aumentó el tamaño de los objetos contables y se ajustaron consigna, navegación y controles según la orientación. En la Galaxy, el frijol de Cosecha pasó de 14 a 68 px CSS en vertical y a 49,5 en horizontal. La mezcla musical subió 13 LU en captura digital. Se grabó la fanfarria tras un primer puesto en Río. |
| r21.1 | La revisión contextual de Sonnet abarcó 53 lotes y produjo 324 observaciones arbitradas. Opus contrastó diez escenas. Cambió la redacción de 414 fichas activas y 1.206 históricas. Se cotejaron las 9.390 fichas individualmente y se conservaron identificadores, valores y respuestas. |
| r21.2 | El boletín de Misión pasó a describir las respuestas registradas. Dar dos números iguales no acredita que el niño haya contestado sin leer. Se revisaron la ficha individual, el resumen y la comparación por preguntas. |
| r21.3 | Se aclaró que varias actividades podían proceder del mismo perfil y se corrigió la columna estrecha de la invitación al aula. La Galaxy ejecutó Cosecha y Nido en ambas orientaciones y el profesor importó dos informes de prueba. En esa intervención los tamaños de celular se reprodujeron en la tableta. |

## 0.33.0 r22 y 0.33.1 r22.1 · 13 de diciembre de 2026

El Motorola de esta intervención fue un moto g14 con Android 14 y pantalla de 1080 × 2400. La WebView dispuso de 432 × 868 px CSS en vertical y 868 × 408 en horizontal. Con la r21.3 instalada se repartieron seis frijoles en dos macetas y se respondió correctamente al contar diez en Nido. En Misión, el borde inferior de «Responder» quedaba a 426 px en la orientación horizontal. El usuario tenía que desplazar la página para verlo entero.

En la r22 se reorganizaron el relato, la respuesta y la mesa en el teléfono horizontal, se ajustaron los márgenes y se conservaron blancos de toque de al menos 44 px en los controles principales de Misión. Se agrandaron leyendas de Caminos, Explorar, Progreso y el boletín. En la partida de collares de r22, el borde de «Responder» quedó en 339 de 408 px y las dos acciones de la mesa terminaron en 280 px.

La prueba en el equipo también mostró «Exploración del río» sobre El nido de los números. La r22.1 toma el nombre del camino activo y conserva el título de una tarea asignada. La instrucción «Abrir la mesa no resta» se sustituyó por una explicación de para qué sirve la mesa. La edición WebView para Android y la edición nativa histórica tienen enlaces distintos.

[Trayectoria de versiones](CRONOLOGIA-DE-VERSIONES.md) · [Validación anterior del circuito de datos](VALIDACION-ANDROID-R19.md) · [Plan de consolidación](C27-CONSOLIDACION-TRL4.md)

La r22.2 abordó las ventanas aún más bajas que deja el navegador. A 740 × 320 px, «Responder» pasó de terminar en 339 px con la r22.1 a 310,2 px. A 868 × 350 terminó en 289,8 px. En el mismo ejercicio de Misión, las diez piezas medidas conservaron sus coordenadas, tamaño y tipografía a 800 × 1208 y 1280 × 728, las dimensiones útiles de la Galaxy. Esta última comparación se realizó en Chromium con las dos hojas de estilo sobre la misma escena.

## Grupo de dos alumnos en el teléfono y anchos intermedios

El aula HTTPS de prueba tenía dos plazas con actividad. Con 0.33.1, el documento cabía en los 432 px de Chrome vertical. Dentro de la tabla, sin embargo, seis acciones del padrón y seis celdas de operación quedaban a la derecha. Comprobar solamente el ancho del documento había dejado pasar el defecto. Al girar el mismo teléfono, Chrome disponía de 868 × 352 px.

La **0.33.2 r23** agrupó Número de lista, Nombre, Estado y acciones por estudiante en pantallas estrechas. Las cinco operaciones mantuvieron sus etiquetas y cada celda conservó el vínculo al alumno. En la **0.33.3 r23.1** se corrigió un segundo intervalo de anchos. A 561 px se necesitaba desplazar 322 px el padrón y 187 px el mapa. A 800 px aún había 107 px de desbordamiento en el padrón. Ambas tablas quedaron sin desplazamiento lateral en once anchos entre 320 y 1280 px, con seis acciones del padrón y diez celdas de operación en cada uno. A 800 px el mapa conservó sus posiciones y en horizontal a 1280 px las dos tablas conservaron su disposición. En estas dimensiones se probó Chromium en el equipo de laboratorio.

En Chrome del **moto g14 físico**, la 0.33.3 abrió Grupo, Tareas y Resultados por HTTPS con las dos plazas del servidor. Se abrió «Liberar número» y se canceló. Al tocar Sumas en el mapa, el selector de operación quedó en suma y el selector de alumno quedó en la plaza tocada. El boletín local importó dos informes de Misión y produjo dos filas y dos fichas. Las seis capturas de las tres pestañas del aula se inspeccionaron en las dos orientaciones. Las fotos con sugerencias del gestor de contraseñas y las que mostraban la invitación del grupo quedaron fuera de las imágenes publicadas. El cotejo numérico detallado de tiempos por alumno, juego y nivel se conserva en la campaña r19. [Resultados del cotejo anterior](VALIDACION-ANDROID-R19.md)

En la 0.33.4 se repitió la consulta en Chrome del Motorola. Quedaron fotografiados Grupo y Resultados en las dos orientaciones, sin cuadros del sistema superpuestos. Después del toque, el panel indicó «Hechos de sumas», la operación fue suma y la plaza seleccionada coincidió con la tocada. Se registraron 306 celdas HTML del desglose. El número describe el tamaño de la tabla que se abrió. El mismo caso de uso se puede revisar en la galería local.

## Qué tamaño tuvieron las palabras y los objetos

Valores en píxeles CSS medidos con la escena de juego abierta en la APK de laboratorio r22.1 del moto g14. La columna de ocupación cuenta celdas de una cuadrícula de cuatro píxeles que intersectan una caja de texto, ilustración o control. El complemento incluye márgenes, separación entre dedos y fondos del juego. La mayor banda vacía es una franja continua de lado a lado dentro de la vista.

| Escena | Consigna | Cantidad o respuesta | Frijol | Ocupación medida | Mayor banda vacía |
|---|---:|---:|---:|---:|---:|
| Cosecha vertical | 18,2 | 25,6 | 29 × 29 | 31,2 % | 136 de 868 px |
| Cosecha horizontal | 17,0 | 18,4 | 31,8 × 31,8 | 25,7 % | 60 de 408 px |
| Nido vertical | 23,2 | 28,8 | 29 × 29 | 33,6 % | 92 de 868 px |
| Nido horizontal | 18,4 | 21,6 | 31,8 × 31,8 | 28,5 % | 44 de 408 px |

En la r21.3 física se repartieron tres semillas en cada una de dos macetas y se acertó al contar diez en Nido. Las capturas comparativas de la revisión posterior muestran el mismo reparto y una colección de nueve. En Chrome público, vertical y horizontal, se repitió el reparto 3 + 3 y se acertó otra colección de Nido. El botón «Comprobar» y las cuatro opciones de Nido quedaron enteros. En los seis Caminos de aritmética y razonamiento se completaron seis sesiones del nivel 1, ocho reactivos en cada una. También se abrieron el reto semanal, Río, Juntos, Misión, Taller, perfiles, progreso, invitación al aula y materiales para el profesor. La galería utiliza una captura del formulario de invitación abierto e imágenes de Caminos y del boletín con el diálogo de Android despejado.

**Comparación física de la r21.3 en ambos equipos.** [Cosecha](MOTO-G14-COSECHA-R21-3.jpg) · [Nido](MOTO-G14-NIDO-R21-3.jpg)

**APK oficial 0.33.4 en el moto g14 y referencia física r21.3 de la Galaxy.** [Cosecha](MOTO-G14-COSECHA.jpg) · [Nido](MOTO-G14-NIDO.jpg) · [Mediciones por escena y orientación con su edición](MEDICIONES-MOTO-G14.csv)

En la APK firmada se tocaron seis veces los controles de las macetas, hasta dejar tres frijoles en cada una. Al pulsar «Comprobar» apareció la pregunta «¿Cómo sabes que hay la misma cantidad de semillas en las macetas?». En Nido se fotografió la misma colección de nueve semillas en vertical y horizontal, después de mantener cada orientación al menos quince segundos. Las cuatro opciones quedaron visibles en ambas. Al tocar el 9, el juego pasó de «Reto 4 / 8» a «Reto 5 / 8». La Galaxy de las fotografías conserva la revisión que se probó en ese dispositivo el mismo día.

La **0.33.4 r23.2** aumentó la letra de los nombres sobre las cuatro canoas de Río. En el Motorola, Nube, Rayo, Chispa y Jugador pasaron de una referencia anterior de 9,92 px en vertical y 10,42 en horizontal a 14 px en ambas orientaciones. En una carrera local se tocaron dos respuestas, 6 para 1 + 5 y 9 para 4 + 5, con más de quince segundos entre giros. «Pausar» en Misión también se midió a 14 px en ambas orientaciones. La legibilidad de esas escenas para un lector inicial requiere observarlo reconocer la imagen, interpretar la consigna y elegir una respuesta.

## Instalación, retroalimentación y madurez

Android conservó el perfil de juego durante las actualizaciones firmadas. En la 0.33.1 se respondió 3 a la serie «1, 2, espacio vacío». Después de actualizar a 0.33.3, «Continuar mi aventura» reabrió el reto 2 de 8. Se indicó 1 en «espacio vacío, 2, 3, 4», y Nido pasó a 3 de 8. Al instalar 0.33.4 sobre 0.33.3, el mismo perfil recuperó el reto 3 de 8 con sus opciones en las dos orientaciones. El instalador oficial de la 0.33.4 contiene 149 archivos web idénticos a los de su revisión. La huella SHA-256 completa acompaña la descarga. [APK oficial](https://raw.githubusercontent.com/Krakaur/sendero-matematico/main/descargas/Sendero-0.33.4-Android.apk) · [Huella SHA-256](../descargas/SHA256SUMS-0.33.4.txt) · [Compilación firmada](https://github.com/Krakaur/sendero-matematico/actions/runs/49209277379)

La observación inicial procede de **un usuario externo** y fue comunicada por el responsable del proyecto. Orientó decisiones sobre el tamaño de los objetos, la música, el vocabulario y el uso del espacio. La revisión experta y los perfiles sintéticos permitieron reproducir defectos concretos. La recepción por alumnos de primero, el significado cultural de los objetos, el sonido en un aula y la eficacia educativa requieren sus propias observaciones. El alcance del circuito que sustenta TRL 4 y las condiciones para avanzar hacia TRL 5 se detallan en el balance de las solicitudes. [Balance de solicitudes y trabajo pendiente](BALANCE-DE-SOLICITUDES-C27.md)

En la comprobación de la publicación final, GitHub completó los trabajos de verificación, servicio de aula y Pages. La suite contó 479 casos, con 478 aprobados, uno omitido y cero fallos. Se descargaron de la dirección pública trece recursos seleccionados y la APK ofrecida por la portada. Los recursos fueron idénticos a sus archivos en Git y los 5.745.041 bytes de la APK dieron la huella publicada. La instalación de prueba y la de distribución se identifican por separado en la galería. [Verificación y publicación](https://github.com/Krakaur/sendero-matematico/actions/runs/49209698925)
