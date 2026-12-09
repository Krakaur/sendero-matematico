// Grupos abiertos: la docente crea su grupo con una lista de nombres y comparte un solo enlace.
// Cada niña o niño toca el enlace y luego su nombre. Sin cuentas, contraseñas ni códigos.
// Contrapartida aceptada: los nombres se guardan en el servidor del aula y cualquiera con el
// enlace puede elegir un nombre libre; la docente libera un nombre mal elegido con un botón.
export const GROUP_SCHEMA = 'sendero.group.v1';
export const ROSTER_SCHEMA = 'sendero.group-roster.v1';
export const GROUP_MAX = 60;
const ALPHABET = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
export const GROUP_ID = /^[2-9a-km-zA-HJ-NP-Z]{10}$/;

export function newGroupId(random = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let id = '';
  while (id.length < 10) for (const b of random(16)) if (b < 4 * ALPHABET.length && id.length < 10) id += ALPHABET[b % ALPHABET.length];
  return id;
}

const cleanName = (s) => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();

// Acepta «12 Ana», «12. Ana», «Ana» por línea, o una lista de objetos {name, list}.
export function parseNames(input, startAt = 1) {
  const lines = Array.isArray(input) ? input : String(input ?? '').split(/\r?\n/);
  const out = [];
  let next = startAt;
  for (const line of lines) {
    let name, list;
    if (line && typeof line === 'object') {name = cleanName(line.name); list = Number.isInteger(line.list) ? line.list : null;}
    else {
      const text = cleanName(line);
      const m = text.match(/^(\d{1,3})\s*[.)\-:]?\s+(.+)$/);
      name = m ? cleanName(m[2]) : text;
      list = m ? Number(m[1]) : null;
    }
    if (!name) continue;
    if (name.length > 40) throw Error(`El nombre «${name.slice(0, 20)}…» es demasiado largo (máximo 40 letras).`);
    if (list === null) list = next;
    if (list < 1 || list > 999) throw Error('Los números de lista van de 1 a 999.');
    next = Math.max(next, list) + 1;
    out.push({name, list});
  }
  const seen = new Set();
  for (const s of out) {
    const key = s.name.toLocaleLowerCase('es');
    if (seen.has(key)) throw Error(`«${s.name}» aparece dos veces. Agrega una inicial para distinguirlos.`);
    seen.add(key);
  }
  if (out.length > GROUP_MAX) throw Error(`Un grupo admite hasta ${GROUP_MAX} nombres.`);
  return out;
}

export function validGroupRequest(body) {
  const name = cleanName(body?.name);
  if (!name || name.length > 60) throw Error('Escribe el nombre del grupo (hasta 60 letras).');
  const students = parseNames(body?.students);
  if (!students.length) throw Error('Escribe al menos un nombre.');
  return {name, students};
}

export const validProfileId = (x) => typeof x === 'string' && /^[a-zA-Z0-9-]{8,80}$/.test(x);

const b64url = (t) => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

// Enlace del grupo. Con el servidor público basta «#g=<id>»; otro servidor viaja codificado.
export function groupLink(appUrl, endpoint, joinId, defaultEndpoint) {
  if (!GROUP_ID.test(joinId)) throw Error('Grupo no válido.');
  const base = String(appUrl).split('#')[0];
  const origin = new URL(endpoint).origin;
  return origin === new URL(defaultEndpoint).origin ? `${base}#g=${joinId}` : `${base}#g=${joinId}~${b64url(origin)}`;
}

export function readGroupFragment(hash, defaultEndpoint) {
  const m = String(hash || '').match(/^#g=([2-9a-km-zA-HJ-NP-Z]{10})(?:~([A-Za-z0-9_-]{8,200}))?$/);
  if (!m) return null;
  try {
    const endpoint = m[2] ? new URL(unb64url(m[2])).origin : new URL(defaultEndpoint).origin;
    const url = new URL(endpoint);
    const local = url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname);
    if (url.protocol !== 'https:' && !local) return null;
    return {joinId: m[1], endpoint};
  } catch {
    return null;
  }
}

export function whatsappLink(link, groupName) {
  return 'https://wa.me/?text=' + encodeURIComponent(`Sendero matemático · ${groupName}\nToca este enlace y luego tu nombre:\n${link}`);
}
