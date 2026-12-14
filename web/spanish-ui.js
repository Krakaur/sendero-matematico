import {wording} from './spanish-catalog.js';
import {sceneFields} from './spanish-scenes.js';

const firstRevision = 'es-MX-r21';
const currentRevision = 'es-MX-r21.1';

function publishedId(q) {
  const id = q.sourceBankId || q.bankId;
  const version = q.sourceBankVersion || q.bankVersion;
  if (!id || !version) return null;
  const expected = id.startsWith('v05-') ? '0.5.0' : id.startsWith('ext04-') ? '0.4.0' :
    id.startsWith('c9-') ? 'reasoning-fixed-pack@2' : '0.3.0';
  return version === expected ? id : null;
}

// Keep the wording first shown to each child when resuming a question.
export function markWording(q) {
  if (q.wordingRevision || q.done || q.attempts?.length || q.hint || q.solutionShown) return;
  const id = publishedId(q);
  if (id && (wording[id] || sceneFields(id))) q.wordingRevision = currentRevision;
}

export function questionText(q, field) {
  if (q.wordingRevision !== firstRevision && q.wordingRevision !== currentRevision) return q[field];
  const id = publishedId(q);
  if (!id) return q[field];
  const pair = wording[id]?.[field];
  const text = pair && pair[0] === q[field] ? pair[1] : q[field];
  const rule = q.wordingRevision === currentRevision && sceneFields(id)?.[field];
  if (!rule || typeof text !== 'string') return text;
  return typeof rule === 'function' ? rule(text) : rule;
}

export function optionWording(q, value) {
  const label = q.labels?.[value] ?? String(value);
  if (q.wordingRevision !== currentRevision) return label;
  const id = publishedId(q);
  const rule = id && sceneFields(id)?.opcion;
  return rule ? rule(label) : label;
}

export function feedbackWording(q, choice, original) {
  if (q.wordingRevision !== currentRevision) return original;
  const id = publishedId(q);
  const pair = id && sceneFields(id)?.feedback?.[choice];
  return pair && pair[0] === original ? pair[1] : original;
}
