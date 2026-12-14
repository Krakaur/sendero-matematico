# Bitácora de autoría y decisiones humanas

Autor y responsable del proyecto: Dr. Dirk Hans Krakaur Floranes.

## Propósito

Este registro documenta, con fecha y fuente, las decisiones de diseño que tomó el autor en el desarrollo de Sendero. Distingue esas decisiones de la ejecución técnica que realizaron herramientas de inteligencia artificial bajo su dirección. Sirve a tres fines:

1. **Acreditar intervención humana significativa** en una obra desarrollada con asistencia de IA. Es la condición que la jurisprudencia mexicana reciente asocia a la protección autoral; el expediente de registro ante el INDAUTOR debe acompañarse de este documento.
2. **Sustentar el informe técnico** del desarrollo tecnológico ante la Secihti (SNII), que pide distinguir la contribución propia y la validación realizada.
3. **Conservar la trazabilidad del diseño**: por qué el juego es como es y quién lo decidió.

## Criterio de registro

Se registra como decisión del autor lo que él definió, eligió, aprobó, rechazó o corrigió: población destinataria, requisitos, prioridades, umbrales, criterios pedagógicos y de juego, publicación y alcance. Se registra como ejecución asistida lo que la herramienta propuso o realizó por indicación suya: código, pruebas, mediciones y redacción técnica. Una propuesta de la herramienta solo cuenta como decisión del autor cuando él la adoptó expresamente; se anota entonces la adopción, no la propuesta.

Herramientas empleadas: un agente de programación de OpenAI (Codex) entre septiembre y octubre de 2026, que operó con la cuenta del autor (los commits llevan su nombre), y Claude (Anthropic) desde el 29 de noviembre de 2026 (commits con autor «Claude» y la línea `Co-Authored-By`). La revisión, aprobación y publicación de cada versión correspondieron al autor. La ejecución volvió a contar con Codex el 12 de diciembre para consolidar C27, probar el recorrido en equipos físicos y corregir sus resultados. El documento de [contribuciones](CONTRIBUCIONES-SENDERO.md) distingue las decisiones del autor, la ejecución asistida y la revisión humana pendiente.

Fuentes: **[C]** conversación de trabajo con el autor, con sus palabras cuando se citan (inventario completo en `EXPEDIENTE-AUTORIA.md`); **[D]** documento del repositorio; **[G]** historial de Git. Las entradas de septiembre y octubre son una **reconstrucción** a partir de documentos e historial; el autor debe revisarlas y completarlas.

## Registro

Para consultar cada versión de la web, Android y las revisiones internas de C27, véase la [cronología de versiones y pruebas](CRONOLOGIA-DE-VERSIONES.md).

### 15 de septiembre de 2026 · Fundación (0.1.0 – 0.4.0) — reconstrucción [G][D]

- Concepción de Sendero como juego de práctica aritmética propio, tomando a Arcademics como referente competitivo, para funcionar sin conexión.
- Exigencia de que la edición Android fuese independiente del navegador; ante la edición híbrida con WebView, se documentó como requisito una edición nativa (`ANDROID-ARQUITECTURA.md`, `ANDROID-NATIVO.md`).
- Requisito de perfiles separados por estudiante y de entrega de resultados al docente; la auditoría de alcance registra que la separación de perfiles en web y Windows «es un requisito previamente solicitado» (`AUDITORIA-DE-ALCANCE.md`).
- *Pendiente de completar por el autor:* origen de la idea, población inicial prevista y criterios con que aceptó cada versión.

### 13 y 14 de octubre de 2026 · Regata web (0.5.0 – 0.9.0) — reconstrucción [D][G]

- Decisión de desarrollar el ciclo exclusivamente por la vía web (`PLAN-MEJORA-PROGRESIVA.md`).
- Elección del bosque ilustrado con cuatro personajes como identidad visual (`HANDOFF.md`).
- Encargo de desarrollar a fondo la carrera «con el referente competitivo de Arcademics» y autorización para sustituir la web pública tras respaldarla (`SEGUIMIENTO-MEJORA-PROGRESIVA.md`).
- Rúbrica de valoración de cada criterio, aplicada por el autor (0 a 3) (`PLAN-MEJORA-PROGRESIVA.md`).
- Traslado del servicio del aula a Cloudflare Workers y D1 con plan gratuito, y regla de consultar las cuotas antes y después de cada prueba (`AGENTS.md`, `CONTROL-CUOTAS-PRUEBAS.md`).

### 21 y 22 de octubre de 2026 · Aula y evidencia docente (C3 – C14) — reconstrucción [G]

- Tareas versionadas asignadas por el docente, evidencia de apoyos y lectura docente, salas de cuatro asientos y cuentas portátiles. *Pendiente:* precisar qué requisitos formuló el autor en cada ciclo.

### 29 de noviembre de 2026 · Razonamiento y entrada (C15, C16) [D]

- El autor señaló que las mejoras se habían concentrado en la carrera y habían dejado atrás el razonamiento; de ahí la misión «Preparar paquetes para compartir» (`C15-MISION-PAQUETES.md`).
- La entrada debía abrir siempre una versión completa, sin botón «Actualizar» ni pérdida de progreso (`C16-ENTRADA.md`).

### 9 de diciembre de 2026 · Río rápido y panel docente (C17) [C]

- Encargo de implementar las mejoras derivadas de la comparación con Arcademics, sobre la base 0.20.0, con «Río rápido» como modo nuevo y en una rama separada.
- **Línea base de la población:** «en el nivel más básico, en la sierra, un niño tarda 20 segundos en contestar aritmética simple. 4 aciertos por minuto es el baseline».
- **Techo:** el juego debe admitir respuestas casi inmediatas, del orden de 80 por minuto, sin consecuencias técnicas.
- **Conectividad:** «todo está diseñado para operarse por internet, en compliance con la era digital, pero offline para que pueda funcionar sin conectividad».
- **Cuotas:** consultar siempre las cuotas de Cloudflare, aunque no se usen, y protegerlas con una cuota diaria igual al 90 % del uso mensual gratuito dividido entre 28 días.
- Autorización de publicar el servicio para uso público y de fusionar la versión («Si, fusiona»).

