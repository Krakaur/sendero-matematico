# C23 · Auditoría del razonamiento matemático

10 de diciembre de 2026. Revisión solicitada por el autor: comprobar si los planteamientos siguen implementados, verificar su lógica, buscar *non sequiturs*, contrastar su clasificación y su ajuste a la Nueva Escuela Mexicana (NEM) y proponer mejoras. Decisiones del autor: [bitácora](BITACORA-AUTORIA.md), entrada C23.

## 1. Qué se revisó y cómo

| Componente | Tamaño | Cómo llega al niño |
|---|---|---|
| Banco de situaciones (`bank-data.js`, `bank-extra.js`) | 6 630 enunciados, 148 plantillas, 21 familias, 4 niveles | Explorar → «Razonamiento» → catálogo de talleres → «Abrir el banco de situaciones» (8 retos por sesión; el 8.º, de un conjunto reservado) |
| Paquetes fijos C8 (`reasoning-c8.js`) | 6 paquetes de 4 retos (dos pasos, dato faltante) | Solo como tarea asignada por el docente |
| Paquetes fijos C9 (`reasoning-c9.js`) | 48 retos en 6 familias | Solo como tarea asignada por el docente |
| Talleres (`workshop.js`) | 8 proyectos × 8 retos | Explorar → «Razonamiento» o catálogo de talleres |
| Misión de paquetes (`mission-packets.js`) | 4 retos por misión, 3 niveles | Catálogo de talleres |

Método:

1. Comprobación automática de los 6 630 enunciados: opciones válidas, respuesta incluida, aritmética de la explicación, concordancia gramatical, repeticiones entre práctica y reserva.
2. Lectura completa de un ejemplo de cada una de las 148 plantillas, de los 48 retos C9 y de los 8 talleres en dos niveles.
3. Estadística por generador: 200 semillas por taller y nivel, y 720 rondas de la misión.
4. Recorrido real del banco en el navegador, de principio a fin, en escritorio y teléfono.
5. Contraste con los cuadernos de apoyo curricular de la SEP 2025 (*Desarrollo de habilidades. Matemáticas. Fase 4*) y con los programas sintéticos 2025 ya citados en `BANCO-Y-APRENDIZAJE.md`.

## 2. Estado de implementación

- **El banco sigue funcionando.** Se jugaron sesiones completas de 8 retos hasta la pantalla final, sin errores, en escritorio y teléfono.
- **Pero está escondido.** El niño no ve un «juego de razonamiento». Ve los talleres, y el banco aparece como una sección inferior del catálogo.
- **Su pantalla no recibió el rediseño C22.** Muestra etiquetas internas («Relacionar cantidades») y una nota para adultos.
- **Los paquetes C8 y C9 solo existen como tareas del docente.** Los C9 son los de mejor calidad, pero ningún niño los ve en juego libre.
- **Regresión corregida en este ciclo.** En las pantallas de resultados, la barra de acción fija (C21) quedaba encima de la barra de navegación inferior. Ahora queda por encima de ella.

## 3. Lo que está bien

- **Aritmética sin errores.** Ninguno de los 6 630 enunciados tiene una respuesta o explicación aritmética equivocada.
- **Opciones válidas.** Todos tienen 4 opciones distintas que incluyen la respuesta. No hay enunciados repetidos entre práctica y reserva.
- **Variedad de tipos.** Las familias aditivas cubren los tipos de problema que nombra la SEP: agregar, juntar, quitar, completar, comparar e igualar.
- **Paquetes C9 de buena factura:**
  - estado inicial desconocido;
  - distractores diagnósticos (la suma como error en un problema de diferencia);
  - contraste área–perímetro y problemas inversos;
  - «los datos no determinan un total único», con alternativas plausibles;
  - contraste entre relación proporcional y relación con parte fija.
- **Misión de paquetes coherente.** Las 720 rondas verificadas responden correctamente a lo que pregunta cada historia: solo completos, todos guardados, o lo que sobra.

## 4. Hallazgos

### 4.1 Defectos de validez: el reto se puede resolver sin razonar

| # | Dónde | Hallazgo | Alcance |
|---|---|---|---|
| V1 | Dato faltante | Siempre la misma respuesta («La cantidad en cada grupo») y los mismos tres distractores absurdos («El color de los objetos», «El nombre de quien cuenta», «La hora…»). Tras verlo una vez, se responde sin leer. | 280 de 280 |
| V2 | Dos pasos | Lo que se quita siempre es igual al número de grupos («6 cajas con 6 lápices… prestamos 6»). Crea un atajo y una lectura ambigua («cada caja pierde uno»). | 320 de 320 |
| V3 | Comparar números (ext. 0.4.0) | Las opciones no incluyen la otra cantidad comparada («¿cuál es menor, 21 o 30?», opciones 20/21/22/31). Basta reconocer el número del texto. | 76 de 80 |
| V4 | Talleres, paso «explica» | La explicación correcta se delata por su forma: es siempre la más larga en Reparto, Fracciones y Datos, y la única con números en Datos, Patrones y Planificación. La evidencia «explicación elegida» que recibe el docente pierde valor. | 800 de 800 por taller |
| V5 | Talleres | Una sola plantilla de consigna por taller; Datos pide siempre «Manzanas y Peras». Los niveles 1 y 4 apenas difieren (vivero de 2–4 a 2–7 por lado). | 8 talleres |
| V6 | Patrones | Todas las sucesiones empiezan en el salto (3, 6, 9…) y son crecientes. No hay sucesiones con desfase, decrecientes ni multiplicativas en el banco. | 312 de 312 |
| V7 | Distractores aditivos | Casi nunca incluyen el error típico de operar al revés: reunir 29/288, quitar 16/288, comparar 19/448. Abundan opciones como «0» sin relación con ningún error. El docente no puede diagnosticar. | familias aditivas |

