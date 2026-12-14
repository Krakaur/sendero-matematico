import {interpolarInterfaz} from './interfaz-html.js';
import {practiceView as textoUI, practiceViewHTML as rotulosUI} from './interfaz-es-alumno.js';
const safe = (n) => (Number.isInteger(n) && n >= 0 && n <= 50 ? n : 0);
export function calmSceneHTML(trail, index, count=8) {
  const names = {
      bases: [
        textoUI.elNidoDeLosNumeros,
        textoUI.cadaNumeroEncuentraSuLugar,
        "❋",
      ],
      suma: [
        textoUI.elSenderoDeLasSemillas,
        textoUI.cadaRetoHaceCrecerElBosque,
        "✿",
      ],
      resta: [
        textoUI.losPuentesDelRio,
        textoUI.encuentraLoQueQuedaYAbreOtroPaso,
        "⌁",
      ],
      multi: [
        textoUI.elViveroDeLosGrupos,
        textoUI.organizaLasPlantasEnGruposIguales,
        "▦",
      ],
      division: [
        textoUI.elArroyoDeLosRepartos,
        textoUI.reparteEnPartesIgualesYNoDejesANadie,
        "÷",
      ],
      tablas20: [
        textoUI.elInvernaderoGrande,
        textoUI.exploraProductosConGruposMasGrandes,
        "✦",
      ],
    },
    [title, text, icon] = names[trail];
  return `<section class="calm-scene" aria-label="${title}: ${index} de ${count} retos completados"><div><span class="eyebrow">${rotulosUI.aMiRitmo}</span><h2>${title}</h2><p>${text}</p></div><div class="calm-garden" aria-hidden="true">${Array.from({ length: count }, (_, i) => `<span class="${i < index ? "grown" : ""}">${i < index ? icon : "·"}</span>`).join("")}</div></section>`;
}
export function writtenAnswerHTML(q) {
  return `<form id="written-answer" class="written-answer"><label for="written-result">${rotulosUI.escribeElResultado}</label><div><input id="written-result" name="result" type="number" inputmode="numeric" min="0" max="2500" step="1" required autocomplete="off" placeholder="${rotulosUI.resultado}" aria-describedby="feedback"><button class="primary">${rotulosUI.comprobar}</button></div></form>`;
}
export function workbenchHTML(trail, q) {
  if (trail === "division") {
    // C24: repartir el dividendo en grupos iguales y ver si sobra o falta.
    const total = Number.isInteger(q.a) && q.a >= 0 && q.a <= 100 ? q.a : 0,
      groups = Math.max(1, Math.min(10, Number.isInteger(q.b) ? q.b : 1)),
      each = Math.max(0, Math.min(total, Number(q.exploreCount) || 0)),
      used = groups * each;
    return `<aside class="arithmetic-workbench"><h3>${rotulosUI.exploraLaOperacion}</h3><p>${interpolarInterfaz(rotulosUI.reparteEnCambiaLaCantidadDeCadaGrupo, `${total}`, `${total === 1 ? 'elemento' : 'elementos'}`, `${groups === 1 ? rotulosUI.unGrupo : groups + ' grupos iguales'}`)}</p><div class="workbench-model">${Array.from({ length: groups }, (_, i) => `<span><small>${interpolarInterfaz(rotulosUI.grupo, `${i + 1}`)}</small><strong>${each}</strong></span>`).join("")}</div><div class="workbench-controls"><button class="soft-button" data-explore="-1" aria-label="${rotulosUI.quitarUnoDeCadaGrupo}" ${each === 0 ? "disabled" : ""}>−</button><output>${each}</output><button class="soft-button" data-explore="1" aria-label="${rotulosUI.anadirUnoACadaGrupo}" ${used + groups > total ? "disabled" : ""}>+</button></div><p>${interpolarInterfaz(rotulosUI.enCadaGrupoDe, `${groups}`, `${groups === 1 ? rotulosUI.grupo2 : 'grupos'}`, `${each}`, `${used}`, `${total}`, `${used === total ? rotulosUI.noSobraNada : "."}`)}</p><p>${rotulosUI.relacionaEsteModeloConElRetoAbrirloQueda}</p></aside>`;
  }
  const a = safe(q.a),
    b = Math.max(
      0,
      Math.min(
        trail === "resta" ? a : Math.max(20, safe(q.b)),
        Number(q.exploreCount) || 0,
      ),
    ),
    multiply = ["multi", "tablas20"].includes(trail),
    subtract = trail === "resta";
  const value = multiply ? a * b : subtract ? a - b : a + b;
  return `<aside class="arithmetic-workbench"><h3>${rotulosUI.exploraLaOperacion}</h3><p>${multiply ? interpolarInterfaz(rotulosUI.numeroDeGruposCambiaCuantosElementosHayEnCada, `${a}`) : interpolarInterfaz(rotulosUI.empiezaEnCambiaCuantos, `${a}`, `${subtract ? "retiras" : rotulosUI.anades}`)}</p><div class="workbench-model">${multiply ? Array.from({ length: Math.min(a, 20) }, (_, i) => `<span><small>${interpolarInterfaz(rotulosUI.grupo, `${i + 1}`)}</small><strong>${b}</strong></span>`).join("") : `<span class="workbench-start">${a}</span><b>${subtract ? "−" : "+"}</b><span>${b}</span><b>=</b><span class="workbench-result">${value}</span>`}</div><div class="workbench-controls"><button class="soft-button" data-explore="-1" aria-label="${rotulosUI.quitarUnoDelModelo}" ${b === 0 ? "disabled" : ""}>−</button><output>${b}</output><button class="soft-button" data-explore="1" aria-label="${rotulosUI.anadirUnoAlModelo}" ${b === (subtract ? a : Math.min(50, Math.max(20, q.b))) ? "disabled" : ""}>+</button></div>${multiply ? `<p>${interpolarInterfaz(rotulosUI.enCadaGrupo, `${a}`, `${a === 1 ? rotulosUI.grupo2 : 'grupos'}`, `${b}`, `${value}`, `${value === 1 ? 'elemento' : 'elementos'}`)}</p>` : ""}<p>${rotulosUI.relacionaEsteModeloConElRetoAbrirloQueda}</p></aside>`;
}