### 9 de diciembre de 2026 · Grupos abiertos (C18) [C]

- **Consigna rectora:** «Lo más importante es que, la instalación y el diseño del juego tenga los mínimos pasos necesarios, esta consigna supera todo lo anterior».
- Rechazo de credenciales de un solo uso y de códigos QR: el profesorado de la población tiene analfabetismo digital y los niños no pueden leer un QR con el mismo teléfono; «Este tipo de razonamiento "bueno, pero pueden hacerlo de otra manera" no es válido en estos entornos».
- Aceptación expresa del intercambio que hace Arcademics: sacrificar aspectos de privacidad y seguridad para lograr un acceso abierto, sin registro, con pocos pasos obvios y orientados a niños.
- Los niños reconocen y tocan un enlace de WhatsApp; creación abierta de grupos sin autorización previa; publicación inmediata.
- Solicitud de una versión de escritorio para Windows, para observar el avance.

### 10 de diciembre de 2026 · Carrera competitiva (C19) [C]

- Diagnóstico del autor: los rivales estaban estáticos, no había sentido de competencia y las compuertas que se acercaban «como si fuesen space invaders» no correspondían a la lógica del juego, que es llegar primero a la meta.
- Criterio de competencia: los compañeros virtuales compiten de verdad, dejan que el niño apenas aventaje y toman su propio ritmo como estándar. Encargo de estudiar el código de Arcademics, valorar su utilidad pedagógica y aplicarla.
- Aprobación de la fusión. Indicación de no enviar más ejecutables hasta que el juego esté más avanzado.
- Encargo de valorar Sendero como producción tecnocientífica según los criterios de la Secihti 2026.

### 10 de diciembre de 2026 · Valoración académica [C]

- El autor considera el software «en una etapa muy joven de diseño», con defectos y pocos juegos, y fija un plan de trabajo diario durante meses.
- Descarta el CEIT de Totonacapán como sede de piloto (nivel doctoral, a distancia).
- Propone, para el futuro, un piloto con una maestra contratada en línea con remuneración.
- Aprueba documentar a fondo la autoría (este documento).
- Pide que la carta de transferencia se plantee «de manera que fuera políticamente conveniente, de manera estratégica».
- Cuestiona generar un DOI por versión y propone asignarlo solo ante avances sustanciales o al producto terminado.

### 10 de diciembre de 2026 · Copa del río visible y completa (C20) [C]

- Retiro del bloque «Conoce a tus rivales»: algunos niños tienen dificultades para leer, ocupa espacio, no existe en Arcademics y «está orientado a la aplicación, no al niño».
- El botón de salida dice «Empezar» en lugar de «¡A la salida!».
- La pantalla de juego debe verse completa, y los rivales no deben aparecer de pronto en la parte superior.
- **Requisito de plataformas:** toda mejora, anterior o posterior, debe valer en Android, en Windows y en la versión web.
- **Requisito de conectividad:** el enfoque sin conexión no es exclusivo; según las condiciones del entorno, el juego ofrece jugar en línea o sin conexión.

### 10 de diciembre de 2026 · Revisión integral con condiciones variadas (C21) [C]

- Crítica metodológica del autor: los defectos graves corregidos en C20 escaparon a las revisiones anteriores; las pruebas deben ejecutarse bajo condiciones distintas (identidad del navegador, memoria, restricciones del entorno) para encontrar fallos que de otro modo no aparecen.
- Encargo de una revisión «crítica, profunda, minuciosa» del resto de los juegos con ese criterio.
- **Estrategia de distribución:** el objetivo son niños de escasos recursos; la APK ya pesa demasiado para teléfonos de gama baja y crecerá con más juegos. Mientras se optimiza, se mantiene abierta la vía web (GitHub Pages); con una versión 1.0 se explorarán ambos enfoques.

### 10 de diciembre de 2026 · Talleres y misión (C22) [C]

- Autorización para publicar C20 y C21 («Si, fusiona, publica») y encargo de rediseñar talleres y misión con el criterio de mínimos pasos y poca lectura («Adelante»).

### 10 de diciembre de 2026 · Auditoría del razonamiento (C23) [C]

- Pregunta de diseño del autor: integrar la división mezclando habilidades en un mismo juego o en una sección aritmética separada.
- Encargo de revisar los planteamientos de razonamiento: lógica, *non sequiturs*, ajuste a la NEM, clasificación y vigencia de su implementación.
- Propuesta del autor: añadir música a la sección de razonamiento.
- Encargo de revisar King of Math (mathgames.com).

### 10 de diciembre de 2026 · División y banco de razonamiento (C24) [C]

- Decisión de secuencia del autor: «Puedes considerar ambos, en secuencia? El camino de división, y, ya que termines, todas las correcciones que señalas al banco de razonamiento?».
- Preferencia musical del autor: la música de King of Math (Oddrobo) «suena muy bien»; pide algo con «el tono, ritmo y melodía adecuadas para un proceso de concentración, motivación y alerta», y pregunta si basta un MIDI o se necesita otro formato, o si conviene un banco público.
- Autorización de la fusión y publicación de la web 0.27.0 («Si, fusiona», 11 de diciembre).

### 11 de diciembre de 2026 · Control del servicio, privacidad, autoría y estrategia [C]

