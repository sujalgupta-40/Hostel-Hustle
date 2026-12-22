import { ROOM_BOUNDS, TOTAL_TIME_SECONDS, WORLD_HEIGHT, WORLD_WIDTH } from './GameState.js';
import { FLOOR_PROPS, ROOM_OBJECTS } from './Room.js';

const C = {
  outline: '#241512',
  wallOuter: '#3b2420',
  wallBrick: '#4f3128',
  wallBrickLight: '#664134',
  wallPlaster: '#e9d1ab',
  wallPlasterAlt: '#dfc49a',
  wallShade: '#c7a679',
  wainscot: '#7b4c32',
  wainscotDark: '#593320',
  wainscotHi: '#9b6442',

  floorA: '#c4864f',
  floorB: '#b97b45',
  floorC: '#cf925b',
  floorSeam: '#8c552f',
  floorKnot: '#9e6238',
  floorHi: '#d9a46d',

  woodDeep: '#4d2c1b',
  woodDark: '#6e4026',
  woodMid: '#915836',
  woodLight: '#b57449',
  woodHi: '#d19260',

  cream: '#f7ebd4',
  creamShade: '#ddcba9',
  teal: '#2e7d78',
  tealLight: '#49a39b',
  tealDark: '#1c524f',
  coral: '#d45a44',
  coralLight: '#ea816b',
  coralDark: '#8c3123',
  amber: '#eab03d',
  amberLight: '#ffd878',
  navy: '#2d4669',
  navyLight: '#446794',
};

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function box(ctx, x, y, w, h, fill, outline = C.outline) {
  px(ctx, x, y, w, h, outline);
  px(ctx, x + 2, y + 2, w - 4, h - 4, fill);
}

function bevelBox(ctx, x, y, w, h, fill, hi, shade, outline = C.outline) {
  px(ctx, x, y, w, h, outline);
  px(ctx, x + 2, y + 2, w - 4, h - 4, fill);
  px(ctx, x + 2, y + 2, w - 4, 2, hi);
  px(ctx, x + 2, y + h - 4, w - 4, 2, shade);
}

function lerpRgb(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
}

function drawRoomShell(ctx, state) {
  const { elapsed, remainingTime } = state;

  px(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, C.wallOuter);
  for (let y = 0; y < WORLD_HEIGHT; y += 8) {
    const rowOff = (y / 8) % 2 === 0 ? 0 : 8;
    for (let x = -8; x < WORLD_WIDTH; x += 16) {
      const shade = Math.abs(Math.sin(x * 0.21 + y * 0.17));
      px(ctx, x + rowOff, y, 14, 6, shade > 0.55 ? C.wallBrickLight : C.wallBrick);
    }
  }

  const plankH = 16;
  const plankW = 64;
  for (let row = 0; row < Math.ceil((ROOM_BOUNDS.bottom - ROOM_BOUNDS.top) / plankH); row += 1) {
    const y = ROOM_BOUNDS.top + row * plankH;
    const h = Math.min(plankH, ROOM_BOUNDS.bottom - y);
    const offset = row % 2 === 0 ? 0 : 32;
    for (let x = ROOM_BOUNDS.left - offset; x < ROOM_BOUNDS.right; x += plankW) {
      const clipX = Math.max(ROOM_BOUNDS.left, x);
      const clipW = Math.min(ROOM_BOUNDS.right, x + plankW) - clipX;
      if (clipW <= 0) continue;

      const hash = Math.abs(Math.sin(row * 19.7 + x * 0.37));
      const base = hash > 0.66 ? C.floorC : hash > 0.3 ? C.floorA : C.floorB;
      px(ctx, clipX, y, clipW, h, base);
      px(ctx, clipX, y, clipW, 2, C.floorHi);
      px(ctx, clipX, y + h - 2, clipW, 2, C.floorSeam);

      if (x >= ROOM_BOUNDS.left && x < ROOM_BOUNDS.right) {
        px(ctx, x, y, 2, h, C.floorSeam);
        if (x + 4 < ROOM_BOUNDS.right) {
          px(ctx, x + 4, y + 4, 2, 2, '#6d4022');
          px(ctx, x + 4, y + h - 6, 2, 2, '#6d4022');
        }
      }

      if (clipW > 28 && hash > 0.52) {
        px(ctx, clipX + 12, y + 6, 14, 2, C.floorKnot);
        px(ctx, clipX + 20, y + 9, 10, 2, C.floorHi);
      } else if (clipW > 30 && hash < 0.22) {
        px(ctx, clipX + 14, y + 6, 4, 4, '#8b5430');
        px(ctx, clipX + 15, y + 7, 2, 2, '#6e4021');
      }
    }
  }

  px(ctx, ROOM_BOUNDS.left, 8, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 44, C.wallPlaster);
  for (let x = ROOM_BOUNDS.left; x < ROOM_BOUNDS.right; x += 24) {
    px(ctx, x, 8, 8, 44, C.wallPlasterAlt);
  }
  for (let i = 0; i < 42; i += 1) {
    const sx = ROOM_BOUNDS.left + ((i * 37) % (ROOM_BOUNDS.right - ROOM_BOUNDS.left - 4));
    const sy = 12 + ((i * 23) % 34);
    px(ctx, sx, sy, 2, 2, i % 2 === 0 ? C.wallShade : '#f2dfc0');
  }

  px(ctx, ROOM_BOUNDS.left - 4, 6, ROOM_BOUNDS.right - ROOM_BOUNDS.left + 8, 6, C.wainscot);
  px(ctx, ROOM_BOUNDS.left - 4, 6, ROOM_BOUNDS.right - ROOM_BOUNDS.left + 8, 2, C.wainscotHi);
  px(ctx, ROOM_BOUNDS.left - 4, 10, ROOM_BOUNDS.right - ROOM_BOUNDS.left + 8, 2, C.outline);

  px(ctx, ROOM_BOUNDS.left, 48, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 20, C.wainscot);
  px(ctx, ROOM_BOUNDS.left, 48, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 3, C.wainscotHi);
  for (let x = ROOM_BOUNDS.left + 12; x < ROOM_BOUNDS.right; x += 16) {
    px(ctx, x, 51, 2, 15, C.wainscotDark);
  }
  px(ctx, ROOM_BOUNDS.left, 66, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 2, C.outline);

  px(ctx, ROOM_BOUNDS.left - 6, 8, 6, ROOM_BOUNDS.bottom - 8, C.wainscot);
  px(ctx, ROOM_BOUNDS.left - 2, ROOM_BOUNDS.top, 2, ROOM_BOUNDS.bottom - ROOM_BOUNDS.top, C.outline);
  px(ctx, ROOM_BOUNDS.right, 8, 6, ROOM_BOUNDS.bottom - 8, C.wainscot);
  px(ctx, ROOM_BOUNDS.right, ROOM_BOUNDS.top, 2, ROOM_BOUNDS.bottom - ROOM_BOUNDS.top, C.outline);
  px(ctx, ROOM_BOUNDS.left, ROOM_BOUNDS.bottom, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 6, C.wainscot);
  px(ctx, ROOM_BOUNDS.left, ROOM_BOUNDS.bottom, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 2, C.outline);

  px(ctx, ROOM_BOUNDS.left, ROOM_BOUNDS.top, ROOM_BOUNDS.right - ROOM_BOUNDS.left, 8, 'rgba(26, 14, 12, 0.25)');
  px(ctx, ROOM_BOUNDS.left, ROOM_BOUNDS.top, 8, ROOM_BOUNDS.bottom - ROOM_BOUNDS.top, 'rgba(26, 14, 12, 0.16)');
  px(ctx, ROOM_BOUNDS.right - 8, ROOM_BOUNDS.top, 8, ROOM_BOUNDS.bottom - ROOM_BOUNDS.top, 'rgba(26, 14, 12, 0.16)');

  drawCorkboard(ctx, 48, 16);
  drawMiniPoster(ctx, 124, 16);
  drawWallClock(ctx, 354, 20, remainingTime);
  drawWallShelf(ctx, 412, 16);
  drawFairyLights(ctx, elapsed);
}

