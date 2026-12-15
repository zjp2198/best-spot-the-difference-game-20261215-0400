// The painters: one function per room, drawing a complete illustrated scene
// in panel-local coordinates with plain canvas shapes — no images, no fonts
// beyond the system serif, nothing loaded. paintScene(ctx, scene, diffs)
// draws the left picture when `diffs` is empty and the right picture when it
// holds every difference id: each painter checks the set at exactly the
// places scenes.js lists, so what changes is precisely what can be clicked.
// Seeded scatter (stars, waves, leaves) restarts from the same seed on both
// sides, so the twins differ only where they are meant to.

function seeded(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function circ(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
}

function ell(g, x, y, rx, ry, fill, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
}

function poly(g, points, fill) {
  g.beginPath();
  g.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) g.lineTo(points[i][0], points[i][1]);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
}

function line(g, x1, y1, x2, y2, stroke, width = 2) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = stroke;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.stroke();
}

function grad(g, y0, y1, stops) {
  const gradient = g.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  return gradient;
}

function cloud(g, x, y, s, fill) {
  ell(g, x, y, 34 * s, 15 * s, fill);
  ell(g, x - 24 * s, y + 5 * s, 24 * s, 12 * s, fill);
  ell(g, x + 26 * s, y + 5 * s, 26 * s, 13 * s, fill);
  ell(g, x + 2 * s, y - 9 * s, 24 * s, 14 * s, fill);
}

function bird(g, x, y, s, stroke) {
  g.beginPath();
  g.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  g.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  g.strokeStyle = stroke;
  g.lineWidth = 2.4 * s;
  g.lineCap = 'round';
  g.stroke();
}

function star(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

function leaf(g, x, y, len, angle, fill) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  g.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  g.fillStyle = fill;
  g.fill();
  line(g, 2, 0, len - 3, 0, 'rgba(0,0,0,0.18)', 1.6);
  g.restore();
}

function flower(g, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    ell(g, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.58, r * 0.4, petal, a);
  }
  circ(g, x, y, r * 0.42, centre);
}

function cat(g, x, y, s, fur, opts = {}) {
  ell(g, x, y, 34 * s, 17 * s, fur);                       // body
  circ(g, x - 30 * s, y - 10 * s, 15 * s, fur);            // head
  poly(g, [[x - 42 * s, y - 20 * s], [x - 38 * s, y - 34 * s], [x - 28 * s, y - 23 * s]], fur);
  poly(g, [[x - 24 * s, y - 24 * s], [x - 17 * s, y - 35 * s], [x - 13 * s, y - 20 * s]], fur);
  g.beginPath();                                            // tail curl
  g.arc(x + 36 * s, y - 4 * s, 15 * s, Math.PI * 0.4, Math.PI * 1.5);
  g.strokeStyle = fur;
  g.lineWidth = 7 * s;
  g.lineCap = 'round';
  g.stroke();
  if (opts.scarf) {
    rr(g, x - 42 * s, y - 4 * s, 26 * s, 9 * s, 4 * s);
    g.fillStyle = '#e0453a';
    g.fill();
    rr(g, x - 22 * s, y + 2 * s, 8 * s, 20 * s, 3 * s);
    g.fill();
  }
  if (opts.awake) {
    circ(g, x - 35 * s, y - 12 * s, 2.2 * s, '#20242e');
    circ(g, x - 25 * s, y - 12 * s, 2.2 * s, '#20242e');
  } else {
    line(g, x - 38 * s, y - 11 * s, x - 32 * s, y - 11 * s, '#20242e', 2 * s);
    line(g, x - 28 * s, y - 11 * s, x - 22 * s, y - 11 * s, '#20242e', 2 * s);
  }
  line(g, x - 46 * s, y - 6 * s, x - 56 * s, y - 8 * s, 'rgba(255,255,255,0.65)', 1.4 * s);
  line(g, x - 46 * s, y - 3 * s, x - 56 * s, y - 1 * s, 'rgba(255,255,255,0.65)', 1.4 * s);
}

function gear(g, x, y, r, teeth, fill, hole) {
  g.save();
  g.translate(x, y);
  g.fillStyle = fill;
  for (let i = 0; i < teeth; i += 1) {
    g.save();
    g.rotate((i * Math.PI * 2) / teeth);
    g.fillRect(-r * 0.11, -r * 1.14, r * 0.22, r * 0.3);
    g.restore();
  }
  circ(g, 0, 0, r, fill);
  circ(g, 0, 0, r * 0.62, hole);
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5;
    circ(g, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, r * 0.13, fill);
  }
  circ(g, 0, 0, r * 0.18, fill);
  g.restore();
}

function clockFace(g, x, y, r, hourAngle, minuteAngle, rim, face) {
  circ(g, x, y, r, rim);
  circ(g, x, y, r * 0.86, face);
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    line(g, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7,
      x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, '#3a2f22', Math.max(1.6, r * 0.05));
  }
  line(g, x, y, x + Math.cos(hourAngle) * r * 0.48, y + Math.sin(hourAngle) * r * 0.48, '#2b2118', r * 0.09);
  line(g, x, y, x + Math.cos(minuteAngle) * r * 0.7, y + Math.sin(minuteAngle) * r * 0.7, '#2b2118', r * 0.06);
  circ(g, x, y, r * 0.09, rim);
}

function pine(g, x, y, s, green, snow) {
  g.fillStyle = '#5a4030';
  g.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
  const tiers = [[46, 0], [38, -34], [29, -64], [19, -90]];
  for (const [w, dy] of tiers) {
    poly(g, [[x - w * s, y - 18 * s + dy * s], [x + w * s, y - 18 * s + dy * s], [x, y - 62 * s + dy * s]], green);
    if (snow) {
      poly(g, [[x - w * 0.55 * s, y - 38 * s + dy * s], [x + w * 0.55 * s, y - 38 * s + dy * s], [x, y - 62 * s + dy * s]], 'rgba(240,248,255,0.92)');
    }
  }
}

