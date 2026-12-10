# C21 · Revisión integral de los juegos bajo condiciones variadas

Web 0.25.0, caché `sendero-0.25.0-carrera-c21`. 10 de diciembre de 2026. Sin cambios en el Worker ni en D1. Decisiones del autor: [bitácora](BITACORA-AUTORIA.md), entrada C21.

## Por qué fallaron las revisiones anteriores

Los defectos corregidos en C20 (rivales que aparecían de golpe, pantalla que no cabía) no eran errores de lógica. Eran defectos de lo que el niño ve a lo largo del tiempo, en una pantalla concreta. Las revisiones anteriores tenían tres sesgos:

1. **Verificaban la lógica, no la percepción.** Las pruebas Node comprueban puntajes, tiempos y contratos; no saben si un objeto salta, se queda quieto o queda tapado.
2. **Observaban instantes, no secuencias.** Una captura aislada no muestra un barco que desaparece y reaparece, ni una boya tapada solo durante la animación de entrada.
3. **Usaban un solo entorno.** Casi todo se revisaba en Chromium, en una o dos vistas, con un jugador que contesta a ritmo constante. Nunca se variaban el motor, la escala de Windows, la CPU, la memoria, la conexión ni el ritmo del niño.

## Método nuevo

Banco de pruebas reproducible en `tools/qa-condiciones/` (Python + Playwright), contra un servidor estático local, con perfiles sintéticos y **bloqueo de toda solicitud externa** (ninguna llegó al servicio público).

- **Motores:** Chromium (Android WebView, Chrome, aplicación de Windows), Firefox y WebKit (aproximación a Safari/iPhone).
- **Vistas:** ventana de Windows 1280×690; Windows con escala de 125 % (1093×584 px CSS, la configuración de fábrica de muchas laptops); teléfono 360×740; teléfono pequeño 320×568; teléfono horizontal 640×360.
- **Condiciones:** CPU 6 veces más lenta; movimiento reducido; pérdida de conexión a mitad de partida; almacenamiento lleno (cada escritura lanza `QuotaExceededError`); pestaña oculta 4 s y reanudada; giro del teléfono a mitad de partida; toques repetidos y rápidos; memoria de JavaScript limitada a 40 MB con un solo proceso de render.
- **Jugador simulado:** lee la operación visible y toca en el centro del botón, como un dedo (si algo lo tapa, el toque no llega). Se equivoca a propósito en el segundo reto. En los talleres y la misión, un explorador aleatorio con semilla toca controles visibles.
- **Detectores automáticos**, muestreando la escena cada 100 ms:
  - saltos (teletransporte de un personaje);
  - apariciones súbitas;
  - rivales quietos más de 5 s;
  - botones fuera de la pantalla o por debajo del pliegue;
  - botones tapados por otro elemento (9 puntos de muestreo por botón);
  - desborde horizontal y texto recortado;
  - blancos táctiles menores de 40 px;
  - desplazamientos de diseño (CLS) y cuadros largos;
  - errores de página y consola.
- **Revisión visual** de las tiras de capturas de cada juego.

Corrida principal: 97 partidas (7 juegos × 9 combinaciones de motor y vista, más 34 partidas en condiciones adversas). Después, cinco corridas de validación de las correcciones.

**Resultado de robustez:** ninguna partida produjo errores de página, excepciones de la aplicación, bloqueos ni solicitudes externas en ninguna condición, incluidos el almacenamiento lleno y la memoria limitada.

## Hallazgos y correcciones

