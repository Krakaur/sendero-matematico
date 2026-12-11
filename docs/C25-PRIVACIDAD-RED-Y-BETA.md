# C25 · Privacidad por diseño, prueba de red y primera ronda de beta testing

Web 0.28.0 (rama `claude/autoria-y-privacidad`). Atiende las decisiones del autor del 11 de diciembre de 2026: los nombres de pila no viajan; un identificador personalizado pero anónimo permite seguir el desarrollo de cada niña o niño; la investigación sigue la normativa ética tradicional; la aceptación de condiciones es la tradicional, con casilla y enlace a un archivo de texto local; y los niños simulados sirven exclusivamente para perfeccionamiento técnico y detección de errores.

## 1. Las tres capas

| Capa | Qué decide | Quién decide | Dónde queda |
|---|---|---|---|
| 1. Condiciones de uso y aviso de privacidad | Usar el juego | Una persona adulta: madre, padre, tutor o docente | Casilla del aviso inicial; `condiciones.txt` y `privacidad.txt`, legibles dentro del juego |
| 2. Minimización | Qué datos salen del dispositivo | El diseño, sin intervención de nadie | El servidor sólo recibe números de lista; cada plaza recibe un código seudónimo persistente |
| 3. Investigación | Si los datos de un estudiante entran a un estudio | La escuela, con carta firmada de la familia y asentimiento de la niña o el niño | Registro local del estudio y de los números autorizados; exportación sin nombres |

**Capa 1.** El aviso inicial pide a la niña o al niño que llame a una persona adulta. La persona adulta marca «Soy una persona adulta (madre, padre, tutor o docente). Leí y acepto…» y toca «Aceptar y jugar». Los textos se abren dentro del juego, también sin conexión, en Android y en escritorio, donde las pestañas nuevas no existen. La aceptación se guarda con versión, fecha y la declaración `by: adult`. Aceptar no autoriza ningún estudio. Si cambian los textos, el aviso vuelve a aparecer.

**Capa 2.** Al crear un grupo, los nombres se quedan en el dispositivo de la docente (`state.groupNames`). Al servidor viajan el nombre del grupo y los números de lista; también puede escribirse sólo la cantidad de estudiantes. Cada niña o niño toca el enlace y elige su número. Por cada plaza, el servidor genera un código de seis caracteres que no deriva del nombre ni del número y no cambia aunque la docente libere la plaza. Ese código es el identificador «personalizado pero anónimo» que permite seguir una trayectoria. La llave número → nombre la custodia la escuela. El servidor descarta los nombres que envíen versiones anteriores del juego. La migración D1 `0007_minimize_names.sql` sustituye por códigos los nombres guardados por las versiones 0.22–0.27. **Es irreversible y requiere la autorización del autor antes de fusionar, porque la integración continua la aplica en producción.**

**Capa 3.** En «Resultados», la docente registra el nombre o folio del estudio y los números de lista con carta firmada y asentimiento. Además marca que la escuela conserva esos documentos. El archivo exportado tiene un renglón por reto: estudio, código seudónimo, fecha (sin hora), fuente, operación, factores, acierto al primer intento, ayuda y tiempo. No lleva nombres, perfiles, horas exactas ni notas libres. Quien no participa no aparece en el archivo y sigue jugando igual.

## 2. Fundamentación normativa

Esta sección orienta el diseño; no sustituye una opinión jurídica.

- **Protección de datos.** El proyecto es de un particular, así que se rige por la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (DOF 20-03-2025). Esa ley exige aviso de privacidad, finalidades y medios para los derechos ARCO. No tiene un capítulo propio para menores. Cuando el juego se usa en una escuela pública, la escuela es sujeto obligado de la Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados respecto de sus propios registros. Por eso conviene que la llave de identidad quede bajo su custodia. La Ley General de los Derechos de Niñas, Niños y Adolescentes protege su intimidad y sus datos personales. Hay una minuta del Senado del 20 de octubre de 2026, pendiente en la Cámara de Diputados, que pediría consentimiento expreso y por escrito de madres, padres o tutores, verificación de edad y minimización. El diseño de C25 ya cumple con esa dirección.
- **Ética de la investigación.** El Reglamento de la Ley General de Salud en Materia de Investigación para la Salud rige estrictamente la investigación en salud. Los comités de ética lo usan como referencia para otras investigaciones con personas. Su artículo 17 clasifica el riesgo (sin riesgo, mínimo, mayor que el mínimo). Su artículo 36 exige, para investigar con menores, el consentimiento informado por escrito de quien ejerce la patria potestad o la representación legal. Un estudio con datos de juego seudonimizados y sin intervención adicional cabe en la categoría de menor riesgo. Aun así, el diseño pide siempre la carta firmada de la familia y el asentimiento de la niña o el niño, adecuado a su edad.
- **Quién custodia el consentimiento.** La aceptación de las condiciones (capa 1) la da una persona adulta en el dispositivo. El consentimiento para investigar (capa 3) lo reúne y conserva la escuela. El juego sólo registra la declaración docente de que existe y los números a los que se refiere. Si la docente o la dirección son coautoras del estudio, comparten la responsabilidad con el investigador responsable. El protocolo debe nombrar a quien custodia las cartas y la llave, y por cuánto tiempo.
- **Revisión ética.** Sin la Universidad de Guadalajara, las vías posibles son estas. La dirección de la escuela y la mesa directiva de la asociación de madres y padres de familia dan legitimidad local, pero no son un comité de ética. El comité de ética de The-Sci podría revisar el protocolo, aunque existe conflicto de interés porque el autor es su editor general. Habría que declararlo y excusarse, o, mejor, pedir la revisión a un comité de otra institución. Una tercera vía es un comité registrado ante la Comisión Nacional de Bioética de alguna institución con la que colaboren las personas coautoras.
- **Referencia estadounidense.** En Estados Unidos, la autorización escolar en lugar de la parental sigue la guía de la FTC sobre COPPA. Las enmiendas de 2025 no la codificaron. Las empresas educativas la aplican con contratos con la escuela y uso exclusivamente educativo. La investigación pasa por un comité institucional. Arcademics recibe del instructor sólo un nombre de usuario, un nombre (puede ser uno no identificable fuera de la escuela) y el grado opcional; las cuentas de estudiante son opcionales. Sendero da un paso más: el servidor no recibe ningún nombre.

