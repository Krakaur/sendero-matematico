import {interpolarInterfaz} from './interfaz-html.js';
import {hojas as textoUI, hojasHTML as rotulosUI} from './interfaz-es-estudio.js';
// C26 · Hojas de práctica en papel para «Bases de primero».
// Usa el mismo generador que el juego, con una semilla (folio) para que la hoja y su
// clave se puedan reproducir. No guarda ni envía nada.
import {makeBasesQuestion, basesStageHTML, basesStrip, BASES_LIMITS, BASES_KIND_NAMES} from './bases.js';

export const SHEET_ITEMS = 12;
export function seededRandom(seed) {
  let t = seed >>> 0;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
export function sheetQuestions(level, folio) {
  const rng = seededRandom(level * 100003 + folio * 7919), list = [], seen = new Set();
  let previous = null;
  for (let guard = 0; list.length < SHEET_ITEMS && guard < 600; guard++) {
    const q = makeBasesQuestion(level, rng, previous), key = `${q.kind}:${q.a}:${q.b}`;
    if (seen.has(key)) continue; // sin reactivos repetidos en la misma hoja
    seen.add(key); list.push(q); previous = q.kind;
  }
  return list;
}
// En papel se escribe el número: leer y escribir cifras también es contenido de primer grado.
export function paperPrompt(q) {
  const {b, kind} = q;
  if (kind === 'contar') return 'Cuenta y escribe cuántas hay.';
  if (kind === 'sigue' || kind === 'antes') return b === 1 ? 'Escribe el número que falta.' : `Van de ${b} en ${b}. Escribe el número que falta.`;
  if (kind === 'mayor') return 'Encierra el número más grande.';
  if (kind === 'menor') return 'Encierra el número más pequeño.';
  if (kind === 'formar') return 'Escribe el número que se forma.';
  return `¿Cuántas faltan para llegar a ${b}? Escríbelo.`;
}
function itemHTML(q, n) {
  const compare = q.kind === 'mayor' || q.kind === 'menor';
  const body = compare ? `<div class="choices">${[...q.options].map((v) => `<span>${v}</span>`).join('')}</div>`
    : q.kind === 'sigue' || q.kind === 'antes' ? `<div class="bases-stage strip">${basesStrip(q).map((v) => (v === null ? '<b class="gap"></b>' : `<b>${v}</b>`)).join('')}</div>`
    : `<div class="work">${basesStageHTML(q)}<div class="write"><span></span></div></div>`;
  return `<li><p><strong>${n}.</strong> ${paperPrompt(q)}</p>${body}</li>`;
}
export function sheetHTML(level, folio, withGuide = true) {
  const questions = sheetQuestions(level, folio), id = `N${level}-${String(folio).padStart(4, '0')}`;
  const footer = `<footer>${interpolarInterfaz(rotulosUI.senderoMatematicoElNidoDeLosNumerosHojaDirk, `${id}`)}</footer>`;
  const sheet = `<section class="sheet"><header><h2>${rotulosUI.elNidoDeLosNumeros} <small>${interpolarInterfaz(rotulosUI.nivelNumerosHasta, `${level}`, `${BASES_LIMITS[level - 1]}`)}</small></h2><p class="who">${rotulosUI.nombre} <span></span> ${rotulosUI.fecha} <span class="short"></span></p></header><ol>${questions.map((q, i) => itemHTML(q, i + 1)).join('')}</ol>${footer}</section>`;
  if (!withGuide) return sheet;
  const key = `<section class="sheet guide"><header><h2>${rotulosUI.claveYGuiaParaDocentes} <small>hoja ${id}</small></h2></header>
<h3>${rotulosUI.claveDeRespuestas}</h3><ol class="key">${questions.map((q) => `<li><strong>${q.answer}</strong> <small>${BASES_KIND_NAMES[q.kind]}</small></li>`).join('')}</ol>
<h3>${rotulosUI.paraQueSirve}</h3><p>${rotulosUI.antesDeSumarYRestarCadaNinaY}</p>
<h3>${rotulosUI.comoUsarla10A15Minutos}</h3><ul><li>${rotulosUI.leaEnVozAltaCadaIndicacionSiEl}</li><li>${rotulosUI.permitaUsarLosDedosSemillasFichasOCorcholatas}</li><li>${rotulosUI.dejeQueCadaQuienAvanceASuPaso}</li><li>${rotulosUI.alRevisarPidaQueDiganComoLoPensaron}</li></ul>
<h3>${rotulosUI.queObservar}</h3><ul><li><strong>${rotulosUI.contar}</strong> ${rotulosUI.senalaCadaObjetoUnaSolaVezSePierde}</li><li><strong>${rotulosUI.sigueYAntes}</strong> ${rotulosUI.dudaAlCambiarDeDecena192030}</li><li><strong>${rotulosUI.comparar}</strong> ${rotulosUI.miraPrimeroLasDecenasOSeGuiaPor}</li><li><strong>${rotulosUI.formar}</strong> ${rotulosUI.cuentaLasBarrasDeDiezEnDiezO}</li><li><strong>${rotulosUI.completar}</strong> ${rotulosUI.sabeCuantoFaltaPara10SinContarTodo}</li></ul>
<h3>${rotulosUI.cuandoCambiarDeNivel}</h3><p>${rotulosUI.siResuelveCasiTodaLaHojaSinAyuda}</p>
${footer}</section>`;
  return sheet + key;
}
if (typeof document !== 'undefined') {
  const form = document.getElementById('sheet-form'), target = document.getElementById('sheets');
  const params = new URLSearchParams(location.search);
  const clamp = (value, lo, hi, fallback) => (Number.isInteger(value) && value >= lo && value <= hi ? value : fallback);
  form.elements.level.value = String(clamp(Number(params.get('nivel')), 1, 4, 1));
  form.elements.folio.value = String(clamp(Number(params.get('folio')), 1, 9999, 1));
  if (params.get('guia') === '0') form.elements.guide.checked = false;
  const draw = () => {
    const level = clamp(Number(form.elements.level.value), 1, 4, 1), folio = clamp(Number(form.elements.folio.value), 1, 9999, 1);
    target.innerHTML = sheetHTML(level, folio, form.elements.guide.checked);
    document.title = interpolarInterfaz(textoUI.senderoElNidoDeLosNumerosN, `${level}`, `${String(folio).padStart(4, '0')}`);
  };
  form.addEventListener('submit', (event) => { event.preventDefault(); draw(); });
  form.addEventListener('change', draw);
  document.getElementById('print').addEventListener('click', () => window.print());
  draw();
}
