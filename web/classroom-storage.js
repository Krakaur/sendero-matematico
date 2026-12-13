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

// Exact serialized content distinguishes an unchanged tab, convergence and competing edits.
export function profileWriteDisposition(baseline,local,saved) {
  if(saved===local)return 'same';
  if(saved===baseline)return 'unchanged';
  return local===baseline?'adopt':'conflict';
}

export function preserveProfileBranch(storage,profile,serialized,previousKey=null) {
  const prefix='sendero.conflict.'+profile+'.';
  if(previousKey?.startsWith(prefix) && storage.getItem(previousKey)===serialized)return {key:previousKey,created:false};
  // Old versions used timestamp-only keys. Read values only for branches of this exact profile.
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(key?.startsWith(prefix) && storage.getItem(key)===serialized)return {key,created:false};
  }
  let key;
  do{key=prefix+Date.now()+'-'+crypto.randomUUID();}while(storage.getItem(key)!==null);
  storage.setItem(key,serialized);
  return {key,created:true};
}