- **Control del servicio:** el autor pide verificar el tamaño del Worker antes y después, el historial de cambios y la cronología del uso de Cloudflare, y explicar por qué el panel muestra tan pocas consultas.
- **Validación docente:** la revisión del banco por al menos dos docentes de primaria se deja «para el final».
- **Cobertura:** pregunta si todos los juegos tienen modo individual y multijugador y si las pruebas cubren ambos modos.
- **Ampliación curricular:** pregunta qué dice la NEM de geografía y ortografía.
- **Privacidad y consentimiento:** plantea incluir los términos de servicio y el aviso de privacidad «de la manera tradicional, mediante un cuadrito y un link a un archivo txt local», y pide una propuesta para los datos de menores.
- **Prioridad:** «hay que darle, de momento, prioridad al contenido como "Divulgación: materiales gratuitos y comprensibles."»
- **Autoría:** encarga una inspección profunda de todos sus mensajes para justificar su autoría frente a la IA (`EXPEDIENTE-AUTORIA.md`).
- **Estrategia de evaluación:** diseñar Sendero para que sirva a la vez de base de un artículo sobre didáctica de la NEM asistida por TIC y de desarrollo tecnológico, «evaluado a fondo, desde el diseño», con orientación a la transferencia tecnológica o a la propiedad intelectual.
- **Evaluación externa:** propone un nuevo estudio comparativo con Arcademics, primero con varios agentes y después con varios modelos, y sugiere Antigravity para evaluar movimiento, jugabilidad, capturas y niños simulados de varias edades.

### 11 de diciembre de 2026 · Datos de menores, red e investigación (C25) [C]

- **Minimización:** «Los nombres de pila no tienen porque viajar, ni me parece que sean de utilidad. Mucho más lo sería un identificador que permitiera seguir el desarrollo del niño.» Los identificadores «deben de ser personalizados, pero pueden ser anónimos». Resultado: sólo los números de lista viajan, con un código seudónimo persistente por plaza (C25, capa 2).
- **Marco normativo:** el autor descarta la guía de la UACJ y establece que aplica la normativa federal; lo que importa es «el uso estadístico, de investigación, y de procesamiento de datos», posiblemente con una N pequeña, siguiendo «la normatividad ética establecida, tradicional, en la práctica».
- **Revisión ética y custodia:** propone como vías la mesa de padres de familia, la dirección de la escuela o el comité de ética de The-Sci, y pregunta si la responsabilidad del consentimiento puede recaer en el aplicador, el docente o la escuela, probablemente coautores.
- **Beta testing:** los niños simulados se usan «con la finalidad exclusiva de perfeccionamiento técnico y detección de errores», de manera complementaria y no sustitutiva.
- **Red:** «Va siendo tiempo de que probemos la red», empezando por la sala del aula en un servidor local.
- **Historia:** pide revisar el proyecto «desde donde nació» (etapa ChatGPT/Codex, versiones 0.1.0–0.19.0) e incluir todos los cambios; si falta información, pedírsela a Astra (`HISTORIA-DEL-PROYECTO.md`).
- **Crítica metodológica:** cuestiona si el acuerdo entre modelos ya es práctica común y propone técnicas creativas, pensamiento complejo, roles independientes, round robin, triple ciego, itinerancia y corridas separadas.
- **Intención del producto:** «ofrecer una herramienta integral, que sea de verdadera utilidad para la NEM, gratuita, de fácil implementación».
- Aprobación: «¿Empiezo por las tres capas…? Sí. Suena bien, y, después, lo que te comento arriba.»
- Autorización de la fusión y publicación de la web 0.28.0, con la migración 0007 que borra los nombres guardados en producción («Si, autorizo. Fusiona.», 11 de diciembre). El autor proporciona el domicilio del responsable para el aviso de privacidad.

### 11 de diciembre de 2026 · Orientación tras C25 [C]

- **Identificación:** pregunta qué ocurre si dos estudiantes usan el mismo número de lista, y si Sendero podría usar cookies «con el mismo tratamiento» que Arcademics, al menos en la versión web.
- **Validación en ambiente real:** el piloto con una maestra y el informe técnico se dejan «también al final, ya que el desarrollo se considere lo suficientemente maduro, y puesto a punto».
- **Propiedad intelectual:** «el IMPI regula la propiedad industrial, técnicamente, software cae más en eso que una obra literaria. No se protege el código (aunque se podría proteger) sino el programa.» Pide considerar ambas vías (INDAUTOR e IMPI) y explorar la del IMPI con una búsqueda a profundidad.
- **Fase 2:** las pruebas con varios modelos y dispositivos reales merecen «su propio plan, harness, prompt maestro y conversación, con entrega de resultados directamente aquí». Ofrece conectar por USB un teléfono, incluido uno de gama baja, con permisos ADB, y usar ChatGPT de escritorio y Antigravity.
- **Panel docente:** simplificar «no implica quitar opciones, ventajas o beneficios»; toma a Arcademics como equilibrio entre amplitud de configuración y uso intuitivo.
- **Divulgación:** plantea liberar materiales en repositorios públicos con licencia adecuada (Zenodo, GitHub, ResearchGate) y versiones bilingües u orientadas a poblaciones específicas: comunidad latina en Estados Unidos, Chile, portugués, niños andinos y lenguas indígenas de México (totonaco, maya, náhuatl, zapoteco, tsotsil). Pide valorar impacto, costo, dificultad y compatibilidad con la NEM.
- **Herramientas:** pide revisar si OpenClaw persiste en su equipo y valorar su utilidad actual.

### 11 de diciembre de 2026 · Seguimiento individual y plan integrado [C]

- **Problema científico planteado por el autor:** con una N grande el seguimiento estadístico por grupos basta; con un solo grupo de 5 a 8 niños, sin seguimiento individual no se detectan atípicos y «la relevancia y utilidad es muy limitada». El interés de las cookies no es comercial: es «técnico, estadístico, científico y pedagógico», para «ver el desarrollo de cada niño en función de la cantidad de veces que usa cada juego, que es el quid de la cuestión».
- **Exigencia de identidad:** «necesitamos más certeza que un número de lista».
- **Crítica al diseño de la 0.28.0:** «la densidad de datos se los queda la maestra, no yo». De ahí surge el canal de investigación (`PLAN-INTEGRADO-C26-C29.md`).
- **Decisión:** llevar a cabo en paralelo el seguimiento longitudinal y la divulgación.

### 11 de diciembre de 2026 · Arranque de C26 y primer grado [C]

