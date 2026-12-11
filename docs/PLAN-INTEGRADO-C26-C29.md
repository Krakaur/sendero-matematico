# Plan integrado C26–C29 · Seguimiento longitudinal y divulgación, en paralelo

> **Estado vigente (11 de diciembre de 2026):** C26 publicado en la web 0.29.0: historial de vínculos, camino «El nido de los números», hojas para imprimir y guía docente. Pasaron a C27: tarjetas personales, partidas abandonadas, contexto técnico, canal de investigación y sonda. La lectura docente por tipo de reto va en C28. El resto del documento conserva las propuestas tal como se escribieron.

Decisión del autor (11 de diciembre de 2026): llevar a cabo ambas líneas. Cada ciclo entrega una pieza de cada línea. El orden lo fija una regla: primero lo que no se puede recuperar después, que son los datos que hoy no se registran.

## Problema que resuelve la línea A

Con 5 a 8 niños, la unidad de análisis es cada niño. Eso exige dos cosas que el diseño de la 0.28.0 no da:

1. **Más certeza que un número de lista.** Un número elegido en una pantalla puede tomarlo otro niño, y una tableta compartida mezcla trayectorias.
2. **Que la densidad de datos llegue al investigador.** Hoy los datos del grupo los descarga la docente. El investigador sólo recibe lo que ella exporte y envíe.

## Línea A · Seguimiento longitudinal

**A1. Ancla de identidad: tarjeta personal.** Las tarjetas con código de un solo uso ya existen (C17). Pasan a ser el ancla de los estudios: la docente o la persona aplicadora entrega en mano a cada niño su tarjeta, con número de lista, código y un dibujo propio (por ejemplo, «colibrí azul»). En dispositivos compartidos, el juego pregunta el dibujo al entrar. No viaja ningún nombre.

**A2. Historial de vínculos.** Tabla nueva: código seudónimo, perfil, desde, hasta y motivo. Al liberar un número, la docente indica «es el mismo niño en otro dispositivo» (las trayectorias se unen) o «lo eligió otro niño por error» (esas partidas se separan). Hoy ese vínculo se borra.

**A3. Registro completo del uso.** Inicio y abandono de cada partida, además de las terminadas. Así la dosis por juego (veces y minutos) es exacta.

**A4. Contexto técnico grueso por partida.** Web, APK o escritorio; versión; familia del sistema operativo; clase de pantalla; tipo de control; rango de núcleos y memoria; con o sin conexión; cuadros por segundo en la carrera y tiempo entre toque y respuesta. Sin cookies y sin identificar un aparato concreto.

**A5. Canal de investigación.** La docente registra una sola vez el folio del estudio y los números con carta firmada y asentimiento. Desde entonces, el servidor marca esos códigos. El investigador responsable descarga directamente, con una llave propia, las series completas de los códigos autorizados: retos, tiempos, dosis, contexto técnico y sondas. No recibe nombres. La llave número → nombre sigue en la escuela. Si una familia retira su autorización, la docente quita el número y el canal deja de entregarlo. Requiere actualizar el aviso de privacidad.

**A6. Sonda semanal.** *(Propuesta inicial, sustituida. La especificación vigente está en `AUDITORIA-20261211-RESPUESTA.md`, sección «Sonda»: se define con una ficha antes de construirse y no fija 60 segundos ni dificultad por grado.)* Medida de resultado comparable entre semanas: 60 segundos, formas paralelas generadas del banco, dificultad fija por grado, sin rivales ni pistas. La activa la docente. Los juegos adaptan la dificultad, así que su precisión no sirve como serie de avance; la sonda sí.

**A7. Exportación y análisis por niño.** Series semanales de dosis por juego y de sondas. Guion de análisis: gráficas individuales, NAP, Tau-U, diferencia media estandarizada entre casos y modelo multinivel por respuesta. Plantilla de diseño de línea base múltiple para 5 a 8 niños.

## Línea B · Divulgación

**B1. Módulo de impresión.** Una sola pieza genera, desde el juego y sin conexión: las tarjetas personales (A1), las hojas de práctica por grado y operación con clave de respuestas (banco 0.5.0), y la sonda semanal en papel para escuelas sin dispositivos.

**B2. Guía docente de una página.** Instalar, crear el grupo, jugar, leer resultados.

