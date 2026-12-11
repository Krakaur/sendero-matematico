import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID, randomBytes } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { validateReport, SCHEMA } from "../web/core.js";
import { isAssignedTask, validateTasks, mergeTaskHistory, visibleTasks, validateAssignedSession } from "../web/assignments.js";
import { validWorkshop } from "../web/workshop.js";
import { validEnrollment, normalizeEnrollment } from "../web/enrollment.js";
import { validateRoundReport } from "../web/arcade.js";
import { validateAssignedRound } from "../web/assignments.js";
import { newJoinCode, joinCodeHash, normalizeJoinCode, JOIN_TTL_MS, JOIN_BATCH_MAX, JOIN_SCHEMA } from "../web/join-code.js";
import { validGroupRequest, newGroupId, newSeatCode, seatLabel, parseSeats, validProfileId, releaseReason, GROUP_SCHEMA, ROSTER_SCHEMA, GROUP_MAX } from "../web/groups.js";
const digest = (s) => createHash("sha256").update(s).digest("hex");
const canonical = (x) => Array.isArray(x) ? x.map(canonical)
  : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canonical(x[k])])) : x;
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function openDatabase(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,name TEXT NOT NULL,tasks TEXT NOT NULL DEFAULT '[]');
 CREATE TABLE IF NOT EXISTS access(hash TEXT PRIMARY KEY,room TEXT NOT NULL REFERENCES rooms(id),role TEXT NOT NULL,profile TEXT);
 CREATE TABLE IF NOT EXISTS sessions(room TEXT,profile TEXT,id TEXT,body TEXT NOT NULL,PRIMARY KEY(room,profile,id));
 CREATE TABLE IF NOT EXISTS projects(room TEXT,profile TEXT,id TEXT,body TEXT NOT NULL,PRIMARY KEY(room,profile,id));
 CREATE TABLE IF NOT EXISTS enrollments(room TEXT NOT NULL REFERENCES rooms(id),profile TEXT NOT NULL,body TEXT NOT NULL,updated_at TEXT NOT NULL,PRIMARY KEY(room,profile));
 CREATE TABLE IF NOT EXISTS rounds(seq INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL,profile TEXT NOT NULL,id TEXT NOT NULL,body TEXT NOT NULL,UNIQUE(room,profile,id));
 CREATE TABLE IF NOT EXISTS join_codes(hash TEXT PRIMARY KEY,access_id TEXT NOT NULL UNIQUE,room TEXT NOT NULL,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS vaults(access_hash TEXT PRIMARY KEY REFERENCES access(hash) ON DELETE CASCADE,profile TEXT NOT NULL,revision INTEGER NOT NULL,envelope TEXT NOT NULL,updated_at TEXT NOT NULL);`);
  if (
    !db
      .prepare("PRAGMA table_info(access)")
      .all()
      .some((c) => c.name === "id")
  )
    db.exec("ALTER TABLE access ADD COLUMN id TEXT");
  const columns = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
  // C26 · historial de vínculos entre código seudónimo y perfil (equivale a la migración 0008).
  db.exec("CREATE TABLE IF NOT EXISTS seat_links(seq INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, code TEXT NOT NULL, list_number INTEGER, profile TEXT NOT NULL, released_at TEXT NOT NULL, reason TEXT NOT NULL CHECK(reason IN ('same_child','other_child','unspecified')))");
  if (!columns("rooms").includes("join_id")) { db.exec("ALTER TABLE rooms ADD COLUMN join_id TEXT"); db.exec("CREATE UNIQUE INDEX IF NOT EXISTS rooms_join_id ON rooms(join_id)"); }
  if (!columns("access").includes("label")) db.exec("ALTER TABLE access ADD COLUMN label TEXT");
  if (!columns("access").includes("list_number")) db.exec("ALTER TABLE access ADD COLUMN list_number INTEGER");
  // C25 · minimización: los nombres guardados por versiones anteriores se sustituyen por códigos seudónimos.
  if (db.prepare("PRAGMA user_version").get().user_version < 7) {
    db.exec("UPDATE access SET label=upper(substr(hex(randomblob(4)),1,6)) WHERE role='student' AND label IS NOT NULL");
    db.exec("PRAGMA user_version=7");
  }
  for (const row of db
    .prepare("SELECT hash FROM access WHERE id IS NULL")
    .all())
    db.prepare("UPDATE access SET id=? WHERE hash=?").run(
      randomUUID(),
      row.hash,
    );
  return db;
}
export function issueAccess(db, room, role, token) {
  db.prepare("INSERT INTO access(hash,room,role,id) VALUES(?,?,?,?)").run(
    digest(token),
    room,
    role,
    randomUUID(),
  );
}
export function receiver(db, { origins = [], publicEndpoint = null } = {}) {
  const joinAttempts = new Map();
  return createServer(async (req, res) => {
    const origin = req.headers.origin;
    const json = (status, data) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(data));
    };
    if (origin && !origins.includes(origin))
      return json(403, { error: "origin" });
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    if (req.method === "OPTIONS") {
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type",
      );
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.writeHead(204);
      return res.end();
    }
    if (req.url === "/join" && req.method === "POST") {
      // Canje público de un código de un solo uso; límite simple por dirección.
      const ip = req.socket.remoteAddress || "local", now = Date.now();
      const bucket = joinAttempts.get(ip) || { n: 0, since: now };
      if (now - bucket.since > 600000) { bucket.n = 0; bucket.since = now; }
      if (++bucket.n > 30) { joinAttempts.set(ip, bucket); return json(429, { error: "join_budget" }); }
      joinAttempts.set(ip, bucket);
      try {
        const chunks = []; let bytes = 0;
        for await (const chunk of req) { bytes += chunk.length; if (bytes > 1024) throw Error("size"); chunks.push(chunk); }
        const code = normalizeJoinCode(JSON.parse(Buffer.concat(chunks).toString("utf8"))?.code);
        if (!code) return json(400, { error: "join_code" });
        const hash = await joinCodeHash(code);
        const secret = randomBytes(32).toString("hex");
        db.exec("BEGIN IMMEDIATE");
        try {
          const row = db.prepare("SELECT j.access_id,j.room,j.expires_at FROM join_codes j JOIN access a ON a.id=j.access_id AND a.room=j.room WHERE j.hash=? AND a.role='student' AND a.hash LIKE 'pending:%'").get(hash);
          if (!row || row.expires_at <= now) { db.exec("ROLLBACK"); return json(404, { error: "join_code" }); }
          db.prepare("UPDATE access SET hash=? WHERE id=? AND room=?").run(digest(secret), row.access_id, row.room);
          db.prepare("DELETE FROM join_codes WHERE hash=?").run(hash);
          db.exec("COMMIT");
          return json(200, { schema: "sendero.invitation.v1", role: "student", classId: row.room, token: secret, endpoint: publicEndpoint || undefined });
        } catch (error) { db.exec("ROLLBACK"); throw error; }
      } catch { return json(400, { error: "join_code" }); }
    }
    const groupRoute = req.url.match(/^\/groups\/([2-9a-km-zA-HJ-NP-Z]{10})(\/claim)?$/);
    if ((req.url === "/groups" && req.method === "POST") || (groupRoute && req.method === (groupRoute[2] ? "POST" : "GET"))) {
      const read = async (limit) => {
        const chunks = []; let bytes = 0;
        for await (const chunk of req) { bytes += chunk.length; if (bytes > limit) throw Error("size"); chunks.push(chunk); }
        return JSON.parse(Buffer.concat(chunks).toString("utf8"));
      };
      try {
        if (req.url === "/groups") {
          let group;
          try { group = validGroupRequest(await read(8192)); } catch (error) { return json(400, { error: "group", message: error.message }); }
          const id = randomUUID(), secret = randomBytes(32).toString("hex"), joinId = newGroupId((n) => randomBytes(n));
          db.exec("BEGIN IMMEDIATE");
          try {
            db.prepare("INSERT INTO rooms(id,name,join_id) VALUES(?,?,?)").run(id, group.name, joinId);
            db.prepare("INSERT INTO access(hash,room,role,id) VALUES(?,?,'teacher',?)").run(digest(secret), id, randomUUID());
            for (const st of group.students) db.prepare("INSERT INTO access(hash,room,role,id,label,list_number) VALUES(?,?,'student',?,?,?)").run("pending:" + randomBytes(16).toString("hex"), id, randomUUID(), newSeatCode(), st.list);
            db.exec("COMMIT");
          } catch (error) { db.exec("ROLLBACK"); throw error; }
          return json(200, { schema: GROUP_SCHEMA, classId: id, name: group.name, joinId, endpoint: publicEndpoint || undefined, teacher: { schema: "sendero.invitation.v1", role: "teacher", classId: id, token: secret, endpoint: publicEndpoint || undefined } });
        }
        const room = db.prepare("SELECT id,name FROM rooms WHERE join_id=?").get(groupRoute[1]);
        if (!room) return json(404, { error: "group" });
        if (!groupRoute[2]) {
          const seats = db.prepare("SELECT id,list_number,(hash LIKE 'pending:%') AS free FROM access WHERE room=? AND role='student' AND label IS NOT NULL ORDER BY list_number").all(room.id);
          return json(200, { schema: ROSTER_SCHEMA, classId: room.id, name: room.name, seats: seats.map((x) => ({ id: x.id, list: x.list_number, name: seatLabel(x.list_number), taken: !x.free })) });
        }
        const claim = await read(1024);
        if (typeof claim?.seat !== "string" || !validProfileId(claim?.profile)) return json(400, { error: "claim" });
        const secret = randomBytes(32).toString("hex");
        db.exec("BEGIN IMMEDIATE");
        try {
          const changed = db.prepare("UPDATE access SET hash=?,profile=? WHERE id=? AND room=? AND role='student' AND label IS NOT NULL AND hash LIKE 'pending:%' AND NOT EXISTS(SELECT 1 FROM access WHERE room=? AND profile=?)").run(digest(secret), claim.profile, claim.seat, room.id, room.id, claim.profile).changes;
          if (changed !== 1) { db.exec("ROLLBACK"); return json(409, { error: "seat_taken" }); }
          db.prepare("DELETE FROM join_codes WHERE access_id=?").run(claim.seat);
          db.exec("COMMIT");
        } catch (error) { db.exec("ROLLBACK"); throw error; }
        const seat = db.prepare("SELECT list_number FROM access WHERE id=?").get(claim.seat);
        return json(200, { schema: "sendero.invitation.v1", role: "student", classId: room.id, token: secret, endpoint: publicEndpoint || undefined, list: seat.list_number, name: seatLabel(seat.list_number) });
      } catch { return json(400, { error: "group" }); }
    }
    const token = req.headers.authorization?.match(/^Bearer (.{32,200})$/)?.[1];
    const who =
      token &&
      db.prepare("SELECT * FROM access WHERE hash=?").get(digest(token));
    if (!who) return json(401, { error: "unauthorized" });
    const body = async () => {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 10 * 1024 * 1024) throw Error("size");
        chunks.push(chunk);
      }
      if (!db.prepare("SELECT hash FROM access WHERE hash=?").get(who.hash))
        throw Error("revoked");
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    };
    try {
      if (req.url === "/capabilities" && req.method === "GET")
        return json(200, {
          version: 2,
          features: ["projects", "vault", "students", "enrollment", "assignments-v2", "assignments-reasoning-v1", "assignments-arithmetic-v1", "assignments-workshops-v1", "assignments-reasoning-expanded-v1", "assignments-reasoning-expanded-v2", "assignments-reasoning-supported-v1", "rounds-v1", "assignments-game-round-v1", "join-codes-v1", "open-groups-v1"],
        });
      if (req.url === "/vault" && req.method === "GET") {
        const v = db
          .prepare(
            "SELECT revision,envelope,updated_at FROM vaults WHERE access_hash=?",
          )
          .get(who.hash);
        return v
          ? json(200, {
              revision: v.revision,
              envelope: JSON.parse(v.envelope),
              updatedAt: v.updated_at,
            })
          : json(404, { error: "no_copy" });
      }
      if (req.url === "/vault" && req.method === "POST") {
        const data = await body(),
          v = data.envelope;
        if (
          !/^[a-zA-Z0-9-]{1,60}$/.test(data.profile) ||
          !Number.isInteger(data.expectedRevision) ||
          data.expectedRevision < 0 ||
          v?.schema !== "sendero.backup.v1" ||
          v.cipher !== "AES-256-GCM" ||
          v.kdf !== "PBKDF2-SHA256" ||
          v.iterations !== 210000 ||
          typeof v.data !== "string" ||
          v.data.length > 9 * 1024 * 1024 ||
          typeof v.salt !== "string" ||
          typeof v.iv !== "string"
        )
          return json(400, { error: "invalid_copy" });
        const revision = data.expectedRevision + 1,
          at = new Date().toISOString();
        db.exec("BEGIN IMMEDIATE");
        try {
          const account = db
            .prepare("SELECT profile FROM access WHERE hash=?")
            .get(who.hash);
          const old = db
            .prepare("SELECT revision,profile FROM vaults WHERE access_hash=?")
            .get(who.hash);
          if (
            !account ||
            (account.profile && account.profile !== data.profile) ||
            (old && old.profile !== data.profile)
          ) {
            db.exec("ROLLBACK");
            return json(403, { error: "profile" });
          }
          if ((old?.revision || 0) !== data.expectedRevision) {
            db.exec("ROLLBACK");
            return json(409, { error: "newer_remote_copy" });
          }
          db.prepare(
            "INSERT INTO vaults VALUES(?,?,?,?,?) ON CONFLICT(access_hash) DO UPDATE SET revision=excluded.revision,envelope=excluded.envelope,updated_at=excluded.updated_at",
          ).run(who.hash, data.profile, revision, JSON.stringify(v), at);
          db.prepare("UPDATE access SET profile=? WHERE hash=?").run(
            data.profile,
            who.hash,
          );
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
        return json(200, { revision, updatedAt: at });
      }
      if (req.url === "/enrollment" && req.method === "POST") {
        if (who.role !== "student") return json(403, { error: "role" });
        const data = await body();
        if (typeof data.profile !== "string" || !/^[a-zA-Z0-9-]{1,60}$/.test(data.profile) || !validEnrollment(data.enrollment))
          return json(400, { error: "invalid_enrollment" });
        const enrollment = normalizeEnrollment(data.enrollment);
        db.exec("BEGIN IMMEDIATE");
        try {
          const account = db.prepare("SELECT profile FROM access WHERE hash=? AND room=? AND role='student'").get(who.hash, who.room);
          if (!account) throw new HttpError(401, "revoked");
          if (account.profile && account.profile !== data.profile)
            throw new HttpError(403, "profile");
          db.prepare("UPDATE access SET profile=? WHERE hash=?").run(data.profile, who.hash);
          db.prepare("INSERT INTO enrollments(room,profile,body,updated_at) VALUES(?,?,?,?) ON CONFLICT(room,profile) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at")
            .run(who.room, data.profile, JSON.stringify(enrollment), new Date().toISOString());
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
        return json(200, { classId:who.room, profile:data.profile, enrollment });
      }
      if (
        req.url === "/students" &&
        req.method === "GET" &&
        who.role === "teacher"
      )
      {
        const links = db.prepare("SELECT code,profile,released_at,reason FROM seat_links WHERE room=? ORDER BY seq").all(who.room);
        const previous = (code) => links.filter((l) => l.code === code).map((l) => ({profile:l.profile,releasedAt:l.released_at,reason:l.reason}));
        return json(200, {
          group: db.prepare("SELECT name,join_id AS joinId FROM rooms WHERE id=?").get(who.room),
          students: db
            .prepare(
              "SELECT a.id,a.profile,a.label,a.list_number,e.body,(a.hash LIKE 'pending:%') AS pending,j.expires_at FROM access a LEFT JOIN enrollments e ON a.room=e.room AND a.profile=e.profile LEFT JOIN join_codes j ON j.access_id=a.id WHERE a.room=? AND a.role='student' ORDER BY a.rowid",
            )
            .all(who.room).map(({id,profile,label,list_number,body,pending,expires_at}) => ({id,profile,...(label ? {code:label,list:list_number,name:seatLabel(list_number),previous:previous(label)} : {}),enrollment:body ? JSON.parse(body) : null,...(pending ? {pending:true,expiresAt:expires_at ? new Date(expires_at).toISOString() : null} : {})})),
        });
      }
      if (
        req.url === "/students" &&
        req.method === "POST" &&
        who.role === "teacher"
      ) {
        if (
          db
            .prepare(
              "SELECT count(*) AS n FROM access WHERE room=? AND role='student'",
            )
            .get(who.room).n >= 60
        )
          return json(409, { error: "class_limit" });
        const token = randomBytes(32).toString("hex");
        issueAccess(db, who.room, "student", token);
        return json(200, {
          schema: "sendero.invitation.v1",
          role: "student",
          classId: who.room,
          token,
        });
      }
      if (req.url === "/students/release" && req.method === "POST" && who.role === "teacher") {
        const { id, reason } = await body();
        const seat = db.prepare("SELECT id,label,list_number,profile FROM access WHERE id=? AND room=? AND role='student' AND label IS NOT NULL").get(id, who.room);
        if (!seat) return json(404, { error: "seat" });
        db.exec("BEGIN IMMEDIATE");
        try {
          if (seat.profile) db.prepare("INSERT INTO seat_links(room,code,list_number,profile,released_at,reason) VALUES(?,?,?,?,?,?)").run(who.room, seat.label, seat.list_number, seat.profile, new Date().toISOString(), releaseReason(reason));
          db.prepare("DELETE FROM access WHERE id=? AND room=?").run(seat.id, who.room);
          db.prepare("DELETE FROM join_codes WHERE access_id=?").run(seat.id);
          db.prepare("INSERT INTO access(hash,room,role,id,label,list_number) VALUES(?,?,'student',?,?,?)").run("pending:" + randomBytes(16).toString("hex"), who.room, randomUUID(), seat.label, seat.list_number);
          db.exec("COMMIT");
        } catch (error) { db.exec("ROLLBACK"); throw error; }
        return json(200, { released: seat.id });
      }
      if (req.url === "/students/seats" && req.method === "POST" && who.role === "teacher") {
        let seats;
        try { seats = parseSeats((await body()).students); } catch (error) { return json(400, { error: "names", message: error.message }); }
        if (!seats.length) return json(400, { error: "names" });
        const existing = db.prepare("SELECT list_number AS n FROM access WHERE room=? AND role='student'").all(who.room);
        if (existing.length + seats.length > GROUP_MAX) return json(409, { error: "class_limit" });
        const repeated = seats.find((s) => existing.some((e) => e.n === s.list));
        if (repeated) return json(409, { error: "names", message: `El número ${repeated.list} ya está en el grupo.` });
        for (const st of seats) db.prepare("INSERT INTO access(hash,room,role,id,label,list_number) VALUES(?,?,'student',?,?,?)").run("pending:" + randomBytes(16).toString("hex"), who.room, randomUUID(), newSeatCode(), st.list);
        return json(200, { added: seats.length });
      }
      if (req.url === "/students/codes" && req.method === "POST" && who.role === "teacher") {
        const { count } = await body();
        if (!Number.isInteger(count) || count < 1 || count > JOIN_BATCH_MAX) return json(400, { error: "count" });
        const expires = Date.now() + JOIN_TTL_MS, codes = [];
        db.exec("BEGIN IMMEDIATE");
        try {
          if (db.prepare("SELECT count(*) AS n FROM access WHERE room=? AND role='student'").get(who.room).n + count > 60)
            throw new HttpError(409, "class_limit");
          for (let i = 0; i < count; i++) {
            const code = newJoinCode((n) => randomBytes(n)), id = randomUUID();
            db.prepare("INSERT INTO access(hash,room,role,id) VALUES(?,?,'student',?)").run("pending:" + randomBytes(16).toString("hex"), who.room, id);
            db.prepare("INSERT INTO join_codes(hash,access_id,room,expires_at) VALUES(?,?,?,?)").run(await joinCodeHash(code), id, who.room, expires);
            codes.push({ id, code, expiresAt: new Date(expires).toISOString() });
          }
          db.exec("COMMIT");
        } catch (error) { db.exec("ROLLBACK"); throw error; }
        return json(200, { schema: JOIN_SCHEMA, classId: who.room, codes });
      }
      if (
        req.url === "/students/revoke" &&
        req.method === "POST" &&
        who.role === "teacher"
      ) {
        const { id } = await body();
        if (typeof id !== "string" || id.length > 80)
          return json(400, { error: "id" });
        const result = db
          .prepare(
            "DELETE FROM access WHERE id=? AND room=? AND role='student'",
          )
          .run(id, who.room);
        db.prepare("DELETE FROM join_codes WHERE access_id=? AND room=?").run(id, who.room);
        return json(200, { revoked: result.changes === 1 });
      }
      if (
        req.url === "/projects" &&
        req.method === "POST" &&
        who.role === "student"
      ) {
        const data = await body(),
          bound = db
            .prepare("SELECT profile FROM access WHERE hash=?")
            .get(who.hash)?.profile;
        if (
          !/^[a-zA-Z0-9-]{1,60}$/.test(data.profile) ||
          (bound && bound !== data.profile) ||
          !Array.isArray(data.projects) ||
          data.projects.length > 5000 ||
          !data.projects.every((s) => s.completedAt && validWorkshop(s))
        )
          return json(400, { error: "invalid_projects" });
        db.exec("BEGIN IMMEDIATE");
        try {
          for (const p of data.projects) {
            const old = db
              .prepare(
                "SELECT body FROM projects WHERE room=? AND profile=? AND id=?",
              )
              .get(who.room, data.profile, p.id);
            if (old && !isDeepStrictEqual(JSON.parse(old.body), p))
              throw Error("conflict");
            if (!old)
              db.prepare("INSERT INTO projects VALUES(?,?,?,?)").run(
                who.room,
                data.profile,
                p.id,
                JSON.stringify(p),
              );
          }
          db.prepare("UPDATE access SET profile=? WHERE hash=?").run(
            data.profile,
            who.hash,
          );
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
        return json(200, {
          classId: who.room,
          profile: data.profile,
          accepted: data.projects.map((p) => p.id),
          receivedAt: new Date().toISOString(),
        });
      }
      if (
        req.url === "/projects" &&
        req.method === "GET" &&
        who.role === "teacher"
      ) {
        const grouped = new Map();
        for (const row of db
          .prepare("SELECT profile,body FROM projects WHERE room=?")
          .all(who.room)) {
          if (!grouped.has(row.profile)) grouped.set(row.profile, []);
          grouped.get(row.profile).push(JSON.parse(row.body));
        }
        return json(200, {
          reports: [...grouped].map(([profile, projects]) => ({
            profile,
            projects,
          })),
        });
      }
      if (req.url === "/tasks" && req.method === "GET") {
        if (!["teacher", "student"].includes(who.role))
          return json(403, { error: "role" });
        const row = db.prepare("SELECT tasks FROM rooms WHERE id=?").get(who.room);
        const tasks = validateTasks(JSON.parse(row.tasks));
        return json(200, {
          tasks: who.role === "teacher" ? tasks : visibleTasks(tasks, who.profile),
          revision: digest(row.tasks),
        });
      }
      if (req.url === "/tasks" && req.method === "POST" && who.role === "teacher") {
        const data = await body();
        const incoming = validateTasks(data.tasks);
        db.exec("BEGIN IMMEDIATE");
        let tasks, serialized;
        try {
          const row = db.prepare("SELECT tasks FROM rooms WHERE id=?").get(who.room);
          const existing = validateTasks(JSON.parse(row.tasks));
          const currentRevision = digest(row.tasks);
          if ((incoming.some(isAssignedTask) || existing.some(isAssignedTask) || data.expectedRevision != null)
              && data.expectedRevision !== currentRevision)
            throw new HttpError(409, "task_history_changed");
          tasks = mergeTaskHistory(existing, incoming, who.room);
          serialized = JSON.stringify(canonical(tasks));
          if (Buffer.byteLength(serialized) > 192 * 1024)
            throw new HttpError(413, "task_history_limit");
          const result = db.prepare("UPDATE rooms SET tasks=? WHERE id=? AND tasks=? AND EXISTS(SELECT 1 FROM access WHERE hash=? AND room=? AND role='teacher')")
            .run(serialized, who.room, row.tasks, who.hash, who.room);
          if (result.changes !== 1) throw new HttpError(409, "task_history_changed");
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
        return json(200, { tasks, revision: digest(serialized) });
      }
      if (
        req.url === "/reports" &&
        req.method === "POST" &&
        who.role === "student"
      ) {
        const report = validateReport(await body());
        if (who.profile && who.profile !== report.profile)
          return json(403, { error: "profile" });
        db.exec("BEGIN IMMEDIATE");
        try {
          const bound = db
            .prepare("SELECT profile FROM access WHERE hash=?")
            .get(who.hash).profile;
          if (bound && bound !== report.profile) throw new HttpError(403, "profile");
          const catalog = report.sessions.some((session) => session.assignment)
            ? validateTasks(JSON.parse(db.prepare("SELECT tasks FROM rooms WHERE id=?").get(who.room).tasks))
            : null;
          for (const s of report.sessions) {
            validateAssignedSession(s, catalog, who.room);
            const old = db
              .prepare(
                "SELECT body FROM sessions WHERE room=? AND profile=? AND id=?",
              )
              .get(who.room, report.profile, s.id);
            if (old && !isDeepStrictEqual(JSON.parse(old.body), s))
              throw new HttpError(409, "conflicting_record");
            if (!old)
              db.prepare("INSERT INTO sessions VALUES(?,?,?,?)").run(
                who.room,
                report.profile,
                s.id,
                JSON.stringify(s),
              );
          }
          db.prepare("UPDATE access SET profile=? WHERE hash=?").run(
            report.profile,
            who.hash,
          );
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
        return json(200, {
          classId: who.room,
          profile: report.profile,
          accepted: report.sessions.map((s) => s.id),
          receivedAt: new Date().toISOString(),
          receiptSource: "server-acknowledgement",
        });
      }
      if (
        req.url === "/reports" &&
        req.method === "GET" &&
        who.role === "teacher"
      ) {
        const grouped = new Map();
        for (const row of db
          .prepare("SELECT profile,body FROM sessions WHERE room=?")
          .all(who.room)) {
          if (!grouped.has(row.profile)) grouped.set(row.profile, []);
          grouped.get(row.profile).push(JSON.parse(row.body));
        }
        return json(200, {
          confirmedAt: new Date().toISOString(),
          confirmationSource: "server-read",
          reports: [...grouped].map(([profile, sessions]) => ({
            schema: SCHEMA,
            profile,
            sessions,
          })),
        });
      }
      const route = new URL(req.url, "http://receiver.local");
      if (route.pathname === "/rounds" && req.method === "POST" && who.role === "student") {
        const report = validateRoundReport(await body());
        if (!report.rounds.length || report.rounds.length > 20) return json(400, { error: "rounds" });
        db.exec("BEGIN IMMEDIATE");
        try {
          const bound = db.prepare("SELECT profile FROM access WHERE hash=?").get(who.hash)?.profile;
          if (bound && bound !== report.profile) throw new HttpError(403, "profile");
          const catalog = report.rounds.some((r) => r.assignment)
            ? validateTasks(JSON.parse(db.prepare("SELECT tasks FROM rooms WHERE id=?").get(who.room).tasks)) : null;
          for (const r of report.rounds) {
            validateAssignedRound(r, catalog, who.room);
            const serialized = JSON.stringify(canonical(r));
            const old = db.prepare("SELECT body FROM rounds WHERE room=? AND profile=? AND id=?").get(who.room, report.profile, r.id);
            if (old && old.body !== serialized) throw new HttpError(409, "conflicting_record");
            if (!old) db.prepare("INSERT INTO rounds(room,profile,id,body) VALUES(?,?,?,?)").run(who.room, report.profile, r.id, serialized);
          }
          db.prepare("UPDATE access SET profile=? WHERE hash=?").run(report.profile, who.hash);
          db.exec("COMMIT");
        } catch (error) { db.exec("ROLLBACK"); throw error; }
        return json(200, { classId: who.room, profile: report.profile, accepted: report.rounds.map((r) => r.id), receivedAt: new Date().toISOString() });
      }
      if (route.pathname === "/rounds" && req.method === "GET" && who.role === "teacher") {
        const after = Number(route.searchParams.get("after") || 0);
        if (!Number.isSafeInteger(after) || after < 0) return json(400, { error: "cursor" });
        const rows = db.prepare("SELECT seq,profile,body FROM rounds WHERE room=? AND seq>? ORDER BY seq LIMIT 200").all(who.room, after);
        const groups = new Map();
        for (const row of rows) {
          if (!groups.has(row.profile)) groups.set(row.profile, { schema: "sendero.round-report.v1", profile: row.profile, rounds: [] });
          groups.get(row.profile).rounds.push(JSON.parse(row.body));
        }
        return json(200, { reports: [...groups.values()], cursor: rows.at(-1)?.seq || after, more: rows.length === 200, confirmedAt: new Date().toISOString() });
      }
      return json(403, { error: "permission" });
    } catch (error) {
      return json(error instanceof HttpError ? error.status : 400, { error: error instanceof HttpError ? error.message : "invalid_or_conflicting_data" });
    }
  });
}
