# Expediente de autoría humana · Sendero Matemático

**Autor y responsable:** Dr. Dirk Hans Krakaur Floranes.
**Obra:** Sendero Matemático, programa de cómputo educativo (web, Windows y Android), con su contenido didáctico. Repositorio: `Krakaur/sendero-matematico`.
**Periodo inspeccionado:** del 28 de noviembre al 11 de diciembre de 2026, más la reconstrucción documental de septiembre a noviembre que consta en la [bitácora de autoría](BITACORA-AUTORIA.md).
**Elaboración:** 11 de diciembre de 2026, a petición del autor. Claude (Anthropic) leyó y clasificó los mensajes; el autor debe revisarlo y firmarlo.

## 1. Para qué sirve este expediente

En el amparo directo 6/2025, la Segunda Sala de la SCJN resolvió que una obra generada exclusivamente por inteligencia artificial no es registrable ante el INDAUTOR, porque solo una persona física puede ser autora. Los comentarios a esa sentencia coinciden en un punto: cuando hay una participación humana sustancial y demostrable, la elegibilidad de la obra puede evaluarse.

Este expediente reúne la prueba de esa participación. Su complemento es la [bitácora de autoría](BITACORA-AUTORIA.md): la bitácora registra las decisiones por ciclo; el expediente inventaría todos los mensajes del autor, los clasifica y vincula cada intervención con su efecto verificable en el código y la documentación.

## 2. Fuentes y método

- **Conversación de trabajo** «Sendero Mat» (claude.ai, identificador `545326aa-8030-480f-9ac2-e92978580eca`), con 95 turnos. Los turnos humanos se leyeron uno por uno y se transcriben literalmente. Los turnos 0 a 18 tratan otros asuntos (activación de Office, audífonos Bluetooth, créditos de la API) y quedan fuera, salvo el 18, que da origen al proyecto en esta conversación.
- **Historial de Git:** 101 commits entre el 15 de septiembre y el 11 de diciembre de 2026. Los de septiembre a octubre llevan el nombre del autor (Codex operó con su cuenta); los de noviembre y diciembre, el de Claude con la línea `Co-Authored-By`.
- **Documentos de ciclo** C1 a C24 en `docs/`.

**Clasificación.** Cada intervención se asigna a una de siete categorías:

- **A.** Dirección pedagógica y de población.
- **B.** Diseño de juego e interfaz.
- **C.** Requisitos técnicos y de plataforma.
- **D.** Corrección sustantiva o crítica metodológica.
- **E.** Rechazo o reorientación de una propuesta de la IA.
- **F.** Estrategia académica, legal o de transferencia.
- **G.** Control editorial: autorizar, publicar o detener.

**Límites de la fuente.** Hay cuatro vacíos documentados:

- **Septiembre a octubre de 2026:** los mensajes que el autor dirigió a ChatGPT y Codex no están en esta conversación. Para incorporarlos, el autor puede exportar sus datos de ChatGPT (Configuración → Controles de datos → Exportar datos).
- **Capturas de pantalla:** los turnos 65, 76, 84 y 88 aparecen vacíos porque contenían imágenes que la transcripción no conserva.
- **Respuestas del turno 45:** el autor contestó ahí cuatro preguntas de opción (versión base, mecánica, servidor y entrega), pero la transcripción no guardó sus respuestas.
- **Ciclos C15 y C16 (29 de noviembre):** se desarrollaron en otra sesión de Claude que no es recuperable desde aquí.

## 3. Inventario de mensajes del autor

Fechas aproximadas: los turnos 18 a 44 son de entre el 28 de noviembre y el 8 de diciembre de 2026 (la transcripción no guarda la hora). Los turnos 47 a 59, del 9 de diciembre; los 61 a 86, del 10 de diciembre; el 90, de la madrugada del 11 (hora UTC); el 93 y el 95, del 11 de diciembre.