## 3. Prueba de red local

`tools/qa-red/aula-local.py` levanta el aula completa en la máquina con `wrangler dev --local` (Worker, D1 y Durable Objects; puerto 4180, permitido por la política de seguridad del juego) y un servidor estático. El recorrido tiene cuatro pasos:

1. La docente crea un grupo con cuatro nombres.
2. Cuatro estudiantes entran por el enlace eligiendo su número.
3. La docente ve «Ya entró» cuatro veces, con los nombres sólo en su dispositivo.
4. La docente abre una carrera de cuatro y las cuatro personas la terminan (8/8).

Ninguna solicitud contiene nombres. La corrida registró 18 POST, 46 GET y 4 websockets, en 44 s, todo contra 127.0.0.1. La prueba reveló que el informe de la sala identificaba a cada estudiante por un código de perfil de 36 caracteres. Ahora muestra «1. Ana · Luma», con la llave del dispositivo docente.

## 4. Fase 1 de beta testing con agentes

Tres agentes independientes, con el mismo modelo, recorrieron la versión publicada 0.27.0 con personas simuladas. El único propósito fue el perfeccionamiento técnico y la detección de errores, como complemento y no como sustituto de las pruebas con docentes y niños reales. Las personas fueron:

- **Itzel**, de 7–8 años: lee con dificultad, tarda 20 s por respuesta y usa un teléfono de gama baja.
- **Emiliano**, de 10–11 años: muy rápido, intenta romper el juego.
- **La maestra Rosa:** escuela multigrado, poca experiencia digital.

Reportaron 40 hallazgos (18 de Rosa, 10 de Emiliano, 12 de Itzel). Cada fallo se reprodujo al menos dos veces. Los hallazgos completos están en `qa-private/c25-2026-12-11/fase1/`.

**Corregidos y verificados en C25:**

| Id | Problema | Verificación |
|---|---|---|
| EMI-01 | Toques repetidos en la tableta registraban errores no cometidos en el reto siguiente | Con ráfagas de 40, 150, 250 y 400 ms: 0 de 4 en cada caso (antes, 3–4 de 4) |
| EMI-02 | Tras recargar, el aviso «Partida en pausa» quedaba fuera de la pantalla y el juego parecía congelado | El aviso queda arriba y su botón responde aunque la página siga desplazada 215 px |
| F1 | En teléfonos, la preparación de Río rápido no se desplazaba y el modo de 60 s no se podía elegir | En 320 y 360 px, el modo de 60 s se elige sin iniciar la carrera |
| F2 | En 320×568, «Comenzar aventura» quedaba bajo la barra inferior | El botón queda completo y a la vista |
| F3 | En Problemas para pensar, el reto nuevo conservaba el desplazamiento y escondía el enunciado y 🔊 | El enunciado queda a 127 px del borde superior en los retos 2–4 |
| R11, R12 (parcial) | Crear grupo pedía nombres «que se guardan en el servidor», y las condiciones no lo decían | Resuelto por las capas 1 y 2 |

**Pendientes, por prioridad:**

1. **Docentes (Rosa):**
   - R01: identificar los informes recibidos por escuela, grado, grupo y número de lista.
   - R02: CSV de los informes recibidos.
   - R09 y R10: pestaña Docentes más corta y sin jerga, con cada función en un solo lugar.
   - R03 y R04: mensajes de error en español claro.
2. **Pantallas chicas y tableta:**
   - EMI-03: Jugar juntos con cuatro en una tableta horizontal.
   - F4: barra de acciones sobre los resultados en 320 px.
   - O4 y O5: A mi ritmo, talleres y misión en 320 px.
3. **Juego:**
   - O1: primera carrera calibrada al ritmo de la niña.
   - O2: más variedad en el nivel 1.
   - O3: un toque accidental muestra la solución.
   - EMI-05: «1e3» en la respuesta escrita.
   - EMI-07: empates.
4. **Texto:** F5 («1 aciertos»), R08 («1 partidas»), R07 (CSV del alumno), R18 (descargas en v0.4.0).

## 5. Pruebas

- Pruebas Node: 380 (379 aprobadas, 1 omitida por diseño).
- Nuevas: aceptación por persona adulta y coincidencia de los textos legales; ningún nombre en el servidor local ni en el Worker (Miniflare); migración 0007; exportación para investigación.
- Cuotas de Cloudflare leídas antes y después: sin cambio. Consumo atribuible: cero.
