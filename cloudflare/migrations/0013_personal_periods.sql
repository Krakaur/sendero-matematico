-- Each reactivation retains the previous device credential and its closed interval.
CREATE TABLE card_device_history(
  room TEXT NOT NULL, person TEXT NOT NULL, device TEXT PRIMARY KEY, profile TEXT NOT NULL,
  linked_at TEXT NOT NULL, until_at TEXT NOT NULL, valid INTEGER NOT NULL
);
CREATE INDEX card_history_profile ON card_device_history(room,profile,person,linked_at);
CREATE VIEW card_membership_periods AS
SELECT room,person,device,profile,linked_at,until_at,valid FROM card_devices
UNION ALL SELECT room,person,device,profile,linked_at,until_at,valid FROM card_device_history;
ALTER TABLE access ADD COLUMN personal_card INTEGER NOT NULL DEFAULT 0;
UPDATE access SET personal_card=1 WHERE id IN(SELECT device FROM card_devices);
CREATE TRIGGER mark_personal_access AFTER INSERT ON card_devices
BEGIN UPDATE access SET personal_card=1 WHERE id=NEW.device; END;
CREATE TRIGGER mark_reactivated_access AFTER UPDATE OF device ON card_devices
BEGIN UPDATE access SET personal_card=1 WHERE id=NEW.device; END;
CREATE TRIGGER retire_archived_credentials AFTER DELETE ON access WHEN OLD.label IS NOT NULL
BEGIN
  DELETE FROM access WHERE id!=OLD.id AND id IN(SELECT device FROM card_device_history WHERE room=OLD.room AND person=OLD.label);
  UPDATE card_device_history SET valid=0 WHERE room=OLD.room AND person=OLD.label;
END;
-- This guard runs inside the activity write transaction. It retains no submitted timestamps.
CREATE TABLE card_write_guard(device TEXT NOT NULL, started_at TEXT);
CREATE TRIGGER check_personal_period BEFORE INSERT ON card_write_guard
BEGIN
  SELECT RAISE(ABORT,'card_outside_period') WHERE NOT EXISTS(
    SELECT 1 FROM card_membership_periods a JOIN card_membership_periods p
      ON p.room=a.room AND p.person=a.person AND p.profile=a.profile
    WHERE a.device=NEW.device AND a.valid=1 AND p.valid=1 AND p.linked_at<=a.linked_at
      AND julianday(NEW.started_at)>=julianday(p.linked_at)
      AND (p.until_at IS NULL OR julianday(NEW.started_at)<julianday(p.until_at)));
  SELECT RAISE(IGNORE);
END;
