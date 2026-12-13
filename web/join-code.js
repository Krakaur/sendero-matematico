// Códigos cortos de un solo uso para que cada estudiante se una al aula.
// El servidor guarda sólo la huella del código; la invitación completa se crea
// al canjearlo y nunca se imprime.
export const JOIN_SCHEMA = 'sendero.join-code.v1';
export const JOIN_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // sin 0/O, 1/I/L
export const JOIN_LENGTH = 8;
export const JOIN_TTL_MS = 30 * 86400000;
export const JOIN_BATCH_MAX = 30;

export function newJoinCode(random = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let code = '';
  while (code.length < JOIN_LENGTH) {
    for (const byte of random(16)) {
      // Rechazo de sesgo: 248 = 31 × 8.
      if (byte < 248 && code.length < JOIN_LENGTH) code += JOIN_ALPHABET[byte % 31];
    }
  }
  return code;
}

export function normalizeJoinCode(value) {
  const code = String(value ?? '').toUpperCase().replace(/[\s-]/g, '');
  return code.length === JOIN_LENGTH && [...code].every((c) => JOIN_ALPHABET.includes(c)) ? code : null;
}

export const formatJoinCode = (code) => code.slice(0, 4) + '-' + code.slice(4);

export async function joinCodeHash(code) {
  const normalized = normalizeJoinCode(code);
  if (!normalized) throw Error('Código no válido.');
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sendero-join:' + normalized)));
  return [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('');
}

const b64url = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (text) => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function validJoinEndpoint(endpoint) {
  try {
    const url = new URL(endpoint);
    const local = url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname);
    return (url.protocol === 'https:' || local) && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash;
  } catch {
    return false;
  }
}

// Enlace que codifica el QR: la aplicación, el servidor del aula y el código.
export function joinLink(appUrl, endpoint, code) {
  const normalized = normalizeJoinCode(code);
  if (!normalized || !validJoinEndpoint(endpoint)) throw Error('Enlace de unión no válido.');
  const base = String(appUrl).split('#')[0];
  return `${base}#unirse=${b64url(JSON.stringify({e: new URL(endpoint).origin, c: normalized}))}`;
}

export function readJoinFragment(hash) {
  const match = String(hash || '').match(/^#unirse=([A-Za-z0-9_-]{8,400})$/);
  if (!match) return null;
  try {
    const data = JSON.parse(unb64url(match[1]));
    const code = normalizeJoinCode(data?.c);
    return code && validJoinEndpoint(data.e + '/') ? {endpoint: new URL(data.e).origin, code} : null;
  } catch {
    return null;
  }
}

export async function redeemJoinCode(endpoint, code, fetcher = fetch, profile = null, classId = null) {
  const normalized = normalizeJoinCode(code);
  if (!normalized) throw Error('Revisa el código: son 8 letras y números.');
  if (!validJoinEndpoint(new URL(endpoint).origin + '/')) throw Error('Servidor del aula no válido.');
  const response = await fetcher(new URL(endpoint).origin + '/join', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({code: normalized, ...(profile ? {profile} : {}), ...(classId ? {classId} : {})}),
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 403) throw Error('Usa la tarjeta personal que corresponde a tu grupo.');
  if (response.status === 409) throw Error('Este perfil ya tiene tarjeta. Elige otro perfil o crea uno para la otra persona.');
  if (response.status === 404) throw Error('Ese código no existe, ya se usó o caducó. Pide uno nuevo a tu docente.');
  if (response.status === 429 || response.status === 503) throw Error('El aula está ocupada o en pausa. Intenta en unos minutos.');
  if (!response.ok) throw Error('El aula no pudo canjear el código.');
  const invitation = await response.json();
  if (invitation?.schema !== 'sendero.invitation.v1' || invitation.role !== 'student' || typeof invitation.token !== 'string' || invitation.token.length < 32)
    throw Error('Respuesta del aula no válida.');
  return {...invitation, endpoint: invitation.endpoint || new URL(endpoint).origin};
}
