// Drawing only: the game state in, pixels out. A dark gallery wall, two
// brass-framed pictures, a counter you can read across the room, rings on
// every find (mirrored on both twins, because this is Twinlight), a golden
// hint ring that shrinks as it fades, a magnifier lens that repaints the
// scene enlarged, and overlays for title, pause and the end of a room.

import { FONT, HUD, INK, PANEL, RULES, STAGE } from './config.js';
import { SCENES } from './scenes.js';
import { allDiffIds, paintScene } from './paint.js';
import {
  SCREEN_GAME_DONE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROOM_DONE,
  SCREEN_TIME_UP, SCREEN_TITLE,
} from './game.js';

export const BUTTONS = [
  { id: 'hint', x: 852, y: 640, w: 118, h: 52, label: 'Hint  (H)' },
  { id: 'pause', x: 982, y: 640, w: 118, h: 52, label: 'Pause  (P)' },
  { id: 'restart', x: 1112, y: 640, w: 144, h: 52, label: 'Restart  (R)' },
];

export function roomCardRect(index) {
  return { x: 64 + index * 196, y: 402, w: 180, h: 196 };
}

function text(g, value, x, y, { font = FONT.ui, size = 20, weight = 600, colour = INK.paper, align = 'left', spacing = 0 } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = 'middle';
  if (spacing) {
    try { g.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  }
  g.fillText(value, x, y);
  try { g.letterSpacing = '0px'; } catch { /* older canvas */ }
}

function panel(g, x, y, w, h, r, fill, stroke = null, lineWidth = 2) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lineWidth; g.stroke(); }
}

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function drawWall(g, game) {
  const gradient = g.createLinearGradient(0, 0, 0, STAGE.height);
  gradient.addColorStop(0, '#1a2138');
  gradient.addColorStop(0.6, '#141a2e');
  gradient.addColorStop(1, '#0d1120');
  g.fillStyle = gradient;
  g.fillRect(0, 0, STAGE.width, STAGE.height);
  g.fillStyle = 'rgba(247,236,215,0.045)';
  for (let x = 32; x < STAGE.width; x += 64) {
    for (let y = 24; y < STAGE.height; y += 64) {
      g.beginPath();
      g.arc(x + ((y / 64) % 2) * 32, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const lowTime = game.state.screen === SCREEN_PLAY && game.state.secondsLeft <= RULES.lowTimeSeconds;
  if (lowTime) {
    const pulse = 0.16 + 0.12 * Math.sin(game.state.elapsed * 6);
    const vignette = g.createRadialGradient(640, 360, 420, 640, 360, 860);
    vignette.addColorStop(0, 'rgba(255,60,60,0)');
    vignette.addColorStop(1, `rgba(255,60,60,${pulse})`);
    g.fillStyle = vignette;
    g.fillRect(0, 0, STAGE.width, STAGE.height);
  }
}

function drawHud(g, game, view) {
  const { state } = game;
  const scene = game.scene();
  text(g, 'TWINLIGHT ROOMS', 26, 30, { font: FONT.display, size: 25, weight: 700, colour: INK.brassBright, spacing: 2 });
  text(g, scene.title, 26, 62, { size: 19, colour: INK.paper });
  // The counter: the number the whole game turns on, huge and centred.
  const left = game.remaining();
  panel(g, 484, 6, 302, 84, 16, 'rgba(13,17,32,0.82)', INK.brass, 2.4);
  text(g, String(left), 568, 38, { font: FONT.display, size: 50, weight: 700, colour: left === 0 ? INK.found : INK.paper, align: 'center' });
  text(g, left === 1 ? 'DIFFERENCE\nLEFT' : 'DIFFERENCES\nLEFT', 620, 38, { size: 15, weight: 700, colour: INK.brassBright, spacing: 1 });
  // Found pips inside the counter box, under the number.
  const total = scene.diffs.length;
  const pipGap = 24;
  const startX = 635 - ((total - 1) * pipGap) / 2;
  for (let i = 0; i < total; i += 1) {
    g.beginPath();
    g.arc(startX + i * pipGap, 74, 7.5, 0, Math.PI * 2);
    if (i < state.found.size) { g.fillStyle = INK.found; g.fill(); }
    g.strokeStyle = i < state.found.size ? INK.foundDeep : 'rgba(247,236,215,0.55)';
    g.lineWidth = 2.2;
    g.stroke();
    if (i < state.found.size) {
      g.beginPath();
      g.moveTo(startX + i * pipGap - 4, 74);
      g.lineTo(startX + i * pipGap - 1, 78);
      g.lineTo(startX + i * pipGap + 5, 69);
      g.strokeStyle = '#0d2b1d';
      g.lineWidth = 2.6;
      g.stroke();
    }
  }
  // Timer, score, combo, hints on the right.
  const low = state.secondsLeft <= RULES.lowTimeSeconds && state.screen === SCREEN_PLAY;
  text(g, formatClock(state.secondsLeft), 1254, 32, {
    font: FONT.display, size: 40, weight: 700, align: 'right',
    colour: low ? INK.wrong : INK.paper,
  });
  const barW = 300;
  const fraction = Math.max(0, Math.min(1, state.secondsLeft / scene.seconds));
  panel(g, 954, 58, barW, 13, 7, 'rgba(247,236,215,0.16)');
  if (fraction > 0) {
    panel(g, 954, 58, Math.max(13, barW * fraction), 13, 7, low ? INK.wrong : INK.brass);
  }
  text(g, `SCORE ${state.score.toLocaleString('en-US')}`, 954, 34, { size: 20, weight: 700, colour: INK.paperDim });
  if (state.combo >= 2 && state.screen === SCREEN_PLAY) {
    const flame = 1 + 0.12 * Math.sin(state.elapsed * 10);
    g.save();
    g.translate(802, 36);
    g.scale(flame, flame);
    g.beginPath();
    g.moveTo(0, -17);
    g.quadraticCurveTo(13, -2, 9, 10);
    g.quadraticCurveTo(5, 19, 0, 19);
    g.quadraticCurveTo(-5, 19, -9, 10);
    g.quadraticCurveTo(-13, -2, 0, -17);
    g.fillStyle = '#ff8a3c';
    g.fill();
    g.beginPath();
    g.moveTo(0, -6);
    g.quadraticCurveTo(7, 3, 4, 11);
    g.quadraticCurveTo(0, 16, -4, 11);
    g.quadraticCurveTo(-7, 3, 0, -6);
    g.fillStyle = '#ffd166';
    g.fill();
    g.restore();
    text(g, `x${state.combo} COMBO`, 824, 36, { size: 19, weight: 800, colour: '#ffb35c' });
    panel(g, 794, 58, 128, 8, 4, 'rgba(247,236,215,0.16)');
    panel(g, 794, 58, Math.max(8, 128 * (state.comboTimer / RULES.comboWindowSeconds)), 8, 4, '#ff8a3c');
  }
  for (let i = 0; i < RULES.hintsPerRoom; i += 1) {
    const x = 366 + i * 34;
    const lit = i < state.hintsLeft;
    g.beginPath();
    g.arc(x, 44, 12, 0, Math.PI * 2);
    g.fillStyle = lit ? INK.hint : 'rgba(247,236,215,0.14)';
    g.fill();
    text(g, '?', x, 45, { size: 17, weight: 800, colour: lit ? '#5a4200' : 'rgba(247,236,215,0.4)', align: 'center' });
  }
  text(g, 'HINTS', 366, 72, { size: 13, weight: 700, colour: INK.paperDim, align: 'center', spacing: 2 });
  if (view.muted) text(g, 'MUTED (M)', 440, 44, { size: 15, weight: 700, colour: INK.paperDim });
}

function drawMarkers(g, game, originX) {
  const { state } = game;
  const scene = game.scene();
  for (const diff of scene.diffs) {
    if (!state.found.has(diff.id)) continue;
    const markEntry = state.marks.find((m) => m.diffId === diff.id);
    const age = markEntry ? markEntry.age : 9;
    const pop = age < 0.35 ? 1 + 0.45 * Math.sin((age / 0.35) * Math.PI) : 1;
    const r = Math.max(24, diff.r * 0.82) * pop;
    g.beginPath();
    g.arc(originX + diff.x, PANEL.top + diff.y, r, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(13,43,29,0.85)';
    g.lineWidth = 8;
    g.stroke();
    g.beginPath();
    g.arc(originX + diff.x, PANEL.top + diff.y, r, 0, Math.PI * 2);
    g.strokeStyle = INK.found;
    g.lineWidth = 4.6;
    g.stroke();
    // tick badge at the ring's shoulder
    const bx = originX + diff.x + r * 0.72;
    const by = PANEL.top + diff.y - r * 0.72;
    g.beginPath();
    g.arc(bx, by, 12, 0, Math.PI * 2);
    g.fillStyle = INK.found;
    g.fill();
    g.beginPath();
    g.moveTo(bx - 5.5, by);
    g.lineTo(bx - 1.5, by + 4.5);
    g.lineTo(bx + 6, by - 5);
    g.strokeStyle = '#0d2b1d';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.stroke();
  }
  // wrong marks: a red X that shrinks away (drawn on both twins)
  for (const m of state.marks) {
    if (m.kind !== 'wrong') continue;
    const fade = 1 - m.age / 0.9;
    const s = 17 * (0.7 + 0.3 * fade);
    g.strokeStyle = `rgba(255,93,93,${fade})`;
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(originX + m.x - s, PANEL.top + m.y - s);
    g.lineTo(originX + m.x + s, PANEL.top + m.y + s);
    g.moveTo(originX + m.x + s, PANEL.top + m.y - s);
    g.lineTo(originX + m.x - s, PANEL.top + m.y + s);
    g.stroke();
  }
  // hint ring: golden, shrinking toward the difference as it fades
  if (state.hint) {
    const diff = scene.diffs.find((entry) => entry.id === state.hint.diffId);
    if (diff) {
      const t = state.hint.secondsLeft / RULES.hintSeconds;
      const r = diff.r + 90 * t;
      const pulse = 1 + 0.05 * Math.sin(state.elapsed * 9);
      g.beginPath();
      g.arc(originX + diff.x, PANEL.top + diff.y, r * pulse, 0, Math.PI * 2);
      g.strokeStyle = INK.hint;
      g.lineWidth = 5;
      g.setLineDash([16, 10]);
      g.lineDashOffset = -state.elapsed * 60;
      g.stroke();
      g.setLineDash([]);
    }
  }
  // particles, mirrored on both pictures
  for (const p of state.particles) {
    const fade = 1 - p.age / p.life;
    g.globalAlpha = Math.max(0, fade);
    g.beginPath();
    g.arc(originX + p.x, PANEL.top + p.y, p.size, 0, Math.PI * 2);
    g.fillStyle = p.colour;
    g.fill();
  }
  g.globalAlpha = 1;
}

function drawPicture(g, game, originX, activeDiffs, tag) {
  const scene = game.scene();
  // brass frame + inner mat
  panel(g, originX - 10, PANEL.top - 10, PANEL.width + 20, PANEL.height + 20, 14, '#6e5226');
  panel(g, originX - 5, PANEL.top - 5, PANEL.width + 10, PANEL.height + 10, 10, INK.brass);
  g.save();
  g.translate(originX, PANEL.top);
  paintScene(g, scene, activeDiffs);
  g.restore();
  g.strokeStyle = 'rgba(20,16,8,0.55)';
  g.lineWidth = 2;
  g.strokeRect(originX, PANEL.top, PANEL.width, PANEL.height);
  panel(g, originX + 14, PANEL.top + 12, 118, 30, 15, 'rgba(13,17,32,0.78)');
  text(g, tag, originX + 73, PANEL.top + 28, { size: 15, weight: 800, colour: INK.brassBright, align: 'center', spacing: 2 });
  drawMarkers(g, game, originX);
}

function drawMagnifier(g, game, view) {
  if (!view.lens || game.state.screen !== SCREEN_PLAY) return;
  const { x, y, side } = view.lens;
  const originX = side === 0 ? PANEL.leftX : PANEL.rightX;
  const localX = x - originX;
  const localY = y - PANEL.top;
  if (localX < 0 || localX > PANEL.width || localY < 0 || localY > PANEL.height) return;
  const radius = 92;
  const zoom = 1.9;
  g.save();
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.clip();
  g.translate(x, y);
  g.scale(zoom, zoom);
  g.translate(-localX, -localY);
  paintScene(g, game.scene(), side === 0 ? new Set() : allDiffIds(game.scene()));
  g.restore();
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.strokeStyle = INK.brassBright;
  g.lineWidth = 6;
  g.stroke();
  g.beginPath();
  g.arc(x, y, radius + 5, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(13,17,32,0.8)';
  g.lineWidth = 3;
  g.stroke();
  const handleAngle = Math.PI / 4;
  g.beginPath();
  g.moveTo(x + Math.cos(handleAngle) * radius, y + Math.sin(handleAngle) * radius);
  g.lineTo(x + Math.cos(handleAngle) * (radius + 52), y + Math.sin(handleAngle) * (radius + 52));
  g.strokeStyle = '#6e5226';
  g.lineWidth = 15;
  g.lineCap = 'round';
  g.stroke();
  text(g, 'LENS x1.9', x, y - radius - 16, { size: 14, weight: 800, colour: INK.brassBright, align: 'center', spacing: 1 });
}

function drawCursor(g, game, view) {
  if (!view.cursor || game.state.screen !== SCREEN_PLAY) return;
  const originX = view.cursor.side === 0 ? PANEL.leftX : PANEL.rightX;
  const x = originX + view.cursor.x;
  const y = PANEL.top + view.cursor.y;
  g.strokeStyle = INK.paper;
  g.lineWidth = 2.6;
  g.beginPath();
  g.arc(x, y, 20, 0, Math.PI * 2);
  g.stroke();
  for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
    g.beginPath();
    g.moveTo(x + dx * 0.75, y + dy * 0.75);
    g.lineTo(x + dx, y + dy);
    g.stroke();
  }
  g.beginPath();
  g.arc(x, y, 3, 0, Math.PI * 2);
  g.fillStyle = INK.brassBright;
  g.fill();
}

function drawBottomBar(g, game, view) {
  const { state } = game;
  if (state.message && state.messageAge < 6) {
    panel(g, 24, 640, 806, 52, 12, 'rgba(13,17,32,0.78)', 'rgba(217,164,65,0.5)', 1.6);
    text(g, state.message, 44, 667, { size: 20, colour: INK.paper });
  } else {
    text(g, 'Click either picture where they differ · hold Z for the lens · arrows + Space mark by keyboard',
      26, 667, { size: 18, colour: INK.paperDim });
  }
  for (const button of BUTTONS) {
    const hover = view.hoverButton === button.id;
    const disabled = button.id === 'hint' && state.hintsLeft <= 0;
    panel(g, button.x, button.y, button.w, button.h, 12,
      hover && !disabled ? '#2a3352' : 'rgba(13,17,32,0.82)',
      disabled ? 'rgba(247,236,215,0.25)' : INK.brass, 2);
    text(g, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, {
      size: 18, weight: 700, align: 'center',
      colour: disabled ? 'rgba(247,236,215,0.4)' : INK.paper,
    });
  }
}

function drawTitle(g, game, view) {
  const { state } = game;
  g.fillStyle = 'rgba(10,13,24,0.72)';
  g.fillRect(0, 0, STAGE.width, STAGE.height);
  text(g, 'TWINLIGHT ROOMS', 640, 86, { font: FONT.display, size: 72, weight: 700, colour: INK.paper, align: 'center', spacing: 3 });
  text(g, 'Six rooms. Two pictures in each. Every difference is hiding in plain sight.',
    640, 140, { size: 23, colour: INK.paperDim, align: 'center' });
  panel(g, 282, 176, 716, 118, 18, 'rgba(13,17,32,0.88)', INK.brass, 2.2);
  const lines = [
    'Click either picture where the twins disagree — finds ring in green on both.',
    'Wrong marks cost 5 seconds. Hints ring gold and shrink. Combos pay extra.',
    'Hold Z (or right mouse) for the magnifier lens. Arrows + Space play by keyboard.',
  ];
  lines.forEach((lineText, i) => {
    text(g, lineText, 640, 208 + i * 34, { size: 18.5, colour: INK.paper, align: 'center' });
  });
  text(g, 'CHOOSE A ROOM  ·  OR PRESS ENTER FOR ROOM I', 640, 352, {
    size: 17, weight: 800, colour: INK.brassBright, align: 'center', spacing: 2,
  });
  SCENES.forEach((scene, index) => {
    const card = roomCardRect(index);
    const hover = view.hoverCard === index;
    panel(g, card.x, card.y, card.w, card.h, 14, hover ? '#232c49' : 'rgba(19,25,44,0.95)',
      hover ? INK.brassBright : 'rgba(217,164,65,0.65)', hover ? 3 : 2);
    g.save();
    g.beginPath();
    g.roundRect(card.x + 8, card.y + 8, card.w - 16, 104, 9);
    g.clip();
    g.translate(card.x + 8, card.y + 8);
    const previewScale = (card.w - 16) / PANEL.width;
    g.scale(previewScale, previewScale);
    g.translate(0, -64);
    paintScene(g, scene, new Set());
    g.restore();
    text(g, scene.short, card.x + card.w / 2, card.y + 132, {
      font: FONT.display, size: scene.short.length > 16 ? 16.5 : 19,
      weight: 700, colour: scene.accent, align: 'center',
    });
    text(g, `${scene.diffs.length} differences · ${formatClock(scene.seconds)}`,
      card.x + card.w / 2, card.y + 158, { size: 15, colour: INK.paperDim, align: 'center' });
    const stars = state.stars[index] ?? 0;
    for (let s = 0; s < 3; s += 1) {
      const sx = card.x + card.w / 2 - 26 + s * 26;
      g.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const rad = i % 2 === 0 ? 10 : 4.5;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = sx + Math.cos(a) * rad;
        const py = card.y + 180 + Math.sin(a) * rad;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.fillStyle = s < stars ? INK.brassBright : 'rgba(247,236,215,0.18)';
      g.fill();
    }
    text(g, String(index + 1), card.x + 20, card.y + 24, {
      font: FONT.display, size: 22, weight: 700, colour: INK.paper, align: 'center',
    });
  });
  if (view.best > 0) {
    text(g, `Best score so far: ${view.best.toLocaleString('en-US')}`, 640, 640, {
      size: 19, colour: INK.paperDim, align: 'center',
    });
  }
}

function drawEndPanel(g, game, view) {
  const { state } = game;
  const scene = game.scene();
  g.fillStyle = 'rgba(10,13,24,0.58)';
  g.fillRect(0, 0, STAGE.width, STAGE.height);
  panel(g, 390, 196, 500, 330, 22, 'rgba(15,20,38,0.96)', INK.brass, 2.6);
  if (state.screen === SCREEN_TIME_UP) {
    text(g, 'TIME UP', 640, 252, { font: FONT.display, size: 54, weight: 700, colour: INK.wrong, align: 'center', spacing: 2 });
    text(g, `${scene.short} keeps ${game.remaining()} secret${game.remaining() === 1 ? '' : 's'}.`,
      640, 306, { size: 22, colour: INK.paper, align: 'center' });
    text(g, `Found ${state.found.size} of ${scene.diffs.length} · score ${state.score.toLocaleString('en-US')}`,
      640, 346, { size: 20, colour: INK.paperDim, align: 'center' });
    text(g, 'ENTER — try this room again      ESC — rooms', 640, 430, {
      size: 19, weight: 700, colour: INK.brassBright, align: 'center',
    });
    return;
  }
  const done = state.screen === SCREEN_GAME_DONE;
  text(g, done ? 'ALL SIX ROOMS CLEARED' : 'ROOM CLEARED', 640, 248, {
    font: FONT.display, size: done ? 42 : 54, weight: 700, colour: INK.found, align: 'center', spacing: 1,
  });
  const stars = state.stars[state.roomIndex] ?? 1;
  for (let s = 0; s < 3; s += 1) {
    const sx = 640 - 52 + s * 52;
    g.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const rad = i % 2 === 0 ? 24 : 11;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = sx + Math.cos(a) * rad;
      const py = 316 + Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = s < stars ? INK.brassBright : 'rgba(247,236,215,0.18)';
    g.fill();
  }
  text(g, `${scene.short} · ${Math.ceil(state.secondsLeft)}s to spare · best combo x${Math.max(1, state.bestCombo)}`,
    640, 368, { size: 20, colour: INK.paper, align: 'center' });
  text(g, `Room score ${state.roomScore.toLocaleString('en-US')} · total ${state.score.toLocaleString('en-US')}`,
    640, 402, { size: 20, colour: INK.paperDim, align: 'center' });
  text(g, done ? 'ENTER — back to the rooms' : 'ENTER — next room      ESC — rooms', 640, 462, {
    size: 19, weight: 700, colour: INK.brassBright, align: 'center',
  });
  if (view.best > 0) {
    text(g, `Best total: ${Math.max(view.best, state.score).toLocaleString('en-US')}`, 640, 496, {
      size: 17, colour: INK.paperDim, align: 'center',
    });
  }
}

export function drawFrame(g, game, view) {
  const { state } = game;
  g.save();
  if (state.shake > 0 && !view.reducedMotion) {
    const mag = state.shake * 14;
    g.translate(Math.sin(state.elapsed * 90) * mag, Math.cos(state.elapsed * 110) * mag * 0.6);
  }
  drawWall(g, game);
  if (state.screen !== SCREEN_TITLE) drawHud(g, game, view);
  drawPicture(g, game, PANEL.leftX, new Set(), 'ORIGINAL');
  drawPicture(g, game, PANEL.rightX, allDiffIds(game.scene()), 'THE TWIN');
  drawMagnifier(g, game, view);
  drawCursor(g, game, view);
  if (state.screen !== SCREEN_TITLE) drawBottomBar(g, game, view);
  g.restore();
  if (state.screen === SCREEN_TITLE) drawTitle(g, game, view);
  else if (state.screen === SCREEN_PAUSED) {
    g.fillStyle = 'rgba(10,13,24,0.66)';
    g.fillRect(0, 0, STAGE.width, STAGE.height);
    text(g, 'PAUSED', 640, 330, { font: FONT.display, size: 64, weight: 700, colour: INK.paper, align: 'center', spacing: 4 });
    text(g, 'The twins wait. Press P or Enter to keep hunting.', 640, 392, {
      size: 22, colour: INK.paperDim, align: 'center',
    });
  } else if (
    state.screen === SCREEN_ROOM_DONE
    || state.screen === SCREEN_GAME_DONE
    || state.screen === SCREEN_TIME_UP
  ) {
    drawEndPanel(g, game, view);
  }
}
