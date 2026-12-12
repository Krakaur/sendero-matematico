// La red responde de forma asíncrona. Volver a comprobar la misma copia y el vínculo al guardar.
export function writeClassroomMutation(storage, key, link, mutate, active) {
  const original = storage.getItem(key);
  const conflict = () => Object.assign(new Error('Otra pestaña cambió el perfil; se conserva el progreso de ambas.'), {profileConflict: true});
  if (active && (active.conflict || original !== active.baseline)) throw conflict();
  const stored = original && JSON.parse(original);
  const matches = candidate => candidate?.enabled && candidate.token === link.token &&
    candidate.classId === link.classId && candidate.endpoint === link.endpoint && candidate.role === link.role;
  if (!matches(stored?.classroom) || (active && !matches(active.state.classroom)))
    throw Error('El vínculo del aula cambió durante la conexión.');
  const candidate = active ? structuredClone(active.state) : stored;
  mutate(candidate);
  const serialized = JSON.stringify(candidate);
  if (storage.getItem(key) !== original) throw conflict();
  if (serialized !== original) storage.setItem(key, serialized);
  return {candidate, serialized};
}
