# Evaluación del paquete de traducciones automáticas a cinco lenguas

El 11 de diciembre de 2026 el autor entregó un paquete preparado fuera de este repositorio (`Sendero-lenguas-20261211-completo`) con traducciones automáticas de 8 824 textos de Sendero al náhuatl de la Huasteca oriental, maya yucateco, zapoteco, q'eqchi' y mam, y pidió una opinión. El paquete no modificó el juego. Esta nota registra lo que se midió en sus cinco catálogos bilingües.

## Lo que el paquete hace bien

- Cada texto conserva identificador, huella del original, fecha, estado («sin revisar») y origen en el código. Los marcadores de variables llegaron intactos en las cinco lenguas.
- Funciona sin conexión y sin consultar ningún servicio durante el juego.
- Declara lo que no hizo: sin validación lingüística, sin integración y sin prueba en la aplicación.
- Trae un visor bilingüe y un CSV por lengua, que sirven para que una persona hablante revise y corrija.

## Lo que se midió

| Lengua | Problemas del banco con cifras cambiadas | Textos idénticos al español |
|---|---|---|
| Náhuatl (nhe) | 303 | 110 |
| Zapoteco (zap) | 264 | 78 |
| Mam | 116 | 68 |
| Maya yucateco (yua) | 94 | 137 |
| Q'eqchi' (kek) | 2 | 14 |

- **Cifras.** El traductor convierte algunas cifras en palabras, y lo hace de forma desigual dentro de un mismo problema: una cantidad queda escrita con letra y la otra con número. En zapoteco las palabras son españolas («treinta», «doce», «veintidós»).
- **Señales de error de significado**, reconocibles sin ser hablante y que deben confirmar hablantes: en náhuatl, «cajas» aparece primero como préstamo y después como una palabra que designa árbol o madera; en maya, el clasificador numeral de personas y el de objetos aparecen intercambiados en problemas de contar.
- **Alcance.** De los 8 824 textos, 5 330 son del banco de razonamiento, 2 240 son candidatos extraídos del código (no todos visibles), 1 182 de la interfaz y 43 tienen vocabulario legal o de privacidad. Hay 373 textos de doce caracteres o menos, traducidos sin contexto.
- **Versión de origen.** El commit usado es el de la web 0.29.1; el paquete lo rotula 0.27.0 porque el README del repositorio estaba sin actualizar. Se corrigió el README.
- **Vía de acceso.** Las traducciones se obtuvieron por la interfaz web del traductor mediante un cliente no oficial, no por la API documentada. Conviene revisar las condiciones del servicio antes de publicar ese material.

## Lo que el paquete no resuelve

- **Lenguas.** Ninguna de las cinco es de las lenguas con más hablantes en Chiapas, a donde se orienta el proyecto. «Zapoteco» es una etiqueta genérica del proveedor para un conjunto de variantes.
- **Oralidad.** Para primer grado pesa más la voz que el texto, y no hay voz sintética en estas lenguas. Leer la lengua propia no se puede dar por supuesto en niños alfabetizados en español.
- **Medición.** La lengua de presentación sería una variable más; compartir números y respuestas no demuestra dificultad equivalente.

## Opinión

Sirve como borrador para revisión por hablantes y como prueba de que la distribución sin conexión es viable. No conviene publicarlo en el juego tal como está: un material con errores de cantidad y de significado, ofrecido a niños en su lengua materna, puede enseñar errores y recibirse como descuido.

Ruta sugerida, fuera de C27:

1. Elegir una sola lengua, aquella para la que haya una persona hablante dispuesta a revisar.
2. Reducir el alcance al núcleo que ve el niño (consignas de «El nido de los números», botones, mensajes): unos cientos de textos, no 8 824. Sin textos legales ni panel docente.
3. Regla automática: toda traducción cuyas cifras difieran del original se descarta y queda el español.
4. Integrar sólo después de la revisión, como opción que se activa a propósito y rotulada como versión preliminar.
5. Requisito técnico previo: sacar los textos del código (previsto en C29). Un diccionario por texto exacto se rompe con cada cambio de redacción.
6. Más adelante, audio grabado por hablantes para las consignas.

## Respuesta del autor y acuerdo

El autor objetó la opinión anterior: la población indígena que no habla español es la que menos acceso tiene a la educación; un poco de ayuda es mejor que ninguna; publicar permite recibir correcciones; y las objeciones al uso corresponden en primera instancia a los usuarios. El argumento se aceptó: la comparación pertinente no es con una buena traducción, sino con un texto que el niño no entiende. Se retira la recomendación de esperar a una revisión previa por hablantes como condición.

Quedan cuatro condiciones, que el autor aprobó, para que la ayuda lo sea: las cifras no cambian; las dos lenguas a la vista; un canal para corregir; y que la opción se elija a propósito y diga lo que es. Están en `PENDIENTES.md`.

El 11 de diciembre el autor dejó la integración en pausa hasta contar con una versión más madura del juego. Antes de integrarla actualizará las bases de traducción y hará una revisión a fondo de los errores, para someterlas a inspección.
