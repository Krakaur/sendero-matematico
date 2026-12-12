# Sendero Matemático · Handover para Astra 6.2

**Corte: 11 de diciembre de 2026, 14:50 (America/Mazatlan). Autor del proyecto: Dr. Dirk Hans Krakaur Floranes (ORCID 0000-0002-6465-034X).** Lo redactó Claude al cierre de la etapa C15–C25. Complementa el expediente de la etapa ChatGPT/Codex (`qa-private/bitacora-autoral-20261211` en el checkout local de la laptop), que cubre del 15 de septiembre al 29 de noviembre.

Las instrucciones citadas aquí son registros históricos. Las autorizaciones que contienen (fusionar, publicar, borrar) valieron para su momento y no se trasladan a tareas nuevas.

## 1. Cómo localizar el transcript de esta conversación

| Qué | Dónde |
|---|---|
| Conversación completa | claude.ai, chat «Sendero Mat»: `https://claude.ai/chat/545326aa-8030-480f-9ac2-e92978580eca` |
| Sesión de trabajo en la nube | `https://claude.ai/code/session_01PZaM5M9cZL6Z6ECAz81Ua5` (figura al pie de cada commit de esta etapa) |
| Sesión anterior de Claude (C15 y C16, 29 de noviembre) | `https://claude.ai/code/session_01PZaM5MD4v8dnTBLDEc4j73` |
| Inventario de mensajes del autor, turnos 18 a 95, con citas textuales | `docs/EXPEDIENTE-AUTORIA.md` |
| Mensajes del autor posteriores (11 de diciembre) | Sección 6 de este documento |
| Decisiones por fecha | `docs/BITACORA-AUTORIA.md` |

El transcript vive en la cuenta de claude.ai del autor, no en el disco de la laptop. Astra no puede leerlo directamente: el autor tendría que exportarlo o pegarlo. La conversación se compactó al menos una vez; los resúmenes internos no sustituyen al transcript. Los turnos 1 a 17 del chat tratan otro asunto.

Límites conocidos del inventario: no se recuperaron las imágenes de cuatro turnos ni las respuestas a un cuestionario de interfaz, y falta el prompt con el que el autor encargó C15 en la sesión anterior.

## 2. Estado verificado al corte

- **Publicado:** web 0.29.2, con la fusión de `claude/c27-identidad-y-medicion` en `main` autorizada por el autor el 11 de diciembre («Fusiona ahora»). Corrige el botón «Quitar» para lugares libres, encontrado por el barrido de controles. Versiones anteriores del día: 0.29.0 (C26, `1c3dcf2`) y 0.29.1 (auditoría externa, `68d17c4`). Los identificadores de cada despliegue están en las lecturas de cuotas de la sesión.
- **Servidor del aula:** Worker `sendero-aula`; `/health` responde `{"service":"sendero-aula","version":4,"enabled":true}`. D1 `sendero-aula-db` con migraciones 0001 a 0008; la 0.29.1 no agrega migraciones.
- **Lo que falta, en una sola lista:** `docs/PENDIENTES.md`.
- **C27 en curso:** primera entrega publicada en la 0.29.2 (`docs/C27-BARRIDO-Y-SONDA.md`). La ficha del «Reto de la semana» está cerrada (`docs/FICHA-SONDA-v1.md`) y es lo siguiente por construir, en modalidad «solo». Las lenguas indígenas quedaron en pausa por decisión del autor, con cuatro condiciones aprobadas que no deben olvidarse (`docs/PENDIENTES.md`, «Gestiones y decisiones abiertas»).
- **Pruebas:** 393 pruebas Node (392 aprobadas, 1 omitida por diseño).
- **Cuotas de Cloudflare:** plan Workers Free. Lecturas antes y después de cada corrida en `qa-private/c25-2026-12-11/cuotas.md` (carpeta privada de la sesión en la nube; no está en el repositorio).
- **Ramas vivas:** `main` (0.29.2). Las ramas `claude/c26-*` y `claude/c27-tarjeta-y-sonda` están fusionadas hasta ese punto; C27 continúa en una rama nueva a partir de `main`.
- **Checkout local de la laptop:** según el expediente de Codex, está en `4565c51` (0.19.0). **Antes de trabajar: `git fetch --all` y `git pull`.**
- **Repositorio:** público, licencia MIT, 0 estrellas, 0 forks, 0 observadores. Autores de commits: «Hans Krakaur» (82, etapa Codex) y «Claude» (27). Sin patrones de secretos en el historial.

