import {interpolarInterfaz} from './interfaz-html.js';
import {workshopView as textoUI, workshopViewHTML as rotulosUI} from './interfaz-es-juegos.js';
import {explanationQuestion, itemPicture, workshopHint} from './workshop-language.js';
import {artIcon,workshopArt} from './art.js';
import {normalizeEnrollment} from './enrollment.js';
import {narrate} from './narration.js';
import {
  FREE_PROJECTS as PROJECTS,
  newWorkshop,
  currentMission,
  applyWorkshopAction,
  workshopSummary,
  missionFor,
} from "./workshop.js";
const DATA_DEFAULT = ["Peras", "Manzanas", "Ciruelas"];
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const button = (text, attributes = "", className = "soft-button") =>
  `<button class="${className}" ${attributes}>${text}</button>`;
const dots = (n) =>
  Array.from({ length: n }, () => '<i aria-hidden="true"></i>').join("");
function stepper(key, value, label) {
  return `<div class="project-stepper"><span>${label}</span><div>${button("−", `data-project-change="${key}" data-delta="-1" aria-label="Quitar uno: ${label}"`)}<output aria-label="${label}">${value}</output>${button("+", `data-project-change="${key}" data-delta="1" aria-label="Añadir uno: ${label}"`)}</div>${key === "value" ? `<div>${button("−5", `data-project-change="${key}" data-delta="-5" aria-label="Quitar cinco: ${label}"`)}${button("+5", `data-project-change="${key}" data-delta="5" aria-label="Añadir cinco: ${label}"`)}</div>` : ""}</div>`;
}
function picturedGroup(count, item, label) {
  const [asset, noun] = { beans: ["frijol", "Semilla"], eggs: ["huevo", "Huevo"], hens: ["gallina", "Gallina"] }[item];
  const pictures = Array.from({ length: count }, () =>
    `<img src="./assets/aula/${asset}.webp" alt="${noun}" draggable="false">`).join("");
  return `<section class="first-collection"><h3>${label}</h3><div class="first-pieces">${pictures || `<span class="sr-only">${rotulosUI.vacio}</span>`}</div></section>`;
}

function adjustPart(key, delta, label, disabled) {
  return button(label, `data-project-change="${key}" data-delta="${delta}" ${disabled ? "disabled" : ""}`);
}

function firstGradeBoard(m, x) {
  if (m.kind === "nestCollection") {
    return `<div class="first-pair">${picturedGroup(m.target, "hens", "Gallinas")}${picturedGroup(x.value, "eggs", "Tu nido")}</div>
      <div class="first-controls">${adjustPart("value", 1, "Poner un huevo", x.value >= m.target + 2)}
      ${adjustPart("value", -1, "Quitar un huevo", x.value === 0)}</div>`;
  }
  if (m.kind === "repairSharing") {
    const right = m.total - x.left;
    return `<div class="first-pair">${picturedGroup(x.left, "beans", "Cesta izquierda")}${picturedGroup(right, "beans", "Cesta derecha")}</div>
      <div class="first-controls">${adjustPart("left", -1, "Pasar una semilla a la derecha", x.left === 0)}
      ${adjustPart("left", 1, "Pasar una semilla a la izquierda", right === 0)}</div>`;
  }
  const parts = [["left", "izquierda"], ["right", "derecha"]].map(([key, side]) =>
    `<div>${picturedGroup(x[key], "beans", "Tu cesta " + side)}<div class="first-controls">
    ${adjustPart(key, 1, rotulosUI.anadirALa + side, x[key] === m.total)}
    ${adjustPart(key, -1, "Quitar de la " + side, x[key] === 0)}</div></div>`).join("");
  return `<div class="first-pair first-example">${picturedGroup(m.example, "beans", rotulosUI.asiQuedoUnaCesta)}
    ${picturedGroup(m.total - m.example, "beans", rotulosUI.asiQuedoLaOtra)}</div><div class="first-pair">${parts}</div>`;
}

