// The rules of Twinlight Rooms, with no drawing and no browser in it: which
// room is open, what has been found, the clock, the combo, hints and score.
// main.js feeds it clicks and seconds; render.js reads it. Events come back
// as plain objects so the caller can play sounds and announce finds.

import { RULES } from './config.js';
import { SCENES } from './scenes.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROOM_DONE = 'room-done';
export const SCREEN_GAME_DONE = 'game-done';
export const SCREEN_TIME_UP = 'time-up';

export function createGame() {
  const state = {
    screen: SCREEN_TITLE,
    roomIndex: 0,
    found: new Set(),
    secondsLeft: 0,
    score: 0,
    roomScore: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    mistakes: 0,
    hintsLeft: RULES.hintsPerRoom,
    hint: null, // { diffId, secondsLeft }
    marks: [], // { x, y, kind: 'found'|'wrong', age, diffId? }
    particles: [],
    message: '',
    messageAge: 99,
    stars: {}, // roomIndex -> 1..3
    cleared: new Set(),
    totalFound: 0,
    elapsed: 0,
    shake: 0,
    lastTickSecond: -1,
  };

  function scene() {
    return SCENES[state.roomIndex];
  }

  function remaining() {
    return scene().diffs.length - state.found.size;
  }

  function say(text) {
    state.message = text;
    state.messageAge = 0;
  }

  function startRoom(index) {
    state.roomIndex = Math.max(0, Math.min(SCENES.length - 1, index));
    state.found = new Set();
    state.secondsLeft = scene().seconds;
    state.roomScore = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.mistakes = 0;
    state.hintsLeft = RULES.hintsPerRoom;
    state.hint = null;
    state.marks = [];
    state.particles = [];
    state.screen = SCREEN_PLAY;
    state.lastTickSecond = -1;
    say(`${scene().title} — ${scene().diffs.length} differences hide here.`);
  }

  function burst(x, y, colour) {
    for (let i = 0; i < 22; i += 1) {
      const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
      const speed = 60 + (i % 5) * 26;
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 34,
        age: 0,
        life: 0.65 + (i % 4) * 0.12,
        colour,
        size: 2.4 + (i % 3),
      });
    }
  }

  // A click (or keyboard mark) at panel-local x, y. Returns an event:
  // { kind: 'found', diff, points } | { kind: 'wrong' } | { kind: 'again' }
  function mark(x, y) {
    if (state.screen !== SCREEN_PLAY) return { kind: 'idle' };
    const diff = scene().diffs.find(
      (entry) => Math.hypot(entry.x - x, entry.y - y) <= entry.r,
    );
    if (diff && state.found.has(diff.id)) {
      say('Already ringed — that one is yours.');
      return { kind: 'again', diff };
    }
    if (diff) {
      state.found.add(diff.id);
      state.totalFound += 1;
      state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
      state.comboTimer = RULES.comboWindowSeconds;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      const points = RULES.findBasePoints + (state.combo - 1) * RULES.comboStepPoints;
      state.score += points;
      state.roomScore += points;
      state.marks.push({ x: diff.x, y: diff.y, kind: 'found', age: 0, diffId: diff.id, r: diff.r });
      burst(diff.x, diff.y, '#3ddc84');
      if (state.hint && state.hint.diffId === diff.id) state.hint = null;
      if (remaining() === 0) {
        finishRoom();
        return { kind: 'room-clear', diff, points };
      }
      say(`Found: ${diff.label}. ${remaining()} to go.`);
      return { kind: 'found', diff, points };
    }
    state.mistakes += 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.secondsLeft = Math.max(0, state.secondsLeft - RULES.wrongPenaltySeconds);
    const docked = Math.min(state.score, RULES.wrongPenaltyPoints);
    state.score -= docked;
    state.roomScore -= docked;
    state.marks.push({ x, y, kind: 'wrong', age: 0, r: 26 });
    state.shake = 0.32;
    say(`Not there — minus ${RULES.wrongPenaltySeconds} seconds.`);
    if (state.secondsLeft <= 0) state.screen = SCREEN_TIME_UP;
    return { kind: 'wrong' };
  }

  function finishRoom() {
    const timeBonus = Math.round(state.secondsLeft) * RULES.timeBonusPerSecond;
    state.score += timeBonus;
    state.roomScore += timeBonus;
    state.cleared.add(state.roomIndex);
    let stars = 1;
    if (state.mistakes <= 3 && state.hintsLeft >= 1) stars = 2;
    if (state.mistakes === 0 && state.hintsLeft === RULES.hintsPerRoom) stars = 3;
    state.stars[state.roomIndex] = Math.max(stars, state.stars[state.roomIndex] ?? 0);
    state.screen = state.roomIndex === SCENES.length - 1 ? SCREEN_GAME_DONE : SCREEN_ROOM_DONE;
    say(`${scene().short} cleared with ${Math.ceil(state.secondsLeft)}s to spare.`);
    return timeBonus;
  }

  // Spend a hint: ring one unfound difference, shrinking as it fades.
  function useHint() {
    if (state.screen !== SCREEN_PLAY) return { kind: 'idle' };
    if (state.hintsLeft <= 0) {
      say('No hints left in this room — trust your eyes.');
      return { kind: 'no-hints' };
    }
    const unfound = scene().diffs.filter((diff) => !state.found.has(diff.id));
    if (unfound.length === 0) return { kind: 'idle' };
    // Deterministic pick (the one nearest the middle unfound) so screenshot
    // staging and replays behave; it still feels like a nudge, not a reveal.
    const pick = unfound[Math.floor(unfound.length / 2)];
    state.hintsLeft -= 1;
    const docked = Math.min(state.score, RULES.hintCostPoints);
    state.score -= docked;
    state.roomScore -= docked;
    state.hint = { diffId: pick.id, secondsLeft: RULES.hintSeconds };
    say(`Hint spent (−${RULES.hintCostPoints}). Watch the golden ring.`);
    return { kind: 'hint', diff: pick };
  }

  function update(dt) {
    state.elapsed += dt;
    state.messageAge += dt;
    state.shake = Math.max(0, state.shake - dt);
    for (const markEntry of state.marks) markEntry.age += dt;
    state.marks = state.marks.filter((m) => m.kind === 'found' || m.age < 0.9);
    for (const p of state.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);
    if (state.hint) {
      state.hint.secondsLeft -= dt;
      if (state.hint.secondsLeft <= 0) state.hint = null;
    }
    const events = [];
    if (state.screen === SCREEN_PLAY) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.combo = 0;
      state.secondsLeft -= dt;
      const whole = Math.ceil(state.secondsLeft);
      if (whole <= 10 && whole > 0 && whole !== state.lastTickSecond) {
        state.lastTickSecond = whole;
        events.push({ kind: 'tick', seconds: whole });
      }
      if (state.secondsLeft <= 0) {
        state.secondsLeft = 0;
        state.screen = SCREEN_TIME_UP;
        say(`Time. ${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden.`);
        events.push({ kind: 'time-up' });
      }
    }
    return events;
  }

  return { state, scene, remaining, startRoom, mark, useHint, update, say, burst };
}
