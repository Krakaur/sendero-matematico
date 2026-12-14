// Each rule describes one published scene. The raw question and its answer remain available for old reports.
const scenes = new Map();
function scene(keys, fields) {
  for (const key of keys.split(' ')) scenes.set(key, fields);
}
const twoStepHints = [
  'Cuenta los lápices de todas las cajas. Después resta los que prestaron.',
  'Cuenta los vasos de todas las bandejas. Después resta los que se rompieron.',
  'Cuenta las hojas de todos los paquetes. Después resta las que se usaron.',
  'Cuenta las semillas de todas las filas. Después resta las que no brotaron.',
  'Cuenta las cuentas de todas las bolsas. Después resta las que regalaron.',
  'Suma el dinero de todas las aportaciones. Después resta lo que gastó el grupo.',
  'Cuenta a las personas de todos los equipos. Después resta a quienes se retiraron.',
  'Cuenta los libros de todas las repisas. Después resta los que se prestaron.'
];
twoStepHints.forEach((hintText, i) => scene('dos_pasos-' + (i+1), {hintText}));
scenes.get('dos_pasos-6').prompt = text => text.replace(/El grupo reúne (\d+) veces (\d+) pesos/, 'El grupo recibe $1 aportaciones de $2 pesos cada una');
scene('reunir-6', {prompt: text => text.replace('¿Cuántas pueden entregar juntos?', 'Si entregan todas las botellas, ¿cuántas entregan entre los dos equipos?')});
scene('reunir-7', {prompt: text => text.replace('¿Cuántos libros quedan', '¿Cuántos libros hay ahora')});
scene('reunir-8', {prompt: text => text.replace(/En la primera parada caminamos (\d+) metros y en la segunda (\d+)\./, 'Hasta la primera parada caminamos $1 metros. De ahí a la segunda caminamos otros $2 metros.')});
scene('fraccion-8', {prompt: text => text.replace(/En un álbum de (\d+) estampas completas una de (\d+) partes iguales\./, 'Repartiste $1 estampas en $2 grupos iguales. Colocaste un grupo en el álbum.')});
scene('tiempo-8', {prompt: text => text.replace('¿Cuántas horas abre?', '¿Cuántas horas permanece abierto?')});
scene('patron-6', {prompt: text => text.replace('¿En qué número cae el siguiente salto?', 'Si das otro salto igual, ¿a qué número llegas?')});
scene('v05-completar-3', {
  hintText:'Compara la altura que tenía la planta con la que tiene ahora. ¿Cuántos centímetros creció?',
  explanation: text => text.replace(/Desde (\d+) hasta (\d+) faltan (\d+):/, (_, antes, ahora, cambio) => `La planta pasó de ${antes} a ${ahora} centímetros. Creció ${cambio === '1' ? 'un centímetro' : cambio + ' centímetros'}.`)
});
scene('v05-completar-5', {
  hintText:'Compara las cajas que llevaba la lancha antes con las que lleva ahora.',
  explanation: text => text.replace(/Desde (\d+) hasta (\d+) faltan (\d+):/, (_, antes, ahora, cambio) => `Al principio llevaba ${antes === '1' ? 'una caja' : antes + ' cajas'} y ahora lleva ${ahora}. Cargaron ${cambio === '1' ? 'una más' : cambio + ' más'}.`)
});
const leftWithoutSeat = text => text.replace(/Faltan (\d+) (personas|estudiantes)\./,'Todavía hay $1 $2 sin lugar.').replace('Falta una persona.','Todavía hay una persona sin lugar.').replace('Falta un estudiante.','Todavía hay un estudiante sin lugar.');
scene('v05-residuo-1', {hintText:'Cuenta solo los cartones que puedes llenar por completo.'});
scene('v05-residuo-2', {hintText:'Llena todas las cajas que puedas. ¿Cuántos lápices siguen fuera?'});
scene('v05-residuo-3', {hintText:'Llena las lanchas. Si alguien sigue sin lugar, ¿qué necesitas hacer?',explanation:leftWithoutSeat});
scene('v05-residuo-4', {hintText:'Cuenta cuántos cuadernos completos puedes pagar con ese dinero.'});
scene('v05-residuo-5', {hintText:'Da la misma cantidad de canicas a cada persona. ¿Cuántas quedan sin repartir?'});
scene('v05-residuo-6', {hintText:'Acomoda a los estudiantes en las camionetas. ¿Hay lugar para todos?',explanation:leftWithoutSeat});
scene('v05-datos-2', {prompt:text=>text.replace(/¿Cuántos pescados hay entre ([^?]+) y ([^?]+)\?/, 'Toma en cuenta solo estas dos especies: $1 y $2. ¿Cuántos pescados de esas dos especies se registraron en total?')});
scene('v05-datos-10', {prompt:text=>text.replace(/¿Cuántos animales hay entre ([^?]+) y ([^?]+)\?/, 'Cuenta solo $1 y $2. ¿Cuántos animales de esos dos grupos hay en total?')});
scene('v05-datos-3 v05-datos-4 v05-datos-8', {
  prompt:text=>text.replace('la categoría que más se repite','la categoría con mayor frecuencia'),
  hintText:'Mira el número de cada categoría. ¿Cuál tiene la frecuencia más alta?',
  explanation:text=>text.replace(/La moda es la categoría (que aparece más veces|con el número mayor)/,'La moda es la categoría con mayor frecuencia')
});
scene('v05-datos-6 v05-datos-7 v05-datos-9', {hintText:'Cada dibujo representa una cantidad. Multiplica el número de dibujos por lo que vale cada uno.'});
scene('v05-tiempo-1 v05-tiempo-2', {hintText:'Cuenta cuánto tiempo pasa desde la hora de inicio hasta la hora de regreso o de cierre.'});
scene('v05-tiempo-3 v05-tiempo-5', {hintText:'Empieza en la hora que se indica y avanza el tiempo que dura la actividad. Cada 60 minutos completas una hora.'});
scene('v05-tiempo-4 v05-tiempo-8', {hintText:'Cuenta cuántas horas completas y cuántos minutos pasan desde el inicio hasta el final.'});
scene('v05-tiempo-6', {hintText:'Convierte cada hora en 60 minutos y añade los minutos restantes.'});
scene('v05-tiempo-7', {prompt:text=>text.replace('Un partido empieza','Un torneo empieza'),hintText:'Cuenta las horas desde el inicio del torneo hasta el final. Las 12 del día son el mediodía.'});
scene('v05-patron-6', {prompt:text=>text.replace('Una planta duplica cada semana sus hojas nuevas:', 'Estas son las cantidades de hojas nuevas que le brotaron a una planta en tres semanas:').replace('Si sigue igual,','Si cada semana le brota el doble que la anterior,').replace('tendrá la semana siguiente','le brotarán la semana siguiente')});
scene('v05-comparacion-2', {prompt:text=>text.replace('¿Cuál fue la cantidad mayor?', '¿Cuántos kilogramos vendió el día que vendió más?')});
scene('c9-datos_decisiones-L2-V2-04',{prompt:text=>text.replace('Se repartieron 18 medidas iguales de agua entre 3 jarras sin derramar nada.', 'Con el mismo vasito midieron agua 18 veces. Cada vez lo llenaron y vaciaron toda el agua en una de 3 jarras.')});