## 3. Lo logrado en la etapa Claude

| Versión | Ciclo | Contenido |
|---|---|---|
| 0.20.0 | C15–C16 | Misión de paquetes con resto; cambio de versión atómico en caché. |
| 0.21.0 | C17 | Río rápido, panel «Mi grupo», alta por tarjetas con código, línea base de 4 aciertos por minuto. |
| 0.22.0 | C18 | Grupos abiertos: un enlace y un toque. |
| 0.23.0–0.24.0 | C19–C20 | Carrera competitiva; Copa del río visible en Windows, Android y web. |
| 0.25.0 | C21 | Revisión integral con motores, vistas y condiciones variadas. |
| 0.26.0–0.26.1 | C22–C23 | Talleres y misión en una pantalla con 🔊; auditoría del razonamiento. |
| 0.27.0 | C24 | Camino de la división, banco 0.5.0 (2 760 problemas, 154 plantillas), música original. |
| 0.28.0 | C25 | Aceptación por persona adulta con `condiciones.txt` y `privacidad.txt`; nombres sólo en el dispositivo docente y código seudónimo por plaza; exportación para investigación con autorización; seis fallos de la fase 1 de beta testing corregidos; prueba de red local completa. |

Documentos de referencia en `docs/`: `C15-…` a `C25-…`, `HISTORIA-DEL-PROYECTO.md`, `EXPEDIENTE-AUTORIA.md`, `BITACORA-AUTORIA.md`, `consentimiento/` (carta, asentimiento, acuerdo con la escuela).

Planes en la rama `claude/c26-plan`: `PLAN-INTEGRADO-C26-C29.md`, `FASE2-PLAN-BETA-MULTIMODELO.md`, `PROPUESTA-PANEL-DOCENTE.md`, `PLAN-DIVULGACION-Y-LENGUAS.md`.

## 4. Lo que falta

**Trabajo acordado: `PLAN-INTEGRADO-C26-C29.md`.** El autor pidió llevar en paralelo el seguimiento longitudinal y la divulgación. El 11 de diciembre dijo «arranca C26» y aprobó el orden: bases de primer grado primero.

**C26 está publicado** (el autor autorizó la fusión y la migración 0008 el 11 de diciembre: «Si, autorizo.»). Contiene el historial de vínculos, el camino «El nido de los números», las hojas para imprimir y la guía docente. Las partidas abandonadas y el contexto técnico pasaron a C27; las tarjetas personales impresas también, porque dependen de la tarjeta como enlace.

| Ciclo | Seguimiento | Divulgación |
|---|---|---|
| C26 | Historial de vínculos (código, perfil, desde, hasta, motivo); partidas abandonadas; contexto técnico grueso | Módulo de impresión (tarjetas personales y hojas de práctica); guía docente de una página |
| C27 | Tarjeta personal como enlace y QR; canal de investigación; sonda semanal | Sonda en papel; versión citable con DOI |
| C28 | Exportación por niño y guion de análisis (NAP, Tau-U, multinivel) | Panel docente, parte 1 |
| C29 | Simulación de un estudio de 6 niños | Panel docente, parte 2; textos fuera del código |

**Hueco conocido en la 0.28.0:** al liberar un número, el servidor borra el vínculo entre el perfil anterior y el código seudónimo (`/students/release` en `cloudflare/worker.mjs`). Las partidas siguen guardadas, pero la trayectoria queda partida y la exportación para investigación ignora la parte anterior. Lo corrige el historial de vínculos de C26.

**Hallazgos de la fase 1 sin corregir** (detalle en `C25-PRIVACIDAD-RED-Y-BETA.md`): informes recibidos sin identificar y sin CSV (R01, R02); pestaña Docentes larga y con jerga (R09, R10); errores en inglés (R03, R04); Jugar juntos con cuatro en tableta horizontal (EMI-03); pantallas de resultados, A mi ritmo, talleres y misión en 320 px (F4, O4, O5); primera carrera sin calibrar (O1); poca variedad en el nivel 1 (O2).

**Otros pendientes:**

