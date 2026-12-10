// C20: the whole race screen (river, challenge and answers) fits the window on
// Windows, Android and the web. Only the decorative river changes height; the
// mathematical content keeps its size and, if it still does not fit, the page
// scrolls instead of clipping it.
const visible = el => el.offsetParent !== null && getComputedStyle(el).display !== 'none';

export function fitRaceStage(root = document) {
  const game = root.querySelector?.('.regatta-game');
  const stage = game?.querySelector('.race-stage');
  if (!stage || !stage.isConnected) return null;
  const scene = game.querySelector('.competition'), card = game.querySelector('.question-card');
  const current = stage.getBoundingClientRect().height;
  const sceneBox = scene.getBoundingClientRect();
  // Side by side (landscape phones): only the river column has to fit.
  const sideBySide = !!card && card.getBoundingClientRect().top < sceneBox.bottom - 1;
  const parts = sideBySide ? [scene] : [...game.children].filter(visible);
  const lowest = Math.max(...parts.map(el => el.getBoundingClientRect().bottom)) + scrollY;
  const main = game.closest('main');
  const pad = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0;
  const view = window.visualViewport?.height || innerHeight;
  const min = view < 480 ? 110 : 150, max = 380;
  const target = Math.round(Math.max(min, Math.min(max, current + view - lowest - pad - 6)));
  if (Math.abs(target - current) > 3) stage.style.height = target + 'px';
  return target;
}

let queued = 0;
export function scheduleRaceFit() {
  cancelAnimationFrame(queued);
  queued = requestAnimationFrame(() => { queued = 0; fitRaceStage(); });
}
addEventListener('resize', scheduleRaceFit);
window.visualViewport?.addEventListener('resize', scheduleRaceFit);
addEventListener('orientationchange', scheduleRaceFit);
document.fonts?.ready?.then(scheduleRaceFit);
