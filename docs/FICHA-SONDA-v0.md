# Ficha de la sonda de seguimiento · borrador 0

Estado: **propuesta para decisión del autor**. Nada de esto está construido. La sonda no se programa hasta que la ficha quede cerrada, porque de ella depende qué registra el juego y qué se exporta. Recoge las observaciones de la auditoría externa del 11 de diciembre de 2026 (`AUDITORIA-20261211-RESPUESTA.md`).

Las cinco decisiones que necesita el autor están al final.

## 1. Qué mide y para qué

Una medida breve y repetida, comparable de una semana a otra, del manejo del número que el programa de primer grado pide: contar, sucesión, comparación, composición con grupos de diez y complementos. Sirve para ver la trayectoria de cada niña o niño en un estudio de caso único con pocos participantes.

No es un juego ni una práctica: no adapta la dificultad, no da pistas, no muestra la solución y no compite con nadie. Tampoco es un diagnóstico ni una calificación.

## 2. Tres variables que no se mezclan

- **Grado escolar** del participante (1.º, 2.º, 3.º…): lo anota la docente por número de lista.
- **Nivel de la sonda** (N1 hasta 10, N2 hasta 20, N3 hasta 50, N4 hasta 100): decisión didáctica del programa, no nomenclatura de la SEP.
- **Contenido curricular**: en esta versión, sólo estudio del número de primer grado.

Una niña de tercero puede trabajar la sonda N2. En el análisis sigue siendo de tercero.

## 3. Forma: fija y sin reloj a la vista (propuesta)

La medición curricular clásica cuenta aciertos en un tiempo fijo. Aquí se propone lo contrario, por dos razones: el autor objetó el límite de tiempo para esta población, y una cuenta regresiva visible mide también la tolerancia a la presión.

- Cada forma tiene **24 reactivos**, siempre con la misma composición.
- No hay cuenta regresiva ni rivales. El juego mide en segundo plano el tiempo hasta la primera respuesta de cada reactivo.
- Se obtiene así precisión y ritmo con el mismo contenido cada semana, sin que el niño vea un reloj.

Duración esperada: de 3 a 8 minutos. Es una estimación sin datos; se revisará con el ensayo simulado de C29 y con las primeras aplicaciones reales.

## 4. Matriz de reactivos

Cantidades fijas por habilidad en cada forma. La posición de cada tipo también es fija (se intercalan en el mismo orden en todas las formas).

| Habilidad | N1 (hasta 10) | N2 (hasta 20) | N3 (hasta 50) | N4 (hasta 100) |
|---|---|---|---|---|
| Contar una colección | 6 | 4 | — | — |
| Qué número sigue (de 1 en 1) | 4 | 3 | 3, uno con cambio de decena | 3, uno con cambio de decena |
| Qué número va antes (de 1 en 1) | 4 | 3 | 3, uno con cambio de decena | 3, uno con cambio de decena |
| Sucesión de 2, 5 o 10 | — | 2 | 3 | 4 |
| Mayor | 3 | 3 | 3 | 3, uno con cifras invertidas |
| Menor | 3 | 3 | 3 | 3, uno con cifras invertidas |
| Formar con grupos de diez | — | 3 | 5 | 4 |
| Completar (a 5, a 10, a la decena) | 4 | 3 | 4 | 4 |
| **Total** | **24** | **24** | **24** | **24** |

Contar colecciones de más de 20 objetos no entra en esta versión: en pantalla chica no se puede presentar bien. Queda como tarea mediada por la docente (ver 10).

## 5. Formas paralelas

Cada semana se genera una forma con una semilla (nivel, semana). Reglas: misma matriz, sin reactivos repetidos dentro de la forma y sin repetir el reactivo de la misma posición de la semana anterior.

La equivalencia entre formas es un supuesto de construcción, no un resultado. Se comprobará con el ensayo simulado y, en el piloto, comparando formas aplicadas en la misma semana a niños distintos.

## 6. Modalidad de respuesta (propuesta)

- **Respuesta escrita con teclado numérico en pantalla**, salvo en mayor y menor, donde se toca uno de los números mostrados.
- Con cuatro opciones, quien responde al azar acierta uno de cada cuatro; escribir el número elimina ese ruido y acerca la versión de pantalla a la de papel.
- La sonda en papel usa la misma matriz y respuesta escrita. Pantalla y papel **no** se tratan como equivalentes: cada serie usa una sola modalidad y se registra cuál.