function drawCorkboard(ctx, x, y) {
  bevelBox(ctx, x, y, 68, 28, '#b57b4a', '#cf9562', '#87552d', C.outline);
  px(ctx, x + 5, y + 5, 19, 18, C.cream);
  px(ctx, x + 7, y + 7, 15, 3, C.coral);
  px(ctx, x + 7, y + 12, 13, 2, '#6d5749');
  px(ctx, x + 7, y + 16, 11, 2, '#6d5749');
  px(ctx, x + 13, y + 4, 3, 3, '#d94534');
  px(ctx, x + 28, y + 6, 14, 14, '#ffe169');
  px(ctx, x + 30, y + 10, 10, 2, '#9e7f1b');
  px(ctx, x + 34, y + 4, 3, 3, C.teal);
  px(ctx, x + 46, y + 5, 16, 18, '#a4ded8');
  px(ctx, x + 49, y + 9, 10, 2, '#2d5d58');
  px(ctx, x + 49, y + 13, 8, 2, '#2d5d58');
  px(ctx, x + 52, y + 4, 3, 3, C.coral);
}

function drawMiniPoster(ctx, x, y) {
  box(ctx, x, y, 48, 28, '#263a52', C.outline);
  px(ctx, x + 3, y + 3, 42, 22, '#3d6385');
  px(ctx, x + 28, y + 6, 8, 8, '#ffd478');
  px(ctx, x + 4, y + 16, 18, 9, '#2c4d66');
  px(ctx, x + 18, y + 13, 20, 12, '#1f3b4f');
  px(ctx, x + 34, y + 17, 11, 8, '#2c4d66');
}

function drawWallClock(ctx, x, y, remainingTime) {
  box(ctx, x, y, 26, 26, '#fff8e8', C.outline);
  px(ctx, x + 4, y + 4, 18, 18, '#fffcf2');
  px(ctx, x + 12, y + 4, 2, 3, C.woodDark);
  px(ctx, x + 12, y + 19, 2, 3, C.woodDark);
  px(ctx, x + 4, y + 12, 3, 2, C.woodDark);
  px(ctx, x + 19, y + 12, 3, 2, C.woodDark);

  const progress = 1 - remainingTime / TOTAL_TIME_SECONDS;
  const minAngle = progress * Math.PI * 10 - Math.PI / 2;
  const hrAngle = progress * Math.PI * 1.4 + Math.PI * 0.85;

  ctx.strokeStyle = '#33201b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 13, y + 13);
  ctx.lineTo(x + 13 + Math.round(Math.cos(hrAngle) * 5), y + 13 + Math.round(Math.sin(hrAngle) * 5));
  ctx.stroke();

  ctx.strokeStyle = C.coral;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 13, y + 13);
  ctx.lineTo(x + 13 + Math.round(Math.cos(minAngle) * 7), y + 13 + Math.round(Math.sin(minAngle) * 7));
  ctx.stroke();

  px(ctx, x + 12, y + 12, 2, 2, C.outline);
}

function drawWallShelf(ctx, x, y) {
  px(ctx, x, y + 20, 152, 6, C.woodDark);
  px(ctx, x, y + 18, 152, 4, C.woodLight);
  px(ctx, x, y + 18, 152, 2, C.woodHi);

  const books = [
    [8, 16, '#c94c38'],
    [7, 13, '#2e7d78'],
    [9, 17, '#e3a634'],
    [8, 14, '#3e77b3'],
    [9, 16, '#5c9c4d'],
    [7, 15, '#9d4c68'],
    [8, 12, '#d47c3c'],
  ];
  let bx = x + 8;
  books.forEach(([bw, bh, color]) => {
    px(ctx, bx, y + 18 - bh, bw, bh, C.outline);
    px(ctx, bx + 1, y + 19 - bh, bw - 2, bh - 2, color);
    px(ctx, bx + 2, y + 22 - bh, bw - 4, 2, 'rgba(255,255,255,0.4)');
    bx += bw + 2;
  });

  px(ctx, x + 98, y + 10, 14, 8, '#c96f4b');
  px(ctx, x + 100, y + 4, 10, 7, '#4fa363');
  px(ctx, x + 102, y + 2, 6, 4, '#79cc82');
  box(ctx, x + 124, y + 6, 16, 12, '#f5c34b', C.outline);
  px(ctx, x + 128, y + 9, 8, 3, '#fff5bf');
}

function drawFairyLights(ctx, elapsed) {
  const strands = [
    { x0: 40, x1: 184, y: 12 },
    { x0: 334, x1: 598, y: 12 },
  ];
  strands.forEach((s) => {
    ctx.strokeStyle = '#5a3d33';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y);
    ctx.quadraticCurveTo((s.x0 + s.x1) / 2, s.y + 8, s.x1, s.y);
    ctx.stroke();

    const bulbs = 7;
    for (let i = 1; i < bulbs; i += 1) {
      const t = i / bulbs;
      const lx = s.x0 + (s.x1 - s.x0) * t;
      const ly = s.y + Math.sin(t * Math.PI) * 4;
      const glow = 0.65 + 0.35 * Math.sin(elapsed * 3.4 + i * 1.3);
      ctx.fillStyle = `rgba(255, 222, 120, ${0.28 * glow})`;
      ctx.beginPath();
      ctx.arc(lx, ly + 2, 7, 0, Math.PI * 2);
      ctx.fill();
      px(ctx, lx - 1, ly + 1, 3, 3, glow > 0.78 ? '#fff7d4' : '#ffd166');
    }
  });
}

function drawFloorProps(ctx) {
  const { rug, doormat, shoes, hallwayShoes } = FLOOR_PROPS;

  px(ctx, rug.x + 4, rug.y + 4, rug.width, rug.height, 'rgba(26, 14, 12, 0.16)');
  for (let ty = rug.y + 6; ty < rug.y + rug.height - 4; ty += 10) {
    px(ctx, rug.x - 5, ty, 5, 4, C.cream);
    px(ctx, rug.x + rug.width, ty, 5, 4, C.cream);
  }
  box(ctx, rug.x, rug.y, rug.width, rug.height, C.teal, C.tealDark);
  px(ctx, rug.x + 8, rug.y + 8, rug.width - 16, rug.height - 16, C.cream);
  px(ctx, rug.x + 14, rug.y + 14, rug.width - 28, rug.height - 28, C.teal);
  px(ctx, rug.x + 28, rug.y + 26, rug.width - 56, rug.height - 52, C.coral);
  px(ctx, rug.x + 40, rug.y + 36, rug.width - 80, rug.height - 72, '#e38063');
  const cx = rug.x + rug.width / 2;
  const cy = rug.y + rug.height / 2;
  px(ctx, cx - 18, cy - 8, 36, 16, C.cream);
  px(ctx, cx - 10, cy - 14, 20, 28, C.cream);
  px(ctx, cx - 10, cy - 6, 20, 12, C.amber);

  box(ctx, doormat.x, doormat.y, doormat.width, doormat.height, '#a6603b', C.woodDeep);
  px(ctx, doormat.x + 6, doormat.y + 6, doormat.width - 12, 4, '#d9a06c');
  px(ctx, doormat.x + 6, doormat.y + 18, doormat.width - 12, 4, '#d9a06c');
  px(ctx, doormat.x + 20, doormat.y + 12, doormat.width - 40, 4, C.cream);

  drawShoesPair(ctx, shoes.x, shoes.y, '#335d7a', '#64a2c7');
  drawShoesPair(ctx, hallwayShoes.x, hallwayShoes.y, '#7a332f', '#e07a5f');
}

