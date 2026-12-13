// Keep the current activity's controls on screen after a rotation. Resizing a keyboard is independent.
if (typeof window !== 'undefined' && window.matchMedia) {
  const orientation = window.matchMedia('(orientation: landscape)');
  let lastSeat = null;
  document.addEventListener('pointerdown', event => {
    const seat = event.target.closest?.('.player-console[data-seat]');
    if (seat) lastSeat = seat.dataset.seat;
  }, true);
  orientation.addEventListener('change', () => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const seats = [...document.querySelectorAll('.player-console')];
      const enabled = seat => seat.querySelector('[data-room-answer]:enabled,[data-project-check]:enabled,[data-project-reason]:enabled');
      const activeSeat = seats.find(seat => seat.dataset.seat === lastSeat && enabled(seat)) || seats.find(enabled);
      const scope = activeSeat || document;
      const target = scope.querySelector('.reto-answer,.console-answers,#packets-answer,[data-packets="check"],[data-packets="next"],[data-project-check],[data-project-reason],[data-project-next]');
      if (!target) return;
      const block = target.hasAttribute('data-project-reason') ? target.parentElement : target;
      const bounds = block.getBoundingClientRect();
      const height = window.visualViewport?.height || window.innerHeight;
      if (bounds.top < 0 || bounds.bottom > height) block.scrollIntoView({block:'center', behavior:'instant'});
    }));
  });
}
