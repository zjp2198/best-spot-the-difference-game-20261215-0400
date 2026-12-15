// Boot and the one loop: input is read every frame, the rules advance by
// real seconds, and the renderer paints what is there. Screens: title (the
// six room cards), play, paused, room cleared, time up, all rooms cleared.
// ?shot=cover|rooms|market|cleared stages a frozen scene for screenshots
// instead of running the loop, paints it twice and sets window.__shotReady.

import { STAGE } from './config.js';
import {
  createGame, SCREEN_GAME_DONE, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_ROOM_DONE, SCREEN_TIME_UP, SCREEN_TITLE,
} from './game.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'twinlight-rooms-best';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = STAGE.width;
canvas.height = STAGE.height;

const game = createGame();
const audio = createAudio();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    if (game.state.score > readBest()) {
      window.localStorage.setItem(BEST_KEY, String(game.state.score));
    }
  } catch { /* private mode: the score simply does not persist */ }
}

function announce(text) {
  if (status) status.textContent = text;
}

const input = createInput(canvas, {
  screen: () => game.state.screen,
  unlockAudio: () => audio.unlock(),
  toggleMute: () => {
    const muted = audio.toggleMute();
    game.say(muted ? 'Sound off. The twins hunt in silence.' : 'Sound on.');
  },
  startRoom: (index) => {
    audio.click();
    game.startRoom(index);
    announce(game.state.message);
  },
  mark: (x, y) => {
    const event = game.mark(x, y);
    if (event.kind === 'found') audio.find(game.state.combo);
    else if (event.kind === 'room-clear') { audio.find(game.state.combo); audio.roomClear(); saveBest(); }
    else if (event.kind === 'wrong') audio.wrong();
    else if (event.kind === 'again') audio.again();
    announce(game.state.message);
  },
  button: (id) => {
    if (id === 'hint') {
      const event = game.useHint();
      if (event.kind === 'hint') audio.hint();
      else if (event.kind === 'no-hints') audio.again();
    } else if (id === 'pause') {
      if (game.state.screen === SCREEN_PLAY) game.state.screen = SCREEN_PAUSED;
      else if (game.state.screen === SCREEN_PAUSED) game.state.screen = SCREEN_PLAY;
      audio.click();
    } else if (id === 'restart') {
      if (game.state.screen !== SCREEN_TITLE) {
        game.startRoom(game.state.roomIndex);
        audio.click();
      }
    }
    announce(game.state.message);
  },
  confirm: () => {
    const { screen, roomIndex } = game.state;
    if (screen === SCREEN_TITLE) game.startRoom(0);
    else if (screen === SCREEN_PAUSED) game.state.screen = SCREEN_PLAY;
    else if (screen === SCREEN_ROOM_DONE) game.startRoom(roomIndex + 1);
    else if (screen === SCREEN_TIME_UP) game.startRoom(roomIndex);
    else if (screen === SCREEN_GAME_DONE) game.state.screen = SCREEN_TITLE;
    else return;
    audio.click();
    announce(game.state.message);
  },
  escape: () => {
    if (game.state.screen === SCREEN_PLAY) game.state.screen = SCREEN_PAUSED;
    else if (game.state.screen !== SCREEN_TITLE) game.state.screen = SCREEN_TITLE;
  },
});

function view() {
  return {
    ...input.view,
    best: readBest(),
    muted: audio.muted,
    reducedMotion,
  };
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  canvas.style.width = `${Math.floor(STAGE.width * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE.height * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

// A hunt should never drain away in a background tab: hide the page and
// the room pauses itself, exactly as if P had been pressed.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state.screen === SCREEN_PLAY) {
    game.state.screen = SCREEN_PAUSED;
    announce('Paused — the twins wait.');
  }
});

if (shot) {
  const staged = { best: 0, muted: false, reducedMotion: true, hoverButton: null, hoverCard: null, lens: null, cursor: null };
  stageShot(game, staged, shot);
  // Age the marks past their pop so rings sit at rest size in the frame.
  for (const markEntry of game.state.marks) markEntry.age = 1;
  game.state.particles = [];
  drawFrame(ctx, game, staged);
  drawFrame(ctx, game, staged);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    input.steer(dt);
    const events = game.update(dt);
    for (const event of events) {
      if (event.kind === 'tick') audio.tick();
      if (event.kind === 'time-up') { audio.timeUp(); announce(game.state.message); }
    }
    drawFrame(ctx, game, view());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