function checkedFeedback(m, x) {
  if (m.kind === "nestCollection") return x.value < m.target ? "Quedaron gallinas sin huevo. Pon los que faltan." : textoUI.hayHuevosDeMasQuitaLosQueSobran;
  if (m.kind === "repairSharing") {
    const side = x.left * 2 > m.total ? "izquierda" : "derecha";
    return interpolarInterfaz(textoUI.laCestaQuedoConMasSemillasPuedesMoverUna, `${side}`);
  }
  if (m.kind === "otherPartition") {
    if (x.left + x.right !== m.total) return x.left + x.right < m.total ? textoUI.tuRepartoTeniaMenosSemillasQueElDeArriba : textoUI.tuRepartoTeniaMasSemillasQueElDeArriba;
    if (!x.left || !x.right) return textoUI.habiaUnaCestaVaciaPonSemillasEnLasDos;
    return "Usaste las mismas dos partes que arriba. Prueba con dos cantidades distintas a las de arriba.";
  }
  return textoUI.todaviaNoPruebaOtraVez;
}

export function modelHTML(m, x) {
  if (m.version === 3) return firstGradeBoard(m, x);
  if (m.kind === "balance")
    return `<div class="project-balance"><div><span>${m.unit === "canicas" ? rotulosUI.loQueTieneLeo : m.unit === "semillas" ? rotulosUI.loQueNecesitaLaBolsa : rotulosUI.loQueHayALaIzquierda}</span><strong>${m.total}</strong><div class="project-pebbles" data-unit="${esc(m.unit || 'piedras')}">${dots(m.total)}</div></div><b aria-hidden="true">${!m.unit || m.unit === "piedras" ? "⚖" : "→"}</b><div><span>${interpolarInterfaz(rotulosUI.habiaAgregaste, `${m.a}`, `${x.value}`)}</span><strong>${m.a + x.value}</strong><div class="project-pebbles" data-unit="${esc(m.unit || 'piedras')}">${dots(m.a + x.value)}</div></div></div>${stepper("value", x.value, interpolarInterfaz(rotulosUI.queAnades, `${cap(m.unit || "piedras")}`))}`;
  if (m.kind === "sharing") {
    const item = m.item || "frutos", container = m.container || "Cesta";
    const picture = {Maceta:"maceta", Estuche:"estuche", Cesta:"cesta"}[container] || "cesta";
    const left = m.total - x.baskets.reduce((sum, count) => sum + count, 0);
    return `<p class="project-stock">${cap(item)} por repartir: <strong>${left}</strong></p>
      <div class="project-baskets illustrated-baskets" data-containers="${x.baskets.length}">${x.baskets.map((n, i) => `
        <section><h3><img class="vessel" src="./assets/aula/${picture}.webp" alt="">${container} ${i + 1}</h3>
        <div class="project-fruits counted-objects" data-picture="${itemPicture(item)}" role="img" aria-label="${container} ${i + 1}: ${n}">
          ${dots(n)}</div><strong>${n}</strong><div>
        ${button("−", `data-project-basket="${i}" data-delta="-1" aria-label="Quitar de ${container.toLowerCase()} ${i+1}"`)}
        ${button("+", `data-project-basket="${i}" data-delta="1" aria-label="Agregar a ${container.toLowerCase()} ${i+1}"`)}
        </div></section>`).join("")}</div>`;
  }
  if (m.kind === "array" || m.kind === "measure")
    return `${m.item === "huevos" ? '<img class="farm-hen" src="./assets/aula/gallina.webp" alt="">' : ""}<div data-picture="${itemPicture(m.item)}" class="project-garden ${m.kind === "measure" ? "with-fence" : ""}" style="--cols:${x.columns};--rows:${x.rows}" role="img" aria-label="${x.rows} ${x.rows === 1 ? "fila" : "filas"} y ${x.columns} ${x.columns === 1 ? "columna" : "columnas"}: ${x.rows * x.columns} ${x.rows * x.columns === 1 ? rotulosUI.cuadroDeSuperficie : rotulosUI.cuadrosDeSuperficie}">${Array.from({ length: x.rows * x.columns }, () => `<i aria-hidden="true"></i>`).join("")}</div><p class="project-model-caption">${x.rows} ${x.rows === 1 ? "fila" : "filas"} × ${x.columns} ${x.columns === 1 ? "columna" : "columnas"} · ${x.rows * x.columns} ${x.rows * x.columns === 1 ? (m.kind === "array" ? ({sillas:"silla", huevos:"huevo", plantas:"planta"}[m.item] || "planta") : rotulosUI.cuadroDeSuperficie) : m.kind === "array" ? m.item || "plantas" : rotulosUI.cuadrosDeSuperficie}</p><div class="project-steppers">${stepper("rows", x.rows, "Filas")}${stepper("columns", x.columns, "Columnas")}</div>${m.kind === "measure" ? stepper("value", x.value, cap(m.unit || "tramos de cerca")) : ""}`;
  if (m.kind === "fraction")
    return `<div class="project-bread" style="--bread-cols:${m.parts === 6 ? 3 : Math.min(4, m.parts)}" role="group" aria-label="${m.whole === "tortilla" ? rotulosUI.unaTortilla : m.whole === "amaranto" ? rotulosUI.unaBarraDeAmaranto : rotulosUI.unPan} con ${m.parts} partes iguales">${Array.from({ length: m.parts }, (_, i) => button(`<span aria-hidden="true">${x.selected.includes(i) ? "✓" : "▧"}</span><small>Parte ${i + 1}</small>`, `data-project-select="${i}" aria-pressed="${x.selected.includes(i)}"`, "bread-piece")).join("")}</div><p class="project-model-caption">Seleccionaste ${x.selected.length} de ${m.parts} partes.</p>`;
  if (m.kind === "data")
    return `<div class="project-chart" role="group" aria-label="${(m.categories || DATA_DEFAULT).join(", ")}">${m.values.map((n, i) => button(`<strong>${n}</strong><span class="project-bar" style="--height:${n * 8}px" aria-hidden="true"></span><span>${(m.categories || DATA_DEFAULT)[i]}</span>`, `data-project-select="${i}" aria-pressed="${x.selected.includes(i)}"`, "chart-column")).join("")}</div>${stepper("value", x.value, m.question === "total" ? "Total de las dos cantidades" : "Diferencia entre las dos cantidades")}`;
  if (m.kind === "pattern")
    return `<div class="project-lights" aria-label="${rotulosUI.serieYDosLugaresPorCompletar}">${[...m.sequence, x.selected[0] ?? "?", x.selected[1] ?? "?"].map((n) => `<span>${n}</span>`).join("")}</div><p>${rotulosUI.tocaLasFichasEnOrdenVuelveATocar}</p><div class="project-tiles">${m.tiles.map((n) => button(n, `data-project-select="${n}" aria-pressed="${x.selected.includes(n)}"`)).join("")}</div>`;
  const total = x.path.reduce((a, b) => a + (b ?? 0), 0);
  return `<div class="project-route">${m.paths.map((paths, i) => `<section><span>Etapa ${i + 1}</span>${paths.map((n) => button(`${n} ${m.unit || textoUI.pasos}`, `data-project-path="${i}" data-value="${n}" aria-pressed="${x.path[i] === n}"`)).join("")}</section>`).join("")}</div><div class="project-distance"><span>${rotulosUI.salida}</span><meter min="0" max="${m.target + 10}" value="${total}" aria-label="${cap(m.unit || rotulosUI.pasos)} seleccionados"></meter><strong>${total} / ${m.target} ${m.unit || rotulosUI.pasos}</strong></div>`;
}
export function modelEvidenceText(m, x) {
  if (!x) return textoUI.noSeGuardoUnaRespuesta;
  if (m.kind === "nestCollection") return interpolarInterfaz(textoUI.gallinasEnLaLaminaHuevosColocados, `${m.target}`, `${x.value}`);
  if (m.kind === "repairSharing") return `Reparto inicial: ${m.initial.left} y ${m.total - m.initial.left}. Reparto comprobado: ${x.left} y ${m.total - x.left}.`;
  if (m.kind === "otherPartition") return `Reparto de muestra: ${m.example} y ${m.total - m.example}. Partes construidas: ${x.left} y ${x.right}. Total construido: ${x.left + x.right}.`;
  if (m.kind === "balance") return interpolarInterfaz(textoUI.inicialesAnadidasObjetivo, `${m.a}`, `${x.value}`, `${m.a + x.value}`, `${m.total}`);
  if (m.kind === "sharing") return `${x.baskets.map((n, i) => `${m.container || "Cesta"} ${i + 1}: ${n}`).join("; ")}. Repartidos: ${x.baskets.reduce((a, b) => a + b, 0)} de ${m.total}.`;
  if (m.kind === "array" || m.kind === "measure") return `${x.rows} ${x.rows === 1 ? "fila" : "filas"} × ${x.columns} ${x.columns === 1 ? "columna" : "columnas"} = ${x.rows * x.columns} ${x.rows * x.columns === 1 ? (m.kind === "array" ? ({sillas:"silla", huevos:"huevo", plantas:"planta"}[m.item] || "planta") : rotulosUI.cuadroDeSuperficie) : m.kind === "array" ? m.item || "plantas" : rotulosUI.cuadrosDeSuperficie}.${m.kind === "measure" ? ` Cerca propuesta: ${x.value} ${x.value === 1 ? "tramo" : "tramos"}.` : ""}`;
  if (m.kind === "fraction") return `${x.selected.length} de ${m.parts} partes; partes elegidas: ${x.selected.length ? x.selected.map(n => n + 1).join(", ") : "ninguna"}.`;
  if (m.kind === "data") return interpolarInterfaz(textoUI.datosCategoriasElegidas, `${m.values.map((n, i) => `${(m.categories || DATA_DEFAULT)[i]} ${n}`).join(", ")}`, `${x.selected.length ? x.selected.map(i => (m.categories || DATA_DEFAULT)[i]).join(" y ") : "ninguna"}`, `${m.question === "total" ? "total propuesto" : "diferencia propuesta"}`, `${x.value}`);
  if (m.kind === "pattern") return interpolarInterfaz(textoUI.serieInicialContinuacionElegidaEnOrden, `${m.sequence.join(", ")}`, `${x.selected.length ? x.selected.join(", ") : rotulosUI.sinElegir}`);
  return `${x.path.map((n, i) => `Etapa ${i + 1}: ${n === null ? rotulosUI.sinElegir : n}`).join("; ")}. Total elegido: ${x.path.reduce((a, b) => a + (b ?? 0), 0)}; objetivo: ${m.target}.`;
}
function checksEvidenceHTML(m, checks) {
  if (!checks.length) return `<p>${rotulosUI.sinComprobacionRegistradaEnEstaFaseNoPermite}</p>`;
  return `<ol class="project-checks">${checks.map((check, i) => `<li><strong>${interpolarInterfaz(rotulosUI.comprobacion, `${i + 1}`, `${check.correct ? rotulosUI.cumpleLaCondicion : rotulosUI.aunNoCumpleLaCondicion}`)}</strong> ${esc(modelEvidenceText(m, check.model))}</li>`).join("")}</ol>`;
}
function projectEvidenceHTML(s, r, i) {
  const original = missionFor(s, r.kind, r.seed);
  const probe = r.verification ? missionFor(s, r.kind, r.verification.seed) : null;
  return `<details class="project-record"><summary>${interpolarInterfaz(rotulosUI.reto, `${i + 1}`, `${esc(PROJECTS[r.kind].short)}`, `${r.phase === "done" ? "resuelto" : rotulosUI.enProceso}`)}</summary><p><strong>${rotulosUI.consignaInicial}</strong> ${esc(original.prompt)}</p><p>${interpolarInterfaz(rotulosUI.pistaRegistradaEnElProyectoEsteFormatoNoSepara, `${r.hint ? rotulosUI.si : "no"}`)}</p><h4>${rotulosUI.primerIntento}</h4>${checksEvidenceHTML(original, r.checks)}<h4>${rotulosUI.explicacionesElegidas}</h4>${r.reasonAttempts.length ? `<ol>${r.reasonAttempts.map(n => `<li>${esc(original.reasons[n])} <span class="project-evidence-label">(${n === original.reason ? rotulosUI.correspondeAlModelo : rotulosUI.noCorrespondeAlModelo})</span></li>`).join("")}</ol>` : `<p>${rotulosUI.sinEleccionRegistrada}</p>`}${probe ? `<section class="project-probe"><h4>${rotulosUI.comprobacionPosteriorConOtroReto}</h4><p>${esc(probe.prompt)}</p><p>${interpolarInterfaz(rotulosUI.estaComprobacionNoAcreditaPorSiSolaTransferenciaIndependiente, `${r.verification.hintAtStart === true ? rotulosUI.laPistaYaEstabaAbiertaAlIniciarEsta : r.verification.hintAtStart === false ? rotulosUI.noConstabaUnaPistaAbiertaAlIniciarEsta : rotulosUI.noConstaSiLaPistaEstabaAbiertaAl}`)}</p>${checksEvidenceHTML(probe, r.verification.checks)}</section>` : `<p>${rotulosUI.noSeRegistroUnaComprobacionPosterior}</p>`}<p><strong>${rotulosUI.notaPropiaOpcional}</strong> ${r.explanation ? esc(r.explanation) : rotulosUI.sinNotaRegistradaNoAfectaAlResultado}</p><p class="micro">${rotulosUI.lasExplicacionesElegidasSonOpcionesDelSistemaLa}</p></details>`;
}
export function workshopProgressHTML(history = []) {
  if (!history.length) return "";
  const last = history.slice(-6).reverse();
  return `<section class="panel project-history"><h2>${rotulosUI.proyectosDeRazonamiento}</h2><p>${rotulosUI.aquiPuedesRevisarQueHizoElAlumnoQue}</p>${history.length > 6 ? `<p class="micro">${interpolarInterfaz(rotulosUI.estaVistaMuestraLasUltimas6DeSesionesDisponibles, `${history.length}`)}</p>` : ""}${last
    .map((s) => {
      const v = workshopSummary(s);
      return `<article><strong>${esc(s.focus === "all" ? textoUI.expedicionDeOchoProyectos : PROJECTS[s.focus].name)} · Nivel ${s.level}</strong><p class="micro">${interpolarInterfaz(rotulosUI.sesionInicioCierre, `${esc(s.id)}`, `${esc(s.startedAt)}`, `${esc(s.completedAt||"pendiente")}`)}</p><p>${interpolarInterfaz(rotulosUI.retosResueltosConModeloYExplicacionElegidaCorrectosAl, `${v.completed}`, `${s.records.length}`, `${v.independent}`, `${v.verified}`)}</p><details><summary>${rotulosUI.verLasRespuestasYExplicacionesDeCadaReto}</summary>${s.records.map((r, i) => projectEvidenceHTML(s, r, i)).join("")}</details></article>`;
    })
    .join(
      "",
    )}<p class="micro">${rotulosUI.describeEstasTareasNoAcreditaDominioGeneralNi}</p></section>`;
}
export function workshopHTML(state) {
  const s = state.workshop;
  if (!s)
    return `<section class="project-hub"><header class="project-hero"><span class="eyebrow">${rotulosUI.elTallerDeLasIdeas}</span><h1>${rotulosUI.eligeUnTallerParaEmpezar}</h1><p>${rotulosUI.enCadaTallerPuedesProbarUnaIdeaComprobarla}</p></header><div class="project-start panel"><label>${rotulosUI.dificultad}<select id="project-level">${[1, 2, 3, 4].map((l) => `<option value="${l}" ${l === (state.workshopLevel || 1) ? "selected" : ""}>Nivel ${l}</option>`).join("")}</select></label>${button("Comenzar los ocho proyectos", 'data-project-new="all"', "primary")}<p>${rotulosUI.losNivelesCambianLasCantidadesNoEquivalenA}</p></div><section class="panel packets-invite">${artIcon("sharing")}<span class="eyebrow">${rotulosUI.nuevaMision}</span><h2>${rotulosUI.prepararPaquetesParaCompartir}</h2><p>${rotulosUI.armaPaquetesIgualesYDecideQueHacerCon}</p><a class="primary" href="#mision">${rotulosUI.abrirLaMision}</a></section><div class="project-catalog">${Object.keys(PROJECTS).map((k) => `<article>${workshopArt(k)}<span class="project-icon" aria-hidden="true">${artIcon(k)}</span><h2>${PROJECTS[k].name}</h2><p>${PROJECTS[k].skill}.</p>${button("Comenzar ocho retos", `data-project-new="${k}"`)}</article>`).join("")}</div><section class="panel"><h2>${rotulosUI.problemasParaPensar}</h2><p>${rotulosUI.leeUnaSituacionPiensaQueTePideY}</p>${button(rotulosUI.jugarProblemasParaPensar, 'id="reasoning-bank"', "secondary")}</section>${workshopProgressHTML(state.workshopHistory)}<a class="secondary" href="#explorar">${rotulosUI.volverALosCaminos}</a></section>`;
  if (s.completedAt) {
    const v = workshopSummary(s);
    return `<section class="project-finish"><span class="project-icon" aria-hidden="true">✿</span><span class="eyebrow">${rotulosUI.proyectoCompletado}</span><h1>${rotulosUI.elBosqueTieneNuevasIdeas}</h1><p>${rotulosUI.resolvisteOchoRetosYElegisteComoExplicarTus}</p><div class="project-evidence"><div><strong>${v.independent}/8</strong><span>${rotulosUI.retosResueltosYExplicadosAlPrimerIntentoSin}</span></div><div><strong>${v.verified}</strong><span>${rotulosUI.comprobacionesConUnRetoDiferente}</span></div></div>${workshopProgressHTML([s])}<div class="button-row">${button("Elegir otro proyecto", "data-project-hub", "primary")}<a class="secondary" href="#progreso">${rotulosUI.verMiProgreso}</a>${button("Descargar evidencias", "data-project-export")}</div></section>`;
  }
  const r = s.records[s.index],
    m = currentMission(s),
    info = PROJECTS[r.kind],
    original = missionFor(s, r.kind, r.seed),
    checks = r.phase === "verify" ? r.verification.checks : r.checks;
  const last = checks.at(-1),
    locked = ["explain", "done"].includes(r.phase);
  return `<section class="project-game"><header class="project-top"><div><span class="eyebrow">PROYECTO ${s.index + 1} DE 8 · NIVEL ${s.level}</span><h1>${info.name}</h1></div><a class="soft-button" href="#explorar" aria-label="${rotulosUI.pausarYGuardar}">${rotulosUI.pausar}</a></header><ol class="project-map" aria-label="${rotulosUI.progresoDeLosOchoProyectos}">${s.records.map((p, i) => `<li ${i === s.index ? 'aria-current="step"' : ""} class="${p.phase === "done" ? "complete" : ""}"><span aria-hidden="true">${artIcon(p.kind)}</span><span class="sr-only">${PROJECTS[p.kind].short}: ${p.phase === "done" ? "completado" : i === s.index ? "actual" : "pendiente"}</span></li>`).join("")}</ol><div class="project-task">${r.phase === "build" ? "" : `<span class="project-phase">${r.phase === "verify" ? rotulosUI.unRetoNuevo : r.phase === "explain" ? rotulosUI.eligeUnaExplicacion : rotulosUI.loLograste}</span>`}<div class="project-ask"><h2 tabindex="-1" id="project-prompt">${esc(m.prompt)}</h2><button class="soft-button project-listen" data-listen="prompt" aria-label="${rotulosUI.escucharLaConsigna}">🔊</button></div><div class="project-model ${locked ? "model-locked" : ""}"><fieldset ${locked ? "disabled" : ""}><legend class="sr-only">${rotulosUI.tuRespuesta}</legend>${modelHTML(m, r.model)}</fieldset></div>${["build", "verify"].includes(r.phase) ? `<div class="project-controls">${button("Comprobar", 'data-project-check aria-label="Comprobar mi respuesta"', "primary")}${button("Una pista", "data-project-hint")}${button("↺", 'data-project-reset aria-label="Volver a empezar"')}</div><p class="project-feedback" role="status">${last && !last.correct ? checkedFeedback(m, last.model) : ""}</p>${r.hint ? `<aside class="hint-box"><p>${esc(workshopHint(m))}</p></aside>` : ""}` : ""}${r.phase === "explain" ? `<section class="project-explain"><div class="project-ask"><h3>${esc(explanationQuestion(original))}</h3><button class="soft-button project-listen" data-listen="reasons" aria-label="${rotulosUI.escucharLasExplicaciones}">🔊</button></div><div>${original.reasons.map((text, i) => button(`<b aria-hidden="true">${i + 1}</b> ${esc(text)}`, `data-project-reason="${i}" ${r.reasonAttempts.includes(i) ? "disabled" : ""}`)).join("")}</div><p role="status">${r.reasonAttempts.length ? rotulosUI.miraLoQueHicisteYEligeLaExplicacion : ""}</p></section>` : ""}${r.phase === "done" ? `<section class="project-discovery" role="status"><h3>${rotulosUI.laIdeaQueEncontraste}</h3><p>${esc(m.reasons[m.reason])}</p>${r.verification ? `<p>${rotulosUI.despuesResolvisteOtroRetoConCantidadesDiferentes}</p>` : ""}<label for="project-note">${rotulosUI.cuentaloConTusPalabrasOExplicaloAOtra}</label><textarea id="project-note" maxlength="600" rows="3" placeholder="${rotulosUI.loResolviAsi}">${esc(r.explanation)}</textarea>${button(s.index === 7 ? "Guardar mis descubrimientos" : rotulosUI.irAlSiguienteProyecto, "data-project-next", "primary")}</section>` : ""}</div><p class="micro">${rotulosUI.puedesTomarteElTiempoQueNecesites}</p></section>`;
}
export function bindWorkshop(root, state, { save, render, bank, download }) {
  root.querySelector("#project-level")?.addEventListener("change", (e) => {
    state.workshopLevel = Number(e.target.value);
    save();
  });
  root.querySelector("#reasoning-bank")?.addEventListener("click", bank);
  // C22: every instruction can be heard (children who are still learning to read).
  root.querySelectorAll("[data-listen]").forEach((b) =>
    b.addEventListener("click", () => {
      const s = state.workshop, m = s && currentMission(s), r = s?.records[s.index];
      if (!m) return;
      const text = b.dataset.listen === "reasons"
        ? explanationQuestion(m) + " " + missionFor(s, r.kind, r.seed).reasons.map((t, i) => interpolarInterfaz(textoUI.opcion, `${i + 1}`, `${t}`)).join(". ")
        : m.prompt;
      if (!narrate(text)) {
        const status = root.querySelector(".project-feedback,.project-explain [role=status]");
        if (status) status.textContent = textoUI.esteDispositivoNoTieneVozEnEspanolPide;
      }
    }),
  );
  root.querySelector("#project-note")?.addEventListener("input", (e) => {
    applyWorkshopAction(state.workshop, {
      type: "note",
      value: e.target.value,
    });
    save();
  });
  root.querySelectorAll("[data-project-new]").forEach((b) =>
    b.addEventListener("click", () => {
      state.workshop = newWorkshop(
        state.workshopLevel || 1,
        crypto.getRandomValues(new Uint32Array(1))[0],
        b.dataset.projectNew,
      );
      state.workshop.enrollment=normalizeEnrollment(state.enrollment);
      save();
      render();
      window.scrollTo(0, 0);
    }),
  );
  root.querySelector("[data-project-hub]")?.addEventListener("click", () => {
    state.workshop = null;
    save();
    render();
    window.scrollTo(0, 0);
  });
  root
    .querySelector("[data-project-export]")
    ?.addEventListener("click", () =>
      download(
        "sendero-proyectos.json",
        JSON.stringify(
          {
            schema: "sendero.workshop-report.v1",
            profile: state.profile,
            projects: state.workshopHistory || [],
          },
          null,
          2,
        ),
        "application/json",
      ),
    );
  for (const b of root.querySelectorAll(
    "[data-project-change],[data-project-basket],[data-project-select],[data-project-path],[data-project-check],[data-project-reset],[data-project-hint],[data-project-reason],[data-project-next]",
  ))
    b.addEventListener("click", () => {
      const action = workshopControlAction(b.dataset);
      const phase = state.workshop.records[state.workshop.index].phase,
        oldIndex = state.workshop.index;
      if (!applyWorkshopAction(state.workshop, action)) return;
      if (state.workshop.completedAt) {
        state.workshopHistory ??= [];
        if (!state.workshopHistory.some((s) => s.id === state.workshop.id))
          state.workshopHistory.push(structuredClone(state.workshop));
      }
      save();
      const focus = workshopControlIdentity(b.dataset);
      render();
      if (
        state.workshop.index !== oldIndex ||
        state.workshop.records[state.workshop.index].phase !== phase
      ) {
        root.querySelector("#project-prompt")?.focus({ preventScroll: true });
        if (action.type === "next") window.scrollTo(0, 0);
      } else {
        const restored = [...root.querySelectorAll("button")]
          .find((el) => !el.disabled && workshopControlIdentity(el.dataset) === focus);
        (restored || root.querySelector("#project-prompt"))?.focus({ preventScroll: true });
      }
    });
}

export function workshopControlIdentity(d) {
  const action = workshopControlAction(d);
  return action ? JSON.stringify(action) : null;
}
export function workshopControlAction(d) {
  if (!Object.keys(d).some((k) => k.startsWith("project"))) return null;
  return d.projectChange !== undefined
    ? { type: "change", key: d.projectChange, delta: Number(d.delta) }
    : d.projectBasket !== undefined
      ? {
          type: "basket",
          index: Number(d.projectBasket),
          delta: Number(d.delta),
        }
      : d.projectSelect !== undefined
        ? { type: "select", value: Number(d.projectSelect) }
        : d.projectPath !== undefined
          ? {
              type: "path",
              index: Number(d.projectPath),
              value: Number(d.value),
            }
          : d.projectReason !== undefined
            ? { type: "reason", value: Number(d.projectReason) }
            : {
                type:
                  d.projectCheck !== undefined
                    ? "check"
                    : d.projectReset !== undefined
                      ? "reset"
                      : d.projectHint !== undefined
                        ? "hint"
                        : "next",
              };
}