function drawShoesPair(ctx, x, y, dark, light) {
  px(ctx, x + 2, y + 3, 10, 14, 'rgba(26,14,12,0.22)');
  px(ctx, x + 14, y + 5, 10, 14, 'rgba(26,14,12,0.22)');
  box(ctx, x, y, 10, 15, dark, C.outline);
  px(ctx, x + 2, y + 2, 6, 5, C.cream);
  px(ctx, x + 2, y + 9, 6, 4, light);
  box(ctx, x + 12, y + 2, 10, 15, dark, C.outline);
  px(ctx, x + 14, y + 4, 6, 5, C.cream);
  px(ctx, x + 14, y + 11, 6, 4, light);
}

function drawWindow(ctx, obj, elapsed, remainingTime) {
  const { x, y, width, height } = obj.bounds;
  const night = Math.max(0, Math.min(1, 1 - remainingTime / TOTAL_TIME_SECONDS));

  bevelBox(ctx, x, y, width, height, C.woodDark, C.woodLight, C.woodDeep, C.outline);
  const gx = x + 6;
  const gy = y + 6;
  const gw = width - 12;
  const gh = height - 12;

  const skyTop = lerpRgb([238, 138, 86], [22, 29, 68], night);
  const skyBot = lerpRgb([250, 204, 134], [48, 62, 114], night);
  const grad = ctx.createLinearGradient(0, gy, 0, gy + gh);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(gx, gy, gw, gh);

  const cloudX = gx + ((elapsed * 5) % (gw + 28)) - 14;
  ctx.fillStyle = night < 0.55 ? 'rgba(255, 240, 214, 0.72)' : 'rgba(130, 145, 195, 0.35)';
  ctx.fillRect(Math.round(cloudX), gy + 10, 18, 5);
  ctx.fillRect(Math.round(cloudX + 4), gy + 7, 10, 4);

  if (night > 0.2) {
    const alpha = Math.min(1, (night - 0.2) / 0.45);
    const stars = [[12, 6], [34, 11], [62, 5], [90, 12], [116, 7], [48, 17], [104, 15]];
    stars.forEach(([sx, sy], i) => {
      const tw = 0.5 + 0.5 * Math.sin(elapsed * 3.1 + i * 2.2);
      ctx.fillStyle = `rgba(255, 248, 210, ${alpha * tw})`;
      ctx.fillRect(gx + sx, gy + sy, 2, 2);
    });
  }

  const orbX = gx + 24 + night * 76;
  const orbY = gy + 20 - Math.sin(night * Math.PI) * 9;
  if (night < 0.52) {
    px(ctx, orbX - 6, orbY - 6, 12, 12, '#ffe899');
    px(ctx, orbX - 4, orbY - 4, 8, 8, '#fff9db');
  } else {
    px(ctx, orbX - 5, orbY - 5, 10, 10, '#fff3c4');
    px(ctx, orbX - 2, orbY - 6, 8, 8, skyTop);
  }

  const hillCol = lerpRgb([96, 118, 82], [22, 34, 42], night);
  px(ctx, gx, gy + gh - 9, gw, 9, hillCol);
  px(ctx, gx + 10, gy + gh - 14, 34, 8, hillCol);
  px(ctx, gx + 68, gy + gh - 13, 44, 8, hillCol);

  const bCol = lerpRgb([92, 62, 68], [20, 22, 42], night);
  px(ctx, gx + 18, gy + gh - 20, 26, 20, bCol);
  px(ctx, gx + 96, gy + gh - 18, 32, 18, bCol);
  px(ctx, gx + 23, gy + gh - 15, 3, 3, '#ffd166');
  px(ctx, gx + 34, gy + gh - 12, 3, 3, '#ffd166');
  px(ctx, gx + 104, gy + gh - 12, 3, 3, '#ffd166');
  px(ctx, gx + 116, gy + gh - 9, 3, 3, '#ffe79e');

  const sway = Math.round(Math.sin(elapsed * 2.2) * 1);
  px(ctx, gx + 54, gy + gh - 15, 4, 15, '#473024');
  px(ctx, gx + 48 + sway, gy + gh - 23, 16, 11, night < 0.6 ? '#3f7d4c' : '#1f4534');
  px(ctx, gx + 50 + sway, gy + gh - 25, 10, 4, night < 0.6 ? '#5fa866' : '#2f6148');

  px(ctx, x + width / 2 - 2, gy, 4, gh, C.woodMid);
  px(ctx, gx, y + height / 2 - 1, gw, 3, C.woodMid);

  px(ctx, x - 4, y + 2, 16, height - 4, '#f3dec0');
  px(ctx, x + 2, y + 2, 4, height - 4, '#e0c097');
  px(ctx, x + width - 12, y + 2, 16, height - 4, '#f3dec0');
  px(ctx, x + width - 8, y + 2, 4, height - 4, '#e0c097');
  px(ctx, x - 4, y + 28, 14, 4, C.coral);
  px(ctx, x + width - 10, y + 28, 14, 4, C.coral);

  bevelBox(ctx, x - 8, y + height - 6, width + 16, 10, C.woodMid, C.woodHi, C.woodDark, C.outline);
  px(ctx, x + width - 28, y + height - 15, 12, 9, '#c96f4b');
  px(ctx, x + width - 25, y + height - 22, 6, 8, '#4ea363');
  px(ctx, x + width - 24, y + height - 24, 4, 3, '#f2957b');
}

function drawWindowLightShaft(ctx, windowObj, remainingTime) {
  const { x, width } = windowObj.bounds;
  const night = Math.max(0, Math.min(1, 1 - remainingTime / TOTAL_TIME_SECONDS));
  const color = night < 0.55
    ? `rgba(255, 224, 152, ${0.18 - night * 0.1})`
    : 'rgba(148, 184, 255, 0.1)';

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 12, ROOM_BOUNDS.top);
  ctx.lineTo(x + width - 12, ROOM_BOUNDS.top);
  ctx.lineTo(x + width + 24, ROOM_BOUNDS.top + 122);
  ctx.lineTo(x + 34, ROOM_BOUNDS.top + 122);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Shared bed drawer supporting both Player's Bed & Rahul's Bed
 * (idle, sleeping under blanket, or sitting propped up scrolling phone!).
 */
