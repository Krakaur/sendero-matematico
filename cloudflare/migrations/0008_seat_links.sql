-- C26 · Historial de vínculos entre código seudónimo y perfil.
-- Al liberar un número, el vínculo anterior ya no se pierde: queda aquí con su motivo.
-- 'same_child': el mismo niño cambió de dispositivo (las trayectorias se unen).
-- 'other_child': otro niño eligió el número por error (esas partidas se separan).
-- 'unspecified': liberado por una versión anterior del juego, sin motivo.
CREATE TABLE seat_links(
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  room TEXT NOT NULL REFERENCES rooms(id),
  code TEXT NOT NULL,
  list_number INTEGER,
  profile TEXT NOT NULL,
  released_at TEXT NOT NULL,
  reason TEXT NOT NULL CHECK(reason IN ('same_child','other_child','unspecified'))
);
CREATE INDEX seat_links_room_code ON seat_links(room, code);