**B3. Versión citable.** `CITATION.cff`, licencia de contenidos, primer release marcado como hito y depósito en Zenodo con DOI. Las hojas y la guía se depositan como registro aparte.

**B4. Panel docente.** Las cuatro pestañas de `PROPUESTA-PANEL-DOCENTE.md`. Resultados incluye la gráfica individual de cada niño con sus sondas.

**B5. Textos fuera del código.** Catálogos por lengua, sin traducir todavía. Abre el español neutro, el inglés y las lenguas indígenas.

## Calendario por ciclos

| Ciclo | Línea A | Línea B | Migración D1 |
|---|---|---|---|
| **C26** | A2 historial de vínculos · A3 uso completo · A4 contexto técnico | B1 módulo de impresión (tarjetas y hojas) · B2 guía de una página | Sí (0008) |
| **C27** | A1 dibujo en la tarjeta · A5 canal de investigación · A6 sonda semanal | B1 sonda en papel · B3 versión citable y Zenodo | Sí (0009) |
| **C28** | A7 exportación y guion de análisis | B4 panel docente, parte 1 (arquitectura y reubicación) | No |
| **C29** | Simulación de un estudio de 6 niños de punta a punta | B4 panel docente, parte 2 · B5 textos fuera del código | No |

Fuera de este calendario, por decisión del autor: la fase 2 de beta testing (conversación propia, `FASE2-PLAN-BETA-MULTIMODELO.md`), la revisión del banco por docentes y el piloto en ambiente real (al final).

## Lo que se necesita del autor

**Para empezar C26: nada.** Sólo la autorización de publicar al final del ciclo, porque incluye una migración.

**Antes de C27:**

1. **Canal de investigación (A5).** Confirmar que el investigador responsable descargue directamente las series de los códigos autorizados. Cambia el aviso de privacidad.
2. **Licencia de los contenidos.** CC BY 4.0 (más fácil de adoptar por instituciones) o CC BY-SA 4.0 (las adaptaciones y traducciones deben seguir abiertas).
3. **Zenodo.** Vincular la cuenta de GitHub con Zenodo (sólo el autor puede iniciar sesión), indicar el ORCID y decidir qué versión es el primer hito con DOI.
4. **Sonda semanal.** Grados del primer estudio y operación por grado.
5. **Condiciones del primer estudio.** ¿Un dispositivo por niño o compartidos? ¿Hay impresora en la escuela, o las tarjetas y hojas se llevan impresas?

**Pendientes de mensajes anteriores:**

6. Instrucciones de la etapa ChatGPT/Codex (exportación de datos o Astra).
7. Para la fase 2: instalar `adb` y Gemini CLI en la laptop, y aclarar qué es «neon» en Antigravity.

## Respuestas del autor (11 de diciembre, 13:53)

- **ORCID:** 0000-0002-6465-034X (ya está en `CITATION.cff`).
- **Sonda semanal:** la primera prueba será con 3.º de primaria; a la larga, de 1.º a 6.º. Las operaciones siguen el currículo de la SEP. Para 3.º (Programa Sintético de la Fase 4): suma y resta hasta tres cifras, y multiplicación con factores de una cifra.
- **Primer estudio:** un dispositivo por niño y material en PDF, en una escuela semiurbana o periférica de La Paz. El contexto difiere del destino del juego (Chiapas), y así debe declararse.
- **Instrucciones de la etapa ChatGPT/Codex:** están en el expediente local `qa-private/bitacora-autoral-20261211`.
- **Fase 2:** el brazo de Gemini usará Antigravity con Gemini 4 Neon.
- **Canal de investigación (14:38):** confirmado; el autor descarga las series de los códigos autorizados.
- **Licencia de contenidos (14:38):** CC BY-SA 4.0. El código sigue con MIT.
- **Zenodo (14:38):** el repositorio ya está habilitado; cada release nuevo genera un DOI permanente.
- **Sonda (14:38):** por niveles de dificultad y no por grado, porque tres cifras con límite de tiempo puede ser demasiado para 3.º en escuelas de periferia. La escalera de seis niveles está en `HANDOVER-ASTRA-20261211.md`, sección 11.
- **Sigue pendiente:** qué versión lleva el primer DOI.
