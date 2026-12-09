# C17 · Río rápido y panel docente «Mi grupo»

Rama de trabajo: `claude/rio-rapido-panel-docente`, a partir de la 0.20.0. Versión web candidata: 0.21.0. Sin publicación ni despliegue: el Worker y la migración nueva se validaron sólo de forma local.

## Propósito

Dos carencias frente a los juegos de práctica de fluidez de referencia: la jugabilidad (la operación y las respuestas vivían fuera del mundo del juego y casi no había presión ni reacción inmediata) y la vista docente (alta del grupo por archivos, identificadores en lugar de nombres, resultados sin cruce de precisión y ritmo). El ciclo separa el contenido del modo de juego y lleva la lectura docente a una pantalla propia.

## Río rápido (`web/arcade.js`, `web/arcade-view.js`, `web/arcade.css`)

- **Todo dentro del río.** La operación va en un letrero en la proa de la canoa de Luma; las cuatro opciones son boyas de una compuerta que se acerca por el río. Los tres rivales reman en carriles paralelos y siempre están a la vista; si se alejan demasiado, quedan fijos en el borde con una flecha.
- **Reacción inmediata.** Cada acierto revienta la boya, suma «+1» y da un impulso visible a la canoa (resorte con amortiguamiento rápido, no la persecución lenta de la carrera de 8 retos). Un error hunde esa boya, sacude el letrero, frena la canoa un instante y señala la correcta; se puede corregir. Si la compuerta llega sin respuesta, se muestra el resultado y el reto cuenta como no respondido.
- **Rondas por tiempo.** «Río rápido»: 60 s, gana quien recorre más distancia (cada acierto vale una unidad, más una deriva mínima del río). «Carrera a la meta»: primero en 12 aciertos.
- **Casi sin texto durante el juego.** Sólo reloj, lugar y racha. La lectura pedagógica llega en una pantalla final breve: lugar, aciertos, porcentaje a la primera, aciertos por minuto, mejor racha y «Para repasar». Sus botones se habilitan tras 0,9 s para que un Enter tardío no inicie otra ronda.
- **Ritmo calibrado.** Los rivales toman la mediana de los tiempos del propio estudiante (respuestas sin ayuda, del mismo camino y nivel, hasta 30 s); sin datos, parten de la línea base del nivel más básico: 4 aciertos por minuto. La compuerta da 2,3 veces ese ritmo (máximo 45 s), así que una respuesta de 20 s siempre alcanza. Uno más rápido, uno parejo y uno más tranquilo, en orden aleatorio.
- **Entrada.** Teclado (las cifras eligen en cuanto el número deja de ser ambiguo; «1» frente a «12» espera 0,55 s o Enter), toque o clic. Movimiento reducido respeta la preferencia del sistema y la del perfil.
- **Registro `sendero.round.v1`.** Inmutable, ≤ 32 KiB, validado por la misma función en el navegador, el receptor local y el Worker. Cada reto guarda opciones, intentos, tiempo hasta la primera respuesta, tiempo activo y si la compuerta pasó. Se conservan las últimas 60 rondas por perfil.

## Tarea = contenido + modo de juego

- Contenido `game-round` v1 en `sendero.assignment.v2`: `parameters {mode: 'tiempo'|'meta', table}` (tablas 1–12 o 1–20) o `{mode, level}` (sumas y restas), con `completionRule {kind:'timed_round', seconds:60}` o `{kind:'correct_items', count:12}`.
- En el formulario docente aparece «Modo de juego» para tablas, sumas y restas: práctica guiada (8 retos, sin reloj), Río rápido o Carrera a la meta. La vista previa explica las condiciones antes de publicar.
- El estudiante ve «¡Al río!» en la tarea y juega con contenido fijo. Las rondas asignadas viajan siempre; las libres sólo si el aula las acepta.

## Panel docente «Mi grupo» (`#aula`; `web/aula-view.js`, `web/aula-metrics.js`, `web/aula.css`)

