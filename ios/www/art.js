/* 像素场景生成器：每张卡的地景都由人物编号确定性生成 */
(function () {
  const W = 96, H = 54;

  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const TIMES = {
    dawn: { sky: ['#39375f', '#6c5279', '#a9697f', '#d98a76', '#f2c095'], sun: '#ffd9a0', sunGlow: '#f7b47a', far: '#5a4a6b', far2: '#7b6484', light: '#ffe6bd' },
    day: { sky: ['#4d9cc8', '#6fb6d8', '#93cfe3', '#bce2ea', '#e6f4f0'], sun: '#fff6cf', sunGlow: '#ffe9a8', far: '#7e9cab', far2: '#9db6bf', light: '#ffffff' },
    dusk: { sky: ['#241f45', '#4d2f60', '#8b4560', '#c9664f', '#eda763'], sun: '#ffd08a', sunGlow: '#f08a55', far: '#43304f', far2: '#61405f', light: '#ffd9a0' },
    night: { sky: ['#050814', '#0b1026', '#141d3c', '#202c54', '#35416e'], sun: '#e8eeff', sunGlow: '#9fb2e8', far: '#10162b', far2: '#1b2440', light: '#dce6ff' },
    overcast: { sky: ['#5d6a76', '#74818c', '#8d99a2', '#aab4ba', '#c9d0d4'], sun: '#e9efeb', sunGlow: '#c8d2d2', far: '#65717a', far2: '#7d8991', light: '#eef3f0' }
  };

  const GROUND = {
    grass: { base: '#6f9f4a', dark: '#567f3a', light: '#8ab55f', deep: '#44662f' },
    dry: { base: '#b3a05f', dark: '#94833f', light: '#cbb877', deep: '#7a6b34' },
    sand: { base: '#e0be7b', dark: '#c5a161', light: '#f0d79b', deep: '#a8874d' },
    snow: { base: '#e3ecf2', dark: '#c6d5df', light: '#f8fcff', deep: '#a9bccb' },
    rock: { base: '#8b8577', dark: '#6f6a5c', light: '#a5a092', deep: '#58544a' },
    jungle: { base: '#41693b', dark: '#2e4f2b', light: '#588747', deep: '#223c22' },
    city: { base: '#8a8985', dark: '#6c6b68', light: '#a2a19b', deep: '#565552' },
    asphalt: { base: '#585a60', dark: '#46484e', light: '#6c6e75', deep: '#3a3c41' },
    steppe: { base: '#98a25c', dark: '#7d8748', light: '#b4bd75', deep: '#677036' }
  };
  const SKIN = ['#e6b58a', '#d9a276', '#c48c62', '#a9714c', '#8a5838', '#6d4429', '#f0c9a3'];
  const HAIR = ['#241a16', '#3a251b', '#4d3020', '#6b4526', '#151012', '#8a6a45', '#b08a5a'];
  const CLOTH = ['#9c4b3d', '#3e5c7a', '#6c7a4a', '#8a6b3a', '#5a4a6e', '#a8845a', '#4f6d63', '#7a3f4a', '#2f3b52', '#b5754a', '#8d8a6a'];
  const PANTS = ['#3b3229', '#2f3a46', '#4a3d2c', '#52505a', '#5c4a35', '#2d2a33'];

  function ctxOf(canvas) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  function px(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, 1, 1); }
  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function hline(ctx, x, y, w, c) { rect(ctx, x, y, w, 1, c); }
  function vline(ctx, x, y, h, c) { rect(ctx, x, y, 1, h, c); }
  function ell(ctx, cx, cy, rx, ry, c) {
    for (let y = -ry; y <= ry; y++) {
      const k = 1 - (y * y) / (ry * ry + 0.001);
      if (k <= 0) continue;
      const dx = Math.floor(rx * Math.sqrt(k));
      hline(ctx, cx - dx, cy + y, dx * 2 + 1, c);
    }
  }
  function line(ctx, x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let i = 0; i < 400; i++) {
      px(ctx, x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function dither(ctx, y, w, a, b, r) {
    for (let x = 0; x < w; x++) if (((x + y) & 1) === 0 && r() < 0.7) px(ctx, x, y, b);
  }

  function sky(ctx, pal, r) {
    const bands = pal.sky.length, top = 0, bottom = Math.round(H * 0.72);
    for (let i = 0; i < bands; i++) {
      const y0 = Math.round(top + (bottom - top) * i / bands);
      const y1 = Math.round(top + (bottom - top) * (i + 1) / bands);
      rect(ctx, 0, y0, W, y1 - y0, pal.sky[i]);
      if (i < bands - 1) dither(ctx, y1 - 1, W, pal.sky[i], pal.sky[i + 1], r);
    }
  }

  function stars(ctx, r, n, ymax) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(r() * W), y = Math.floor(r() * ymax);
      const c = r() < 0.25 ? '#ffe9b0' : r() < 0.5 ? '#cfd9ff' : '#ffffff';
      px(ctx, x, y, c);
      if (r() < 0.12) { px(ctx, x - 1, y, '#ffffff88'); px(ctx, x + 1, y, '#ffffff88'); px(ctx, x, y - 1, '#ffffff88'); }
    }
  }

  function sun(ctx, x, y, rad, pal, r) {
    ctx.globalAlpha = 0.10;
    ell(ctx, x, y, rad + 8, rad + 7, pal.sunGlow);
    ctx.globalAlpha = 0.18;
    ell(ctx, x, y, rad + 4, rad + 4, pal.sunGlow);
    ctx.globalAlpha = 1;
    ell(ctx, x, y, rad, rad, pal.sun);
    if (rad > 4) { ctx.globalAlpha = 0.5; ell(ctx, x - 1, y - 1, rad - 2, rad - 2, '#ffffff'); ctx.globalAlpha = 1; }
  }

  function moon(ctx, x, y, rad, pal) {
    ell(ctx, x, y, rad + 2, rad + 2, pal.sunGlow);
    ell(ctx, x, y, rad, rad, pal.sun);
    ell(ctx, x + 3, y - 2, rad - 1, rad - 1, pal.sky[0]);
  }

  function clouds(ctx, r, pal, n) {
    for (let i = 0; i < n; i++) {
      const x = 8 + r() * (W - 30), y = 6 + r() * 18, w = 10 + Math.floor(r() * 16);
      ell(ctx, x, y, w * 0.5, 2, pal.light);
      ell(ctx, x - w * 0.22, y - 2, w * 0.28, 2, pal.light);
      ell(ctx, x + w * 0.2, y - 1, w * 0.24, 1.6, pal.light);
      hline(ctx, x - w * 0.5, y + 2, w, pal.sky[Math.min(pal.sky.length - 1, 2)]);
    }
  }

  function ridge(ctx, baseY, amp, color, r, step) {
    step = step || 11;
    let y = baseY - amp * (0.35 + r() * 0.5);
    let prevY = y, nextX = 0;
    const pts = [];
    for (let x = 0; x <= W + step; x += step) pts.push({ x, y: baseY - amp * (0.15 + r() * 0.85) });
    for (let x = 0; x < W; x++) {
      while (nextX < pts.length - 2 && pts[nextX + 1].x <= x) nextX++;
      const a = pts[nextX], b = pts[nextX + 1];
      const t = (x - a.x) / Math.max(1, b.x - a.x);
      const yy = Math.round(a.y + (b.y - a.y) * t);
      hline(ctx, x, yy, 1, color);
      rect(ctx, x, yy, 1, baseY - yy, color);
    }
    return pts;
  }

  function noiseGround(ctx, y0, g, r, dense) {
    rect(ctx, 0, y0, W, H - y0, g.base);
    const layers = 5;
    for (let i = 0; i < layers; i++) {
      const y = y0 + Math.round((H - y0) * (i / layers));
      for (let x = 0; x < W; x++) {
        if (r() < (dense || 0.16)) px(ctx, x, y + Math.floor(r() * 2), g.dark);
        if (r() < 0.08) px(ctx, x, y + Math.floor(r() * 3), g.light);
      }
    }
  }

  function grassTufts(ctx, y0, g, r, n) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(r() * W), y = y0 + Math.floor(r() * (H - y0 - 2));
      const c = r() < 0.5 ? g.light : g.deep;
      px(ctx, x, y, c); px(ctx, x, y - 1, c);
      if (r() < 0.5) px(ctx, x + 1, y - 1, c);
    }
  }

  function field(ctx, y0, g, r) {
    noiseGround(ctx, y0, g, r, 0.1);
    const rows = 7;
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1);
      const y = Math.round(y0 + Math.pow(t, 1.5) * (H - y0 - 1));
      const c = i % 2 ? g.dark : g.light;
      for (let x = Math.round((1 - t) * 8); x < W - Math.round((1 - t) * 8); x += 2 + Math.round((1 - t) * 3)) {
        px(ctx, x, y, c);
        if (t > 0.55) px(ctx, x + 1, y, c);
      }
    }
  }

  function path(ctx, y0, r, c) {
    for (let y = y0; y < H; y++) {
      const t = (y - y0) / (H - y0);
      const w = 2 + t * 12;
      const x = Math.round(52 + Math.sin(t * 2.2) * 8 - w / 2);
      hline(ctx, x, y, w, c);
      if (r() < 0.3) px(ctx, x + Math.floor(r() * w), y, '#00000022');
    }
  }

  function cottage(ctx, x, base, r, opt) {
    opt = opt || {};
    const wall = opt.wall || '#d9c9a6', roof = opt.roof || '#8b5539', dark = opt.dark || '#6e4029';
    const w = 12, h = 6;
    rect(ctx, x, base - h, w, h, wall);
    rect(ctx, x, base - 1, w, 1, '#00000033');
    for (let i = 0; i < 4; i++) {
      const yy = base - h - i;
      const half = Math.round((w + 5) / 2) - i;
      hline(ctx, x + 6 - half, yy, half * 2, roof);
    }
    hline(ctx, x + 5, base - h - 4, w + 2, dark);
    rect(ctx, x + 8, base - 3, 2, 3, dark);
    rect(ctx, x + 2, base - 4, 2, 2, '#5b4a33');
    px(ctx, x + 2, base - 4, '#f2d48a');
    if (r() < 0.6) {
      rect(ctx, x + w - 3, base - h - 7, 2, 4, '#9c8a72');
      px(ctx, x + 1 + w - 3, base - h - 9, '#ffffff55');
    }
  }

  function hut(ctx, x, base, r) {
    rect(ctx, x, base - 4, 9, 4, '#b8945e');
    for (let i = 0; i < 4; i++) hline(ctx, x - 1 + i, base - 6 - i, 11 - i * 2, i < 2 ? '#8a6a3a' : '#a9824a');
    rect(ctx, x + 3, base - 3, 2, 3, '#5a4327');
  }

  function yurt(ctx, x, base, r) {
    ell(ctx, x, base - 3, 7, 3, '#e6dcc2');
    rect(ctx, x - 7, base - 3, 15, 3, '#e6dcc2');
    for (let i = 0; i < 3; i++) hline(ctx, x - 6 + i, base - 6 - i, 13 - i * 2, '#c9bda0');
    rect(ctx, x - 1, base - 4, 3, 4, '#6b4f30');
    hline(ctx, x - 7, base, 15, '#00000022');
  }

  function pyramid(ctx, x, base, h, c1, c2) {
    for (let i = 0; i < h; i++) {
      const half = Math.round((h - i) * (0.9 + i * 0.03));
      hline(ctx, x - half, base - i, half * 2, i % 3 === 0 ? c2 : c1);
      hline(ctx, x + Math.round(half * 0.15), base - i, Math.round(half * 0.85), '#00000018');
    }
    hline(ctx, x - h, base - h + 1, h * 2, c2);
  }

  function ziggurat(ctx, x, base, c1, c2) {
    let w = 20, h = 3;
    for (let i = 0; i < 3; i++) {
      rect(ctx, x - w / 2, base - (i + 1) * h, w, h, i % 2 ? c1 : c2);
      hline(ctx, x - w / 2, base - (i + 1) * h, w, '#00000022');
      w -= 5;
    }
    rect(ctx, x - 1, base - 11, 3, 3, c1);
  }

  function temple(ctx, x, base, r) {
    const w = 18;
    rect(ctx, x - w / 2, base - 1, w, 1, '#c9bfa8');
    for (let i = 0; i < 2; i++) hline(ctx, x - w / 2 + i, base - 2 - i, w - i * 2, '#e0d6bd');
    for (let i = 0; i < 4; i++) vline(ctx, x - w / 2 + 2 + i * 4, base - 9, 7, '#e6dcc4');
    rect(ctx, x - w / 2 - 1, base - 10, w + 2, 1, '#d6cbb0');
    for (let i = 0; i < 2; i++) hline(ctx, x - w / 2 + 1 + i, base - 11 - i, w - 2 - i * 2, '#e6dcc4');
    hline(ctx, x - 3, base - 13, 6, '#cfc3a6');
  }

  function pagoda(ctx, x, base, r) {
    for (let i = 0; i < 3; i++) {
      const w = 12 - i * 2, y = base - 4 - i * 4;
      rect(ctx, x - w / 2, y, w, 3, '#c8a978');
      for (let k = 0; k < 2; k++) hline(ctx, x - w / 2 - 1 + k, y - 1 - k, w + 2 - k * 2, '#6d4a33');
    }
    vline(ctx, x, base - 17, 3, '#6d4a33');
  }

  function church(ctx, x, base) {
    rect(ctx, x - 6, base - 7, 12, 7, '#ddd3bd');
    for (let i = 0; i < 4; i++) hline(ctx, x - 7 + i, base - 8 - i, 14 - i * 2, '#8a5f4a');
    rect(ctx, x + 3, base - 14, 4, 7, '#e6dcc6');
    for (let i = 0; i < 4; i++) hline(ctx, x + 4 - i, base - 15 - i, 2 + i * 2, '#8a5f4a');
    vline(ctx, x + 5, base - 20, 3, '#6b4a35');
    hline(ctx, x + 3, base - 19, 5, '#6b4a35');
  }

  function factory(ctx, x, base, r, pal) {
    rect(ctx, x - 9, base - 8, 18, 8, '#7a6a5c');
    rect(ctx, x - 9, base - 9, 18, 1, '#5c4f44');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) px(ctx, x - 7 + i * 3, base - 6 + j * 2, '#3f3730');
    rect(ctx, x - 7, base - 15, 3, 7, '#6b5c4e');
    rect(ctx, x + 3, base - 18, 3, 10, '#6b5c4e');
    for (let i = 0; i < 4; i++) {
      px(ctx, x - 6, base - 19 - i, '#c9c6c2'); px(ctx, x - 5, base - 19 - i, '#b8b5b1');
      px(ctx, x + 4, base - 22 - i, '#c9c6c2'); px(ctx, x + 5, base - 22 - i, '#b8b5b1');
    }
    for (let i = 0; i < 3; i++) {
      ell(ctx, x - 5 + Math.round(r() * 2), base - 23 - i * 2, 3 + i, 2, '#d4d1cc');
      ell(ctx, x + 4 + Math.round(r() * 2), base - 26 - i * 2, 3 + i, 2, '#d4d1cc');
    }
  }

  function tower(ctx, x, base, w, h, c, lit, r) {
    rect(ctx, x - w / 2, base - h, w, h, c);
    for (let yy = base - h + 2; yy < base - 1; yy += 3) {
      for (let xx = x - w / 2 + 1; xx < x + w / 2 - 1; xx += 2) {
        if (r() < 0.55) px(ctx, xx, yy, lit);
      }
    }
  }

  function treeBroad(ctx, x, base, r, dark) {
    const h = 6 + Math.floor(r() * 4);
    rect(ctx, x, base - h, 1, h, '#5a4028');
    ell(ctx, x, base - h - 2, 4, 3, dark || '#3f6b34');
    ell(ctx, x - 2, base - h - 3, 3, 3, '#4a7b3c');
    ell(ctx, x + 2, base - h - 4, 3, 2.6, '#548a44');
    px(ctx, x + 1, base - h - 6, '#6a9c53');
  }

  function treePine(ctx, x, base, r, snow) {
    const h = 8 + Math.floor(r() * 4);
    rect(ctx, x, base - 5, 1, 5, '#4a3423');
    for (let i = 0; i < 5; i++) {
      const y = base - 3 - Math.round(i * (h - 3) / 5);
      const half = Math.max(1, Math.round((5 - i) * 0.9));
      hline(ctx, x - half, y, half * 2 + 1, i % 2 ? '#2f5636' : '#3a6540');
      if (snow && i % 2 === 0) px(ctx, x - half + 1, y, '#eef4f7');
    }
    px(ctx, x, base - h, '#3a6540');
  }

  function palm(ctx, x, base, h, r) {
    for (let i = 0; i < h; i++) {
      const xx = x + Math.round(Math.sin(i / h * 1.6) * 2);
      px(ctx, xx, base - i, '#6b4a2a');
    }
    const tx = x + Math.round(Math.sin(1.6) * 2), ty = base - h;
    const fr = [[-6, -1], [-5, -3], [-2, -5], [2, -5], [5, -3], [6, -1], [4, 1], [-4, 1]];
    for (const [dx, dy] of fr) {
      line(ctx, tx, ty, tx + dx, ty + dy, '#3f7a3a');
      line(ctx, tx, ty + 1, tx + dx, ty + dy + 1, '#4f8f45');
    }
    px(ctx, tx, ty, '#356b31');
  }

  function acacia(ctx, x, base, r) {
    const h = 8 + Math.floor(r() * 3);
    vline(ctx, x, base - h, h, '#5b4228');
    line(ctx, x, base - h + 2, x - 3, base - h, '#5b4228');
    line(ctx, x, base - h + 1, x + 4, base - h - 1, '#5b4228');
    ell(ctx, x, base - h - 2, 8, 2, '#4e6b33');
    ell(ctx, x, base - h - 3, 6, 2, '#5d7c3b');
  }

  function cactus(ctx, x, base) {
    const h = 5 + Math.floor(Math.random() * 0);
    rect(ctx, x, base - h, 2, h, '#3f7a45');
    rect(ctx, x - 3, base - h + 2, 2, 2, '#3f7a45');
    vline(ctx, x - 3, base - h + 2, 1, '#356b3b');
    rect(ctx, x + 2, base - h + 1, 2, 3, '#3f7a45');
  }

  function fence(ctx, y, r) {
    for (let x = 6; x < W - 4; x += 4) vline(ctx, x, y - 3, 4, '#7a6242');
    hline(ctx, 6, y - 2, W - 12, '#8a7048');
  }

  function boat(ctx, x, y, r) {
    hline(ctx, x - 4, y, 9, '#6b4a2e');
    hline(ctx, x - 3, y + 1, 7, '#573b25');
    vline(ctx, x, y - 6, 6, '#4a3423');
    for (let i = 1; i < 5; i++) line(ctx, x, y - 6, x + 3, y - 6 + i, '#e8e2d2');
    line(ctx, x, y - 6, x - 2, y - 1, '#d8d0be');
  }

  function horse(ctx, x, base, c) {
    rect(ctx, x, base - 3, 4, 2, c);
    rect(ctx, x + 3, base - 4, 1, 2, c);
    px(ctx, x + 4, base - 5, c);
    vline(ctx, x, base - 1, 1, c); vline(ctx, x + 3, base - 1, 1, c);
  }

  function bird(ctx, x, y) {
    px(ctx, x, y, '#3a3a3a'); px(ctx, x + 1, y - 1, '#3a3a3a'); px(ctx, x + 2, y, '#3a3a3a');
  }

  function person(ctx, x, base, r, gender, opt) {
    opt = opt || {};
    const skin = opt.skin || SKIN[Math.floor(r() * SKIN.length)];
    const hair = opt.hair || HAIR[Math.floor(r() * HAIR.length)];
    const cloth = opt.cloth || CLOTH[Math.floor(r() * CLOTH.length)];
    const pants = opt.pants || ['#5a6270', '#6b5b4a', '#4f5a4a', '#7a6a55', '#3f4652', '#8a7a62'][Math.floor(r() * 6)];
    rect(ctx, x - 2, base, 5, 1, '#00000038');
    if (gender === 'f' && r() < 0.45) {
      rect(ctx, x - 2, base - 4, 5, 4, pants);
      rect(ctx, x - 3, base - 4, 7, 1, pants);
      px(ctx, x - 1, base - 1, '#2b241f'); px(ctx, x + 1, base - 1, '#2b241f');
    } else {
      rect(ctx, x - 2, base - 3, 2, 3, pants);
      rect(ctx, x + 1, base - 3, 2, 3, pants);
      hline(ctx, x - 2, base - 1, 2, '#2b241f');
      hline(ctx, x + 1, base - 1, 2, '#2b241f');
    }
    rect(ctx, x - 2, base - 8, 5, 5, cloth);
    hline(ctx, x - 1, base - 8, 3, '#ffffff22');
    vline(ctx, x - 3, base - 7, 4, cloth);
    vline(ctx, x + 3, base - 7, 4, cloth);
    px(ctx, x - 3, base - 3, skin);
    px(ctx, x + 3, base - 3, skin);
    rect(ctx, x - 1, base - 11, 3, 3, skin);
    hline(ctx, x - 2, base - 12, 4, hair);
    vline(ctx, x - 2, base - 11, 2, hair);
    vline(ctx, x + 2, base - 11, 2, hair);
    px(ctx, x + 1, base - 10, '#2a1f1a');
    if (r() < 0.4) { px(ctx, x - 2, base - 5, skin); }
  }

  function reeds(ctx, y, r) {
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(r() * W), h = 3 + Math.floor(r() * 5);
      vline(ctx, x, y - h, h, '#6f7f3f');
      px(ctx, x, y - h - 1, '#8a7a3a');
    }
  }

  /* ---------------- 场景 ---------------- */
  function sceneFarm(ctx, p, pal, g, r) {
    ridge(ctx, 34, 12, pal.far2, r);
    ridge(ctx, 37, 7, pal.far, r);
    // 远景村落
    cottage(ctx, 12, 37, r, { wall: '#d3c3a2', roof: '#7d4d34' });
    cottage(ctx, 72, 36, r, { wall: '#cfbf9e', roof: '#8a5a3c' });
    treeBroad(ctx, 30, 37, r, '#3b6330');
    treeBroad(ctx, 88, 36, r, '#356030');
    noiseGround(ctx, 38, g, r, 0.12);
    field(ctx, 42, g, r);
    fence(ctx, 44, r);
    // 田埂
    for (let i = 0; i < 3; i++) hline(ctx, 0, 45 + i * 3, W, '#00000014');
    person(ctx, 60, 50, r, p.gender);
    grassTufts(ctx, 41, g, r, 26);
  }

  function sceneMountain(ctx, p, pal, g, r) {
    const farPts = ridge(ctx, 36, 26, pal.far2, r, 16);
    // 雪线
    for (const pt of farPts) {
      if (pt.y < 21) {
        for (let k = 0; k < 3; k++) {
          const yy = Math.round(pt.y + k);
          const half = Math.max(1, 3 - k);
          hline(ctx, pt.x - half, yy, half * 2, k === 0 ? '#ffffff' : '#e8eef2');
        }
      }
    }
    ridge(ctx, 40, 15, pal.far, r, 13);
    ridge(ctx, 42, 9, g.dark, r, 9);
    rect(ctx, 0, 43, W, H - 43, g.base);
    for (let i = 0; i < 44; i++) px(ctx, r() * W, 44 + r() * 9, r() < 0.5 ? g.dark : g.light);
    treePine(ctx, 8, 44, r, false);
    treePine(ctx, 16, 43, r, false);
    treePine(ctx, 22, 45, r, false);
    treePine(ctx, 82, 44, r, false);
    treePine(ctx, 90, 45, r, false);
    path(ctx, 42, r, '#8d7a5c');
    person(ctx, 52, 51, r, p.gender);
    grassTufts(ctx, 44, g, r, 18);
  }

  function sceneCoast(ctx, p, pal, g, r) {
    const seaY = 34;
    ridge(ctx, seaY, 6, pal.far2, r);
    rect(ctx, 0, seaY, W, 9, '#3f6f86');
    for (let y = seaY + 1; y < seaY + 9; y++) {
      for (let x = 0; x < W; x++) if (r() < 0.2) px(ctx, x, y, '#5f93a6');
      if (y % 3 === 0) { for (let x = (y * 7) % 9; x < W; x += 11) hline(ctx, x, y, 2, '#cfe6ea'); }
    }
    boat(ctx, 64, seaY + 5, r);
    hline(ctx, 0, seaY + 9, W, '#d8c79c');
    rect(ctx, 0, seaY + 10, W, H - seaY - 10, '#e0c98f');
    for (let i = 0; i < 26; i++) px(ctx, r() * W, seaY + 11 + r() * 8, '#c9ae72');
    palm(ctx, 12, seaY + 16, 10 + Math.floor(r() * 3), r);
    palm(ctx, 22, seaY + 18, 8, r);
    person(ctx, 56, 49, r, p.gender);
    for (let i = 0; i < 4; i++) hline(ctx, 0, seaY + 12 + i * 4, W, '#00000010');
  }

  function sceneDesert(ctx, p, pal, g, r) {
    dune(ctx, 36, 4, '#e3c07c', r);
    dune(ctx, 41, 3, '#d3ae6b', r);
    if (p.culture === 'americas') {
      ziggurat(ctx, 24, 42, '#c9a86a', '#e0c48c');
    } else if (p.year < 500 && p.culture === 'islamic') {
      pyramid(ctx, 24, 41, 13, '#d9b878', '#efd49a');
      pyramid(ctx, 40, 41, 9, '#d2b071', '#e8cb90');
    } else if (p.year > 600) {
      // 宣礼塔与穹顶
      rect(ctx, 70, 30, 2, 13, '#e6dcc4');
      ell(ctx, 71, 29, 2, 2, '#e6dcc4');
      rect(ctx, 74, 35, 10, 8, '#e0d3b4');
      ell(ctx, 79, 34, 5, 3, '#e6dcc4');
      hline(ctx, 74, 40, 10, '#c9b68d');
    } else {
      pyramid(ctx, 70, 42, 11, '#d9b878', '#efd49a');
    }
    person(ctx, 50, 50, r, p.gender);
    cactus(ctx, 86, 47);
    palm(ctx, 8, 44, 7, r);
    for (let i = 0; i < 18; i++) px(ctx, r() * W, 44 + r() * 9, '#c18f47');
  }

  function dune(ctx, baseY, amp, c, r) {
    for (let x = 0; x < W; x++) {
      const y = Math.round(baseY - Math.sin(x / 14 + r() * 0.2) * amp - Math.sin(x / 31) * 2);
      hline(ctx, x, y, 1, c);
      rect(ctx, x, y, 1, H - y, c);
    }
  }

  function sceneCity(ctx, p, pal, g, r) {
    // 远景天际线：被空气稀释
    for (let x = -6; x < W + 6; x += 5 + Math.floor(r() * 6)) {
      const h = 10 + Math.floor(r() * 16), w = 4 + Math.floor(r() * 4);
      rect(ctx, x, 42 - h, w, h, '#a8b7bf');
      rect(ctx, x, 42 - h, 1, h, '#bccad0');
      if (h > 18) vline(ctx, x + Math.floor(w / 2), 42 - h - 3, 3, '#a8b7bf');
    }
    // 中景
    for (let x = -8; x < W + 8; x += 8 + Math.floor(r() * 7)) {
      const h = 14 + Math.floor(r() * 18), w = 6 + Math.floor(r() * 5);
      const c = ['#7f8794', '#8b8b93', '#737b88', '#948d92'][Math.floor(r() * 4)];
      rect(ctx, x, 44 - h, w, h, c);
      rect(ctx, x, 44 - h, w, 1, '#ffffff30');
      for (let yy = 44 - h + 3; yy < 42; yy += 3) {
        for (let xx = x + 1; xx < x + w - 1; xx += 2) {
          if (r() < 0.5) px(ctx, xx, yy, r() < 0.25 ? '#ffe3a0' : '#c3ccd2');
        }
      }
    }
    // 近景楼体，留出中间的街景
    const near = [[2, 26, 12], [17, 18, 11], [70, 21, 12], [84, 30, 12]];
    for (const [x, h, w] of near) {
      const c = ['#6f6a70', '#7d7375', '#6a7078'][Math.floor(r() * 3)];
      rect(ctx, x, 46 - h, w, h, c);
      rect(ctx, x, 46 - h, w, 2, '#8e858a');
      for (let yy = 46 - h + 4; yy < 45; yy += 3) {
        for (let xx = x + 1; xx < x + w - 2; xx += 3) {
          const on = r() < 0.3;
          rect(ctx, xx, yy, 2, 1, on ? '#ffdb92' : '#4c4a52');
        }
      }
      // 一层店面
      rect(ctx, x, 40, w, 6, '#4a4148');
      rect(ctx, x + 1, 42, 4, 4, '#2f2b33');
      if (r() < 0.5) { hline(ctx, x, 41, w, '#d8a05a'); hline(ctx, x + 1, 42, w - 2, '#c9824a'); }
    }
    // 人行道与路面
    rect(ctx, 0, 46, W, 3, '#9c9a92');
    hline(ctx, 0, 46, W, '#b6b3a9');
    rect(ctx, 0, 49, W, H - 49, '#5c5e64');
    hline(ctx, 0, 49, W, '#484a50');
    // 斑马线
    for (let x = 40; x < 58; x += 5) rect(ctx, x, 50, 3, 4, '#d9d6c9');
    // 车辆
    const carX = 62 + Math.floor(r() * 20);
    rect(ctx, carX, 50, 11, 3, '#b4472f');
    rect(ctx, carX + 2, 49, 7, 1, '#c95a3c');
    rect(ctx, carX + 3, 49, 3, 1, '#9fc3d8');
    px(ctx, carX + 1, 53, '#2b2b2f'); px(ctx, carX + 9, 53, '#2b2b2f');
    px(ctx, carX + 11, 51, '#ffe6a8');
    // 路灯与树
    vline(ctx, 8, 36, 10, '#3f4148');
    hline(ctx, 8, 36, 4, '#3f4148');
    px(ctx, 11, 36, '#ffe3a0');
    treeBroad(ctx, 90, 46, r, '#46703f');
    rect(ctx, 88, 46, 5, 1, '#7a6a58');
    // 行人
    person(ctx, 34, 52, r, p.gender, { cloth: CLOTH[Math.floor(r() * CLOTH.length)] });
    // 天空中的鸟
    if (pal === TIMES.day || pal === TIMES.dawn) { bird(ctx, 62, 9); bird(ctx, 67, 12); }
  }

  function sceneIndustrial(ctx, p, pal, g, r) {
    ridge(ctx, 34, 5, pal.far2, r);
    factory(ctx, 26, 40, r, pal);
    rect(ctx, 60, 30, 20, 10, '#8a7663');
    for (let i = 0; i < 4; i++) rect(ctx, 61 + i * 5, 27, 3, 3, '#6b5a4a');
    for (let i = 0; i < 4; i++) {
      rect(ctx, 61 + i * 5, 33, 3, 5, '#5a4a3c');
      for (let j = 0; j < 2; j++) px(ctx, 62 + i * 5, 34 + j * 2, '#ffd98a');
    }
    rect(ctx, 0, 40, W, H - 40, g.base);
    hline(ctx, 0, 40, W, '#6d6d68');
    for (let x = 0; x < W; x += 6) hline(ctx, x, 47, 3, '#4c4c48');
    person(ctx, 50, 50, r, p.gender, { cloth: '#4a4a52' });
    for (let i = 0; i < 12; i++) px(ctx, r() * W, 43 + r() * 8, '#5d5d58');
    // 铁轨
    hline(ctx, 0, 51, W, '#4a4a48'); hline(ctx, 0, 53, W, '#4a4a48');
    for (let x = 0; x < W; x += 4) vline(ctx, x, 51, 3, '#5a5a56');
  }

  function sceneSteppe(ctx, p, pal, g, r) {
    ridge(ctx, 33, 6, pal.far2, r);
    dune(ctx, 38, 1.5, g.light, r);
    rect(ctx, 0, 38, W, H - 38, g.base);
    for (let i = 0; i < 40; i++) px(ctx, r() * W, 39 + r() * 14, r() < 0.5 ? g.dark : g.light);
    yurt(ctx, 26, 44, r);
    yurt(ctx, 74, 41, r);
    horse(ctx, 50, 46, '#5a4128');
    horse(ctx, 58, 47, '#7a5c3a');
    bird(ctx, 20, 12); bird(ctx, 26, 16); bird(ctx, 70, 9);
    person(ctx, 40, 51, r, p.gender);
    for (let i = 0; i < 14; i++) px(ctx, r() * W, 44 + r() * 9, g.deep);
  }

  function sceneSavanna(ctx, p, pal, g, r) {
    ridge(ctx, 34, 4, pal.far2, r);
    rect(ctx, 0, 36, W, H - 36, g.base);
    for (let i = 0; i < 60; i++) px(ctx, r() * W, 37 + r() * 16, r() < 0.5 ? g.dark : g.light);
    acacia(ctx, 20, 42, r);
    acacia(ctx, 84, 40, r);
    sun(ctx, 72, 16, 6, pal, r);
    for (let i = 0; i < 5; i++) { px(ctx, 34 + i * 3, 40, '#6b5a3a'); }
    person(ctx, 54, 50, r, p.gender);
    for (let i = 0; i < 16; i++) { const x = r() * W, y = 45 + r() * 8; vline(ctx, x, y, 2, '#7d8748'); }
  }

  function sceneJungle(ctx, p, pal, g, r) {
    ridge(ctx, 32, 12, '#2b4a2c', r, 14);
    rect(ctx, 0, 36, W, H - 36, g.base);
    // 三层树冠
    for (let layer = 0; layer < 3; layer++) {
      const c = ['#27452a', '#33572f', '#3f6836'][layer];
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 16 + Math.floor(r() * 6);
        const y = 8 + layer * 5 + Math.floor(r() * 4);
        ell(ctx, x, y, 9 - layer, 3, c);
        ell(ctx, x - 3, y - 2, 5, 2, c);
        ell(ctx, x + 4, y - 1, 4, 2, c);
      }
    }
    // 藤蔓
    for (let i = 0; i < 12; i++) {
      const x = 4 + Math.floor(r() * 88), y = 10 + Math.floor(r() * 18);
      vline(ctx, x, y, 4 + Math.floor(r() * 8), '#3f6b3a');
      px(ctx, x, y + 5, '#58874a');
    }
    // 遗迹
    ziggurat(ctx, 78, 45, '#6b7a55', '#7f8f66');
    for (let i = 0; i < 24; i++) px(ctx, r() * W, 42 + r() * 10, r() < 0.5 ? '#2e4f2b' : '#628f50');
    // 前景大叶
    for (let i = 0; i < 5; i++) {
      const x = i * 22 + Math.floor(r() * 8), y = 50 + Math.floor(r() * 3);
      line(ctx, x, y, x - 4, y - 4, '#2f5a30');
      line(ctx, x, y, x + 4, y - 3, '#2f5a30');
      line(ctx, x, y, x, y - 5, '#356836');
    }
    person(ctx, 40, 51, r, p.gender);
  }

  function sceneSnow(ctx, p, pal, g, r) {
    ridge(ctx, 33, 18, '#9fb4c4', r);
    ridge(ctx, 40, 8, '#c2d2de', r);
    rect(ctx, 0, 41, W, H - 41, g.base);
    for (let i = 0; i < 30; i++) px(ctx, r() * W, 42 + r() * 11, g.dark);
    treePine(ctx, 14, 44, r, true);
    treePine(ctx, 24, 42, r, true);
    treePine(ctx, 82, 45, r, true);
    hut(ctx, 56, 42, r);
    rect(ctx, 58, 33, 1, 4, '#b9b2a4');
    for (let i = 0; i < 3; i++) ell(ctx, 58 + (r() < 0.5 ? 0 : 1), 31 - i * 2, 2, 1.6, '#e8eef2');
    person(ctx, 42, 51, r, p.gender, { cloth: '#7a5a4a' });
    for (let i = 0; i < 24; i++) px(ctx, r() * W, r() * 34, '#ffffff88');
  }

  function sceneTown(ctx, p, pal, g, r) {
    ridge(ctx, 34, 8, pal.far2, r, 13);
    // 城墙（有时有）
    if (r() < 0.72) {
      rect(ctx, 0, 33, W, 6, '#a2957f');
      for (let x = 1; x < W; x += 6) rect(ctx, x, 31, 3, 2, '#a2957f');
      for (let x = 0; x < W; x += 2) if (r() < 0.25) px(ctx, x, 34 + r() * 4, '#8d8069');
      hline(ctx, 0, 39, W, '#82745d');
    }
    const side = r() < 0.5;
    const lmX = side ? 72 + Math.floor(r() * 10) : 8 + Math.floor(r() * 8);
    // 民居
    for (let i = 0; i < 5; i++) {
      let x = 2 + i * 19 + Math.floor(r() * 5);
      if (Math.abs(x - lmX) < 17) x += 19;
      if (x > 92) continue;
      const w = 8 + Math.floor(r() * 5), h = 6 + Math.floor(r() * 4), base = 46;
      const wall = ['#d9c8a5', '#cfbc98', '#e0d0ae', '#c9b795'][Math.floor(r() * 4)];
      rect(ctx, x, base - h, w, h, wall);
      for (let k = 0; k < 2; k++) rect(ctx, x, base - h + 3 + k * 4, w, 1, '#00000012');
      // 屋顶
      for (let k = 0; k < 4; k++) {
        const half = Math.round(w / 2) + 2 - k;
        rect(ctx, x + Math.round(w / 2) - half, base - h - k, half * 2, 1, k === 3 ? '#5f3a2a' : '#7a4a36');
      }
      rect(ctx, x + 2, base - 4, 2, 4, '#58402f');
      rect(ctx, x + w - 4, base - 5, 2, 2, '#463127');
      px(ctx, x + w - 4, base - 5, '#f0cf88');
      if (r() < 0.55) {
        rect(ctx, x + w - 3, base - h - 5, 2, 5, '#9a8a74');
        for (let k = 0; k < 3; k++) px(ctx, x + w - 3 + (k % 2), base - h - 7 - k, '#e9e4da');
      }
    }
    // 地标
    if (p.culture === 'china' || p.culture === 'japan' || p.culture === 'korea') {
      pagoda(ctx, lmX, 47, r);
    } else if (p.culture === 'islamic') {
      rect(ctx, lmX - 4, 37, 10, 10, '#e0d3b4');
      ell(ctx, lmX + 1, 36, 6, 3.4, '#e6dcc4');
      rect(ctx, lmX, 31, 2, 5, '#e6dcc4');
      ell(ctx, lmX + 1, 30, 2, 2, '#e6dcc4');
      rect(ctx, lmX - 12, 30, 1.6, 17, '#e6dcc4');
      ell(ctx, lmX - 11, 29, 1.6, 1.6, '#e6dcc4');
    } else if (p.culture === 'europe') {
      church(ctx, lmX, 47);
    } else if (p.culture === 'southasia') {
      for (let i = 0; i < 4; i++) {
        const w = 11 - i * 2;
        rect(ctx, lmX - w / 2, 47 - i * 3, w, 3, i % 2 ? '#d8b98a' : '#e2c79c');
      }
      hline(ctx, lmX - 5, 34, 10, '#b4713e');
    } else if (p.culture === 'americas') {
      ziggurat(ctx, lmX, 47, '#b9a075', '#d2bb8d');
    } else {
      pagoda(ctx, lmX, 47, r);
    }
    // 集市棚
    for (let i = 0; i < 2; i++) {
      const x = 26 + i * 30 + Math.floor(r() * 8);
      if (Math.abs(x - lmX) < 14) continue;
      vline(ctx, x, 43, 8, '#6b5138');
      vline(ctx, x + 7, 43, 8, '#6b5138');
      for (let k = 0; k < 8; k++) vline(ctx, x + k, 42, 1, k % 2 ? '#c4553f' : '#e6d8bd');
      hline(ctx, x, 42, 8, '#8a6a48');
      rect(ctx, x + 1, 45, 5, 2, '#8a6a48');
    }
    // 地面
    rect(ctx, 0, 46, W, H - 46, '#b9a98a');
    for (let i = 0; i < 46; i++) px(ctx, r() * W, 47 + r() * 7, r() < 0.5 ? '#a29173' : '#cbbd9e');
    hline(ctx, 0, 46, W, '#8f7d60');
    // 人影
    person(ctx, 44, 52, r, p.gender);
    if (r() < 0.7) person(ctx, 66, 49, r, r() < 0.5 ? 'f' : 'm', { cloth: '#6b5a48' });
    for (let i = 0; i < 3; i++) px(ctx, 30 + i, 24 - i * 2, '#ded8ca');
  }

  function sceneRiver(ctx, p, pal, g, r) {
    ridge(ctx, 31, 9, pal.far2, r);
    ridge(ctx, 35, 5, pal.far, r);
    rect(ctx, 0, 36, W, 8, '#6f9aa0');
    for (let y = 36; y < 44; y++) {
      if (y % 3 === 0) for (let x = (y * 5) % 11; x < W; x += 13) hline(ctx, x, y, 3, '#9dc0c2');
    }
    boat(ctx, 30, 41, r);
    rect(ctx, 0, 44, W, H - 44, g.base);
    for (let i = 0; i < 30; i++) px(ctx, r() * W, 45 + r() * 8, g.dark);
    pagoda(ctx, 82, 44, r);
    treeBroad(ctx, 8, 45, r, '#3e6b34');
    reeds(ctx, 45, r);
    person(ctx, 58, 51, r, p.gender);
  }

  function pickScene(p, r) {
    const era = p.year < -8000 ? 'pre' : p.year < 500 ? 'anc' : p.year < 1500 ? 'med' : p.year < 1800 ? 'ear' : p.year < 1950 ? 'ind' : 'mod';
    if (era === 'mod' && p.biome !== 'farm') return 'city';
    if (era === 'ind' && p.biome !== 'farm') return 'industrial';
    return p.biome;
  }

  window.drawScene = function (canvas, p) {
    const ctx = ctxOf(canvas);
    const r = makeRng((p.id % 4294967296) ^ Math.imul(Math.floor(p.id / 4294967296) + 1, 2654435761) ^ 0x5CE9E);
    const time = p.time || 'day';
    const pal = TIMES[time] || TIMES.day;
    const kind = pickScene(p, r);
    let g = GROUND[p.ground] || GROUND.grass;
    sky(ctx, pal, r);
    if (time === 'night') stars(ctx, r, 60, 34);
    if (time === 'dawn' || time === 'dusk') stars(ctx, r, 14, 16);
    if (kind === 'city' || kind === 'industrial') {
      // 城市里太阳/月亮位置高一些
      if (time === 'night') moon(ctx, 76, 10, 4, pal); else sun(ctx, 78, 11, 5, pal, r);
    } else {
      const sx = 14 + Math.floor(r() * 60);
      if (time === 'night') moon(ctx, sx, 10, 4, pal);
      else sun(ctx, sx, 11, time === 'desert' ? 6 : 5, pal, r);
    }
    if (time === 'day' || time === 'overcast' || time === 'dawn') clouds(ctx, r, pal, 2);

    switch (kind) {
      case 'mountain': g = p.ground === 'snow' ? GROUND.snow : GROUND.grass; sceneMountain(ctx, p, pal, g, r); break;
      case 'coast': sceneCoast(ctx, p, pal, g, r); break;
      case 'desert': g = GROUND.sand; sceneDesert(ctx, p, pal, g, r); break;
      case 'city': g = GROUND.city; sceneCity(ctx, p, pal, g, r); break;
      case 'industrial': g = GROUND.asphalt; sceneIndustrial(ctx, p, pal, g, r); break;
      case 'steppe': g = GROUND.steppe; sceneSteppe(ctx, p, pal, g, r); break;
      case 'savanna': g = GROUND.dry; sceneSavanna(ctx, p, pal, g, r); break;
      case 'jungle': g = GROUND.jungle; sceneJungle(ctx, p, pal, g, r); break;
      case 'snow': g = GROUND.snow; sceneSnow(ctx, p, pal, g, r); break;
      case 'river': g = GROUND.grass; sceneRiver(ctx, p, pal, g, r); break;
      case 'town': g = GROUND.rock; sceneTown(ctx, p, pal, g, r); break;
      default: g = GROUND.grass; sceneFarm(ctx, p, pal, g, r);
    }
    // 顶部与底部轻压暗，突出画面中心
    for (let y = 0; y < 3; y++) { ctx.fillStyle = 'rgba(0,0,0,' + (0.05 - y * 0.015) + ')'; ctx.fillRect(0, y, W, 1); }
    for (let y = H - 3; y < H; y++) { ctx.fillStyle = 'rgba(0,0,0,' + (0.12 - (H - 1 - y) * 0.03) + ')'; ctx.fillRect(0, y, W, 1); }
  };
})();