### 4.2 *Non sequiturs* e incoherencias

| Ejemplo | Problema | Casos |
|---|---|---|
| «Colocan otros 4. ¿Cuántos libros **quedan** en la repisa?» | «Quedan» sugiere quitar en un problema de agregar | 36 |
| «En la primera **parada** caminamos 4 metros» | No se camina durante una parada | 36 |
| «¿Cuántos litros **separan** las dos cantidades?» | Giro forzado; se pregunta por una diferencia | 56 |
| «Guardamos **una de 3 partes iguales**» | Familia «fracción» sin la palabra tercio ni la notación 1/3 | 320 |
| «En un álbum de 40 estampas **completas** una de 4 partes iguales. ¿Cuántas estampas **colocaste**?» | Sintaxis rota y cambio de persona | 40 |
| «Mide 5 metros de **largo** y 10 de **ancho**» | El largo menor que el ancho | 22 |
| «Mantel rectangular de lados 10 y 10 **metros**» | Cuadrado de 10 m llamado rectangular, con la pista «dos lados largos y dos cortos» | 33–40 |
| «Una **cuerda** mide 3 **centímetros**» | Escala inverosímil | 41 |
| «La regla del sendero: 2, 3, 4» (taller) | Llama «regla» a la sucesión | taller |
| «18 medidas **iguales** de agua entre 3 jarras… ¿qué dato permitiría saber cuánto hay en cada jarra?» (C9) | «Iguales» puede leerse como si ya se dijera la respuesta | 1 |

### 4.3 Lengua y localización

- **Concordancia:**
  - «pasan **1 horas**» (72 casos);
  - «**1 semillas**», «**1 bolsas**» (35);
  - «**0 semillas** sueltas» (20; debería ser «ninguna semilla suelta»).
- **Estilo:** 60 enunciados empiezan con cifra («5 equipos reciben…»).
- **Signo decimal.** El banco usa coma («0,6 metros», 80 casos). El cuaderno de la SEP usa el punto: <cite index="139-6">escribe «0.8», «1.5 m» y «1.5 = 1.50 = 1.500», y solo señala que en algunos países se escribe con coma, como «0,5»</cite>.
- **Léxico:**
  - «tizas» (C9) → en México, «gises»;
  - «baldosas» (80) → «losetas» o «mosaicos».
- **Lenguaje incluyente.** «Un grupo de 5 niños» y similares (60) → «niñas y niños» o «estudiantes», sin exagerar.

### 4.4 Clasificación

| Familia actual | Lo que contiene en realidad | Propuesta con el vocabulario de la SEP |
|---|---|---|
| reunir | 108 de 288 son problemas de **agregar** (suben, ganas, colocan) | Separar **juntar** y **agregar** |
| quitar | 72 de 288 son de **parte-todo** («de 8 sillas, 5 ocupadas») | Separar **quitar** y **parte desconocida** |
| comparar | Incluye **igualar** («¿cuánto le falta para igualarla?») | Separar **comparar** e **igualar** |
| completar | Cambio desconocido | Correcto; agregar **cantidad inicial desconocida**, que hoy no existe (0 casos) |
| agrupar → dimensión «Dato desconocido» | División por agrupamiento | Moverla a **Grupos y reparto**, junto a reparto |
| fracción → «Partes iguales» | División partitiva sin lenguaje fraccionario | Reescribir como **fracción** con medios, tercios, cuartos y notación, o renombrarla «reparto en partes iguales» |
| «Medir y representar» | Mezcla tiempo, perímetro y área | Separar **tiempo** y **contorno y superficie**, como la SEP |
| Contexto (metadatos) | 895 enunciados tienen como contexto el nombre de su plantilla («area-3»); «huerta/huerto» duplicados; la extensión 0.4.0 asigna contextos en rotación (una caminata clasificada como «biblioteca») | Corregir los metadatos; no afecta al niño, sí a los informes |

### 4.5 Ajuste a la NEM (Fase 4, cuaderno SEP 2025)

El cuaderno organiza la fase en seis apartados: <cite index="139-1">Números (naturales, fraccionarios, decimales); Suma y resta como operaciones inversas; Multiplicación y división como operaciones inversas; Cuerpos y figuras geométricas; Medición (longitud, masa y capacidad, tiempo, contorno y superficie); y Organización e interpretación de datos</cite>.

