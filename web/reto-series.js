// C27 · Series del «Reto de la semana» y su gráfica (ficha, secciones 3 y 11).
// Una serie reúne los retos con la misma matriz, nivel, modalidad y configuración. Cada serie tiene su
// propia gráfica: dos series nunca se unen. Sólo entran los retos que cuentan (completos y no repetidos).
// La gráfica semanal usa los aciertos por minuto; la precisión va al lado, en su propia gráfica y con su
// propia escala: no hay dos escalas en un mismo eje.
import {RETO_ITEMS_FREE, RETO_RATE_V1} from './reto.js';

const isList = (x) => Array.isArray(x);
const FEEDBACK_SHORT = {signal: 'señal breve', none: 'sin señal', full: 'corrección completa'};
export const retoSeriesLabel = ({level, config, rateId}) => `Nivel ${level} · ${config.clock ? (rateId === RETO_RATE_V1 ? 'con reloj, tiempo transcurrido (histórico)' : 'dos minutos') : `sin reloj (${RETO_ITEMS_FREE} retos)`} · ${FEEDBACK_SHORT[config.feedback] || config.feedback}`;

// → [{key, level, config, firstWeek, lastWeek, latest, students: [{profile, points: [{week, ritmo, precision, correct, answered, date}]}]}]
// Series ordenadas de la más reciente a la más antigua; puntos por semana ascendente.
export function retoSeries(records) {
  const series = new Map();
  for (const r of isList(records) ? records : []) {
    if (!r?.counted || !r.score || typeof r.seriesKey !== 'string' || !Number.isFinite(r.score.ritmo?.value)) continue;
    const s = series.get(r.seriesKey) || {key: r.seriesKey, level: r.level, rateId: r.score.ritmo.id, config: {...r.config}, firstWeek: r.week, lastWeek: r.week, latest: r.finishedAt, byProfile: new Map()};
    series.set(r.seriesKey, s);
    s.firstWeek = Math.min(s.firstWeek, r.week); s.lastWeek = Math.max(s.lastWeek, r.week);
    if (r.finishedAt > s.latest) s.latest = r.finishedAt;
    const weeks = s.byProfile.get(r.profile) || new Map();
    s.byProfile.set(r.profile, weeks);
    // Un reto por semana y participante: si llegaron dos (otro dispositivo), vale el primero.
    const old = weeks.get(r.week);
    if (!old || r.finishedAt < old.finishedAt) weeks.set(r.week, r);
  }
  return [...series.values()].sort((a, b) => (a.latest < b.latest ? 1 : -1)).map(({byProfile, ...s}) => ({
    ...s,
    students: [...byProfile].map(([profile, weeks]) => ({profile, points: [...weeks.values()].sort((a, b) => a.week - b.week).map((r) => ({
      week: r.week, ritmo: r.score.ritmo.value, precision: r.score.precision.value, correct: r.score.correct, answered: r.score.answered, date: String(r.finishedAt).slice(0, 10),
    }))})),
  }));
}

// Tope «redondo» del eje para los aciertos por minuto de una serie: todas sus gráficas comparten escala.
export function niceMax(value) {
  const steps = [2, 4, 6, 8, 10, 12, 16, 20, 24, 30, 40];
  return steps.find((s) => s >= value) || Math.ceil(value / 10) * 10;
}

const fmt = (v) => (Math.round(v * 10) / 10).toLocaleString('es-MX');
export const RETO_CHART_COLORS = Object.freeze({ritmo: '#1c8f5a', precision: '#3a6fc4'});

// Gráfica de un participante en una serie: una línea, puntos por semana. Sólo recibe números.
// `measure`: 'ritmo' (aciertos por minuto, de 0 a `max`) o 'precision' (de 0 a 100 %).
// `who`: nombre para el texto alternativo; quien llama lo entrega ya escapado para HTML.
export function retoChartSVG(points, {firstWeek, lastWeek, max, measure = 'ritmo', who = ''} = {}) {
  const W = 248, H = 104, L = 28, R = 40, T = 12, B = 22, pw = W - L - R, ph = H - T - B;
  const top = measure === 'precision' ? 100 : max, color = RETO_CHART_COLORS[measure];
  const value = (p) => (measure === 'precision' ? (p.precision ?? 0) * 100 : p.ritmo);
  const span = lastWeek - firstWeek;
  const x = (week) => (lastWeek === firstWeek ? L + pw / 2 : L + ((week - firstWeek) / span) * pw);
  const y = (v) => T + ph * (1 - Math.min(top, Math.max(0, v)) / top);
  const unit = measure === 'precision' ? '%' : '';
  const text = (p) => (measure === 'precision' ? `Semana ${p.week}: ${Math.round(value(p))}% de precisión (${p.correct} de ${p.answered})` : `Semana ${p.week}: ${fmt(p.ritmo)} aciertos por minuto (${p.correct} aciertos)`);
  // La línea une sólo semanas seguidas: una semana sin reto deja un hueco, no una pendiente inventada.
  let path = '';
  points.forEach((p, i) => { path += `${i && p.week - points[i - 1].week === 1 ? 'L' : 'M'}${x(p.week).toFixed(1)} ${y(value(p)).toFixed(1)}`; });
  const weeks = span <= 7 ? Array.from({length: span + 1}, (_, i) => firstWeek + i) : [firstWeek, lastWeek];
  const last = points.at(-1);
  const label = `${measure === 'precision' ? 'Precisión' : 'Aciertos por minuto'}${who ? ' de ' + who : ''}: ${points.map((p) => `semana ${p.week}, ${measure === 'precision' ? Math.round(value(p)) + '%' : fmt(p.ritmo)}`).join('; ')}.`;
  return `<svg class="reto-chart reto-chart-${measure}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label.replace(/"/g, '&quot;')}">
<g class="reto-chart-grid"><line x1="${L}" x2="${L + pw}" y1="${y(top)}" y2="${y(top)}"/><line x1="${L}" x2="${L + pw}" y1="${y(top / 2)}" y2="${y(top / 2)}"/><line class="base" x1="${L}" x2="${L + pw}" y1="${y(0)}" y2="${y(0)}"/></g>
<g class="reto-chart-axis"><text x="${L - 5}" y="${y(top) + 3.5}" text-anchor="end">${top}${unit}</text><text x="${L - 5}" y="${y(top / 2) + 3.5}" text-anchor="end">${top / 2}${unit}</text><text x="${L - 5}" y="${y(0) + 3.5}" text-anchor="end">0</text>${weeks.map((w) => `<text x="${x(w).toFixed(1)}" y="${H - 6}" text-anchor="middle">S${w}</text>`).join('')}</g>
<path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
${points.map((p) => `<g class="reto-chart-point" tabindex="0" data-tip="${text(p)}"><circle class="hit" cx="${x(p.week).toFixed(1)}" cy="${y(value(p)).toFixed(1)}" r="12"/><circle class="dot" cx="${x(p.week).toFixed(1)}" cy="${y(value(p)).toFixed(1)}" r="4.5" fill="${color}"/><title>${text(p)}</title></g>`).join('')}
${last ? `<text class="reto-chart-end" x="${(x(last.week) + 9).toFixed(1)}" y="${(y(value(last)) + 4).toFixed(1)}">${measure === 'precision' ? Math.round(value(last)) + '%' : fmt(last.ritmo)}</text>` : ''}
</svg>`;
}
