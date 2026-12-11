# Divulgación abierta, versiones lingüísticas y adaptación intercultural

Análisis para decidir prioridades. Las estimaciones de tiempo son del equipo (autor y asistente) y no están medidas.

## 1. Divulgación con repositorios y licencias

| Medio | Para qué | Nota |
|---|---|---|
| GitHub | Código, versiones y materiales fuente | Ya es público. El código tiene licencia MIT. |
| Zenodo | DOI permanente | La integración con GitHub archiva **sólo las versiones que se publican como release**. Así se cumple el criterio del autor de asignar DOI únicamente a avances sustanciales: se crea un release sólo en esos hitos. El primer depósito genera un DOI del concepto (todas las versiones) y uno de la versión. |
| Zenodo (registro aparte) | Hojas imprimibles, guía docente, banco de problemas en PDF | Cada material con su DOI y su licencia. |
| ResearchGate | Visibilidad entre colegas | Se enlaza el DOI de Zenodo. No conviene generar un segundo DOI en ResearchGate. |
| Repositorio Nacional (Secihti) | Datos de investigación anonimizados | Cuando exista un estudio con autorización. |

**Licencias propuestas.** El código conserva la MIT. Los contenidos (banco, textos, ilustraciones, música propia, hojas imprimibles) van con Creative Commons. Hay dos opciones:

- **CC BY 4.0:** máxima adopción, incluida la institucional, por ejemplo la SEP.
- **CC BY-SA 4.0:** obliga a que las adaptaciones, como las traducciones comunitarias, sigan abiertas.

Para un proyecto que aspira a versiones en lenguas indígenas hechas con comunidades, CC BY-SA protege mejor ese trabajo colectivo. CC BY facilita una transferencia institucional. La decisión es del autor.

**Primeros productos de divulgación** (costo bajo, impacto alto):

1. Hojas imprimibles generadas del banco 0.5.0, por grado y operación, con clave de respuestas. El banco ya está estructurado, así que el costo principal es el diseño de página.
2. Guía docente de una página: instalar, crear el grupo, jugar y leer resultados.
3. Paquete «Sendero sin dispositivo» para escuelas sin equipos: tarjetas y tableros de la Copa del río para jugar en papel.

## 2. Versiones lingüísticas: costo, impacto y relación con la NEM

**Requisito previo para cualquier lengua: la internacionalización.** Hoy los textos de la interfaz están escritos dentro de unos 70 archivos JS y HTML, sin catálogo. Antes de traducir hay que extraerlos a catálogos por lengua y adaptar varias cosas:

- formato de números (Chile y Brasil usan coma decimal; México, punto);
- signos de operación;
- selección de voz para 🔊;
- nombres y contextos de los problemas.

Ventaja estructural: el banco se genera desde 154 plantillas. Traducir y adaptar las plantillas produce los 2 760 problemas. Estimación: 1–2 ciclos, sin traducir nada todavía.

| Versión | Costo y dificultad | Impacto | Relación con la NEM |
|---|---|---|---|
| Español neutro para la comunidad latina en EE. UU. y para Chile | Bajo: vocabulario, moneda, nombres. Chile requiere coma decimal y alinear con sus Bases Curriculares | Medio–alto | No choca: es una adaptación. La versión mexicana sigue alineada a la NEM. |
| Bilingüe español–inglés (familias latinas en EE. UU.) | Medio: traducción con revisión nativa; conmutador de idioma | Alto: programas de doble lengua; compite con productos estadounidenses, pero ninguno parte del español | No choca. |
| Portugués (Brasil) | Medio: traducción y alineación con la BNCC | Alto en alcance; requiere un aliado brasileño para validación | Fuera de la NEM, pero suma al acceso universal al conocimiento. |
| Lenguas indígenas de México | Alto por lengua (detalle abajo) | Muy alto en pertinencia, sobre todo donde hay monolingüismo | **Coincide con la NEM:** la interculturalidad crítica es uno de sus ejes articuladores. |
| Quechua o aimara (niños andinos) | Alto: variedades (chanka, collao, kichwa) y alineación con cada país | Alto: Perú tiene una educación intercultural bilingüe de escala nacional | Fuera de la NEM. Conviene sólo con un aliado institucional de la educación intercultural bilingüe. |

**Lenguas indígenas: lo que realmente cuesta.**

- **Variantes.** Cada lengua tiene variantes (el zapoteco y el mixteco, decenas). Hay que elegir una con la comunidad.
- **Traducción y validación.** Hacen falta personas hablantes remuneradas para traducir y validar, con revisión comunitaria.
- **Audio grabado.** Muchas niñas y niños son hablantes orales y los dispositivos no tienen voces sintéticas en esas lenguas. El 🔊 requiere grabaciones humanas.
- **Contenido matemático propio.** El maya y el náhuatl tienen numeración vigesimal. Incluirla no es sólo traducir: es un contenido nuevo con valor pedagógico y académico. En esa línea, el aporte se vuelve artículo.

**Prioridad sugerida entre lenguas indígenas** (Censo 2020): náhuatl (1.65 millones de hablantes), maya (775 mil), tseltal (589 mil), tsotsil (550 mil), mixteco (527 mil), zapoteco (491 mil), otomí y totonaco (256 mil). El tsotsil y el tseltal tienen tasas de monolingüismo del 20 % o más. Ahí un juego sólo en español excluye y uno en su lengua incluye.

## 3. Qué se gana y qué se pierde

**Se gana:**

- alcance;
- citas y usuarios (evidencia de impacto para el SNII);
- pertinencia intercultural alineada con la NEM;
- material para un segundo artículo (numeración vigesimal y aprendizaje situado).

**Se pierde:**

- foco y tiempo: cada lengua multiplica las pruebas;
- una sola alineación curricular, que se vuelve una por país;
- simplicidad del mantenimiento.

La NEM no se pierde si la versión mexicana sigue siendo la principal y las demás se tratan como adaptaciones derivadas.

## 4. Orden recomendado

1. Hojas imprimibles y guía docente, publicadas en Zenodo con licencia abierta. Es la prioridad de divulgación del autor.
2. Internacionalización, sin traducir.
3. Español neutro y versión bilingüe español–inglés.
4. Piloto en una lengua indígena con una comunidad aliada (tsotsil, náhuatl o maya), con audio grabado y numeración propia.
5. Portugués y quechua sólo con aliados institucionales.