| Turno | Mensaje del autor (literal; se omiten partes con «…») | Cat. | Efecto verificable |
|---|---|---|---|
| 18 | «Me interesa probar esto… La pregunta de fondo es ¿Con ello, podríamos tener alguna ventaja a la hora de crear un programa complejo?» | F | Origen del trabajo sobre Sendero en esta conversación. |
| 20 | «Es que lo que propones es usar los creditos para que el programa funcione. Como gasolina para que el motor se mueva. Ese paradigma no me funciona en absoluto. Lo que cuenta es lo que puedo producir con lo que tengo… Está inspirado en arcademicskillbuilders.com, pero falta mucho para que alcance ese nivel. El asunto es que esperaba que Chatgpt pudiera ver la naturaleza del juego, me refiero a los aspectos estéticos, de jugabilidad, de velocidad, de atractivo visual, cromático, etc. Lo que me entregó, distaba mucho de eso.» | E, A, B | Rechazo de un diseño que dependa de consumo de API (el juego no usa IA en tiempo de ejecución). Criterios de calidad: estética, jugabilidad, velocidad, atractivo visual y cromático. |
| 22 | «verifica sus caraceterísticas, dame tu opinión en los aspectos que te señale y luego intenta ir a la ventana que tengo en chrome con https://www.arcademics.com/… y jugamos unos juegos, para que tengas una perspectiva comparativa.» | B, F | Método comparativo con un referente; estudio de Arcademics. |
| 24–34 | Conducción del estudio de juego: «ve directamente a https://www.arcademics.com/games/swimming-otters», «trata de jugar un juego», «Contesta las respuestas tan rápido como puedas», «trata de que tus respuestas sean correctas, debes de presionar el número que se busca, en el teclado», «intenta ahora con el nuevo juego que te dejé». | B | Observación directa de la mecánica de referencia, guiada por el autor. |
| 36 | «Ahora, debes de ver el otro lado, el lado del maestro, inspecciona la interfaz, la plataforma, todos los recovecos que puedas, la manera en que se construye, desde la perspectiva del docente, la experiencia del alumno.» | A, B | Incorporación de la perspectiva docente al diseño. |
| 40 | «Analiza Sendero, para ver su "vista docente". ¿tiene?» | B | Origen del panel docente «Mi grupo» (C17). |
| 42 | «¿que versión de sendero estás viendo? que versión hay en Github?… las mejoras que se han implementado, las consideras realmente mejoras?» | D | Auditoría crítica de las versiones previas. |
| 44 | Selección, entre las ideas propuestas, de las que debían implementarse: alta del grupo por la maestra, alias en lugar de código, tarea como contenido más modo de juego, mapa por operación, panel separado del juego, rondas por tiempo, operación sobre la canoa, rivales en carriles visibles e impulso inmediato por acierto. | B, E | Ciclo C17: Río rápido, panel «Mi grupo», tareas con modo de juego (`docs/C17-RIO-RAPIDO-Y-AULA.md`, commit `2f12b6f`). |
| 47 | «en el nivel más básico, en la sierra, un niño tarda 20 segundos en contestar aritmética simple. 4 aciertos por minuto es el baseline.» «todo está diseñado para operarse por internet, en compliance con la era digital, pero offline para que pueda funcionar sin conectividad.» «Cuotas de Cloudflare: no las consulté… lo mínimo sería consultarlas.» | A, C, D | Línea base de 4 aciertos por minuto, compuertas de hasta 45 s y ritmo de referencia ajustable (commit `938b86a`). Regla de consultar las cuotas. |
| 49 | «si bien el baseline puede ser muy bajo, el techo puede ser también muy alto… a 80 respuestas por minuto.» «el profesor tiene analfabetismo digital… Los niños, en un entorno de conectividad precaria, están peor. Lo más importante es que, la instalación y el diseño del juego tenga los mínimos pasos necesarios, esta consigna supera todo lo anterior…» «Este tipo de razonamiento "bueno, pero pueden hacerlo de otra manera" no es válido en estos entornos…» «observa como lo soluciona arcademics: abierto, sin registro, pocos pasos, obvios, sencillos, intuitivos y orientados a niños.» | A, C, D, E | Techo de 80 por minuto (commit `300f053`). Consigna rectora de mínimos pasos. Rechazo de credenciales y QR. Ciclo C18 «grupos abiertos» (commit `683c782`). |
| 51 | «los niños (nativos digitales pero con dificultades de conectividad) han aprendido a reconocer los enlaces, mientras que los adultos siguen operando por códigos o palabras…» «puedes proteger el posible uso dividiendo el 90% del uso mensual permitido por claudfare (gratuito) entre 28 (4 semanas), y asignando eso como cuota por día.» | A, C | Ingreso al grupo por enlace. Cuota diaria interna de 16 000 solicitudes (commit `39f5485`). |
| 53, 55 | «Si, fusiona», «adelante». | G | Publicación de C17 y C18. |
| 57, 59 | Encargo de una versión de escritorio (exe) para Windows y de entregarla en Google Drive. | C, G | Paquete de Windows para revisión del autor. |
| 61 | «La velocidad de los otros participantes ejerce un sentido de competencia, que no existe aquí. ¿porqué están los otros participantes estáticos? pusiste el sentido de premura en la derecha, los gates que se acercan, como si fuesen space invaders, pero esa no era la lógica del juego, sino llegar a la meta primero.» «el sistema es competitivo con los compañeros virtuales, pero permite que el usuario se apenas aventaje, y luego usa el rate del mismo usuario fijar un standard…» | D, B, A | Ciclo C19: carrera competitiva con rivales calibrados con el ritmo propio (commit `2bba490`). |
| 63 | «no es necesario que me sigas mandando los programas en zip…» «me interesa sobre todo que valores, la utilidad de esta aplicación como producción tecnocientífica… según los requisitos para Secith, 2026» | G, F | Valoración académica del proyecto. |
| 67 | «el software todavía está en una etapa muy joven de diseño…» «CEIT de Totonacapán? es de nivel doctoral, superior, no tiene primaria, y está a distancia.» Propuesta de piloto con una maestra contratada. «hay que documentarlo a fondo.» Carta de transferencia «de manera que fuera políticamente conveniente, de manera estratégica». | D, E, F | Corrección de un dato erróneo de la IA. Encargo de la bitácora. Estrategia de piloto y de transferencia. |
| 69 | Cuestiona un DOI por cada versión; propone asignarlo solo ante avances sustanciales. «no veo la razón para esta parte de "conoce a tus rivales", algunos niños tienen dificultades para leer… está orientado a la aplicación, no al niño. ¿A la salida? por que no "Empezar"?» «No se alcanza a ver toda la pantalla, y aparecen rivales de pronto…» «Cuida que las mejoras… sean válidas tanto para android como para windows, y TAMBIÉN PARA la versión web.» «el enfoque en no conectividad no es exclusivo…» | F, E, B, D, C | Ciclo C20 (commit `605619a`). Requisito de tres plataformas y de modos con y sin conexión. Política de DOI por hitos. |
| 72 | «has intentado que esas pruebas ocurran bajo diferentes condiciones?… si cambias id de navegador, condiciones de memoria, constricciones del entorno… encontrarás bugs que de otra manera se te escapan.» «Ya pesa medio giga. Pronto será demasiado pesado para instalarse en un teléfono de baja gama…» «Lo que acabamos de solucionar fueron bugs graves. Se te escaparon en las revisiones que hiciste antes. Un problema en la metodología de la supervisión y revisión que hiciste.» | D, C, A | Ciclo C21: banco de pruebas con tres motores, cinco vistas y condiciones adversas (`tools/qa-condiciones/`, commit `cf8f1e4`). Estrategia web primero. |
| 74, 78, 80 | «Si, fusiona, publica», «Adelante», «Si.» | G | Publicación de C20 y C21; ciclo C22 (commit `e9efb2f`). |
| 82 | «puedes hacer una revisión en ARcademics para ver cuantos juegos tiene, que categorías?» | B | Inventario del referente. |
| 86 | «¿Cómo consideras añadirla? piensas hacer que el mismo juego mezcle varios elementos?… o… una sección separada…?» «Puedes revisar los planteamientos de razonamiento matemático? verificar su lógica? hay non sequiturs? están ajustados a la NEM?… están clasificados en las categorías adecuadas?» «la adición de música podría ser particularmente interesante.» | A, D, B | Ciclo C23: auditoría del razonamiento (commit `7e77e4d`). |
| 90 | «Puedes considerar ambos, en secuencia? El camino de división, y, ya que termines, todas las correcciones que señalas al banco de razonamiento?» «La música de King Of Math de Oddrobo suena muy bien… con el tono, ritmo y melodía adecuadas para un proceso de concentración, motivación y alerta.» | B, A | Ciclo C24: división, banco 0.5.0, talleres 2 y música original (commit `3bf3eb8`). |
| 93 | «Si, fusiona» | G | Publicación de la web 0.27.0 (11 de diciembre, 15:21 UTC). |
| 95 | Pregunta por el historial de cambios y el uso de Cloudflare. Decide dejar para el final la revisión por docentes. Indaga qué dice la NEM de geografía y ortografía. Plantea aviso de privacidad y términos de servicio con casilla y archivo local. Da prioridad a la divulgación. Encarga este expediente. Plantea la doble vía SNII, la orientación a transferencia o propiedad intelectual y un estudio comparativo con varios agentes y varios modelos. | F, A, C, G | Este documento; entrada del 11 de diciembre en la bitácora. |