scene('datos-4', {prompt: text=>text.replace('Resultados de una encuesta:', 'Cada persona eligió una actividad. En la encuesta:').replace(/¿Cuántos prefieren (.+?) o (.+?)\?/, '¿Cuántas personas hay en total en los grupos que eligieron $1 o $2?')});
scene('v05-datos-1', {prompt: text=>text.replace('En la tabla de frutas favoritas del grupo se anotó:', 'Cada persona eligió una fruta. En la tabla se anotó:').replace('¿Cuántas personas eligieron', '¿Cuántas personas eligieron en total')});
scene('v05-fraccion-3-L4-02', {opcion: text=>text==='9/11' ? '9/11 (nueve onceavos)' : text});

scene("perimetro-1 perimetro-2 perimetro-3 perimetro-4 perimetro-5 perimetro-6 perimetro-7 perimetro-8", {hintText: text=>text.replace("El borde de un rectángulo tiene dos lados largos y dos cortos.", "Recorre los cuatro lados. Dos miden lo mismo que el largo y dos, lo mismo que el ancho.")});
scene("comparar-5", {prompt: text=>text.replace("¿Cuántos litros separan las dos cantidades?", "¿Cuál es la diferencia, en litros, entre las cantidades de los dos recipientes?")});
scene("comparar-8", {prompt: text=>text.replace("¿Cuánto habría que añadir a la corta para igualarlas?", "¿Cuántos centímetros hay que añadir a la cuerda corta para que las dos midan lo mismo?")});
scene("representar-4", {prompt: text=>text.replace("¿Qué expresión representa los libros que conserva?", "¿Qué expresión indica cuántos libros siguen en la biblioteca?")});
scene("patron-5", {prompt: text=>text.replace("Los puntos acumulados avanzan con igual aumento:", "En cada turno se gana la misma cantidad de puntos. El total va así:")});
scene("patron-8", {prompt: text=>text.replace("En una cinta escribimos números separados por la misma diferencia:", "En una cinta escribimos números que aumentan lo mismo cada vez:")});
scene("v05-posicion-2", {hintText: text=>text.replace("Cada decena son diez unidades y cada centena son cien.", "Cada caja contiene diez pescados. Cuenta primero los de las cajas y después añade los sueltos.")});

