# Harness local de mejora de Sendero

El programa `tools/improvement_harness.py` materializa mejoras autorizadas mediante sustituciones locales de archivos concretos. Conserva el original, aplica el candidato, comprueba la versión efectiva, recibe métricas y exige revisión docente y crítica independiente antes de cerrar el ciclo. No ejecuta modelos, comandos arbitrarios, red, publicación ni servicios en segundo plano. Su integración al cierre de un prompt depende de las instrucciones del proyecto y de que el agente invoque la CLI; no es un hook de la aplicación Codex.

El cierre de una consulta, pausa o trabajo fuera del alcance no exige modificar el producto. Se documentan hallazgos y límites; sólo las mejoras concretas autorizadas se aplican. Una nueva fase, modificación del producto público, ampliación de permisos o gasto no se deducen de la palabra «cerrar».

## Alcance C1 y secuencia

Para C1, el workspace privado contiene candidatos, recursos y recibos; el repositorio recibe únicamente contratos y prototipo docente. Se crean las carpetas necesarias sin recorrer el repositorio. No incluir credenciales, datos reales de alumnos ni rutas de producción.

```powershell
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop init --repo . --allow docs/contracts --allow prototypes/c1-teacher
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop plan laboratorio/ejemplo/loop/plan-input.json
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop apply --resources resources-before.json
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop packet
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop verify laboratorio/ejemplo/loop/metrics.json
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop review teacher laboratorio/ejemplo/loop/teacher-receipt.json
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop review critic laboratorio/ejemplo/loop/critic-receipt.json
python tools/improvement_harness.py --workspace laboratorio/ejemplo/loop close
```

`plan`, `verify` y `review` reciben rutas de entrada relativas al directorio de ejecución. Dentro del JSON, `candidate` y `evidence[].path` son relativos al workspace; `target` y `artifacts[].path` son relativos al repositorio. El ejemplo requiere `loop/staged/...`, no un candidato hermano fuera de `loop`.

La configuración de `init` queda ligada a su SHA-256 y no se amplía durante la campaña. El propio harness, su prueba, esta guía y cualquier `AGENTS.md` son destinos prohibidos. Tampoco se aceptan scopes raíz `web`, `cloudflare`, `.git` o `.github`, archivos de credenciales, rutas absolutas, `..`, enlaces simbólicos, junctions o archivos con hard links. Estas restricciones reducen errores locales; no son una barrera frente a un operador que pueda editar libremente el programa y sus comprobantes.

## Plan previo y candidatos

Los SHA de ejemplo deben sustituirse por los SHA-256 reales. `before_sha256:null` significa que el destino todavía no existe. Un hallazgo `implement` necesita al menos un cambio; `defer` exige razón y no se puede presentar simultáneamente como aplicado.

```json
{
  "objective": "C1: tareas explícitas y prototipo de seguimiento docente",
  "implementer": "/root",
  "findings": [
    {"id":"C1-F01","priority":"P0","disposition":"implement","reason":"Distinguir entrega previa recibida del intento posterior incompleto"},
    {"id":"C2-F01","priority":"P1","disposition":"defer","reason":"Sincronización real fuera del prototipo local C1"}
  ],
  "changes": [
    {"target":"docs/contracts/tasks-v1.json","candidate":"staged/tasks-v1.json","before_sha256":null,"candidate_sha256":"SHA_REAL","finding_ids":["C1-F01"]}
  ],
  "artifacts": [
    {"path":"docs/contracts/tasks-v1.json","sha256":"SHA_REAL"}
  ],
  "metrics": [
    {"id":"C1-CASOS","operator":"eq","threshold":3,"denominator":3,"kind":"expert_task","meaning":"Tres casos docentes definidos antes de validar"}
  ]
}
```

Los umbrales y denominadores se declaran antes de aplicar. Se admiten `eq`, `ge`, `le` y evidencia `structural`, `expert_task` o `synthetic_test`. La lista de artefactos incluye todos los archivos modificados y puede incluir archivos existentes adicionales necesarios para la revisión. El programa comprueba las precondiciones de todos los destinos, candidatos y artefactos no modificados antes de la primera sustitución.

## Recursos y presupuesto