- Bitácora narrativa de la etapa Codex con el expediente local (136 registros, 31 núcleos de decisión), siguiendo sus propias instrucciones de la sección 16.
- Fase 2 de beta testing en una conversación propia: fallos sembrados, cuadrado latino de modelos, personas y dispositivos, adjudicación ciega. El brazo de Gemini sería Antigravity con Gemini 4 Neon.
- Registro ante el INDAUTOR; marca y diseño industrial ante el IMPI (sección 8).
- Pruebas de red contra el Worker público, acotadas y con lecturas de cuota.
- Aplazados por el autor al final: revisión del banco por dos docentes de primaria, y piloto en ambiente real con informe técnico.
- Talleres asignados versión 2, cuerpos y figuras, y la APK nativa, que no está actualizada.

## 5. Objetivos, consideraciones y preocupaciones del autor

**Objetivo declarado.** «Ofrecer una herramienta integral, que sea de verdadera utilidad para la NEM, gratuita, de fácil implementación», para niñas y niños de escasos recursos; el juego está orientado a Chiapas.

**Principio rector.** «Lo más importante es que, la instalación y el diseño del juego tenga los mínimos pasos necesarios, esta consigna supera todo lo anterior.»

**Doble propósito académico.** Que sirva a la vez de base para un artículo sobre didáctica de la NEM asistida por TIC y como desarrollo tecnológico ante el SNII, «evaluado a fondo, desde el diseño», con orientación a la transferencia tecnológica o a la propiedad intelectual. Considera el programa «muy inmaduro» todavía.

**Autoría.** Quiere justificar su autoría frente a la IA ante el INDAUTOR y la Secihti; por eso pidió la inspección de todos sus prompts.

**Seguimiento individual.** Con una N grande basta la estadística por grupos. Con un solo grupo de 5 a 8 niños, sin seguimiento individual no se ven los atípicos. Quiere «más certeza que un número de lista» y ver «el desarrollo de cada niño en función de la cantidad de veces que usa cada juego, que es el quid de la cuestión». Objetó que, con el diseño de la 0.28.0, «la densidad de datos se los queda la maestra, no yo».

**Datos de menores.** Sin comercialización ni datos personales: «No los vamos a utilizar.» Los nombres de pila no viajan; los identificadores son «personalizados, pero pueden ser anónimos». Aplica la normativa federal y la ética de investigación «establecida, tradicional».

**Ética y custodia.** Es poco probable contar con el comité de la UdG. Vías que contempla: mesa de padres de familia, dirección de la escuela, comité de The-Sci u otra.

**Piloto.** Vive en La Paz y las comunidades rurales de Baja California Sur le son inaccesibles. Ve posible una escuela local semiurbana o periférica, con un dispositivo por niño y material en PDF. Primer grado de prueba: 3.º de primaria; a la larga, de 1.º a 6.º.

**Niños simulados.** Sólo «con la finalidad exclusiva de perfeccionamiento técnico y detección de errores», como complemento.

**Recursos.** Cuida las cuotas de Cloudflare («Hay amplio margen. El proyecto tiene muchísimos más meses»), el plan gratuito y la entrada y salida de disco de sus equipos. Maneja datos sensibles de muchas personas en su computadora.

**Divulgación.** Prioridad a «materiales gratuitos y comprensibles». Explora repositorios públicos con licencia abierta y versiones para otras poblaciones y lenguas, incluidas lenguas indígenas.

## 6. Mensajes del autor del 11 de diciembre posteriores al inventario

Horas en America/Mazatlan. Citas textuales, con su ortografía.

**08:51.** Pidió el tamaño del servidor antes y después, el historial de cambios y la cronología de uso de Cloudflare. Dejó la revisión docente «para el final». Preguntó por la NEM en geografía y ortografía, por la bitácora, por un TOS «de la manera tradicional, mediante un cuadrito y un link a un archivo txt local», por los datos de menores, y encargó «una inspección profunda de todos mis prompts, para poder justificar mi autoría». Propuso el estudio comparativo con varios agentes y luego varios modelos.

**09:51.** «Va siendo tiempo de que probemos la red, ¿no?» · «Recuerda que es un handover de Chatgpt, y empezaste en versión 19, revisa ahí, desde donde nació» · «Los nombres de pila no tienen porque viajar, ni me parece que sean de utilidad. Mucho más lo sería un identificador que permitiera seguir el desarrollo del niño.» · «tal vez, se tenga que generar una investigación con N pequeña» · sobre el acuerdo entre modelos: «¿De verdad? Estás seguro que no es, ya, práctica común?» y su propuesta de «round robin, triple ciego, itinerantes, en corridas separadas» · «No queda claro si Antigravity sea la mejor vía.» · aprobó empezar por las tres capas de consentimiento.