- **Arranque:** «arranca C26». Sobre el orden propuesto: «si, pon bases de primero. si a lo demás, de acuerdo.»
- **Primer grado como punto de partida:** «Pensemos, de inicio, en primer grado. Dejemos segundo separado. En la práctica, en las primarias rurales y en las de periferia suburbanas, los profesores de 2ndo y 3ero tienen que retomar las prácticas de primero, para sentar las bases para el siguiente material. Esto es buena parte de la dificultad, y conviene solucionarlo de fondo.»
- **Dificultad:** «Operaciones con 3 cifras probablemente sea mucho pedir para 3ero de primaria, en un entorno con límite de tiempo.» Pide configurar niveles de dificultad en lugar de asignar por grado.
- **Licencia de los contenidos:** «elegimos CC BY-SA; creo que es más afín a la función social de la ciencia.» El código conserva la licencia MIT.
- **Canal de investigación:** «Si, yo descargaría los códigos.»
- **DOI:** «la idea no es generar un nuevo DOI cada vez, sino solo al llegar a un hito notable»; el siguiente, «hasta lograr una meta que permita elevar el TRL». Delega la decisión del momento: «Decide que es lo más conveniente en función de lo humilde y limitado del desarrollo que actualmente tenemos, el camino por seguir, y el historial que necesito construir.»
- **Pruebas en teléfono:** después de C27 y probablemente de C28 o C29; entonces «habrá que actualizar el apk en github, lo instalaré en el teléfono y entonces lo conecto para que hagas las pruebas».

- Autorización de la fusión y publicación de la web 0.29.0, con la migración 0008 (tabla nueva, sin borrar datos): «Si, autorizo.» (11 de diciembre, 15:40). Pregunta qué pasos siguen, «considerando lo que llevamos y las intenciones».

### 11 de diciembre de 2026 · Auditoría externa y decisiones de divulgación [C]

- El autor entrega una auditoría externa de la web 0.29.0 (elaborada con Astra) y pide revisarla a profundidad. Señala dos problemas concretos: el audio ordena las opciones de menor a mayor, y el CSV de investigación excluye el camino de números.
- **Repositorio:** informa que no hay colaboradores, llaves ni webhooks ajenos.
- **DOI:** confirma el plan («Va, adelante.»): citar el DOI de concepto, primer DOI del programa al cerrar C29, ninguna publicación formal antes.
- **Hojas y guía docente en Zenodo:** «ok. podemos actualizarlo después.»
- **Piloto:** gestionar una escuela no es viable por ahora, en periodo de vacaciones; podría invitarse a compañeros de posgrado, «pero debemos de hacer prueba múltiples para ver que no persistan bugs».
- **INDAUTOR:** pregunta si conviene registrar en esta etapa y si el registro debe repetirse con versiones posteriores.

- Autorización de la fusión y publicación de la web 0.29.1: «Si, fusiona.» (11 de diciembre, 16:16). El autor pide no olvidar los pendientes y los enumera; quedan asentados en `PENDIENTES.md`.

### 11 de diciembre de 2026 · Arranque de C27 y reglas de publicación [C]

- **Arranque:** «Arranca C27. Soluciona, en este mismo ciclo, lo que veas factible, de realizar bien, con tu esfuerzo actual y carga de trabajo del ciclo, lo que sea posible de los pendientes.»
- **Afiliación:** el registro en Zenodo no lleva afiliación institucional; «es un proyecto independiente».
- **Pruebas múltiples:** «Solo después de actualizar el APK, y eso, solo después de terminar de configurar bien los juegos.»
- **Exigencia de prueba:** «Cada juego debe de probarse de múltiples maneras: ¿revisaste que TODOS los botones, de todas las secciones funcionen? o es un detalle que podría haber permanecido oculto, un bug persistente.» Hasta esa fecha no se había hecho un barrido exhaustivo de controles; se construye en C27.
- **Declaración de IA:** «es importante acompañarla de mi bitácora, en un archivo adjunto, que señale mi participación crítica, en cada release.» Se asienta como regla en `PROTOCOLO-DE-PUBLICACION.md`.

### 11 de diciembre de 2026 · Crítica del autor al borrador de la sonda [C]

El autor revisa el borrador 0 de la ficha y lo corrige en lo sustancial. La versión 1 adopta sus criterios.

- **Corrige una atribución:** el borrador decía que él había objetado el límite de tiempo. «¿Cuándo sugerí yo esto?» Lo que objetó fue la dificultad de tres cifras bajo tiempo, no el reloj.
- **Propósito del proyecto:** «La idea de esta iniciativa surge del planteamiento de llevar la tecnología, enfoques, ventajas de la pedagogía del norte global sin la comercialización, mercantilización y las barreras del lenguaje.»
- **Criterio de fondo:** «Si la población tiene dificultades de aprendizaje, hay que tomar todas las medidas necesarias para facilitarlo, pero eso no significa poner un techo a priori, un handicap.» Y sobre el reloj: «la solución no es disminuir la exigencia, sino ampliar el rango de la misma. Permitir que ganen aunque solo puedan contestar 4 preguntas correctas en 3 a 8 minutos.»
- **Lo debatible, configurable:** reloj «en default como "Activado", pero con libertad para que el profesor (o el padre) lo quite»; competencia en tres modalidades, «el niño solo como opción por default»; corrección configurable, porque «"Entrenar" es parte del proceso de aprendizaje» y «si no das feedback, el niño tampoco tiene apoyo para razonar». «Lo correcto es permitir que el usuario decida.»
- **Advertencia de uso:** un módulo no gamificado, en la dinámica del aula, se convierte en tarea. La versión 1 lo presenta como reto con marca personal.
- **Acepta:** respuesta escrita con teclado en pantalla; interrupciones, puntuación, registro y colocación por 20 de 24 (provisional); rúbrica oral de la docente «de manera provisional»; el límite de contar hasta 20 en esta versión, con la observación de que semillas más pequeñas permitirían contar más.
- **Pregunta de control:** si se revisó cómo puntúa Arcademics. No se había revisado; se consultó entonces.

