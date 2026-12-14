// The spoken instruction and its visible heading describe the same action.
export function explanationQuestion(m) {
  switch (m.kind) {
    case 'sharing': {
      const place = {Maceta:'macetas', Estuche:'estuches', Cesta:'cestas'}[m.container] || 'cestas';
      const article = place === 'estuches' ? 'los' : 'las';
      return `¿Cómo sabes que hay la misma cantidad de ${m.item || 'frutos'} en ${article} ${place}?`;
    }
    case 'balance': return `¿Cómo sabes cuántas ${m.unit || 'piedras'} faltaban?`;
    case 'array': return `¿Cómo contaste ${m.item === 'huevos' ? 'los huevos' : m.item === 'sillas' ? 'las sillas' : 'las plantas'} de todas las filas?`;
    case 'fraction': return '¿Cómo sabes que elegiste la parte que se pidió?';
    case 'measure': return '¿Cómo contaste los tramos que rodean el rectángulo?';
    case 'data': return m.question === 'total' ? '¿Cómo calculaste el total de los dos grupos?' : '¿Cómo calculaste la diferencia entre los dos grupos?';
    case 'pattern': return '¿Cómo sabes cuáles son los dos números que siguen?';
    case 'route': return m.unit === 'pesos' ? '¿Cómo sabes que los tres precios suman lo que quieres gastar?' : '¿Cómo sabes que los tres tramos suman la distancia que necesitas recorrer?';
    default: return '¿Cómo encontraste la respuesta?';
  }
}

export function itemPicture(item) {
  return ({semillas:'frijol',mangos:'mango','lápices':'lapiz',frutos:'mango',
    plantas:'planta',sillas:'silla',huevos:'huevo'})[item] || 'mango';
}

export function workshopHint(m) {
  if (m.kind === 'sharing' && m.item) {
    const one = {semillas:'una semilla', mangos:'un mango', 'lápices':'un lápiz'}[m.item];
    if (one) return `En cada turno, pon ${one} en cada ${m.container.toLowerCase()}. Sigue hasta repartir todo.`;
  }
  if (m.kind === 'array' && m.hint.startsWith('Las filas van de lado a lado.'))
    return 'Las filas van de lado a lado. Primero elige el número de filas. Después elige cuántos elementos van en cada fila.';
  if (m.kind === 'fraction') return m.hint
    .replace(/Cada (medio|cuarto) son (\d+) partes\./, 'Un $1 equivale a $2 de esas ocho partes.')
    .replace('El número de abajo dice en cuántas partes iguales está dividido. El de arriba, cuántas separas.',
      'El número de abajo dice cuántas partes iguales tiene el entero. El de arriba dice cuántas vas a separar.');
  return m.hint;
}
