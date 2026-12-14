import * as catalogo from './interfaz-es-paginas.js';

// El HTML incluye el texto inicial para que tiempos de carga, impresión sin scripts y lectores
// de pantalla conserven la información. La carga del catálogo usa el mismo contenido español.
for (const atributo of ['text','leading','aria-label','placeholder','alt','title']) {
  const marca = 'data-es-' + atributo;
  for (const nodo of document.querySelectorAll('[' + marca + ']')) {
    const [escena, clave] = nodo.getAttribute(marca).split('.');
    const texto = catalogo[escena]?.[clave];
    if (typeof texto !== 'string') continue;
    if (atributo === 'text') {
      if (nodo.textContent !== texto) nodo.textContent = texto;
    } else if (atributo === 'leading') {
      const inicial = nodo.firstChild;
      if (inicial?.nodeType === Node.TEXT_NODE && inicial.nodeValue !== texto) inicial.nodeValue = texto;
    } else if (nodo.getAttribute(atributo) !== texto) {
      nodo.setAttribute(atributo, texto);
    }
  }
}
