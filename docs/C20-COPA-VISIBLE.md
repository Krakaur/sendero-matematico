# C20 · Copa del río visible y completa

Web 0.24.0, caché `sendero-0.24.0-carrera-c20`. 10 de diciembre de 2026. Sin cambios en el Worker ni en D1. Decisiones del autor: [bitácora](BITACORA-AUTORIA.md), entrada C20.

## Cambios

- **Preparación.** Se retira el bloque «Conoce a tus rivales» (texto para leer, ocupa espacio, no existe en la referencia y está orientado a la aplicación). El botón de salida dice «Empezar».
- **Carrera sin textos para el adulto.** Se retira la nota «Nube, Rayo y Chispa son competidores del juego»; durante la carrera se ocultan el tablero de fluidez y la nota de rapidez, que siguen registrados y visibles en «Mi progreso».
- **Todos a la vista.** La cámara de la carrera individual encuadra al grupo completo (`CircuitView.packCamera`). Se aleja de inmediato cuando el grupo se dispersa (la dispersión cambia de forma continua) y se acerca con suavidad. Un barco que quedara fuera del cuadro se muestra en el borde a su propia altura; antes saltaba a una posición fija en la esquina superior, que es lo que hacía «aparecer» rivales sin aviso. Movimiento reducido y salas compartidas conservan su cámara.
- **Pantalla completa.** `play-fit.js` ajusta la altura del río al espacio disponible (150–380 px; 110 en pantallas bajas) para que río, reto y respuestas quepan sin desplazamiento. Sólo cambia el río: el contenido matemático conserva su tamaño y, si aun así no cabe, la página se desplaza en lugar de recortarlo. Durante la carrera la barra superior se reduce al botón ♪. En teléfonos horizontales el río y el reto van lado a lado.

## Verificación (local, perfiles sintéticos, sin aula)

| Vista | Río (px) | Fondo de la tarjeta del reto | Barcos fuera de cuadro |
|---|---|---|---|
| Electron, área útil 1280×690 | 213 | 676 de 690 | 0 |
| Navegador 1280×720 | 243 | cabe | 0 |
| Navegador 1366×768 | 291 | cabe | 0 |
| Navegador 1280×600 | 150 (mínimo) | desplaza un poco | 0 |
| Android 360×740 (emulación móvil) | 223 | cabe | 0 |
| Android 412×915 | 380 | cabe | 0 |
| Android 740×360 y 640×360 horizontal | 205 | cabe | 0 |

Pruebas Node: 353 aprobadas, 0 fallidas, incluidas las nuevas de `tests/c20-pack-camera.test.js` (cuatro barcos visibles en 4 800 configuraciones aleatorias, con tres circuitos y cuatro tamaños; continuidad del encuadre cuadro a cuadro).

Límites: Android se comprobó con emulación móvil de Chromium, no con la APK en un teléfono. La APK actual no declara permiso de internet (ver `ANDROID-ARQUITECTURA.md`), lo que contradice el requisito del autor de ofrecer juego en línea y sin conexión según el entorno; queda como tarea.