## 7. Apoyos e instrucciones

- Permitido: el botón Escuchar o la lectura en voz alta por la docente. Se registra cuál se usó.
- No permitido: pistas, solución, ayuda de otra persona, objetos para contar.
- Antes de la primera forma hay tres reactivos de ensayo que no cuentan.
- Durante la forma no se indica acierto o error; cada respuesta se confirma con un «Guardado» neutro. Así una medición no entrena para el reactivo siguiente.
- Al terminar, el niño ve que terminó y cuántos respondió. Los resultados los ve la docente.

## 8. Interrupciones y abandono

- Si la pantalla se oculta o pasan más de 60 segundos en un reactivo, ese reactivo se marca como interrumpido: cuenta para precisión, no para ritmo.
- Una forma con más de tres reactivos interrumpidos se marca como interrumpida.
- Una forma con menos de 20 respuestas queda como incompleta: se guarda, se exporta y no entra en la serie semanal.
- Una sonda por semana y por participante. Si se repite, la segunda queda marcada como repetición.

## 9. Puntuación

Tres resultados, cada uno con nombre e identificador propios, para no confundirlos con los indicadores del juego:

| Identificador | Definición |
|---|---|
| `sonda.aciertos.v1` | Reactivos con la primera respuesta correcta (0 a 24) |
| `sonda.ritmo.v1` | Aciertos a la primera, divididos entre los minutos sumados hasta la primera respuesta de todos los reactivos no interrumpidos, incluidos los errores |
| `sonda.perfil.v1` | Aciertos por habilidad (las filas de la matriz) |

El resultado principal para la gráfica semanal es `sonda.aciertos.v1`; el ritmo se reporta aparte. Los 4 aciertos por minuto del proyecto no se usan aquí.

## 10. Lo que la sonda no cubre

Sucesión oral hasta 120, conteo de colecciones grandes y explicación de estrategias. Se propone una **rúbrica breve para la docente** (tres renglones, una vez por semana), que se captura junto al número de lista y se exporta en una tabla separada. Es opcional y no se suma a la puntuación.

## 11. Colocación (provisional)

En la semana 0 cada participante responde N1; si acierta 20 o más de 24, responde N2, y así sucesivamente. Su nivel de seguimiento es el primero en el que queda por debajo de 20, y no cambia durante la serie. Además, al inicio y al final de la serie se aplica la forma que corresponde a su grado.

El corte de 20 de 24 no tiene respaldo empírico. Se revisará buscando efecto de suelo (muchos ceros) y de techo (muchos 24) en el ensayo simulado y en las primeras aplicaciones.

## 12. Registro, versión y exportación

- Cada forma lleva: versión de la matriz (`sonda-numero-1`), nivel, semilla, modalidad, apoyo usado, fecha, estado (completa, incompleta, interrumpida, repetición) y versión del juego.
- Cada reactivo lleva: posición, habilidad, números, respuesta escrita, acierto, tiempo hasta la primera respuesta e interrupción.
- Un cambio en la matriz o en las reglas crea otra versión; las series de versiones distintas no se unen.
- Se exporta sólo para los números con autorización y asentimiento, igual que el resto de la capa de investigación.

## 13. Límites del análisis

Muchas respuestas por niño mejoran la resolución de cada trayectoria; no convierten a seis niños en una muestra grande. El análisis respeta caso, fase y dependencia temporal. Si se usa línea base múltiple, el escalonamiento entre casos se define antes de empezar y se contrasta con el manual vigente de What Works Clearinghouse.

## Decisiones que necesita el autor

1. **Forma fija sin reloj a la vista** (propuesta) o tiempo fijo con cuenta regresiva de dos minutos.
2. **Respuesta escrita con teclado en pantalla** (propuesta) o cuatro opciones, como en la práctica.
3. **Sin indicar acierto o error durante la forma** (propuesta) o con corrección inmediata.
4. **Colocación por 20 de 24** (provisional) u otra regla.
5. **Rúbrica oral de la docente**: incluirla desde C27 o dejarla para después.
