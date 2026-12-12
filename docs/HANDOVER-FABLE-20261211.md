# Handover para continuar en una conversación nueva · 11 de diciembre de 2026

Escrito por el asistente (Claude, modelo Fable 5.2) para sí mismo, a petición del autor: la conversación de trabajo se volvió demasiado larga y se reinicia en una nueva. Este archivo contiene lo necesario para retomar sin releerla. Los datos operativos privados (enlaces, rutas, paneles) van en un archivo aparte que el autor adjunta al iniciar; no están en el repositorio.

## 1. Estado

- **Publicado:** web 0.29.2 en `main` (`63c5691`). El día dejó tres publicaciones: 0.29.0 (C26), 0.29.1 (auditoría externa) y 0.29.2 (barrido de controles).
- **Rama de trabajo:** `claude/c27-identidad-y-medicion`, por delante de `main`. Contiene el núcleo del «Reto de la semana» (`web/reto.js`, aún sin cargar en el juego), la decisión sobre lenguas y este handover. Nada pendiente de publicar que cambie el juego.
- **Pruebas:** `npm test` → 402 pruebas, 401 aprobadas, 1 omitida por diseño.
- **Servidor del aula:** Worker `sendero-aula`, D1 `sendero-aula-db` con migraciones 0001 a 0008. En producción no hay grupos.

## 2. Qué leer, en este orden

1. `docs/PENDIENTES.md`: la lista única de lo que falta. Se actualiza al cerrar cada entrega.
2. `docs/FICHA-SONDA-v1.md`: especificación cerrada del «Reto de la semana».
3. `docs/C27-BARRIDO-Y-SONDA.md`: lo hecho en C27 y los límites del barrido.
4. `AGENTS.md` y `docs/CONTROL-CUOTAS-PRUEBAS.md`: cuotas antes y después de cada corrida.
5. `docs/PROTOCOLO-DE-PUBLICACION.md`: reglas de publicación formal.
6. Si hace falta historia: `docs/C26-BASES-Y-VINCULOS.md`, `docs/AUDITORIA-20261211-RESPUESTA.md`, `docs/EVALUACION-LENGUAS-20261211.md`, `docs/BITACORA-AUTORIA.md`, `docs/HANDOVER-ASTRA-20261211.md`.

## 3. Siguiente paso: la pantalla del reto

Paso 1 de cinco (están en `PENDIENTES.md`): **pantalla del «Reto de la semana» en modalidad «solo»**.

- Teclado numérico grande en pantalla; en mayor y menor se toca uno de los cuatro números.
- Reloj de dos minutos a la vista (por omisión). Sin reloj: 24 retos.
- Señal breve al responder (sonido corto y marca de acierto o error, sin mostrar la respuesta). Explicación de cada error al terminar. El autor aún no ha dicho si quiere la señal por omisión; la propuso el asistente a partir de su comentario sobre Arcademics.
- Tres retos de ensayo antes del primero, con corrección, que no cuentan.
- Marca personal: se compite con el resultado anterior. Medalla por terminar y por superarse. Sin calificación.
- Botón Escuchar permitido. Sin pistas ni solución durante el reto.

`web/reto.js` ya entrega: `retoForm(nivel, semana, config)`, `retoConfig`, `retoSeriesKey`, `retoScore(respuestas, config, msTranscurridos)`, `retoPlacement`, `retoWeek`, `validRetoItem`. Los dibujos y textos de cada reto salen de `web/bases.js` (`basesStageHTML`, `basesPrompt`, `basesSpeech`, `basesExplanation`).

Puntos de entrada en el código: en `web/app.js`, `begin()` inicia una partida y `next()` pasa de reto; el camino «bases» es el ejemplo más cercano de un modo sin carrera. La respuesta escrita existente está en el modo «calma». Estilos de juego en `web/style.css` y `web/play-fit.css`. Todo archivo nuevo de `web/` va en la lista `FILES` de `web/sw.js`; la versión se cambia a la vez en `web/core.js`, `web/sw.js` y `CITATION.cff` (próxima: 0.30.0).

Después: guardado y envío con formato nuevo de informes (que incluye de una vez partidas abandonadas y contexto técnico), opciones de la docente y gráfica por serie, forma en papel y rúbrica oral provisional, rivales virtuales y equipo. Luego la tarjeta personal con QR y el canal de investigación cierran C27.

## 4. Reglas que no cambian

