import {interpolarInterfaz} from './interfaz-html.js';
import {cloudView as textoUI, cloudViewHTML as rotulosUI} from './interfaz-es-alumno.js';
import {spanishError} from './spanish-error.js';
import { saveCloudCopy, restoreCloudCopy } from "./cloud.js";
import { classroomRequest } from "./classroom.js";
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function cloudProfileHTML(profile, state) {
  return `<section class="panel"><h2>${rotulosUI.continuarEnOtroDispositivo}</h2><p>${rotulosUI.puedesUsarTuCopiaProtegidaDescargadaOUna}</p>${profile && state.classroom ? `<form id="cloud-save" class="profile-form"><p>${rotulosUI.destino} <strong>${esc(new URL(state.classroom.endpoint).host)}</strong>${rotulosUI.seGuardaranEstePerfilSusProyectosYSu}</p><label>${rotulosUI.contrasenaDeLaCopiaRemota}<input name="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><button class="primary">${rotulosUI.guardarCopiaCifradaEnElAula}</button><p>${interpolarInterfaz(rotulosUI.versionConfirmadaSiOtroEquipoGuardoCambiosSeDetendra, `${Number(state.cloudRevision) || 0}`)}</p></form>` : ""}<details><summary>${rotulosUI.recuperarUnaCopiaDelAula}</summary><form id="cloud-restore" class="profile-form"><p>${rotulosUI.utilizaLaMismaInvitacionYLaContrasenaDe}</p><label>${rotulosUI.invitacionDelAula}<input name="invitation" type="file" accept=".json,application/json" required></label><label>${rotulosUI.contrasenaDeLaCopiaRemota}<input name="password" type="password" minlength="10" maxlength="128" autocomplete="current-password" required></label><label>${rotulosUI.nuevaContrasenaLocal}<input name="new-password" type="password" minlength="6" maxlength="128" autocomplete="new-password" required></label><button class="secondary">${rotulosUI.recuperarDesdeMiAula}</button></form></details><p id="cloud-status" role="status"></p><p class="micro">${rotulosUI.tuEligesCuandoGuardarUnaCopiaYCuando}</p></section>`;
}
export function classroomRosterHTML(state) {
  const link = state.classroom;
  if (!link) return "";
  if (link.role === "student")
    return `<section class="panel"><label><input id="include-projects" type="checkbox" ${link.includeProjects ? "checked" : ""}> ${rotulosUI.compartirTambienMisTalleresLibresYSusNotas}</label><label><input id="include-multiplayer" type="checkbox" ${link.includeMultiplayer?"checked":""}> ${rotulosUI.compartirMisParticipacionesMultijugadorYSuAdscripcionEscolar}</label><p>${rotulosUI.lasParticipacionesSeRecibenPorSeparadoNoIncluyen}</p>${link.capabilities?.includes('multiplayer')?'':`<p>${rotulosUI.elAulaTodaviaNoHaConfirmadoSoportePara}</p>`}<p>${rotulosUI.esteControlCorrespondeSoloALosTalleresLibres}</p></section>`;
  if (!link.capabilities?.includes("students")) return "";
  return `<section class="panel"><h2>${rotulosUI.participantesDeEstaAula}</h2><p>${rotulosUI.cadaEstudianteEntraConSuPropiaInvitacionSe}</p><button id="create-student-invitation" class="secondary">${rotulosUI.crearUnaInvitacionDeEstudiante}</button><p id="roster-status" role="status"></p>${(link.students || []).map((s) => `<div class="session-row"><span>${s.profile ? "Perfil " + esc(s.profile.slice(0, 8).toUpperCase()) : rotulosUI.invitacionAunSinVincular} · ${esc(s.id.slice(0, 8))}${s.enrollment?`<br><small>${[s.enrollment.school,s.enrollment.grade,s.enrollment.group,s.enrollment.listNumber===null?'':'Lista '+s.enrollment.listNumber].map(x=>esc(x||'Sin registrar')).join(' · ')}</small>`:''}</span><button class="soft-button" data-revoke-student="${esc(s.id)}">${rotulosUI.revocarAcceso}</button></div>`).join("")}<p class="micro">${rotulosUI.laRevocacionImpideNuevosAccesosYEliminaSu}</p></section>`;
}
export function bindCloud(
  root,
  profile,
  state,
  { save, render, enter, download, sync, isCurrent = () => true },
) {
  const status = (id, message) => {
    if (isCurrent() && root.querySelector(id))
      root.querySelector(id).textContent = message;
  };
  root.querySelector('#include-multiplayer')?.addEventListener('change',e=>{state.classroom.includeMultiplayer=e.target.checked;save();if(e.target.checked)sync();});
  root.querySelector("#include-projects")?.addEventListener("change", (e) => {
    state.classroom.includeProjects = e.target.checked;
    save();
    if (e.target.checked) sync();
  });
  root.querySelector("#cloud-save")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget,
      b = form.querySelector("button"),
      password = new FormData(form).get("password");
    b.disabled = true;
    const destination = state.classroom.token;
    try {
      const result = await saveCloudCopy(profile, state, password);
      if (!isCurrent() || state.classroom?.token !== destination) return;
      state.cloudRevision = result.revision;
      save();
      form.reset();
      status(
        "#cloud-status",
        interpolarInterfaz(textoUI.copiaConfirmadaVersionYaPuedesRecuperarlaEnElOtro, `${result.revision}`),
      );
    } catch (error) {
      status("#cloud-status", spanishError(error));
    } finally {
      b.disabled = false;
    }
  });
  root
    .querySelector("#cloud-restore")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.currentTarget,
        b = form.querySelector("button"),
        data = new FormData(form);
      b.disabled = true;
      try {
        const file = data.get("invitation");
        if (file.size > 10000)
          throw Error(textoUI.laInvitacionEsDemasiadoGrande);
        const invitation = JSON.parse(await file.text());
        const host = new URL(invitation.endpoint).host;
        if (
          !confirm(
            interpolarInterfaz(textoUI.recuperarLaCopiaDesdeSiElPerfilYaExiste, `${host}`),
          )
        )
          return;
        const result = await restoreCloudCopy(
          localStorage,
          invitation,
          data.get("password"),
          data.get("new-password"),
        );
        if (!isCurrent()) return;
        result.state.classroom = result.link;
        enter(result.profile, result.state);
      } catch (error) {
        status("#cloud-status", spanishError(error));
      } finally {
        b.disabled = false;
      }
    });
  root
    .querySelector("#create-student-invitation")
    ?.addEventListener("click", async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const invitation = await classroomRequest(
          state.classroom,
          "/students",
          {},
        );
        invitation.endpoint = state.classroom.endpoint;
        download(
          "sendero-invitacion-estudiante.json",
          JSON.stringify(invitation, null, 2),
          "application/json",
        );
        await sync();
      } catch (error) {
        root.querySelector("#roster-status").textContent = spanishError(error);
      } finally {
        b.disabled = false;
      }
    });
  root.querySelectorAll("[data-revoke-student]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (
        !confirm(
          textoUI.revocarEstaInvitacionSeEliminaraSuCopiaRemota,
        )
      )
        return;
      b.disabled = true;
      try {
        await classroomRequest(state.classroom, "/students/revoke", {
          id: b.dataset.revokeStudent,
        });
        await sync();
      } catch (error) {
        root.querySelector("#roster-status").textContent = spanishError(error);
      } finally {
        b.disabled = false;
      }
    }),
  );
}
