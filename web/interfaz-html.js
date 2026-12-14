// Las traducciones son texto. Sólo estas copias se interpolan en marcado de atributos o nodos.
export function rotulosHTML(textos) {
  const entidades = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
  return Object.freeze(Object.fromEntries(Object.entries(textos).map(([clave, texto]) =>
    [clave, texto.replace(/[&<>"']/g, signo => entidades[signo])])));
}


// El patrón proviene del catálogo. Las posiciones se sustituyen en una sola pasada.
// Los llamadores conservan el escape original de cada valor dinámico.
export function interpolarInterfaz(patron, ...valores) {
  return patron.replace(/\{(\d+)\}/g, (_, posicion) => valores[Number(posicion)]);
}