**12:44.** «Si, autorizo. Fusiona.» (0.28.0 y migración 0007). Preguntó qué pasa si dos estudiantes usan el mismo número de lista y si podrían usarse cookies como Arcademics. Señaló que OpenClaw «no se migró». El piloto, «también al final». Dio el domicilio para el aviso de privacidad. Sobre el IMPI: «técnicamente, software cae más en eso que una obra literaria. No se protege el código (aunque se podría proteger) sino el programa»; pidió explorar esa vía. La fase 2 «merece su propio plan, harness, prompt maestro y conversación»; ofreció conectar un teléfono por USB con ADB. Panel docente: simplificar «no implica quitar opciones, ventajas o beneficios». Planteó repositorios públicos, versiones bilingües, portugués, niños andinos y lenguas indígenas.

**13:02.** «Comercialización, datos personales, queda fuera de la cuestión.» · «¿Cómo seguir, con certeza, el desarrollo lineal de cada alumno?. No es una cuestión de orden de legal, ético, de intromisión, etc. Sino técnico, estadístico, científico y pedagógico.»

**13:18.** «es en ese sentido que necesitamos más certeza que un número de lista» · «la densidad de datos se los queda la maestra, no yo» · «puedes generar un plan donde lleves a cabo ambas? que necesitas de mí?»

**13:53.** Preguntó si la tarjeta personal se genera de forma aleatoria y automática, si podría ser un enlace, y por un registro con correo. Dio su ORCID. Preguntó por la madurez del programa, los riesgos de un DOI con licencia abierta, «¿qué otra cosa se nos está pasando?» y si hay accesos ajenos al repositorio. Sonda: «para la primera prueba, pensemos en 3ero»; las operaciones dependen del currículo de la SEP. Aclaró que «neon» es el modelo Gemini 4 Neon. Describió las condiciones del piloto en La Paz. Pidió este handover.

## 7. Medidas tomadas

- **Cuotas:** lectura y registro antes y después de cada corrida y de cada despliegue; pruebas en local por defecto; nunca se activaron productos de pago.
- **Privacidad:** ningún nombre viaja al servidor desde la 0.28.0; código seudónimo por plaza; aceptación por persona adulta; investigación sólo con carta firmada y asentimiento; plantillas listas.
- **Publicación:** cada fusión a `main` se hizo con autorización expresa del autor, pedida como pregunta final. Las migraciones que borran datos se anunciaron antes.
- **Credenciales:** el asistente nunca escribió contraseñas; el autor inició sesión por su cuenta. No hay secretos en el repositorio.
- **Autoría:** bitácora por fecha, expediente con citas textuales, historia desde la versión 0.1.0, y distinción entre lo que el autor propuso, eligió, aprobó u objetó.
- **Calidad:** cada fallo corregido se verificó con su reproducción original. Los testers simulados trabajaron sobre copias de sólo lectura.
- **Ejecutables:** no se envían `.exe` ni `.zip` hasta que el juego esté más avanzado, por instrucción del autor.

## 8. Riesgos abiertos y revisiones que nadie ha hecho

- **Accesos al repositorio.** Desde la sesión de Claude no se pudieron leer colaboradores, llaves de despliegue, webhooks, secretos de Actions ni tráfico. El autor debe revisarlos en GitHub: Settings → Collaborators, Deploy keys, Webhooks, Secrets; Insights → Traffic.
- **Rama `main` sin protección.** Los envíos directos a `main` se aceptan y despliegan solos.
- **Marca.** «Sendero Matemático» no está registrada. Antes de dar más visibilidad conviene una búsqueda fonética en el IMPI.
- **Diseño industrial.** La interfaz es pública desde el 15 de septiembre de 2026. Si el plazo de gracia de doce meses aplica a diseños, vence a mediados de septiembre de 2027. Falta confirmarlo.
- **Licencias de terceros.** PeerJS trae su licencia; el generador de QR (Kazuhiko Arase, MIT) no tiene archivo de licencia propio en `web/vendor/`. Falta un inventario de fuentes, sonidos e ilustraciones antes de declarar una licencia Creative Commons para los contenidos.
- **Aviso de privacidad.** No menciona que los servidores de Cloudflare y GitHub están fuera de México.
- **APK.** La aplicación nativa no refleja la web actual. Si se publicara en una tienda, aplican sus políticas para público infantil.
- **Respaldo.** El repositorio sólo está en GitHub y en copias locales desactualizadas.
- **`CITATION.cff`.** Decía 0.4.0; en la rama de planes ya dice 0.28.0 e incluye el ORCID.

