# Contrato de tareas y prototipo docente C1

Estado: candidata C1, datos sintéticos. No modifica el juego publicado, sus cuentas ni su API. El catálogo `assignment-v1.json` enumera los campos únicos del contrato con su decisión, regla y contraejemplo. El validador ejecutable está en `prototypes/c1-teacher/model.js`; el catálogo es una especificación semántica, no un JSON Schema.

## Problema y alcance

La implementación examinada entrega `trail` al comenzar una tarea. El intento pierde el identificador de la asignación: dos encargos de multiplicación no pueden atribuirse con suficiente precisión. C1 propone separar identidad de tarea, versión inmutable, contenido y criterio de finalización. C2 deberá propagar y persistir esta referencia en el producto, con migración compatible; C1 no acredita que esa integración ya exista.

La maqueta responde tres preguntas: qué se asignó a quién (Q1); qué cierres y recepciones constan y desde qué perspectiva (Q2); qué evidencia merece revisión y qué no se puede inferir (Q3). No intenta resolver validez psicométrica, diagnóstico automático, autenticación ni evaluación de aprendizaje.

## Semántica y límites

Una tarea se identifica por `id` y `version`. Cada versión fija destinatarios, contenido y criterio de cierre. Editar cualquier condición o destinatario genera otra versión; se conserva la anterior para interpretar intentos. El título es una etiqueta, `trail` es una ruta, y ninguno sustituye esa identidad. Cada intento referencia la versión exacta. Un reintento genera otro identificador; un reenvío conserva el mismo identificador. Un payload idéntico se deduplica al recibirlo; uno contradictorio debe rechazarse como conflicto. El fixture es una vista canónica sin duplicados, no una implementación de recepción ni un mecanismo que impida alterar archivos históricos.

Completar significa responder ocho ítems distintos, independientemente de los aciertos. No se exige velocidad ni porcentaje mínimo. El registro por ítem conserva secuencias de error, ayuda y acierto: primer acierto sin ayuda y acierto final son medidas diferentes. Un ítem termina con respuesta; no se admiten acciones posteriores a un acierto terminal. En este subconjunto C1 la interacción es selección, sin cronómetro, con tabla fija y sin adaptación. Ampliar esas condiciones requiere versionar el contenido y, cuando proceda, ampliar el contrato.

El acuse reutiliza los nombres `classId`, `profile`, `accepted` y `receivedAt` del protocolo de aula actual. Confirma recepción técnica; no significa lectura del profesor ni aprendizaje. El perfil no verifica una identidad humana. Los tiempos de inicio/cierre provienen del cliente; recepción proviene del servidor. El desfase entre relojes impide restarlos como si midieran la misma duración. Todos los valores visibles son sintéticos; la visualización utiliza UTC−7.

La vista docente muestra exclusivamente intentos con acuse. No puede conocer un cierre que nunca llegó del dispositivo. «Sin informe recibido» no significa «no comenzó», «abandonó», «fracasó» ni cero de calificación. La vista de dispositivos es una simulación didáctica que permite examinar esa diferencia; no constituye una capacidad remota actual.

## Casos y denominadores

Las tareas A (tabla del 2) y B (tabla del 5) comparten `multi`. Ambas tienen destinatarios 000101–000104. En A, 000101 tiene un intento recibido y un segundo cerrado sólo localmente; 000102 tiene cierre local sin acuse; 000103 tiene inicio sin cierre; 000104 no tiene evidencia en la muestra. En B, 000101 no tiene evidencia, 000102 y 000103 tienen informes recibidos y 000104 tiene cierre local. El docente conoce 1/4 perfiles en A y 2/4 en B, con tres intentos recibidos. La pareja perfil–versión de tarea define ocho oportunidades de recepción; 3/8 no es una tasa de éxito académico.

El paquete inmutable `multiply-fixed-table@1` define `item-n` como la multiplicación `tabla × n`. El prototipo muestra esa expresión junto a la secuencia; permite señalar el estímulo concreto y pedir una explicación al alumno. C1 admite únicamente este paquete/version de contenido; otros requieren implementar su resolución antes de validarlos. Las secuencias no conservan la alternativa incorrecta elegida y no identifican por sí solas el origen conceptual de un error, comprensión, motivación o transferencia. El prototipo separa hechos y preguntas sugeridas. No añade etiquetas conceptuales cuya suma pudiera duplicar los totales.

## Criterios de aceptación registrados antes de la comprobación

Tres preguntas representables de tres, verificadas contra respuestas concretas del fixture y la interfaz; 100% de rutas de campo únicas justificadas mediante decisión, regla y contraejemplo; tres hipótesis estructurales resueltas (identidad, cierre/recepción y evidencia/inferencia). Estas cifras miden suficiencia de representación en una revisión sintética: no éxito de docentes reales ni calidad pedagógica validada. El número de campo se calcula desde el catálogo, no contando repetidamente filas de alumnos.

La aceptación exige además conservar el informe anterior cuando existe un reintento local, rechazar acuses ajenos, versiones inexistentes, ítems repetidos y cierre incompleto; permitir cierre con errores y desfase entre reloj de cliente y servidor; impedir que la perspectiva docente exponga el intento local pendiente. Profesor y crítico revisan de forma separada. Un desacuerdo sobre qué profundizar se conserva; un fallo que invalida la interpretación bloquea el cierre de C1.

## Recursos y continuidad

Archivos pequeños, sin dependencias nuevas ni compilación. La página carga únicamente sus recursos locales, sin servicios externos, temporizadores o escrituras de navegador. Pruebas dirigidas una vez por revisión material. El harness local aplica sólo los destinos explícitos, conserva precondiciones y respaldo de lo modificado y exige evidencia y ambas revisiones. No es un proceso residente ni un disparador automático del escritorio: las instrucciones del proyecto lo incorporan al cierre de las intervenciones. La cuota Cloudflare se consulta y registra antes/después; si no hay acceso, sólo se continúa con pruebas locales y se marca desconocida, nunca cero global.