function lantern(g, x, y, s, body, lit = true) {
  line(g, x, y - 26 * s, x, y - 14 * s, 'rgba(20,16,10,0.7)', 2);
  ell(g, x, y, 17 * s, 21 * s, body);
  g.strokeStyle = 'rgba(90,40,20,0.45)';
  g.lineWidth = 1.4;
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    g.beginPath();
    g.ellipse(x, y, Math.max(2, 17 * s * Math.cos(k * 1.2)), 21 * s, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = '#7a4a21';
  g.fillRect(x - 7 * s, y - 24 * s, 14 * s, 5 * s);
  g.fillRect(x - 7 * s, y + 19 * s, 14 * s, 5 * s);
  if (lit) ell(g, x, y, 8 * s, 12 * s, 'rgba(255,236,170,0.85)');
  line(g, x, y + 24 * s, x, y + 36 * s, '#c93b2e', 2.4);
}

// ---------------------------------------------------------------- Harbor Dawn
function paintHarbor(g, d) {
  const rnd = seeded(11);
  g.fillStyle = grad(g, 0, 520, [[0, '#2e4a7a'], [0.42, '#e8906a'], [0.62, '#f7c873'], [0.63, '#3f7d96'], [1, '#1d4e63']]);
  g.fillRect(0, 0, 596, 520);
  // sun (diff: a cloud parks on it)
  circ(g, 492, 88, 58, 'rgba(255,214,130,0.35)');
  circ(g, 492, 88, 38, '#ffd98a');
  circ(g, 492, 88, 30, '#ffe9b0');
  if (d.has('sun-cloud')) cloud(g, 486, 96, 1.15, '#f6e3d3');
  cloud(g, 150, 66, 1.0, 'rgba(250,225,205,0.9)');
  cloud(g, 330, 48, 0.8, 'rgba(250,225,205,0.8)');
  cloud(g, 560, 170, 0.7, 'rgba(246,214,190,0.75)');
  bird(g, 238, 104, 1, '#33415e');
  bird(g, 286, 128, 0.8, '#33415e');
  bird(g, 356, 88, 0.9, '#33415e');
  if (d.has('extra-gull')) bird(g, 404, 116, 1, '#33415e');
  // far hills
  poly(g, [[0, 326], [120, 268], [250, 318], [380, 262], [596, 322], [596, 340], [0, 340]], '#5d6f92');
  poly(g, [[0, 340], [170, 296], [340, 336], [596, 300], [596, 348], [0, 348]], '#46587a');
  // sea sparkle
  for (let i = 0; i < 70; i += 1) {
    const x = rnd() * 596;
    const y = 352 + rnd() * 150;
    line(g, x, y, x + 10 + rnd() * 22, y, 'rgba(255,230,180,0.35)', 2);
  }
  for (let i = 0; i < 26; i += 1) {
    const x = rnd() * 596;
    const y = 360 + rnd() * 140;
    g.beginPath();
    g.arc(x, y, 12 + rnd() * 14, Math.PI * 1.08, Math.PI * 1.72);
    g.strokeStyle = 'rgba(220,245,255,0.4)';
    g.lineWidth = 2;
    g.stroke();
  }
  // lighthouse on rocks (diff: stripe colour)
  poly(g, [[18, 392], [70, 348], [128, 356], [164, 392], [164, 420], [18, 420]], '#4a4238');
  poly(g, [[30, 392], [78, 360], [120, 366], [148, 392]], '#5d5244');
  const stripe = d.has('lighthouse-stripes') ? '#1f8a8a' : '#d64541';
  poly(g, [[68, 356], [116, 356], [108, 196], [76, 196]], '#f4ead6');
  poly(g, [[72, 318], [112, 318], [110, 282], [74, 282]], stripe);
  poly(g, [[76, 248], [108, 248], [106, 216], [78, 216]], stripe);
  g.fillStyle = '#33302e';
  g.fillRect(70, 182, 44, 16);
  rr(g, 78, 150, 28, 34, 4); g.fillStyle = '#ffe9a8'; g.fill();
  g.strokeStyle = '#33302e'; g.lineWidth = 3; g.stroke();
  poly(g, [[72, 150], [112, 150], [92, 126]], '#b03a32');
  circ(g, 92, 120, 5, '#33302e');
  rr(g, 86, 322, 13, 24, 6); g.fillStyle = '#4a3428'; g.fill();
  circ(g, 92, 262, 6, '#ffe9a8');
  // harbour houses
  const houses = [
    { x: 168, w: 62, h: 66, wall: '#e8b07d', roof: '#a44a3a' },
    { x: 238, w: 54, h: 52, wall: '#dfe6ea', roof: '#5d7d99' },
    { x: 404, w: 66, h: 72, wall: '#e5cfa8', roof: '#8a5a44' },
    { x: 478, w: 56, h: 56, wall: '#cfe0d8', roof: '#a44a3a' },
  ];
  for (const h of houses) {
    g.fillStyle = h.wall;
    g.fillRect(h.x, 348 - h.h, h.w, h.h);
    poly(g, [[h.x - 6, 348 - h.h], [h.x + h.w + 6, 348 - h.h], [h.x + h.w / 2, 348 - h.h - 28]], h.roof);
    for (let wy = 0; wy < 2; wy += 1) {
      for (let wx = 0; wx < 2; wx += 1) {
        const wxp = h.x + 10 + wx * (h.w - 28);
        const wyp = 348 - h.h + 14 + wy * 26;
        const dark = d.has('lit-window') && h.x === 404 && wx === 1 && wy === 0;
        g.fillStyle = dark ? '#3c4654' : '#ffd98a';
        g.fillRect(wxp, wyp, 13, 16);
        g.strokeStyle = 'rgba(60,44,30,0.6)';
        g.lineWidth = 1.6;
        g.strokeRect(wxp, wyp, 13, 16);
      }
    }
  }
  // flag over the first house (diff: colour)
  line(g, 196, 254, 196, 300, '#5a4632', 3.4);
  poly(g, [[196, 256], [226, 264], [196, 274]], d.has('house-flag') ? '#2e9e6b' : '#e0453a');
  // big sailboat (diff: sail stripe)
  line(g, 312, 238, 312, 392, '#5a4632', 4);
  poly(g, [[318, 248], [318, 378], [384, 378]], '#fdf6e3');
  if (!d.has('sail-stripe')) poly(g, [[318, 300], [352, 378], [318, 378]], '#e8734a');
  poly(g, [[306, 262], [306, 378], [252, 378]], '#f3e2c2');
  poly(g, [[238, 392], [398, 392], [372, 422], [262, 422]], '#7a4a30');
  g.fillStyle = '#96603c';
  g.fillRect(238, 392, 160, 8);
  circ(g, 312, 232, 6, '#e0453a');
  // small boat
  line(g, 452, 372, 452, 442, '#5a4632', 3);
  poly(g, [[457, 380], [457, 436], [496, 436]], '#fdf6e3');
  poly(g, [[447, 390], [447, 436], [416, 436]], '#cfe0ea');
  poly(g, [[406, 442], [506, 442], [488, 462], [424, 462]], '#5d7d99');
  // buoy (diff: repaint)
  const buoyA = d.has('buoy') ? '#f2c96b' : '#e0453a';
  const buoyB = d.has('buoy') ? '#2e6da4' : '#fdf6e3';
  poly(g, [[506, 462], [542, 462], [534, 424], [514, 424]], buoyA);
  g.fillStyle = buoyB;
  g.fillRect(511, 440, 26, 10);
  circ(g, 524, 416, 7, buoyA);
  ell(g, 524, 468, 30, 6, 'rgba(220,245,255,0.45)');
  // dock + crates foreground
  g.fillStyle = '#6b4a30';
  g.fillRect(0, 486, 596, 34);
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 8; x < 596; x += 46) g.fillRect(x, 486, 3, 34);
  for (const [cx, cy, s] of [[36, 452, 34], [74, 458, 28], [52, 424, 26]]) {
    g.fillStyle = '#a97a4c';
    g.fillRect(cx, cy, s, s);
    g.strokeStyle = '#7a5636';
    g.lineWidth = 2.4;
    g.strokeRect(cx, cy, s, s);
    line(g, cx, cy, cx + s, cy + s, '#7a5636', 2);
    line(g, cx + s, cy, cx, cy + s, '#7a5636', 2);
  }
  circ(g, 150, 470, 17, '#c9573f');
  g.strokeStyle = '#8a3a28'; g.lineWidth = 3;
  g.beginPath(); g.arc(150, 470, 17, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(150, 470, 9, 0, Math.PI * 2); g.stroke();
}

// --------------------------------------------------------------- Glasshouse
function paintGlasshouse(g, d) {
  const rnd = seeded(23);
  g.fillStyle = grad(g, 0, 520, [[0, '#bfe3d8'], [0.55, '#e6f2dc'], [1, '#cfe0b8']]);
  g.fillRect(0, 0, 596, 520);
  // arched glass panes
  g.strokeStyle = 'rgba(70,110,95,0.55)';
  g.lineWidth = 5;
  for (let i = 0; i < 4; i += 1) {
    const x = 30 + i * 142;
    g.beginPath();
    g.moveTo(x, 430);
    g.lineTo(x, 150);
    g.arc(x + 62, 150, 62, Math.PI, 0);
    g.lineTo(x + 124, 430);
    g.stroke();
    line(g, x + 62, 88, x + 62, 430, 'rgba(70,110,95,0.35)', 3);
    line(g, x, 270, x + 124, 270, 'rgba(70,110,95,0.35)', 3);
  }
  circ(g, 520, 70, 30, 'rgba(255,240,190,0.8)');
  for (let i = 0; i < 40; i += 1) {
    leaf(g, rnd() * 596, 60 + rnd() * 120, 16 + rnd() * 20, rnd() * 6.28, 'rgba(90,150,95,0.35)');
  }
  // floor
  g.fillStyle = '#b08954';
  g.fillRect(0, 430, 596, 90);
  g.fillStyle = 'rgba(90,60,30,0.35)';
  for (let x = 0; x < 596; x += 74) g.fillRect(x, 430, 3, 90);
  line(g, 0, 430, 596, 430, '#8a6a3c', 4);
  // shelf with books + jars (diff: book colours swap)
  g.fillStyle = '#7a5636';
  g.fillRect(28, 262, 116, 8);
  g.fillRect(28, 180, 116, 8);
  const bookA = d.has('shelf-books') ? '#2e7d9e' : '#c9573f';
  const bookB = d.has('shelf-books') ? '#c9573f' : '#2e7d9e';
  const books = [bookA, '#e0a83c', bookB, '#5d8a4a', '#8a5aa0'];
  books.forEach((colour, i) => {
    g.fillStyle = colour;
    g.fillRect(38 + i * 19, 226 - (i % 2) * 6, 15, 36 + (i % 2) * 6);
  });
  for (const [jx, jc] of [[48, '#a8d8c8'], [84, '#f2d8a0'], [116, '#d8a8b8']]) {
    rr(g, jx, 146, 22, 34, 5); g.fillStyle = jc; g.fill();
    g.fillStyle = '#7a5636'; g.fillRect(jx + 3, 140, 16, 7);
  }
  // monstera (diff: extra leaf)
  const potX = 168;
  poly(g, [[potX - 34, 452], [potX + 34, 452], [potX + 26, 392], [potX - 26, 392]], '#b56545');
  g.fillStyle = '#9a5138';
  g.fillRect(potX - 38, 380, 76, 16);
  const leaves = [[-0.9, 96], [-0.45, 118], [0.1, 128], [0.6, 110], [1.05, 88]];
  if (d.has('monstera-leaf')) leaves.push([-1.35, 78]);
  for (const [angle, len] of leaves) {
    line(g, potX, 388, potX + Math.sin(angle) * len * 0.55, 388 - Math.cos(angle) * len * 0.62, '#2e6b3e', 4);
    leaf(g, potX + Math.sin(angle) * len * 0.5, 388 - Math.cos(angle) * len * 0.6, len * 0.72, angle - Math.PI / 2 + 0.5, '#3d8a52');
  }
  // hanging lamp (diff: goes out)
  line(g, 298, 0, 298, 74, '#4a4038', 3);
  poly(g, [[262, 118], [334, 118], [312, 74], [284, 74]], '#2e5d50');
  if (!d.has('hanging-lamp')) {
    circ(g, 298, 126, 34, 'rgba(255,224,150,0.45)');
    circ(g, 298, 122, 13, '#ffe9a8');
  } else {
    circ(g, 298, 122, 13, '#9aa5a0');
  }
  // hanging pots
  for (const hx of [392, 500]) {
    line(g, hx, 0, hx, 128, 'rgba(74,64,56,0.7)', 2.4);
    poly(g, [[hx - 26, 128], [hx + 26, 128], [hx + 18, 162], [hx - 18, 162]], '#c97a4a');
    for (let i = 0; i < 7; i += 1) {
      leaf(g, hx - 20 + i * 7, 130, 30 + (i % 3) * 12, Math.PI / 2 + (i - 3) * 0.32, '#4a9e5f');
    }
  }
  // butterfly (diff: wing colour)
  const wing = d.has('butterfly') ? '#e8734a' : '#7a6ae0';
  ell(g, 438, 140, 17, 11, wing, -0.6);
  ell(g, 466, 140, 17, 11, wing, 0.6);
  ell(g, 440, 160, 13, 9, wing, 0.5);
  ell(g, 464, 160, 13, 9, wing, -0.5);
  ell(g, 452, 150, 4, 15, '#33302e');
  line(g, 452, 138, 440, 124, '#33302e', 2);
  line(g, 452, 138, 464, 124, '#33302e', 2);
  circ(g, 452, 140, 7, 'rgba(255,255,255,0.35)');
  // flower bench right (diff: two red blooms missing)
  g.fillStyle = '#7a5636';
  g.fillRect(428, 398, 148, 9);
  g.fillRect(438, 407, 9, 44);
  g.fillRect(556, 407, 9, 44);
  for (let i = 0; i < 9; i += 1) {
    leaf(g, 440 + i * 16, 398, 34 + (i % 3) * 10, -Math.PI / 2 + (i - 4) * 0.22, '#3d8a52');
  }
  const blooms = [[452, 348, '#e0453a'], [486, 332, '#e0453a'], [520, 348, '#e0453a'], [468, 366, '#f2c96b'], [504, 368, '#f28ab2'], [540, 360, '#f2c96b']];
  blooms.forEach(([x, y, colour], i) => {
    if (d.has('red-blooms') && i < 2) return;
    flower(g, x, y, 13, colour, '#fff3c8');
  });
  // striped pot centre (diff: stripes gone)
  poly(g, [[176, 486], [240, 486], [232, 424], [184, 424]], '#e8dcc4');
  if (!d.has('striped-pot')) {
    g.fillStyle = '#2e7d9e';
    g.fillRect(182, 438, 52, 9);
    g.fillRect(185, 458, 46, 9);
  }
  for (let i = 0; i < 6; i += 1) leaf(g, 196 + i * 5, 426, 40 + (i % 3) * 12, -Math.PI / 2 + (i - 2.5) * 0.3, '#57a86b');
  flower(g, 208, 384, 12, '#f28ab2', '#fff3c8');
  // watering can (diff: colour)
  const can = d.has('watering-can') ? '#2e7d9e' : '#3d8a52';
  rr(g, 92, 428, 56, 40, 8); g.fillStyle = can; g.fill();
  poly(g, [[92, 440], [58, 414], [66, 406], [96, 428]], can);
  circ(g, 60, 410, 9, can);
  g.beginPath();
  g.arc(148, 448, 17, -Math.PI / 2, Math.PI / 2);
  g.strokeStyle = can;
  g.lineWidth = 7;
  g.stroke();
  g.beginPath();
  g.arc(120, 428, 20, Math.PI, 0);
  g.stroke();
  for (let i = 0; i < 5; i += 1) circ(g, 44 - i * 2, 428 + i * 9, 2.6, 'rgba(90,160,220,0.8)');
  // sleeping cat (diff: gone, only cushion + paw prints)
  ell(g, 368, 478, 58, 16, '#c9576b');
  ell(g, 368, 472, 52, 14, '#e07a8a');
  if (!d.has('sleeping-cat')) cat(g, 372, 462, 1.05, '#e8a34c');
  else {
    ell(g, 340, 470, 7, 5, 'rgba(90,60,40,0.5)');
    ell(g, 362, 482, 7, 5, 'rgba(90,60,40,0.5)');
    ell(g, 392, 470, 7, 5, 'rgba(90,60,40,0.5)');
  }
  // small pots row
  for (const [px, pc] of [[262, '#c97a4a'], [300, '#2e7d9e'], [520, '#b56545']]) {
    poly(g, [[px - 18, 492], [px + 18, 492], [px + 13, 460], [px - 13, 460]], pc);
    for (let i = 0; i < 5; i += 1) leaf(g, px, 462, 30 + (i % 2) * 10, -Math.PI / 2 + (i - 2) * 0.35, '#4a9e5f');
  }
}

// ------------------------------------------------------------- Night Market
function paintMarket(g, d) {
  const rnd = seeded(37);
  g.fillStyle = grad(g, 0, 520, [[0, '#1b2340'], [0.5, '#33355e'], [0.78, '#5a4460'], [1, '#2e2438']]);
  g.fillRect(0, 0, 596, 520);
  for (let i = 0; i < 60; i += 1) circ(g, rnd() * 596, rnd() * 190, 1 + rnd() * 1.8, 'rgba(255,244,214,0.8)');
  // moon (diff: crescent)
  circ(g, 516, 74, 44, 'rgba(255,240,200,0.22)');
  circ(g, 516, 74, 30, '#f7e8bc');
  circ(g, 506, 64, 6, '#e6d3a0');
  circ(g, 528, 86, 4.5, '#e6d3a0');
  if (d.has('moon')) circ(g, 534, 62, 26, '#232a4a');
  // rooftops
  poly(g, [[0, 210], [90, 150], [190, 210], [190, 520], [0, 520]], '#2a2c48');
  poly(g, [[400, 520], [400, 196], [500, 140], [596, 200], [596, 520]], '#262844');
  for (let i = 0; i < 14; i += 1) {
    const x = 16 + rnd() * 150;
    const y = 220 + rnd() * 150;
    g.fillStyle = rnd() > 0.4 ? 'rgba(255,205,120,0.9)' : 'rgba(90,100,140,0.8)';
    g.fillRect(x, y, 15, 20);
  }
  for (let i = 0; i < 12; i += 1) {
    const x = 424 + rnd() * 150;
    const y = 214 + rnd() * 150;
    g.fillStyle = rnd() > 0.4 ? 'rgba(255,205,120,0.9)' : 'rgba(90,100,140,0.8)';
    g.fillRect(x, y, 15, 20);
  }
  // lantern strings (diff: one dark)
  const strings = [
    { y: 66, sag: 44, n: 7, x0: 10, x1: 420 },
    { y: 118, sag: 40, n: 6, x0: 150, x1: 586 },
  ];
  const lanternColours = ['#e0453a', '#f2a03c', '#e86a92', '#3fa8a0', '#f2c96b'];
  strings.forEach((s, si) => {
    g.beginPath();
    g.moveTo(s.x0, s.y);
    g.quadraticCurveTo((s.x0 + s.x1) / 2, s.y + s.sag * 2, s.x1, s.y);
    g.strokeStyle = 'rgba(10,10,20,0.8)';
    g.lineWidth = 2.4;
    g.stroke();
    for (let i = 0; i < s.n; i += 1) {
      const t = (i + 0.5) / s.n;
      const x = (1 - t) * (1 - t) * s.x0 + 2 * (1 - t) * t * ((s.x0 + s.x1) / 2) + t * t * s.x1;
      const y = (1 - t) * (1 - t) * s.y + 2 * (1 - t) * t * (s.y + s.sag * 2) + t * t * s.y;
      const dark = d.has('lantern-string') && si === 0 && i === 3;
      lantern(g, x, y + 30, 0.82, dark ? '#5a5a66' : lanternColours[(i + si * 2) % lanternColours.length], !dark);
    }
  });
  // ground
  g.fillStyle = '#3a3049';
  g.fillRect(0, 448, 596, 72);
  g.fillStyle = 'rgba(255,210,150,0.14)';
  for (let i = 0; i < 16; i += 1) ell(g, rnd() * 596, 462 + rnd() * 46, 26 + rnd() * 30, 5, 'rgba(255,210,150,0.12)');
  // left stall (diff: awning stripes reverse)
  g.fillStyle = '#6b4a30';
  g.fillRect(44, 300, 10, 152);
  g.fillRect(202, 300, 10, 152);
  g.fillStyle = '#8a5f3c';
  g.fillRect(36, 408, 188, 14);
  g.fillRect(36, 422, 188, 30);
  for (let i = 0; i < 6; i += 1) {
    const flip = d.has('stall-awning') ? i % 2 === 1 : i % 2 === 0;
    poly(g, [[30 + i * 33, 252], [63 + i * 33, 252], [54 + i * 33, 206], [40 + i * 33, 206]], flip ? '#e0453a' : '#f7ecd7');
    ell(g, 46 + i * 33, 252, 16, 8, flip ? '#e0453a' : '#f7ecd7');
  }
  // orange pile (diff: one missing from the top)
  const oranges = [[96, 402], [124, 402], [152, 402], [180, 402], [110, 380], [138, 380], [166, 380], [124, 358], [152, 358]];
  oranges.forEach(([x, y]) => {
    circ(g, x, y, 15, '#f28c28');
    circ(g, x - 5, y - 5, 4.5, 'rgba(255,255,255,0.4)');
    leaf(g, x, y - 14, 12, -0.7, '#3d8a52');
  });
  if (!d.has('orange-pile')) {
    circ(g, 138, 336, 15, '#f28c28');
    circ(g, 133, 331, 4.5, 'rgba(255,255,255,0.4)');
    leaf(g, 138, 322, 12, -0.7, '#3d8a52');
  }
  // jars + scales on the counter
  for (const [jx, jc] of [[56, '#a8d8c8'], [196, '#f2d8a0']]) {
    rr(g, jx, 372, 24, 36, 6); g.fillStyle = jc; g.fill();
    g.fillStyle = '#7a4a21'; g.fillRect(jx + 4, 365, 16, 8);
  }
  // centre noodle cart + steam (diff: curl direction)
  g.fillStyle = '#7a4a30';
  g.fillRect(246, 356, 128, 70);
  g.fillStyle = '#96603c';
  g.fillRect(238, 344, 144, 14);
  circ(g, 272, 442, 17, '#33302e');
  circ(g, 350, 442, 17, '#33302e');
  circ(g, 272, 442, 6, '#8a8a92');
  circ(g, 350, 442, 6, '#8a8a92');
  ell(g, 292, 338, 34, 12, '#4a4a55');
  ell(g, 292, 334, 30, 10, '#e8dcc4');
  const curl = d.has('steam-swirl') ? -1 : 1;
  for (const sx of [272, 292, 312]) {
    g.beginPath();
    g.moveTo(sx, 326);
    g.bezierCurveTo(sx + 14 * curl, 306, sx - 14 * curl, 292, sx + 6 * curl, 272);
    g.strokeStyle = 'rgba(240,240,250,0.75)';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.stroke();
  }
  rr(g, 258, 376, 44, 34, 4);
  g.fillStyle = '#f7ecd7';
  g.fill();
  g.fillStyle = '#8a4a3a';
  for (let i = 0; i < 3; i += 1) g.fillRect(264, 384 + i * 9, 32 - i * 7, 4);
  for (const bx of [322, 348]) {
    g.beginPath();
    g.arc(bx, 392, 12, 0, Math.PI);
    g.closePath();
    g.fillStyle = '#2e7d9e';
    g.fill();
    ell(g, bx, 392, 12, 3.4, '#f7ecd7');
  }
  line(g, 252, 356, 252, 392, '#c9c9d2', 3.4);
  circ(g, 252, 398, 6, '#c9c9d2');
  lantern(g, 356, 296, 0.95, '#e0453a');
  line(g, 356, 252, 356, 266, '#33302e', 3);
  // fish sign (diff: fish flips)
  rr(g, 408, 168, 92, 62, 8);
  g.fillStyle = '#2e5d50';
  g.fill();
  g.strokeStyle = '#d9a441';
  g.lineWidth = 3;
  g.stroke();
  const dir = d.has('sign-fish') ? -1 : 1;
  g.save();
  g.translate(454, 199);
  g.scale(dir, 1);
  ell(g, 0, 0, 26, 13, '#f2c96b');
  poly(g, [[22, 0], [38, -13], [38, 13]], '#f2a03c');
  circ(g, -14, -3, 3.4, '#20242e');
  g.beginPath();
  g.arc(-6, 0, 9, -1.1, 1.1);
  g.strokeStyle = '#b87a2e';
  g.lineWidth = 2.4;
  g.stroke();
  g.restore();
  line(g, 430, 168, 430, 146, '#33302e', 3);
  line(g, 478, 168, 478, 146, '#33302e', 3);
  // paper umbrella stall right (diff: colour)
  const umb = d.has('paper-umbrella') ? '#3fa8a0' : '#e86a92';
  line(g, 486, 330, 486, 452, '#5a4632', 4);
  g.beginPath();
  g.arc(486, 336, 62, Math.PI, 0);
  g.closePath();
  g.fillStyle = umb;
  g.fill();
  g.strokeStyle = 'rgba(90,40,60,0.5)';
  g.lineWidth = 2;
  for (let i = -3; i <= 3; i += 1) line(g, 486, 336, 486 + i * 19, 336 - Math.sqrt(Math.max(0, 62 * 62 - (i * 19) ** 2)), 'rgba(90,40,60,0.45)', 2);
  flower(g, 462, 308, 10, 'rgba(255,255,255,0.85)', '#f2c96b');
  flower(g, 512, 300, 8, 'rgba(255,255,255,0.85)', '#f2c96b');
  g.fillStyle = '#6b4a30';
  g.fillRect(428, 420, 128, 12);
  for (let i = 0; i < 5; i += 1) {
    circ(g, 448 + i * 24, 408, 11, ['#e0453a', '#f2a03c', '#a8d84a', '#e86a92', '#f2c96b'][i]);
  }
  // crate with star (diff: star gone)
  g.fillStyle = '#a97a4c';
  g.fillRect(392, 428, 56, 48);
  g.strokeStyle = '#7a5636';
  g.lineWidth = 2.6;
  g.strokeRect(392, 428, 56, 48);
  line(g, 392, 444, 448, 444, '#7a5636', 2.2);
  line(g, 392, 460, 448, 460, '#7a5636', 2.2);
  if (!d.has('crate-star')) star(g, 420, 452, 13, '#f7ecd7');
  g.fillStyle = '#96603c';
  g.fillRect(452, 444, 44, 34);
  g.strokeRect(452, 444, 44, 34);
  // alley cat (diff: scarf)
  cat(g, 334, 462, 0.95, '#7a7a96', { scarf: d.has('alley-cat'), awake: true });
  // bunting foreground
  for (let i = 0; i < 9; i += 1) {
    const x = 20 + i * 66;
    poly(g, [[x, 492], [x + 30, 492], [x + 15, 518]], lanternColours[i % lanternColours.length]);
  }
}

// ------------------------------------------------------------- Clockmaker
function paintClockmaker(g, d) {
  const rnd = seeded(41);
  g.fillStyle = grad(g, 0, 520, [[0, '#4a3a52'], [0.7, '#5e4a5a'], [1, '#3c2f42']]);
  g.fillRect(0, 0, 596, 520);
  g.fillStyle = 'rgba(255,230,200,0.06)';
  for (let x = 0; x < 596; x += 52) g.fillRect(x, 0, 26, 430);
  g.fillStyle = '#5a4030';
  g.fillRect(0, 430, 596, 90);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < 596; x += 68) g.fillRect(x, 430, 3, 90);
  // rug (diff: medallion centre)
  ell(g, 298, 472, 190, 40, '#7a3049');
  ell(g, 298, 472, 164, 32, '#8f3d57');
  ell(g, 298, 472, 120, 23, '#6b2a40');
  if (!d.has('rug-medallion')) star(g, 298, 472, 17, '#f2c96b');
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    circ(g, 298 + Math.cos(a) * 142, 472 + Math.sin(a) * 27, 4, '#f2c96b');
  }
  // window with moon (diff: moon moves)
  rr(g, 318, 52, 104, 128, 46);
  g.fillStyle = '#1e2a4a';
  g.fill();
  g.strokeStyle = '#8a6a44';
  g.lineWidth = 6;
  g.stroke();
  line(g, 370, 54, 370, 178, '#8a6a44', 4);
  line(g, 320, 116, 420, 116, '#8a6a44', 4);
  for (let i = 0; i < 22; i += 1) circ(g, 326 + rnd() * 88, 60 + rnd() * 112, 1.5, 'rgba(255,244,214,0.9)');
  const moonX = d.has('window-moon') ? 344 : 392;
  circ(g, moonX, 92, 17, '#f7e8bc');
  circ(g, moonX + 8, 86, 14, '#1e2a4a');
  // wall clock (diff: time)
  const hourA = d.has('wall-clock') ? -0.4 : -2.2;
  const minA = d.has('wall-clock') ? 2.6 : 0.5;
  clockFace(g, 118, 128, 52, hourA, minA, '#8a5a30', '#f7ecd7');
  // key ring (diff: a key missing)
  g.beginPath();
  g.arc(206, 176, 20, 0, Math.PI * 2);
  g.strokeStyle = '#c9c9d2';
  g.lineWidth = 4;
  g.stroke();
  const keys = d.has('key-ring') ? [0, 1] : [0, 1, 2];
  for (const i of keys) {
    const kx = 192 + i * 15;
    line(g, kx, 192, kx, 224, '#d9a441', 4.4);
    circ(g, kx, 190, 6, 'rgba(0,0,0,0)');
    g.beginPath(); g.arc(kx, 190, 6, 0, Math.PI * 2);
    g.strokeStyle = '#d9a441'; g.lineWidth = 3; g.stroke();
    line(g, kx, 216, kx + 8, 216, '#d9a441', 3.6);
    line(g, kx, 224, kx + 8, 224, '#d9a441', 3.6);
  }
  // gears wall right (diff: big gear copper)
  gear(g, 470, 150, 46, 12, d.has('gear-colour') ? '#c97a4a' : '#d9a441', '#4a3a52');
  gear(g, 534, 216, 30, 10, '#a8a8b8', '#4a3a52');
  gear(g, 412, 226, 24, 9, '#8a9ab0', '#4a3a52');
  gear(g, 540, 96, 20, 8, '#c9a2ff', '#4a3a52');
  // grandfather clock centre (diff: pendulum bob shape)
  g.fillStyle = '#6b4630';
  rr(g, 252, 196, 92, 238, 10); g.fill();
  g.fillStyle = '#7d543a';
  rr(g, 262, 206, 72, 218, 8); g.fill();
  clockFace(g, 298, 252, 34, -1.1, 1.9, '#d9a441', '#f7ecd7');
  rr(g, 276, 296, 44, 104, 20);
  g.fillStyle = 'rgba(30,24,36,0.85)';
  g.fill();
  line(g, 298, 300, 298, 372, '#d9a441', 3.4);
  if (d.has('pendulum')) star(g, 298, 384, 15, '#f2c96b');
  else circ(g, 298, 384, 14, '#f2c96b');
  circ(g, 298, 384, 5, '#b87a2e');
  // shelf jars right (diff: one empties)
  g.fillStyle = '#6b4630';
  g.fillRect(398, 316, 116, 8);
  const jars = [[412, '#a8d8c8', 0.75], [446, '#f2a0b8', 0.6], [480, '#a0c8f2', 0.85]];
  jars.forEach(([jx, colour, fill], i) => {
    rr(g, jx, 272, 28, 44, 6);
    g.fillStyle = 'rgba(230,240,245,0.35)';
    g.fill();
    const level = d.has('jar-row') && i === 1 ? 0 : fill;
    if (level > 0) {
      g.fillStyle = colour;
      g.fillRect(jx + 3, 316 - 40 * level, 22, 40 * level - 2);
    }
    g.strokeStyle = 'rgba(240,240,240,0.6)';
    g.lineWidth = 2;
    rr(g, jx, 272, 28, 44, 6); g.stroke();
    g.fillStyle = '#8a5a30';
    g.fillRect(jx + 5, 264, 18, 9);
  });
  // workbench left + lamp (diff: shade colour)
  g.fillStyle = '#7a5636';
  g.fillRect(36, 386, 196, 14);
  g.fillRect(48, 400, 12, 52);
  g.fillRect(208, 400, 12, 52);
  line(g, 140, 386, 128, 330, '#33302e', 6);
  line(g, 128, 330, 146, 306, '#33302e', 6);
  poly(g, [[118, 330], [176, 330], [160, 292], [134, 292]], d.has('desk-lamp') ? '#2e7d9e' : '#2e9e6b');
  circ(g, 147, 336, 30, 'rgba(255,224,150,0.35)');
  circ(g, 147, 330, 9, '#ffe9a8');
  // bench clutter: small clocks, magnifier, screws
  clockFace(g, 76, 356, 24, 0.8, -1.4, '#a8a8b8', '#fdf6e3');
  clockFace(g, 196, 362, 18, -2.6, 0.2, '#d9a441', '#fdf6e3');
  g.beginPath();
  g.arc(120, 368, 15, 0, Math.PI * 2);
  g.strokeStyle = '#c9c9d2';
  g.lineWidth = 4;
  g.stroke();
  line(g, 131, 379, 146, 394, '#8a5a30', 6);
  for (let i = 0; i < 8; i += 1) circ(g, 52 + rnd() * 160, 392 + rnd() * 6, 2.4, '#d9d9e2');
  // tool roll (diff: driver colour)
  rr(g, 64, 430, 116, 40, 8);
  g.fillStyle = '#5a4632';
  g.fill();
  const drivers = ['#e0453a', '#2e7d9e', '#e0a83c', '#3d8a52'];
  drivers.forEach((colour, i) => {
    const c = d.has('tool-roll') && i === 1 ? '#e86a92' : colour;
    rr(g, 78 + i * 26, 438, 12, 24, 4);
    g.fillStyle = c;
    g.fill();
    line(g, 84 + i * 26, 438, 84 + i * 26, 424, '#c9c9d2', 3.4);
  });
  // owl on perch (diff: eyes open)
  line(g, 486, 396, 556, 396, '#6b4630', 7);
  ell(g, 520, 356, 27, 34, '#8a6a8a');
  ell(g, 520, 366, 18, 24, '#d8c8e0');
  poly(g, [[498, 330], [506, 312], [514, 328]], '#8a6a8a');
  poly(g, [[526, 328], [534, 312], [542, 330]], '#8a6a8a');
  circ(g, 509, 344, 10, '#f7ecd7');
  circ(g, 531, 344, 10, '#f7ecd7');
  if (d.has('owl')) {
    circ(g, 509, 344, 4.6, '#20242e');
    circ(g, 531, 344, 4.6, '#20242e');
  } else {
    line(g, 503, 344, 515, 344, '#20242e', 3);
    line(g, 525, 344, 537, 344, '#20242e', 3);
  }
  poly(g, [[515, 354], [525, 354], [520, 362]], '#f2a03c');
  line(g, 508, 390, 508, 398, '#f2a03c', 3.4);
  line(g, 532, 390, 532, 398, '#f2a03c', 3.4);
  // scattered gears floor + books
  gear(g, 392, 462, 22, 9, '#a8a8b8', '#5a4030');
  gear(g, 448, 478, 16, 8, '#d9a441', '#5a4030');
  g.fillStyle = '#7a3049';
  g.fillRect(486, 452, 58, 13);
  g.fillStyle = '#2e5d50';
  g.fillRect(492, 439, 48, 13);
  g.fillStyle = '#f7ecd7';
  g.fillRect(492, 455, 46, 3);
}

