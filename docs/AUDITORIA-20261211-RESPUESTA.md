# Respuesta a la auditoría externa del 11 de diciembre de 2026

La auditoría (Astra, sobre el commit `1c3dcf2`, web 0.29.0) está en la carpeta local del autor `Auditoria-Sendero-Fable-20261211`. Se revisaron sus cuatro informes (`OBSERVACIONES-PARA-FABLE.txt`, `INFORME.html`, `comprobaciones.json`, `matriz-curricular.csv`) y la captura de la página 46 del Programa Sintético de la Fase 3. Cada observación se contrastó con el código. Este documento registra qué se verificó, qué se corrigió en la web 0.29.1 y qué queda para los ciclos siguientes.

## Estado vigente

- Publicado: web 0.29.1, con las correcciones de esta respuesta; el autor autorizó la fusión el 11 de diciembre. La 0.29.0 (C26) quedó en `1c3dcf2`.
- Lo que falta está en `PENDIENTES.md`.
- La sonda no existe todavía en el juego. Su especificación está abierta (ver «Sonda»).

## Observaciones

| | Observación | Verificación | Resultado |
|---|---|---|---|
| O01 | El audio lee las opciones de comparar de menor a mayor | Cierta. `basesSpeech` ordenaba las opciones; la respuesta era siempre la primera o la última que se oía | **Corregida en 0.29.1**: se leen en el orden en que se ven. Prueba nueva sobre el canal de audio |
| O02 | El CSV de investigación excluye el camino de números | Cierta. La exportación pasaba por el resumen docente de operaciones, que sólo admite cinco | **Corregida en 0.29.1**: la exportación lee las partidas completas. Esquema `sendero.research-csv.v2` |
| O03 | Conviven tasas distintas con el mismo nombre | Cierta. `fluency.js` divide aciertos entre el tiempo total hasta la primera respuesta; el resumen docente usa la mediana de los aciertos | Aceptada. La exportación entrega ahora los datos crudos. Falta nombrar cada indicador en pantalla (C28) |
| O04 | El umbral de 4 aciertos por minuto no está validado | Cierta. Es la línea base que fijó el autor para el nivel más básico; no es norma de la SEP | Aceptada. Sigue como parámetro provisional; no se usará como regla de colocación sin justificarlo por instrumento |
| O05 | Cobertura parcial del camino | Cierta. Contar sólo aparece en los niveles 1 y 2 (hasta 20); no hay producción oral ni sucesión hasta 120 | Aceptada. Documentada en `C26-BASES-Y-VINCULOS.md`. Ampliación pendiente |
| O06 | El camino hereda una presentación de rapidez | Parcialmente cierta. Durante el reto, el indicador está oculto por la hoja de estilos del modo tranquilo. Al terminar y en «Mi progreso» sí aparecía la tabla de rapidez | **Corregida en 0.29.1**: el camino no muestra rapidez en ninguna pantalla |
| O07 | Las hojas son reproducibles, no formas paralelas | Cierta. La composición por tipo varía entre folios | Aceptada. Las hojas son de práctica. La sonda en papel necesita una tabla de especificaciones fija |
| O08 | Variar el número no evita aprender el formato | Razonable; no es verificable con código | Aceptada como criterio de diseño para ampliar el camino |
| O09 | El historial no garantiza identidad; la consulta trae 400 vínculos | Cierta. `LIMIT 400` ordenado del más antiguo al más reciente; sin intervalos de validez por partida | Pendiente para C27, junto con la tarjeta personal. No hay pérdida observada |
| O10 | Accesibilidad y voz sin conexión no están probadas | Cierta | Pendiente. Se probará en teléfono al cerrar C29; el reto de contar necesita una alternativa navegable |
| O11 | Pruebas en verde no son validación pedagógica | Cierta | Aceptada. Las afirmaciones de TRL irán con una matriz de evidencias |
| O12 | Documentos desfasados | Cierta en `main`; el documento de C26 se actualizó después en la rama de trabajo | Corregida en la rama; entra a `main` con la siguiente publicación |

## Corrección curricular

La auditoría cotejó visualmente las columnas del Programa Sintético de la Fase 3 (ediciones 2024 y 2025). Se confirmó aquí con la captura de la página 46: la multiplicación y los repartos están en la columna de segundo grado; la celda de primero está vacía. La atribución anterior de la multiplicación a primer grado, hecha con una lectura parcial del documento, era incorrecta.

Primer grado, según ese cotejo: sucesión oral hasta 120; colecciones y representaciones hasta 100; regularidades numéricas; suma y resta en situaciones con hasta dos dígitos, sin algoritmo convencional; cálculo mental con números de una cifra, explicando estrategias. Además: cuerpos, figuras, longitudes y masas, tiempo y registro de datos, que Sendero no cubre.

Los niveles 10, 20, 50 y 100 del camino son una decisión didáctica del programa, no una nomenclatura oficial.

## Sonda

La auditoría reconstruye bien la secuencia: primero se propuso una sonda de 60 segundos con dificultad por grado; el autor objetó las tres cifras bajo reloj; se propuso entonces colocación por desempeño y dos minutos; después el autor decidió empezar por primer grado. No existe una decisión de tener dos sondas, una por grado.

Queda sustituido el párrafo A6 de `PLAN-INTEGRADO-C26-C29.md` (60 segundos, dificultad fija por grado). Lo vigente es que la sonda se define con una ficha antes de construirse: constructo, población, matriz de reactivos con cantidades fijas por habilidad, modalidad de respuesta, apoyos permitidos, duración por bloque, reglas de interrupción, fórmula de puntuación, regla de colocación, equivalencia de formas, versión y exportación. Dos minutos es una propuesta para pilotear, no un valor validado. El grado escolar del participante, el nivel de dificultad y el contenido curricular son tres variables distintas y se registran por separado.

## Exportación para investigación, esquema v2

Un renglón por reto respondido, de todos los caminos. Columnas: `codigo`, `fecha`, `fuente` (practica, escrita, carrera, rapido), `operacion`, `tipo` (tipo de reto en bases o familia en razonamiento), `reactivo` (identificador del banco), `nivel`, `a`, `b`, `correcto_primer_intento`, `intentos`, `ayuda`, `solucion_vista`, `tiempo_ms` (regla anterior: sólo aciertos a la primera sin pista ni interrupción), `primera_respuesta_ms` (dato crudo, también en errores), `interrumpido`, `version`.

Sigue sin nombres, sin perfiles, sin hora exacta y sin notas. Las partidas abandonadas todavía no llegan a la docente, así que tampoco se exportan (C27).
