// Screenshot staging behind ?shot=cover|rooms|market|cleared. Each scene
// plays the real rules forward — real marks through game.mark, real hints —
// then freezes the clock, so the frame is what a genuine hunt looks like and
// the same staging always gives the same picture.

import { PANEL } from './config.js';

function findFirst(game, count) {
  const diffs = game.scene().diffs;
  for (let i = 0; i < count; i += 1) {
    game.mark(diffs[i].x, diffs[i].y);
  }
}

export function stageShot(game, view, shot) {
  const { state } = game;
  // ?shot=room-0 .. room-5 opens that room untouched, for checking a
  // painter's twins side by side while developing.
  const roomMatch = /^room-([0-5])$/.exec(shot ?? '');
  if (roomMatch) {
    game.startRoom(Number(roomMatch[1]));
    state.messageAge = 99;
    return;
  }
  if (shot === 'rooms') {
    state.screen = 'title';
    state.stars = { 0: 3, 1: 2 };
    view.best = 4825;
    view.hoverCard = 2;
    return;
  }
  if (shot === 'market') {
    game.startRoom(2);
    findFirst(game, 5);
    state.secondsLeft = 74;
    state.score = 3150;
    state.combo = 3;
    state.comboTimer = 6.5;
    state.hintsLeft = 2;
    game.say('Found: the orange pile is one short. 4 to go.');
    state.messageAge = 0.4;
    view.cursor = { side: 1, x: 330, y: 452 };
    return;
  }
  if (shot === 'cleared') {
    game.startRoom(3);
    const diffs = game.scene().diffs;
    for (const diff of diffs) game.mark(diff.x, diff.y);
    state.secondsLeft = 96;
    state.score = 6940;
    state.roomScore = 2140;
    state.bestCombo = 6;
    view.best = 6940;
    game.say('The Clockmaker cleared with 96s to spare.');
    return;
  }
  // cover: mid-hunt in the Glasshouse, four ringed, four still hiding,
  // a combo burning and the lens raised over the twin.
  game.startRoom(1);
  findFirst(game, 4);
  state.secondsLeft = 98;
  state.score = 1975;
  state.combo = 4;
  state.comboTimer = 7.2;
  state.hintsLeft = 2;
  game.say('Found: two red blooms are missing. 4 to go.');
  state.messageAge = 0.4;
  view.lens = { x: PANEL.rightX + 452, y: PANEL.top + 150, side: 1 };
}