Por defecto: 24 archivos por lista de preflight, 512 KiB por archivo, 2 MiB agregados por lista, 8 segundos de aplicación y 16 MiB de E/S lógica acumulada por invocación. Cada cambio aporta destino y candidato a la lista, por lo que seis cambios consumen doce entradas. `init --budget ruta.json` permite reducir estos valores; los máximos absolutos son 100 entradas, 2 MiB por archivo, 8 MiB por lista, 60 segundos y 64 MiB de E/S lógica. Los campos son `max_files`, `max_file_bytes`, `max_total_bytes`, `max_apply_seconds`, `max_io_bytes`. Las entradas JSON tienen un máximo independiente de 256 KiB y la salida de consola de 64 KiB; un resultado mayor se conserva en el estado local y se devuelve un aviso compacto.

Se trabaja secuencialmente. Los hashes leen bloques de 64 KiB, sólo se respaldan destinos que realmente cambian y no hay búsquedas recursivas, watchers, bundlers ni bucles de espera. `max_total_bytes` acota cada lista de archivos. Independientemente, `max_io_bytes` acumula bytes lógicos de lecturas JSON, hashes, candidatos, respaldos, configuración, locks y escrituras del journal. Antes de mutar se exige margen para una estimación conservadora de todas las copias y snapshots restantes; cada lectura y escritura sigue sometida al límite duro. La salida incluye los contadores reales. Una interrupción de E/S nunca devuelve éxito: el journal preparado y el hash del destino permiten la recuperación. Los bytes lógicos **no equivalen a E/S física del HDD**: caché, metadatos del sistema y otras aplicaciones quedan fuera de esta medida.

El límite temporal detiene el trabajo entre operaciones; Python no puede interrumpir de manera segura una escritura que el sistema operativo mantiene bloqueada. No debe presentarse como garantía de latencia absoluta del HDD.

Antes de aplicar se exige una observación reciente, con zona horaria y antigüedad máxima de treinta minutos. Presión o estado desconocido del disco/RAM bloquean la aplicación. No se interpreta una lectura actual de RAM como prueba histórica de desbordamiento de memoria.

```json
{
  "observed_at":"2026-10-21T15:07:46-07:00",
  "disk_pressure":"normal",
  "memory_pressure":"normal",
  "allow_local_small_job":true,
  "reason":"Paquete local de seis archivos menores de 70 KiB; observación actual sin presión",
  "public_requests_planned":0
}
```

La cuota Cloudflare se registra antes y después de cada tanda. Si el panel solicita acceso, debe quedar `unavailable` con el motivo. Ausencia de peticiones de esta prueba local no significa consumo global cero ni espacio, CPU o solicitudes públicas libres conocidos. El harness no consulta Cloudflare ni permite usar este flujo para pruebas públicas.

## Validación y revisiones independientes

`verify` comprueba un recibo de resultados producidos mediante pruebas o inspecciones reales. No ejecuta esas pruebas ni crea resultados. Cada observación incluye denominador, clase de evidencia y archivo de evidencia con SHA. Todas las métricas declaradas deben aparecer exactamente una vez.

```json
{
  "actor":"/root",
  "revision_sha256":"SHA_DE_PACKET",
  "public_requests_executed":0,
  "quota":{
    "before":{"status":"unavailable","reason":"El panel Cloudflare solicita sesión"},
    "after":{"status":"unavailable","reason":"Prueba local sin peticiones públicas; cuota global no observada"}
  },
  "results":[
    {"id":"C1-CASOS","value":3,"denominator":3,"kind":"expert_task","evidence":[{"path":"evidence/teacher-check.json","sha256":"SHA_REAL"}]}
  ]
}
```

Después de verificar se obtiene otro `packet`: su `review_contract.verification_sha256` liga las revisiones al recibo actual. El profesor y el crítico inspeccionan los mismos artefactos y métricas. El implementador puede registrar sus recibos, pero no inventar sus decisiones ni escribir una autoevaluación como si procediera de otro agente.

```json
{
  "actor":"/root/profesor_contraste",
  "revision_sha256":"SHA_DE_PACKET",
  "verification_sha256":"SHA_DE_VERIFICATION",
  "verdict":"accept",
  "limitations":"Inspección experta de datos sintéticos; no prueba con docentes o alumnos reales",
  "findings":[{"id":"DENSIDAD","status":"open","severity":"nonblocking","reason":"Probar carga visual en C2"}],
  "disagreements":[{"id":"D1","position":"Mantener tabla detallada junto al resumen","reason":"Permite auditar el denominador"}],
  "evidence":[{"path":"evidence/teacher-check.json","sha256":"SHA_REAL"}]
}
```

