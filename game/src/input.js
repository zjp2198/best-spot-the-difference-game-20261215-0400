// Keyboard and mouse, translated into game intentions. Mouse clicks land on
// either picture; holding Z or the right mouse button raises the magnifier
// lens; arrow keys (or WASD) steer a keyboard crosshair that Tab flips
// between the twins and Space marks with. Buttons and room cards report
// hovers so the renderer can light them up.

import { PANEL, STAGE } from './config.js';
import { BUTTONS, roomCardRect } from './render.js';
import { SCENES } from './scenes.js';

export function createInput(canvas, handlers) {
  const view = {
    mouse: null,
    lens: null,
    cursor: null,
    hoverButton: null,
    hoverCard: null,
    lensHeld: false,
    rightHeld: false,
  };
  const keys = new Set();

  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height,
    };
  }

  function panelAt(point) {
    for (const [side, originX] of [[0, PANEL.leftX], [1, PANEL.rightX]]) {
      const localX = point.x - originX;
      const localY = point.y - PANEL.top;
      if (localX >= 0 && localX <= PANEL.width && localY >= 0 && localY <= PANEL.height) {
        return { side, x: localX, y: localY };
      }
    }
    return null;
  }

  function refreshLens() {
    if ((view.lensHeld || view.rightHeld) && view.mouse) {
      const hit = panelAt(view.mouse);
      view.lens = hit ? { x: view.mouse.x, y: view.mouse.y, side: hit.side } : null;
    } else {
      view.lens = null;
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    view.mouse = toStage(event);
    view.hoverButton = BUTTONS.find(
      (b) => view.mouse.x >= b.x && view.mouse.x <= b.x + b.w
        && view.mouse.y >= b.y && view.mouse.y <= b.y + b.h,
    )?.id ?? null;
    view.hoverCard = null;
    for (let i = 0; i < SCENES.length; i += 1) {
      const card = roomCardRect(i);
      if (view.mouse.x >= card.x && view.mouse.x <= card.x + card.w
        && view.mouse.y >= card.y && view.mouse.y <= card.y + card.h) {
        view.hoverCard = i;
      }
    }
    refreshLens();
  });

  canvas.addEventListener('pointerdown', (event) => {
    handlers.unlockAudio();
    const point = toStage(event);
    view.mouse = point;
    if (event.button === 2) {
      view.rightHeld = true;
      refreshLens();
      return;
    }
    if (event.button !== 0) return;
    const button = BUTTONS.find(
      (b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h,
    );
    if (button) {
      handlers.button(button.id);
      return;
    }
    if (handlers.screen() === 'title') {
      for (let i = 0; i < SCENES.length; i += 1) {
        const card = roomCardRect(i);
        if (point.x >= card.x && point.x <= card.x + card.w
          && point.y >= card.y && point.y <= card.y + card.h) {
          handlers.startRoom(i);
          return;
        }
      }
      return;
    }
    const hit = panelAt(point);
    if (hit) handlers.mark(hit.x, hit.y, hit.side);
  });

  window.addEventListener('pointerup', (event) => {
    if (event.button === 2) {
      view.rightHeld = false;
      refreshLens();
    }
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    handlers.unlockAudio();
    if (event.code === 'KeyZ') {
      view.lensHeld = true;
      if (!view.mouse) {
        view.mouse = { x: PANEL.rightX + PANEL.width / 2, y: PANEL.top + PANEL.height / 2 };
      }
      refreshLens();
    }
    keys.add(event.code);
    if (event.repeat) return;
    switch (event.code) {
      case 'Enter':
      case 'NumpadEnter':
        handlers.confirm();
        break;
      case 'Space':
        if (view.cursor && handlers.screen() === 'play') {
          handlers.mark(view.cursor.x, view.cursor.y, view.cursor.side);
        } else {
          handlers.confirm();
        }
        event.preventDefault();
        break;
      case 'Tab':
        if (handlers.screen() === 'play') {
          if (!view.cursor) view.cursor = { side: 0, x: PANEL.width / 2, y: PANEL.height / 2 };
          else view.cursor.side = view.cursor.side === 0 ? 1 : 0;
          event.preventDefault();
        }
        break;
      case 'KeyH': handlers.button('hint'); break;
      case 'KeyP': handlers.button('pause'); break;
      case 'KeyR': handlers.button('restart'); break;
      case 'KeyM': handlers.toggleMute(); break;
      case 'Escape': handlers.escape(); break;
      default: {
        const digit = /^Digit([1-6])$/.exec(event.code);
        if (digit && handlers.screen() === 'title') handlers.startRoom(Number(digit[1]) - 1);
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
          if (!view.cursor) view.cursor = { side: 0, x: PANEL.width / 2, y: PANEL.height / 2 };
          event.preventDefault();
        }
      }
    }
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'KeyZ') {
      view.lensHeld = false;
      refreshLens();
    }
  });

  // Held-key steering for the keyboard crosshair, called once per frame.
  function steer(dt) {
    if (!view.cursor) return;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 620 : 320;
    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    if (dx === 0 && dy === 0) return;
    const scale = (speed * dt) / Math.hypot(dx, dy);
    view.cursor.x = Math.max(6, Math.min(PANEL.width - 6, view.cursor.x + dx * scale));
    view.cursor.y = Math.max(6, Math.min(PANEL.height - 6, view.cursor.y + dy * scale));
  }

  return { view, steer };
}
