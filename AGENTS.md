# Validación y consumo de Cloudflare

Antes y después de cada corrida de pruebas, incluida la verificación de un despliegue, consultar y registrar las cuotas disponibles de Cloudflare: solicitudes, CPU, almacenamiento y operaciones de D1. Seguir `docs/CONTROL-CUOTAS-PRUEBAS.md`. No interpretar indicadores retrasados o ausentes como consumo cero.

Priorizar pruebas locales y perfiles sintéticos sin aula vinculada. Mantener Workers Free y los límites internos del servicio. No activar productos o ampliaciones de pago. Las credenciales e invitaciones permanecen fuera del repositorio y de los informes públicos.

# Cierre de intervenciones y consumo local

Al cerrar una intervención de Sendero, registrar los hallazgos concretos, distinguir lo implementado de lo diferido y comprobar las métricas del ciclo autorizado. Usar `tools/improvement_harness.py` y `docs/HARNESS-MEJORA.md` para cambios admitidos por sus límites: plan previo, candidatos pequeños, precondiciones SHA, aplicación con respaldo de archivos existentes, evidencia dirigida, revisión docente y crítica independientes y cierre verificable. Conservar desacuerdos y sus razones. No iniciar otro ciclo por haber terminado el actual. Una consulta sin cambio autorizado se cierra con sus hallazgos, sin inventar una modificación.

El harness es una CLI invocada por el agente, no un servicio residente ni un hook que se ejecute automáticamente tras todos los mensajes. No modificar sus propias reglas, verificadores o permisos mediante un plan del mismo harness. Las mejoras de esta infraestructura requieren revisión independiente separada. No elevar su ámbito para forzar un cambio de producción o una publicación.

El usuario prioriza evitar saturación, especialmente de E/S de disco. Leer sólo rutas explícitas y archivos pequeños; no recorrer todo el repositorio o disco, no rehash de corpus completo, no instalar dependencias ni lanzar builds o watchers salvo necesidad demostrada y dentro del alcance. Aplicaciones y pruebas secuenciales, una tanda dirigida por versión material; no repetir una tanda que pasó sin cambio o duda nueva. Los agentes revisores usan las mismas evidencias, sin ejecutar copias de las pruebas. Sólo respaldar archivos modificados.

Antes de una tanda o aplicación, tomar una muestra ligera de disco y memoria, registrar hora y procedencia. Ante presión sostenida o desconocida, detener nuevas cargas; no interpretar una muestra puntual como diagnóstico histórico. Declarar presupuestos de archivos, bytes, tiempo y salida antes de actuar. Distinguir bytes lógicos contados por el harness de E/S física del sistema y consumo de otras aplicaciones. Un límite temporal entre operaciones no puede interrumpir una escritura bloqueada por el sistema operativo. Las pruebas omitidas por presupuesto o recursos quedan pendientes, nunca aprobadas.


# Recepción de señalamientos entre intervenciones

Al cerrar una intervención autorizada, el coordinador debe importar mediante `tools/feedback_intake.py` las observaciones finales disponibles del profesor, crítico y diseñador que hayan participado, con fuente y SHA, clase de evidencia, desacuerdos y resolución o aplazamiento. Documentar ausencias sin fabricar revisiones. Generar una propuesta enlazada cuando existan hallazgos accionables para la siguiente implementación; si no los hay, registrar el cierre sin una propuesta artificial. Actualizar el handoff del proyecto.

Importar no equivale a resolver ni autorizar. Una propuesta no ejecuta cambios: la implementación conserva el plan concreto, presupuesto, verificación y revisiones exigidos por el harness. Este paso no exige convocar nuevos agentes ni iniciar otro ciclo. La invocación es explícita, sin servicio residente ni tandas duplicadas.

# Decisiones del autor, recorridos completos y meta de laboratorio

Aplicar las decisiones vigentes del autor a los casos equivalentes y dejar constancia de la instrucción que las sustenta. La instrucción posterior y específica actualiza un calendario anterior. Antes de posponer una corrección, identificar la dependencia concreta y continuar las partes que ya se pueden ejecutar. Reservar las nuevas consultas al autor para decisiones sustantivas abiertas o cambios de alcance.

Definir el criterio de aceptación desde la tarea de las personas involucradas. Para una entrega escolar, seguir la misma tarea, versión y perfil desde su asignación hasta que la docente ve el resultado. Incluir guardado sin red, cierre y reapertura, envío, acuse del servidor y reintento sin duplicación. Para un objetivo de investigación, comprobar además la métrica y el dato que recibe quien investiga por el canal autorizado. Al cerrar, indicar la versión, el dispositivo, qué se observó y qué falta. Un archivo generado, un botón o un resultado unitario sólo acredita el paso observado.

La meta acordada es sustentar TRL 4 mediante validación de laboratorio, por componente y para los recorridos integrados que se declaren. Vincular las afirmaciones con versiones, condiciones reproducibles, resultados y límites. La preparación de esa evidencia y las correcciones técnicas pueden continuar durante el desarrollo. El piloto, el depósito con DOI y la transferencia conservan sus respectivos acuerdos e hitos.