`verdict` admite `accept` o `revise`. Las identidades deben ser diferentes entre implementador, profesor y crítico. Una aceptación no prevalece sobre un hallazgo abierto `blocker`. Los desacuerdos no bloqueantes se conservan literalmente y no se exige consenso. Una revisión ligada a otra versión, evidencia modificada, métrica insuficiente o revisión pendiente impide cerrar.

`close` produce `closeout.json` con límites y desacuerdos. No empieza C2 ni publica. Los hashes comprueban integridad de los bytes declarados; no demuestran honestidad de la revisión, eficacia educativa, comprensión infantil ni facilidad de uso real. Una prueba sintética o una revisión experta nunca se renombra como resultado de usuarios humanos.

## Recuperación y siguientes prompts

Cada iteración conserva plan, journal, originales, revisión aplicada, métricas y recibos. Se escribe un respaldo antes de cada sustitución de archivo existente y se verifica su SHA al reanudar. Un archivo temporal se reemplaza atómicamente; no hay transacción global de todos los archivos. Si se interrumpe entre dos archivos, se conserva el estado parcial y se reejecuta `apply` sobre el mismo plan tras observar recursos. Si ya están los bytes del candidato, no se duplica el respaldo ni se vuelve a sustituir. Una versión concurrente inesperada bloquea la operación; nunca se restaura automáticamente sobre cambios ajenos.

La exclusión de escritores usa `.writer.lock`. Tras un cierre abrupto puede persistir: inspeccionar el PID y confirmar que ya no opera antes de retirarlo manualmente. No hay borrado automático de locks por antigüedad. La recuperación no promete revertir toda la tanda, sino identificar y terminar de forma verificable las sustituciones previstas.

El lock coordina las invocaciones del harness, no a todos los editores del equipo. La comprobación SHA inmediatamente anterior a `os.replace` reduce el riesgo de sobrescribir una edición concurrente, pero no proporciona exclusión transaccional frente a un proceso ajeno entre esas dos operaciones. Durante la breve aplicación debe mantenerse un único propietario de los destinos.

Si el crítico detecta una mejora aplicable, se prepara un nuevo candidato y un nuevo `plan` con todas las precondiciones actuales. Cada hallazgo abierto previo debe reaparecer, aplicado con nueva evidencia o diferido explícitamente. La versión previa permanece disponible. Un hallazgo diferido conserva motivo; un bloqueo no se declara resuelto mediante cambio de etiqueta: los dos revisores deben evaluar el nuevo plan y sus efectos. Cambiar métricas exige una nueva iteración y explicitar el cambio, nunca reescribir el recibo anterior para que pase.

Las pruebas del harness emplean `tempfile` y archivos diminutos. Se ejecutan sólo después de revisar presión del equipo y registrar disponibilidad de cuota:

```powershell
python tests/test_improvement_harness.py --report laboratorio/ejemplo/harness-tests.json
```

Esta tanda comprueba sustitución real, respaldo, reentrada, interrupción tras reemplazo, derivas, límites, rutas/enlaces, recursos desconocidos, independencia de revisores, disensos y bloqueos de cierre. No arranca el juego, no accede a la base de datos y no sustituye la revisión del prototipo docente.

## Perfil local de ejecución C2

El perfil por defecto sigue siendo `c1` y excluye `web`, `server` y `cloudflare`. Para la autorización explícita de C2 se crea otra campaña con `init --profile runtime-local --authorization "Integración local C2 autorizada por el usuario"`, declarando cada destino exacto mediante `--allow`. No se reutiliza ni amplía la campaña C1. Sólo se admiten archivos concretos de web, server, tests y docs; en Cloudflare únicamente `cloudflare/worker.mjs`. Se rechazan directorios, configuración de despliegue, migraciones y dependencias. Las restricciones de credenciales, reglas, enlaces y autorreemplazo permanecen vigentes. El operador conserva la capacidad del sistema de archivos: este control delimita el harness y no es un aislamiento del sistema operativo.

La extensión de este perfil se revisa por separado y sus pruebas no pasan por un plan capaz de modificarse a sí mismo. La campaña registra la autorización, los destinos exactos, SHA previo/candidato, respaldo por archivo, recursos antes de aplicar, métricas y dos revisiones independientes. No ejecuta pruebas, publica, despliega ni abre el siguiente ciclo por iniciativa propia. Las pruebas se invocan expresamente y de modo secuencial.