## 4. Síntesis por categoría

**A. Dirección pedagógica y de población.** El autor definió la población destinataria (niñas y niños de escasos recursos y conectividad precaria, en la sierra, con docentes con analfabetismo digital) y sus parámetros:

- Línea base de 20 s por respuesta, es decir, 4 aciertos por minuto.
- Techo de 80 por minuto.
- Los niños reconocen enlaces; los adultos operan con códigos.
- Hay niños con dificultades de lectura, por lo que el texto debe estar orientado «al niño, no a la aplicación».
- La música debe servir a la concentración, la motivación y el estado de alerta.

Estos datos no los propuso la herramienta: los aportó el autor desde su conocimiento del contexto, y cambiaron decisiones técnicas concretas. Por ejemplo, la compuerta pasó de un máximo de 14 s a uno de 45 s.

**B. Diseño de juego e interfaz.** El autor:

- eligió el referente y condujo su estudio;
- definió la lógica competitiva: rivales que compiten, que dejan que el niño apenas aventaje y que toman su ritmo propio como estándar;
- ordenó retirar elementos («Conoce a tus rivales»), renombrar botones («Empezar») y garantizar la pantalla completa;
- planteó la pregunta de diseño sobre la división y propuso la música.

**C. Requisitos técnicos y de plataforma.** El autor fijó:

- validez en Android, Windows y web;
- juego con y sin conexión según el entorno;
- la vía web mientras la APK sea pesada;
- la consulta obligatoria de las cuotas de Cloudflare y la cuota diaria del 90 % mensual repartido en 28 días;
- pruebas bajo condiciones variadas.

**D. Correcciones sustantivas y crítica metodológica.** Identificó defectos que la IA no detectó o introdujo:

- rivales estáticos;
- compuertas de lógica equivocada;
- pantalla incompleta;
- rivales que aparecían de golpe;
- credenciales impracticables;
- un dato institucional erróneo (CEIT).

Diagnosticó además un fallo de método en la revisión de la IA y exigió un banco de pruebas en condiciones adversas, que luego encontró defectos nuevos.

**E. Rechazos y reorientaciones.** El autor rechazó:

- el uso de créditos de API como «gasolina» del programa;
- los códigos QR y las credenciales de un solo uso;
- el razonamiento «pueden hacerlo de otra manera»;
- un DOI por cada versión;
- el registro en línea inmediato ante el INDAUTOR;
- el envío de ejecutables antes de tiempo.

**F. Estrategia académica, legal y de transferencia.** El autor encargó y orientó:

- la valoración ante la Secihti;
- la bitácora y este expediente;
- la política de DOI por hitos;
- el piloto con remuneración;
- una transferencia «políticamente conveniente»;
- la doble vía de evaluación;
- la prioridad de la divulgación.

**G. Control editorial.** Ninguna versión se publicó sin su autorización expresa. Están registradas en los turnos 53, 55, 74, 78, 80 y 93.

## 5. Lo que hizo la IA

Con igual precisión, consta lo siguiente:

- **Código y pruebas:** la escritura del código, las pruebas automáticas, el banco de pruebas en navegador y las mediciones.
- **Propuestas:** la IA propuso soluciones técnicas, de interfaz y de contenido. Las que el autor adoptó constan en el inventario como adopción. Las que rechazó o corrigió constan en la categoría E.
- **Redacción de documentos:** la redacción técnica de los documentos de ciclo.
- **Contenido generado:** los enunciados de los bancos de razonamiento, generados por programas que la IA escribió, con los criterios que el autor ordenó revisar (lógica, *non sequiturs*, NEM, clasificación).

La obra es, por tanto, una obra asistida por IA con dirección humana documentada, no una obra generada exclusivamente por IA.

## 6. Uso ante el INDAUTOR y la Secihti

**Registro.** Puede registrarse como programa de cómputo, con el autor como persona física autora. Conviene acompañar:

- este expediente;
- la bitácora;
- un extracto del historial de Git (fechas y huellas de los commits);
- la exportación de esta conversación y, si se recupera, la de ChatGPT.

La declaración del autor debe describir su intervención en los términos de la sección 4: requisitos, población, criterios pedagógicos, selección y arreglo del contenido, correcciones y control editorial.

**Secihti.** Los Criterios Específicos de Evaluación del SNII (DOF del 22 de abril de 2026) cuentan los derechos de autor como propiedad intelectual. También establecen que un derecho de propiedad intelectual otorgado equivale a cuatro artículos, y un desarrollo tecnológico, a uno.

**Antes del trámite.** Esto no es asesoría jurídica. Conviene confirmar los requisitos vigentes con el INDAUTOR o con su oficina de enlace estatal.

## 7. Pendientes del autor

1. Revisar este inventario y corregir cualquier atribución.
2. Exportar y conservar esta conversación y los datos de ChatGPT.
3. Completar la reconstrucción de septiembre a noviembre en la bitácora: origen de la idea, población inicial y criterios con que aceptó cada versión.
4. Indicar qué respondió en las cuatro preguntas del turno 45 (versión base, mecánica, servidor y entrega).
5. Firmar el expediente (firma autógrafa o electrónica) cuando se use en un trámite.
