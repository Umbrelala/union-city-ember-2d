// =====================================================================================
//  v6 渲染层（p10b）：街区四层场景（远景剪影 / 中景楼群 / 后墙店面 / 地面与道具 / 前景遮挡）
//                      + 室内子场景 + 道具重绘（容器 / 设施 / 安全屋家具 / 商人）
// =====================================================================================

// 视差 / 世界锚定遍历器
function v6EachPar(seed, step, par, fn) {
  const i0 = Math.floor((camX * par - 240) / step), i1 = Math.ceil((camX * par + W + 240) / step);
  for (let i = i0; i <= i1; i++) fn(i, i * step - camX * par, v6Seed(seed + ':' + i));
}
function v6EachWorld(seed, step, fn) {
  const i0 = Math.floor((camX - 260) / step), i1 = Math.ceil((camX + W + 260) / step);
  for (let i = i0; i <= i1; i++) fn(i, i * step - camX, v6Seed(seed + ':' + i));
}

const V6_SIGNS = {
  market: ['好邻居便利店', '24H 便利', '烟酒 · 糖茶', '老王杂货', '快递代收', '修鞋配钥匙', '鲜果时光', '公用电话'],
  hardware: ['铁砧五金', '工具 · 锁具', '老周电焊', '管道疏通', '建材批发', '开锁大王', '水暖配件', '二手家电'],
  police: ['第 9 分局', '市警察局', '证物保管', '报警中心', '联合城警署', '巡警值班', '档案科', '羁押室'],
  hospital: ['圣玛丽医院', '急诊中心', '药剂房', '联合城诊所', '红十字血站', '住院部', '放射科', '圣玛丽药房'],
  checkpoint: ['军事检查站', '联合城军区', '检疫卡口', '军需处', '第 3 哨所', '禁区警戒', '弹药库', '指挥所']
};

// ---------- 天空：渐变 + 月/星 + 云带 + 地平线雾光 ----------
function v6Sky(th, sc) {
  const g = v6Grad(0, 0, 0, GY, [[0, th.sky[0]], [0.42, th.sky[1]], [0.78, th.sky[2]], [1, th.sky[3]]]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY);
  // 星点（视差极小）
  const rng = v6Seed('stars' + (sc ? sc.id : ''));
  for (let i = 0; i < 60; i++) {
    const x = ((rng() * W * 1.4 - camX * 0.02) % W + W) % W, y = rng() * GY * 0.5, a = 0.2 + rng() * 0.55;
    ctx.fillStyle = `rgba(220,230,245,${a * (0.7 + 0.3 * Math.sin(gameT * 1.6 + i))})`; ctx.fillRect(x, y, 1.6, 1.6);
  }
  // 月亮（带光晕）
  { const mx = W * 0.78 - camX * 0.015, my = 104;
    v6Glow(mx, my, 260, th.haze, 0.16);
    v6Ell(mx, my, 34, 34, 'rgba(226,232,240,0.92)');
    v6Ell(mx - 13, my - 7, 30, 30, th.sky[1]); }
  // 云带（缓慢漂移）
  for (let i = 0; i < 5; i++) {
    const cw = 340 + i * 70, cx = ((i * 420 + gameT * (4 + i)) - camX * 0.05) % (W + 800) - 300 + (i % 2 ? 180 : -100), cy = 70 + i * 44;
    const cg = ctx.createLinearGradient(0, cy - 26, 0, cy + 30); cg.addColorStop(0, 'rgba(0,0,0,0)'); cg.addColorStop(0.5, `rgba(${i % 2 ? '20,26,34' : '12,16,22'},0.55)`); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(cx, cy, cw, 24 + i * 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  // 地平线雾光
  const hg = ctx.createRadialGradient(W * 0.5, GY, 30, W * 0.5, GY, W * 0.62); hg.addColorStop(0, `rgba(${th.haze},0.34)`); hg.addColorStop(0.45, `rgba(${th.haze},0.10)`); hg.addColorStop(1, `rgba(${th.haze},0)`);
  ctx.fillStyle = hg; ctx.fillRect(0, GY - 420, W, 420);
}

// ---------- 远景剪影：多层废墟楼群（parallax 0.07 / 0.16 / 0.30） ----------
function v6Skyline(th, par, layer) {
  const step = layer === 0 ? 116 : layer === 1 ? 164 : 230;
  v6EachPar('sky' + layer + (S.sceneId || ''), step, par, (i, sx, rng) => {
    const base = th[['far', 'far', 'near'][layer]];
    const h = (layer === 0 ? 96 : layer === 1 ? 150 : 190) + rng() * (layer === 0 ? 150 : layer === 1 ? 190 : 210);
    const w = step * (0.62 + rng() * 0.5);
    const top = GY - 26 - h;
    ctx.fillStyle = base; ctx.fillRect(sx, top, w, h + 30);
    // 破损屋顶：缺角 / 钢筋
    const dmg = rng();
    if (dmg < 0.45) { ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx + w * (0.3 + rng() * 0.3), top); ctx.lineTo(sx + w * (0.2 + rng() * 0.4), top + 14 + rng() * 26); ctx.lineTo(sx, top + 20 + rng() * 30); ctx.closePath(); ctx.fillStyle = th.sky[1]; ctx.fill(); }
    else if (dmg < 0.7) { ctx.fillRect(sx + w * 0.62, top - 26 - rng() * 30, w * 0.2, 30 + rng() * 30); }
    // 顶部受雾气照亮的一线
    ctx.fillStyle = `rgba(${th.haze},0.10)`; ctx.fillRect(sx, top, w, 2.5);
    // 天线 / 水塔 / 吊臂
    const rt = rng();
    if (rt < 0.25) { ctx.fillStyle = base; ctx.fillRect(sx + w * 0.3, top - 46, 3, 46); ctx.fillRect(sx + w * 0.3 - 10, top - 34, 23, 2); }
    else if (rt < 0.42) { ctx.fillStyle = base; ctx.fillRect(sx + w * 0.55, top - 34, 30, 20); ctx.fillRect(sx + w * 0.55 + 8, top - 14, 4, 14); ctx.fillRect(sx + w * 0.55 + 20, top - 14, 4, 14); }
    else if (rt < 0.55 && layer >= 1) { ctx.strokeStyle = base; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx + w * 0.7, top); ctx.lineTo(sx + w * 0.7 + 46, top - 70); ctx.lineTo(sx + w * 0.7 + 96, top - 70); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx + w * 0.7 + 96, top - 70); ctx.lineTo(sx + w * 0.7 + 96, top - 26); ctx.stroke(); }
    // 窗格：远处零星亮灯
    if (layer >= 1) {
      const cols = Math.floor(w / 22), rows = Math.floor(h / 26);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const lit = rng(); if (lit > 0.86) { ctx.fillStyle = `rgba(${th.lamp},${0.22 + 0.3 * rng()})`; ctx.fillRect(sx + 10 + c * 22, top + 12 + r * 26, 8, 11); }
        else if (lit > 0.6) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(sx + 10 + c * 22, top + 12 + r * 26, 8, 11); }
      }
    }
  });
  // 电线（layer 1）
  if (layer === 1) {
    ctx.strokeStyle = 'rgba(4,6,10,0.75)'; ctx.lineWidth = 1.6;
    const p0 = Math.floor(camX * par / 330) - 1;
    for (let i = p0; i < p0 + Math.ceil(W / 330) + 3; i++) {
      const x0 = i * 330 - camX * par, x1 = (i + 1) * 330 - camX * par, y0 = GY - 300 - (i % 3) * 22, y1 = GY - 288 - ((i + 1) % 3) * 22;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 36, x1, y1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0, y0 + 12); ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 54, x1, y1 + 10); ctx.stroke();
    }
  }
}

// 雾层（在远景与中景之间）
function v6FogBand(y, h, col, a) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
}

// ---------- 中景：大型废墟（吊臂 / 水塔 / 广告牌 / 半塌楼 / 高架），parallax 0.52 ----------
function v6MidRuins(sc, th) {
  const par = 0.52; const base = th.near;
  v6EachPar('mid' + sc.id, 470, par, (i, sx, rng) => {
    const type = Math.floor(rng() * 5 + i * 3 + i * i) % 5;
    const col = '#0c1219';
    if (type === 0) { // 半塌的楼：外露楼板 + 钢筋
      const w = 210 + rng() * 60, h = 190 + rng() * 80, top = GY - 30 - h;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx, GY - 20); ctx.lineTo(sx, top + 40); ctx.lineTo(sx + 34, top + 30); ctx.lineTo(sx + 60, top + 62); ctx.lineTo(sx + 112, top + 44); ctx.lineTo(sx + 150, top + 96); ctx.lineTo(sx + w, top + 110); ctx.lineTo(sx + w, GY - 20); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 1.4; for (let k = 0; k < 6; k++) { const rx2 = sx + 40 + k * 30, ry2 = top + 30 + k * 12; ctx.beginPath(); ctx.moveTo(rx2, ry2); ctx.quadraticCurveTo(rx2 + 6, ry2 - 14, rx2 + 18 + (k % 3) * 6, ry2 - 16 - (k % 2) * 10); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; for (let k = 0; k < 4; k++) ctx.fillRect(sx + 20 + k * 44, top + 110 + (k % 2) * 30, 18, 22);
    } else if (type === 1) { // 塔吊
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(sx + 60, GY - 24); ctx.lineTo(sx + 60, GY - 350); ctx.stroke();
      ctx.lineWidth = 4; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(sx + 60, GY - 60 - k * 32); ctx.lineTo(sx + 60 + (k % 2 ? 16 : -16), GY - 76 - k * 32); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(sx - 110, GY - 350); ctx.lineTo(sx + 250, GY - 350); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + 60, GY - 380); ctx.lineTo(sx - 110, GY - 350); ctx.moveTo(sx + 60, GY - 380); ctx.lineTo(sx + 250, GY - 350); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 200, GY - 348); ctx.lineTo(sx + 200, GY - 205); ctx.stroke(); ctx.fillStyle = col; ctx.fillRect(sx + 186, GY - 205, 28, 16);
      ctx.fillStyle = 'rgba(255,80,60,0.75)'; ctx.fillRect(sx + 57, GY - 388, 6, 6);
    } else if (type === 2) { // 高架路 / 断桥
      const y = GY - 230; ctx.fillStyle = col; for (let k = 0; k < 4; k++) { ctx.fillRect(sx + k * 170, y, 22, 230); }
      ctx.fillStyle = '#0e151d'; ctx.beginPath(); ctx.moveTo(sx - 30, y); ctx.lineTo(sx + 520, y); ctx.lineTo(sx + 640, y - 26); ctx.lineTo(sx + 560, y - 26); ctx.lineTo(sx + 520, y - 14); ctx.lineTo(sx + 430, y - 48); ctx.lineTo(sx + 380, y - 16); ctx.lineTo(sx - 30, y - 16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 1.5; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(sx + 440 + k * 12, y - 40 + k * 8); ctx.lineTo(sx + 450 + k * 12, y - 62 + k * 4); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,220,150,0.10)'; ctx.fillRect(sx - 30, y - 10, 600, 3);
    } else if (type === 3) { // 水塔 + 矮楼群
      ctx.fillStyle = col; ctx.fillRect(sx, GY - 176, 190, 156); ctx.fillRect(sx + 44, GY - 250, 96, 80); ctx.fillStyle = '#0a1016'; ctx.fillRect(sx + 44, GY - 262, 96, 14);
      ctx.beginPath(); ctx.moveTo(sx + 44, GY - 210); ctx.lineTo(sx + 92, GY - 262); ctx.lineTo(sx + 140, GY - 210); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx + 58, GY - 190, 16, 20); ctx.fillRect(sx + 108, GY - 190, 16, 20); ctx.fillRect(sx + 76, GY - 190, 16, 20);
    } else { // 广告牌骨架 + 路灯
      ctx.fillStyle = col; ctx.fillRect(sx + 40, GY - 200, 8, 180); ctx.fillRect(sx + 190, GY - 200, 8, 180);
      ctx.save(); ctx.translate(sx + 118, GY - 210); ctx.rotate(-0.06); ctx.fillStyle = '#101a22'; ctx.fillRect(-110, -52, 220, 92); ctx.strokeStyle = '#1c2a36'; ctx.lineWidth = 3; ctx.strokeRect(-110, -52, 220, 92);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.moveTo(-30, -52); ctx.lineTo(20, -52); ctx.lineTo(-10, 40); ctx.lineTo(-60, 40); ctx.closePath(); ctx.fill();
      text(sc.danger >= 4 ? '检疫 · 隔离' : '联合城 · 重建', 0, 2, `rgba(${th.haze},0.22)`, 24, 'center', 900); ctx.restore();
    }
  });
  // 雾
  v6FogBand(GY - 190, 190, th.haze, 0.10);
}

