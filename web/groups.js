// Grupos abiertos: la docente crea su grupo y comparte un solo enlace.
// Cada niña o niño toca el enlace y luego su número de lista. Sin cuentas, contraseñas ni códigos.
// Minimización (C25): los nombres se quedan en el dispositivo de la docente. Al servidor sólo
// viajan los números de lista; cada plaza recibe un código seudónimo persistente (SEAT_CODE)
// que permite seguir una trayectoria sin conocer la identidad. La llave número → nombre la
// conserva la escuela. Cualquiera con el enlace puede elegir un número libre; la docente
// libera un número mal elegido con un botón.
export const GROUP_SCHEMA = 'sendero.group.v1';
export const ROSTER_SCHEMA = 'sendero.group-roster.v1';
export const GROUP_MAX = 60;
const ALPHABET = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
export const GROUP_ID = /^[2-9a-km-zA-HJ-NP-Z]{10}$/;
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const SEAT_CODE = /^[0-9A-Z]{6}$/;

// Código seudónimo de una plaza: no deriva del nombre ni del número y no cambia al liberar la plaza.
export function newSeatCode(random = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let code = '';
  while (code.length < 6) for (const b of random(12)) if (code.length < 6) code += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return code;
}

// Lo único que ve quien elige su plaza y lo único que guarda el servidor como etiqueta visible.
export const seatLabel = (list) => `Número ${list}`;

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
  const seen = new Set(), lists = new Set();
  for (const s of out) {
    const key = s.name.toLocaleLowerCase('es');
    if (seen.has(key)) throw Error(`«${s.name}» aparece dos veces. Agrega una inicial para distinguirlos.`);
    if (lists.has(s.list)) throw Error(`El número ${s.list} aparece dos veces.`);
    seen.add(key); lists.add(s.list);
  }
  if (out.length > GROUP_MAX) throw Error(`Un grupo admite hasta ${GROUP_MAX} nombres.`);
  return out;
}

// Plazas que viajan al servidor: sólo números de lista. Acepta [{list}], una cantidad ({count})
// o, por compatibilidad con versiones anteriores, nombres; los nombres se descartan aquí y nunca se guardan.
export function parseSeats(input, startAt = 1) {
  let seats;
  if (Number.isInteger(input?.count)) {
    if (input.count < 1 || input.count > GROUP_MAX) throw Error(`Un grupo admite de 1 a ${GROUP_MAX} estudiantes.`);
    seats = Array.from({length: input.count}, (_, i) => ({list: startAt + i}));
  } else if (Array.isArray(input) && input.every((x) => x && typeof x === 'object' && !('name' in x))) {
    seats = input.map((x) => ({list: x.list}));
  } else seats = parseNames(input, startAt).map(({list}) => ({list}));
  const lists = new Set();
  for (const {list} of seats) {
    if (!Number.isInteger(list) || list < 1 || list > 999) throw Error('Los números de lista van de 1 a 999.');
    if (lists.has(list)) throw Error(`El número ${list} aparece dos veces.`);
    lists.add(list);
  }
  if (seats.length > GROUP_MAX) throw Error(`Un grupo admite hasta ${GROUP_MAX} estudiantes.`);
  return seats;
}

export function validGroupRequest(body) {
  const name = cleanName(body?.name);
  if (!name || name.length > 60) throw Error('Escribe el nombre del grupo (hasta 60 letras).');
  const students = parseSeats(body?.students);
  if (!students.length) throw Error('Escribe al menos un nombre o la cantidad de estudiantes.');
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
  return 'https://wa.me/?text=' + encodeURIComponent(`Sendero matemático · ${groupName}\nToca este enlace y luego tu número de lista:\n${link}`);
}

// Etiqueta local para la docente: «12. Ana» con la llave guardada en su dispositivo, o «Nº 12».
// Nunca consulta al servidor: el nombre sólo existe en este dispositivo.
export function rosterLabel(state, profile) {
  const s = (state?.classroom?.students || []).find((x) => x.profile === profile);
  if (!s) return '';
  const list = Number.isInteger(s.list) ? s.list : Number(s.enrollment?.listNumber) || null;
  const name = s.code ? state.groupNames?.[s.list] : (state.rosterLabels?.[s.id]?.name || s.name);
  return name ? `${list ? list + '. ' : ''}${name}` : list ? `Nº ${list}` : '';
}

// C26 · Motivos al liberar un número. Deciden si la trayectoria anterior se une o se separa.
export const RELEASE_REASONS = ['same_child', 'other_child'];
export const releaseReason = (value) => RELEASE_REASONS.includes(value) ? value : 'unspecified';

// Perfiles que pertenecen a un código seudónimo: el actual y los anteriores del mismo niño.
// Los vínculos de otro niño, o sin motivo, quedan fuera.
export function profilesOfSeat(seat) {
  const out = [];
  if (seat?.profile) out.push(seat.profile);
  for (const link of seat?.previous || []) if (link.reason === 'same_child' && link.profile && !out.includes(link.profile)) out.push(link.profile);
  return out;
}
