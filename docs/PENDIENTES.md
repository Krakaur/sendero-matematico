# Pendientes vigentes

Lista única de lo que falta, confirmada por el autor el 11 de diciembre de 2026 al autorizar la web 0.29.1. Se actualiza al cerrar cada ciclo; lo terminado se borra de aquí y queda en el documento del ciclo. Los planes anteriores (`PLAN-INTEGRADO-C26-C29.md`) se conservan como historia.

## C27 · Identidad y medición

- Tarjeta personal como enlace de un solo uso, con QR y un dibujo propio, para que nadie tome el número de otra persona.
- Sonda semanal por niveles de dificultad, empezando por el nivel de primer grado, en pantalla y en papel.
- Registro de partidas abandonadas y contexto técnico grueso.
- Canal de investigación, por el que el autor descarga las series de los códigos autorizados.
- Aviso de privacidad actualizado en consecuencia, incluida la mención de servidores en el extranjero.

## C28 · Lectura de los datos

- Exportación por niño con guion de análisis para caso único.
- Primera parte del panel docente, que incluirá el avance en «El nido de los números» por tipo de reto.

## C29 · Ensayo completo

- Un estudio simulado de seis niños de principio a fin.
- Segunda parte del panel docente y textos fuera del código.
- Al cerrar: APK actualizada, pruebas en el teléfono del autor por adb y publicación formal con el primer DOI del programa.

## Después

- Segundo grado como camino aparte.
- Fase 2 de pruebas con varios modelos y dispositivos. El autor pidió «pruebas múltiples para ver que no persistan bugs» antes de invitar a compañeros de posgrado; se propuso adelantarla al cierre de C27, pendiente de su confirmación.
- Con el desarrollo ya maduro: revisión docente del banco y piloto.

## Aceptado de la auditoría del 11 de diciembre, para C27–C28

- **Sonda.** No existe una decisión de tener dos sondas por grado. El párrafo de 60 segundos del plan quedó marcado como sustituido. La sonda se define con una ficha previa (constructo, matriz fija de reactivos, puntuación, colocación) antes de construirse.
- **Métricas (O03, O04).** Las dos tasas calculan cosas distintas, y los 4 aciertos por minuto son la línea base del proyecto, no una norma. Falta nombrar cada indicador en pantalla.
- **Identidad (O09).** El límite de 400 vínculos y la asociación por intervalos se resuelven junto con la tarjeta personal.
- **Hojas (O07).** Son práctica, no formas paralelas de una sonda. La sonda en papel necesita su propia tabla de especificaciones.
- **Cobertura del camino (O05, O08).** Contar colecciones mayores con agrupaciones variadas, trabajo oral hasta 120 mediado por la docente, y tareas de producir, detectar un error o elegir una representación.
- **Accesibilidad y voz sin conexión (O10).** Probar en Android sin red, con teclado y con lector de pantalla; alternativa navegable para el reto de contar.
- **Evidencias (O11).** Matriz de evidencias para cualquier afirmación de TRL.

## Gestiones y decisiones abiertas

- **Zenodo, hojas y guía docente.** Autorizado por el autor («ok. podemos actualizarlo después»). Falta que indique la afiliación institucional y si la descripción declara la asistencia de IA.
- **INDAUTOR.** Sin decidir. Elementos: el registro es declarativo; se sugirió registrar la versión que cierre C29 y consultar antes a un especialista por el criterio de la Suprema Corte sobre obras generadas con IA (Amparo Directo 6/2025) y por la titularidad si el proyecto se vincula con la UdG.
- **IMPI.** Marca y diseño industrial, cuando la interfaz se estabilice.
- **Copia local en la laptop del autor.** Seguía en la 0.19.0; requiere `git pull`.
- **Licencia de contenidos.** CC BY-SA 4.0 elegida por el autor; falta el inventario de materiales de terceros antes de declararla para todo el repositorio.

## Defectos conocidos sin corregir

- En teléfono apaisado (640×360), con respuesta escrita, el botón Comprobar queda fuera de la vista después de un error (existe desde antes de la 0.28.0).
- Hallazgos de la fase 1 de pruebas: informes recibidos sin identificar y sin CSV (R01, R02); pestaña Docentes larga y con jerga (R09, R10); demás detalles en `C25-PRIVACIDAD-RED-Y-BETA.md`.
- Sin probar: teléfono físico, Firefox, WebKit y lector de pantalla.
