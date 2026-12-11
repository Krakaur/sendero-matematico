// Genera web/legal-texts.js a partir de web/condiciones.txt y web/privacidad.txt.
// El aviso inicial muestra los textos dentro del juego (Android y escritorio no abren pestañas);
// los .txt siguen disponibles como archivos locales. Una prueba verifica que coincidan.
import {readFile, writeFile} from 'node:fs/promises';
const read = (f) => readFile(new URL('../web/' + f, import.meta.url), 'utf8');
const [condiciones, privacidad] = await Promise.all([read('condiciones.txt'), read('privacidad.txt')]);
const version = condiciones.match(/^Versión (\S+)/m)?.[1];
if (!version || privacidad.match(/^Versión (\S+)/m)?.[1] !== version) throw Error('Las versiones de condiciones.txt y privacidad.txt deben coincidir.');
await writeFile(new URL('../web/legal-texts.js', import.meta.url), `// Generado por scripts/build-legal-texts.mjs. No editar a mano.\nexport const LEGAL_VERSION = ${JSON.stringify(version)};\nexport const CONDICIONES = ${JSON.stringify(condiciones)};\nexport const PRIVACIDAD = ${JSON.stringify(privacidad)};\n`);
console.log('legal-texts.js', version);
