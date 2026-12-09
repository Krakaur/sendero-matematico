-- Río rápido: rondas de juego inmutables por aula y perfil.
CREATE TABLE rounds(seq INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL REFERENCES rooms(id),profile TEXT NOT NULL,id TEXT NOT NULL,body TEXT NOT NULL,UNIQUE(room,profile,id));
CREATE INDEX rounds_room_seq ON rounds(room,seq);
CREATE TRIGGER immutable_round BEFORE UPDATE OF body ON rounds WHEN OLD.body != NEW.body
BEGIN SELECT RAISE(ABORT,'immutable_conflict'); END;
-- Códigos cortos de un solo uso. Sólo se guarda su huella; el acceso queda pendiente
-- (hash 'pending:…') hasta el canje, que crea la invitación real.
CREATE TABLE join_codes(hash TEXT PRIMARY KEY,access_id TEXT NOT NULL UNIQUE REFERENCES access(id) ON DELETE CASCADE,room TEXT NOT NULL REFERENCES rooms(id),expires_at INTEGER NOT NULL);
CREATE INDEX join_codes_room ON join_codes(room);
