// Link credentials can be refreshed or removed. Keep overdue evidence tied to its
// original classroom, endpoint and profile without storing a token with the records.
export function useOutbox(state, create = false) {
  const link = state.classroom;
  if (link?.role !== 'student') return null;
  const boxes = state.useOutboxes || [];
  const current = boxes.find(box => box.classId === link.classId && box.endpoint === link.endpoint && box.profile === state.profile);
  if (current || !create) return current || null;
  const box = {classId: link.classId, endpoint: link.endpoint, profile: state.profile, retos: [], usage: []};
  (state.useOutboxes ||= []).push(box);
  return box;
}

// Keep the short on-device history separate from evidence still due to a linked classroom.
// Only evicted records need a second storage location.
export function trimUseHistory(history, limit, state, kind) {
  let overflow = history.length - limit;
  if (overflow <= 0) return history;
  const evicted = [];
  const kept = history.filter(record => {
    if (!overflow || (kind === 'usage' && record.status === 'en-curso')) return true;
    overflow--;
    evicted.push(record);
    return false;
  });
  const link = state?.classroom;
  if (link?.role === 'student') {
    const received = new Set((kind === 'rounds' ? link.roundsReceived : link.useReceived?.[kind]) || []);
    const rejected = new Set((kind === 'rounds' ? link.roundsRejected : link.useRejected?.[kind]) || []);
    const waiting = evicted.filter(record =>
      (!record.profile || record.profile === state.profile) && (!record.assignment || record.assignment.classId === link.classId) && (!received.has(record.id) || rejected.has(record.id)));
    if (waiting.length) {
      const queue = useOutbox(state, true)[kind] ||= [];
      const ids = new Set(queue.map(record => record.id));
      for (const record of waiting) {
        if (!ids.has(record.id)) { queue.push(record); ids.add(record.id); }
      }
    }
  }
  return kept;
}

// Read in chronological insertion order. Older profiles only have the main history.
export function useEvidence(state, kind) {
  const queued = useOutbox(state)?.[kind] || [];
  const history = state[kind] || [];
  if (!queued.length) return history;
  const records = new Map(queued.map(record => [record.id, record]));
  for (const record of history) records.set(record.id, record);
  return [...records.values()];
}

// Keep ordinary completion and native recovery on the same visible history window.
export function trimRoundHistory(state, rounds) {
  return trimUseHistory(rounds, 40, state, 'rounds');
}
