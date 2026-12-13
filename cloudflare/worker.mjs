import {practiceHistory} from '../server/practice-history.mjs';
import {cardAccess,personalRoster, issueCard, redeemPersonal, releaseCard, studySettings, researchPage} from '../server/personal-cards.mjs';
import { validateReport, SCHEMA } from "../web/core.js";
import { portableRoute } from './portable.mjs';
import { LIVE_RECORD, liveBytes, isServerLiveId } from '../web/cloud-room-contract.js';
export { ClassroomRace } from './classroom-race.mjs';
const liveEnabled = env => env.LIVE_ROOMS_ENABLED === 'true' && !!env.CLASSROOM_RACE;
import { isAssignedTask, validateTasks, mergeTaskHistory, visibleTasks, validateAssignedSession } from "../web/assignments.js";
import { validWorkshop } from "../web/workshop.js";
import { validateRoundReport } from "../web/arcade.js";
import { validateUseReport, USE_REPORT_SCHEMA } from "../web/usage.js";
import { retoGroupOptions } from "../web/reto.js";
import { validateAssignedRound } from "../web/assignments.js";
import { newJoinCode, joinCodeHash, normalizeJoinCode, JOIN_TTL_MS, JOIN_BATCH_MAX, JOIN_SCHEMA } from "../web/join-code.js";
import { validGroupRequest, newGroupId, newSeatCode, seatLabel, parseSeats, validProfileId, releaseReason, GROUP_SCHEMA, ROSTER_SCHEMA, GROUP_MAX } from "../web/groups.js";
import { validEnrollment, normalizeEnrollment } from "../web/enrollment.js";
import {
  MULTIPLAYER_SCHEMA,
  validateMultiplayerReport,
} from "../web/multiplayer-records.js";

const CHUNK = 65536,
  MAX_COPY = 9 * 1024 * 1024,
  PAGE = 4,
  USE_PAGE = 20;
const validId = (x) => typeof x === "string" && /^[a-zA-Z0-9-]{1,60}$/.test(x);
const canonical = (x) =>
  Array.isArray(x)
    ? x.map(canonical)
    : x && typeof x === "object"
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, canonical(x[k])]),
        )
      : x;
export async function digest(s) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
const token = () =>
  [...crypto.getRandomValues(new Uint8Array(32))]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