| # | Juego | Hallazgo | Gravedad | Estado |
|---|---|---|---|---|
| 1 | Río rápido | En el primer reto la placa de la operación **tapaba la cuarta boya de respuesta**: la compuerta se calculaba con el tamaño de la placa durante su animación de entrada. | Grave | Corregido: se usa el tamaño de diseño de la placa. |
| 2 | Río rápido | Al ritmo base (20 s por respuesta) los **rivales quedaban inmóviles unos 15 s** entre remadas. | Grave | Corregido: entre intentos cada rival avanza hacia su siguiente remada (solo presentación; el puntaje no cambia). |
| 3 | Río rápido | Cuando el niño adelanta, los rivales de atrás **se amontonaban inmóviles en el borde izquierdo**, en teléfono desde menos de un punto de diferencia. | Grave | Mejorado: Luma se desplaza a la derecha hasta donde caben placa y boyas, y la escala se comprime. En horizontal y escritorio quedan visibles; en teléfono vertical el espacio sigue limitando. |
| 4 | Río rápido | El botón **«¡Al agua!» quedaba fuera de la pantalla** en teléfono 360×740 y en Windows al 125 %. | Grave | Corregido: preparación compacta y botón siempre visible. |
| 5 | Río rápido | En horizontal, el resultado cortaba la medalla y el botón «Otra ronda». | Moderada | Corregido. |
| 6 | Copa del río | Al empezar, el río cambiaba de altura un cuadro después de aparecer y **los cuatro barcos saltaban ~90 px**. Al equivocarse, el reajuste del río hacía **parpadear el barco del niño ~150 px** (Windows 125 %). | Moderada | Corregido: el ajuste ocurre antes de pintar, la altura cambia con transición y la cámara nunca salta. |
| 7 | Copa del río | «Empezar» (horizontal) y «Volver al río» (teléfono pequeño y horizontal) quedaban fuera de la pantalla. | Moderada | Corregido: barra de acción fija al pie. |
| 8 | A mi ritmo | En teléfono el **campo de respuesta y «Comprobar» quedaban bajo el pliegue**, debajo del tablero de cifras para adultos y de la escena. | Grave | Corregido: la pregunta va primero y el tablero para adultos se oculta. Pendiente: en teléfono horizontal, tras un error, «Comprobar» sigue requiriendo desplazar. |
| 9 | A mi ritmo | «Otra aventura» quedaba a más de 2000 px, al final del informe. | Moderada | Corregido: barra de acción fija. |
| 10 | Jugar juntos | Cuatro jugadores en un teléfono: las consolas exigen desplazarse y la pantalla de juego tiene 220–300 palabras. En WebKit de teléfono hay desborde horizontal. | Estructural | Pendiente: limitar el juego local de cuatro a tableta o escritorio, o dos jugadores en teléfono. |
| 11 | Talleres y misión | Páginas de 1300–1400 px en una ventana de 690: controles clave («Comprobar mi modelo», «−/+») bajo el pliegue, y 100–150 palabras por pantalla. | Estructural | Pendiente: rediseño con el mismo criterio de mínimos pasos y poca lectura. |
| 12 | Rendimiento | En Firefox y WebKit la carrera y Río rápido tienen cuadros largos (p95 de 100–250 ms). | Por confirmar | Las mediciones sin GPU en servidor exageran el costo; hay que medir en un teléfono de gama baja real. |
| 13 | Resultados | Textos para adultos en pantallas del niño («“A la primera” cuenta los retos…», «por minuto»). | Menor | Pendiente de su decisión. |

Falsos positivos descartados: textos solo para lector de pantalla (`sr-only`) marcados como «recortados», y boyas ya hundidas contadas como blancos pequeños.

## Límites

- Sin teléfonos reales ni la APK instalada: los motores sin pantalla aproximan, pero no sustituyen, un Android de gama baja (GPU, térmica, memoria del sistema, WebView desactualizado).
- La memoria limitada se simuló con un tope de memoria de JavaScript, no con la RAM total del equipo.
- La aceleración de CPU solo existe en Chromium.
- WebKit de Playwright aproxima Safari; no es un iPhone.
- El explorador aleatorio de talleres y misión detecta bloqueos, errores y diseño, pero no evalúa si el razonamiento pedido es comprensible para un niño.
