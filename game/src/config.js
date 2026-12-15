// Twinlight Rooms — every tuning number in one place. The stage is a fixed
// 1280x720 logical canvas; the renderer scales it to the window, so no rule
// below depends on the screen size. Each picture panel is 596x520 and scene
// painters draw in panel-local coordinates (0..596, 0..520).

export const STAGE = { width: 1280, height: 720 };
export const PANEL = { width: 596, height: 520, top: 96, leftX: 24, rightX: 660 };
export const HUD = { top: 14, height: 68, bottomBarY: 630 };

export const RULES = {
  wrongPenaltySeconds: 5,
  wrongPenaltyPoints: 40,
  hintCostPoints: 150,
  hintsPerRoom: 3,
  hintSeconds: 2.6,
  findBasePoints: 100,
  comboStepPoints: 25,
  comboWindowSeconds: 9,
  timeBonusPerSecond: 4,
  lowTimeSeconds: 30,
};

export const FONT = {
  display: 'Georgia, "Times New Roman", serif',
  ui: '"Segoe UI", system-ui, -apple-system, sans-serif',
};

export const INK = {
  paper: '#f7ecd7',
  paperDim: '#cdbb96',
  night: '#141a2e',
  nightDeep: '#0d1120',
  brass: '#d9a441',
  brassBright: '#f2c96b',
  found: '#3ddc84',
  foundDeep: '#12805c',
  wrong: '#ff5d5d',
  hint: '#ffd166',
  panelEdge: '#8a6a35',
};