const feedbackByItem = {
  "c9-comparacion_inversa-L2-V2-01": {
    "1": [
      "El dato menor debe compararse con el mayor; no es la diferencia por sí solo.",
      "En el segundo estante hay 19 cuadernos. Compara esa cantidad con los 28 del primero."
    ]
  },
  "c9-comparacion_inversa-L2-V2-02": {
    "2": [
      "Quienes subieron no son necesariamente quienes ya estaban dentro.",
      "Las 8 personas subieron al autobús. La pregunta pide cuántas viajaban en él antes de esa parada."
    ]
  },
  "c9-comparacion_inversa-L2-V2-03": {
    "2": [
      "Las dos cintas no pueden medir lo mismo si se indica una diferencia.",
      "La cinta corta mide 12 cm. La otra tiene que ser más larga."
    ]
  },
  "c9-patrones-L2-V1-02": {
    "2": [
      "La diferencia anterior no debe fijarse como incremento; la regla es multiplicativa.",
      "La regla es duplicar cada número. Mira qué hiciste para pasar de 4 a 8 y haz lo mismo con el 8."
    ],
    "3": [
      "Elevar al cuadrado usa el número como su propio factor, no como una cantidad que se duplica.",
      "Con 8 × 8 obtienes el cuadrado de 8. Para duplicar un número, multiplícalo por 2."
    ]
  },
  "c9-medida_espacio-L3-V1-03": {
    "2": [
      "Multiplicar el área por el ancho vuelve a combinar un dato que ya lo contiene.",
      "Los 30 cm² ya miden toda la superficie. ¿Qué largo, al multiplicarlo por el ancho de 5 cm, da esa área?"
    ]
  },
  "c9-datos_decisiones-L2-V1-02": {
    "2": [
      "La cantidad del martes incluye las páginas que también podrían emparejarse con las del lunes.",
      "El martes se leyeron 13 páginas. Compara esa cantidad con las 8 del lunes para saber cuántas más se leyeron."
    ]
  },
  "c9-datos_decisiones-L2-V1-04": {
    "3": [
      "La apariencia de los recipientes no determina cuántos libros se colocaron en ellos.",
      "El color del estante no dice cuántos libros pusieron en él."
    ]
  },
  "c9-proporcionalidad-L3-V1-02": {
    "3": [
      "El total inicial ya incluye los cinco paquetes; multiplicarlo por ese dato cuenta nuevamente el conjunto.",
      "Las 20 tarjetas ya están repartidas entre los cinco paquetes. ¿Cuántas hay en un solo paquete?"
    ]
  },
  "c9-proporcionalidad-L3-V1-04": {
    "3": [
      "Partir del total ya observado y sumar como si todas las semillas fueran nuevas vuelve a contar algunas.",
      "Las 10 fichas ya incluyen las de las primeras tres semillas. ¿Cuántas semillas más se plantaron para llegar a seis?"
    ]
  },
  "c9-proporcionalidad-L3-V2-02": {
    "1": [
      "Duplicar el total supone duplicar también el número de cajas, lo que debe verificarse.",
      "Si duplicaras el número de cajas, pasarías de seis a doce. La pregunta pide el contenido de nueve cajas."
    ]
  }
};
for (const [id, feedback] of Object.entries(feedbackByItem)) {
  scenes.set(id, {...scenes.get(id), feedback});
}

export function sceneFields(id) {
  return scenes.get(id) || scenes.get(id.replace(/-L\d+-\d+$/, ''));
}