function drawBed(ctx, obj, { quiltMain, quiltDark, quiltStripeA, quiltStripeB, occState, elapsed, skin, hairMain, hairHi, shirtMain, tag }) {
  const { x, y, width, height } = obj.bounds;
  px(ctx, x + 5, y + 10, width, height - 4, 'rgba(26,14,12,0.28)');

  bevelBox(ctx, x, y, width, height, C.woodMid, C.woodHi, C.woodDark, C.outline);
  bevelBox(ctx, x - 2, y - 4, width + 4, 18, C.woodDark, C.woodMid, C.woodDeep, C.outline);
  px(ctx, x - 2, y - 6, 10, 6, C.woodHi);
  px(ctx, x + width - 8, y - 6, 10, 6, C.woodHi);

  box(ctx, x + 6, y + 14, width - 12, height - 22, C.cream, '#9c866d');
  bevelBox(ctx, x + 15, y + 18, width - 30, 26, '#fffdf5', '#ffffff', '#e0cfb7', '#ad977e');
  px(ctx, x + 22, y + 29, width - 44, 2, '#d9c5aa');

  if (occState === 'sleeping') {
    const breath = Math.sin(elapsed * 3.2) * 1.5;
    box(ctx, x + 34, y + 22, 26, 22, skin, C.outline);
    px(ctx, x + 33, y + 19, 28, 10, C.outline);
    px(ctx, x + 35, y + 21, 24, 6, hairMain);
    px(ctx, x + 37, y + 21, 10, 3, hairHi);
    px(ctx, x + 39, y + 34, 5, 2, C.outline);
    px(ctx, x + 50, y + 34, 5, 2, C.outline);
    px(ctx, x + 38, y + 37, 3, 2, '#e8907e');
    px(ctx, x + 53, y + 37, 3, 2, '#e8907e');

    const qy = Math.round(y + 42 - breath * 0.6);
    const qh = height - 50 + Math.round(breath * 0.6);
    box(ctx, x + 4, qy, width - 8, qh, quiltMain, quiltDark);
    px(ctx, x + 6, qy + 2, width - 12, 11, C.cream);
    px(ctx, x + 6, qy + 11, width - 12, 3, C.creamShade);
    px(ctx, x + 24, qy + 20, width - 48, 36, quiltStripeB);
    px(ctx, x + 6, qy + 28, width - 12, 9, quiltStripeA);
    px(ctx, x + 6, qy + 62, width - 12, 9, quiltDark);

    for (let i = 0; i < 3; i += 1) {
      const t = (elapsed * 0.72 + i * 0.34) % 1;
      const zx = x + 62 + Math.sin(t * 6 + i) * 5 + i * 6;
      const zy = y + 18 - t * 24;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#fff1b8';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(i === 2 ? 'Z' : 'z', Math.round(zx), Math.round(zy));
      ctx.restore();
    }
  } else if (occState === 'on_phone_bed') {
    // Propped up sitting against headboard using smartphone!
    const bob = Math.sin(elapsed * 4) * 0.8;
    // Blanket across lower legs
    box(ctx, x + 4, y + 54, width - 8, height - 62, quiltMain, quiltDark);
    px(ctx, x + 6, y + 56, width - 12, 10, C.cream);
    px(ctx, x + 6, y + 78, width - 12, 9, quiltStripeA);
    // Shoulders / shirt
    bevelBox(ctx, x + 28, y + 40 + bob, 38, 18, shirtMain, C.coralLight, quiltDark, C.outline);
    // Head
    box(ctx, x + 34, y + 20 + bob, 26, 22, skin, C.outline);
    px(ctx, x + 33, y + 17 + bob, 28, 10, C.outline);
    px(ctx, x + 35, y + 19 + bob, 24, 6, hairMain);
    px(ctx, x + 37, y + 19 + bob, 10, 3, hairHi);
    px(ctx, x + 41, y + 31 + bob, 3, 3, C.outline);
    px(ctx, x + 50, y + 31 + bob, 3, 3, C.outline);
    // Glowing smartphone in hands + cool screen glow!
    ctx.save();
    ctx.fillStyle = 'rgba(110, 198, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(x + 47, y + 46, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    box(ctx, x + 41, y + 44 + bob, 12, 15, '#1d242e', C.outline);
    px(ctx, x + 43, y + 46 + bob, 8, 10, Math.floor(elapsed * 5) % 2 === 0 ? '#7fd6ff' : '#4fa3e3');
  } else {
    const qy = y + 50;
    const qh = height - 58;
    box(ctx, x + 4, qy, width - 8, qh, quiltMain, quiltDark);
    px(ctx, x + 6, qy + 2, width - 12, 11, C.cream);
    px(ctx, x + 6, qy + 11, width - 12, 3, C.creamShade);
    px(ctx, x + 6, qy + 26, width - 12, 9, quiltStripeA);
    px(ctx, x + 6, qy + 44, width - 12, 7, quiltStripeB);
    px(ctx, x + 6, qy + 58, width - 12, 9, quiltDark);
    px(ctx, x + 16, qy + 18, 6, qh - 28, 'rgba(255,255,255,0.14)');
  }

  bevelBox(ctx, x - 2, y + height - 10, width + 4, 10, C.woodDark, C.woodMid, C.woodDeep, C.outline);

  if (tag) {
    ctx.save();
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(22, 13, 14, 0.72)';
    ctx.fillRect(x + width / 2 - 26, y + height - 9, 52, 10);
    ctx.fillStyle = '#ffe599';
    ctx.fillText(tag, x + width / 2, y + height - 1);
    ctx.restore();
  }
}

function drawPhoneStand(ctx, obj, state) {
  const { x, y, width, height } = obj.bounds;
  px(ctx, x + 4, y + 8, width, height - 2, 'rgba(26,14,12,0.28)');

  bevelBox(ctx, x, y, width, height - 8, C.woodMid, C.woodHi, C.woodDark, C.outline);
  bevelBox(ctx, x, y + height - 18, width, 16, C.woodDark, C.woodMid, C.woodDeep, C.outline);
  px(ctx, x + width / 2 - 6, y + height - 11, 12, 3, C.amberLight);

  px(ctx, x + 8, y + 6, 12, 2, '#3c4048');
  px(ctx, x + 18, y + 6, 2, 10, '#3c4048');

  const hasUnread = state.unreadPhoneAlerts > 0;
  const buzz = hasUnread && Math.sin(state.elapsed * 22) > 0.6 ? 1 : 0;
  const pxX = x + 18 + buzz;
  const pxY = y + 8;

  box(ctx, pxX, pxY, 18, 22, '#222831', C.outline);
  const screenCol = hasUnread
    ? (Math.floor(state.elapsed * 4) % 2 === 0 ? '#7ed4ff' : '#4a9fe0')
    : '#3a5469';
  px(ctx, pxX + 2, pxY + 3, 14, 15, screenCol);
  px(ctx, pxX + 4, pxY + 6, 10, 2, '#ffffff');
  px(ctx, pxX + 4, pxY + 10, 7, 2, '#d1eeff');

  if (hasUnread) {
    const pipY = pxY - 6 + Math.round(Math.sin(state.elapsed * 6) * 1.5);
    px(ctx, pxX + 12, pipY, 9, 9, C.outline);
    px(ctx, pxX + 13, pipY + 1, 7, 7, '#ff5c47');
    px(ctx, pxX + 16, pipY + 2, 1, 3, '#fff7e6');
    px(ctx, pxX + 16, pipY + 6, 1, 1, '#fff7e6');
  }

  px(ctx, x + 6, y + 18, 8, 8, C.teal);
  px(ctx, x + 8, y + 20, 4, 4, C.cream);
}

