-- Grupos abiertos: enlace público del grupo y nombres de la lista en cada plaza.
ALTER TABLE rooms ADD COLUMN join_id TEXT;
CREATE UNIQUE INDEX rooms_join_id ON rooms(join_id);
ALTER TABLE access ADD COLUMN label TEXT;
ALTER TABLE access ADD COLUMN list_number INTEGER;
