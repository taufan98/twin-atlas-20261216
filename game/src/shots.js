// Deterministic screenshot staging (?shot=cover|start|oasis|complete).
// Each stage drives the real game state — real finds, real score, real
// timer — then freezes the clock so the render is stable.
export function stageShot(state, startLevel) {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  state.frozen = true;
  if (shot === 'start') {
    state.screen = 'title';
    state.stars = [3, 2, 0, 0];
    state.best = 4210;
  } else if (shot === 'cover') {
    startLevel(0);
    state.found = new Set(['jelly', 'clown', 'turtle', 'starfish']);
    state.score = 475; state.levelScore = 475; state.streak = 4;
    state.timeLeft = 107; state.hintsLeft = 3;
    state.lastFoundLabel = 'the turtle lost three shell spots';
    state.reticle = { panel: 1, x: 648, y: 612, visible: true };
  } else if (shot === 'oasis') {
    startLevel(2);
    state.score = 1890;
    state.found = new Set(['sunrays', 'tent', 'peacock']);
    state.levelScore = 350; state.streak = 3;
    state.timeLeft = 128; state.hintsLeft = 2;
    state.lastFoundLabel = 'the peacock lost three tail eyes';
    state.hint = { id: 'saddle', x: 734, y: 606, until: performance.now() / 1000 + 3600 };
  } else if (shot === 'complete') {
    startLevel(3);
    state.score = 3980;
    state.found = new Set(['stars', 'aurora', 'moon', 'lighthouse', 'housewin',
      'docklamp', 'sail', 'buoy', 'seal', 'whale']);
    state.levelScore = 1625; state.streak = 10; state.mistakes = 1;
    state.timeLeft = 64; state.hintsLeft = 2;
    state.earnedStars = 3; state.timeBonus = 320; state.best = 4300;
    state.screen = 'atlas';
  }
}