## 9. Reglas de operación del proyecto

- `AGENTS.md`: cuotas antes y después de cada corrida; pruebas locales y perfiles sintéticos primero; Workers Free; credenciales e invitaciones fuera del repositorio.
- Publicar o fusionar a `main` requiere autorización expresa del autor en cada ocasión.
- Tratamiento: «Dr. Hans». Español, tono académico entre pares, prosa. Lenguaje incluyente sin exageración. «Secihti» y «SNII».
- Textos del juego orientados a la niña o al niño. Toda mejora debe valer en Android, Windows y web, con y sin conexión.
- Línea base: 20 segundos por respuesta, 4 aciertos por minuto; techo cercano a 80 por minuto. Cuota diaria interna: 90 % de la cuota mensual gratuita entre 28.
- Al cambiar de versión: `web/core.js` (VERSION), `web/sw.js` (VERSION, nombre de caché y lista FILES) y `web/app.js` (nombre de caché) deben coincidir.
- Herramientas de prueba: `npm test`; `tools/qa-condiciones/harness.py` (Playwright); `tools/qa-red/aula-local.py` con `wrangler dev --local --port 4180`.

## 10. Entorno

- **Laptop-DHK** (en línea): Codex CLI, Claude Code y Node instalados. `adb` 37.0.3 funciona en `C:\Users\Usuario\AppData\Local\Android\Sdk\platform-tools\adb.exe`; no está en el PATH, así que se llama por ruta completa. Al probarlo no había ningún dispositivo conectado. Faltan `scrcpy` y Gemini CLI. `C:\OpenClaw` no existe ahí.
- **DESKTOP-1145PHU:** apagada desde hace unos 18 días; ahí estaban `C:\OpenClaw` y el consejo de OCR.
- **Servicios:** GitHub (`Krakaur/sendero-matematico`), GitHub Pages para el juego, Cloudflare Workers y D1 sólo para el aula.

## 11. Decisiones del autor al corte (11 de diciembre, 13:53 y 14:38)

**Canal de investigación: confirmado.** «Si, yo descargaría los códigos.» El autor descarga directamente las series de los códigos autorizados. Sugirió, como posibilidad, un servidor privado cifrado o su propia máquina siempre encendida. Diseño recomendado: el servidor del aula sólo guarda datos seudónimos; el autor los descarga a una carpeta cifrada de su equipo. Un servidor propio siempre encendido agrega mantenimiento y superficie de ataque sin mejorar la privacidad, porque los datos ya no llevan nombres. Hay que actualizar el aviso de privacidad.

**Licencia de los contenidos: CC BY-SA 4.0.** «creo que es más afín a la función social de la ciencia». El código sigue con MIT. Antes de declararla falta el inventario de materiales de terceros.

**Zenodo: vinculado y activo.** Verificado en la cuenta de Zenodo del autor: `Krakaur/sendero-matematico` aparece entre los repositorios habilitados. **Consecuencia: cualquier release nuevo de GitHub genera un DOI permanente de forma automática.** No crear releases por otros motivos. Existen seis releases de septiembre (v0.1.0 a v0.4.0), anteriores al vínculo; Zenodo no los archivó. No hay `.zenodo.json`; si se agrega, Zenodo lo usa en lugar de `CITATION.cff`.

**Primer DOI: por aclarar.** El autor escribió: «Supongo que está bien Si el Doi lo hacemos con la versión .27». La recomendación era esperar al cierre del **ciclo C27**, no usar la **versión 0.27.0**, que ya fue sustituida por la 0.28.0 y guardaba nombres en el servidor. Confirmar con el autor antes de crear el release.

**Lado docente.** El autor confirmó que se fortalece en los ciclos siguientes (C28 y C29).

**Sonda semanal por niveles, no por grado.** El autor advirtió: «El perfomance en primaria de escasos recurso y periferia es bajo. Operaciones con 3 cifras probablemente sea mucho pedir para 3ero de primaria, en un entorno con límite de tiempo.» Pidió investigar 1.º y 2.º y configurar niveles de dificultad. Escalera propuesta, según los Programas Sintéticos de las Fases 3 y 4 de la SEP:

