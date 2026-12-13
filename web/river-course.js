// Coordinates are centres of hulls in CSS pixels. Score gaps are measured in
// points, so a late 31–30 duel has the same scale as an early 2–1 duel.
export function projectRiverCourse(scores, left, right, finishScore) {
  const order = scores.map((score, index) => ({score, index})).sort((a, b) => a.score - b.score);
  const offsets = new Array(order.length);
  let extent = 0;
  for (let i = 0; i < order.length; i++) {
    const gap = i ? order[i].score - order[i - 1].score : 0;
    // Keep neighbouring hulls to scale. Compress only empty reaches of water.
    extent += gap <= 2 ? gap : 2 + Math.log1p(gap - 2);
    offsets[order[i].index] = extent;
  }
  const width = Math.max(0, right - left);
  const unit = width / Math.max(5.5, extent + 0.6);
  const centre = left + width * (0.30 + 0.20 * Math.min(1, order[0].score / 3));
  const start = Math.max(left, Math.min(right - extent * unit, centre - extent * unit / 2));
  const leader = order[order.length - 1];
  return {
    positions: offsets.map(offset => start + offset * unit),
    finish: start + (extent + Math.max(0, finishScore - leader.score)) * unit,
  };
}