- **Grupo.** La docente escribe un nombre o alias por línea («12 Ana»). Al servidor sólo viaja la cantidad: los nombres y números de lista se guardan en su dispositivo. Cada estudiante recibe una tarjeta imprimible con código corto (8 caracteres, sin 0/O ni 1/I/L) y un QR. La lista muestra quién está unido, quién pendiente y permite reimprimir o quitar.
- **Tareas.** Lista de tareas con avance por estudiante (rondas, mejor resultado, precisión y ritmo) y el formulario de publicación existente con nombres en lugar de identificadores.
- **Resultados.** Un solo bloque «Cómo leer estos datos» con todos los umbrales; dominio por operación; mapa alumnos × operaciones; mapa de calor por hecho (todo el grupo o un estudiante) y «Hechos para repasar primero»; exportación CSV e importación de rondas por archivo.
- **Bandas.** Fluido (precisión ≥ 90 % y ritmo igual o mayor al de referencia), Preciso bajo el ritmo de referencia (≥ 90 %), En práctica (70–89 %), Revisar (< 70 %), Sin datos suficientes (< 8 retos; < 2 por hecho). Siempre con etiqueta además del color. El ritmo de referencia parte de 4 aciertos por minuto (línea base observada en el nivel más básico, unos 20 s por respuesta) y cada docente lo ajusta para su grupo en «Cómo leer estos datos».

## Códigos de unión (`web/join-code.js`)

- `POST /students/codes {count ≤ 30}` (docente) crea plazas pendientes (`access.hash = 'pending:…'`) y devuelve los códigos una sola vez. El servidor guarda sólo su huella SHA-256 y la fecha de caducidad (30 días). El límite de 60 plazas incluye las pendientes.
- `POST /join {code}` (público) crea en ese momento la invitación real y borra el código: un solo uso. Revocar la plaza invalida su código. El Worker tiene un presupuesto diario propio de canjes (`MAX_DAILY_JOINS`, 600 por defecto) además del global; el receptor local limita 30 intentos por dirección cada 10 min.
- El QR abre `…/#unirse=<base64url({e: servidor, c: código})>`. Nunca contiene el token. Sin perfil, el código queda en la sesión hasta entrar.

## Servidores

- Capacidades nuevas: `rounds-v1`, `assignments-game-round-v1`, `join-codes-v1`.
- Canal `/rounds`: POST del estudiante (perfil vinculado; rondas asignadas comprobadas contra la tarea publicada y sus destinatarios), GET docente con cursor.
- Migración D1 `0005_rounds_join_codes.sql` (tablas `rounds` inmutable y `join_codes` con borrado en cascada). **Antes de desplegar el Worker hay que aplicarla**; sin ella, un Worker que anuncia `rounds-v1` fallaría en `/rounds`.

## Correcciones de la base 0.20.0 halladas en este ciclo

- **Conflicto falso tras sincronizar.** `persistClassroomMutation` escribía el perfil sin actualizar la base de comparación entre pestañas; el siguiente guardado se tomaba por un cambio de otra pestaña («Otra pestaña cambió este perfil…» o «Partida detenida por conflicto»). Ahora la escritura propia de la sincronización es la nueva base.
- **Estado reemplazado durante la ronda.** La sincronización reemplaza el objeto de estado; el juego y el panel leen siempre el vigente para no perder la ronda o un nombre editado.

## Verificación

Toda la verificación fue local: Node con el receptor en memoria, Miniflare para el Worker y Chromium sin service worker contra `scripts/qa-classroom-server.mjs`, con perfiles sintéticos. No se hizo ninguna solicitud al servicio público de Cloudflare ni a un aula real; por eso no se consultaron cuotas del panel (ver `docs/CONTROL-CUOTAS-PRUEBAS.md`: sin acceso al panel, sólo trabajo local).

- Pruebas nuevas: `tests/arcade.test.js` (motor, validación, tareas de juego), `tests/aula.test.js` (bandas, mapa por hecho, códigos, receptor local de punta a punta) y `tests/c17-worker-rounds.test.js` (Worker/D1).
- Recorrido de navegador: alta de tres estudiantes, tarjetas, unión por código escrito y por QR, tarea «Tabla del 7 en el río», dos rondas asignadas y una libre, lectura docente de avance, mapa y hechos. Capturas en escritorio, tableta y teléfono (vertical y horizontal).

## Riesgos y pendientes

- Los umbrales de precisión (90 %, 70 %) son convenciones de práctica. El de ritmo parte de la línea base de 4/min indicada por el responsable del proyecto; conviene revisarlos con datos reales por nivel.
- A 4 aciertos por minuto, una ronda de 60 s produce unos 4 retos; la banda necesita 8, es decir, al menos dos rondas o una carrera a la meta.
- El ritmo depende del dispositivo (teclado frente a toques). El mapa no corrige esa diferencia.
- Las tarjetas impresas son credenciales de un solo uso: deben entregarse en mano. Un código perdido se resuelve quitando la plaza y creando otra.
- La sala en vivo y «Jugar juntos» no usan todavía Río rápido.
