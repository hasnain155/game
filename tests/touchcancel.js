// Run as a browser snippet at the main menu of a local game.
(() => {
  const game = window.__galli, stage = document.getElementById('stage');
  function touch(type, x, lane) {
    const point = new Touch({ identifier: 1, target: stage, clientX: x, clientY: 100 });
    stage.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [point] }));
    if (game.run.lane !== lane) throw new Error(`${type} at x=${x}: expected lane ${lane}, got ${game.run.lane}`);
  }

  game.startGame();
  touch('touchstart', 100, 1);
  touch('touchcancel', 100, 1);
  touch('touchmove', 140, 1);

  // A fresh swipe steers at 26 px and cannot steer again, even in reverse.
  touch('touchstart', 100, 1);
  touch('touchmove', 125, 1);
  touch('touchmove', 126, 2);
  touch('touchmove', 60, 2);
  touch('touchend', 60, 2);

  // Ending a touch before it moves also clears the start.
  touch('touchstart', 100, 2);
  touch('touchend', 100, 2);
  touch('touchmove', 60, 2);
  console.log('Swipe checks passed');
})();