| Nivel | Contenido | Grado de referencia |
|---|---|---|
| 1 | Sumas y restas de una cifra | 1.º |
| 2 | Sumas y restas con dos cifras | 2.º |
| 3 | Multiplicaciones con factores menores que 10 | 2.º y 3.º |
| 4 | Repartos exactos: dividendo de dos cifras entre una cifra | 2.º y 3.º |
| 5 | Sumas y restas de hasta tres cifras | 3.º |
| 6 | Sumas y restas de cuatro cifras; división con residuo | 4.º |

Reglas propuestas, por validar con docentes: en la semana 0, cada niño hace una colocación breve y queda en el nivel más alto donde alcanza la línea base del proyecto (4 aciertos por minuto). Ese nivel se mantiene fijo durante toda la serie, para que su pendiente sea interpretable. Al inicio y al final, todos hacen además la sonda de su grado, como referencia común. Duración sugerida: 2 minutos, con resultado en aciertos por minuto. Faltan por investigar 5.º y 6.º (Fase 5).

**Empezar por primer grado (14:44).** El autor redirigió: «Pensemos, de inicio, en primer grado. Dejemos segundo separado. En la práctica, en las primarias rurales y en las de periferia suburbanas, los profesores de 2ndo y 3ero tienen que retomar las prácticas de primero, para sentar las bases para el siguiente material. Esto es buena parte de la dificultad, y conviene solucionarlo de fondo.» Consecuencias:

- La primera sonda es el nivel 1 de la escalera (primer grado), aunque los niños del estudio cursen 2.º o 3.º. Segundo grado se diseña aparte.
- El juego hoy sólo cubre de primer grado las operaciones: sumas y restas con operandos hasta 5, 10, 20 y 50, y multiplicación hasta 3, 5, 8 y 10 (`makeQuestion` en `web/core.js`). **No tiene nada del estudio del número:** contar colecciones, sucesión hasta 100, antes y después, comparar, leer y escribir números, y componer y descomponer cantidades. Ésa es la base que los docentes retoman.
- Trabajo nuevo: un camino «Bases de primero» con esas actividades, y hojas imprimibles de primer grado en el módulo de impresión de C26.
- Falta leer completo el programa de primer grado (el PDF de la Fase 3 se leyó hasta la mitad y mezcla las columnas de 1.º y 2.º) y el libro de texto de primero.

**Tarjeta personal.** Generada de forma aleatoria y automática; se entrega como enlace de un solo uso, con QR y código escrito.

**Piloto.** Escuela semiurbana o periférica de La Paz, un dispositivo por niño, material en PDF. El contexto difiere del destino del juego (Chiapas) y así debe declararse.

**Mensaje incompleto.** El último mensaje del autor terminó en «Tomando en consideración todo lo anterior,» sin concluir la instrucción. Preguntarle qué seguía.

## 11 bis. Decisiones del 11 de diciembre, 14:44 y 14:53

- **«arranca C26»**, con bases de primer grado primero y segundo grado por separado.
- **DOI (decisión delegada por el autor y tomada por el asistente; pendiente de que el autor la confirme):** citar siempre el DOI de concepto de Zenodo, que apunta a la versión más reciente; no crear publicaciones (*releases*) de GitHub entre hitos, porque Zenodo está activo y cada una genera un DOI. Primer DOI del programa: la publicación que cierre C29 y lleve la APK actualizada, ya probada en un teléfono. Siguiente DOI del programa: sólo cuando el piloto permita elevar el TRL. Las hojas para imprimir y la guía docente pueden tener antes su propio registro en Zenodo (CC BY-SA 4.0), que construye historial sin gastar versiones del programa.
- **Teléfono:** las pruebas por adb se harán al terminar C27 y probablemente C28 o C29, después de actualizar la APK.
- **Esfuerzo del modelo:** el asistente recomendó el nivel alto para el trabajo ya especificado y reservar niveles mayores para el diseño pedagógico o estadístico; es un criterio, no una medición.

## 12. Primer paso sugerido

1. `git fetch --all && git checkout main && git pull` (web 0.29.1 o posterior). Leer `docs/PENDIENTES.md` y `docs/AUDITORIA-20261211-RESPUESTA.md`.
2. Leer `docs/C26-BASES-Y-VINCULOS.md` y `docs/PLAN-INTEGRADO-C26-C29.md`.
3. Seguir con C27: tarjeta personal como enlace de un solo uso con QR, canal de investigación, sonda semanal por niveles (empezando por el nivel de primer grado), partidas abandonadas y contexto técnico.