// ------------------------------------------------------------- Observatory
function paintObservatory(g, d) {
  const rnd = seeded(53);
  g.fillStyle = grad(g, 0, 520, [[0, '#0e1836'], [0.55, '#1d2f57'], [0.8, '#2e4a6b'], [1, '#16263f']]);
  g.fillRect(0, 0, 596, 520);
  for (let i = 0; i < 130; i += 1) {
    const x = rnd() * 596;
    const y = rnd() * 300;
    circ(g, x, y, 0.8 + rnd() * 1.7, `rgba(255,246,220,${0.45 + rnd() * 0.55})`);
  }
  if (d.has('extra-star')) star(g, 320, 140, 11, '#fff3c8');
  // aurora (diff: a band missing)
  const bands = d.has('aurora-band') ? 2 : 3;
  const auroraColours = ['rgba(90,230,170,0.30)', 'rgba(120,200,255,0.26)', 'rgba(190,140,255,0.22)'];
  for (let b = 0; b < bands; b += 1) {
    g.beginPath();
    g.moveTo(-20, 96 + b * 26);
    g.bezierCurveTo(150, 20 + b * 22, 330, 130 + b * 18, 616, 40 + b * 24);
    g.lineTo(616, 78 + b * 24);
    g.bezierCurveTo(330, 168 + b * 18, 150, 58 + b * 22, -20, 134 + b * 26);
    g.closePath();
    g.fillStyle = auroraColours[b];
    g.fill();
  }
  // comet (diff: direction)
  const dir = d.has('comet') ? -1 : 1;
  circ(g, 128, 84, 9, '#fff3c8');
  circ(g, 128, 84, 16, 'rgba(255,240,190,0.35)');
  for (let i = 0; i < 4; i += 1) {
    line(g, 128, 84, 128 - dir * (52 + i * 16), 84 - 26 + i * 13, 'rgba(190,225,255,0.55)', 3.4 - i * 0.6);
  }
  // satellite (diff: blinked out)
  if (!d.has('satellite')) {
    g.save();
    g.translate(220, 168);
    g.rotate(-0.4);
    g.fillStyle = '#c9d4e2';
    g.fillRect(-9, -7, 18, 14);
    g.fillStyle = '#3a6ab0';
    g.fillRect(-34, -6, 22, 12);
    g.fillRect(12, -6, 22, 12);
    circ(g, 0, 0, 3.4, '#ff5d5d');
    g.restore();
  }
  // moon (diff: phase)
  circ(g, 500, 88, 52, 'rgba(255,240,200,0.20)');
  circ(g, 500, 88, 34, '#f7e8bc');
  circ(g, 488, 76, 7, '#e6d3a0');
  circ(g, 512, 100, 5, '#e6d3a0');
  if (d.has('moon-phase')) circ(g, 522, 74, 30, '#16264a');
  // mountains + summit flag (diff: colour)
  poly(g, [[-10, 380], [86, 214], [190, 380]], '#33507a');
  poly(g, [[52, 268], [86, 214], [120, 268], [102, 258], [86, 272], [70, 258]], '#eef4fb');
  poly(g, [[330, 380], [470, 232], [606, 380]], '#2b4568');
  poly(g, [[428, 282], [470, 232], [512, 282], [490, 270], [470, 286], [450, 270]], '#e6eef8');
  poly(g, [[120, 396], [260, 286], [400, 396]], '#3d5c86');
  line(g, 86, 214, 86, 182, '#d8dee8', 3);
  poly(g, [[86, 184], [112, 191], [86, 199]], d.has('summit-flag') ? '#2e9e6b' : '#e0453a');
  // snow ground
  g.fillStyle = grad(g, 380, 520, [[0, '#dfeaf6'], [1, '#b9cfe6']]);
  g.beginPath();
  g.moveTo(0, 404);
  g.quadraticCurveTo(180, 372, 340, 398);
  g.quadraticCurveTo(480, 420, 596, 396);
  g.lineTo(596, 520);
  g.lineTo(0, 520);
  g.closePath();
  g.fill();
  for (let i = 0; i < 40; i += 1) circ(g, rnd() * 596, 410 + rnd() * 100, 1.6, 'rgba(255,255,255,0.9)');
  // cabin (diff: window dark)
  g.fillStyle = '#6b4630';
  g.fillRect(62, 378, 112, 74);
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 392; y < 452; y += 14) g.fillRect(62, y, 112, 3);
  poly(g, [[48, 382], [188, 382], [118, 330]], '#4a3428');
  poly(g, [[48, 382], [188, 382], [118, 330]], 'rgba(240,248,255,0.0)');
  poly(g, [[62, 372], [174, 372], [118, 330]], '#eef4fb');
  rr(g, 96, 402, 30, 50, 4);
  g.fillStyle = '#4a3428';
  g.fill();
  circ(g, 120, 428, 3, '#f2c96b');
  const winLit = !d.has('cabin-window');
  g.fillStyle = winLit ? '#ffd98a' : '#2c3a52';
  g.fillRect(138, 396, 24, 24);
  g.strokeStyle = '#4a3428';
  g.lineWidth = 3;
  g.strokeRect(138, 396, 24, 24);
  line(g, 150, 396, 150, 420, '#4a3428', 2.4);
  if (winLit) circ(g, 150, 408, 30, 'rgba(255,214,130,0.30)');
  g.fillStyle = '#8a8a92';
  g.fillRect(146, 338, 16, 34);
  cloud(g, 160, 322, 0.55, 'rgba(240,244,250,0.75)');
  cloud(g, 176, 300, 0.42, 'rgba(240,244,250,0.55)');
  // observatory dome + telescope (diff: tilt)
  g.fillStyle = '#54657e';
  g.fillRect(238, 392, 124, 62);
  g.beginPath();
  g.arc(300, 392, 66, Math.PI, 0);
  g.closePath();
  g.fillStyle = '#7d92b0';
  g.fill();
  g.strokeStyle = 'rgba(30,44,66,0.5)';
  g.lineWidth = 3;
  for (const a of [0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45, 2.8]) {
    line(g, 300, 392, 300 + Math.cos(a + Math.PI) * 66, 392 + Math.sin(a + Math.PI) * 66, 'rgba(30,44,66,0.35)', 2.4);
  }
  g.fillStyle = '#ffd98a';
  g.fillRect(288, 416, 24, 38);
  const tilt = d.has('telescope') ? -0.32 : -0.72;
  g.save();
  g.translate(300, 330);
  g.rotate(tilt);
  rr(g, -16, -96, 32, 104, 10);
  g.fillStyle = '#c9573f';
  g.fill();
  g.fillStyle = '#a8432f';
  g.fillRect(-16, -96, 32, 14);
  g.fillStyle = '#f2c96b';
  g.fillRect(-16, -40, 32, 9);
  circ(g, 0, -96, 13, '#bfe3f2');
  g.restore();
  line(g, 300, 344, 268, 396, '#33302e', 6);
  line(g, 300, 344, 332, 396, '#33302e', 6);
  // pines (diff: big pine snow)
  pine(g, 478, 428, 1.15, '#24503e', !d.has('pine-snow'));
  pine(g, 536, 446, 0.9, '#2b5c46', true);
  pine(g, 40, 470, 0.85, '#24503e', true);
  pine(g, 214, 462, 0.7, '#2b5c46', true);
  // path lantern (diff: out)
  line(g, 196, 492, 196, 428, '#3c3428', 5);
  rr(g, 182, 404, 28, 34, 5);
  g.fillStyle = '#33302e';
  g.fill();
  if (!d.has('lantern-post')) {
    circ(g, 196, 421, 30, 'rgba(255,214,130,0.4)');
    rr(g, 188, 410, 16, 22, 3);
    g.fillStyle = '#ffe9a8';
    g.fill();
  } else {
    rr(g, 188, 410, 16, 22, 3);
    g.fillStyle = '#5a6675';
    g.fill();
  }
  poly(g, [[178, 406], [214, 406], [196, 390]], '#33302e');
  // fox (diff: tail tip)
  ell(g, 420, 462, 34, 17, '#e07a3a');
  circ(g, 388, 448, 16, '#e07a3a');
  poly(g, [[378, 438], [380, 420], [390, 434]], '#e07a3a');
  poly(g, [[392, 434], [400, 419], [404, 436]], '#e07a3a');
  poly(g, [[376, 452], [362, 458], [378, 462]], '#f7ecd7');
  circ(g, 384, 446, 2.6, '#20242e');
  g.beginPath();
  g.arc(458, 452, 22, Math.PI * 0.9, Math.PI * 1.9);
  g.strokeStyle = '#e07a3a';
  g.lineWidth = 15;
  g.lineCap = 'round';
  g.stroke();
  if (!d.has('fox')) circ(g, 440, 434, 9, '#f7ecd7');
  line(g, 402, 476, 402, 492, '#b85c28', 6);
  line(g, 436, 476, 436, 492, '#b85c28', 6);
  ell(g, 420, 494, 44, 6, 'rgba(120,150,190,0.4)');
}

