import {togetherProfiles as textoUI, togetherProfilesHTML as rotulosUI} from './interfaz-es-conjunto.js';
import {spanishError} from './spanish-error.js';
import { profileList, profileKey, loginProfile } from "./profiles.js";
import { normalizeEnrollment, escapeHTML as esc } from "./enrollment.js";
import {
  participationRecord,
  mergeMultiplayer,
} from "./multiplayer-records.js";
import { exchangeClassroom, applyExchange } from "./classroom.js";
import {VERSION} from './core.js';
import {browserEnv,techContext,usageStart,usageAdd,usageEnd} from './usage.js';
import {projectCounts,questionCounts} from './practice-dose.js';
import {createAndroidDeliveryJournal} from './android-delivery-journal.js';

// These bindings belong to this tab only. Never attach them to a room snapshot.
export function togetherProfiles(storage, tabStorage, onChange) {
  const deliveryJournal = createAndroidDeliveryJournal(globalThis.SenderoAndroid);
  const snapshots = new Map();
  const key = "sendero.together.profiles";
  let bindings = [null, null, null, null],
    captured = null,
    message = "",
    persistError = false;
  const processed = new Set(),
    syncing = new Set();
  const list = () => profileList(storage).filter((p) => p.role === "student");
  const binding = (id) => {
    const p = list().find((p) => p.id === id);
    if (!p) return null;
    const s = JSON.parse(storage.getItem(profileKey(id)));
    return s?.profile === id
      ? { id, name: p.name, enrollment: normalizeEnrollment(s.enrollment) }
      : null;
  };
  try {
    const saved = JSON.parse(tabStorage.getItem(key));
    if (
      Array.isArray(saved?.bindings) &&
      [2, 3, 4].includes(saved.bindings.length)
    ) {
      const used = new Set();
      bindings = bindings.map((_, i) => {
        const b = saved.bindings[i] && binding(saved.bindings[i].id);
        if (!b || used.has(b.id)) return null;
        used.add(b.id);
        return b;
      });
      captured = saved.captured;
    } else bindings[0] = binding(tabStorage.getItem("sendero.active"));
  } catch {}
  const persist = () => {
    try {
      tabStorage.setItem(key, JSON.stringify({ bindings, captured }));
    } catch {
      persistError = true;
    }
  };
  function panel(count = 4) {
    count = [2, 3, 4].includes(count) ? count : 4;
    let profiles = [];
    try {
      profiles = list();
    } catch {
      message = "No se pudo leer la lista de perfiles.";
    }
    return `<section class="room-profile-panel"><h2>${rotulosUI.guardarMiParticipacion}</h2><p>${rotulosUI.eligeUnPerfilLocalOJuegaComoInvitado}</p><div class="room-profile-grid">${Array.from(
      { length: count },
      (_, i) => i,
    )
      .map(
        (i) =>
          `<form data-profile-seat="${i}"><h3>${["Luma · Mi perfil", "Nube · Segunda persona", "Rayo · Tercera persona", "Chispa · Cuarta persona"][i]}</h3><p>${bindings[i] ? `Vinculado: <strong>${esc(bindings[i].name)}</strong>` : rotulosUI.invitadoSinExpediente}</p><label>${rotulosUI.perfil}<select name="profile"><option value="">${rotulosUI.invitado}</option>${profiles.map((p) => `<option value="${esc(p.id)}" ${bindings[i]?.id === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label><label>${rotulosUI.contrasenaDelPerfil}<input name="password" type="password" autocomplete="current-password"></label><button class="secondary" type="submit">${rotulosUI.usarEstePerfil}</button></form>`,
      )
      .join(
        "",
      )}</div><p><a href="./#perfiles">${rotulosUI.crearPerfilOCompletarMisDatosEscolares}</a></p><p role="status">${esc(message)}</p></section>`;
  }
  function bind(root) {
    root.addEventListener("submit", async (e) => {
      const form = e.target.closest("[data-profile-seat]");
      if (!form) return;
      e.preventDefault();
      const seat = Number(form.dataset.profileSeat),
        f = new FormData(form),
        id = f.get("profile"),
        button = form.querySelector("button");
      button.disabled = true;
      try {
        await selectProfile(seat, id, f.get("password"));
      } catch (error) {
        message = spanishError(error);
      } finally {
        onChange();
      }
    });
  }
  async function selectProfile(seat, id, password) {
    if (!Number.isInteger(seat) || seat < 0 || seat >= 4)
      throw Error(textoUI.eseLugarDeLaPartidaNoEstaDisponible);
    if (!id) bindings[seat] = null;
    else {
      const result = await loginProfile(storage, id, password);
      if (result.profile.role !== "student")
        throw Error(textoUI.eligeUnPerfilDeEstudiante);
      // Check after authentication too: parallel submissions must not duplicate a profile.
      if (bindings.some((b, i) => i !== seat && b?.id === id))
        throw Error(textoUI.cadaPersonaNecesitaUnPerfilDistinto);
      bindings[seat] = binding(id);
    }
    captured = null;
    message = bindings[seat]
      ? textoUI.perfilVinculadoSeGuardaranTusProximasParticipaciones
      : textoUI.jugarasComoInvitadoSinGuardarUnExpediente;
    persist();
  }
  async function sync(id) {
    if (syncing.has(id)) return;
    const pk = profileKey(id);
    let state;
    try {
      state = JSON.parse(storage.getItem(pk));
    } catch {
      return;
    }
    if (
      !state?.classroom?.enabled ||
      !state.classroom.includeMultiplayer ||
      state.classroom.retryAt > Date.now() ||
      globalThis.navigator?.onLine === false
    )
      return;
    const token = state.classroom.token;
    syncing.add(id);
    try {
      const result = await exchangeClassroom(structuredClone(state));
      const latest = JSON.parse(storage.getItem(pk));
      if (latest?.classroom?.token !== token || !latest.classroom.enabled)
        return;
      applyExchange(latest, result);
      deliveryJournal?.recordReceipts(latest,result);
      storage.setItem(pk, JSON.stringify(latest));
      message = latest.classroom.multiplayerReceived?.length
        ? textoUI.tuParticipacionQuedoGuardadaElAulaConfirmoLoQue
        : textoUI.participacionGuardadaRevisaLaSincronizacionDesdeTuPerfil;
    } catch (error) {
      const latest = JSON.parse(storage.getItem(pk));
      if (latest?.classroom?.token === token) {
        latest.classroom.error = error.message;
        latest.classroom.retryAt = Date.now() + (error.retryAfter || 60) * 1000;
        storage.setItem(pk, JSON.stringify(latest));
      }
      message =
        textoUI.participacionGuardadaEnEsteDispositivoElAulaNoPudo;
    } finally {
      syncing.delete(id);
      onChange();
    }
  }
  function capture(match, kind, localId, abandoned = false) {
    if (!match) return;
    if (captured?.matchId !== match.id) {
      // Refresh enrollment at the beginning of a new match, never mid-match.
      const selected = bindings.map((b) => b && binding(b.id));
      captured = { matchId: match.id, bindings: selected };
      persist();
    }
    const players =
      kind === "local"
        ? match.players
        : match.players.filter((p) => p.id === localId);
    for (const p of players) {
      const b = captured.bindings[kind === "local" ? p.seat : 0],
        recordId = match.id + "-" + p.seat;
      if (!b || processed.has(recordId) || !match.startedAt) continue;
      try {
        const stats = p.workshop ? projectCounts(p.workshop,'taller') : questionCounts(p.questions);
        const status = p.index === 8 ? 'terminada' : abandoned ? 'abandonada' : 'en-curso';
        const sig = [status,stats.answered,stats.attempts,stats.correct].join('/');
        if (snapshots.get(recordId) !== sig || p.index===8) {
          const pk = profileKey(b.id), before = JSON.parse(storage.getItem(pk));
          if (!before || before.profile !== b.id) continue;
          const state = structuredClone(before);
          let usage = (state.usage || []).find(u=>u.game === 'juntos' && u.ref === recordId);
          if (!usage) {
            usage = usageStart({version:VERSION, profile:b.id, game:'juntos', trail:match.config.trail, mode:match.config.mode,
              level:match.config.level, ref:recordId, now:match.startedAt, context:techContext(browserEnv())});
            state.usage = usageAdd(state.usage,usage,state);
          }
          if (usage.status === 'en-curso') {
            Object.assign(usage,stats,{activeMs:Math.max(0,Math.round(p.finishedMs ?? match.elapsedMs))});
            if (status !== 'en-curso') usageEnd(usage,{status});
          }
          if(p.index===8 && !(state.multiplayerHistory||[]).some(r=>r.id===recordId)){
            const record=participationRecord(match,p.id,b,kind==='local'?'local':'online');
            if(!record)continue;
            state.multiplayerHistory=mergeMultiplayer(state.multiplayerHistory||[],[record]);
          }
          const durable = deliveryJournal?.saveChanges(before,state);
          storage.setItem(pk,JSON.stringify(state));
          if (durable === false) throw Error(textoUI.noPudimosComprobarSiTuParticipacionQuedoGuardada);
          snapshots.set(recordId,sig);
        }
        if (p.index !== 8) continue;
        processed.add(recordId);
        message = textoUI.participacionGuardadaEnTuPerfilSeparadaDeLaPractica;
        void sync(b.id);
      } catch (error) {
        message = textoUI.noSePudoGuardarLaParticipacion + spanishError(error);
      }
    }
  }
  function status() {
    return `<p class="room-notice" role="status">${esc(message || textoUI.siVinculasteTuPerfilTuPartidaSeGuardaAl)}${persistError ? rotulosUI.noSePudoConservarLaVinculacionParaRecuperarEsta : ""}</p><a class="room-return" href="./#progreso">${rotulosUI.verMisResultadosYSincronizarElAula}</a>`;
  }
  return { panel, bind, capture, status, selectProfile };
}
