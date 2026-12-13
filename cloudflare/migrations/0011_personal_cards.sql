-- A numbered seat identifies a person, each enrolled device retains its own classroom access.
CREATE TABLE card_people(
  room TEXT NOT NULL, person TEXT NOT NULL, seat TEXT NOT NULL UNIQUE,
  drawing INTEGER NOT NULL CHECK(drawing >= 0 AND drawing < 60),
  PRIMARY KEY(room,person), UNIQUE(room,drawing)
);
CREATE TABLE card_devices(
  room TEXT NOT NULL, person TEXT NOT NULL, device TEXT NOT NULL UNIQUE, profile TEXT NOT NULL,
  linked_at TEXT NOT NULL, until_at TEXT, valid INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(room,profile)
);
CREATE INDEX card_devices_person ON card_devices(room,person,valid,linked_at);
CREATE TABLE card_issues(room TEXT NOT NULL, person TEXT NOT NULL, device TEXT NOT NULL UNIQUE, PRIMARY KEY(room,person));
CREATE TABLE research_studies(room TEXT PRIMARY KEY, folio TEXT NOT NULL, key_hash TEXT NOT NULL UNIQUE, revision INTEGER NOT NULL DEFAULT 0, change_id TEXT NOT NULL);
CREATE TABLE research_grants(room TEXT NOT NULL, person TEXT NOT NULL, valid_from TEXT NOT NULL, PRIMARY KEY(room,person));
CREATE TRIGGER remove_personal_seat AFTER DELETE ON access WHEN EXISTS(SELECT 1 FROM card_people WHERE seat=OLD.id)
BEGIN
  DELETE FROM access WHERE id IN (SELECT device FROM card_devices WHERE room=OLD.room AND person=OLD.label AND device!=OLD.id);
  DELETE FROM access WHERE id IN (SELECT device FROM card_issues WHERE room=OLD.room AND person=OLD.label);
  DELETE FROM card_issues WHERE room=OLD.room AND person=OLD.label;
  UPDATE card_devices SET valid=0 WHERE room=OLD.room AND person=OLD.label;
  DELETE FROM research_grants WHERE room=OLD.room AND person=OLD.label;
  UPDATE research_studies SET revision=revision+1 WHERE room=OLD.room;
  DELETE FROM card_people WHERE seat=OLD.id;
END;
