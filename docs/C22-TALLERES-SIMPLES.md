# C22 · Talleres y misión en una sola pantalla

Web 0.26.0, caché `sendero-0.26.0-talleres-c22`. 10 de diciembre de 2026. Sin cambios en el Worker, en D1, en la lógica de los talleres ni en la evidencia que recibe el docente. Decisiones del autor: [bitácora](BITACORA-AUTORIA.md).

## Diagnóstico (medido, 1280×690 y 360×740)

- La consigna empezaba a 414 px de altura: encima había cabecera, perfil, título grande, ocho íconos de 48 px y una etiqueta de fase.
- «Comprobar mi modelo» quedaba entre 737 y 1325 px, fuera de la pantalla en los ocho talleres y en ambos tamaños.
- Un jardín de 1 × 1 se dibujaba de 230 px; las cestas de 4 frutos ocupaban media pantalla.
- Cada pantalla tenía 98–123 palabras, de las cuales una parte eran notas para adultos («Puedes probar cambios. Se registran al pulsar…», «Tu ritmo no se puntúa…»).
- No había forma de escuchar la consigna.

## Cambios

- **Una sola pantalla.** Cabecera de una línea («Pausar»), progreso con íconos pequeños, sin etiqueta de fase en la construcción. En pantallas anchas, consigna y botones a la izquierda y el modelo a la derecha; en la misión, la mesa de paquetes a la derecha.
- **Botones cortos.** «Comprobar», «Una pista» y «↺»; los nombres completos quedan para el lector de pantalla.
- **Escuchar.** Botón 🔊 en la consigna de cada taller, en las explicaciones (numeradas y leídas como «Opción 1…») y en la historia de la misión. Usa la voz española local; si no hay, cualquier voz española del sistema (algunas leen en línea).
- **Modelos a escala.** Cada cuadro del jardín mide entre 18 y 40 px según el alto disponible; las cestas se acomodan en cuadrícula; en teléfono cada contador ocupa una sola línea.
- **Menos lectura para el niño.** Fuera las notas para adultos; la retroalimentación aparece solo después de comprobar («Todavía no. Prueba otra vez.»).
- **Misión.** Al abrir la mesa o cambiar de fase, el siguiente control se desplaza a la vista; la solución ocupa menos.
- **Catálogo de talleres en teléfono.** El botón de inicio aparece antes que el texto largo.

## Resultado medido

| | Antes | Después |
|---|---|---|
| Inicio de la consigna (escritorio) | 414 px | 115 px |
| «Comprobar» (escritorio, 8 talleres) | 737–1325 px | 251–311 px |
| «Comprobar» (teléfono 360×740) | 760–1352 px | 476–720 px |
| Talleres que caben completos en 1280×690 | 0 de 8 | 8 de 8 |
| Palabras por pantalla | 98–123 | 53–78 |

Banco de condiciones (`tools/qa-condiciones`): 28 partidas de talleres y misión con Chromium, Firefox y WebKit, cinco vistas, sin red, almacenamiento lleno, giro, memoria limitada y CPU lenta. Sin errores ni bloqueos.

Un primer intento con la barra de botones fija al pie en teléfono **tapaba los contadores del modelo** (lo detectó el banco). Se descartó: cada contador pasó a una línea y la barra va en su lugar.

## Pendiente

- En teléfono pequeño (320×568) y horizontal, algunos talleres aún requieren desplazar para llegar a «Comprobar».
- Los talleres asignados por el docente usan otra vista (`assigned-workshop-view.js`): reciben el diseño compacto, pero todavía no el botón 🔊.
- Las consignas siguen teniendo 12–26 palabras; acortarlas cambia el contenido revisado y requiere su decisión.
