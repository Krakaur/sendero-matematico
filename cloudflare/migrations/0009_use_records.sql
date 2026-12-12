-- C27 · Informe de uso: retos de la semana y registro de partidas (terminadas o abandonadas)
-- con contexto técnico grueso. Inmutables por aula, perfil, tipo e identificador, como las rondas.
CREATE TABLE use_records(seq INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL REFERENCES rooms(id),profile TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('reto','uso')),id TEXT NOT NULL,body TEXT NOT NULL,UNIQUE(room,profile,kind,id));
CREATE INDEX use_records_room_seq ON use_records(room,seq);
CREATE TRIGGER immutable_use_record BEFORE UPDATE OF body ON use_records WHEN OLD.body != NEW.body
BEGIN SELECT RAISE(ABORT,'immutable_conflict'); END;
