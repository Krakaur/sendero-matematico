# Fase 2 · Beta testing con varios modelos y dispositivos reales

Plan para una conversación propia. Los resultados se entregan en la conversación principal de Sendero. Propósito exclusivo, según el autor: perfeccionamiento técnico y detección de errores, como complemento y no como sustituto de las pruebas con niñas, niños y docentes reales.

## 1. Pregunta de método

La fase 1 (C25) mostró que tres agentes del mismo modelo, con personas distintas, encuentran fallos casi sin traslape. También mostró que dos de ellos pueden contradecirse según el dispositivo y el ritmo de juego (toques repetidos en teléfono frente a tableta). La literatura reciente indica que el acuerdo entre modelos sobreestima la evidencia, porque sus errores están correlacionados. Por eso la fase 2 no mide acuerdo, sino **cobertura**: cuántos fallos reales se detectan, cuántos quedan sin detectar y cuánto aporta cada combinación de modelo, persona y dispositivo.

**Hipótesis de trabajo.** La diversidad de personas y de dispositivos aporta más cobertura que la diversidad de modelos.

## 2. Diseño

**Fallos sembrados (verdad de referencia).** Se preparan entre 8 y 12 mutantes del juego: fallos conocidos de distinto tipo (conteo, diseño en pantallas chicas, texto, tiempo, red) aplicados a una copia servida aparte. La lista de mutantes se guarda **fuera del repositorio público** (`qa-private/`), para que ningún agente la lea. Con los mutantes se calcula la tasa de detección de cada corrida. Con la captura–recaptura entre corridas independientes se estima cuántos fallos reales siguen sin detectar.

**Cuadrado latino.** Cada modelo recorre cada persona una vez, en un orden distinto (round robin). Cada corrida es independiente: otra conversación, sin acceso a los informes de las demás (ciego). Una corrida extra repite el mismo modelo y la misma persona para medir la variación de un modelo consigo mismo.

**Adjudicación ciega.** Un agente distinto, que no participó en las corridas, reproduce cada hallazgo antes de aceptarlo. Recibe los hallazgos sin el nombre del modelo que los reportó.

**Itinerancia.** Las personas rotan entre dispositivos: emulación en Chromium, Android de gama baja real, tableta real y Windows.

| Modelo y vía | Dónde corre |
|---|---|
| Claude (Claude Code, `claude.exe`, ya instalado en Laptop-DHK) | Laptop + ADB |
| GPT (Codex CLI, `codex.cmd`, ya instalado en Laptop-DHK; o ChatGPT de escritorio) | Laptop + ADB |
| Gemini (Gemini CLI o Antigravity; no está instalado en Laptop-DHK) | Laptop + ADB |

**Personas.** Itzel (7–8 años, lectura difícil, 20 s por respuesta), Emiliano (10–11, rápido, intenta romper el juego), maestra Rosa (multigrado, poca experiencia digital). Una cuarta persona es opcional: un niño de 9 años cuya lengua materna no es el español y que juega con audio.

## 3. Dispositivos reales y métricas

Requisitos en Laptop-DHK, que hoy no tiene `adb` ni `scrcpy`:

1. Instalar Android Platform Tools (`adb.exe`). Opcionalmente, `scrcpy` para ver la pantalla del teléfono.
2. En cada teléfono: activar Opciones de desarrollador → Depuración por USB, autorizar la computadora y, al terminar, revocar las autorizaciones.
3. Usar teléfonos sin cuentas personales ni datos sensibles. Lo ideal es el teléfono de gama baja dedicado a pruebas.

Métricas exactas por corrida, con `tools/fase2/adb-metricas.ps1`:

- **Fluidez:** `dumpsys gfxinfo <paquete>` (cuadros lentos, percentiles 50/90/95/99 del tiempo de cuadro).
- **Memoria:** `dumpsys meminfo <paquete>`.
- **CPU y temperatura:** `dumpsys cpuinfo` y `dumpsys thermalservice`.
- **Batería:** `dumpsys batterystats` (antes y después).
- **Video:** `screenrecord`, hasta 3 minutos por clip.
- **Consola y red de la WebView o de Chrome:** depuración remota (`chrome://inspect`, `adb forward tcp:9222 localabstract:chrome_devtools_remote`).
- **Toque a respuesta visible:** latencia medida en el video, cuadro por cuadro.

Se prueban dos instalaciones: la web de GitHub Pages en Chrome para Android y la APK de Sendero.

## 4. Salidas

Cada corrida entrega:

- **`hallazgos.json`**, con el esquema `tools/fase2/hallazgos.schema.json`;
- **`metricas.json`**;
- **capturas y videos;**
- **un informe de 1 200 palabras como máximo.**

La conversación de la fase 2 entrega en la conversación principal de Sendero:

- el resumen;
- la tabla de cobertura por modelo, persona y dispositivo;
- los mutantes detectados y no detectados;
- la estimación de captura–recaptura;
- la lista adjudicada de fallos reales, por severidad.

## 5. Prompt maestro (para cada corrida)

```text
Eres un beta tester independiente de «Sendero Matemático», un juego web gratuito de
matemáticas para primaria en escuelas de escasos recursos de México. Tu única finalidad
es detectar fallos técnicos y de uso para perfeccionar el juego. No evalúas aprendizaje.
No modificas archivos del juego ni haces commits. No lees informes de otras corridas ni
ninguna carpeta llamada qa-private.

Corrida: {ID_CORRIDA}. Modelo: {MODELO}. Persona: {PERSONA}. Dispositivo: {DISPOSITIVO}.
Versión bajo prueba: {URL_O_APK} (puede contener fallos sembrados; no los busques en el
código: juega).

PERSONA: {DESCRIPCION_PERSONA}

PROCEDIMIENTO
1. Juega como la persona, en este orden: {RECORRIDO}. Respeta su ritmo y sus errores.
2. Cada fallo debe reproducirse al menos dos veces antes de reportarse. Si no se repite,
   márcalo como «intermitente». Distingue entre fallos y observaciones de diseño.
3. Registra métricas con tools/fase2/adb-metricas.ps1 al inicio y al final de cada juego
   (dispositivos reales) o con Playwright (emulación).
4. Toma una captura o un video de cada hallazgo.

ENTREGA
- hallazgos.json con el esquema tools/fase2/hallazgos.schema.json
- metricas.json
- un informe en español de 1 200 palabras como máximo: resumen, tabla de hallazgos por
  severidad y lo que no pudiste probar.
No inventes. Si algo no se pudo probar, dilo.
```

## 6. Orden de trabajo

1. Preparar los mutantes y la copia mutada (fuera del repositorio público).
2. Instalar `adb` y probar la conexión con el teléfono de gama baja.
3. Correr el cuadrado latino: 3 modelos × 3 personas, más 1 repetición.
4. Hacer la adjudicación ciega.
5. Analizar la cobertura y entregar los resultados.

Duración estimada: dos a tres sesiones, según la disponibilidad de los teléfonos y las cuotas de cada modelo.
