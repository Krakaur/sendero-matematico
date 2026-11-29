# C16 · Entrada a la versión publicada

Objetivo: el enlace normal abre siempre una versión completa, sin botón «Actualizar», sin esperar a la red cuando la versión ya está guardada y sin perder el progreso (localStorage).

## Diseño

- **Una sola caché completa responde a todo** (`web/sw.js`). El worker responde primero desde la caché de su versión si está completa; si no, desde la versión anterior completa más reciente. Nunca combina archivos de dos versiones y no espera a la red para archivos guardados. Lo que no está en `FILES` va a la red.
- **Instalación atómica en segundo plano.** `Cache.addAll` guarda todos los archivos o ninguno. Una caché con `index.html` se considera completa porque solo `addAll` escribe en ella.
- **Descarga fallida = se conserva la versión anterior.** Si una actualización no completa la descarga, el worker se instala igualmente pero sirve la versión anterior completa y reintenta en aperturas posteriores (como máximo cada 30 s). Esto sustituye al worker 0.19 (red primero), que mezclaba versiones con conexión parcial. En una primera instalación sin caché previa, la instalación falla y el navegador vuelve a intentarlo.
- **Paso a la nueva versión.** Al activarse, o al completar un reintento, el worker borra las versiones antiguas y avisa a las páginas abiertas (`SENDER_VERSION`). La página solo se recarga si la versión es **más nueva** que la suya y en un momento seguro (`applyFrontendWhenSafe`): rutas `''`, `#explorar`, `#logro` y `#acerca`, ningún formulario con foco y ningún campo con texto escrito (también en la pantalla de acceso). Si el momento no es seguro, vuelve a comprobarlo cada 3 s. El worker nunca fuerza la navegación.
- **Ahorro de descarga.** La instalación usa `cache: 'no-cache'`: cada archivo se revalida y, si no cambió, el servidor responde 304 y se reutiliza la copia HTTP. Nunca se guarda una copia sin revalidar.
- **Marcadores antiguos.** `actualizar.html` y `update.js` redirigen de inmediato al enlace normal y no piden ninguna acción al jugador.

## Mediciones (banco local, Chromium, navegador reiniciado antes de cada apertura)

La raíz candidata es la 0.20.0 con este cambio. La 0.20.1 es una publicación ficticia posterior con un único CSS modificado. Todas las aperturas se hicieron con perfiles sintéticos, sin aula vinculada.

| Caso | Resultado |
| --- | --- |
| Caché caliente, red detenida | Arranca en 0,26 s con 0 respuestas de red; normal 0,29 s; 1,5 s por respuesta 0,29 s; sin red 0,28 s y «Lista sin conexión» |
| 0.19 → candidata, red normal, respuesta pendiente | Primera apertura en 0.20.0; respuesta conservada; 270 KB (13 descargas y 137 respuestas 304, antes 9,2 MB) |
| 0.19 → candidata, conexión parcial | 1.ª apertura no arranca (la sirve el worker 0.19); 2.ª y 3.ª abren la 0.19 completa (0,29 y 0,36 s); al volver la red: 0.19 completa y, en la apertura siguiente, 0.20.0; datos conservados |
| 0.20.0 → 0.20.1, red normal | Abre la 0.20.0 guardada (0,27 s) y se recarga sola en la 0.20.1 en menos de 9 s; 55 KB; respuesta conservada |
| 0.20.0 → 0.20.1, conexión parcial | Tres aperturas con la 0.20.0 completa; al volver la red, la 0.20.1; datos conservados |
| Acceso con texto escrito y foco | No se recarga con foco ni tras perder el foco con texto; al vaciar el campo, se recarga en 0,9 s en la 0.20.1 |

## Riesgos y pendientes

- **Cada publicación debe cambiar `sw.js`** (VERSION y caché). Si se publican archivos sin cambiar `sw.js`, los jugadores siguen con la versión guardada. Con red primero se veían de inmediato.
- **Primera apertura con el worker 0.19 y conexión parcial.** Esa apertura la sirve todavía el worker 0.19 publicado, que mezcla archivos. A partir de la apertura siguiente, el worker nuevo entrega la versión anterior completa.
- **Ahorro real en GitHub Pages.** Depende de que los validadores (ETag/Last-Modified) de los archivos no modificados se mantengan entre despliegues y de que la caché HTTP del navegador conserve las copias. Si no es así, la descarga es completa, pero sigue siendo correcta. Una alternativa robusta es un manifiesto de hashes en `sw.js` para copiar los archivos sin cambios desde la caché anterior. No se implementó porque exige generar y comprobar los hashes en cada publicación.
- **Recuperación tras conexión parcial.** Se descargaron unos 8 MB y no los pocos KB que cambiaron. Se observaron unas 270 solicitudes, lo que apunta a varios intentos, y no se investigó. Una hipótesis es que las revalidaciones fallidas invalidan las copias HTTP.
- **Página 0.19 en la pantalla de acceso.** La regla publicada en 0.19 solo recarga con un perfil activo, así que esa página queda en la 0.19 completa hasta la siguiente apertura o navegación.
- **Imágenes tardías.** Una página antigua abierta mientras se activa la nueva versión puede pedir imágenes nuevas. No hay `import()` dinámicos, así que no se mezcla código.
