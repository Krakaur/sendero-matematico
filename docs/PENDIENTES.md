# Pendientes vigentes

Lista única de lo que falta, confirmada por el autor el 11 de diciembre de 2026 al autorizar la web 0.29.1. Se actualiza al cerrar cada ciclo; lo terminado se borra de aquí y queda en el documento del ciclo. Los planes anteriores (`PLAN-INTEGRADO-C26-C29.md`) se conservan como historia.

## C27 · Identidad y medición

Primera entrega hecha (`C27-BARRIDO-Y-SONDA.md`): barrido de todos los controles, corrección de «Quitar» en lugares libres, ficha de la sonda en borrador y protocolo de publicación. Falta:

- **Construir el «Reto de la semana»** según `FICHA-SONDA-v1.md`, ya cerrada. Hecho: generador de formas y resultados (`web/reto.js`) y pantalla en modalidad «solo» (web 0.30.0; `C27-BARRIDO-Y-SONDA.md`, sección 7). La señal breve por omisión quedó confirmada por el autor. Por confirmar: que el nivel lo elija la persona adulta mientras no exista la colocación, y si el sonido del reto debe encenderse solo. Falta, en este orden:
  1. ~~Pantalla del reto en modalidad «solo».~~ Hecho. Queda la colocación de la semana 0 (ficha, sección 13).
  2. Guardado y envío: formato nuevo de informes, que incluye de una vez las partidas abandonadas y el contexto técnico.
  3. Opciones de la docente (reloj, corrección) y gráfica por serie en el panel.
  4. Forma en papel y rúbrica oral provisional.
  5. Rivales virtuales y equipo.
- Contar colecciones hasta 50 con semillas más pequeñas, primero en la práctica (sugerencia del autor).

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
- Fase 2 de pruebas con varios modelos y dispositivos, después de actualizar la APK (decisión del autor). Antes de invitar a compañeros de posgrado.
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

- **Lenguas indígenas: en pausa por decisión del autor, no descartado.** Cuando haya una versión más madura, el autor actualizará las bases de traducción (hoy generadas sobre una versión anterior), hará una revisión a fondo de los errores y las someterá a inspección antes de integrarlas. Aprobó «enfáticamente» cuatro condiciones, que son requisito de la integración:
  1. **Las cifras no cambian.** Si las cifras de una traducción difieren del original, se descarta y queda el español.
  2. **Las dos lenguas a la vista.** Se muestra la traducción junto al español; no lo sustituye.
  3. **Canal para corregir.** Un control de «esta traducción está mal» que guarde el reporte en el dispositivo y lo exporte, también sin conexión.
  4. **Se elige a propósito y dice lo que es.** Opción desactivada por omisión, rotulada como traducción automática en revisión; los textos legales, sólo en español.
  Primer alcance sugerido: las consignas de «El nido de los números». Queda por aclarar la vía de acceso al traductor antes de publicar con licencia abierta. Detalle en `EVALUACION-LENGUAS-20261211.md`.
- **Zenodo, hojas y guía docente.** Autorizado por el autor, sin afiliación institucional y con la declaración de IA y la bitácora adjuntas (`PROTOCOLO-DE-PUBLICACION.md`). Falta que lea los tres PDF y confirme, porque el registro es permanente.
- **Pruebas múltiples.** Decisión del autor: sólo después de actualizar la APK, y eso sólo después de terminar de configurar bien los juegos.
- **INDAUTOR.** Sin decidir. Elementos: el registro es declarativo; se sugirió registrar la versión que cierre C29 y consultar antes a un especialista por el criterio de la Suprema Corte sobre obras generadas con IA (Amparo Directo 6/2025) y por la titularidad si el proyecto se vincula con la UdG.
- **IMPI.** Marca y diseño industrial, cuando la interfaz se estabilice.
- **Copia local en la laptop del autor.** Seguía en la 0.19.0; requiere `git pull`.
- **Licencia de contenidos.** CC BY-SA 4.0 elegida por el autor; falta el inventario de materiales de terceros antes de declararla para todo el repositorio.

## Defectos conocidos sin corregir

- Durante una ronda de Río rápido no se puede apagar el sonido: el botón queda tapado, aunque el teclado llega a él.
- Falta revisar qué ve un estudiante cuando la docente lo quita del grupo (el servidor le responde 401).
- El barrido de controles no llenó formularios ni cubrió contenido aleatorio, y dejó en cola el segundo nivel de las secciones de docente y de estudiante en grupo.
- Hallazgos de la fase 1 de pruebas: informes recibidos sin identificar y sin CSV (R01, R02); pestaña Docentes larga y con jerga (R09, R10); demás detalles en `C25-PRIVACIDAD-RED-Y-BETA.md`.
- Sin probar: teléfono físico, Firefox, WebKit y lector de pantalla.