// ------------------------------------------------------------------ Gallery
function paintGallery(g, d) {
  const rnd = seeded(67);
  g.fillStyle = grad(g, 0, 520, [[0, '#e9dfc9'], [0.75, '#ded0b2'], [1, '#c9b48c']]);
  g.fillRect(0, 0, 596, 520);
  // skylight (diff: bird crosses)
  poly(g, [[330, 0], [478, 0], [440, 58], [368, 58]], '#bfe0ea');
  g.strokeStyle = '#8a6a44';
  g.lineWidth = 5;
  poly(g, [[330, 0], [478, 0], [440, 58], [368, 58]], 'rgba(0,0,0,0)');
  g.beginPath();
  g.moveTo(330, 0); g.lineTo(478, 0); g.lineTo(440, 58); g.lineTo(368, 58); g.closePath();
  g.stroke();
  line(g, 404, 0, 404, 58, '#8a6a44', 3.4);
  circ(g, 438, 24, 13, 'rgba(255,240,190,0.9)');
  if (d.has('skylight-bird')) bird(g, 404, 34, 1.1, '#33415e');
  // wall panelling
  g.strokeStyle = 'rgba(138,106,68,0.4)';
  g.lineWidth = 3;
  for (const x of [24, 206, 390]) g.strokeRect(x, 96, 164, 300);
  g.fillStyle = '#a98a5c';
  g.fillRect(0, 396, 596, 10);
  // floor
  g.fillStyle = '#9a7448';
  g.fillRect(0, 406, 596, 114);
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = -80; x < 680; x += 62) {
    poly(g, [[x, 520], [x + 30, 520], [x + 90, 406], [x + 74, 406]], 'rgba(0,0,0,0.13)');
  }
  // three paintings
  const frame = (x, y, w, h) => {
    g.fillStyle = '#8a6a35';
    g.fillRect(x - 9, y - 9, w + 18, h + 18);
    g.fillStyle = '#d9a441';
    g.fillRect(x - 5, y - 5, w + 10, h + 10);
  };
  // portrait (diff: hat)
  frame(52, 112, 112, 128);
  g.fillStyle = '#5d6f92';
  g.fillRect(52, 112, 112, 128);
  ell(g, 108, 176, 44, 54, '#46587a');
  circ(g, 108, 162, 27, '#e8b88a');
  g.beginPath();
  g.arc(108, 152, 28, Math.PI * 1.02, Math.PI * 1.98);
  g.fillStyle = '#4a3428';
  g.fill();
  circ(g, 98, 162, 3, '#20242e');
  circ(g, 118, 162, 3, '#20242e');
  g.beginPath();
  g.arc(108, 174, 10, Math.PI * 0.15, Math.PI * 0.85);
  g.strokeStyle = '#8a4a3a';
  g.lineWidth = 3;
  g.stroke();
  poly(g, [[72, 240], [144, 240], [128, 196], [88, 196]], '#7a3049');
  poly(g, [[96, 196], [120, 196], [108, 222]], '#f7ecd7');
  if (d.has('portrait-hat')) {
    ell(g, 108, 134, 38, 9, '#2e5d50');
    rr(g, 86, 104, 44, 32, 6);
    g.fillStyle = '#2e5d50';
    g.fill();
    g.fillStyle = '#f2c96b';
    g.fillRect(86, 126, 44, 7);
  }
  // seascape (diff: boat gone)
  frame(242, 104, 112, 116);
  g.fillStyle = grad(g, 104, 220, [[0, '#a8d4e8'], [0.55, '#f7d9a0'], [0.56, '#3f7d96'], [1, '#1d4e63']]);
  g.fillRect(242, 104, 112, 116);
  circ(g, 326, 132, 15, '#ffd98a');
  cloud(g, 276, 128, 0.55, 'rgba(255,255,255,0.9)');
  if (!d.has('seascape-boat')) {
    line(g, 298, 138, 298, 196, '#5a4632', 3);
    poly(g, [[302, 144], [302, 192], [330, 192]], '#fdf6e3');
    poly(g, [[294, 152], [294, 192], [272, 192]], '#f3e2c2');
    poly(g, [[266, 196], [334, 196], [320, 210], [280, 210]], '#7a4a30');
  }
  for (let i = 0; i < 8; i += 1) line(g, 250 + rnd() * 90, 196 + rnd() * 18, 268 + rnd() * 90, 196 + rnd() * 18, 'rgba(255,255,255,0.5)', 2);
  // still life (diff: apple missing)
  frame(432, 112, 108, 128);
  g.fillStyle = '#6b4a52';
  g.fillRect(432, 112, 108, 128);
  g.fillStyle = '#8a5f6b';
  g.fillRect(432, 196, 108, 44);
  ell(g, 486, 206, 40, 11, '#d8c8b0');
  const apples = [[462, 192, '#e0453a'], [486, 184, '#a8d84a'], [510, 192, '#e0453a'], [474, 206, '#f2a03c'], [498, 206, '#e0453a']];
  apples.forEach(([x, y, colour], i) => {
    if (d.has('still-life') && i === 2) return;
    circ(g, x, y, 13, colour);
    line(g, x, y - 12, x + 3, y - 19, '#5a4030', 2.6);
    leaf(g, x + 3, y - 18, 11, -0.5, '#3d8a52');
    circ(g, x - 4, y - 4, 3.6, 'rgba(255,255,255,0.45)');
  });
  poly(g, [[520, 158], [534, 196], [506, 196]], '#3fa8a0');
  // chandelier (diff: candle out)
  line(g, 298, 0, 298, 44, '#8a6a35', 4);
  g.beginPath();
  g.arc(298, 74, 52, Math.PI * 0.08, Math.PI * 0.92);
  g.strokeStyle = '#8a6a35';
  g.lineWidth = 5;
  g.stroke();
  circ(g, 298, 58, 10, '#d9a441');
  for (let i = 0; i < 5; i += 1) {
    const x = 252 + i * 23;
    const y = 66 - Math.abs(i - 2) * -7 - (i === 2 ? 8 : 0);
    g.fillStyle = '#f7ecd7';
    g.fillRect(x - 3.4, y - 20, 7, 20);
    const out = d.has('chandelier') && i === 3;
    if (!out) {
      ell(g, x, y - 27, 4.6, 8, '#ffb35c');
      ell(g, x, y - 25, 2.2, 4.4, '#fff3c8');
      circ(g, x, y - 26, 15, 'rgba(255,205,120,0.30)');
    } else {
      line(g, x, y - 20, x + 3, y - 30, 'rgba(90,90,100,0.7)', 2);
    }
  }
  for (let i = 0; i < 7; i += 1) circ(g, 258 + i * 14, 92 + (i % 2) * 8, 3.4, 'rgba(190,225,255,0.9)');
  // statue (diff: arm raised)
  g.fillStyle = '#b8b0a0';
  g.fillRect(104, 420, 72, 52);
  g.fillStyle = '#a29a88';
  g.fillRect(96, 408, 88, 14);
  ell(g, 140, 356, 24, 48, '#c4bba4');
  circ(g, 140, 296, 17, '#c4bba4');
  g.beginPath();
  g.arc(140, 288, 18, Math.PI, 0);
  g.fillStyle = '#c2baa6';
  g.fill();
  if (d.has('statue-arm')) {
    line(g, 158, 330, 190, 288, '#c4bba4', 13);
    circ(g, 192, 284, 8, '#c4bba4');
  } else {
    line(g, 158, 330, 178, 378, '#c4bba4', 13);
    circ(g, 180, 382, 8, '#c4bba4');
  }
  line(g, 122, 330, 104, 376, '#c4bba4', 13);
  poly(g, [[118, 404], [162, 404], [152, 340], [128, 340]], 'rgba(160,152,134,0.55)');
  // bust (diff: glasses)
  g.fillStyle = '#b8b0a0';
  g.fillRect(430, 404, 64, 68);
  g.fillStyle = '#a29a88';
  g.fillRect(422, 392, 80, 14);
  ell(g, 462, 366, 30, 26, '#c4bba4');
  circ(g, 462, 326, 22, '#c4bba4');
  g.beginPath();
  g.arc(462, 316, 23, Math.PI * 0.95, Math.PI * 2.05);
  g.fillStyle = '#c2baa6';
  g.fill();
  circ(g, 454, 326, 2.6, '#8a8272');
  circ(g, 470, 326, 2.6, '#8a8272');
  line(g, 456, 340, 468, 340, '#8a8272', 2.6);
  if (d.has('bust-glasses')) {
    g.strokeStyle = '#33302e';
    g.lineWidth = 2.8;
    g.beginPath(); g.arc(454, 326, 8.4, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(470, 326, 8.4, 0, Math.PI * 2); g.stroke();
    line(g, 462, 326, 462, 326, '#33302e', 2.8);
    line(g, 446, 324, 440, 320, '#33302e', 2.4);
    line(g, 478, 324, 484, 320, '#33302e', 2.4);
  }
  // gallery clock (diff: time)
  clockFace(g, 520, 262, 27, d.has('wall-clock-gallery') ? 1.2 : -1.8, d.has('wall-clock-gallery') ? -2.4 : 0.9, '#8a6a35', '#fdf6e3');
  // vase on plinth (diff: flower colour)
  g.fillStyle = '#a29a88';
  g.fillRect(272, 428, 52, 44);
  poly(g, [[282, 428], [314, 428], [306, 388], [290, 388]], '#2e7d9e');
  g.fillStyle = '#f2c96b';
  g.fillRect(288, 404, 20, 6);
  const bloomColour = d.has('vase-flowers') ? '#c9a2ff' : '#e86a92';
  for (const [fx, fy] of [[272, 366], [298, 352], [324, 366], [285, 380], [312, 380]]) {
    line(g, 298, 390, fx, fy + 8, '#3d8a52', 3);
    flower(g, fx, fy, 12, bloomColour, '#fff3c8');
  }
  // bench (diff: cushion colour)
  g.fillStyle = '#6b4630';
  g.fillRect(216, 486, 164, 12);
  g.fillRect(228, 498, 10, 18);
  g.fillRect(358, 498, 10, 18);
  rr(g, 222, 464, 152, 24, 10);
  g.fillStyle = d.has('bench-cushion') ? '#2e7d9e' : '#7a3049';
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 5; i += 1) circ(g, 246 + i * 28, 476, 3.4, 'rgba(255,255,255,0.35)');
  // rope barrier (diff: sag)
  for (const px of [84, 216]) {
    line(g, px, 452, px, 500, '#8a6a35', 6);
    circ(g, px, 448, 8, '#d9a441');
    ell(g, px, 502, 16, 5, '#8a6a35');
  }
  const sag = d.has('rope-barrier') ? 34 : 16;
  g.beginPath();
  g.moveTo(84, 454);
  g.quadraticCurveTo(150, 454 + sag * 2, 216, 454);
  g.strokeStyle = '#a42638';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.stroke();
  // potted palm (diff: frond missing)
  poly(g, [[40, 492], [88, 492], [80, 446], [48, 446]], '#b56545');
  g.fillStyle = '#9a5138';
  g.fillRect(36, 436, 56, 14);
  const fronds = d.has('potted-palm') ? 5 : 6;
  for (let i = 0; i < fronds; i += 1) {
    const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.42;
    g.beginPath();
    g.moveTo(64, 440);
    g.quadraticCurveTo(64 + Math.cos(a) * 44, 440 + Math.sin(a) * 52, 64 + Math.cos(a) * 72, 440 + Math.sin(a) * 66 + 22);
    g.strokeStyle = '#3d8a52';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.stroke();
  }
  // second palm right + wall sconces
  poly(g, [[512, 492], [556, 492], [549, 450], [519, 450]], '#b56545');
  for (let i = 0; i < 6; i += 1) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.42;
    g.beginPath();
    g.moveTo(534, 452);
    g.quadraticCurveTo(534 + Math.cos(a) * 38, 452 + Math.sin(a) * 46, 534 + Math.cos(a) * 62, 452 + Math.sin(a) * 58 + 20);
    g.strokeStyle = '#3d8a52';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.stroke();
  }
  for (const sx of [196, 400]) {
    circ(g, sx, 268, 22, 'rgba(255,214,130,0.35)');
    ell(g, sx, 262, 6, 11, '#ffb35c');
    g.fillStyle = '#8a6a35';
    g.fillRect(sx - 4, 272, 8, 16);
  }
}

const PAINTERS = {
  harbor: paintHarbor,
  glasshouse: paintGlasshouse,
  market: paintMarket,
  clockmaker: paintClockmaker,
  observatory: paintObservatory,
  gallery: paintGallery,
};

export function paintScene(g, scene, activeDiffs) {
  g.save();
  g.beginPath();
  g.rect(0, 0, 596, 520);
  g.clip();
  PAINTERS[scene.id](g, activeDiffs);
  g.restore();
}

export function allDiffIds(scene) {
  return new Set(scene.diffs.map((diff) => diff.id));
}