- **Autorización expresa del autor para cada fusión a `main`.** Empujar a `main` despliega la página y el servidor; por eso los cambios de documentos tampoco se empujan solos a `main`. Las migraciones se anuncian antes. La pregunta de autorización va al final del mensaje, en un párrafo propio.
- **Cuotas de Cloudflare** antes y después de cada corrida y de cada despliegue, anotadas en `qa-private/` (ignorado por Git). Plan gratuito, sin ampliaciones.
- **Sin publicaciones formales (*releases*) de GitHub** hasta el hito acordado (cierre de C29 con APK): Zenodo está activo y cada una genera un DOI.
- **Bitácora de autoría:** cada decisión del autor se asienta con fecha y, cuando aporta, con sus palabras. Los comentarios personales se parafrasean en neutro. Nada sobre terceras instituciones.
- **Privacidad:** los nombres de niñas y niños no viajan al servidor. Sin datos de personas reales en pruebas. Credenciales e invitaciones fuera del repositorio. El asistente no escribe contraseñas: el autor inicia sesión.
- **Criterios de diseño del autor:** mínimos pasos para instalar y jugar; textos para el niño; vale en Android, Windows y web, con y sin conexión; facilitar sin poner techo; lo pedagógicamente debatible es opción de quien aplica, con valor por omisión.
- **Pruebas:** cada juego de varias maneras. Las pruebas con varios modelos y dispositivos van después de actualizar la APK.
- **Verificar antes de afirmar.** En esta sesión el asistente atribuyó al autor una objeción que no hizo y asignó mal un contenido curricular por leer a medias una fuente. Citar lo que el autor dijo, no lo que se recuerda que dijo.

## 5. Herramientas del repositorio

- `npm test`: suite completa (unos 50 s).
- `tools/qa-botones/barrido.py` e `informe.py`: pulsa cada control de cada sección. Trabaja por tandas de pocos minutos y continúa donde se quedó; un recorrido completo tarda cerca de una hora. Necesita un servidor estático en el puerto 8768 y, para las secciones de docente, el aula local.
- `tools/qa-condiciones/harness.py`: recorridos por juego, tamaño de pantalla y condición.
- `tools/qa-red/aula-local.py`: prueba de red con el aula local.
- `tools/release/adjuntos.py`: PDF de la declaración de IA y de la bitácora para una publicación formal.
- Aula local: `npx wrangler dev --local --port 4180 --config cloudflare/wrangler.jsonc`, después de aplicar las migraciones con `npx wrangler d1 migrations apply sendero-aula-db --local --config cloudflare/wrangler.jsonc`. Requiere el archivo `cloudflare/.dev.vars` (ignorado por Git, sin secretos) con `ALLOWED_ORIGINS=http://127.0.0.1:8768` y, para el barrido, límites diarios altos (`MAX_DAILY_REQUESTS`, `MAX_DAILY_PER_ACCESS`, `MAX_DAILY_JOINS`).

## 6. Lo aprendido del entorno

- El entorno de trabajo en la nube se reinició varias veces: los procesos en segundo plano se pierden. Las corridas largas van en primer plano, por tandas de menos de diez minutos y reanudables.
- No editar archivos de `web/` mientras un recorrido en navegador los está sirviendo; usar una copia de trabajo aparte (`git worktree`).
- `git fetch` no siempre actualiza `origin/main` en este clon; comprobar con `git ls-remote origin main`.
- El panel de Cloudflare va con retraso: un indicador sin cambio no es consumo cero.
- El espacio de trabajo no conserva `qa-private/` entre conversaciones. Las lecturas de cuotas de C26 y C27 se copiaron a la carpeta privada del autor.

## 7. Asuntos abiertos con el autor

- **Zenodo (hojas y guía docente):** autorizado, sin afiliación institucional, con la declaración de IA y la bitácora adjuntas. Falta que lea los dos PDF y confirme; el registro es permanente. Datos propuestos en `docs/imprimibles/ZENODO.md`.
- **Señal breve por omisión** en el reto: pendiente de su visto bueno.
- **Lenguas indígenas:** en pausa por su decisión. Cuando retome, inspeccionar sus bases contra las cuatro condiciones de `PENDIENTES.md`.
- **INDAUTOR:** sin decidir; elementos en `PENDIENTES.md`.
- **Copia local en su laptop:** seguía en una versión muy anterior; requiere `git pull`.