### 11 de diciembre de 2026 · Cierre de la ficha y propuesta de lenguas [C]

- **Corrige un dato:** el asistente afirmó, a partir de una reseña, que los juegos de referencia retroalimentan al terminar la partida. El autor precisa que durante el juego hay dos sonidos breves, uno para el error y otro para el acierto, y que el avance en la competencia también informa. La ficha incorpora una señal breve al responder.
- **Confirma** los dos puntos pendientes de la ficha: «Correcto en ambos puntos.»
- **Propone al margen** la traducción de Sendero a cinco lenguas indígenas con un paquete de traducciones automáticas preparado aparte, y pide evaluarlo. La evaluación está en `EVALUACION-LENGUAS-20261211.md`; la decisión es suya.

- Autorización de la fusión y publicación de la web 0.29.2: «Fusiona ahora» (11 de diciembre, 20:34).
- **Sobre las lenguas, argumenta contra la evaluación:** la traducción tiene muchos errores y muchos permanecerían aun con revisión, pero «la población indígena que no habla español es la que menos posibilidades tiene de adquirir educación. Un poco de ayuda es mejor que ninguna. El aprendizaje imperfecto es mejor que ningún aprendizaje en absoluto.» Publicar permitiría recibir retroalimentación para mejorar, con un aviso sobre los posibles fallos de lenguaje. «Limitar el acceso a tics de aprendizaje porque no han sido lo suficientemente perfeccionadas es un daño en sí mismo. Las oposiciones con respecto a su uso, les corresponden, en primera instancia a los usuarios.»

- **Lenguas, decisión:** queda en pausa. «Ya que tengamos una versión más madura, actualizo las databases e implemento una revisión, a fondo corrigiendo esos errores, solo para someterlos a tu inspección.» Sobre las cuatro condiciones propuestas: «Apruebo, enfáticamente, los 4 señalamientos, no hay que olvidarlos.»

### 11 de diciembre de 2026, noche · Paso 1 del reto en una conversación nueva [C]

- **Continuidad:** el autor reinicia el trabajo en una conversación nueva con el handover del repositorio y un archivo aparte de datos operativos, y pide arrancar «el paso 1: la pantalla del «Reto de la semana» en modalidad «solo»». Reitera: «No fusiones a `main` sin mi autorización.»
- **Señal breve por omisión:** confirmada. A la pregunta de si la señal breve al responder queda activada por omisión, eligió la opción «Sí, por omisión».
- Autorización de la fusión y publicación de la web 0.30.0: a la pregunta de fusionar ahora o seguir con el paso 2, eligió «Fusionar y publicar ya» y escribió «Publica» (11 de diciembre, 21:26).
- **Nivel y sonido del reto:** tras la publicación, sobre que el nivel lo elija la persona adulta (por omisión, nivel 1) y que la señal sólo suene si el sonido general está encendido: «Nivel y sonido están bien como dices, por default.» (11 de diciembre, 21:52). Autoriza seguir con el paso 2 y la colocación: «Ok, adelante.»

### 12 de diciembre de 2026 · Publicación del paso 2 [C]

- **Autorización de la web 0.31.0:** a la pregunta «¿Fusiono la rama `claude/c27-identidad-y-medicion` a `main` y publico la web 0.31.0, con la migración 0009 de la base del aula y el aviso de privacidad versión 2026-12-12 tal como está redactado?», el autor respondió: «Fusiono» (12 de diciembre, 07:30). La respuesta cubre las tres cosas que la pregunta nombraba: la fusión, la migración y el texto del aviso.
- El borrador del aviso de privacidad lo redactó el asistente; el autor lo aprobó en esos términos como responsable del tratamiento.
- **Paso 3:** tras la publicación de la 0.31.0, el autor autoriza seguir con las opciones del grupo y la gráfica por serie: «ok, adelante» (12 de diciembre, 07:51).
- **Autorización de la web 0.32.0:** a la pregunta «¿Fusiono la rama `claude/c27-identidad-y-medicion` a `main` y publico la web 0.32.0, con la migración 0010 de la base del aula?», el autor respondió: «si» (12 de diciembre, 08:24).

### 12 de diciembre de 2026 · Primera prueba en un teléfono [C]

- **Prueba en su teléfono:** con el aparato conectado por USB y la depuración autorizada por él en la pantalla del teléfono, el autor pidió: «Listo! ok, puedes instalar sendero? y llevar a cabo la primera prueba?» y «Revisa el espacio disponible, la capacidad del teléfono, etc.» (12 de diciembre). La decisión anterior de dejar las pruebas en varios modelos para después de actualizar la APK sigue en pie; ésta es una primera prueba en un solo aparato.
- **Casilla de persona adulta durante las pruebas:** «Sería posible pedirte que autorizaras nuestra propia solicitud, de "adulto" mientras haces el testing en el teléfono? te autorizo a ello.» (12 de diciembre). La autorización se usó sólo dentro de las corridas de prueba; al terminar se borraron los datos y el aviso quedó sin aceptar para quien use el teléfono.
- El asistente dejó un acceso directo de la web en la pantalla principal del teléfono, dentro de la petición de instalar, y preparó en la rama la web 0.32.1, que no se publica sin autorización del autor.
- **Autorización de la web 0.32.1 e instalación de la APK:** a la pregunta «¿Fusiono la rama `claude/c27-identidad-y-medicion` a `main` y publico la web 0.32.1 (aviso inicial compacto en pantallas bajas, sin migraciones ni cambios en los textos legales)?», el autor respondió: «Si, pero... Toma en cuenta que la conexión del teléfono es específicamente para probar la apk. […] no somos terceros, es mi propia apk. puedes instalar la apk? no veo porqué hay que instalar desde playstore, la apk no está publicada, no tenemos cuenta en playstore en este teléfono. puedes instalar todo desde backend.» (12 de diciembre, 10:03). Decide con ello que la prueba en el teléfono es de la APK, instalada directamente por USB y sin tienda.

