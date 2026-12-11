# C26 · Bases de primer grado y continuidad del seguimiento

Web 0.29.0, publicada el 11 de diciembre de 2026 (`main` = `1c3dcf2`). Atiende las decisiones del autor del 11 de diciembre de 2026: empezar por primer grado, porque en las primarias rurales y de la periferia los grupos de segundo y tercero tienen que retomar esas prácticas antes de avanzar, y no perder la trayectoria de una niña o un niño cuando cambia de dispositivo.

## 1. Historial de vínculos

Hasta la 0.28.0, liberar un número borraba la relación entre el código seudónimo y el perfil anterior: las partidas seguían en el servidor, pero ya no se podían unir a la misma persona.

- Migración `0008_seat_links.sql`: tabla `seat_links` (grupo, código, número de lista, perfil, fecha de liberación y motivo). No borra datos.
- Al liberar un número, la docente indica el motivo: «Es la misma persona, cambió de dispositivo» o «Lo eligió otra persona por error». El servidor guarda el vínculo anterior antes de dejar libre el número.
- La exportación para investigación une al código los perfiles marcados como la misma persona y deja fuera los demás.
- El receptor local (`server/receiver.mjs`) hace lo mismo que el Worker.

No se agregan datos personales: la tabla sólo relaciona identificadores que el servidor ya tenía.

## 2. Camino «El nido de los números»

Es el estudio del número que antecede al cálculo. Aparece primero en Explorar. El nombre visible no menciona el grado: una niña de tercero que necesita estas bases no debe quedar señalada.

| Tipo | Qué pide | Idea que practica |
|---|---|---|
| Contar | Cuántas semillas hay | Conteo uno a uno, apoyado en filas de cinco y grupos de diez |
| Qué sigue | El número siguiente, de 1 en 1 o de 2, 5 y 10 | Sucesión ascendente y cambio de decena |
| Qué va antes | El número anterior, de 1 en 1 o de 10 en 10 | Sucesión descendente |
| Mayor y menor | Elegir entre cuatro números | Comparación; en el nivel 4, pares con cifras invertidas (47 y 74) |
| Formar | Barras de diez y semillas sueltas | Valor posicional: decenas y unidades |
| Completar | Cuántas faltan para 5, 10, 20 o la decena siguiente | Complementos, base del cálculo mental |

Niveles: 1, hasta 10; 2, hasta 20; 3, hasta 50; 4, hasta 100. El nivel sube y baja con la misma regla adaptativa de los demás caminos.

Decisiones de diseño:

- **Sin reloj y sin carrera.** Se juega con cuatro opciones, pista, solución explicada y el botón Escuchar, que lee el reto a quien todavía no lee. No entra a la Copa, al Río rápido ni a las salas.
- **Sin banco.** La respuesta de cada reto se deduce del tipo y de dos números, así que un informe o un respaldo se validan con una función (`validBasesQuestion`) y la aplicación no crece con contenido.
- **Distractores con sentido.** Confundir antes y después, repetir el número mostrado, invertir decenas y unidades o dar un dato del dibujo.
- **Sin dos retos seguidos del mismo tipo.**
- **Corrección general:** al pasar de reto después de abrir una pista o la solución, la vista regresa al enunciado. Antes, en pantallas bajas, el reto nuevo podía quedar fuera de la vista en todos los caminos con opciones.

Correspondencia curricular: los tipos siguen los contenidos de estudio de los números de primer grado del Programa Sintético de la Fase 3. Una auditoría externa cotejó las columnas del programa el 11 de diciembre (`AUDITORIA-20261211-RESPUESTA.md`). La cobertura es parcial: contar colecciones sólo llega a 20 (el programa pide hasta 100), no hay producción oral ni sucesión hasta 120, y los niveles 10, 20, 50 y 100 son una decisión didáctica del programa, no una nomenclatura oficial. Ninguna persona docente ha revisado todavía este camino.

Correcciones de la web 0.29.1, a raíz de esa auditoría: el audio de los retos de comparar leía las opciones de menor a mayor y delataba la respuesta; ahora las lee en el orden en que se ven. El camino ya no muestra tablas de rapidez al terminar ni en «Mi progreso». La exportación para investigación incluye este camino.

## 3. Hojas para imprimir

`web/hojas.html` genera hojas de práctica con el mismo generador del juego. Cada combinación de nivel y folio produce siempre la misma hoja de doce ejercicios y su clave. En papel se escribe el número, porque leer y escribir cifras también es contenido de primer grado. La segunda página trae la clave y una guía docente de una página: para qué sirve, cómo usarla, qué observar y cuándo cambiar de nivel.

- Funciona sin conexión y no guarda ni envía nada; el nombre queda sólo en el papel.
- Pensada para carta, en blanco y negro.
- Ejemplos en `docs/imprimibles/` (un PDF por nivel, folio 1).
- Cada hoja declara la licencia CC BY-SA 4.0 del contenido, elegida por el autor. La declaración para todo el repositorio queda pendiente del inventario de materiales de terceros.

En Android, la aplicación instalada no imprime desde la vista web; las hojas se obtienen desde un navegador o con los PDF.

## 4. Verificación

- `npm test`: 391 pruebas, 390 aprobadas, 1 omitida por diseño, 0 fallidas. Diez pruebas nuevas en `tests/c26-bases.test.js` (80 000 retos generados y validados, textos, validación de informes y respaldos, hojas reproducibles) y las del historial de vínculos.
- Recorridos en navegador (Chromium) contra un servidor local: sesiones completas en 320×568, 360×640, 1280×800, 640×360 y 568×320, niveles 1 a 4, con pista, dos errores, solución, repaso final y página de progreso. Sin errores de consola; el enunciado, el dibujo y las cuatro respuestas caben sin desplazar en todos los casos medidos.
- 160 hojas (4 niveles × 40 folios) medidas en modo de impresión: todas caben en una página; la más alta ocupa 988 de 1056 px.
- Regresión con `tools/qa-condiciones` (calma y copa, teléfono, apaisado y escritorio): sin errores. Un hallazgo que ya existía en la 0.28.0: en apaisado (640×360), con respuesta escrita, el botón Comprobar queda fuera de la vista después de un error.
- Cuotas de Cloudflare: lecturas antes y después en `qa-private/c26-2026-12-11/cuotas.md`. Consumo atribuible: cero. La primera corrida del ciclo se hizo sin lectura previa propia; quedó anotado ahí.

No se probó en un teléfono físico, en Firefox ni en WebKit, ni con lector de pantalla. El reto de contar no es resoluble sin ver el dibujo: la etiqueta accesible no anuncia la cantidad.

## 5. Fuera de este ciclo

- Lectura docente del camino por tipo de reto (pasa al panel docente, C28). Hoy el panel sólo muestra las operaciones.
- Tareas asignadas y salas con este camino.
- Tarjetas personales impresas: dependen de la tarjeta como enlace de un solo uso (C27).
- Segundo grado, que el autor pidió tratar por separado.
- Partidas abandonadas y contexto técnico (C27).

## 6. Publicación

El autor autorizó la fusión y la migración 0008 el 11 de diciembre («Si, autorizo.»). GitHub Actions 48891335605 terminó con éxito; se comprobó `/health`, la versión 0.29.0 en GitHub Pages, la página de hojas y, con una consulta de sólo lectura, que la migración 0008 quedó registrada y la tabla `seat_links` existe vacía.