function drawFoodTable(ctx, obj, state) {
  const { x, y, width, height } = obj.bounds;
  const elapsed = state.elapsed;
  const action = state.currentAction;
  const isCookingMaggi = action?.type === 'cook_maggi' && action.phase === 'active';
  const isCookingChai = action?.type === 'cook_chai' && action.phase === 'active';
  const isCooking = isCookingMaggi || isCookingChai;

  px(ctx, x + 6, y + 10, width, height - 2, 'rgba(26,14,12,0.28)');
  px(ctx, x + 8, y + height - 10, 10, 12, C.outline);
  px(ctx, x + width - 18, y + height - 10, 10, 12, C.outline);

  bevelBox(ctx, x, y, width, height - 8, C.woodLight, C.woodHi, C.woodDark, C.outline);
  bevelBox(ctx, x, y + height - 16, width, 14, C.woodDark, C.woodMid, C.woodDeep, C.outline);

  const rx = x + 46;
  const rw = width - 68;
  for (let cy = y + 4; cy < y + height - 18; cy += 8) {
    for (let cx = rx; cx < rx + rw; cx += 8) {
      const alt = ((cx - rx) / 8 + (cy - (y + 4)) / 8) % 2 === 0;
      px(ctx, cx, cy, Math.min(8, rx + rw - cx), 8, alt ? C.cream : C.coral);
    }
  }

  const stoveX = x + 6;
  const stoveY = y + 12;
  box(ctx, stoveX, stoveY, 34, 30, '#2a3038', C.outline);
  const ringColor = isCooking
    ? (Math.floor(elapsed * 8) % 2 === 0 ? '#ff6a33' : '#ff9944')
    : '#49525e';
  px(ctx, stoveX + 7, stoveY + 6, 20, 16, '#1b2026');
  px(ctx, stoveX + 10, stoveY + 9, 14, 10, ringColor);
  px(ctx, stoveX + 13, stoveY + 12, 8, 4, '#2a3038');

  if (isCooking) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 130, 50, 0.28)';
    ctx.beginPath();
    ctx.arc(stoveX + 17, stoveY + 14, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (isCookingMaggi) {
    box(ctx, stoveX + 5, stoveY + 2, 24, 20, '#69727d', C.outline);
    px(ctx, stoveX + 9, stoveY + 6, 16, 12, '#f5c34b');
    px(ctx, stoveX + 12, stoveY + 8, 10, 4, '#fff2ad');
    px(ctx, stoveX + 27, stoveY + 10, 10, 4, C.woodDeep);
  } else {
    box(ctx, stoveX + 8, stoveY + 4, 18, 20, '#c6d4d9', C.outline);
    px(ctx, stoveX + 12, stoveY + 7, 4, 11, '#eef7fa');
    px(ctx, stoveX + 13, stoveY + 1, 8, 4, C.outline);
  }

  if (isCooking) {
    for (let i = 0; i < 4; i += 1) {
      const p = (elapsed * 1.9 + i * 0.25) % 1;
      const sy = stoveY - 2 - p * 22;
      const sx = stoveX + 10 + i * 5 + Math.sin(elapsed * 6 + i) * 2;
      ctx.fillStyle = `rgba(255, 250, 238, ${(1 - p) * 0.85})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
    }
  }

  const maggiX = x + 52;
  const maggiY = y + 16;
  if (state.preparedFood.maggi) {
    box(ctx, maggiX, maggiY, 28, 20, '#367d8f', C.outline);
    px(ctx, maggiX + 4, maggiY + 4, 20, 12, '#f5c34b');
    px(ctx, maggiX + 6, maggiY + 6, 12, 3, '#fff0a6');
    px(ctx, maggiX + 9, maggiY + 10, 6, 3, '#5ea349');
    for (let i = 0; i < 2; i += 1) {
      const p = (elapsed * 1.3 + i * 0.5) % 1;
      ctx.fillStyle = `rgba(255, 250, 238, ${(1 - p) * 0.8})`;
      ctx.fillRect(Math.round(maggiX + 8 + i * 10), Math.round(maggiY - 4 - p * 14), 3, 3);
    }
  } else {
    box(ctx, maggiX + 2, maggiY + 2, 24, 16, '#e6dac3', '#99876e');
    px(ctx, maggiX + 6, maggiY + 6, 16, 8, '#f5ebd8');
  }

  const chaiX = x + 88;
  const chaiY = y + 18;
  if (state.preparedFood.chai) {
    box(ctx, chaiX, chaiY, 16, 16, C.cream, C.outline);
    px(ctx, chaiX + 3, chaiY + 3, 10, 8, '#9e572b');
    px(ctx, chaiX + 4, chaiY + 4, 5, 2, '#c97e47');
    px(ctx, chaiX + 15, chaiY + 5, 4, 6, C.cream);
    for (let i = 0; i < 2; i += 1) {
      const p = (elapsed * 1.5 + i * 0.45) % 1;
      ctx.fillStyle = `rgba(255, 248, 230, ${(1 - p) * 0.8})`;
      ctx.fillRect(Math.round(chaiX + 4 + i * 6), Math.round(chaiY - 4 - p * 12), 2, 3);
    }
  } else {
    box(ctx, chaiX + 2, chaiY + 2, 12, 14, '#d18232', C.outline);
    px(ctx, chaiX + 4, chaiY + 1, 8, 4, C.woodDark);
  }

  box(ctx, x + width - 22, y + 16, 12, 22, '#57a4e0', C.outline);
  px(ctx, x + width - 20, y + 12, 8, 5, '#2b6191');
  px(ctx, x + width - 19, y + 20, 3, 12, '#a8d8ff');
}

function drawStudyTable(ctx, obj, state, isActivePulse) {
  const { x, y, width, height } = obj.bounds;
  const studying =
    state.currentAction &&
    state.currentAction.type === 'study' &&
    state.currentAction.phase === 'active';

  px(ctx, x + 6, y + 12, width, height - 2, 'rgba(26,14,12,0.3)');
  px(ctx, x + 6, y + height - 12, 10, 14, C.outline);
  px(ctx, x + width - 16, y + height - 12, 10, 14, C.outline);

  bevelBox(ctx, x, y, width, height - 8, C.woodLight, C.woodHi, C.woodDark, C.outline);
  bevelBox(ctx, x, y + height - 18, width, 16, C.woodDark, C.woodMid, C.woodDeep, C.outline);
  px(ctx, x + 18, y + height - 11, 18, 3, C.amberLight);
  px(ctx, x + width - 48, y + height - 11, 18, 3, C.amberLight);

  // Open notebook left of centered laptop
  box(ctx, x + 14, y + 14, 30, 22, C.cream, '#5e4b3a');
  px(ctx, x + 28, y + 16, 2, 18, '#cbb396');
  px(ctx, x + 17, y + 20, 8, 2, '#6283b8');
  px(ctx, x + 17, y + 25, 8, 2, '#6283b8');
  px(ctx, x + 32, y + 20, 8, 2, C.coral);
  px(ctx, x + 32, y + 25, 7, 2, '#6283b8');

  // Laptop CENTRED at x + 59 -> center = 404 + 82 = 486 (exact match with chair!)
  const lx = x + 59;
  const ly = y + 7;
  box(ctx, lx, ly, 46, 27, '#2f3542', C.outline);
  const screenBg = studying || isActivePulse ? '#a8f2dc' : '#5bb4bf';
  px(ctx, lx + 3, ly + 3, 40, 20, screenBg);
  px(ctx, lx + 6, ly + 6, 22, 3, '#ffffff');
  px(ctx, lx + 6, ly + 11, 30, 2, '#28525e');

  const prog = Math.max(0, Math.min(1, state.stats.productivity / 100));
  px(ctx, lx + 6, ly + 16, 34, 4, '#213c47');
  px(ctx, lx + 7, ly + 17, Math.round(32 * prog), 2, '#82f078');
  if (Math.floor(state.elapsed * (studying ? 9 : 3)) % 2 === 0 || isActivePulse) {
    px(ctx, lx + 30, ly + 6, 3, 3, '#1d3640');
  }
  box(ctx, lx - 3, ly + 25, 52, 11, '#555e6e', C.outline);
  px(ctx, lx + 2, ly + 28, 42, 4, '#2b303a');

  // Textbooks & pen holder on right
  box(ctx, x + 114, y + 12, 24, 16, '#3a79a1', C.outline);
  px(ctx, x + 117, y + 15, 18, 2, C.cream);
  box(ctx, x + 116, y + 20, 24, 14, '#c95340', C.outline);
  px(ctx, x + 119, y + 23, 18, 2, '#ffe08a');

  const lampX = x + width - 18;
  const lampY = y + 6;
  const glowR = studying || isActivePulse ? 68 : 54;
  ctx.save();
  const lg = ctx.createRadialGradient(lampX, lampY + 14, 4, lampX, lampY + 14, glowR);
  lg.addColorStop(0, studying || isActivePulse ? 'rgba(255, 224, 130, 0.38)' : 'rgba(255, 208, 112, 0.25)');
  lg.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(lampX, lampY + 14, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  px(ctx, lampX - 2, lampY + 8, 12, 6, '#e5b869');
  px(ctx, lampX + 2, lampY - 2, 4, 12, '#c99640');
  box(ctx, lampX - 6, lampY - 8, 20, 12, C.amber, C.outline);
  px(ctx, lampX - 2, lampY, 12, 3, '#fff3bf');
}

function drawChair(ctx, obj) {
  const { x, y, width, height } = obj.bounds;
  px(ctx, x + 4, y + 8, width, height - 4, 'rgba(26,14,12,0.25)');
  px(ctx, x + 4, y + height - 8, 5, 10, C.outline);
  px(ctx, x + width - 9, y + height - 8, 5, 10, C.outline);

  bevelBox(ctx, x, y + 6, width, height - 16, C.teal, C.tealLight, C.tealDark, C.outline);
  // Wooden backrest on bottom edge so chair visually faces UP toward the desk!
  bevelBox(ctx, x - 2, y + height - 15, width + 4, 10, C.woodMid, C.woodHi, C.woodDark, C.outline);
}

function drawDustbin(ctx, obj) {
  const { x, y, width, height } = obj.bounds;
  px(ctx, x + 3, y + 10, width, height - 8, 'rgba(26,14,12,0.24)');
  bevelBox(ctx, x, y + 4, width, height - 4, '#5a6875', '#8294a3', '#3b454f', C.outline);
  px(ctx, x + 5, y + 10, 3, height - 14, '#3b454f');
  px(ctx, x + 12, y + 10, 3, height - 14, '#3b454f');
  px(ctx, x + 18, y + 10, 3, height - 14, '#3b454f');
  px(ctx, x + 4, y + 2, 8, 7, C.cream);
  px(ctx, x + 13, y, 8, 8, '#ebe0ca');
}

function drawCupboard(ctx, obj) {
  const { x, y, width, height } = obj.bounds;
  px(ctx, x + 4, y + 8, width, height - 4, 'rgba(26,14,12,0.3)');
  bevelBox(ctx, x, y, width, 18, C.woodLight, C.woodHi, C.woodMid, C.outline);
  bevelBox(ctx, x, y + 16, width, height - 16, C.woodDark, C.woodMid, C.woodDeep, C.outline);
  bevelBox(ctx, x + 4, y + 22, width / 2 - 6, height - 28, C.woodMid, C.woodLight, C.woodDark, C.outline);
  bevelBox(ctx, x + width / 2 + 2, y + 22, width / 2 - 6, height - 28, C.woodMid, C.woodLight, C.woodDark, C.outline);
  px(ctx, x + width / 2 - 7, y + 46, 3, 7, C.amberLight);
  px(ctx, x + width / 2 + 4, y + 46, 3, 7, C.amberLight);
  px(ctx, x + 9, y + 30, 9, 7, C.amber);
}

function drawBackpack(ctx, obj) {
  const { x, y, width, height } = obj.bounds;
  px(ctx, x + 4, y + 14, width - 2, height - 12, 'rgba(26,14,12,0.28)');
  px(ctx, x + 14, y + 2, 14, 6, C.outline);
  px(ctx, x + 16, y + 4, 10, 4, C.navyLight);
  bevelBox(ctx, x + 4, y + 8, width - 8, height - 10, C.navy, C.navyLight, '#1b2c45', C.outline);
  bevelBox(ctx, x + 8, y + 24, width - 16, 16, C.coral, C.coralLight, C.coralDark, C.outline);
  px(ctx, x + 11, y + 27, width - 22, 2, C.amberLight);
  px(ctx, x + 1, y + 22, 5, 16, '#1b2c45');
  px(ctx, x + width - 6, y + 22, 5, 16, '#1b2c45');
}

function drawDoor(ctx, obj) {
  const { x, y, width, height } = obj.bounds;
  bevelBox(ctx, x, y - 4, width, height + 2, '#5e3724', '#855136', C.woodDeep, C.outline);
  bevelBox(ctx, x + 6, y + 2, width - 12, height - 8, C.woodMid, C.woodLight, C.woodDark, C.outline);
  px(ctx, x + 12, y + 6, 30, 12, C.woodDark);
  px(ctx, x + width - 42, y + 6, 30, 12, C.woodDark);

  box(ctx, x + width / 2 - 16, y - 11, 32, 11, '#33201b', C.amberLight);
  ctx.fillStyle = '#ffe599';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('204', x + width / 2, y - 3);

  px(ctx, x + width - 18, y + 10, 6, 6, C.outline);
  px(ctx, x + width - 17, y + 11, 4, 4, C.amberLight);
}

function drawStudentSprite(ctx, char, options, elapsed) {
  const {
    shirtMain,
    shirtHi,
    shirtShade,
    pantsMain,
    pantsHi,
    hairMain,
    hairHi,
    skin,
    backPackColor = null,
    isSeated = false,
    isTyping = false,
    isCooking = false,
    eatingItem = null,
    worried = false,
  } = options;

  const fx = Math.round(char.x + char.width / 2);
  const fy = Math.round(char.y + char.height);

  const cycle = char.isMoving ? Math.sin(char.animTime * 2) : 0;
  const bob = isSeated
    ? Math.sin(elapsed * 4) * 0.5
    : char.isMoving
      ? Math.abs(Math.sin(char.animTime * 2)) * 2.5
      : Math.sin(char.animTime) * 0.8;

  const seatOffset = isSeated ? 5 : 0;
  const dx = fx - 13;
  const dy = Math.round(fy - 39 - bob + seatOffset);

  if (!isSeated) {
    ctx.fillStyle = 'rgba(24, 13, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(fx, fy - 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const lf = Math.round(cycle * 3);
    const rf = Math.round(-cycle * 3);
    box(ctx, dx + 5, dy + 31 + lf, 7, 7, C.cream, C.outline);
    box(ctx, dx + 14, dy + 31 + rf, 7, 7, C.cream, C.outline);
    px(ctx, dx + 5, dy + 25, 16, 8, pantsMain);
    px(ctx, dx + 7, dy + 26, 5, 6, pantsHi);
    px(ctx, dx + 14, dy + 26, 5, 6, pantsHi);
  } else {
    px(ctx, dx + 5, dy + 25, 16, 6, pantsMain);
  }

  bevelBox(ctx, dx + 3, dy + 15, 20, 14, shirtMain, shirtHi, shirtShade, C.outline);

  if (isTyping) {
    const tapL = Math.sin(elapsed * 22) > 0 ? -2 : 0;
    const tapR = Math.sin(elapsed * 22) > 0 ? 0 : -2;
    box(ctx, dx, dy + 12 + tapL, 5, 10, shirtShade, C.outline);
    box(ctx, dx + 21, dy + 12 + tapR, 5, 10, shirtShade, C.outline);
  } else if (isCooking) {
    const stir = Math.round(Math.sin(elapsed * 10) * 2);
    box(ctx, dx - 3, dy + 14 + stir, 6, 9, shirtShade, C.outline);
    px(ctx, dx - 8, dy + 15 + stir, 6, 2, C.woodDark);
    box(ctx, dx + 21, dy + 17, 5, 10, shirtShade, C.outline);
  } else if (eatingItem) {
    const lift = Math.round(Math.abs(Math.sin(elapsed * 6)) * 5);
    box(ctx, dx - 1, dy + 16 - lift, 5, 9, shirtShade, C.outline);
    box(ctx, dx + 21, dy + 17, 5, 10, shirtShade, C.outline);
    if (eatingItem === 'maggi') {
      box(ctx, dx - 8, dy + 12 - lift, 12, 9, '#367d8f', C.outline);
      px(ctx, dx - 6, dy + 14 - lift, 8, 4, '#f5c34b');
    } else {
      box(ctx, dx - 7, dy + 12 - lift, 9, 9, C.cream, C.outline);
      px(ctx, dx - 5, dy + 14 - lift, 5, 4, '#9e572b');
    }
  } else if (worried) {
    box(ctx, dx - 1, dy + 15, 5, 8, shirtShade, C.outline);
    box(ctx, dx + 21, dy + 15, 5, 8, shirtShade, C.outline);
    px(ctx, dx - 1, dy + 13, 5, 3, skin);
    px(ctx, dx + 21, dy + 13, 5, 3, skin);
  } else {
    const arm = Math.round(cycle * 2);
    box(ctx, dx, dy + 17 - arm, 5, 10, shirtShade, C.outline);
    box(ctx, dx + 21, dy + 17 + arm, 5, 10, shirtShade, C.outline);
  }

  if (char.facing === 'up' && backPackColor) {
    bevelBox(ctx, dx + 5, dy + 16, 16, 11, backPackColor, C.tealLight, C.tealDark, C.outline);
  } else if (char.facing !== 'up') {
    px(ctx, dx + 9, dy + 17, 2, 5, C.cream);
    px(ctx, dx + 15, dy + 17, 2, 5, C.cream);
  }

  const eatNod = eatingItem ? Math.round(Math.abs(Math.sin(elapsed * 6)) * 1.5) : 0;
  box(ctx, dx + 3, dy + 2 + eatNod, 20, 16, skin, C.outline);
  px(ctx, dx + 2, dy + eatNod, 22, 9, C.outline);
  px(ctx, dx + 4, dy + 2 + eatNod, 18, 6, hairMain);
  px(ctx, dx + 6, dy + 2 + eatNod, 8, 3, hairHi);
  px(ctx, dx + 3, dy + 6 + eatNod, 3, 6, hairMain);
  px(ctx, dx + 20, dy + 6 + eatNod, 3, 6, hairMain);

  if (char.facing === 'up') {
    px(ctx, dx + 4, dy + 4 + eatNod, 18, 12, hairMain);
    px(ctx, dx + 7, dy + 5 + eatNod, 12, 4, hairHi);
  } else if (char.facing === 'left') {
    px(ctx, dx + 6, dy + 10 + eatNod, 3, 3, C.outline);
    px(ctx, dx + 5, dy + 13 + eatNod, 3, 2, '#e8907e');
  } else if (char.facing === 'right') {
    px(ctx, dx + 17, dy + 10 + eatNod, 3, 3, C.outline);
    px(ctx, dx + 18, dy + 13 + eatNod, 3, 2, '#e8907e');
  } else {
    px(ctx, dx + 8, dy + 10 + eatNod, 2, 3, C.outline);
    px(ctx, dx + 16, dy + 10 + eatNod, 2, 3, C.outline);
    px(ctx, dx + 6, dy + 13 + eatNod, 3, 2, '#e8907e');
    px(ctx, dx + 17, dy + 13 + eatNod, 3, 2, '#e8907e');
    if (worried) {
      px(ctx, dx + 7, dy + 8 + eatNod, 4, 1, '#4b3028');
      px(ctx, dx + 15, dy + 8 + eatNod, 4, 1, '#4b3028');
      px(ctx, dx + 11, dy + 14 + eatNod, 4, 2, '#9e5c4a');
      px(ctx, dx + 23, dy + 4 + eatNod, 2, 3, '#78c7ff');
    } else {
      px(ctx, dx + 11, dy + 14 + eatNod, 4, 1, '#9e5c4a');
    }
  }
}

function drawNpcBadge(ctx, npc, tagColor) {
  const cx = Math.round(npc.x + npc.width / 2);
  if (npc.bubbleText) {
    ctx.save();
    ctx.font = 'bold 10px "Cascadia Mono", Consolas, monospace';
    const tw = ctx.measureText(npc.bubbleText).width;
    const bw = Math.ceil(tw + 12);
    const bh = 18;
    const bx = Math.max(8, Math.min(WORLD_WIDTH - bw - 8, cx - Math.floor(bw / 2)));
    const by = Math.round(npc.y - 46);
    px(ctx, bx + 2, by + 2, bw, bh, 'rgba(20,10,12,0.45)');
    box(ctx, bx, by, bw, bh, '#fff8e6', C.outline);
    ctx.fillStyle = C.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.bubbleText, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  } else {
    ctx.save();
    ctx.font = 'bold 9px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 12, 14, 0.72)';
    ctx.fillRect(cx - 20, Math.round(npc.y - 42), 40, 12);
    ctx.fillStyle = tagColor;
    ctx.fillText(npc.label, cx, Math.round(npc.y - 33));
    ctx.restore();
  }
}

function drawPlayer(ctx, state) {
  const { player, currentAction, elapsed } = state;
  if (currentAction && currentAction.type === 'sleep' && currentAction.phase === 'active') {
    return;
  }

  const active = currentAction && currentAction.phase === 'active';
  drawStudentSprite(
    ctx,
    player,
    {
      shirtMain: C.amber,
      shirtHi: C.amberLight,
      shirtShade: '#b37619',
      pantsMain: C.navy,
      pantsHi: C.navyLight,
      hairMain: '#3a241f',
      hairHi: '#634139',
      skin: '#f2c199',
      backPackColor: C.teal,
      isSeated: active && currentAction.type === 'study',
      isTyping: active && currentAction.type === 'study',
      isCooking: active && (currentAction.type === 'cook_maggi' || currentAction.type === 'cook_chai'),
      eatingItem:
        active && currentAction.type === 'eat_maggi'
          ? 'maggi'
          : active && currentAction.type === 'eat_chai'
            ? 'chai'
            : null,
    },
    elapsed
  );
}

function drawRahul(ctx, state) {
  const rahul = state.roommate;
  if (!rahul) return;
  // When sleeping or on phone in his own bed, Rahul is drawn right inside drawBed()!
  if (rahul.mode === 'sleeping' || rahul.mode === 'on_phone_bed') {
    if (rahul.bubbleText) {
      drawNpcBadge(ctx, { ...rahul, x: 544, y: 268 }, '#ffd4a3');
    }
    return;
  }

  drawStudentSprite(
    ctx,
    rahul,
    {
      shirtMain: C.coral,
      shirtHi: C.coralLight,
      shirtShade: C.coralDark,
      pantsMain: '#2d3b38',
      pantsHi: '#425954',
      hairMain: '#261a18',
      hairHi: '#4a332d',
      skin: '#e6b085',
      worried: state.emergencyStatus === 'active',
    },
    state.elapsed
  );
  drawNpcBadge(ctx, rahul, '#ffd4a3');
}

function drawFriend(ctx, state) {
  const friend = state.friend;
  if (!friend) return;

  drawStudentSprite(ctx, friend, friend.colors, state.elapsed);
  drawNpcBadge(ctx, friend, '#b8f2bf');
}

function drawActiveActionBar(ctx, state) {
  const action = state.currentAction;
  if (!action || action.phase !== 'active') return;

  const progress = Math.max(0, Math.min(1, action.timer / action.duration));
  const label = action.label;
  let cx = state.player.x + state.player.width / 2;
  let cy = state.player.y - 48;

  if (action.type === 'sleep') {
    cx = 91;
    cy = 58;
  } else if (action.type === 'cook_maggi' || action.type === 'cook_chai') {
    cx = 115;
    cy = 292;
  } else if (action.type === 'eat_maggi' || action.type === 'eat_chai') {
    cx = state.player.x + state.player.width / 2;
    cy = state.player.y - 48;
  } else if (action.type === 'study') {
    cx = 486;
    cy = 48;
  }

  const bw = action.type === 'study' ? 148 : 118;
  const bh = action.type === 'study' ? 36 : 26;
  const bx = Math.max(8, Math.min(WORLD_WIDTH - bw - 8, Math.round(cx - bw / 2)));
  const by = Math.max(6, Math.round(cy));

  ctx.save();
  px(ctx, bx + 2, by + 2, bw, bh, 'rgba(18,10,12,0.58)');
  box(ctx, bx, by, bw, bh, '#2a1c1e', C.amberLight);

  ctx.fillStyle = '#fff5e3';
  ctx.font = 'bold 9px "Cascadia Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, bx + bw / 2, by + 11);

  px(ctx, bx + 8, by + 15, bw - 16, 6, '#140c0d');
  const eff = action.studyOutcome?.efficiency ?? 1;
  const fillCol =
    action.type === 'study'
      ? (eff >= 0.7 ? '#73d96b' : eff >= 0.45 ? '#f5b93b' : '#ff7b61')
      : action.type === 'sleep'
        ? '#f5b93b'
        : action.type.startsWith('cook')
          ? '#ff8b42'
          : '#66c2f5';
  px(ctx, bx + 9, by + 16, Math.round((bw - 18) * progress), 4, fillCol);

  if (action.type === 'study') {
    // Second bar: overall live Assignment Completion!
    const totalPct = Math.round(state.stats.productivity);
    ctx.fillStyle = '#dfe9c8';
    ctx.fillText(`ASSIGNMENT ${totalPct}%`, bx + bw / 2, by + 31);
  }
  ctx.restore();
}

function drawInteractionHighlight(ctx, obj, state) {
  const { x, y, width, height } = obj.bounds;
  const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 6);

  ctx.save();
  ctx.strokeStyle = `rgba(255, 224, 118, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(Math.round(x - 2), Math.round(y - 2), Math.round(width + 4), Math.round(height + 4));
  ctx.restore();

  const label = obj.prompt;

  ctx.save();
  ctx.font = 'bold 11px "Cascadia Mono", Consolas, monospace';
  const tw = ctx.measureText(label).width;
  const bw = Math.ceil(tw + 14);
  const bh = 20;

  let bx = Math.round(x + width / 2 - bw / 2);
  bx = Math.max(8, Math.min(WORLD_WIDTH - bw - 8, bx));

  let by = obj.type === 'door'
    ? y - 34
    : y - bh - 8 + Math.round(Math.sin(state.elapsed * 5) * 2);

  if (by < 6) by = y + height + 6;

  px(ctx, bx + 2, by + 2, bw, bh, 'rgba(20,10,12,0.55)');
  box(ctx, bx, by, bw, bh, '#fff3d1', C.outline);

  ctx.fillStyle = C.outline;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + bw / 2, by + bh / 2 + 1);
  ctx.restore();
}

function drawPopups(ctx, popups) {
  if (!popups.length) return;
  ctx.save();
  ctx.font = 'bold 12px "Cascadia Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < popups.length; i += 1) {
    const p = popups[i];
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    ctx.fillStyle = '#1d110e';
    ctx.fillText(p.text, x + 1, y + 1);
    ctx.fillText(p.text, x - 1, y + 1);
    ctx.fillText(p.text, x, y + 2);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x, y);
  }
  ctx.restore();
}

