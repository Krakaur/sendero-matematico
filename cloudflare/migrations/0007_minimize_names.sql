-- C25 · Minimización de datos de menores.
-- Los nombres de la lista dejan de guardarse en el servidor del aula. Cada plaza conserva su
-- número de lista y recibe un código seudónimo persistente; la llave número → nombre queda en
-- el dispositivo de la docente (custodia de la escuela).
-- Esta migración borra de forma irreversible los nombres guardados por las versiones 0.22–0.27.
UPDATE access SET label = upper(substr(hex(randomblob(4)), 1, 6)) WHERE role = 'student' AND label IS NOT NULL;
