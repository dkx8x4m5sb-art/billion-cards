/* packart.js — 卡包封面绘制（canvas，无外部素材）
   同一主题永远画同一张图：星点与图案位置由主题名做种子。 */
(function () {
  'use strict';

  const W = 300, H = 420;

  const THEMES = {
    base: { label: '基础包', en: 'EVERY HUMAN', sky: ['#2b245c', '#0b0919'], glow: '#8f7bff', motif: 'earth' },
    egypt: { label: '尼罗河包', en: 'NILE VALLEY', sky: ['#3d2c13', '#110b04'], glow: '#f0b64b', motif: 'pyramid' },
    siam: { label: '暹罗包', en: 'SIAM', sky: ['#3b1635', '#130510'], glow: '#ff8fc0', motif: 'stupa' },
    music: { label: '乐声包', en: 'MUSIC', sky: ['#0f2c3e', '#030b13'], glow: '#5fd6ea', motif: 'note' },
    ancient: { label: '远古包', en: 'DEEP TIME', sky: ['#2e1b11', '#0a0503'], glow: '#e0894a', motif: 'mammoth' },
    dynasty: { label: '王朝包', en: 'DYNASTY', sky: ['#2e1322', '#0b0408'], glow: '#e05a52', motif: 'pagoda' }
  };

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngOf(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ---------- 星空 ---------- */
  function drawSky(g, theme, rnd) {
    const [c0, c1] = theme.sky;
    const bg = g.createLinearGradient(0, 0, W * 0.3, H);
    bg.addColorStop(0, c0);
    bg.addColorStop(1, c1);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // 星云
    for (let i = 0; i < 3; i++) {
      const cx = 40 + rnd() * 220, cy = 60 + rnd() * 240, r = 70 + rnd() * 90;
      const nb = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      nb.addColorStop(0, hexA(theme.glow, 0.16));
      nb.addColorStop(1, hexA(theme.glow, 0));
      g.fillStyle = nb;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // 星点
    for (let i = 0; i < 110; i++) {
      const x = rnd() * W, y = rnd() * H;
      const r = 0.3 + rnd() * 1.1;
      g.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.7).toFixed(2) + ')';
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    // 十字亮星
    for (let i = 0; i < 5; i++) {
      const x = 20 + rnd() * (W - 40), y = 30 + rnd() * (H - 90), s = 3 + rnd() * 4;
      g.strokeStyle = 'rgba(255,255,255,.85)';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x - s, y); g.lineTo(x + s, y);
      g.moveTo(x, y - s); g.lineTo(x, y + s);
      g.stroke();
    }
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* 手动字距（canvas 的 letterSpacing 兼容性不稳） */
  function spacedText(g, text, cx, y, gap) {
    const chars = text.split('');
    let w = 0;
    chars.forEach(c => { w += g.measureText(c).width + gap; });
    w -= gap;
    let x = cx - w / 2;
    const align = g.textAlign;
    g.textAlign = 'left';
    chars.forEach(c => {
      g.fillText(c, x, y);
      x += g.measureText(c).width + gap;
    });
    g.textAlign = align;
  }

  /* ---------- 图案 ---------- */
  function earth(g, cx, cy, R, rnd) {
    // 外层大气
    const halo = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.55);
    halo.addColorStop(0, 'rgba(120,180,255,.34)');
    halo.addColorStop(0.5, 'rgba(90,140,255,.14)');
    halo.addColorStop(1, 'rgba(90,140,255,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(cx, cy, R * 1.55, 0, 7); g.fill();

    g.save();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();

    // 海洋
    const oc = g.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.06, cx, cy, R * 1.12);
    oc.addColorStop(0, '#79b6f7');
    oc.addColorStop(0.42, '#3574cc');
    oc.addColorStop(1, '#0c2650');
    g.fillStyle = oc;
    g.fillRect(cx - R, cy - R, R * 2, R * 2);

    // 大陆（三大块，带海岸描边）
    const land = [
      [[-0.58, -0.44], [-0.5, -0.66], [-0.28, -0.74], [-0.12, -0.62], [0.02, -0.7],
        [0.16, -0.56], [0.3, -0.62], [0.44, -0.44], [0.56, -0.3], [0.48, -0.12],
        [0.6, 0.04], [0.4, 0.1], [0.34, 0.3], [0.14, 0.26], [0.04, 0.52],
        [-0.1, 0.4], [-0.14, 0.16], [-0.3, 0.06], [-0.4, -0.12], [-0.56, -0.26]],
      [[0.6, -0.1], [0.74, -0.26], [0.88, -0.12], [0.84, 0.12], [0.7, 0.24], [0.6, 0.06]],
      [[-0.66, 0.46], [-0.48, 0.4], [-0.42, 0.56], [-0.58, 0.64], [-0.72, 0.58]]
    ];
    land.forEach((pts, i) => {
      g.beginPath();
      blob(g, cx, cy, R, pts);
      g.fillStyle = i === 1 ? '#57b57a' : '#3f9c63';
      g.fill();
      g.strokeStyle = 'rgba(190,240,200,.28)';
      g.lineWidth = 1;
      g.stroke();
    });
    // 内陆高地
    g.fillStyle = 'rgba(140,190,110,.35)';
    g.beginPath();
    blob(g, cx, cy, R, [[-0.16, -0.34], [0.06, -0.4], [0.18, -0.22], [0.02, -0.1], [-0.14, -0.16]]);
    g.fill();

    // 极冠（顶部弧形，柔和收边）
    g.save();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    const ic = g.createLinearGradient(0, cy - R, 0, cy - R * 0.55);
    ic.addColorStop(0, 'rgba(255,255,255,.92)');
    ic.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = ic;
    g.beginPath(); g.ellipse(cx, cy - R * 0.94, R * 0.66, R * 0.3, 0, 0, 7); g.fill();
    g.restore();

    // 云带
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = R * 0.075;
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const y = cy - R * 0.55 + i * R * 0.38 + rnd() * 6;
      g.beginPath();
      g.moveTo(cx - R * 0.9, y);
      g.bezierCurveTo(cx - R * 0.4, y - 10, cx + R * 0.3, y + 12, cx + R * 0.92, y - 3);
      g.stroke();
    }

    // 明暗（球体感）
    const sh = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx + R * 0.15, cy + R * 0.2, R * 1.25);
    sh.addColorStop(0, 'rgba(255,255,255,.24)');
    sh.addColorStop(0.45, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(0,6,26,.62)');
    g.fillStyle = sh;
    g.fillRect(cx - R, cy - R, R * 2, R * 2);

    g.restore();

    // 星球边缘光
    g.strokeStyle = 'rgba(180,220,255,.55)';
    g.lineWidth = 1.1;
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  }

  function blob(g, cx, cy, R, pts) {
    const n = pts.length;
    for (let i = 0; i <= n; i++) {
      const a = pts[i % n], b = pts[(i + 1) % n];
      const ax = cx + a[0] * R, ay = cy + a[1] * R;
      const bx = cx + b[0] * R, by = cy + b[1] * R;
      if (i === 0) g.moveTo(ax, ay);
      g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
    }
    g.closePath();
  }

  function pyramid(g, cx, cy, R, rnd) {
    // 落日
    const sun = g.createRadialGradient(cx + 34, cy - 40, 2, cx + 34, cy - 40, 46);
    sun.addColorStop(0, 'rgba(255,225,160,.95)');
    sun.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = sun;
    g.beginPath(); g.arc(cx + 34, cy - 40, 46, 0, 7); g.fill();

    // 沙地
    g.fillStyle = 'rgba(20,12,4,.55)';
    g.beginPath();
    g.moveTo(0, cy + R * 0.75);
    g.quadraticCurveTo(cx, cy + R * 0.42, W, cy + R * 0.72);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();

    // 三座金字塔
    const tri = (x, base, h, alpha) => {
      g.fillStyle = 'rgba(250,214,148,' + alpha + ')';
      g.beginPath();
      g.moveTo(x, base - h);
      g.lineTo(x + h * 0.86, base);
      g.lineTo(x - h * 0.86, base);
      g.closePath(); g.fill();
      // 受光面
      g.fillStyle = 'rgba(255,240,205,' + (alpha * 0.55) + ')';
      g.beginPath();
      g.moveTo(x, base - h);
      g.lineTo(x + h * 0.86, base);
      g.lineTo(x, base);
      g.closePath(); g.fill();
    };
    tri(cx - 72, cy + R * 0.86, 104, .55);
    tri(cx + 66, cy + R * 0.82, 82, .45);
    tri(cx - 6, cy + R * 0.92, 132, .78);
  }

  function stupa(g, cx, cy, R) {
    const gold = '#ffd98a';
    const halo = g.createRadialGradient(cx, cy - 30, 10, cx, cy - 30, 140);
    halo.addColorStop(0, 'rgba(255,200,120,.30)');
    halo.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(cx, cy - 30, 140, 0, 7); g.fill();

    g.save();
    g.fillStyle = gold;
    // 三级基座
    g.fillRect(cx - 66, cy + 62, 132, 10);
    g.fillRect(cx - 56, cy + 50, 112, 12);
    g.fillRect(cx - 44, cy + 38, 88, 12);
    // 钟形塔身
    g.beginPath();
    g.moveTo(cx - 44, cy + 40);
    g.bezierCurveTo(cx - 46, cy - 4, cx - 22, cy - 20, cx, cy - 26);
    g.bezierCurveTo(cx + 22, cy - 20, cx + 46, cy - 4, cx + 44, cy + 40);
    g.closePath(); g.fill();
    // 塔尖（细长锥）
    g.beginPath();
    g.moveTo(cx, cy - 118);
    g.lineTo(cx + 9, cy - 30);
    g.lineTo(cx - 9, cy - 30);
    g.closePath(); g.fill();
    // 伞盖
    g.beginPath(); g.ellipse(cx, cy - 74, 15, 4, 0, 0, 7); g.fill();
    // 塔身横纹
    g.strokeStyle = 'rgba(120,66,14,.34)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const y = cy + 28 - i * 9;
      const w = 40 - i * 3.4;
      g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y); g.stroke();
    }
    g.restore();
  }

  function note(g, cx, cy) {
    // 唱片
    const disc = g.createRadialGradient(cx, cy, 6, cx, cy, 84);
    disc.addColorStop(0, 'rgba(80,220,240,.9)');
    disc.addColorStop(0.55, 'rgba(26,120,150,.55)');
    disc.addColorStop(1, 'rgba(8,40,60,.9)');
    g.fillStyle = disc;
    g.beginPath(); g.arc(cx, cy, 84, 0, 7); g.fill();
    g.strokeStyle = 'rgba(150,240,255,.22)';
    for (let r = 20; r < 82; r += 7) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(240,255,255,.9)';
    g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();

    // 音符
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.strokeStyle = 'rgba(255,255,255,.92)';
    g.lineWidth = 3;
    const noteAt = (x, y, s) => {
      g.beginPath(); g.ellipse(x, y, s, s * 0.72, -0.3, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x + s * 0.92, y); g.lineTo(x + s * 0.92, y - s * 3.4); g.stroke();
    };
    noteAt(cx + 52, cy - 74, 8);
    noteAt(cx + 74, cy - 84, 8);
    g.beginPath(); g.moveTo(cx + 60, cy - 100); g.lineTo(cx + 82, cy - 110); g.stroke();
  }

  function mammoth(g, cx, cy) {
    const body = '#e8a05c';
    g.save();
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath(); g.ellipse(cx, cy + 92, 96, 12, 0, 0, 7); g.fill();

    g.fillStyle = body;
    g.beginPath();
    g.moveTo(cx - 78, cy + 60);
    g.bezierCurveTo(cx - 96, cy - 10, cx - 56, cy - 62, cx - 6, cy - 66);
    g.bezierCurveTo(cx + 44, cy - 70, cx + 66, cy - 30, cx + 62, cy + 12);
    g.bezierCurveTo(cx + 60, cy + 44, cx + 40, cy + 62, cx + 16, cy + 62);
    g.lineTo(cx - 78, cy + 62);
    g.closePath(); g.fill();

    // 头
    g.beginPath();
    g.ellipse(cx + 52, cy - 34, 34, 40, 0.2, 0, 7);
    g.fill();

    // 象鼻
    g.strokeStyle = body;
    g.lineWidth = 17;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx + 74, cy - 8);
    g.bezierCurveTo(cx + 96, cy + 16, cx + 72, cy + 46, cx + 92, cy + 58);
    g.stroke();

    // 象牙
    g.strokeStyle = '#fff4e0';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx + 62, cy - 6);
    g.bezierCurveTo(cx + 84, cy + 6, cx + 78, cy + 32, cx + 100, cy + 30);
    g.stroke();

    // 腿
    g.fillStyle = body;
    [-58, -24, 20].forEach(x => g.fillRect(cx + x, cy + 54, 20, 44));
    g.restore();
  }

  function pagoda(g, cx, cy) {
    const roof = '#f2605a', body = '#8e1d24', trim = '#ffb3a0';
    const halo = g.createRadialGradient(cx, cy - 30, 20, cx, cy - 30, 150);
    halo.addColorStop(0, 'rgba(255,110,80,.24)');
    halo.addColorStop(1, 'rgba(255,110,80,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(cx, cy - 30, 150, 0, 7); g.fill();

    g.save();
    g.fillStyle = body;
    // 台基
    g.fillRect(cx - 78, cy + 78, 156, 9);

    for (let i = 0; i < 3; i++) {
      const y = cy + 30 - i * 46;      // 该层屋檐基准
      const w = 72 - i * 15;
      const bh = 40 - i * 2;
      // 楼身
      g.fillStyle = body;
      g.fillRect(cx - w * 0.72, y, w * 1.44, bh);
      // 檐下窗
      g.fillStyle = 'rgba(255,190,150,.30)';
      g.fillRect(cx - w * 0.2, y + 8, w * 0.4, bh - 16);
      // 屋檐
      g.fillStyle = roof;
      g.beginPath();
      g.moveTo(cx - w - 12, y + 6);
      g.lineTo(cx - w - 4, y - 6);
      g.quadraticCurveTo(cx - w * 0.45, y - 14, cx, y - 16);
      g.quadraticCurveTo(cx + w * 0.45, y - 14, cx + w + 4, y - 6);
      g.lineTo(cx + w + 12, y + 6);
      g.quadraticCurveTo(cx, y + 14, cx - w - 12, y + 6);
      g.closePath(); g.fill();
      // 檐口高光
      g.strokeStyle = trim;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(cx - w - 10, y + 4);
      g.quadraticCurveTo(cx, y + 12, cx + w + 10, y + 4);
      g.stroke();
    }
    // 塔刹
    g.fillStyle = roof;
    g.fillRect(cx - 3, cy - 126, 6, 34);
    g.beginPath(); g.arc(cx, cy - 130, 7, 0, 7); g.fill();
    g.beginPath(); g.arc(cx, cy - 112, 5, 0, 7); g.fill();
    g.restore();
  }

  const MOTIF = { earth: earth, pyramid: pyramid, stupa: stupa, note: note, mammoth: mammoth, pagoda: pagoda };

  /* ---------- 封边 ---------- */
  function crimp(g, y, dir) {
    const band = 11, tooth = 8, step = 10;
    const dark = 'rgba(6,5,14,.94)';
    const top = dir > 0 ? y : y - band;
    g.fillStyle = dark;
    g.fillRect(0, top, W, band);
    // 竖棱
    for (let x = 2; x < W; x += 6) {
      g.fillStyle = 'rgba(255,255,255,.09)';
      g.fillRect(x, top, 2, band);
    }
    // 与包体交界的高光
    g.fillStyle = 'rgba(255,255,255,.26)';
    g.fillRect(0, dir > 0 ? top + band - 1 : top, W, 1);

    // 锯齿
    const edge = dir > 0 ? y + band : y - band;
    g.fillStyle = dark;
    g.beginPath();
    g.moveTo(0, edge);
    for (let x = 0; x < W; x += step) {
      g.lineTo(x + step / 2, edge + tooth * dir);
      g.lineTo(x + step, edge);
    }
    if (dir > 0) { g.lineTo(W, edge - 2); g.lineTo(0, edge - 2); }
    else { g.lineTo(W, edge + 2); g.lineTo(0, edge + 2); }
    g.closePath();
    g.fill();

    // 齿尖边缘反光
    g.strokeStyle = 'rgba(255,255,255,.16)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, edge);
    for (let x = 0; x < W; x += step) {
      g.lineTo(x + step / 2, edge + tooth * dir);
      g.lineTo(x + step, edge);
    }
    g.stroke();
  }

  /* ---------- 主绘制 ---------- */
  function drawPack(cv, key, px) {
    const theme = THEMES[key] || THEMES.base;
    const dpr = px ? Math.max(0.3, px / W) : Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const rnd = rngOf(hash(key || 'base') || 7);

    g.save();
    roundRect(g, 0, 0, W, H, 16);
    g.clip();

    drawSky(g, theme, rnd);

    // 图案
    const fn = MOTIF[theme.motif];
    if (fn) fn(g, 150, 202, 86, rnd);

    // 上下封边
    crimp(g, 0, 1);
    crimp(g, H, -1);

    // 光泽
    const gloss = g.createLinearGradient(0, 0, W, H * 0.75);
    gloss.addColorStop(0, 'rgba(255,255,255,.13)');
    gloss.addColorStop(0.34, 'rgba(255,255,255,.03)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gloss;
    g.fillRect(0, 0, W, H);

    // 底部标签
    const plateY = 330, plateH = 48;
    const pg = g.createLinearGradient(0, plateY, 0, plateY + plateH);
    pg.addColorStop(0, 'rgba(8,8,18,.86)');
    pg.addColorStop(1, 'rgba(4,4,10,.94)');
    g.fillStyle = pg;
    roundRect(g, 30, plateY, W - 60, plateH, 9);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.14)';
    g.lineWidth = 1;
    g.stroke();

    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 23px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif';
    g.fillText(theme.label, W / 2, plateY + 19);
    g.fillStyle = 'rgba(255,255,255,.42)';
    g.font = '600 8.5px system-ui,-apple-system,"Helvetica Neue",sans-serif';
    spacedText(g, theme.en, W / 2, plateY + 38, 2.6);

    g.restore();

    // 边框
    g.strokeStyle = 'rgba(255,255,255,.20)';
    g.lineWidth = 1.2;
    roundRect(g, 0.6, 0.6, W - 1.2, H - 1.2, 16);
    g.stroke();
  }

  window.drawPack = drawPack;
  window.PACK_THEMES = THEMES;
})();