| Apartado SEP | Qué pide | Qué hace Sendero | Ajuste |
|---|---|---|---|
| Suma y resta | <cite index="139-2">Agregar, juntar, igualar, quitar y completar, incluso cuando se desconoce la cantidad inicial</cite> | Todos salvo cantidad inicial desconocida (solo en C9 asignado) | Parcial |
| Multiplicación y división | <cite index="139-3">Cantidad que se repite, reparto equitativo, agrupamiento («cuántas veces cabe»), y el residuo como segundo resultado de la división</cite> | Banco: siempre divisiones exactas. La misión sí trabaja el residuo. | Parcial |
| Fracciones | <cite index="139-4">En 3.º medios, cuartos y octavos; en 4.º se añaden tercios, quintos, sextos, novenos y décimos, con tiras plegadas, figuras partidas y recta numérica</cite> | Banco: «una de N partes», sin vocabulario ni notación. Taller del picnic: notación 1/2, 2/8 sobre un pan. Extensión: equivalencias. | Débil en el banco |
| Tiempo | <cite index="140-1">Escala sexagesimal y lectura del reloj con notación como «6:45 a. m.»</cite>; <cite index="140-2">cuartos y medias horas, y calendarios</cite> | Solo horas enteras del mismo día (1 a 4 horas), sin minutos ni a. m./p. m. | Débil |
| Contorno y superficie | <cite index="140-3">Perímetro y área son independientes; comparar superficies antes de medirlas</cite>; <cite index="140-4">unidades no convencionales primero; retícula y geoplano</cite> | Banco: perímetro por suma de lados y área por filas × columnas. C9 y el taller del jardín distinguen ambas. | Parcial |
| Datos | <cite index="140-5">Una pregunta concreta e interesante; tablas de frecuencia y pictogramas con escala; la moda se identifica</cite>; <cite index="140-6">gráficas de barras con título y ejes</cite> | Banco: sumar dos categorías de una lista. Taller: barras y diferencia. | Débil |
| Números | Naturales, fracciones, decimales | Valor posicional y decimales (con coma) | Parcial |
| Cuerpos y figuras | — | Ausente | Ausente |

Fuente del contraste: SEP (2025), *Desarrollo de habilidades. Matemáticas. Primaria, Fase 4. Cuadernos de apoyo curricular para la práctica docente*, https://educacionbasica.sep.gob.mx/wp-content/uploads/2025/DGDC/CUADERNOS_WEB_20251124/WEB%20Mate%20Fase%204%20.pdf (pp. 16–31, 39–45, 55–73). Las paráfrasis de esta sección resumen ese documento.

## 5. Propuesta de mejora

Las versiones publicadas del banco son inmutables (`BANCO-Y-APRENDIZAJE.md`). Por eso las correcciones de contenido se harían en un **banco 0.5.0** que conserve los identificadores anteriores para leer informes viejos.

1. **Corregir los generadores defectuosos:**
   - dos pasos con cantidades independientes;
   - dato faltante con faltantes distintos (por grupo, número de grupos, total; «¿se puede saber?») y alternativas plausibles;
   - comparar números con las dos cantidades entre las opciones;
   - patrones con desfase, decrecientes y multiplicativos;
   - tiempo con minutos, medias horas, cuartos y a. m./p. m.;
   - perímetro con largo ≥ ancho y escalas verosímiles, y el contraste área–perímetro.
2. **Distractores diagnósticos** en todas las familias: operación inversa, uno de los datos, error de una unidad. Así el informe docente dice qué error se cometió, no solo que hubo error.
3. **Lengua:** concordancia de número, punto decimal, léxico de México, lenguaje incluyente y nada de enunciados que empiecen con cifra.
4. **Reclasificar con el vocabulario de la SEP** (sección 4.4) y corregir los metadatos de contexto.
5. **Cubrir los vacíos de la NEM:**
   - cantidad inicial desconocida;
   - división con residuo;
   - fracciones con medios, tercios, cuartos y la recta;
   - datos con tablas, pictogramas y moda.
   Integrar las familias C9 al juego libre.
6. **Talleres:**
   - varias consignas por proyecto;
   - explicaciones distractoras con la misma longitud y estructura que la correcta, también con números;
   - una progresión real entre niveles.
7. **Hacer visible el razonamiento:** entrada propia desde Explorar, el diseño de una pantalla de C22, botón 🔊 y sin etiquetas internas.
8. **Validación:** revisión independiente de al menos dos docentes de primaria antes de publicar el banco 0.5.0, y después el piloto.

## 6. Música en la sección de razonamiento (propuesta)

Música instrumental tranquila, sin letra, generada en el propio juego (sin archivos de terceros ni conexión), opcional y con volumen propio. Dos cautelas:

- debe bajar o pausarse cuando el niño pulsa 🔊, para no competir con la voz;
- no debe tener un pulso que sugiera prisa.

Es una hipótesis de diseño que convendría observar en el piloto: atracción, permanencia y molestia.