### 12 y 13 de diciembre de 2026 · C27, pruebas en Android y continuidad al cambiar de equipo [C][D][G]

El autor definió el éxito desde la pantalla del profesor y la descarga del investigador. Pidió seguir a dos alumnos que comparten un teléfono, recuperar la trayectoria de uno al cambiar de equipo y comprobar cuánto tiempo practicó en cada juego. La validación debía incluir el juego sin red, el cierre y la reapertura, la reconexión, los acuses, la lectura desde una pantalla pequeña y la retirada del permiso de investigación. También señaló que apenas se percibía el movimiento propio en Río. Esa observación condujo a filmar las canoas mientras cambiaban el marcador y la posición. [Contribuciones y fuentes](CONTRIBUCIONES-SENDERO.md) · [Seguimiento por tarjeta](C27-TARJETAS-Y-TRAYECTORIAS.md)

El autor adoptó como objetivo la validación técnica de laboratorio para sustentar TRL 4. Se corrigieron el cálculo de la sonda, el guardado entre pestañas y la protección de los registros sin acuse. Después de la reposición de una tarjeta, otra prueba descubrió que la ficha de práctica reunía los dos equipos y el mapa por operación contaba una persona adicional. Con los mismos registros en la versión corregida r19, primero recuperó sus siete aciertos iniciales de ocho y el denominador volvió a dos alumnos. La cronología detalla cada edición pública, candidata, prueba y límite de alcance, incluidas las revisiones internas de la APK. [Consolidación C27](C27-CONSOLIDACION-TRL4.md) · [Cronología por versiones](CRONOLOGIA-DE-VERSIONES.md)

### 13 de diciembre de 2026 · Ampliación y pausa del ensayo de la APK r19