function drawDustMotes(ctx, elapsed) {
  for (let i = 0; i < 14; i += 1) {
    const bx = ((i * 47 + 68) % 520) + 54;
    const by = ((i * 41 + 88) % 280) + 78;
    const x = bx + Math.sin(elapsed * 0.65 + i * 1.9) * 10;
    const y = by + Math.cos(elapsed * 0.5 + i * 1.3) * 8;
    const a = 0.14 + 0.18 * Math.sin(elapsed * 2 + i);
    ctx.fillStyle = `rgba(255, 240, 198, ${a})`;
    ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
}

export function createPixelRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;

  const windowObj = ROOM_OBJECTS.find((o) => o.type === 'window');
  const doorObj = ROOM_OBJECTS.find((o) => o.type === 'door');
  const floorObjects = ROOM_OBJECTS.filter((o) => o.type !== 'window' && o.type !== 'door');

  return function render(state) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    drawRoomShell(ctx, state);
    if (windowObj) drawWindow(ctx, windowObj, state.elapsed, state.remainingTime);
    if (doorObj) drawDoor(ctx, doorObj);

    drawFloorProps(ctx);
    if (windowObj) drawWindowLightShaft(ctx, windowObj, state.remainingTime);

    const drawList = floorObjects.map((obj) => {
      const pulse = state.activeEffect && state.activeEffect.objectId === obj.id;
      return {
        sortY: obj.sortY,
        draw: () => {
          switch (obj.type) {
            case 'bed':
              drawBed(ctx, obj, {
                quiltMain: C.coral,
                quiltDark: C.coralDark,
                quiltStripeA: C.amber,
                quiltStripeB: C.coralLight,
                occState:
                  state.currentAction?.type === 'sleep' && state.currentAction.phase === 'active'
                    ? 'sleeping'
                    : null,
                elapsed: state.elapsed,
                skin: '#f2c199',
                hairMain: '#3a241f',
                hairHi: '#634139',
                shirtMain: C.amber,
                tag: 'YOU',
              });
              break;
            case 'rahul_bed':
              drawBed(ctx, obj, {
                quiltMain: C.teal,
                quiltDark: C.tealDark,
                quiltStripeA: '#70b8c9',
                quiltStripeB: C.tealLight,
                occState:
                  state.roommate?.mode === 'sleeping'
                    ? 'sleeping'
                    : state.roommate?.mode === 'on_phone_bed'
                      ? 'on_phone_bed'
                      : null,
                elapsed: state.elapsed,
                skin: '#e6b085',
                hairMain: '#261a18',
                hairHi: '#4a332d',
                shirtMain: C.coral,
                tag: 'RAHUL',
              });
              break;
            case 'phone': drawPhoneStand(ctx, obj, state); break;
            case 'food_table': drawFoodTable(ctx, obj, state); break;
            case 'study_table': drawStudyTable(ctx, obj, state, pulse); break;
            case 'chair': drawChair(ctx, obj); break;
            case 'dustbin': drawDustbin(ctx, obj); break;
            case 'cupboard': drawCupboard(ctx, obj); break;
            case 'backpack': drawBackpack(ctx, obj); break;
            default: break;
          }
        },
      };
    });

    if (state.roommate) {
      drawList.push({
        sortY: state.roommate.y + state.roommate.height,
        draw: () => drawRahul(ctx, state),
      });
    }

    if (state.friend) {
      drawList.push({
        sortY: state.friend.y + state.friend.height,
        draw: () => drawFriend(ctx, state),
      });
    }

    drawList.push({
      sortY: state.currentAction?.type === 'study' && state.currentAction?.phase === 'active'
        ? 188 // Drawn cleanly in front of chair back while seated!
        : state.player.y + state.player.height,
      draw: () => drawPlayer(ctx, state),
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawList.length; i += 1) {
      drawList[i].draw();
    }

    drawDustMotes(ctx, state.elapsed);
    drawActiveActionBar(ctx, state);

    if (state.phase === 'playing' && !state.currentAction && state.nearbyObject) {
      drawInteractionHighlight(ctx, state.nearbyObject, state);
    }

    drawPopups(ctx, state.popups);

    if (state.screenTint > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.screenTint * 0.42;
      ctx.fillStyle = state.screenTintColor;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.restore();
    }

    const vignette = ctx.createRadialGradient(
      WORLD_WIDTH / 2,
      WORLD_HEIGHT / 2,
      WORLD_WIDTH * 0.3,
      WORLD_WIDTH / 2,
      WORLD_HEIGHT / 2,
      WORLD_WIDTH * 0.64
    );
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(18, 10, 12, 0.34)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  };
}