const require = (ok, status = 400, code = "invalid_request") => {
  if (!ok) throw new HttpError(status, code);
};
async function readBody(request, limit = 192 * 1024) {
  require(request.headers
    .get("content-type")
    ?.startsWith("application/json"), 415, "json_required");
  require(Number(request.headers.get("content-length") || 0) <=
    limit, 413, "body_limit");
  const reader = request.body?.getReader();
  require(reader);
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new HttpError(413, "body_limit");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url),
      path = url.pathname,
      origin = request.headers.get("Origin");
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((x) => x.trim());
    const headers = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
    };
    if (origin && (allowed.includes(origin) || origin === url.origin))
      headers["Access-Control-Allow-Origin"] = origin;
    const respond = (data, status = 200) =>
      Response.json(data, { status, headers });
    let reads = 0,
      writes = 0;
    const track = (r) => {
      reads += r.meta?.rows_read || 0;
      writes += r.meta?.rows_written || 0;
      headers["X-D1-Rows-Read"] = String(reads);
      headers["X-D1-Rows-Written"] = String(writes);
      return r;
    };
    const stmt = (sql, ...args) => env.DB.prepare(sql).bind(...args);
    const all = async (sql, ...args) =>
      track(await stmt(sql, ...args).all()).results;
    const first = async (sql, ...args) => (await all(sql, ...args))[0];
    const run = async (sql, ...args) => track(await stmt(sql, ...args).run());
    const batch = async (statements) =>
      (await env.DB.batch(statements)).map(track);
    const personal = {first,all,run,batch,stmt,require,token,digest};
    try {
      require(!origin || headers["Access-Control-Allow-Origin"], 403, "origin");
      if (request.method === "OPTIONS")
        return new Response(null, {
          status: 204,
          headers: {
            ...headers,
            "Access-Control-Allow-Headers": "Authorization, Content-Type",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Max-Age": "600",
          },
        });
      if (path === "/health" && request.method === "GET")
        return respond({
          service: "sendero-aula",
          version: 4,
          enabled: env.SERVICE_ENABLED === "true",
        });
      if (
        !path.startsWith("/admin-api/") &&
        (path === "/" || path === "/admin.js" || path === "/style.css")
      )
        return env.ASSETS.fetch(request);
      require(env.SERVICE_ENABLED === "true", 503, "service_paused");
      require(["GET", "POST"].includes(request.method), 405, "method");
      if(path.startsWith('/portable/'))
        return await portableRoute({path,request,env,respond,first,all,run,digest,token,require,readBody,headers});
      if (path === "/join" && request.method === "POST") {
        // Canje público de un código corto. Presupuesto diario propio, además del global.
        const today = new Date().toISOString().slice(0, 10);
        for (const [scope, limit] of [["global", Number(env.MAX_DAILY_REQUESTS) || 10000], ["join", Number(env.MAX_DAILY_JOINS) || 600]]) {
          const r = await all("INSERT INTO usage(day,scope,requests) VALUES(?,?,1) ON CONFLICT(day,scope) DO UPDATE SET requests=requests+1 WHERE requests<? RETURNING requests", today, scope, limit);
          require(r.length, 429, "daily_budget");
        }
        const body = await readBody(request, 1024);
        const code = normalizeJoinCode(body?.code);
        require(code, 400, "join_code");
        const codeHash = await joinCodeHash(code), now = Date.now();
        const row = await first("SELECT j.access_id,j.room FROM join_codes j JOIN access a ON a.id=j.access_id AND a.room=j.room WHERE j.hash=? AND j.expires_at>? AND a.role='student' AND a.hash LIKE 'pending:%'", codeHash, now);
        require(row, 404, "join_code");
        const issue=await first("SELECT i.room,i.person,i.device,p.drawing,a.list_number AS list FROM card_issues i JOIN card_people p ON p.room=i.room AND p.person=i.person JOIN access a ON a.id=p.seat WHERE i.device=?",row.access_id);
        if(body.classId) require(issue && body.classId===row.room,403,"correct_card_room");
        if(issue) return respond(await redeemPersonal(personal,issue,body.profile,codeHash,url.origin));
        const secret = token(), secretHash = await digest(secret);
        const results = await batch([
          stmt("UPDATE access SET hash=? WHERE id=? AND room=? AND role='student' AND hash LIKE 'pending:%' AND EXISTS(SELECT 1 FROM join_codes WHERE hash=? AND access_id=? AND expires_at>?)", secretHash, row.access_id, row.room, codeHash, row.access_id, now),
          stmt("DELETE FROM join_codes WHERE hash=? AND EXISTS(SELECT 1 FROM access WHERE id=? AND hash=?)", codeHash, row.access_id, secretHash),
        ]);
        require(results[0].meta.changes === 1 && results[1].meta.changes === 1, 404, "join_code");
        return respond({ schema: "sendero.invitation.v1", role: "student", classId: row.room, token: secret, endpoint: url.origin });
      }
      const groupRoute = path.match(/^\/groups\/([2-9a-km-zA-HJ-NP-Z]{10})(\/claim)?$/);
      if ((path === "/groups" && request.method === "POST") || (groupRoute && request.method === (groupRoute[2] ? "POST" : "GET"))) {
        // Grupos abiertos: crear, ver la lista y elegir un nombre, sin credenciales previas.
        const today = new Date().toISOString().slice(0, 10);
        const scoped = path === "/groups" ? ["groups", Number(env.MAX_DAILY_GROUPS) || 150] : ["group-visits", Number(env.MAX_DAILY_GROUP_VISITS) || 6000];
        for (const [scope, limit] of [["global", Number(env.MAX_DAILY_REQUESTS) || 10000], scoped]) {
          const r = await all("INSERT INTO usage(day,scope,requests) VALUES(?,?,1) ON CONFLICT(day,scope) DO UPDATE SET requests=requests+1 WHERE requests<? RETURNING requests", today, scope, limit);
          require(r.length, 429, "daily_budget");
        }
        if (path === "/groups") {
          let group;
          try { group = validGroupRequest(await readBody(request, 8192)); } catch (error) { return respond({ error: "group", message: error.message }, 400); }
          const id = crypto.randomUUID(), secret = token(), joinId = newGroupId();
          await batch([
            stmt("INSERT INTO rooms(id,name,join_id) VALUES(?,?,?)", id, group.name, joinId),
            stmt("INSERT INTO access(hash,id,room,role) VALUES(?,?,?,'teacher')", await digest(secret), crypto.randomUUID(), id),
            // Sin nombres: número de lista y código seudónimo persistente.
            ...group.students.map((s) => stmt("INSERT INTO access(hash,id,room,role,label,list_number) VALUES(?,?,?,'student',?,?)", "pending:" + token().slice(0, 32), crypto.randomUUID(), id, newSeatCode(), s.list)),
          ]);
          return respond({ schema: GROUP_SCHEMA, classId: id, name: group.name, joinId, endpoint: url.origin, teacher: { schema: "sendero.invitation.v1", role: "teacher", classId: id, token: secret, endpoint: url.origin } });
        }
        const room = await first("SELECT id,name FROM rooms WHERE join_id=?", groupRoute[1]);
        require(room, 404, "group");
        if (!groupRoute[2]) {
          const seats = await all("SELECT id,list_number,(hash LIKE 'pending:%' AND NOT EXISTS(SELECT 1 FROM card_people p WHERE p.seat=access.id)) AS free FROM access WHERE room=? AND role='student' AND label IS NOT NULL ORDER BY list_number", room.id);
          // El código seudónimo no se muestra en el enlace público; «name» sólo conserva compatibilidad.
          return respond({ schema: ROSTER_SCHEMA, classId: room.id, name: room.name, seats: seats.map((s) => ({ id: s.id, list: s.list_number, name: seatLabel(s.list_number), taken: !s.free })) });
        }
        const body = await readBody(request, 1024);
        require(typeof body?.seat === "string" && body.seat.length <= 80 && validProfileId(body?.profile), 400, "claim");
        const secret = token();
        const results = await batch([
          stmt("UPDATE access SET hash=?,profile=? WHERE id=? AND room=? AND role='student' AND label IS NOT NULL AND hash LIKE 'pending:%' AND NOT EXISTS(SELECT 1 FROM card_people p WHERE p.seat=access.id) AND NOT EXISTS(SELECT 1 FROM access WHERE room=? AND profile=?)", await digest(secret), body.profile, body.seat, room.id, room.id, body.profile),
          stmt("DELETE FROM join_codes WHERE access_id=? AND EXISTS(SELECT 1 FROM access WHERE id=? AND profile=?)", body.seat, body.seat, body.profile),
        ]);
        require(results[0].meta.changes === 1, 409, "seat_taken");
        const seat = await first("SELECT list_number FROM access WHERE id=?", body.seat);
        return respond({ schema: "sendero.invitation.v1", role: "student", classId: room.id, token: secret, endpoint: url.origin, list: seat.list_number, name: seatLabel(seat.list_number) });
      }
      const liveSocket = path === '/live/socket' && request.method === 'GET';
      let liveTicket = null;
      if (liveSocket) {
        require(liveEnabled(env),503,'live_disabled');
        require(origin && headers['Access-Control-Allow-Origin'] && request.headers.get('Upgrade')?.toLowerCase()==='websocket',403,'origin_or_upgrade');
        const protocols=(request.headers.get('Sec-WebSocket-Protocol')||'').split(',').map(x=>x.trim());
        require(protocols.length===2 && protocols.includes('sendero.live.v1'),401,'ticket');
        const ticket=protocols.find(x=>/^ticket\.[a-f0-9]{64}$/.test(x))?.slice(7);
        require(ticket,401,'ticket');
        liveTicket=(await all("DELETE FROM live_tickets WHERE hash=? AND expiresAt>? AND EXISTS(SELECT 1 FROM access a WHERE a.hash=live_tickets.accessHash AND a.room=live_tickets.classroom AND a.profile=live_tickets.profile AND a.role='student') RETURNING *",await digest(ticket),Date.now()))[0];
        require(liveTicket,401,'ticket');
      }
      const bearer = request.headers
        .get("Authorization")
        ?.match(/^Bearer ([A-Za-z0-9-]{32,200})$/)?.[1];
      require(bearer || liveTicket, 401, "unauthorized");
      const hash = liveTicket?.accessHash || await digest(bearer),
        admin = path.startsWith("/admin-api/");
      let who;
      if (admin)
        require(env.ADMIN_TOKEN_HASH &&
          hash === env.ADMIN_TOKEN_HASH, 401, "unauthorized");
      else if (path==='/research/data' && request.method==='GET') {
        const study=await first("SELECT room FROM research_studies WHERE key_hash=?",hash);
        require(study,401,'unauthorized');
        who={room:study.room,role:'researcher'};
      } else {
        who = await first("SELECT * FROM access WHERE hash=?", hash);
        require(who, 401, "unauthorized");
        if(who.label && await first("SELECT 1 FROM card_people p WHERE p.seat=? AND NOT EXISTS(SELECT 1 FROM card_membership_periods d WHERE d.device=p.seat AND d.valid=1)",who.id))throw new HttpError(401,"revoked");
      }
      const day = new Date().toISOString().slice(0, 10);
      if (path !== "/admin-api/usage") {
        for (const [scope, limit] of [
          ["global", Number(env.MAX_DAILY_REQUESTS) || 10000],
          [hash, Number(env.MAX_DAILY_PER_ACCESS) || 1000],
        ]) {
          const r = await all(
            "INSERT INTO usage(day,scope,requests) VALUES(?,?,1) ON CONFLICT(day,scope) DO UPDATE SET requests=requests+1 WHERE requests<? RETURNING requests",
            day,
            scope,
            limit,
          );
          if (!r.length) {
            headers["Retry-After"] = String(
              Math.ceil(
                (Date.parse(day + "T00:00:00Z") + 86400000 - Date.now()) / 1000,
              ),
            );
            throw new HttpError(429, "daily_budget");
          }
        }
      }
      if(who?.role==='researcher') return respond(await researchPage(personal,hash,url));
      if (liveTicket) {
        require(who.role==='student' && who.room===liveTicket.classroom && who.profile===liveTicket.profile,403,'membership');
        const principal={classroom:who.room,role:who.role,profile:who.profile,hash,generation:liveTicket.generation};
        const stub=env.CLASSROOM_RACE.get(env.CLASSROOM_RACE.idFromName(who.room));
        const upgraded=await stub.fetch(new Request('https://live.internal/socket',{headers:{Upgrade:'websocket','X-Sendero-Live':JSON.stringify({roomId:liveTicket.roomId,principal})}}));
        const responseHeaders=new Headers(upgraded.headers);for(const [key,value] of Object.entries(headers))responseHeaders.set(key,value);
        responseHeaders.set('X-Live-D1-Accounting','frontdoor-only; DO actions and archive require account metrics');
        if(upgraded.status===101)responseHeaders.delete('Content-Type');
        return new Response(upgraded.status===101?null:upgraded.body,{status:upgraded.status,headers:responseHeaders,...(upgraded.webSocket?{webSocket:upgraded.webSocket}:{})});
      }
      // The guard's trigger validates every event against this credential inside the same D1 transaction as its write.
      const periodGuard=records=>who?.personal_card ? [stmt("INSERT INTO card_write_guard(device,started_at) SELECT ?,value FROM json_each(?)",who.id,JSON.stringify(records.map(r=>r.startedAt||r.createdAt||r.completedAt||r.finishedAt||null)))] : [];
      const data = request.method === "POST" ? await readBody(request) : null;
      const is = (p, m = "GET") => path === p && request.method === m;
      if (path.startsWith('/live/')) {
        headers['X-Live-D1-Accounting']='frontdoor-only; DO actions and archive require account metrics';
        require(!admin && liveEnabled(env),503,'live_disabled');
        require(['teacher','student'].includes(who.role) && (who.role==='teacher'||validId(who.profile)),403,'profile_required');
        require(data===null || liveBytes(data)<=2048,413,'live_body_limit');
        const principal={classroom:who.room,role:who.role,profile:who.profile||null,hash};
        const stub=env.CLASSROOM_RACE.get(env.CLASSROOM_RACE.idFromName(who.room));
        const call=(command,payload)=>stub.fetch(new Request('https://live.internal/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({principal,command,data:payload})}));
        if (is('/live/rooms','POST')) { const r=await call('create',data);return respond(await r.json(),r.status); }
        if (is('/live/rooms/current')) { const r=await call('current',{});return respond(await r.json(),r.status); }
        const match=path.match(/^\/live\/rooms\/([a-zA-Z0-9-]{1,80})(?:\/(join|transfer|tickets|close|archive|receipt))?$/);
        require(match,404,'route');const roomId=match[1],suffix=match[2];
        require(suffix?request.method==='POST':request.method==='GET',405,'method');
        if (suffix==='tickets') {
          require(who.role==='student' && data && Object.keys(data).length===1 && Number.isSafeInteger(data.generation),400,'ticket_request');
          const permit=await call('ticket',{roomId,generation:data.generation});if(!permit.ok)return respond(await permit.json(),permit.status);
          const ticket=token(),expiresAt=Date.now()+60000;
          await run('DELETE FROM live_tickets WHERE hash IN (SELECT hash FROM live_tickets WHERE classroom=? AND expiresAt<=? LIMIT 60)',who.room,Date.now());
          const saved=await run("INSERT INTO live_tickets(hash,classroom,roomId,profile,accessHash,generation,expiresAt) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND room=? AND profile=? AND role='student') ON CONFLICT(classroom,profile) DO UPDATE SET hash=excluded.hash,roomId=excluded.roomId,accessHash=excluded.accessHash,generation=excluded.generation,expiresAt=excluded.expiresAt",await digest(ticket),who.room,roomId,who.profile,hash,data.generation,expiresAt,hash,who.room,who.profile);
          require(saved.meta.changes===1,401,'revoked');
          return respond({ticket,expiresAt,socketUrl:url.origin.replace(/^http/,'ws')+'/live/socket'});
        }
        const r=await call(suffix||'get',{...(data||{}),roomId});return respond(await r.json(),r.status);
      }
      if (is("/admin-api/usage"))
        return respond({
          day,
          usage: await all(
            "SELECT scope,requests FROM usage WHERE day=? AND scope='global'",
            day,
          ),
          limits: {
            requests: Number(env.MAX_DAILY_REQUESTS) || 10000,
            perInvitation: Number(env.MAX_DAILY_PER_ACCESS) || 1000,
          },
          note: "Application counters. Cloudflare billing and CPU metrics are available in its dashboard.",
        });
      if (is("/admin-api/rooms"))
        return respond({
          rooms: await all(
            "SELECT id,name FROM rooms ORDER BY rowid DESC LIMIT 100",
          ),
        });
      if (is("/admin-api/rooms", "POST")) {
        require(
          typeof data.name === "string" &&
            data.name.trim().length > 0 &&
            data.name.length <= 100,
        );
        const id = crypto.randomUUID(),
          secret = token();
        await batch([
          stmt("INSERT INTO rooms(id,name) VALUES(?,?)", id, data.name.trim()),
          stmt(
            "INSERT INTO access(hash,id,room,role) VALUES(?,?,?,'teacher')",
            await digest(secret),
            crypto.randomUUID(),
            id,
          ),
        ]);
        return respond(
          {
            schema: "sendero.invitation.v1",
            role: "teacher",
            classId: id,
            token: secret,
            endpoint: url.origin,
          },
          201,
        );
      }
      require(!admin, 404, "route");
      if (is("/capabilities"))
        return respond({
          version: 4,
          features: [
            "portable-encrypted-account-v1",
            "projects",
            "vault",
            "students",
            "paged-reports",
            "chunked-vault",
            "enrollment",
            "multiplayer",
            "assignments-v2", "assignments-reasoning-v1", "assignments-arithmetic-v1", "assignments-workshops-v1", "assignments-reasoning-expanded-v1", "assignments-reasoning-expanded-v2", "assignments-reasoning-supported-v1",
            "rounds-v1", "assignments-game-round-v1", "join-codes-v1", "open-groups-v1", "use-v1", "reto-options-v1", "personal-cards-v1", "research-channel-v1", "practice-history-v1",
            ...(liveEnabled(env)?['classroom-live-four-v1','classroom-live-websocket-v1']:[]),
          ],
          pageSize: PAGE,
          chunkSize: CHUNK,
          maxCopyBytes: MAX_COPY,
        });
      if (is("/tasks")) {
        require(["teacher", "student"].includes(who.role), 403, "role");
        const row = await first("SELECT tasks,reto FROM rooms WHERE id=?", who.room);
        require(row, 404, "classroom");
        const tasks = validateTasks(JSON.parse(row.tasks));
        return respond({
          tasks: who.role === "teacher" ? tasks : visibleTasks(tasks, who.profile),
          ...(who.personal_card ? {cardAccess:await cardAccess(personal,who.id)}:{}),
          revision: await digest(row.tasks),
          // C27 · Opciones del reto de la semana para el grupo; viajan con las tareas, sin otra solicitud.
          reto: row.reto ? retoGroupOptions(JSON.parse(row.reto)) : null,
        });
      }
      if (is("/reto", "POST")) {
        require(who.role === "teacher", 403, "role");
        require(data && Object.keys(data).length === 1 && Object.hasOwn(data, "options"));
        let options;
        try { options = retoGroupOptions(data.options); } catch { require(false); }
        const result = await run(
          "UPDATE rooms SET reto=? WHERE id=? AND EXISTS(SELECT 1 FROM access WHERE hash=? AND room=? AND role='teacher')",
          options ? JSON.stringify(canonical(options)) : null, who.room, hash, who.room,
        );
        require(result.meta.changes === 1, 401, "revoked");
        return respond({ reto: options });
      }
      if (is("/tasks", "POST")) {
        require(who.role === "teacher", 403, "role");
        const incoming = validateTasks(data.tasks);
        const row = await first("SELECT tasks FROM rooms WHERE id=?", who.room);
        require(row, 404, "classroom");
        const existing = validateTasks(JSON.parse(row.tasks));
        const currentRevision = await digest(row.tasks);
        if (incoming.some(isAssignedTask) || existing.some(isAssignedTask))
          require(data.expectedRevision === currentRevision, 409, "task_history_changed");
        else if (data.expectedRevision != null)
          require(data.expectedRevision === currentRevision, 409, "task_history_changed");
        const tasks = mergeTaskHistory(existing, incoming, who.room);
        const serialized = JSON.stringify(canonical(tasks));
        require(new TextEncoder().encode(serialized).length <= 192 * 1024, 413, "task_history_limit");
        const result = await run(
          "UPDATE rooms SET tasks=? WHERE id=? AND tasks=? AND EXISTS(SELECT 1 FROM access WHERE hash=? AND room=? AND role='teacher')",
          serialized, who.room, row.tasks, hash, who.room,
        );
        require(result.meta.changes === 1, 409, "task_history_changed");
        return respond({ tasks, revision: await digest(serialized) });
      }
      if(is('/students/card','POST')) {
        require(who.role==='teacher',403,'role');
        return respond(await issueCard(personal,who.room,data.id));
      }
      if(path==='/research/study') {
        require(who.role==='teacher',403,'role');
        return respond(await studySettings(personal,who.room,data));
      }
      if (is("/students")) {
        require(who.role === "teacher", 403, "role");
        const students = await all(
          "SELECT a.id,a.profile,a.label,a.list_number,e.body,(a.hash LIKE 'pending:%') AS pending,j.expires_at FROM access a LEFT JOIN enrollments e ON a.room=e.room AND a.profile=e.profile LEFT JOIN join_codes j ON j.access_id=a.id WHERE a.room=? AND a.role='student' AND (a.label IS NOT NULL OR (NOT EXISTS(SELECT 1 FROM card_membership_periods d WHERE d.device=a.id) AND NOT EXISTS(SELECT 1 FROM card_issues i WHERE i.device=a.id))) ORDER BY a.rowid LIMIT 60",
          who.room,
        );
        // Historial de vínculos: perfiles que tuvo antes cada código, con el motivo de la liberación.
        // Si un grupo acumulara más de 400 cambios, se conservan los más recientes (auditoría O09).
        const links = (await all("SELECT code,profile,released_at,reason FROM seat_links WHERE room=? ORDER BY seq DESC LIMIT 400", who.room)).reverse();
        const personalSeats=await personalRoster(personal,who.room);
        const previous = (code) => links.filter((l) => l.code === code).map((l) => ({ profile: l.profile, releasedAt: l.released_at, reason: l.reason }));
        return respond({
          group: await first("SELECT name,join_id AS joinId FROM rooms WHERE id=?", who.room),
          students: students.map(({ id, profile, label, list_number, body, pending, expires_at }) => ({
            id,
            profile,
            ...(label ? { code: label, list: list_number, name: seatLabel(list_number), previous: previous(label) } : {}),
            enrollment: body ? JSON.parse(body) : null,
            ...((personalSeats.has(id) ? !personalSeats.get(id).profile : pending) ? { pending: true, expiresAt: expires_at ? new Date(expires_at).toISOString() : null } : {}),
            ...(personalSeats.has(id)?{...personalSeats.get(id),previous:[...previous(label),...personalSeats.get(id).previous]}:{}),
          })),
        });
      }
      if (is("/enrollment", "POST")) {
        require(who.role === "student", 403, "role");
        require(validId(data.profile) && validEnrollment(data.enrollment));
        require(!who.profile || who.profile === data.profile, 403, "profile");
        const enrollment = normalizeEnrollment(data.enrollment);
        const results = await batch([
          stmt("UPDATE access SET profile=? WHERE hash=?", data.profile, hash),
          stmt(
            "INSERT INTO enrollments(room,profile,body,updated_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND profile=?) ON CONFLICT(room,profile) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at",
            who.room,
            data.profile,
            JSON.stringify(enrollment),
            new Date().toISOString(),
            hash,
            data.profile,
          ),
        ]);
        require(results.every((r) => r.meta.changes === 1), 401, "revoked");
        return respond({
          classId: who.room,
          profile: data.profile,
          enrollment,
        });
      }
      if (is("/students", "POST")) {
        require(who.role === "teacher", 403, "role");
        const secret = token();
        const r = await run(
          "INSERT INTO access(hash,id,room,role) SELECT ?,?,?,'student' WHERE (SELECT count(*) FROM access WHERE room=? AND role='student' AND NOT EXISTS(SELECT 1 FROM card_membership_periods WHERE device=access.id AND access.label IS NULL) AND NOT EXISTS(SELECT 1 FROM card_issues WHERE device=access.id))<60",
          await digest(secret),
          crypto.randomUUID(),
          who.room,
          who.room,
        );
        require(r.meta.changes === 1, 409, "class_limit");
        return respond({
          schema: "sendero.invitation.v1",
          role: "student",
          classId: who.room,
          token: secret,
          endpoint: url.origin,
        });
      }
      if (is("/students/release", "POST")) {
        // Libera un número mal elegido: la plaza vuelve a estar disponible con el mismo número y el mismo código seudónimo.
        require(who.role === "teacher", 403, "role");
        const seat = await first("SELECT id,label,list_number FROM access WHERE id=? AND room=? AND role='student' AND label IS NOT NULL", data.id, who.room);
        require(seat, 404, "seat");
        if(await first("SELECT person FROM card_people WHERE seat=?",seat.id)) {
          await releaseCard(personal,who.room,seat,releaseReason(data.reason));
          return respond({released:seat.id});
        }
        const results = await batch([
          // El vínculo anterior se conserva con su motivo antes de liberar la plaza.
          stmt("INSERT INTO seat_links(room,code,list_number,profile,released_at,reason) SELECT room,label,list_number,profile,?,? FROM access WHERE id=? AND room=? AND role='student' AND profile IS NOT NULL", new Date().toISOString(), releaseReason(data.reason), seat.id, who.room),
          stmt("DELETE FROM access WHERE id=? AND room=? AND role='student'", seat.id, who.room),
          stmt("INSERT INTO access(hash,id,room,role,label,list_number) VALUES(?,?,?,'student',?,?)", "pending:" + token().slice(0, 32), crypto.randomUUID(), who.room, seat.label, seat.list_number),
        ]);
        require(results[1].meta.changes === 1, 409, "seat");
        return respond({ released: seat.id });
      }
      if (is("/students/seats", "POST")) {
        require(who.role === "teacher", 403, "role");
        let seats;
        try { seats = parseSeats(data.students); } catch (error) { return respond({ error: "names", message: error.message }, 400); }
        require(seats.length > 0);
        const existing = await all("SELECT list_number AS n FROM access WHERE room=? AND role='student' AND NOT EXISTS(SELECT 1 FROM card_membership_periods WHERE device=access.id AND access.label IS NULL) AND NOT EXISTS(SELECT 1 FROM card_issues WHERE device=access.id)", who.room);
        require(existing.length + seats.length <= GROUP_MAX, 409, "class_limit");
        const taken = new Set(existing.map((r) => r.n).filter(Number.isInteger));
        const repeated = seats.find((s) => taken.has(s.list));
        if (repeated) return respond({ error: "names", message: `El número ${repeated.list} ya está en el grupo.` }, 409);
        await batch(seats.map((s) => stmt("INSERT INTO access(hash,id,room,role,label,list_number) VALUES(?,?,?,'student',?,?)", "pending:" + token().slice(0, 32), crypto.randomUUID(), who.room, newSeatCode(), s.list)));
        return respond({ added: seats.length });
      }
      if (is("/students/codes", "POST")) {
        require(who.role === "teacher", 403, "role");
        require(Number.isInteger(data.count) && data.count >= 1 && data.count <= JOIN_BATCH_MAX);
        const existing = await first("SELECT count(*) AS n FROM access WHERE room=? AND role='student' AND NOT EXISTS(SELECT 1 FROM card_membership_periods WHERE device=access.id AND access.label IS NULL) AND NOT EXISTS(SELECT 1 FROM card_issues WHERE device=access.id)", who.room);
        require(existing.n + data.count <= 60, 409, "class_limit");
        const expires = Date.now() + JOIN_TTL_MS, codes = [], statements = [];
        for (let i = 0; i < data.count; i++) {
          const code = newJoinCode(), id = crypto.randomUUID();
          statements.push(
            stmt("INSERT INTO access(hash,id,room,role) SELECT ?,?,?,'student' WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND room=? AND role='teacher')", "pending:" + token().slice(0, 32), id, who.room, hash, who.room),
            stmt("INSERT INTO join_codes(hash,access_id,room,expires_at) VALUES(?,?,?,?)", await joinCodeHash(code), id, who.room, expires),
          );
          codes.push({ id, code, expiresAt: new Date(expires).toISOString() });
        }
        const results = await batch(statements);
        require(results.every((r) => r.meta.changes === 1), 409, "class_limit");
        return respond({ schema: JOIN_SCHEMA, classId: who.room, codes });
      }
      if (is("/students/revoke", "POST")) {
        require(who.role === "teacher", 403, "role");
        require(validId(data.id));
        if(liveEnabled(env)) {
          const access=await first("SELECT hash FROM access WHERE room=? AND id=? AND role='student'",who.room,data.id);
          // C27: un lugar que nadie ha tomado guarda «pending:…» en vez de una huella de acceso. No tiene
          // presencia en la sala en vivo que cortar, y la sala rechazaba esa huella: quitarlo fallaba con 503.
          if(access&&/^[a-f0-9]{64}$/.test(access.hash)){
            const stub=env.CLASSROOM_RACE.get(env.CLASSROOM_RACE.idFromName(who.room));
            const fenced=await stub.fetch(new Request('https://live.internal/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({principal:{classroom:who.room,role:who.role,profile:null,hash},command:'revoke',data:{hash:access.hash}})}));
            require(fenced.ok,503,'revocation_fence_unavailable');
            await run('DELETE FROM live_tickets WHERE accessHash=?',access.hash);
          }
        }
        await run(
          "DELETE FROM access WHERE room=? AND id=? AND role='student'",
          who.room,
          data.id,
        );
        return respond({ revoked: true });
      }
      if(is('/practice/summary') || is('/practice/history')){
        require(who.role==='teacher',403,'role');
        return respond(await practiceHistory({all,first,require},who.room,url.searchParams,path==='/practice/history'));
      }
      if (path === "/rounds") {
        if (request.method === "GET") {
          require(who.role === "teacher", 403, "role");
          const after = Number(url.searchParams.get("after") || 0);
          require(Number.isSafeInteger(after) && after >= 0);
          const rows = await all("SELECT seq,profile,body FROM rounds WHERE room=? AND seq>? ORDER BY seq LIMIT ?", who.room, after, PAGE * 5);
          const groups = new Map();
          for (const row of rows) {
            if (!groups.has(row.profile)) groups.set(row.profile, { schema: "sendero.round-report.v1", profile: row.profile, rounds: [] });
            groups.get(row.profile).rounds.push(JSON.parse(row.body));
          }
          return respond({ reports: [...groups.values()], cursor: rows.at(-1)?.seq || after, more: rows.length === PAGE * 5, confirmedAt: new Date().toISOString(), confirmationSource: "server-read" });
        }
        require(who.role === "student", 403, "role");
        const report = validateRoundReport(data);
        require(report.rounds.length > 0 && report.rounds.length <= PAGE);
        require(!who.profile || who.profile === report.profile, 403, "profile");
        const catalog = report.rounds.some((r) => r.assignment)
          ? validateTasks(JSON.parse((await first("SELECT tasks FROM rooms WHERE id=?", who.room)).tasks)) : null;
        for (const r of report.rounds) validateAssignedRound(r, catalog, who.room);
        const results = await batch([
          stmt("UPDATE access SET profile=? WHERE hash=?", report.profile, hash),
          ...report.rounds.map((r) => stmt(
            "INSERT INTO rounds(room,profile,id,body) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND profile=?) ON CONFLICT(room,profile,id) DO UPDATE SET body=excluded.body WHERE rounds.body <> excluded.body",
            who.room, report.profile, r.id, JSON.stringify(canonical(r)), hash, report.profile)),
          ...periodGuard(report.rounds),
        ]);
        require(results[0].meta.changes === 1, 401, "revoked");
        return respond({ classId: who.room, profile: report.profile, accepted: report.rounds.map((r) => r.id), receivedAt: new Date().toISOString() });
      }
      if (path === "/use") {
        // C27 · Retos de la semana y registro de uso (partidas terminadas o abandonadas, contexto técnico grueso).
        if (request.method === "GET") {
          require(who.role === "teacher", 403, "role");
          const after = Number(url.searchParams.get("after") || 0);
          require(Number.isSafeInteger(after) && after >= 0);
          const retosOnly=url.searchParams.get('retos')==='1';
          const rows = await all("SELECT seq,profile,kind,body FROM use_records WHERE room=? AND seq>?"+(retosOnly?" AND kind='reto'":"")+" ORDER BY seq LIMIT ?", who.room, after, USE_PAGE);
          const groups = new Map();
          for (const row of rows) {
            if (!groups.has(row.profile)) groups.set(row.profile, { schema: USE_REPORT_SCHEMA, profile: row.profile, retos: [], usage: [] });
            groups.get(row.profile)[row.kind === "reto" ? "retos" : "usage"].push(JSON.parse(row.body));
          }
          return respond({ reports: [...groups.values()], cursor: rows.at(-1)?.seq || after, more: rows.length === USE_PAGE, confirmedAt: new Date().toISOString(), confirmationSource: "server-read" });
        }
        require(who.role === "student", 403, "role");
        let report;
        try { report = validateUseReport(data, { maxRetos: PAGE, maxUsage: USE_PAGE }); } catch { require(false); }
        require(report.retos.length + report.usage.length > 0);
        require(!who.profile || who.profile === report.profile, 403, "profile");
        const entries = [...report.retos.map((r) => ["reto", r]), ...report.usage.map((u) => ["uso", u])];
        const results = await batch([
          stmt("UPDATE access SET profile=? WHERE hash=?", report.profile, hash),
          ...entries.map(([kind, x]) => stmt(
            "INSERT INTO use_records(room,profile,kind,id,body) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND profile=?) ON CONFLICT(room,profile,kind,id) DO UPDATE SET body=excluded.body WHERE use_records.body <> excluded.body",
            who.room, report.profile, kind, x.id, JSON.stringify(canonical(x)), hash, report.profile)),
          ...periodGuard(entries.map(([,record])=>record)),
        ]);
        require(results[0].meta.changes === 1, 401, "revoked");
        return respond({ classId: who.room, profile: report.profile, accepted: { retos: report.retos.map((r) => r.id), usage: report.usage.map((u) => u.id) }, receivedAt: new Date().toISOString() });
      }
      if (["/reports", "/projects", "/multiplayer"].includes(path)) {
        const table =
            path === "/reports"
              ? "sessions"
              : path === "/projects"
                ? "projects"
                : "multiplayer",
          key = table;
        if (request.method === "GET") {
          require(who.role === "teacher", 403, "role");
          const after = Number(url.searchParams.get("after") || 0);
          require(Number.isSafeInteger(after) && after >= 0);
          const rows = await all(
            `SELECT seq,profile,body FROM ${table} WHERE room=? AND seq>? ORDER BY seq LIMIT ?`,
            who.room,
            after,
            PAGE,
          );
          const groups = new Map();
          for (const row of rows) {
            if (!groups.has(row.profile))
              groups.set(row.profile, {
                schema: key === "multiplayer" ? MULTIPLAYER_SCHEMA : SCHEMA,
                profile: row.profile,
                [key]: [],
              });
            groups.get(row.profile)[key].push(JSON.parse(row.body));
          }
          return respond({
            reports: [...groups.values()],
            cursor: rows.at(-1)?.seq || after,
            more: rows.length === PAGE,
            confirmedAt: new Date().toISOString(),
            confirmationSource: "server-read",
          });
        }
        require(who.role === "student", 403, "role");
        require(
          validId(data.profile) &&
            Array.isArray(data[key]) &&
            data[key].length > 0 &&
            data[key].length <= PAGE,
        );
        require(!who.profile || who.profile === data.profile, 403, "profile");
        if (key === "sessions") {
          validateReport(data);
          const catalog = data.sessions.some((session) => session.assignment)
            ? validateTasks(JSON.parse((await first("SELECT tasks FROM rooms WHERE id=?", who.room)).tasks))
            : null;
          for (const session of data.sessions)
            validateAssignedSession(session, catalog, who.room);
        }
        else if (key === "multiplayer") {
          require(data.multiplayer.every(record=>record.schema!==LIVE_RECORD&&!isServerLiveId(record.id)),403,'server_records_only');
          validateMultiplayerReport(data);
        }
        else
          require(
            data.projects.every((p) => p.completedAt && validWorkshop(p)),
          );
        const records = data[key].map((item) => {
          const body = JSON.stringify(canonical(item));
          require(new TextEncoder().encode(body).length <=
            (key === "sessions" ? 32768 : 65536), 413, "record_limit");
          return { id: item.id, body };
        });
        const results = await batch([
          stmt("UPDATE access SET profile=? WHERE hash=?", data.profile, hash),
          ...records.map((r) =>
            stmt(
              `INSERT INTO ${table}(room,profile,id,body) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND profile=?) ON CONFLICT(room,profile,id) DO UPDATE SET body=excluded.body${key === "sessions" ? " WHERE sessions.body <> excluded.body" : ""}`,
              who.room,
              data.profile,
              r.id,
              r.body,
              hash,
              data.profile,
            ),
          ),
          ...periodGuard(data[key]),
        ]);
        require(results[0].meta.changes === 1 && results.slice(1,1+records.length).every((r) =>
          r.meta.changes === 1 || (key === "sessions" && r.meta.changes === 0)), 401, "revoked");
        return respond({
          classId: who.room,
          profile: data.profile,
          accepted: records.map((r) => r.id),
          receivedAt: new Date().toISOString(),
          receiptSource: "server-acknowledgement",
        });
      }
      if (is("/vault/start", "POST")) {
        const m = data.meta;
        require(validId(data.profile) &&
          (!who.profile || who.profile === data.profile), 403, "profile");
        require(
          Number.isSafeInteger(data.expectedRevision) &&
            data.expectedRevision >= 0 &&
            Number.isInteger(data.bytes) &&
            data.bytes > 0 &&
            data.bytes <= MAX_COPY &&
            data.parts === Math.ceil(data.bytes / CHUNK),
        );
        require(
          m?.schema === "sendero.backup.v1" &&
            m.cipher === "AES-256-GCM" &&
            m.kdf === "PBKDF2-SHA256" &&
            m.iterations === 210000 &&
            /^[A-Za-z0-9+/=]{24}$/.test(m.salt) &&
            /^[A-Za-z0-9+/=]{16}$/.test(m.iv),
        );
        const current = await first(
          "SELECT revision FROM vaults WHERE access_hash=?",
          hash,
        );
        require((current?.revision || 0) ===
          data.expectedRevision, 409, "newer_remote_copy");
        await run(
          "DELETE FROM vault_uploads WHERE access_hash=? AND created_at<? AND id NOT IN(SELECT upload FROM vaults WHERE access_hash=?)",
          hash,
          Date.now() - 3600000,
          hash,
        );
        const id = crypto.randomUUID(),
          meta = JSON.stringify({
            schema: m.schema,
            cipher: m.cipher,
            kdf: m.kdf,
            iterations: m.iterations,
            salt: m.salt,
            iv: m.iv,
          });
        const r = await run(
          "INSERT INTO vault_uploads(id,access_hash,profile,expected,meta,parts,bytes,created_at) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM vault_uploads WHERE access_hash=?)<4",
          id,
          hash,
          data.profile,
          data.expectedRevision,
          meta,
          data.parts,
          data.bytes,
          Date.now(),
          hash,
        );
        require(r.meta.changes === 1, 409, "upload_limit");
        return respond({ uploadId: id, chunkSize: CHUNK });
      }
      if (is("/vault/part", "POST")) {
        require(
          validId(data.uploadId) &&
            Number.isInteger(data.index) &&
            typeof data.data === "string" &&
            /^[A-Za-z0-9+/=]+$/.test(data.data) &&
            data.data.length <= CHUNK,
        );
        const u = await first(
          "SELECT parts,bytes FROM vault_uploads WHERE id=? AND access_hash=? AND id NOT IN(SELECT upload FROM vaults WHERE access_hash=?)",
          data.uploadId,
          hash,
          hash,
        );
        require(u, 404, "upload");
        require(
          data.index >= 0 &&
            data.index < u.parts &&
            data.data.length === Math.min(CHUNK, u.bytes - data.index * CHUNK),
        );
        await run(
          "INSERT INTO vault_parts(upload,part,data) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM vault_uploads WHERE id=? AND access_hash=?) ON CONFLICT(upload,part) DO UPDATE SET data=excluded.data",
          data.uploadId,
          data.index,
          data.data,
          data.uploadId,
          hash,
        );
        return respond({ stored: data.index });
      }
      if (is("/vault/finish", "POST")) {
        require(validId(data.uploadId));
        const u = await first(
          "SELECT * FROM vault_uploads WHERE id=? AND access_hash=?",
          data.uploadId,
          hash,
        );
        require(u, 404, "upload");
        const stats = await first(
          "SELECT count(*) AS n,sum(length(data)) AS bytes FROM vault_parts WHERE upload=?",
          u.id,
        );
        require(stats.n === u.parts &&
          stats.bytes === u.bytes, 409, "incomplete_copy");
        const at = new Date().toISOString();
        const results = await batch([
          stmt("UPDATE access SET profile=? WHERE hash=?", u.profile, hash),
          stmt(
            "INSERT INTO vaults(access_hash,upload,revision,updated_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=? AND profile=?) AND COALESCE((SELECT revision FROM vaults WHERE access_hash=?),0)=? ON CONFLICT(access_hash) DO UPDATE SET upload=excluded.upload,revision=excluded.revision,updated_at=excluded.updated_at WHERE vaults.revision=?",
            hash,
            u.id,
            u.expected + 1,
            at,
            hash,
            u.profile,
            hash,
            u.expected,
            u.expected,
          ),
        ]);
        require(results[0].meta.changes === 1, 401, "revoked");
        require(results[1].meta.changes === 1, 409, "newer_remote_copy");
        // Only obsolete committed versions are removed; concurrent unfinished uploads remain recoverable.
        await run(
          "DELETE FROM vault_uploads WHERE access_hash=? AND expected<? AND id<>? AND id NOT IN(SELECT upload FROM vaults WHERE access_hash=?)",
          hash,
          u.expected,
          u.id,
          hash,
        );
        return respond({ revision: u.expected + 1, updatedAt: at });
      }
      if (is("/vault/abort", "POST")) {
        require(validId(data.uploadId));
        await run(
          "DELETE FROM vault_uploads WHERE id=? AND access_hash=? AND id NOT IN(SELECT upload FROM vaults WHERE access_hash=?)",
          data.uploadId,
          hash,
          hash,
        );
        return respond({ aborted: true });
      }
      if (is("/vault")) {
        const v = await first(
          "SELECT v.revision,v.updated_at,u.meta,u.parts,u.bytes FROM vaults v JOIN vault_uploads u ON u.id=v.upload WHERE v.access_hash=?",
          hash,
        );
        require(v, 404, "no_copy");
        return respond({
          chunked: true,
          revision: v.revision,
          updatedAt: v.updated_at,
          meta: JSON.parse(v.meta),
          parts: v.parts,
          bytes: v.bytes,
          chunkSize: CHUNK,
        });
      }
      if (is("/vault/part")) {
        const revision = Number(url.searchParams.get("revision")),
          index = Number(url.searchParams.get("index"));
        require(
          Number.isSafeInteger(revision) &&
            Number.isInteger(index) &&
            index >= 0,
        );
        const row = await first(
          "SELECT p.data FROM vaults v JOIN vault_parts p ON p.upload=v.upload WHERE v.access_hash=? AND v.revision=? AND p.part=?",
          hash,
          revision,
          index,
        );
        require(row, 409, "copy_changed");
        return respond({ revision, index, data: row.data });
      }
      throw new HttpError(404, "route");
    } catch (error) {
      const code = error.message || "";
      if (error instanceof HttpError)
        return respond({ error: code }, error.status);
      if(code.includes("card_outside_period"))return respond({error:"card_outside_period"},422);
      if (/profile_conflict|immutable_conflict/.test(code))
        return respond({ error: "conflicting_record" }, 409);
      if (/D1|SQLITE|quota|limit|database/i.test(code)) {
        headers["Retry-After"] = "3600";
        return respond({ error: "storage_unavailable" }, 503);
      }
      return respond({ error: "invalid_request" }, 400);
    }
  },
};