// ---------- 后墙立面（店面 / 卷帘门 / 窗 / 涂鸦 / 管道 / 招牌），parallax 1 ----------
function v6Facades(sc, th) {
  const W_M = 7.0, step = W_M * PPM;
  const signs = V6_SIGNS[sc.id] || V6_SIGNS.market;
  const salt = (sc.id.charCodeAt(0) || 1);
  v6EachWorld('fac' + sc.id, step, (i, x0, rng) => {
    const w = step + 2; const ht = (5.2 + rng() * 2.4) * PPM; const top = GY - ht;
    const base = th.wall[((i + salt) % th.wall.length + th.wall.length) % th.wall.length];
    // 墙体
    ctx.fillStyle = v6Grad(0, top, 0, GY, [[0, 'rgba(0,0,0,0.35)'], [0.25, 'rgba(0,0,0,0)'], [1, base]]);
    ctx.fillStyle = base; ctx.fillRect(x0, top, w, ht);
    ctx.fillStyle = v6Grad(0, top, 0, top + 90, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(x0, top, w, 90);
    // 砖缝（部分楼）
    if (rng() < 0.7) {
      ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 1;
      for (let y = top + 18; y < GY - 250; y += 24) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke(); }
      for (let k = 0; k < 10; k++) { const bx = x0 + rng() * w; ctx.beginPath(); ctx.moveTo(bx, top + 18 + Math.floor(rng() * 8) * 24); ctx.lineTo(bx, top + 42 + Math.floor(rng() * 8) * 24); ctx.stroke(); }
    }
    // 檐口
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0 - 2, top - 10, w + 4, 12); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x0 - 2, top - 10, w + 4, 3);
    // 屋顶杂物：水箱 / 空调 / 天线 / 断墙
    const rt = rng();
    if (rt < 0.4) { ctx.fillStyle = '#131a20'; ctx.fillRect(x0 + w * 0.1, top - 54, 70, 44); ctx.fillRect(x0 + w * 0.1 + 8, top - 10, 6, 10); ctx.fillRect(x0 + w * 0.1 + 54, top - 10, 6, 10); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x0 + w * 0.1, top - 54, 70, 4); }
    else if (rt < 0.7) { ctx.fillStyle = '#1a232b'; ctx.fillRect(x0 + w * 0.55, top - 34, 62, 26); ctx.fillStyle = '#0c1116'; circle(x0 + w * 0.55 + 18, top - 21, 9); ctx.fill(); ctx.fillStyle = '#33404a'; circle(x0 + w * 0.55 + 18, top - 21, 3); ctx.fill(); }
    else { ctx.fillStyle = base; ctx.fillRect(x0 + w * 0.72, top - 30, 34, 30); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x0 + w * 0.72, top - 30, 34, 4); }
    // 落水管
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + w - 14, top, 6, ht); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x0 + w - 14, top, 2, ht);
    // ---- 上层窗户 2×3 ----
    const rows = 2, cols = 3;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ww = 104, wh = 124, wx = x0 + 56 + c * ((w - 112) / cols), wy = top + 44 + r * 152;
      if (wy + wh > GY - 290) continue;
      const k = rng();
      ctx.fillStyle = '#0d141a'; ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      ctx.fillStyle = k < 0.14 ? `rgba(${th.lamp},0.30)` : k < 0.3 ? '#1b2833' : '#0a1016'; ctx.fillRect(wx, wy, ww, wh);
      if (k >= 0.14 && k < 0.3) { // 破玻璃的锯齿
        ctx.fillStyle = base; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + ww * 0.4, wy + 26); ctx.lineTo(wx + ww * 0.25, wy + 52); ctx.lineTo(wx, wy + 30); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(180,210,230,0.25)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(wx + 10, wy + 40); ctx.lineTo(wx + ww * 0.7, wy + 10); ctx.moveTo(wx + ww * 0.5, wy + wh - 8); ctx.lineTo(wx + ww * 0.3, wy + 60); ctx.stroke();
      }
      if (k < 0.08) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; for (let b = 0; b < 4; b++) ctx.fillRect(wx + 4, wy + 12 + b * 28, ww - 8, 9); }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(wx + ww / 2 - 3, wy, 6, wh); ctx.fillRect(wx - 7, wy + wh + 4, ww + 14, 6);
    }
    // ---- 底层店面 ----
    const gfTop = GY - 3.1 * PPM;
    // 招牌带
    ctx.fillStyle = v6Grad(0, gfTop - 56, 0, gfTop - 4, [[0, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0.55)']]); ctx.fillRect(x0 + 14, gfTop - 56, w - 28, 52);
    ctx.fillStyle = th.trim; ctx.globalAlpha = 0.55; ctx.fillRect(x0 + 14, gfTop - 56, w - 28, 5); ctx.globalAlpha = 1;
    const name = signs[((i % signs.length) + signs.length) % signs.length];
    const lit = rng() < 0.35;
    text(name, x0 + w / 2, gfTop - 20, lit ? '#ffe2b0' : 'rgba(214,222,230,0.62)', 27, 'center', 900);
    if (lit) v6Glow(x0 + w / 2, gfTop - 28, 180, th.lamp, 0.10);
    // 橱窗（左）+ 门（右）
    const winX = x0 + 26, winY = gfTop + 8, winW = w * 0.5, winH = GY - winY - 26;
    const shop = rng();
    ctx.fillStyle = '#0b1116'; ctx.fillRect(winX - 6, winY - 6, winW + 12, winH + 12);
    if (shop < 0.42) { // 卷帘门半落
      const shH = winH * (0.45 + rng() * 0.5);
      ctx.fillStyle = '#1c252c'; ctx.fillRect(winX, winY, winW, shH);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5; for (let y = winY + 8; y < winY + shH; y += 9) { ctx.beginPath(); ctx.moveTo(winX, y); ctx.lineTo(winX + winW, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(winX, winY + shH - 4, winW, 4);
      ctx.fillStyle = '#060a0e'; ctx.fillRect(winX, winY + shH, winW, winH - shH); // 卷帘下露出的黑
      ctx.fillStyle = 'rgba(255,90,70,0.35)'; ctx.fillRect(winX + winW * 0.2, winY + shH + 10, 20, 14); ctx.fillRect(winX + winW * 0.5, winY + shH + 22, 30, 18);
    } else if (shop < 0.7) { // 亮灯橱窗
      ctx.fillStyle = v6Grad(0, winY, 0, winY + winH, [[0, `rgba(${th.lamp},0.26)`], [1, `rgba(${th.lamp},0.05)`]]); ctx.fillRect(winX, winY, winW, winH);
      for (let k = 0; k < 5; k++) { ctx.fillStyle = ['rgba(200,90,70,0.5)', 'rgba(200,170,80,0.5)', 'rgba(90,150,110,0.5)', 'rgba(120,150,180,0.5)'][k % 4]; ctx.fillRect(winX + 12 + k * (winW - 24) / 5, winY + winH - 46 - (k % 2) * 16, 18, 42 + (k % 2) * 16); }
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(winX, winY); ctx.lineTo(winX + winW * 0.45, winY); ctx.lineTo(winX + winW * 0.1, winY + winH); ctx.lineTo(winX, winY + winH); ctx.closePath(); ctx.fill();
      v6Glow(winX + winW / 2, winY + winH / 2, winW * 0.9, th.lamp, 0.08);
    } else { // 碎玻璃橱窗
      ctx.fillStyle = '#0c141b'; ctx.fillRect(winX, winY, winW, winH);
      ctx.strokeStyle = 'rgba(160,200,230,0.20)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(winX + 12, winY + 20); ctx.lineTo(winX + winW * 0.55, winY + winH * 0.4); ctx.lineTo(winX + winW * 0.3, winY + winH); ctx.moveTo(winX + winW * 0.55, winY + winH * 0.4); ctx.lineTo(winX + winW, winY + winH * 0.62); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(winX + winW / 2 - 3, winY, 6, winH);
    // 门
    const dx = x0 + w * 0.66, dw = w - (dx - x0) - 30;
    ctx.fillStyle = '#0c1218'; ctx.fillRect(dx - 5, gfTop + 2, dw + 10, GY - gfTop - 12);
    ctx.fillStyle = shop < 0.25 ? '#1a252e' : '#101a22'; ctx.fillRect(dx, gfTop + 8, dw, GY - gfTop - 22);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(dx + 4, gfTop + 12, dw * 0.42, GY - gfTop - 60);
    ctx.fillStyle = '#8f9aa6'; ctx.fillRect(dx + dw - 14, gfTop + (GY - gfTop) * 0.52, 6, 22);
    // 涂鸦 / 海报 / 小广告
    if (rng() < 0.55) {
      const gx = x0 + 30 + rng() * (w - 240), gy = GY - 100 - rng() * 60;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate((rng() - 0.5) * 0.16);
      ctx.strokeStyle = ['rgba(230,90,90,0.5)', 'rgba(110,220,170,0.45)', 'rgba(240,210,90,0.45)', 'rgba(180,130,240,0.45)'][Math.floor(rng() * 4)]; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
      let px2 = 0, py2 = 0; ctx.moveTo(0, 0); for (let k = 0; k < 7; k++) { px2 += 14 + rng() * 10; py2 = (k % 2 ? 1 : -1) * (8 + rng() * 16); ctx.quadraticCurveTo(px2 - 8, -py2, px2, py2); } ctx.stroke();
      ctx.restore();
    }
    if (rng() < 0.5) { const wx2 = x0 + 40 + rng() * (w - 100), wy2 = GY - 210 - rng() * 80; ctx.save(); ctx.translate(wx2, wy2); ctx.rotate((rng() - 0.5) * 0.2); ctx.fillStyle = 'rgba(214,206,186,0.55)'; ctx.fillRect(-26, -34, 52, 68); ctx.fillStyle = 'rgba(40,40,40,0.5)'; ctx.fillRect(-20, -26, 40, 6); ctx.fillRect(-20, -14, 30, 4); ctx.fillRect(-20, -4, 36, 4); ctx.fillStyle = 'rgba(200,60,50,0.6)'; ctx.fillRect(-20, 8, 40, 18); ctx.restore(); }
    // 楼与楼之间的缝
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x0 - 3, top, 6, ht);
  });
}

// ---------- 墙面弹孔（世界锚定，画在墙面层） ----------
function v6WallHoles() {
  const hs = FX.wallHoles; if (!hs || !hs.length) return;
  for (const h of hs) {
    if (h.t <= 0) continue;
    const sx = h.x * PPM - camX; if (sx < -20 || sx > W + 20) continue;
    const sy = GY - h.y * PPM; const a = clamp(h.t / 3, 0, 1) * 0.9;
    ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(190,200,210,${a * 0.35})`; ctx.beginPath(); ctx.arc(sx + 1.2, sy - 1.2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(0,0,0,${a * 0.6})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx - 8, sy - 5); ctx.lineTo(sx, sy); ctx.lineTo(sx + 9, sy + 4); ctx.moveTo(sx, sy); ctx.lineTo(sx - 3, sy + 9); ctx.stroke();
  }
}

// ---------- 地面：路缘 / 人行道 / 沥青路面（裂缝、水洼、井盖、标线、血迹、垃圾） ----------
function v6Ground(sc, th) {
  const len = sc.length * PPM;
  // 沥青
  ctx.fillStyle = v6Grad(0, GY, 0, H, [[0, th.road[0]], [0.3, '#12161a'], [1, th.road[1]]]); ctx.fillRect(0, GY, W, H - GY);
  // 路面颗粒（世界锚定）
  for (let i = 0; i < 90; i++) {
    const rng = v6Seed(sc.id + '-gr' + i); const wx = (i * 137) % len; const sx = wx - camX; if (sx < -40 || sx > W + 40) continue;
    ctx.fillStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rng() * 0.05})`; ctx.fillRect(sx, GY + 30 + rng() * 96, 2 + rng() * 3, 2);
  }
  // 人行道（GY..GY+22）
  ctx.fillStyle = v6Grad(0, GY - 2, 0, GY + 24, [[0, '#2b333a'], [1, '#1a2026']]); ctx.fillRect(0, GY - 2, W, 26);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  { const st = 76; const p0 = Math.floor((camX - 76) / st) * st; for (let wx = p0; wx < camX + W + st; wx += st) { const sx = wx - camX; ctx.beginPath(); ctx.moveTo(sx, GY - 2); ctx.lineTo(sx - 5, GY + 24); ctx.stroke(); } }
  // 路缘石立面 + 高光
  ctx.fillStyle = '#39434c'; ctx.fillRect(0, GY + 22, W, 9); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(0, GY + 22, W, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, GY + 31, W, 6);
  // 道路标线（虚线，世界锚定）
  { const st = 150; ctx.fillStyle = 'rgba(214,196,120,0.20)'; const p0 = Math.floor(camX / st) * st; for (let wx = p0; wx < camX + W + st; wx += st) { const sx = wx - camX; ctx.fillRect(sx, GY + 88, 78, 6); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx + 10, GY + 90, 14, 4); ctx.fillStyle = 'rgba(214,196,120,0.20)'; } }
  // 井盖
  v6EachWorld('mh' + sc.id, 760, (i, sx) => { ctx.fillStyle = '#151b21'; ctx.beginPath(); ctx.ellipse(sx, GY + 62, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, GY + 62, 28, 7, 0, 0, Math.PI * 2); ctx.stroke(); });
  // 裂缝 / 水洼 / 纸屑 / 血迹（世界锚定）
  const n = Math.ceil(len / 92);
  for (let i = 0; i < n; i++) {
    const rng = v6Seed(sc.id + '-gd' + i); const sx = i * 92 + rng() * 60 - camX; if (sx < -140 || sx > W + 140) continue;
    const k = rng(), y = GY + 34 + rng() * 80;
    if (k < 0.26) { ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + 18 + rng() * 22, y + 8 + rng() * 14); ctx.lineTo(sx + 38 + rng() * 30, y + 14 + rng() * 18); ctx.lineTo(sx + 66 + rng() * 26, y + 22 + rng() * 10); ctx.stroke(); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx + 30, y + 12); ctx.lineTo(sx + 44, y - 4); ctx.stroke(); }
    else if (k < 0.38) { ctx.fillStyle = 'rgba(120,170,220,0.10)'; ctx.beginPath(); ctx.ellipse(sx, y, 34 + rng() * 30, 6 + rng() * 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.ellipse(sx - 8, y - 1, 14, 2, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (k < 0.5) { ctx.fillStyle = 'rgba(190,180,160,0.22)'; ctx.save(); ctx.translate(sx, y); ctx.rotate(rng() * 3); ctx.fillRect(-9, -6, 18, 12); ctx.restore(); }
    else if (k < 0.58) { ctx.fillStyle = 'rgba(110,20,18,0.38)'; ctx.beginPath(); ctx.ellipse(sx, y, 16 + rng() * 26, 4 + rng() * 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(sx + 22 + rng() * 20, y + 6, 6 + rng() * 10, 2 + rng() * 3, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (k < 0.66) { ctx.fillStyle = 'rgba(80,90,100,0.5)'; for (let j = 0; j < 4; j++) ctx.fillRect(sx + rng() * 34, y - 10 + rng() * 18, 3 + rng() * 6, 2 + rng() * 3); }
  }
  // 底部暗角渐变
  ctx.fillStyle = v6Grad(0, H - 90, 0, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); ctx.fillRect(0, H - 90, W, 90);
}

// ---------- 静态街景道具（路灯 / 弃车 / 垃圾袋 / 消防栓 / 铁丝网 / 锥桶），世界锚定，角色身后 ----------
function v6StreetStatic(sc, th) {
  const len = sc.length * PPM;
  // 路灯（每 10.4m）
  for (let wx = 5.6 * PPM; wx < len - 60; wx += 10.4 * PPM) {
    const sx = wx - camX; if (sx < -260 || sx < -260 || sx > W + 260) continue;
    const top = GY - 4.6 * PPM; const on = TH.power !== false; const fl = on ? (Math.sin(gameT * 13 + wx) > 0.95 ? 0.4 : 1) : 0;
    if (on) {
      // 光锥
      const cg = v6Grad(0, top + 14, 0, GY + 40, [[0, `rgba(${th.lamp},${0.22 * fl})`], [0.6, `rgba(${th.lamp},${0.06 * fl})`], [1, `rgba(${th.lamp},0)`]]);
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(sx + 34, top + 14); ctx.lineTo(sx - 120, GY + 44); ctx.lineTo(sx + 250, GY + 44); ctx.lineTo(sx + 78, top + 14); ctx.closePath(); ctx.fill();
      v6Glow(sx + 56, top + 12, 90, th.lamp, 0.5 * fl);
      // 地面光斑
      ctx.fillStyle = `rgba(${th.lamp},${0.07 * fl})`; ctx.beginPath(); ctx.ellipse(sx + 56, GY + 44, 160, 22, 0, 0, Math.PI * 2); ctx.fill();
      // 飞蛾
      for (let m = 0; m < 3; m++) { const a = gameT * (3 + m) + m * 2; ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(sx + 56 + Math.cos(a) * (14 + m * 6), top + 14 + Math.sin(a * 1.7) * 10, 2.5, 2.5); }
    }
    // 灯杆
    ctx.fillStyle = '#1a2128'; ctx.fillRect(sx - 2, top, 10, 4.6 * PPM); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(sx - 2, top, 3, 4.6 * PPM);
    ctx.fillStyle = '#222a32'; ctx.beginPath(); ctx.moveTo(sx + 8, top + 2); ctx.lineTo(sx + 86, top + 2); ctx.lineTo(sx + 86, top + 14); ctx.lineTo(sx + 76, top + 14); ctx.lineTo(sx + 76, top + 10); ctx.lineTo(sx + 8, top + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c3640'; rr(sx + 2, GY - 36, 16, 36, 3); ctx.fill();
    ctx.fillStyle = on ? '#e6f2ff' : '#3a444e'; rr(sx + 50, top + 10, 40, 9, 4); ctx.fill();
    ctx.fillStyle = 'rgba(40,26,16,0.5)'; ctx.fillRect(sx, GY - 120, 4, 96);
  }
  // 弃车 / 垃圾袋 / 消防栓 / 铁丝网（确定性伪随机，世界锚定每 3.4m 一个候选）
  const step = 330;
  v6EachWorld('st' + sc.id, step, (i, sx, rng) => {
    const wx = i * step + 330; if (wx < 380 || wx > len - 300) return;
    const k = rng();
    if (k < 0.22) { // 报废车辆
      const col = ['#3a3f36', '#4a3a32', '#333c48', '#4a4636'][Math.floor(rng() * 4)];
      const flip = rng() < 0.5 ? -1 : 1;
      ctx.save(); ctx.translate(sx, GY + 8); ctx.scale(flip, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, 4, 104, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-94, -18); ctx.lineTo(-88, -56); ctx.lineTo(-50, -60); ctx.lineTo(-28, -94); ctx.lineTo(36, -94); ctx.lineTo(58, -60); ctx.lineTo(96, -54); ctx.lineTo(100, -18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-92, -30, 188, 5);
      ctx.fillStyle = rng() < 0.5 ? 'rgba(130,170,200,0.22)' : '#0a0e12'; ctx.beginPath(); ctx.moveTo(-22, -62); ctx.lineTo(-26, -88); ctx.lineTo(32, -88); ctx.lineTo(50, -62); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0e1114'; ctx.beginPath(); ctx.arc(-56, -16, 20, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(58, -16, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#454c54'; ctx.beginPath(); ctx.arc(-56, -16, 8, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(58, -16, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(-90, -56, 40, 3);
      ctx.fillStyle = 'rgba(110,20,16,0.5)'; ctx.fillRect(-40, -20, 26, 5); // 锈斑
      ctx.restore();
    } else if (k < 0.48) { // 垃圾袋堆
      for (let j = 0; j < 3; j++) { const bx = sx - 40 + j * 36 + rng() * 10, by = GY + 8, r = 20 + rng() * 8; ctx.fillStyle = ['#14181c', '#1b2026', '#101418'][j]; ctx.beginPath(); ctx.ellipse(bx, by - r * 0.7, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.ellipse(bx - r * 0.3, by - r * 1.1, r * 0.3, r * 0.18, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#0a0d10'; ctx.fillRect(bx - 3, by - r * 1.6, 6, 7); }
    } else if (k < 0.6) { // 消防栓
      ctx.fillStyle = '#7a2a22'; rr(sx - 10, GY - 46, 20, 46, 4); ctx.fill(); ctx.fillStyle = '#8f362c'; rr(sx - 13, GY - 52, 26, 10, 4); ctx.fill(); ctx.fillStyle = '#5a1e18'; ctx.fillRect(sx - 17, GY - 34, 34, 7); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(sx - 8, GY - 44, 4, 30);
    } else if (k < 0.74) { // 铁丝网围栏片
      const fw = 150, fh = 96;
      ctx.strokeStyle = '#2a333c'; ctx.lineWidth = 3; ctx.strokeRect(sx - fw / 2, GY - fh, fw, fh);
      ctx.strokeStyle = 'rgba(120,140,160,0.22)'; ctx.lineWidth = 1;
      ctx.save(); ctx.beginPath(); ctx.rect(sx - fw / 2, GY - fh, fw, fh); ctx.clip();
      for (let d = -fh; d < fw; d += 12) { ctx.beginPath(); ctx.moveTo(sx - fw / 2 + d, GY - fh); ctx.lineTo(sx - fw / 2 + d + fh, GY); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx - fw / 2 + d + fh, GY - fh); ctx.lineTo(sx - fw / 2 + d, GY); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#222a32'; ctx.fillRect(sx - fw / 2 - 4, GY - fh - 10, 6, fh + 10); ctx.fillRect(sx + fw / 2 - 2, GY - fh - 10, 6, fh + 10);
    } else if (k < 0.84) { // 锥桶
      ctx.fillStyle = '#c9542a'; ctx.beginPath(); ctx.moveTo(sx - 12, GY + 6); ctx.lineTo(sx - 4, GY - 30); ctx.lineTo(sx + 4, GY - 30); ctx.lineTo(sx + 12, GY + 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8e2d2'; ctx.fillRect(sx - 8, GY - 18, 16, 5);
    } else { // 轮胎 / 木板杂物
      ctx.fillStyle = '#15191e'; ctx.beginPath(); ctx.arc(sx, GY - 6, 20, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#232a31'; ctx.beginPath(); ctx.arc(sx, GY - 6, 9, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// ---------- 撤离门（出口） ----------
function v6ExitDoor(sc) {
  if (!world || world.exitX == null) return;
  const sx = world.exitX * PPM - camX; if (sx < -160 || sx > W + 160) return;
  const near = promptInfo && promptInfo.act === 'exit';
  v6Glow(sx, GY - 90, near ? 200 : 140, '90,230,150', near ? 0.24 : 0.12);
  ctx.fillStyle = '#17251f'; rr(sx - 44, GY - 2.5 * PPM, 88, 2.5 * PPM, 4); ctx.fill();
  ctx.fillStyle = v6Grad(0, GY - 2.4 * PPM, 0, GY, [[0, '#0a1512'], [1, '#122420']]); ctx.fillRect(sx - 34, GY - 2.38 * PPM, 68, 2.38 * PPM);
  ctx.fillStyle = '#2c4a3a'; ctx.fillRect(sx - 34, GY - 2.38 * PPM, 68, 8);
  // 门缝绿光
  ctx.fillStyle = 'rgba(90,230,150,0.18)'; ctx.fillRect(sx - 3, GY - 2.3 * PPM, 6, 2.3 * PPM);
  ctx.fillStyle = 'rgba(90,230,150,0.30)'; ctx.beginPath(); ctx.moveTo(sx - 3, GY); ctx.lineTo(sx - 46, GY + 22); ctx.lineTo(sx + 46, GY + 22); ctx.lineTo(sx + 3, GY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fe0b0'; ctx.beginPath(); ctx.arc(sx + 20, GY - 1.2 * PPM, 4.5, 0, Math.PI * 2); ctx.fill();
  // EXIT 灯箱
  const on = Math.floor(gameT * 2) % 2 === 0;
  ctx.fillStyle = on ? 'rgba(70,225,135,0.95)' : 'rgba(40,150,90,0.72)'; rr(sx - 52, GY - 3.08 * PPM, 104, 32, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,20,0.8)'; ctx.lineWidth = 2; rr(sx - 52, GY - 3.08 * PPM, 104, 32, 7); ctx.stroke();
  text('撤离 EXIT', sx, GY - 3.08 * PPM + 17, '#04140c', 18, 'center', 900);
  text('← 离开街区', sx, GY - 3.08 * PPM + 52, 'rgba(150,240,190,0.75)', 13, 'center', 700);
}

// ---------- 流浪商人（v6：行走的骨架 + 推车 + 马灯） ----------
function v5DrawMerchant(m) {
  if (!world || !m) return;
  const sx = m.x * PPM - camX; if (sx < -200 || sx > W + 200) return;
  const near = promptInfo && promptInfo.act === 'npc';
  const bob = Math.sin(gameT * 1.7) * 1.6;
  if (near) v6Glow(sx, GY - 70, 190, '255,206,110', 0.20);
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(sx, GY + 6, 52, 8, 0, 0, Math.PI * 2); ctx.fill();
  // 手推货车（在身后）
  ctx.save(); ctx.translate(sx + 62, GY);
  ctx.fillStyle = '#3a2c1e'; rr(-34, -52, 70, 40, 4); ctx.fill(); ctx.fillStyle = '#57422c'; ctx.fillRect(-34, -52, 70, 7);
  ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-34, -46); ctx.lineTo(-62, -90); ctx.stroke();
  const goods = [['#c9a24a', -24, -74], ['#b5573a', -4, -82], ['#5a8a6a', 14, -72], ['#7a8a9a', 26, -60]];
  for (const [c2, gx, gy] of goods) { ctx.fillStyle = c2; rr(gx, gy, 22, 24, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(gx + 2, gy + 3, 18, 3); }
  ctx.fillStyle = '#16191d'; ctx.beginPath(); ctx.arc(-14, 2, 15, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(26, 2, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a4048'; ctx.beginPath(); ctx.arc(-14, 2, 5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(26, 2, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 马灯
  ctx.strokeStyle = '#14181c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 46, GY - 150); ctx.lineTo(sx - 46, GY - 96); ctx.stroke();
  v6Glow(sx - 46, GY - 88, 120, '255,196,110', 0.34 + 0.04 * Math.sin(gameT * 5));
  ctx.fillStyle = '#2a2018'; rr(sx - 53, GY - 100, 14, 6, 2); ctx.fill(); rr(sx - 53, GY - 74, 14, 6, 2); ctx.fill();
  ctx.fillStyle = '#ffcf6a'; rr(sx - 50, GY - 94, 8, 20, 3); ctx.fill();
  // 老陈（分段骨架，静立，双手拢袖）
  ctx.save(); ctx.translate(sx, GY); ctx.scale(1.12, 1.12);
  const t = gameT * 1.7; const br = Math.sin(t) * 1.6;
  const OL = '#0c1116';
  const limb = (x1, y1, x2, y2, w, c) => { ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = w + 4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  // 腿
  limb(-2, -54, -5, -27, 11, '#2f3944'); limb(-5, -27, -6, -4, 10, '#2f3944');
  limb(4, -54, 6, -27, 11, '#3a4550'); limb(6, -27, 7, -4, 10, '#3a4550');
  ctx.fillStyle = '#191d22'; rr(-13, -7, 18, 8, 3); ctx.fill(); rr(1, -7, 18, 8, 3); ctx.fill();
  // 军大衣躯干
  v6Poly([[-15, -54], [-17 + br * 0.3, -88], [0, -96 + br * 0.4], [16, -88], [15, -54]], '#586a4a', OL, 3.2);
  v6Poly([[-15, -54], [-17, -88], [-6, -92], [-8, -54]], '#46563a');
  ctx.fillStyle = '#2c3626'; ctx.fillRect(-15, -64, 30, 5); ctx.fillStyle = '#c9a24a'; ctx.fillRect(-2, -62, 5, 5); ctx.fillRect(-2, -48, 5, 5);
  // 袖手（两臂在身前交叠）
  limb(-15, -86 + br * 0.3, -6, -66, 10, '#4a5a3e'); limb(16, -86, 4, -66, 10, '#586a4a');
  ctx.fillStyle = '#d7b08a'; circle(0, -64, 5.5); ctx.fill();
  // 头（帽 + 胡须）
  ctx.fillStyle = OL; circle(0, -110 + br * 0.4, 20.5); ctx.fill();
  ctx.fillStyle = '#d7b08a'; circle(0, -110 + br * 0.4, 17.5); ctx.fill();
  limb(0, -111 + br * 0.4, 0.1, -110 + br * 0.4, 33, '#c9a37d');
  ctx.fillStyle = '#c9a37d'; circle(0, -110 + br * 0.4, 17); ctx.fill();
  ctx.fillStyle = '#3a4350'; ctx.beginPath(); ctx.arc(0, -116 + br * 0.4, 19.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillRect(-24, -118 + br * 0.4, 48, 6);
  ctx.fillStyle = '#6a7684'; rr(-22, -118 + br * 0.4, 44, 5, 2); ctx.fill();
  ctx.fillStyle = '#e8e4dc'; rr(-13, -105 + br * 0.4, 26, 9, 4); ctx.fill(); // 白胡须
  ctx.fillStyle = '#1a1a1a'; circle(-6, -112 + br * 0.4, 1.8); ctx.fill(); circle(7, -112 + br * 0.4, 1.8); ctx.fill();
  ctx.restore();
  // 名牌
  ctx.fillStyle = 'rgba(14,10,8,0.86)'; rr(sx - 58, GY - 196, 116, 24, 6); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.65)'; ctx.lineWidth = 1.4; rr(sx - 58, GY - 196, 116, 24, 6); ctx.stroke();
  text('流浪商人 · 老陈', sx, GY - 183.5, '#ffe2a8', 13, 'center', 800);
  if (S.npcQuest && S.npcQuest.prog >= S.npcQuest.need) { ctx.fillStyle = Math.floor(gameT * 2.5) % 2 ? '#ffd66a' : '#ff9a3a'; circle(sx + 44, GY - 208, 9); ctx.fill(); text('!', sx + 44, GY - 207, '#2a1a04', 15, 'center', 900); }
}

// ---------- 室内入口门（街区尽头 → 子场景）/ 室内后门（撤离） ----------
function v5DrawInteriorDoor() {
  if (!world) return;
  const sc = SCENES[S.sceneId]; let dx = null, label = '', col = '#ffd66a';
  if (V5_INTERIOR[S.sceneId]) { dx = 1.15; label = '◀ 后门 · 撤离'; col = '#9fe8a0'; }
  else if (!V5_PARENT[S.sceneId] && S.sceneId !== 'safehouse') { dx = sc.length - 1.05; label = '进屋深入 ▶'; col = '#ffd66a'; }
  if (dx === null) return;
  const sx = dx * PPM - camX; if (sx < -160 || sx > W + 160) return;
  const near = promptInfo && (promptInfo.act === 'inner' || (promptInfo.act === 'exit' && V5_INTERIOR[S.sceneId]));
  v6Glow(sx, GY - 70, near ? 190 : 130, col === '#9fe8a0' ? '120,230,150' : '255,206,110', near ? 0.26 : 0.12);
  // 门框
  ctx.fillStyle = '#241c14'; rr(sx - 56, GY - 2.34 * PPM, 112, 2.34 * PPM, 3); ctx.fill();
  ctx.fillStyle = '#3a2c20'; ctx.fillRect(sx - 62, GY - 2.38 * PPM, 124, 12);
  // 门洞（黑）
  ctx.fillStyle = v6Grad(0, GY - 2.2 * PPM, 0, GY, [[0, '#15100c'], [0.6, '#050607'], [1, '#0d1218']]); ctx.fillRect(sx - 46, GY - 2.2 * PPM, 92, 2.2 * PPM);
  // 半开的木门
  ctx.fillStyle = '#5c4630'; v6Poly([[sx - 46, GY - 2.2 * PPM], [sx - 8, GY - 2.06 * PPM], [sx - 8, GY - 8], [sx - 46, GY]], '#5c4630', '#1a120c', 2.5);
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; for (let k = 0; k < 4; k++) ctx.fillRect(sx - 42, GY - 2.0 * PPM + 18 + k * 42, 28, 4);
  ctx.fillStyle = '#ffd66a'; circle(sx - 14, GY - 1.05 * PPM, 4); ctx.fill();
  // 门内透出的光
  ctx.fillStyle = col === '#9fe8a0' ? 'rgba(120,230,150,0.10)' : 'rgba(255,206,110,0.12)'; ctx.beginPath(); ctx.moveTo(sx + 20, GY - 2.2 * PPM); ctx.lineTo(sx + 46, GY - 2.2 * PPM); ctx.lineTo(sx + 120, GY + 14); ctx.lineTo(sx + 16, GY + 14); ctx.closePath(); ctx.fill();
  // 招牌
  ctx.fillStyle = 'rgba(14,10,8,0.9)'; rr(sx - 66, GY - 2.72 * PPM, 132, 26, 6); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; rr(sx - 66, GY - 2.72 * PPM, 132, 26, 6); ctx.stroke();
  text(label, sx, GY - 2.72 * PPM + 13.5, col, 13.5, 'center', 800);
  if (!near) { const off = Math.floor(gameT * 3) % 2 ? 4 : -1; ctx.fillStyle = col; ctx.beginPath(); if (V5_INTERIOR[S.sceneId]) { ctx.moveTo(sx - 100 + off, GY - 60); ctx.lineTo(sx - 86 + off, GY - 68); ctx.lineTo(sx - 86 + off, GY - 52); } else { ctx.moveTo(sx + 100 - off, GY - 60); ctx.lineTo(sx + 86 - off, GY - 68); ctx.lineTo(sx + 86 - off, GY - 52); } ctx.closePath(); ctx.fill(); }
}

// ---------- 前景层（parallax 1.22）：底部黑色剪影杂物 + 顶部垂落电线，增强景深 ----------
function v6Foreground(sc, th) {
  const par = 1.22;
  // 顶部垂线
  ctx.strokeStyle = 'rgba(3,5,8,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  v6EachPar('fgwire' + sc.id, 520, 1.1, (i, sx, rng) => {
    const y0 = 0, len = 90 + rng() * 130; ctx.beginPath(); ctx.moveTo(sx, y0); ctx.quadraticCurveTo(sx + 40 + rng() * 30, len * 1.25, sx + 96 + rng() * 40, len * 0.72); ctx.stroke();
  });
  ctx.lineCap = 'butt';
  // 底部剪影
  v6EachPar('fg' + sc.id, 410, par, (i, sx, rng) => {
    const k = rng();
    if (k < 0.4) { // 垃圾袋剪影
      ctx.fillStyle = th.fg; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(sx + j * 44, H - 6, 34 + rng() * 10, 30 + rng() * 10, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (k < 0.62) { // 护栏/铁链剪影（低矮不挡角色）
      ctx.fillStyle = th.fg; ctx.fillRect(sx, H - 34, 150, 6); for (let j = 0; j < 6; j++) ctx.fillRect(sx + j * 28, H - 36, 5, 36);
    } else if (k < 0.8) { // 草丛
      ctx.strokeStyle = th.fg; ctx.lineWidth = 3; for (let j = 0; j < 9; j++) { ctx.beginPath(); ctx.moveTo(sx + j * 7, H); ctx.quadraticCurveTo(sx + j * 7 + (rng() - 0.5) * 16, H - 20, sx + j * 7 + (rng() - 0.5) * 24, H - 26 - rng() * 16); ctx.stroke(); }
    } else { // 碎石 / 纸箱剪影
      ctx.fillStyle = th.fg; ctx.fillRect(sx, H - 30, 48, 30); ctx.fillRect(sx + 6, H - 40, 34, 12);
    }
  });
}

// ---------- 街区主渲染（v6） ----------
function drawDistrict() {
  const sc = SCENES[S.sceneId]; if (!sc || !world) return;
  if (sc.interior) { v6DrawInterior(sc); return; }
  const th = v6Theme(sc);
  v6Sky(th, sc);
  v6Skyline(th, 0.07, 0); v6Skyline(th, 0.16, 1);
  v6FogBand(GY - 260, 220, th.haze, 0.08);
  v6Skyline(th, 0.30, 2);
  v6MidRuins(sc, th);
  v6Facades(sc, th);
  v6WallHoles();
  v6Ground(sc, th);
  v6StreetStatic(sc, th);
  v6ExitDoor(sc);
  // 可交互容器（后/前排按类型）
  for (const n of world.nodes) if (n.kind === 'shutter' || n.kind === 'shelf' || n.kind === 'cooler' || n.kind === 'armory' || n.kind === 'locker') drawNode(n);
  for (const f of world.fixtures) if (f.type === 'barrel' || f.type === 'car' || f.type === 'vending') drawFixture(f);
  for (const n of world.nodes) if (!(n.kind === 'shutter' || n.kind === 'shelf' || n.kind === 'cooler' || n.kind === 'armory' || n.kind === 'locker')) drawNode(n);
  for (const f of world.fixtures) if (!(f.type === 'barrel' || f.type === 'car' || f.type === 'vending')) drawFixture(f);
  v5DrawInteriorDoor();
  if (world.merchant) v5DrawMerchant(world.merchant);
  // 角色：尸体先画，活体按 x 排序
  if (typeof v17DrawCorpses === 'function') v17DrawCorpses(); else for (const z of zombies) if (z.dead) drawZombie(z);
  const alive = zombies.filter(z => !z.dead).sort((a, b) => a.x - b.x);
  // 与玩家前后穿插：玩家按自身 x 插入
  let drewP = false;
  for (const z of alive) { if (!drewP && z.x > P.x) { drawPlayer(); drewP = true; } drawZombie(z); }
  if (!drewP) drawPlayer();
  drawWorldFX();
  v6Foreground(sc, th);
  drawWeather();
  v6Vignette(0.5);
  drawPrompt();
}

// ---------- 室内子场景（v6）：瓷砖墙 / 管道 / 吊灯 / 货架剪影 / 地砖 / 前景立柱 ----------
function v6DrawInterior(sc) {
  const th = v6Theme(sc); const pal = (V5_PARENT && V6_THEME[V5_PARENT[sc.id]]) || th;
  // 后墙
  ctx.fillStyle = v6Grad(0, 0, 0, GY, [[0, '#07090b'], [0.35, '#12161a'], [1, '#1c1e20']]); ctx.fillRect(0, 0, W, GY);
  // 墙砖（世界锚定）
  { const tw = 96, thh = 48; const ox = -((camX % tw) + tw) % tw; ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
    for (let y = GY - thh; y > 60; y -= thh) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); const off = (Math.round((GY - y) / thh) % 2) * (tw / 2); for (let x = ox + off; x < W + tw; x += tw) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - thh); ctx.stroke(); } }
    // 污渍
    for (let i = 0; i < 10; i++) { const rng = v6Seed(sc.id + '-st' + i); const sx = rng() * W * 1.6 - ((camX * 0.4) % (W * 0.6)); ctx.fillStyle = `rgba(0,0,0,${0.08 + rng() * 0.1})`; ctx.beginPath(); ctx.ellipse(sx, 120 + rng() * 360, 30 + rng() * 60, 20 + rng() * 40, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  // 墙裙 + 腰线
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(0, GY - 92, W, 92); ctx.fillStyle = pal.trim; ctx.globalAlpha = 0.55; ctx.fillRect(0, GY - 94, W, 5); ctx.globalAlpha = 1;
  // 天花板管线
  ctx.fillStyle = '#0a0e11'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#1a222a'; ctx.fillRect(0, 30, W, 8); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 30, W, 2);
  { const ox = -((camX % 260) + 260) % 260; for (let x = ox; x < W + 260; x += 260) { ctx.fillStyle = '#202a32'; ctx.fillRect(x, 26, 14, 16); } }
  // 中景货架剪影（视差 0.55）
  v6EachPar('inwall' + sc.id, 300, 0.55, (i, sx, rng) => {
    const h = 180 + rng() * 70, w = 120 + rng() * 50; ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(sx, GY - h, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; for (let k = 1; k < 4; k++) ctx.fillRect(sx + 8, GY - h + k * h / 4, w - 16, 5);
    for (let k = 0; k < 5; k++) { if (rng() < 0.6) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '120,110,90' : '80,100,110'},0.20)`; ctx.fillRect(sx + 12 + k * (w - 24) / 5, GY - h + 12 + (k % 3) * h / 4, 16, 22); } }
  });
  // 吊灯（世界锚定，每 330px 一盏冷白灯管，偶有闪烁）
  v6EachWorld('inlamp' + sc.id, 330, (i, sx, rng) => {
    if (sx < -180 || sx > W + 180) return;
    const fl = (i % 3 === 1 && Math.sin(gameT * 0.9) > 0.55) || Math.sin(gameT * 17 + i * 2.3) > 0.96 ? 0.35 : 1;
    const on = TH.power !== false || true;
    v6Glow(sx, 72, 240, th.lamp, 0.20 * fl);
    ctx.strokeStyle = '#0d1216'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 40, 44); ctx.lineTo(sx - 40, 66); ctx.moveTo(sx + 40, 44); ctx.lineTo(sx + 40, 66); ctx.stroke();
    ctx.fillStyle = '#1b232a'; rr(sx - 58, 62, 116, 10, 3); ctx.fill();
    ctx.fillStyle = `rgba(232,242,250,${0.9 * fl})`; rr(sx - 48, 70, 96, 6, 3); ctx.fill();
    const cg = v6Grad(0, 72, 0, GY + 30, [[0, `rgba(${th.lamp},${0.16 * fl})`], [1, `rgba(${th.lamp},0)`]]);
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(sx - 48, 74); ctx.lineTo(sx + 48, 74); ctx.lineTo(sx + 210, GY + 34); ctx.lineTo(sx - 210, GY + 34); ctx.closePath(); ctx.fill();
  });
  // 地板（地砖透视）
  ctx.fillStyle = v6Grad(0, GY, 0, H, [[0, th.road[0]], [0.5, '#15120f'], [1, th.road[1]]]); ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = '#3a3a36'; ctx.fillRect(0, GY - 3, W, 5); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(0, GY - 3, W, 1.5);
  { const step = 84; const p0 = Math.floor((camX - step) / step) * step; ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 2;
    for (let wx = p0; wx < camX + W + step; wx += step) { const sx = wx - camX; ctx.beginPath(); ctx.moveTo(sx, GY + 2); ctx.lineTo(sx - 22, H); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1; for (let k = 1; k < 5; k++) { const yy = GY + k * 26; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); } }
  // 警戒黄线（地面）
  { const st = 336; const p0 = Math.floor((camX - st) / st) * st; for (let wx = p0; wx < camX + W + st; wx += st) { const sx = wx - camX; ctx.fillStyle = 'rgba(220,180,60,0.42)'; ctx.fillRect(sx, GY + 20, 150, 4); } }
  // 物件
  for (const f of world.fixtures) if (f.type === 'barrel') drawFixture(f);
  for (const n of world.nodes) if (n.kind === 'shutter' || n.kind === 'armory' || n.kind === 'locker' || n.kind === 'shelf') drawNode(n);
  for (const f of world.fixtures) if (f.type !== 'barrel') drawFixture(f);
  for (const n of world.nodes) if (!(n.kind === 'shutter' || n.kind === 'armory' || n.kind === 'locker' || n.kind === 'shelf')) drawNode(n);
  v5DrawInteriorDoor();
  if (world.exitX != null) v6ExitDoor(sc);
  if (world.merchant) v5DrawMerchant(world.merchant);
  if (typeof v17DrawCorpses === 'function') v17DrawCorpses(); else for (const z of zombies) if (z.dead) drawZombie(z);
  const alive = zombies.filter(z => !z.dead).sort((a, b) => a.x - b.x);
  let drewP = false; for (const z of alive) { if (!drewP && z.x > P.x) { drawPlayer(); drewP = true; } drawZombie(z); } if (!drewP) drawPlayer();
  drawWorldFX();
  // 前景立柱（parallax 1.25）
  v6EachPar('inpillar' + sc.id, 560, 1.25, (i, sx, rng) => {
    if (i % 2 !== 0) return; const w = 46; const g = ctx.createLinearGradient(sx, 0, sx + w, 0); g.addColorStop(0, '#040607'); g.addColorStop(0.5, '#0b1014'); g.addColorStop(1, '#040607');
    ctx.fillStyle = g; ctx.fillRect(sx, 0, w, H); ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(sx + 6, 0, 4, H);
  });
  drawWeather();
  v6Vignette(0.55);
  drawPrompt();
}

// =====================================================================================
//  道具重绘（v6）：安全屋家具 / 街区容器 / 场景装置
// =====================================================================================
function v6Shadow(sx, rx, ry) { ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(sx, GY + 6, rx, ry || 7, 0, 0, Math.PI * 2); ctx.fill(); }
function v6OutlineRR(x, y, w, h, r, fill, lw) { ctx.fillStyle = fill; rr(x, y, w, h, r); ctx.fill(); ctx.strokeStyle = 'rgba(4,6,9,0.85)'; ctx.lineWidth = lw || 2.5; rr(x, y, w, h, r); ctx.stroke(); }

function drawStation(st) {
  if (st.act === 'npc') { drawNpcStation(st); return; }
  const sx = st.x * PPM - camX; if (sx < -260 || sx > W + 260) return;
  const near = promptInfo && (promptInfo.act === st.act || (st.act === 'board' && promptInfo.act === 'radio'));
  const OL = 'rgba(4,6,9,0.9)';
  // 被提示时的地面光晕
  if (near) { const gg = ctx.createRadialGradient(sx, GY - 4, 6, sx, GY - 4, 130); gg.addColorStop(0, 'rgba(255,214,106,0.26)'); gg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 140, GY - 60, 280, 70); }
  ctx.save(); ctx.lineJoin = 'round';
  if (st.act === 'bed') {
    v6Shadow(sx, 138, 10);
    // 床架
    v6OutlineRR(sx - 136, GY - 78, 14, 78, 3, '#3c2a1c', 3); v6OutlineRR(sx + 122, GY - 42, 12, 42, 3, '#33241a', 3);
    ctx.fillStyle = '#4a3524'; rr(sx - 132, GY - 46, 260, 14, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3; rr(sx - 132, GY - 46, 260, 14, 3); ctx.stroke();
    // 床垫
    v6OutlineRR(sx - 126, GY - 60, 250, 20, 8, '#b9b2a0', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(sx - 122, GY - 58, 242, 5, 3); ctx.fill();
    // 枕头
    v6OutlineRR(sx - 130, GY - 76, 62, 24, 9, '#e6e0d0', 3);
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; rr(sx - 118, GY - 68, 40, 6, 3); ctx.fill();
    // 被子（按床铺等级换色 + 褶皱 + 垂边）
    const lv = facLv('bed'); const cols = ['#5a4a6a', '#4a5a7a', '#3f6a6a', '#6a5a3a', '#7a3a3a'];
    const bc = cols[clamp(lv, 1, 5) - 1];
    v6Poly([[sx - 64, GY - 62], [sx + 124, GY - 62], [sx + 128, GY - 44], [sx + 124, GY - 22], [sx - 60, GY - 24], [sx - 66, GY - 40]], bc, OL, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; v6Poly([[sx - 64, GY - 62], [sx + 124, GY - 62], [sx + 126, GY - 54], [sx - 65, GY - 54]], 'rgba(255,255,255,0.09)');
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sx - 30 + k * 50, GY - 60); ctx.quadraticCurveTo(sx - 22 + k * 50, GY - 42, sx - 30 + k * 50, GY - 24); ctx.stroke(); }
    // 床下收纳箱
    v6OutlineRR(sx + 30, GY - 20, 70, 18, 3, '#2f3a44', 2.5); ctx.fillStyle = '#c9a24a'; ctx.fillRect(sx + 58, GY - 15, 14, 5);
    // 等级点
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k < lv ? '#ffd66a' : 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(sx - 124 + k * 13, GY - 96, 4, 0, Math.PI * 2); ctx.fill(); }
    if (S.rest < 35 || S.hp < maxHp() * 0.4) { ctx.fillStyle = Math.floor(gameT * 2.2) % 2 ? '#ffd66a' : '#ff9a3a'; ctx.beginPath(); ctx.arc(sx + 104, GY - 88, 10, 0, Math.PI * 2); ctx.fill(); text('!', sx + 104, GY - 87, '#2a1a04', 14, 'center', 900); }
    text('床铺 · 睡眠', sx, GY + 22, 'rgba(200,210,218,0.6)', 13, 'center', 700);
  } else if (st.act === 'desk') {
    v6Shadow(sx, 110, 8);
    // 桌子
    v6OutlineRR(sx - 100, GY - 96, 200, 16, 4, '#5a4630', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(sx - 96, GY - 94, 192, 4);
    v6OutlineRR(sx - 92, GY - 80, 78, 80, 3, '#46362a', 3); v6OutlineRR(sx + 14, GY - 80, 78, 80, 3, '#46362a', 3);
    ctx.fillStyle = '#2a2018'; ctx.fillRect(sx - 86, GY - 62, 66, 4); ctx.fillRect(sx + 20, GY - 62, 66, 4);
    ctx.fillStyle = '#c9a24a'; circle(sx - 20, GY - 42, 4); ctx.fill(); circle(sx + 22, GY - 42, 4); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(sx - 6, GY - 80, 10, 80);
    // 台灯 + 光锥
    ctx.fillStyle = '#2a3038'; rr(sx - 86, GY - 104, 22, 10, 3); ctx.fill(); ctx.fillRect(sx - 76, GY - 140, 5, 38);
    v6Poly([[sx - 98, GY - 136], [sx - 54, GY - 136], [sx - 62, GY - 160], [sx - 90, GY - 160]], '#c9a24a', OL, 2.5);
    const lg = ctx.createLinearGradient(0, GY - 136, 0, GY); lg.addColorStop(0, 'rgba(255,214,130,0.28)'); lg.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(sx - 62, GY - 134); ctx.lineTo(sx - 90, GY - 134); ctx.lineTo(sx + 40, GY - 96); ctx.lineTo(sx + 70, GY - 96); ctx.closePath(); ctx.fill();
    v6Glow(sx - 76, GY - 130, 110, '255,206,120', 0.22);
    // 摊开的书
    ctx.fillStyle = '#e8e0c8'; ctx.beginPath(); ctx.moveTo(sx + 6, GY - 98); ctx.lineTo(sx + 40, GY - 102); ctx.lineTo(sx + 74, GY - 98); ctx.lineTo(sx + 72, GY - 96.5); ctx.lineTo(sx + 6, GY - 96.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c0a4'; ctx.fillRect(sx + 38, GY - 100, 4, 3);
    // 椅子
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx + 78, GY - 40); ctx.lineTo(sx + 78, GY); ctx.moveTo(sx + 78, GY - 40); ctx.lineTo(sx + 112, GY - 40); ctx.moveTo(sx + 112, GY - 40); ctx.lineTo(sx + 112, GY); ctx.moveTo(sx + 112, GY - 40); ctx.lineTo(sx + 116, GY - 96); ctx.stroke();
    ctx.fillStyle = '#4a3a2a'; rr(sx + 76, GY - 44, 40, 7, 3); ctx.fill(); rr(sx + 104, GY - 98, 12, 36, 4); ctx.fill();
    // 属性点提示徽章
    if (S.attrPoints > 0 || S.skillPoints > 0) { const b = Math.floor(gameT * 2.2) % 2; ctx.fillStyle = b ? '#ffd66a' : '#ff9a3a'; ctx.beginPath(); ctx.arc(sx + 6, GY - 120, 11, 0, Math.PI * 2); ctx.fill(); text('+', sx + 6, GY - 119, '#2a1a04', 16, 'center', 900); }
    text('书桌 · 属性 / 技能', sx, GY + 22, 'rgba(200,210,218,0.6)', 13, 'center', 700);
  } else if (st.act === 'bench') {
    v6Shadow(sx, 120, 8);
    // 工具挂板
    v6OutlineRR(sx - 104, GY - 2.0 * PPM, 208, 96, 4, '#2f3a42', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) ctx.fillRect(sx - 96 + c * 24, GY - 2.0 * PPM + 12 + r * 26, 3, 3);
    // 挂在板上的工具（扳手/锤/锯/钳）
    ctx.fillStyle = '#9aa6b2'; rr(sx - 84, GY - 146, 7, 40, 3); ctx.fill(); ctx.beginPath(); ctx.arc(sx - 80.5, GY - 150, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2f3a42'; ctx.beginPath(); ctx.arc(sx - 80.5, GY - 150, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a47a46'; ctx.fillRect(sx - 50, GY - 150, 6, 46); ctx.fillStyle = '#5a6670'; ctx.fillRect(sx - 62, GY - 154, 30, 14);
    ctx.fillStyle = '#8f9aa6'; ctx.beginPath(); ctx.moveTo(sx - 14, GY - 148); ctx.lineTo(sx + 34, GY - 146); ctx.lineTo(sx + 40, GY - 134); ctx.lineTo(sx + 34, GY - 140); ctx.lineTo(sx - 14, GY - 140); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5573a'; ctx.fillRect(sx + 56, GY - 148, 8, 42); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(sx + 54, GY - 152, 34, 8); ctx.fillRect(sx + 66, GY - 108, 6, 20);
    ctx.fillStyle = '#c9a24a'; rr(sx + 82, GY - 150, 12, 26, 2); ctx.fill();
    // 工作台
    v6OutlineRR(sx - 106, GY - 82, 212, 18, 4, '#7a5a38', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(sx - 100, GY - 80, 200, 4);
    v6OutlineRR(sx - 100, GY - 64, 88, 64, 3, '#4a3826', 3); v6OutlineRR(sx + 12, GY - 64, 88, 64, 3, '#4a3826', 3);
    ctx.fillStyle = '#2a2018'; ctx.fillRect(sx - 92, GY - 44, 72, 4); ctx.fillRect(sx + 20, GY - 44, 72, 4); ctx.fillStyle = '#c9a24a'; circle(sx - 24, GY - 26, 4); ctx.fill(); circle(sx + 26, GY - 26, 4); ctx.fill();
    // 台钳 + 电路板 + 小零件
    v6OutlineRR(sx - 96, GY - 108, 36, 26, 4, '#5a6670', 2.5); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(sx - 104, GY - 106, 12, 9); ctx.fillRect(sx - 74, GY - 106, 12, 9);
    ctx.fillStyle = '#2e6a4a'; rr(sx - 28, GY - 90, 40, 8, 2); ctx.fill(); ctx.fillStyle = '#7fd86a'; ctx.fillRect(sx - 22, GY - 88, 6, 3); ctx.fillRect(sx - 8, GY - 88, 10, 3);
    ctx.fillStyle = '#b8862a'; rr(sx + 30, GY - 92, 26, 10, 2); ctx.fill(); ctx.fillStyle = '#8a9098'; rr(sx + 64, GY - 96, 18, 14, 2); ctx.fill();
    // 等级点
    const lv = facLv('workbench'); for (let k = 0; k < 5; k++) { ctx.fillStyle = k < lv ? '#ffd66a' : 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(sx - 54 + k * 27, GY - 2.0 * PPM - 14, 5, 0, Math.PI * 2); ctx.fill(); }
    text('工作台 · 制作 / 维修', sx, GY + 22, 'rgba(200,210,218,0.6)', 13, 'center', 700);
    if (near) { v6Glow(sx, GY - 60, 150, '255,206,110', 0.10); }
  } else if (st.act === 'stash') {
    v6Shadow(sx, 116, 8);
    // 储物柜（金属双开门）
    v6OutlineRR(sx - 96, GY - 136, 192, 136, 4, '#3a4a56', 3);
    ctx.fillStyle = v6Grad(0, GY - 136, 0, GY, [[0, 'rgba(255,255,255,0.10)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.30)']]); rr(sx - 96, GY - 136, 192, 136, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, GY - 132); ctx.lineTo(sx, GY - 4); ctx.stroke();
    for (let r = 0; r < 4; r++) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(sx - 84, GY - 124 + r * 30, 70, 5, 2); ctx.fill(); rr(sx + 14, GY - 124 + r * 30, 70, 5, 2); ctx.fill(); }
    // 挂锁/转轮 + 把手
    ctx.fillStyle = '#c9a24a'; circle(sx - 16, GY - 70, 8); ctx.fill(); ctx.fillStyle = '#2a2218'; circle(sx - 16, GY - 70, 3); ctx.fill();
    ctx.fillStyle = '#9aa6b2'; rr(sx + 8, GY - 86, 7, 30, 3); ctx.fill(); rr(sx - 15, GY - 86, 7, 30, 3); ctx.fill();
    // 箱堆（容量越大堆越多）
    const lv = facLv('storage'); const boxes = 2 + lv;
    for (let k = 0; k < boxes; k++) { const bx = sx + 104 + (k % 2) * 34, by = GY - 30 - Math.floor(k / 2) * 28; v6OutlineRR(bx, by, 32, 28, 3, ['#8a6a42', '#7a5a3a', '#96764e'][k % 3], 2.5); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(bx + 2, by + 12, 28, 3); }
    // 等级点
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k < lv ? '#ffd66a' : 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(sx - 54 + k * 27, GY - 150, 5, 0, Math.PI * 2); ctx.fill(); }
    text('储物箱 · 仓库', sx, GY + 22, 'rgba(200,210,218,0.6)', 13, 'center', 700);
  } else if (st.act === 'board') {
    v6Shadow(sx, 108, 7);
    // 支架
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx - 86, GY - 60); ctx.lineTo(sx - 94, GY); ctx.moveTo(sx - 86, GY - 60); ctx.lineTo(sx - 78, GY); ctx.moveTo(sx + 86, GY - 60); ctx.lineTo(sx + 94, GY); ctx.moveTo(sx + 86, GY - 60); ctx.lineTo(sx + 78, GY); ctx.stroke();
    // 软木板
    v6OutlineRR(sx - 98, GY - 176, 196, 122, 6, '#6a4a2c', 3);
    ctx.fillStyle = '#8a6a42'; rr(sx - 92, GY - 170, 184, 110, 4); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; for (let k = 0; k < 40; k++) { const r = v6Seed('cork' + k); ctx.fillRect(sx - 90 + r() * 178, GY - 168 + r() * 104, 3, 3); }
    // 便签 + 图钉 + 红线
    const notes = [['-64', '-158', '#e8e0c8'], ['-22', '-150', '#f0e6b0'], ['28', '-160', '#e0e8f0'], ['62', '-140', '#f0d8d0'], ['-40', '-120', '#e8e0c8'], ['16', '-118', '#dfeede']];
    for (const [nx, ny, c2] of notes) { ctx.save(); ctx.translate(sx + +nx, GY + +ny); ctx.rotate(((nx.charCodeAt(0) % 5) - 2) * 0.04); ctx.fillStyle = c2; ctx.fillRect(0, 0, 30, 26); ctx.fillStyle = 'rgba(40,40,40,0.5)'; ctx.fillRect(4, 8, 22, 2); ctx.fillRect(4, 13, 16, 2); ctx.fillStyle = '#d94a4a'; circle(15, 3, 3); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = 'rgba(200,50,40,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - 50, GY - 155); ctx.lineTo(sx - 8, GY - 147); ctx.lineTo(sx + 42, GY - 157); ctx.stroke();
    // 无线电（小桌台上）
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(sx + 52, GY - 70, 58, 10); ctx.fillStyle = '#2a2018'; ctx.fillRect(sx + 58, GY - 60, 6, 60); ctx.fillRect(sx + 98, GY - 60, 6, 60);
    v6OutlineRR(sx + 56, GY - 104, 48, 34, 4, '#4a5560', 2.5);
    ctx.fillStyle = '#12181e'; rr(sx + 62, GY - 98, 22, 12, 2); ctx.fill(); ctx.fillStyle = Math.floor(gameT * 2) % 2 ? '#7fe0a0' : '#3a8a5a'; ctx.fillRect(sx + 64, GY - 96, 18, 8);
    ctx.fillStyle = '#c9a24a'; circle(sx + 92, GY - 86, 5); ctx.fill();
    ctx.strokeStyle = '#9aa6b2'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx + 96, GY - 104); ctx.lineTo(sx + 108, GY - 150); ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,106,0.8)'; circle(sx + 108, GY - 152, 3.5); ctx.fill();
    // 情报波纹
    for (let k = 0; k < 2; k++) { const p = ((gameT * 0.7 + k * 0.5) % 1); ctx.strokeStyle = `rgba(255,214,106,${0.5 * (1 - p)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + 108, GY - 152, 6 + p * 20, -2.4, -0.8); ctx.stroke(); }
    if (S.quests && S.quests.some(q => !q.claimed) && S.quests.some(q => q.prog >= q.need)) { ctx.fillStyle = Math.floor(gameT * 2.2) % 2 ? '#ffd66a' : '#ff9a3a'; ctx.beginPath(); ctx.arc(sx + 92, GY - 186, 10, 0, Math.PI * 2); ctx.fill(); text('!', sx + 92, GY - 185, '#2a1a04', 14, 'center', 900); }
    text('任务板 · 无线电', sx, GY + 22, 'rgba(200,210,218,0.6)', 13, 'center', 700);
  }
  ctx.restore();
  if (near) v6InteractHint(sx, GY - 190, true, 0);
}

// =====================================================================================
//  容器重绘（v6）：不再是“写着名字的纯色矩形”——每个容器有轮廓、阴影、高光、破损细节
// =====================================================================================
function drawNode(n) {
  const sz = KIND_SIZE[n.kind] || [1.1, 1.2]; const wpx = sz[0] * PPM, hpx = sz[1] * PPM;
  const sx = n.x * PPM - camX; if (sx + wpx / 2 < -40 || sx - wpx / 2 > W + 40) return;
  const x0 = sx - wpx / 2, y0 = GY - hpx; const OL = 'rgba(4,6,9,0.9)';
  const near = promptInfo && promptInfo.node === n && !n.opened;
  ctx.save(); ctx.lineJoin = 'round'; if (n.opened) ctx.globalAlpha = 0.72;
  if (near) v6Glow(sx, y0 + hpx / 2, Math.max(wpx, hpx) * 1.05, '255,214,106', 0.16);
  v6Shadow(sx, wpx * 0.5, 7);
  const K = n.kind;
  if (K === 'shelf') {
    // 木框货架：立柱 + 背板 + 3 层层板 + 商品 + 破损价签
    v6OutlineRR(x0, y0, wpx, hpx, 4, '#2f2419', 3);
    ctx.fillStyle = '#1a140e'; ctx.fillRect(x0 + 8, y0 + 8, wpx - 16, hpx - 16);
    const rows = 3; const pal = ['#b5573a', '#c9a54a', '#5a8a6a', '#7a8a9a', '#b58a52', '#a8563c', '#d8c070'];
    const rng = v6Seed('shelf' + n.id);
    for (let r = 0; r < rows; r++) {
      const sy = y0 + 10 + (r + 1) * (hpx - 16) / (rows + 0.55);
      // 层板
      ctx.fillStyle = '#6a4e30'; ctx.fillRect(x0 + 6, sy, wpx - 12, 8); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x0 + 6, sy, wpx - 12, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 + 6, sy + 8, wpx - 12, 4);
      // 商品
      const nItems = 5; for (let k = 0; k < nItems; k++) { if (rng() < 0.2) continue; const iw = 14 + rng() * 8, ih = 22 + rng() * 22; const ix = x0 + 12 + k * (wpx - 24) / nItems + rng() * 4; ctx.fillStyle = pal[Math.floor(rng() * pal.length)]; rr(ix, sy - ih, iw, ih, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(ix + 2, sy - ih + 3, 3, ih - 6); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(ix, sy - ih + ih * 0.45, iw, 3); }
    }
    // 顶部招牌条
    ctx.fillStyle = '#b5573a'; rr(x0 + 6, y0 + 4, wpx - 12, 14, 2); ctx.fill(); text(n.name.length > 6 ? n.name.slice(0, 6) : n.name, sx, y0 + 15.5, '#fff2e0', 9.5, 'center', 800);
    // 破损：缺角
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.moveTo(x0 + wpx, y0); ctx.lineTo(x0 + wpx - 20, y0); ctx.lineTo(x0 + wpx, y0 + 22); ctx.closePath(); ctx.fill();
  } else if (K === 'cooler') {
    // 玻璃冷柜：金属边框 + 渐变玻璃 + 反光条 + 内部瓶罐 + 把手
    v6OutlineRR(x0, y0, wpx, hpx, 6, '#243a44', 3);
    ctx.fillStyle = v6Grad(x0, y0, x0 + wpx, y0 + hpx, [[0, 'rgba(110,190,230,0.30)'], [0.5, 'rgba(60,120,160,0.16)'], [1, 'rgba(20,50,70,0.30)']]); rr(x0 + 9, y0 + 10, wpx - 18, hpx - 22, 3); ctx.fill();
    for (let r = 0; r < 4; r++) { ctx.fillStyle = 'rgba(10,20,28,0.6)'; ctx.fillRect(x0 + 10, y0 + 16 + r * (hpx - 40) / 4 + 30, wpx - 20, 4);
      for (let k = 0; k < 4; k++) { ctx.fillStyle = ['#c9524a', '#4a8ac9', '#c9b24a', '#5aa86a'][(r + k) % 4]; rr(x0 + 14 + k * (wpx - 30) / 4, y0 + 22 + r * (hpx - 40) / 4 + 2, 12, 26, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x0 + 16 + k * (wpx - 30) / 4, y0 + 26 + r * (hpx - 40) / 4 + 2, 3, 16); } }
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(x0 + 14, y0 + 14); ctx.lineTo(x0 + 40, y0 + 14); ctx.lineTo(x0 + 20, y0 + hpx - 20); ctx.lineTo(x0 + 14, y0 + hpx - 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(sx - 2.5, y0 + 10, 5, hpx - 22);
    ctx.fillStyle = '#9aa6b2'; rr(sx + 10, y0 + hpx * 0.42, 6, hpx * 0.2, 3); ctx.fill();
    ctx.fillStyle = '#16262e'; ctx.fillRect(x0, y0 + hpx - 26, wpx, 26); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x0, y0 + hpx - 26, wpx, 2);
    text('冷柜', sx, y0 + hpx - 9, 'rgba(160,220,240,0.75)', 11.5, 'center', 800);
  } else if (K === 'counter') {
    // 收银台：台面 + 木质前板 + 收银机（有屏光）
    v6OutlineRR(x0, y0 + 20, wpx, hpx - 20, 4, '#5a4230', 3);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x0 + 6, y0 + 30, wpx - 12, hpx - 40);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 3; k++) ctx.fillRect(x0 + 10, y0 + 40 + k * 24, wpx - 20, 2);
    v6OutlineRR(x0 - 6, y0 + 8, wpx + 12, 18, 4, '#8a6a46', 3); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x0 - 2, y0 + 10, wpx + 4, 3);
    // 收银机
    v6OutlineRR(x0 + wpx * 0.46, y0 - 26, wpx * 0.4, 36, 5, '#8a96a2', 3);
    ctx.fillStyle = '#0e161c'; rr(x0 + wpx * 0.5, y0 - 22, wpx * 0.32, 14, 2); ctx.fill(); ctx.fillStyle = 'rgba(120,230,160,0.75)'; ctx.fillRect(x0 + wpx * 0.52, y0 - 19, wpx * 0.2, 3); ctx.fillRect(x0 + wpx * 0.52, y0 - 14, wpx * 0.12, 3);
    ctx.fillStyle = '#c9a24a'; for (let k = 0; k < 4; k++) ctx.fillRect(x0 + wpx * 0.5 + k * 9, y0 - 4, 6, 5);
    // 台面小物：罐子 + 摞起的商品
    ctx.fillStyle = '#b5573a'; rr(x0 + 8, y0 - 12, 16, 20, 3); ctx.fill(); ctx.fillStyle = '#d8c070'; rr(x0 + 26, y0 - 8, 14, 16, 3); ctx.fill();
  } else if (K === 'toolbox') {
    v6OutlineRR(x0, y0 + hpx * 0.22, wpx, hpx * 0.78, 5, '#8a3328', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x0 + 4, y0 + hpx * 0.28, wpx - 8, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 + 4, y0 + hpx * 0.62, wpx - 8, 5);
    ctx.strokeStyle = '#2a221c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx - 16, y0 + hpx * 0.24); ctx.lineTo(sx - 12, y0 + 4); ctx.lineTo(sx + 12, y0 + 4); ctx.lineTo(sx + 16, y0 + hpx * 0.24); ctx.stroke();
    ctx.fillStyle = '#d8b25a'; rr(sx - 9, y0 + hpx * 0.44, 18, 12, 2); ctx.fill(); ctx.fillStyle = '#2a221c'; ctx.fillRect(sx - 2, y0 + hpx * 0.47, 4, 6);
  } else if (K === 'safe' || K === 'vault') {
    // 保险箱/金库门：钢体 + 转盘（带刻度）+ 把手轮 + 铰链 + 状态灯 + 铆钉
    v6OutlineRR(x0, y0, wpx, hpx, 6, n.kind === 'vault' ? '#26323e' : '#2c333c', 3);
    ctx.fillStyle = v6Grad(x0, y0, x0 + wpx, y0, [[0, 'rgba(255,255,255,0.10)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.25)']]); rr(x0 + 2, y0 + 2, wpx - 4, hpx - 4, 5); ctx.fill();
    v6OutlineRR(x0 + 9, y0 + 9, wpx - 18, hpx - 18, 4, 'rgba(0,0,0,0.28)', 2);
    const cx = sx, cy = y0 + hpx * 0.5, dr = Math.min(wpx, hpx) * 0.25;
    ctx.fillStyle = '#1a2026'; circle(cx, cy, dr); ctx.fill(); ctx.strokeStyle = '#a8b4c0'; ctx.lineWidth = 3.5; circle(cx, cy, dr); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,230,240,0.55)'; ctx.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (dr - 5), cy + Math.sin(a) * (dr - 5)); ctx.lineTo(cx + Math.cos(a) * (dr - 1), cy + Math.sin(a) * (dr - 1)); ctx.stroke(); }
    ctx.fillStyle = '#c9a24a'; circle(cx, cy, dr * 0.42); ctx.fill(); ctx.fillStyle = '#2a2218'; circle(cx, cy, dr * 0.16); ctx.fill();
    ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(-0.6) * dr * 0.34, cy + Math.sin(-0.6) * dr * 0.34); ctx.lineTo(cx + Math.cos(-0.6) * dr * 0.92, cy + Math.sin(-0.6) * dr * 0.92); ctx.stroke();
    ctx.fillStyle = '#8f9aa6'; ctx.fillRect(x0 + wpx - 14, y0 + 14, 8, 16); ctx.fillRect(x0 + wpx - 14, y0 + hpx - 30, 8, 16);
    ctx.fillStyle = n.opened ? '#4ad98a' : '#d94a4a'; circle(x0 + 20, y0 + 20, 4.5); ctx.fill(); if (!n.opened) v6Glow(x0 + 20, y0 + 20, 16, '255,80,70', 0.5);
    text(n.kind === 'vault' ? 'VAULT' : 'SAFE', sx, y0 + hpx - 16, 'rgba(200,210,220,0.45)', 10.5, 'center', 800);
  } else if (K === 'locker') {
    v6OutlineRR(x0, y0, wpx, hpx, 4, '#3a4c58', 3);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx - 2, y0 + 8, 4, hpx - 12);
    for (let r = 0; r < 4; r++) { ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(x0 + 12, y0 + 22 + r * 14, 22, 4); ctx.fillRect(x0 + wpx - 34, y0 + 22 + r * 14, 22, 4); }
    ctx.fillStyle = '#a8b4c0'; rr(sx - 12, y0 + hpx * 0.46, 5, 22, 2); ctx.fill(); rr(sx + 7, y0 + hpx * 0.46, 5, 22, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x0 + 3, y0 + 3, wpx - 6, 5);
    ctx.fillStyle = '#c9a24a'; rr(x0 + wpx - 30, y0 + 12, 18, 10, 2); ctx.fill(); text(n.lock > 0 ? 'LV' + n.lock : '证物', x0 + wpx - 21, y0 + 20.5, '#2a1a04', 8.5, 'center', 800);
  } else if (K === 'ammo') {
    // 军绿弹药箱：盖沿 + 锁扣 + 弹带 + 钢印
    v6OutlineRR(x0, y0 + 10, wpx, hpx - 10, 4, '#465430', 3);
    ctx.fillStyle = '#37432a'; ctx.fillRect(x0 + 3, y0 + 4, wpx - 6, 14); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x0 + 3, y0 + 4, wpx - 6, 2);
    ctx.fillStyle = '#c9a24a'; rr(sx - 34, y0 + 16, 14, 14, 2); ctx.fill(); rr(sx + 20, y0 + 16, 14, 14, 2); ctx.fill();
    ctx.fillStyle = 'rgba(220,200,120,0.85)'; text('AMMO', sx, y0 + hpx * 0.68, 'rgba(230,214,150,0.9)', 14, 'center', 900);
    for (let k = 0; k < 5; k++) { ctx.fillStyle = '#c9a24a'; rr(x0 + 12 + k * 12, y0 + hpx * 0.8, 7, 12, 2); ctx.fill(); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x0 + 12 + k * 12, y0 + hpx * 0.8, 7, 3); }
  } else if (K === 'medcab') {
    v6OutlineRR(x0, y0, wpx, hpx, 5, '#c9d2d6', 3);
    ctx.fillStyle = 'rgba(120,200,230,0.22)'; rr(x0 + 8, y0 + 10, wpx - 16, hpx * 0.52, 3); ctx.fill();
    for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#c9504a', '#4a8ac9', '#d8c070'][k]; rr(x0 + 14 + k * 18, y0 + hpx * 0.3, 13, 24, 3); ctx.fill(); }
    ctx.fillStyle = '#d94a4a'; ctx.fillRect(sx - 5, y0 + 12, 10, 26); ctx.fillRect(sx - 13, y0 + 20, 26, 10);
    ctx.fillStyle = '#9aa6b2'; rr(sx + wpx * 0.3, y0 + hpx * 0.66, 6, 18, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 + 6, y0 + hpx * 0.68, wpx - 12, 2);
    text('医药柜', sx, y0 + hpx - 12, 'rgba(70,80,86,0.9)', 11.5, 'center', 800);
  } else if (K === 'armory') {
    // 军械柜：钢门 + 枪架剪影 + 黄黑警示条
    v6OutlineRR(x0, y0, wpx, hpx, 5, '#26303a', 3);
    ctx.fillStyle = '#141a20'; ctx.fillRect(x0 + 10, y0 + 12, wpx - 20, hpx - 56);
    for (let k = 0; k < 3; k++) { const gx = x0 + 22 + k * (wpx - 44) / 3; ctx.fillStyle = '#6a7684'; ctx.fillRect(gx + 8, y0 + 34, 6, 78); ctx.fillRect(gx, y0 + 48, 22, 9); ctx.fillStyle = '#4a5460'; ctx.fillRect(gx + 6, y0 + 108, 10, 26); }
    for (let k = 0; k < 10; k++) { ctx.fillStyle = k % 2 ? '#e8c24a' : '#1a1a1a'; ctx.save(); ctx.beginPath(); ctx.rect(x0 + 4, y0 + hpx - 42, wpx - 8, 14); ctx.clip(); ctx.translate(x0 + 4 + k * 16, y0 + hpx - 42); ctx.rotate(0.5); ctx.fillRect(0, -6, 10, 30); ctx.restore(); }
    ctx.fillStyle = '#a8b4c0'; rr(x0 + wpx - 26, y0 + hpx * 0.45, 6, 34, 3); ctx.fill();
    ctx.fillStyle = '#d94a4a'; text('军械', sx, y0 + hpx - 18, 'rgba(230,200,200,0.75)', 12, 'center', 800);
  } else if (K === 'shutter') {
    // 卷帘门：波浪板 + 导轨 + 底部锁扣 + 涂鸦
    v6OutlineRR(x0, y0, wpx, hpx, 3, '#3a444e', 3);
    for (let y = y0 + 8; y < y0 + hpx - 6; y += 12) { ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(x0 + 5, y, wpx - 10, 3); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x0 + 5, y + 3, wpx - 10, 2); }
    ctx.fillStyle = '#1e262e'; ctx.fillRect(x0 + 2, y0, 8, hpx); ctx.fillRect(x0 + wpx - 10, y0, 8, hpx);
    ctx.fillStyle = '#c9a24a'; rr(sx - 16, y0 + hpx - 44, 32, 20, 3); ctx.fill(); ctx.fillStyle = '#2a2218'; ctx.fillRect(sx - 4, y0 + hpx - 38, 8, 8);
    ctx.save(); ctx.translate(sx - 20, y0 + hpx * 0.36); ctx.rotate(-0.08); text('禁入', 0, 0, 'rgba(230,90,80,0.5)', 34, 'center', 900); ctx.restore();
  } else if (K === 'desk') {
    v6OutlineRR(x0, y0, wpx, hpx, 4, '#5a4630', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x0 + 3, y0 + 3, wpx - 6, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(x0 + 10, y0 + 22, wpx * 0.42, hpx - 34); ctx.fillRect(x0 + 16 + wpx * 0.48, y0 + 22, wpx * 0.42, hpx - 34);
    ctx.fillStyle = '#c9a24a'; circle(x0 + wpx * 0.31, y0 + hpx * 0.55, 3.5); ctx.fill(); circle(x0 + wpx * 0.69, y0 + hpx * 0.55, 3.5); ctx.fill();
    ctx.fillStyle = '#e8e0c8'; rr(x0 + wpx * 0.44, y0 + 8, wpx * 0.34, 10, 2); ctx.fill();
  }
  ctx.restore();
  // ---- v7：调试感徽记瘦身 —— 标签只在「靠近或鼠标悬停」时淡入；搜空容器改为暗色勾选 + 灰尘 ----
  const hovN = mouse.x >= x0 - 26 && mouse.x <= x0 + wpx + 26 && mouse.y >= y0 - 50 && mouse.y <= GY + 18;
  const showLbl = near || hovN;
  if (!n.opened) {
    if (n.lock > 0) {
      const okL = skillLv('lockpick') + bestLockTool(n.lock).skillBonus >= n.lock - 1;
      const c = n.jammed ? '#d94a4a' : (okL ? '#ffd66a' : '#a8aeb6');
      drawV7LockBadge(sx, y0 - 22, c, showLbl ? (n.jammed ? '卡死' : 'Lv.' + n.lock) : '');
    } else if (showLbl) { ctx.fillStyle = 'rgba(255,214,106,0.9)'; circle(sx, y0 - 16, 4.5); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.35)'; ctx.lineWidth = 2; circle(sx, y0 - 16, 9); ctx.stroke(); }
    if (n.value && showLbl) { text('★', sx + 22, y0 - 18, '#ffd66a', 17, 'center', 800); }
  } else {
    const pc = popCount(S.sceneId, n.id);
    if (pc > 0) {
      if (showLbl) {
        ctx.save(); ctx.globalAlpha = 0.94;
        ctx.fillStyle = 'rgba(16,13,8,0.84)'; rr(sx - 48, y0 - 33, 96, 24, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,214,106,0.62)'; ctx.lineWidth = 1.2; rr(sx - 48, y0 - 33, 96, 24, 7); ctx.stroke();
        text(`✦ 剩余 ${pc} 件`, sx, y0 - 20, '#ffd66a', 12.5, 'center', 800); ctx.restore();
      } else {
        ctx.save(); ctx.globalAlpha = Math.floor(gameT * 2.4) % 2 ? 0.9 : 0.45; ctx.fillStyle = '#ffd66a'; circle(sx + wpx * 0.34, y0 + 18, 3.2); ctx.fill(); ctx.restore();
      }
    } else {
      // 已搜空：暗色勾选 + 灰尘（不再压大字）
      ctx.save(); ctx.globalAlpha = showLbl ? 0.95 : 0.55;
      const cy0 = y0 - 18;
      ctx.strokeStyle = 'rgba(152,168,178,0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx - 9, cy0); ctx.lineTo(sx - 2, cy0 + 7); ctx.lineTo(sx + 10, cy0 - 8); ctx.stroke();
      if (showLbl) text('已搜空', sx + 22, cy0 + 1, '#8a949c', 11.5, 'left', 700);
      // 容器表面的灰尘
      const rngD = v6Seed('dust' + n.id);
      for (let k = 0; k < 6; k++) { ctx.fillStyle = `rgba(190,190,180,${0.06 + rngD() * 0.08})`; circle(x0 + 10 + rngD() * (wpx - 20), y0 + 14 + rngD() * (hpx - 28), 3 + rngD() * 5); ctx.fill(); }
      ctx.restore();
    }
  }
  // 搜索环（正在拾取该容器时）
  if (LOOTPOP && LOOTPOP.nodeId === n.id && LOOTPOP.scene === S.sceneId) {
    const cy = y0 + hpx / 2, r = Math.max(wpx, hpx) * 0.62 + 6;
    ctx.save(); ctx.strokeStyle = 'rgba(255,214,106,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(sx, cy, r, gameT * 3 % (Math.PI * 2), gameT * 3 % (Math.PI * 2) + 1.1); ctx.stroke(); ctx.restore();
    // 弧形虚线指向玩家
    ctx.fillStyle = 'rgba(14,10,8,0.86)'; rr(sx - 46, y0 - 62, 92, 24, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.7)'; ctx.lineWidth = 1.4; rr(sx - 46, y0 - 62, 92, 24, 7); ctx.stroke();
    text('搜索中…', sx, y0 - 49, '#ffe2a8', 13, 'center', 800);
  }
  // 被提示时的 E 徽记
  if (near) v6InteractHint(sx, y0 - 6, true, 0);
  // 名牌：仅靠近 / 悬停淡入
  if (near || hovN) text(n.name, sx, GY + 24, near ? 'rgba(255,226,168,0.92)' : 'rgba(214,224,234,0.78)', 12.5, 'center', 600);
}
// v7：小挂锁徽记（无文字时只画一把小锁，靠近/悬停才展开胶囊 + 等级）
function drawV7LockBadge(sx, cy, c, label) {
  if (!label) {
    ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, cy - 4, 4, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = c; rr(sx - 5.5, cy - 4, 11, 9, 2); ctx.fill(); ctx.restore(); return;
  }
  ctx.fillStyle = 'rgba(10,14,18,0.9)'; rr(sx - 34, cy - 13, 68, 26, 8); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2; rr(sx - 34, cy - 13, 68, 26, 8); ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(sx - 18, cy - 1, 5, Math.PI, 0); ctx.stroke(); ctx.fillStyle = c; rr(sx - 24, cy - 1, 12, 10, 2); ctx.fill();
  text(label, sx + 10, cy + 1, c, 14, 'center', 800);
}

// =====================================================================================
//  场景装置重绘（v6）：爆炸桶 / 路障 / 电闸 / 警铃 / 售货机 / 弃车 / 临时工作台
// =====================================================================================
function drawFixture(f) {
  const sx = f.x * PPM - camX; if (sx < -180 || sx > W + 180) return;
  const OL = 'rgba(4,6,9,0.9)'; const near = promptInfo && promptInfo.fixture === f;
  const hovF = mouse.x >= sx - 78 && mouse.x <= sx + 78 && mouse.y >= GY - 200 && mouse.y <= GY + 14;
  const onF = near || hovF;
  ctx.save(); ctx.lineJoin = 'round';
  if (f.type === 'barrel') {
    if (f.gone) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 46, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(40,30,24,0.9)'; ctx.fillRect(sx - 18, GY - 10, 11, 8); ctx.fillRect(sx + 8, GY - 14, 13, 9); ctx.fillStyle = 'rgba(20,16,14,0.8)'; rr(sx - 30, GY - 8, 60, 10, 4); ctx.fill(); ctx.restore(); return; }
    v6Shadow(sx, 30, 7);
    // 铁桶：桶身渐变 + 两道箍 + 桶盖 + 危险标识
    ctx.fillStyle = v6Grad(sx - 22, 0, sx + 22, 0, [[0, '#5a1a14'], [0.35, '#b83a2c'], [0.6, '#d0503a'], [1, '#6a2018']]); rr(sx - 22, GY - 78, 44, 78, 5); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.5; rr(sx - 22, GY - 78, 44, 78, 5); ctx.stroke();
    ctx.fillStyle = '#3a1410'; ctx.fillRect(sx - 22, GY - 62, 44, 5); ctx.fillRect(sx - 22, GY - 26, 44, 5); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(sx - 22, GY - 60, 44, 1.5); ctx.fillRect(sx - 22, GY - 24, 44, 1.5);
    ctx.fillStyle = '#8a2a20'; ctx.beginPath(); ctx.ellipse(sx, GY - 78, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#c9a24a'; circle(sx + 10, GY - 79, 3.5); ctx.fill();
    ctx.fillStyle = '#f0d24a'; ctx.beginPath(); ctx.moveTo(sx, GY - 56); ctx.lineTo(sx + 15, GY - 30); ctx.lineTo(sx - 15, GY - 30); ctx.closePath(); ctx.fill(); text('!', sx, GY - 40, '#3a1a10', 16, 'center', 900);
    if (near) v6InteractHint(sx, GY - 96, true, 0);
    if (onF) text('爆炸桶', sx, GY + 22, 'rgba(255,170,140,0.85)', 12, 'center', 700);
    ctx.restore(); return;
  }
  if (f.type === 'barricade') {
    if (f.state === 'open') { if (onF) { ctx.save(); ctx.globalAlpha = 0.85; ctx.strokeStyle = 'rgba(200,170,110,0.42)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeRect(sx - 46, GY - 100, 92, 100); ctx.setLineDash([]); text('路障位 · 可搭建', sx, GY - 52, 'rgba(220,190,130,0.8)', 13, 'center', 700); ctx.restore(); } ctx.restore(); return; }
    if (f.state === 'broken') { ctx.fillStyle = '#5a3e22'; for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(sx - 44 + i * 28, GY - 6); ctx.rotate((i - 1.5) * 0.42); ctx.fillStyle = i % 2 ? '#6b4a2a' : '#7a5630'; rr(-32, -9, 64, 11, 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; rr(-32, -9, 64, 11, 2); ctx.stroke(); ctx.restore(); } ctx.restore(); return; }
    v6Shadow(sx, 54, 8);
    ctx.fillStyle = '#2a1f16'; ctx.fillRect(sx - 44, GY - 104, 9, 104); ctx.fillRect(sx + 35, GY - 104, 9, 104);
    ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.strokeRect(sx - 44, GY - 104, 9, 104); ctx.strokeRect(sx + 35, GY - 104, 9, 104);
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(sx, GY - 30 - i * 29); ctx.rotate((i - 1) * 0.055); ctx.fillStyle = ['#8a6238', '#7a5630', '#96703e'][i]; rr(-56, -11, 112, 22, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; rr(-56, -11, 112, 22, 3); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-52, -9, 104, 3); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-50, 4, 100, 3); ctx.restore(); }
    ctx.fillStyle = '#2a2622'; for (let i = 0; i < 6; i++) { circle(sx - 42 + (i % 2) * 80, GY - 90 + Math.floor(i / 2) * 29, 3.2); ctx.fill(); }
    bar(sx - 44, GY - 124, 88, 9, f.hp / 100, '#c9a24a');
    ctx.restore(); return;
  }
  if (f.type === 'breaker') {
    // 配电箱：金属箱 + 警示条 + 大闸刀（开/合）+ 电缆
    const ty = GY - 1.78 * PPM;
    ctx.strokeStyle = '#0e1418'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, ty + 66); ctx.lineTo(sx, GY); ctx.quadraticCurveTo(sx + 4, GY + 4, sx + 14, GY + 2); ctx.stroke();
    ctx.strokeStyle = '#0e1418'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 12, ty); ctx.lineTo(sx - 12, 0); ctx.stroke();
    v6OutlineRR(sx - 28, ty, 56, 76, 5, '#3a444e', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx - 25, ty + 3, 50, 4);
    ctx.fillStyle = '#e8c24a'; ctx.fillRect(sx - 26, ty + 52, 52, 5); ctx.fillStyle = '#1a1a1a'; for (let k = 0; k < 5; k++) { ctx.save(); ctx.beginPath(); ctx.rect(sx - 26, ty + 52, 52, 5); ctx.clip(); ctx.translate(sx - 26 + k * 12, ty + 52); ctx.rotate(0.6); ctx.fillRect(0, -3, 5, 12); ctx.restore(); }
    ctx.fillStyle = '#10161c'; rr(sx - 9, ty + 12, 18, 38, 3); ctx.fill();
    ctx.fillStyle = f.off ? '#3a8a5a' : '#d94a4a'; rr(sx - 6, ty + (f.off ? 34 : 14), 12, 14, 2); ctx.fill();
    if (!f.off) v6Glow(sx, ty + 20, 26, '255,80,70', 0.35);
    if (onF) text('电闸' + (f.off ? ' · 已断电' : ''), sx, ty - 10, f.off ? '#8fe8b0' : '#ffe2a8', 13, 'center', 700);
    if (near) v6InteractHint(sx, ty - 26, true, 0);
    ctx.restore(); return;
  }
  if (f.type === 'alarm') {
    const y = GY - 2.0 * PPM;
    ctx.fillStyle = '#2a1616'; rr(sx - 30, y - 26, 60, 34, 6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.4; rr(sx - 30, y - 26, 60, 34, 6); ctx.stroke();
    const on = f.state !== 'off';
    ctx.fillStyle = on ? '#c9302a' : '#4a4f55'; circle(sx, y - 2, 21); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.30)'; circle(sx - 7, y - 9, 6); ctx.fill();
    if (on) v6Glow(sx, y - 2, 40, '255,80,70', f.state === 'triggered' ? 0.55 : 0.25);
    if (f.state === 'triggered') { for (let k = 0; k < 3; k++) { const p = ((gameT * 1.6 + k / 3) % 1); ctx.strokeStyle = `rgba(255,90,80,${0.8 * (1 - p)})`; ctx.lineWidth = 3; circle(sx, y - 2, 24 + p * 78); ctx.stroke(); } }
    if (onF) text('警铃', sx, y + 26, 'rgba(240,190,190,0.9)', 13, 'center', 700);
    if (near) v6InteractHint(sx, y - 44, true, 0);
    ctx.restore(); return;
  }
  if (f.type === 'vending') {
    const th = GY - 2.2 * PPM;
    v6Shadow(sx, 50, 8);
    v6OutlineRR(sx - 48, th, 96, 2.2 * PPM, 6, f.used ? '#1c262c' : '#26445a', 3);
    ctx.fillStyle = f.used ? '#0b1014' : v6Grad(sx - 38, th + 18, sx + 38, th + 2.2 * PPM - 60, [[0, 'rgba(150,225,255,0.36)'], [1, 'rgba(60,120,160,0.10)']]); rr(sx - 38, th + 16, 58, 2.2 * PPM - 96, 3); ctx.fill();
    if (!f.used) { for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = ['#d95a4a', '#d9b24a', '#4a9ad9', '#5aa86a'][(r + c) % 4]; rr(sx - 34 + c * 18, th + 26 + r * 30, 12, 20, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(sx - 32 + c * 18, th + 29 + r * 30, 2, 12); } v6Glow(sx - 10, th + 40, 60, '140,210,255', 0.14); }
    ctx.fillStyle = '#0a1014'; rr(sx + 24, th + 40, 18, 46, 3); ctx.fill(); ctx.fillStyle = f.used ? '#3a4a52' : Math.floor(gameT * 2) % 2 ? '#4ad98a' : '#2a8a5a'; ctx.fillRect(sx + 28, th + 46, 10, 6);
    ctx.fillStyle = '#0a0e12'; ctx.fillRect(sx + 26, th + 100, 14, 24);
    ctx.fillStyle = '#0a0e12'; rr(sx - 40, GY - 44, 80, 24, 4); ctx.fill(); text(f.used ? '售罄' : '饮料 · 零食', sx, GY - 31, f.used ? '#5a646c' : '#9fd8ff', 13.5, 'center', 800);
    if (near) v6InteractHint(sx, th - 14, true, 0);
    ctx.restore(); return;
  }
  if (f.type === 'car') {
    // 废弃车辆：车型随机感（轿车/厢车），车窗、轮毂、车灯、裂纹
    v6Shadow(sx, 104, 12);
    const bodyC = ['#3c4238', '#4a3a32', '#333e4a', '#4a4636'][Math.floor(f.x * 7) % 4];
    const g = v6Grad(0, GY - 100, 0, GY - 14, [[0, 'rgba(255,255,255,0.14)'], [0.4, 'rgba(255,255,255,0.02)'], [1, 'rgba(0,0,0,0.35)']]);
    ctx.beginPath(); ctx.moveTo(sx - 104, GY - 18); ctx.lineTo(sx - 98, GY - 58); ctx.lineTo(sx - 56, GY - 64); ctx.lineTo(sx - 32, GY - 102); ctx.lineTo(sx + 40, GY - 102); ctx.lineTo(sx + 64, GY - 64); ctx.lineTo(sx + 104, GY - 58); ctx.lineTo(sx + 108, GY - 18); ctx.closePath(); ctx.fillStyle = bodyC; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = g; ctx.fill();
    // 车窗
    ctx.fillStyle = 'rgba(110,150,180,0.24)'; ctx.beginPath(); ctx.moveTo(sx - 26, GY - 66); ctx.lineTo(sx - 30, GY - 97); ctx.lineTo(sx + 36, GY - 97); ctx.lineTo(sx + 56, GY - 66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx + 8, GY - 98); ctx.lineTo(sx + 8, GY - 65); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.36)'; ctx.fillRect(sx - 100, GY - 36, 204, 4);
    // 车门缝 + 把手 + 锈
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 8, GY - 64); ctx.lineTo(sx + 8, GY - 20); ctx.moveTo(sx - 58, GY - 64); ctx.lineTo(sx - 58, GY - 20); ctx.stroke();
    ctx.fillStyle = 'rgba(140,70,40,0.45)'; ctx.beginPath(); ctx.ellipse(sx - 80, GY - 26, 16, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    // 车轮
    for (const wx of [sx - 62, sx + 64]) { ctx.fillStyle = '#0c0f12'; ctx.beginPath(); ctx.arc(wx, GY - 18, 20, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = '#454e57'; ctx.beginPath(); ctx.arc(wx, GY - 18, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#1a2026'; ctx.beginPath(); ctx.arc(wx, GY - 18, 3, 0, Math.PI * 2); ctx.fill(); }
    // 车灯
    const blink = f.alarmed ? Math.floor(gameT * 6) % 2 : 0;
    ctx.fillStyle = f.alarmed ? (blink ? '#ffb03a' : '#a85a10') : '#6a2a24'; rr(sx - 108, GY - 52, 12, 10, 2); ctx.fill(); rr(sx + 98, GY - 52, 12, 10, 2); ctx.fill();
    if (f.alarmed) { v6Glow(sx - 100, GY - 48, 60, '255,150,60', blink ? 0.5 : 0.15); v6Glow(sx + 102, GY - 48, 60, '255,150,60', blink ? 0.5 : 0.15); }
    if (f.alarmed || onF) text(f.alarmed ? '警报中！' : f.used ? '已翻过' : '废弃车辆', sx, GY - 118, f.alarmed ? '#ff9a5a' : 'rgba(214,224,234,0.8)', 13.5, 'center', 700);
    if (near) v6InteractHint(sx, GY - 132, true, 0);
    ctx.restore(); return;
  }
  if (f.type === 'workbench') {
    v6Shadow(sx, 78, 7);
    v6OutlineRR(sx - 74, GY - 92, 148, 16, 4, '#7a5a38', 3); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(sx - 68, GY - 90, 136, 4);
    v6OutlineRR(sx - 66, GY - 76, 14, 76, 3, '#2e261e', 2.5); v6OutlineRR(sx + 52, GY - 76, 14, 76, 3, '#2e261e', 2.5);
    ctx.fillStyle = '#2e261e'; ctx.fillRect(sx - 46, GY - 48, 92, 8);
    v6OutlineRR(sx - 54, GY - 114, 28, 24, 4, '#5a6670', 2.5); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(sx - 62, GY - 112, 12, 9);
    ctx.fillStyle = '#c9a54a'; rr(sx + 14, GY - 110, 30, 18, 3); ctx.fill(); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sx + 25, GY - 124, 6, 16);
    ctx.fillStyle = '#3a4650'; ctx.fillRect(sx + 52, GY - 152, 16, 60); ctx.fillRect(sx - 68, GY - 152, 16, 12);
    if (!f.noLabel) text('工作台', sx, GY - 168, 'rgba(220,200,160,0.7)', 14.5, 'center', 700);
    ctx.restore(); return;
  }
  ctx.restore();
}