El autor señaló que cuatro partidas eran insuficientes para saber cuánto se practica en cada juego y nivel. Solicitó compilar la r19, recorrer el catálogo con dos alumnos y comprobar los tiempos de primero después de cambiar de dispositivo. Al necesitar la Galaxy para conectar otro teléfono, pidió guardar la prueba en el punto alcanzado. Primero había terminado 105 de las 187 configuraciones y la app conservó aparte la ronda interrumpida. Cuarto ya tenía tarjeta. El relevo y el cotejo final entre profesor e investigador quedaron pendientes. [Desglose por juego, tiempos y punto de reanudación](CRONOLOGIA-DE-VERSIONES.md#matriz-de-juegos-y-niveles-en-android-r19--pausa-del-13-de-diciembre)

### 13 de diciembre de 2026 · La trayectoria de r19 después de la pausa

Al reanudar la prueba, el autor mantuvo la exigencia de recorrer cada juego y nivel y recuperar la trayectoria de primero después de cambiar de dispositivo. Cada alumno completó las 187 configuraciones en la Galaxy. Primero conservó la práctica de la ronda de Río interrumpida y añadió una nueva partida de Sumas desde la laptop mediante su tarjeta repuesta. Las cuatro fuentes de laboratorio confirmaron 189 usos y 52 min 4,828 s para primero, y 187 usos y 51 min 12,707 s para cuarto. Dos revisiones automatizadas cotejaron los registros y la presentación pública. En dos caminos, la modalidad guardada reúne las dos entradas de la pantalla. Un contacto señalado en Río quedó pendiente de diagnóstico. [Validación Android r19](VALIDACION-ANDROID-R19.md) · [Tabla por grado, juego y nivel](TIEMPOS-ANDROID-R19.csv)

### 13 de diciembre de 2026 · Percepción del movimiento y sentido del puesto en r20

Al observar la Galaxy, el autor señaló dos problemas distintos en Río: la estrechez aparente de la ladera y la escasa separación visible entre embarcaciones que sí avanzaban a distinto ritmo. Pidió mirar la escena entre respuestas, observar las derrotas además de las victorias y jugar todos los títulos matemáticos sencillos de primero del catálogo de referencia antes de corregir Sendero. A su petición se documentaron también la música, los efectos, la competencia entre individuos y equipos, y las oportunidades de rectificar un error. El informe comprende los diez títulos matemáticos del filtro de primero y tres contrastes curriculares. Las propuestas para Nido, Caminos, Taller, Misión y Juntos se conservan como decisiones de diseño pendientes de selección. [Observaciones por juego](PRIMERO-ARCADEMICS-R20.md)

El autor planteó una prueba que distingue el desempeño presente de los antecedentes: dos actuaciones rápidas y correctas, una caída súbita del ritmo y de los aciertos, y después la secuencia inversa. Pidió variar el tiempo y los errores para determinar qué parte del puesto se puede explicar por código. La ejecución técnica incorporó dos invitados en Jet Ski, dos perfiles sintéticos en Río y pruebas del motor con 32 semillas emparejadas. Se entregó una cámara propia para Río, se animó la orilla cercana y se corrigió un punto otorgado después del silbatazo que podía decidir el ganador. Se conservaron películas del dispositivo y un detalle de dos fotogramas para que el rebase se pueda juzgar sin leer la clasificación. [Secuencias y reglas](HISTORIAL-RITMO-Y-PUESTO-R20.md) · [Validación de Río](RIO-R20-VALIDACION.md)

La exigencia del autor de corregir el movimiento fragmentado motivó una prueba adicional en una sola escena. Al aislar la composición de las riberas, la Galaxy pasó de 38,30 a 60,00 cuadros de animación por segundo. La entrega recompilada sostuvo cerca de 60 en las dos orientaciones, con el dispositivo en juego y sin grabador. Las grabaciones de la APK y el intervalo de 217 ms durante el giro dejan visible el alcance de la mejora. [Evidencia de la entrega](RIO-R20-VALIDACION.md)

### 13 de diciembre de 2026 · Retroalimentación externa en la Galaxy y revisiones r21–r21.3 [C][D][G]

El autor transmitió la observación de un usuario externo sobre el espacio desaprovechado, las letras pequeñas, la identificación de los objetos, el contraste y la música baja. Identificó una incongruencia concreta: después de distribuir semillas en macetas, se preguntaba por una construcción. Pidió comprobar el sentido de cada frase en la actividad donde aparece y contrastar la lectura con otros modelos. También planteó que los animales y objetos del rancho se reconozcan en las comunidades a las que se dirige el programa.

En la r21 se incorporaron once ilustraciones originales y se amplió el frijol en Cosecha. En la Galaxy alcanzó 68 px CSS en vertical y 49,5 en horizontal. Se documentó un aumento de 13 LU en la captura digital y se grabó la fanfarria tras un primer puesto. En r21.1 Sonnet revisó 53 lotes y Opus examinó diez escenas. Se arbitraron 324 observaciones, se cotejaron 9.390 fichas y cambió la redacción de 414 activas y 1.206 históricas. Ocho familias de Taller habían reutilizado la misma pregunta final. La r21.2 corrigió una inferencia sobre las respuestas del niño en el boletín de Misión. La r21.3 aclaró el origen de las actividades y el diseño de la invitación al aula. La pertinencia cultural y la comprensión por lectores iniciales siguen abiertas. [Registro por revisión](VALIDACION-MOTO-G14.md)

### 13 de diciembre de 2026 · Otro Motorola, acceso docente y distribución 0.33.1–0.33.4 [C][D][G]

El autor distinguió un teléfono simulado en la Galaxy de otro teléfono físico y pidió jugar con las respuestas enteras, usar la versión web y abrir el aula desde Chrome. El moto g14 con Android 14 confirmó un recorte de «Responder» en Misión. La r22 reorganizó la pantalla horizontal. La 0.33.1 r22.1 corrigió el nombre de Río que aparecía en Nido y explicó el uso de la mesa. La r22.2 ajustó las ventanas horizontales más bajas. Al cotejar la misma escena en Chromium a las dos dimensiones de referencia de la Galaxy, diez elementos de Misión conservaron su geometría. Las capturas físicas de ambos equipos quedaron identificadas por edición. [Mediciones y capturas](VALIDACION-MOTO-G14.md)

En 0.33.2 se reorganizaron el padrón docente y el mapa por operación. La 0.33.3 corrigió un segundo recorte en anchos intermedios. Se comprobaron seis acciones y diez celdas en once anchos. Con la 0.33.4, Chrome del Motorola abrió «Hechos de sumas» para el alumno tocado. Los cuatro nombres de las canoas y «Pausar» en Misión alcanzaron 14 px en las dos orientaciones medidas. La APK oficial conservó el reto de Nido al instalarse sobre la anterior. En la edición firmada se repartieron tres frijoles por maceta, se abrió la pregunta correspondiente y se contaron nueve semillas en Nido. Se verificaron los 149 archivos web de la APK, su firma de distribución y su huella. La verificación pública registró 478 pruebas aprobadas, una omitida y cero fallos. El autor solicitó revisar nuevamente las peticiones originales. El balance documental cubrió las 55 intervenciones de ese corte. [Balance por solicitud](BALANCE-DE-SOLICITUDES-C27.md) · [Verificación pública](https://github.com/Krakaur/sendero-matematico/actions/runs/49209698925)

### 13 de diciembre de 2026 · Reconocimiento ciego y encargo de réplica de la edición distribuida [C][D]

El autor propuso observadores que desconocieran la construcción de Sendero. Dos sesiones aisladas de Opus recibieron primero imágenes sin pregunta ni etiquetas. Ambas contaron nueve figuras y consideraron plausibles frijoles, carne y galletas. Después, ante Cosecha con su consigna, explicaron el reparto de seis entre dos y eligieron «Comprobar». El coordinador conocía las escenas y los dos dictámenes proceden del mismo modelo. La evidencia describe el reconocimiento en esas condiciones. La comprensión infantil y el sonido del altavoz en un aula siguen pendientes de observación.

El autor encargó ejecutar primero la APK 0.33.4 en el Motorola, con tres operadores sintéticos aislados para la actividad de dos alumnos, la consulta docente y la descarga del investigador. Uno de los alumnos cambiará de dispositivo. Se cotejarán los tiempos por juego antes de avanzar a C28 y al ensayo de seis perfiles de C29. Solicitó un chat nuevo del mismo proyecto, con acceso al historial de origen para el coordinador, un plan paso a paso y un harness de verificación. Esta entrada registra el encargo. Las actas de ejecución se incorporarán con su versión y resultados. [Expediente previo de los tiempos](VALIDACION-ANDROID-R19.md) · [Ciclos acordados](PENDIENTES.md)

### 13 de diciembre de 2026 · Preparación física y primeras pruebas locales de C28 y C29 [C][D]

El autor encargó que los participantes del ensayo se creen dentro de Sendero y que se conserve la cuenta de Chrome del dispositivo. En el moto g14 con Android 14 se leyó la APK del paquete oficial. Sus 5 745 041 bytes y su SHA-256 coinciden con el [manifiesto de la distribución](../descargas/SHA256SUMS-0.33.4.txt). El servicio HTTPS abrió un aula sintética con dos plazas, emitió dos tarjetas diferentes y habilitó el canal de investigación para ambas. Los seis intercambios de preparación recibieron HTTP 200. La recepción de las partidas se documentará con sus propios acuses.

En una copia local se incorporaron tres talleres de primero, la consulta y descarga por semana y cuatro vistas docentes. La primera tanda de C28 aprobó 50 de 51 casos. La prueba anterior esperaba ocho botones en el catálogo, que ahora ofrece once talleres. Se corrigió para comprobar las once opciones por identidad y conservar los ocho proyectos de la expedición. El contraejemplo pasó al repetirlo. En C29 pasaron 34 casos docentes dirigidos. En Chrome de laboratorio se seleccionaron las cuatro vistas tanto a 740 × 320 como a 820 × 720 px. A 320 px de altura se observó una superposición con la navegación inferior. El ensayo integrado en el teléfono, la descarga independiente y la revisión de los seis casos requieren evidencia propia. [Guion de análisis semanal](ANALISIS-SEMANAL-C28.md)

### Análisis de cinco casos y navegación docente en laboratorio

El autor pidió que las personas de prueba se creen en Sendero y que se conserve la cuenta del navegador. La réplica física mantiene la APK 0.33.4 r23.2. En el laboratorio se trabajó en una copia posterior del cliente. La revisión crítica del primer análisis semanal detectó que aplicar una sonda podía producir un registro de uso además del resultado de la medición. La corrección separó el tiempo de la sonda y el tiempo de práctica. En cinco archivos individuales que abarcan ocho semanas de calendario se conservaron las semanas fuera de cobertura y las de cobertura parcial. En el primer caso hubo una sonda de 120 segundos y cero segundos de práctica de intervención esa semana. Con dos observaciones en cada fase, el índice de no solapamiento (NAP) fue 0,875.

Una docente sintética recibió la pantalla de Resultados del navegador de laboratorio y escogió dónde tocar para abrir el desglose de Nido. Leyó cuatro tipos de reto, ocho reactivos respondidos, siete aciertos al primer intento y nueve intentos. La fuente sintética de uso preparada para esa misma partida decía ocho intentos. La revisión conservó el desacuerdo entre los registros y atribuyó a cada cifra su origen. Para las partidas reales aún se requiere el cotejo desde la APK hasta ambos destinatarios.

En la pantalla docente de 740 × 320 px se reservó espacio para la navegación. Las cuatro pestañas quedaron accesibles al tacto. El primer dictamen docente y el crítico pidieron repetir las cuatro acciones por teclado a esa misma altura. Ambas revisiones aceptaron el resultado cuando cada enlace recibió el foco con Tab y se activó con Enter. En otro examen ciego, una ilustración candidata logró cuatro recuentos correctos y cuatro menciones posibles de frijol. Las respuestas aún admitían otros objetos, de modo que se conservó la ilustración distribuida. [Guion de análisis semanal](ANALISIS-SEMANAL-C28.md)

### Primera carrera sin red y lectura de tres talleres

En el moto g14, el operador alumno creó un perfil dentro de Sendero, vinculó la tarjeta de primero por HTTPS y eligió Río. La réplica conservó la APK oficial 0.33.4 r23.2 y cortó la red antes de jugar. En la primera carrera de sumas el operador eligió tres boyas y el controlador repitió esa pauta en las nueve respuestas siguientes. La pantalla final indicó 12 aciertos, 100 % al primer intento, segundo lugar y 3.2 respuestas por minuto. En restas se cerró el proceso cuando el contador marcaba 2 de 12. Tras reabrir el programa, el alumno encontró el selector de perfiles y volvió a Explorar con su perfil local. El envío de las partidas al aula aún debía cotejarse.

En la copia de desarrollo de C28, una operadora docente abrió los tres informes de talleres de primero por la vía de importación del navegador. En Huevos para el nido identificó el cambio de cero a tres huevos para tres gallinas. En Las cestas de la huerta leyó el paso de 7 y 3 a 5 y 5. En Dos maneras de guardar semillas recuperó el intento de cero y cero y la partición posterior de 1 y 5 para un total de seis. La operadora encontró las tres pistas y señaló que tuvo que desplazarse por varios apartados para llegar a los informes. Los tiempos de estas partidas corresponden a las acciones programadas en Chrome de laboratorio.

En el caso semanal de Nido, una segunda adquisición con el mismo identificador corrigió de ocho a nueve el número de intentos en la fila sintética de uso. La descarga del investigador mostró nueve. En la revisión de C29, una docente que recibió el resumen ya visible identificó al estudiante, los 0.13 minutos y su inclusión en el total de Caminos. La primera lectora había tenido dificultades para localizar esa relación desde la parte superior de Resultados. El cambio de caché conservó 158 recursos por revisión y permitió reabrir la vista local. El ensayo registró un intento posterior al corte rechazado por el servidor de laboratorio y conservó su código de salida 1. [Plan y etapas de los ciclos](PLAN-INTEGRADO-C26-C29.md)

### 14 de diciembre de 2026 · Resguardo del trabajo en curso [C][D]

El autor pidió suspender la intervención y hacer posible su reconstrucción aun si se pierde el equipo o la conversación. Al interrumpirse el ejercicio de primero, la última captura de la APK mostraba el reto 6 de 8 de Nido. El verificador sólo daba por terminada la preparación. Se separaron la edición distribuida, el código de laboratorio y la evidencia privada. El [corte de reconstrucción del 14 de diciembre de 2026](RECONSTRUCCION-TRL-20261214.md) enlaza las fuentes, el estado de las pruebas y los límites de lo observado para el expediente de la Secihti. La guía privada vincula los comprobantes con los archivos de origen, sus huellas y los pasos para recuperar la intervención.

### 14 de diciembre de 2026 · Recuperación de la partida del Motorola [C][D]

El autor pidió conservar el progreso de primero para evitar repetir el recorrido. El proceso de Sendero ya había terminado. El coordinador abrió el perfil protegido en la misma APK 0.33.4, sin red predeterminada, y exportó la copia protegida. El descifrado con los módulos de la distribución confirmó la identidad del perfil y la partida de Nido en el reto 6 de 8. Los cinco reactivos anteriores tenían respuesta correcta. El tercero requirió dos intentos. Río Sumas conservó doce aciertos y 226 360 ms. En Restas la pantalla había indicado 2/12 antes del cierre. El archivo conserva el uso en curso, sin duración consolidada ni el detalle de esas dos respuestas. Se preservó la diferencia para el cotejo. El coordinador no contestó reactivos ni sustituyó el dictamen del alumno. [Alcance de la recuperación](RECONSTRUCCION-TRL-20261214.md#ampliación-del-14-de-diciembre-de-2026)

## Mantenimiento

Al cerrar cada sesión de trabajo se agrega una entrada con fecha, ciclo, decisiones del autor y fuente. Las citas se transcriben literalmente. Las propuestas de la herramienta que el autor no adoptó no se registran como decisiones suyas.
