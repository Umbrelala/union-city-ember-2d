// =====================================================================================
//  v6 渲染层（p10d）：世界特效 / 天气 / 交互提示 / HUD 瘦身 / 开锁小游戏 / 准星后处理
// =====================================================================================

// ------------------------------ 世界特效（v6） ------------------------------
function drawWorldFX() {
  if (V6C._lastT == null) V6C._lastT = gameT;
  const dt = clamp(gameT - V6C._lastT, 0, 0.1); V6C._lastT = gameT;
  // 1) 地面血迹贴花（世界锚定）
  for (const dd of FX.decals) {
    const dsx = dd.x * PPM - camX; if (dsx < -90 || dsx > W + 90) continue;
    ctx.fillStyle = `rgba(70,16,16,${dd.a})`; ctx.beginPath(); ctx.ellipse(dsx, GY + 10, dd.r * PPM, dd.r * PPM * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(96,20,18,${dd.a * 0.55})`; ctx.beginPath(); ctx.ellipse(dsx + dd.r * PPM * 0.4, GY + 8, dd.r * PPM * 0.34, dd.r * PPM * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  }
  // 2) 墙面弹孔（世界米坐标 → 屏幕；随时间变淡直至消失）
  if (FX.wallHoles && FX.wallHoles.length) {
    for (let i = FX.wallHoles.length - 1; i >= 0; i--) {
      const h = FX.wallHoles[i]; h.t -= dt; if (h.t <= 0) { FX.wallHoles.splice(i, 1); continue; }
      const hx = h.x * PPM - camX, hy = GY - h.y * PPM; if (hx < -20 || hx > W + 20) continue;
      const a = clamp(h.t / 3, 0, 1); const r = 3.2 + (h.r || 0) * 2;
      ctx.fillStyle = `rgba(10,12,14,${0.78 * a})`; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(210,205,190,${0.42 * a})`; ctx.beginPath(); ctx.arc(hx, hy, r + 2, 0, Math.PI * 2); ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(200,196,184,${0.34 * a})`; ctx.stroke();
      ctx.strokeStyle = `rgba(10,12,14,${0.5 * a})`; ctx.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) { const A = k * 1.57 + (h.seed || 0.6) * k; ctx.beginPath(); ctx.moveTo(hx + Math.cos(A) * r, hy + Math.sin(A) * r); ctx.lineTo(hx + Math.cos(A) * (r + 7 + (k % 2) * 4), hy + Math.sin(A) * (r + 7 + (k % 2) * 4)); ctx.stroke(); }
    }
  }
  // 3) 爆炸
  for (const b of FX.booms) {
    const p = 1 - b.t / b.life; const sx = b.x * PPM - camX, sy = GY - 0.8 * PPM; const r = (0.4 + p * 1.0) * b.r * PPM * 0.85;
    const g = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r); g.addColorStop(0, `rgba(255,240,180,${0.9 * (1 - p)})`); g.addColorStop(0.45, `rgba(255,140,50,${0.75 * (1 - p)})`); g.addColorStop(1, 'rgba(120,40,10,0)');
    ctx.fillStyle = g; circle(sx, sy, r); ctx.fill();
    ctx.strokeStyle = `rgba(255,210,150,${0.5 * (1 - p)})`; ctx.lineWidth = 3; circle(sx, sy, r * 1.02); ctx.stroke();
  }
  // 4) 噪音波纹（地面椭圆环）
  for (const r of FX.rings) {
    const p = 1 - r.t / r.life; const rr2 = (0.3 + p * (r.max - 0.3)) * PPM; if (rr2 < 2) continue;
    const quiet = r.kind === 'step' || r.kind === 'lock' || r.kind === 'work';
    const col = r.kind === 'gun' ? '255,205,105' : r.kind === 'boom' ? '255,125,60' : r.kind === 'alarm' ? '255,90,90' : r.kind === 'scream' ? '255,110,220' : r.kind === 'heal' ? '140,240,160' : quiet ? '150,170,185' : '160,190,210';
    ctx.strokeStyle = `rgba(${col},${(quiet ? 0.28 : 0.72) * (1 - p)})`; ctx.lineWidth = quiet ? 1.6 : (r.kind === 'gun' || r.kind === 'boom' ? 3.6 : 2.4);
    ctx.beginPath(); ctx.ellipse(r.x * PPM - camX, GY - 4, rr2, rr2 * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    if (r.kind === 'gun' && p < 0.5) { ctx.strokeStyle = `rgba(${col},${0.32 * (1 - p * 2)})`; ctx.beginPath(); ctx.ellipse(r.x * PPM - camX, GY - 4, rr2 * 0.86, rr2 * 0.36, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 5) 枪口焰 / 刀光
  for (const s of FX.slashes) {
    if (s.type === 'muzzle') {
      const p = 1 - s.t / s.life; const sx = s.x * PPM - camX, sy = GY - s.yUp * PPM; const R = s.r * PPM;
      const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, R * 1.6); g.addColorStop(0, `rgba(255,244,200,${0.95 * (1 - p)})`); g.addColorStop(0.4, `rgba(255,170,70,${0.6 * (1 - p)})`); g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; circle(sx, sy, R * 1.6); ctx.fill();
      ctx.fillStyle = `rgba(255,236,170,${1 - p})`;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + s.side * R * (1.5 + (s.big ? 0.8 : 0)) * (0.6 + p), sy - R * 0.42); ctx.lineTo(sx + s.side * R * 0.66, sy); ctx.lineTo(sx + s.side * R * 1.2 * (0.6 + p), sy + R * 0.42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,255,240,${0.9 * (1 - p)})`; circle(sx, sy, R * 0.34); ctx.fill();
    } else {
      const p = 1 - s.t / s.life; const cx = s.x * PPM - camX, cy = GY - 1.05 * PPM; const sw = (1 - p) * 0.5 * s.side;
      ctx.strokeStyle = s.back ? `rgba(170,255,200,${0.9 * (1 - p * 0.6)})` : `rgba(228,240,250,${0.85 * (1 - p * 0.6)})`; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, s.reach * PPM * 0.82, s.ang - 0.95 + sw, s.ang + 0.95 + sw); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, s.reach * PPM * 0.9, s.ang - 0.8 + sw, s.ang + 0.8 + sw); ctx.stroke();
    }
  }
  // 6) 子弹曳光（带渐隐头尾）
  for (const t of FX.tracers) {
    const a = t.t / t.life; const x1 = t.x1 * PPM - camX, y1 = GY - t.y1 * PPM, x2 = t.x2 * PPM - camX, y2 = GY - t.y2 * PPM;
    ctx.globalAlpha = a; ctx.strokeStyle = t.col || '#ffe0a0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(1, 'rgba(255,240,200,0)'); g.addColorStop(0, 'rgba(255,240,200,0.35)'); // 头部亮
    ctx.globalAlpha = a * 0.6; ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.globalAlpha = a; ctx.fillStyle = '#fffbe8'; circle(x2, y2, 2.4); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // 7) 粒子（血雾 / 弹壳 / 碎屑 / 烟）
  for (const p of FX.parts) {
    const psx = p.x * PPM - camX, psy = GY - p.y * PPM; if (psx < -30 || psx > W + 30) continue;
    const lifeK = clamp(p.t / p.life, 0, 1);
    if (p.smoke) { ctx.globalAlpha = lifeK * 0.42; ctx.fillStyle = p.col; circle(psx, psy, p.size * (1.6 - lifeK * 0.6)); ctx.fill(); }
    else if (p.rot != null) { ctx.globalAlpha = clamp(lifeK * 2.2, 0, 1); ctx.save(); ctx.translate(psx, psy); ctx.rotate(p.rot); ctx.fillStyle = '#2a2416'; ctx.fillRect(-p.size * 1.6, -p.size / 2, p.size * 3.2, p.size); ctx.fillStyle = '#e0b24a'; ctx.fillRect(-p.size * 1.2, -p.size / 2 + 0.6, p.size * 2.4, p.size * 0.5); ctx.restore(); }
    else if (p.blood) { ctx.globalAlpha = lifeK; ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(psx, psy, p.size * 1.25, p.size * 0.82, p.rot || 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.globalAlpha = lifeK; ctx.fillStyle = p.col; ctx.fillRect(psx - p.size / 2, psy - p.size / 2, p.size, p.size); }
  }
  ctx.globalAlpha = 1;
  // 8) 物理掉落物（带地面投影 / 微光 / 名称）
  for (const d of FX.drops) {
    const dsx = d.x * PPM - camX; if (dsx < -70 || dsx > W + 70) continue;
    const sh = clamp(1 - d.y / 2.6, 0.3, 1);
    ctx.fillStyle = `rgba(0,0,0,${0.38 * sh})`; ctx.beginPath(); ctx.ellipse(dsx, GY + 7, 15 * sh, 4.5 * sh, 0, 0, Math.PI * 2); ctx.fill();
    const fl = d.life < 4 && Math.floor(gameT * 8) % 2 === 0;
    const bob = Math.sin(gameT * 3 + (d.x * 7)) * 2;
    const dy = GY - d.y * PPM - 14 + bob;
    ctx.save(); ctx.globalAlpha = fl ? 0.45 : 1;
    const col = ITEMS[d.k] ? ITEMS[d.k].color : '#ffd66a';
    const g = ctx.createRadialGradient(dsx, dy, 2, dsx, dy, 26); g.addColorStop(0, hexA(col, 0.32)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; circle(dsx, dy, 26); ctx.fill();
    ctx.translate(dsx, dy); ctx.rotate(d.rot || 0); drawItemIcon(d.k, 0, 0, 30); ctx.restore();
    ctx.globalAlpha = fl ? 0.5 : 0.95; text((ITEMS[d.k] ? ITEMS[d.k].name : d.k) + (d.n > 1 ? '×' + d.n : ''), dsx, dy - 20, ITEMS[d.k] ? ITEMS[d.k].color : '#fff', 11.5, 'center', 700); ctx.globalAlpha = 1;
  }
  // 9) 飘字
  for (const f of FX.floaters) { const p = 1 - f.t / f.life; ctx.globalAlpha = clamp(f.t / f.life * 1.6, 0, 1); const yy = GY - f.y * PPM - p * 36; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,8,10,0.75)'; ctx.font = `800 ${f.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.strokeText(f.text, f.x * PPM - camX, yy); ctx.textAlign = 'left'; text(f.text, f.x * PPM - camX, yy, f.col, f.size, 'center', 800); } ctx.globalAlpha = 1;
}
// '#rrggbb' → rgba 字符串
function hexA(hex, a) {
  if (!hex || hex[0] !== '#' || hex.length < 7) return `rgba(255,214,106,${a})`;
  const n = parseInt(hex.slice(1, 7), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ------------------------------ 天气（v6：更细腻；暗角交给场景的 v6Vignette） ------------------------------
function drawWeather() {
  const sc = SCENES[S.sceneId] || {};
  const indoor = !!sc.interior || S.sceneId === 'safehouse' || S.phase === 'title';
  const wt = (S.phase === 'title' || S.sceneId === 'safehouse') ? 'ember' : (sc.weather || 'ember');
  if (!indoor) {
    if (wt === 'rain' || wt === 'storm') {
      const n = wt === 'storm' ? 120 : 70;
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const sp = 0.8 + (i % 3) * 0.14; const x = ((i * 197 + 100 - gameT * 640) % (W + 260) + W + 260) % (W + 260) - 130; const y = ((i * 131 + gameT * 1020 * sp) % (H + 60)) - 20;
        ctx.strokeStyle = `rgba(160,196,232,${0.16 + (i % 4) * 0.05})`; ctx.lineWidth = 1 + (i % 3) * 0.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24); ctx.stroke();
      }
      // 地面溅水小圈
      for (let i = 0; i < 14; i++) { const x = ((i * 311 + gameT * 140) % W); const y = GY + 6 + (i % 5) * 8; const p = ((gameT * 2 + i * 0.37) % 1); ctx.strokeStyle = `rgba(180,210,235,${0.28 * (1 - p)})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(x, y, 4 + p * 12, 1.4 + p * 3.4, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (wt === 'storm' && Math.sin(gameT * 0.9) > 0.965) { ctx.fillStyle = 'rgba(200,220,255,0.14)'; ctx.fillRect(0, 0, W, H); }
    } else if (wt === 'fog') {
      for (let i = 0; i < 4; i++) { const fx = ((i * 430 + gameT * (12 + i * 7)) % (W + 640)) - 320; const g = ctx.createRadialGradient(fx, GY - 70, 20, fx, GY - 70, 340); g.addColorStop(0, 'rgba(150,200,190,0.13)'); g.addColorStop(1, 'rgba(150,200,190,0)'); ctx.fillStyle = g; ctx.fillRect(fx - 350, GY - 420, 700, 480); }
      for (let i = 0; i < 30; i++) { const x = ((i * 211 + 60 - gameT * 26) % (W + 80) + W + 80) % (W + 80) - 40; const y = ((i * 97 + 60 + Math.sin(gameT * 0.7 + i) * 30) % (H - 160)) + 40; ctx.fillStyle = 'rgba(170,220,200,0.14)'; ctx.fillRect(x, y, 3, 3); }
    } else {
      // 余烬 / 灰烬：斜向飘落，靠近地面的热流上升
      for (let i = 0; i < 58; i++) {
        const sp = 12 + (i % 5) * 7; const x = ((i * 173 + 40 - gameT * sp + Math.sin(gameT * 0.6 + i) * 30) % (W + 80) + W + 80) % (W + 80) - 40;
        const up = i % 3 === 0; const y = up ? H - ((i * 97 + gameT * (16 + (i % 4) * 6)) % (H - 120)) : ((i * 97 + 30 + gameT * (10 + (i % 4) * 6) + Math.sin(gameT + i) * 20) % (H - 140)) + 30;
        if (wt === 'ash') { ctx.fillStyle = i % 3 === 0 ? 'rgba(224,206,186,0.4)' : 'rgba(160,160,160,0.22)'; ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2); }
        else if (up) { ctx.fillStyle = `rgba(255,${130 + (i % 5) * 14},60,${0.35 + 0.3 * Math.sin(gameT * 6 + i)})`; ctx.beginPath(); ctx.ellipse(x, y, 1.8, 2.8, 0.3, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.fillStyle = i % 3 === 0 ? 'rgba(255,150,70,0.5)' : 'rgba(170,180,190,0.22)'; ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2); }
      }
    }
  } else if (sc.interior) {
    // 室内：从破窗/天窗斜射进来的冷光光柱 + 浮尘
    for (let i = 0; i < 3; i++) {
      const bx = W * 0.16 + i * W * 0.31 - camX * 0.05; const g = ctx.createLinearGradient(bx, 0, bx + 120, GY);
      g.addColorStop(0, 'rgba(180,210,235,0.085)'); g.addColorStop(1, 'rgba(180,210,235,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(bx - 26, 0); ctx.lineTo(bx + 40, 0); ctx.lineTo(bx + 190, GY); ctx.lineTo(bx + 40, GY); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 26; i++) { const x = ((i * 193 + 60 + Math.sin(gameT * 0.4 + i) * 26) % W); const y = ((i * 127 + gameT * 6 * (1 + (i % 3) * 0.4)) % (GY - 40)) + 30; ctx.fillStyle = 'rgba(220,230,240,0.16)'; ctx.fillRect(x, y, 2, 2); }
  }
}

// ------------------------------ 交互提示（底部居中胶囊 + E 键帽） ------------------------------
function drawPrompt() {
  const pr = promptInfo; if (!pr || LOCK || S.panel || DLG || S.phase !== 'playing') return;
  const txt = pr.text || ''; ctx.font = `700 15.5px ${FONT}`; const tw = ctx.measureText(txt).width;
  const w = Math.min(W - 520, tw + 66), x = W / 2 - w / 2, y = H - 104, h = 36;
  const isNone = pr.act === 'none', isLock = pr.hold === 'lock';
  const pulse = 0.72 + 0.28 * Math.sin(gameT * 5);
  ctx.fillStyle = 'rgba(6,10,14,0.80)'; rr(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = isNone ? 'rgba(140,156,170,0.35)' : isLock ? `rgba(255,214,106,${pulse})` : `rgba(120,220,160,${pulse * 0.85})`; ctx.lineWidth = 1.6; rr(x, y, w, h, 18); ctx.stroke();
  if (!isNone) {
    ctx.fillStyle = isLock ? '#ffd66a' : '#8fe0a8'; rr(x + 8, y + 7, 26, 22, 6); ctx.fill();
    ctx.fillStyle = '#14200f'; text(isLock ? '长按' : 'E', x + 21, y + 23, '#14200f', isLock ? 9.5 : 13, 'center', 900);
    text(txt, x + 44, y + 23, isLock ? '#ffe8b8' : '#e2f6e8', 15.5, 'left', 700);
  } else text(txt, x + 22, y + 23, '#b8c4ce', 15.5, 'left', 600);
  if (isLock && keys['KeyE']) { bar(x + 16, y + h - 8, w - 32, 4, P.holdE / 0.45, '#ffd66a'); }
}

// ------------------------------ HUD（v6 瘦身：场景占 80%+） ------------------------------
// 小状态图标：16x16 圆角块 + 单字
function v6MiniStat(x, y, ch, col, frac, flash) {
  ctx.save(); if (flash) ctx.globalAlpha = 0.42 + 0.58 * Math.abs(Math.sin(gameT * 7));
  ctx.fillStyle = hexA(col, 0.22); rr(x, y, 15, 15, 4); ctx.fill();
  ctx.strokeStyle = hexA(col, 0.85); ctx.lineWidth = 1.2; rr(x, y, 15, 15, 4); ctx.stroke();
  text(ch, x + 7.5, y + 12, col, 10.5, 'center', 900);
  // 细条
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(x + 20, y + 4, 120, 7, 3.5); ctx.fill();
  if (frac > 0.005) { const ww = Math.max(3, clamp(frac, 0, 1) * 116); ctx.fillStyle = col; rr(x + 22, y + 6, ww, 3.2, 1.6); ctx.fill(); }
  ctx.restore();
}

function drawHUD() {
  if (S.phase !== 'playing') return;
  const sc = SCENES[S.sceneId]; if (!sc) return;
  const gs = gearStats(); const w = WEAPONS[S.weaponId]; const st = S.weaponId === 'fists' ? null : S.weapons[S.weaponId];
  const inDistrict = sc.danger > 0 && S.sceneId !== 'safehouse';
  const blinkA = (sp, base) => base * (0.42 + 0.58 * Math.abs(Math.sin(gameT * (sp || 6))));
  const clsDef = (typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === S.cls)) || null;

  // ================= 左上：紧凑生存状态条 =================
  {
    const x = 14, y = 12, w0 = 236;
    // 异常图标（先算，决定面板高度）
    const icons = [];
    if (S.bleed > 0) icons.push({ k: '血', col: '#e0564e', txt: '×' + S.bleed, blink: true, tip: '流血' });
    if (S.infection >= 60) icons.push({ k: '烧', col: S.infection >= 100 ? '#e03a8a' : '#c07ad9', txt: Math.round(S.infection) + '%', blink: S.infection >= 100, tip: '感染' });
    if (S.infection > 0.5 && S.infection < 60) icons.push({ k: '染', col: '#a070c8', txt: Math.round(S.infection) + '%', blink: false, tip: '感染风险' });
    if (painEff() > 5) icons.push({ k: '痛', col: '#ff9a4a', txt: Math.round(painEff()), blink: false, tip: '疼痛' });
    if (S.fatigue > 8) icons.push({ k: '疲', col: '#8fb4d0', txt: Math.round(S.fatigue), blink: S.fatigue > 60, tip: '疲劳' });
    if (S.painkiller > 0) icons.push({ k: '药', col: '#6fe89a', txt: Math.ceil(S.painkiller) + 's', blink: false, tip: '镇痛' });
    if (S.nausea > 0) icons.push({ k: '毒', col: '#9fd85a', txt: Math.ceil(S.nausea) + 's', blink: false, tip: '食物中毒' });
    const hpR = S.hp / maxHp(), lowHp = hpR < 0.3, lowH = S.hunger < LOW_HUNGER, lowR = S.rest < LOW_REST;
    const sm = stamMax(), sr = stamRatio(), lowS = S.stamina <= 0, lowS2 = sr < 0.25;
    const hgt = 92 + (icons.length ? 26 : 0) + (S.attrPoints > 0 || S.skillPoints > 0 ? 0 : 0);
    ctx.fillStyle = 'rgba(8,11,15,0.62)'; rr(x, y, w0, hgt, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,190,0.16)'; ctx.lineWidth = 1; rr(x, y, w0, hgt, 10); ctx.stroke();
    // 标题行：Lv · 职业 · 第 N 天
    text(`Lv.${S.level}`, x + 12, y + 23, '#ffd66a', 18, 'left', 800);
    text(clsDef ? clsDef.name : '幸存者', x + 56, y + 22, '#cfd8e0', 12.5, 'left', 700);
    if (S.attrPoints > 0 || S.skillPoints > 0) { ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 4)); text(`● ${S.attrPoints}属 ${S.skillPoints}技 (C)`, x + w0 - 8, y + 22, '#ffb04a', 10.5, 'right', 800); ctx.restore(); }
    else text(`第 ${S.day} 天`, x + w0 - 8, y + 22, '#9fb0bc', 11.5, 'right', 700);
    // 五条细条
    const bx = x + 12, bw = w0 - 24; let by = y + 32;
    const row = (lab, frac, col, valTxt, flash, ch) => {
      ctx.save(); if (flash) ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = hexA(col, 0.9); rr(bx, by, 15, 11, 3); ctx.fill(); text(ch, bx + 7.5, by + 9.5, '#0b1014', 9, 'center', 900);
      const bwid = bw - 20 - 46;
      ctx.fillStyle = 'rgba(255,255,255,0.11)'; rr(bx + 20, by + 2, bwid, 7, 3.5); ctx.fill();
      const ww = clamp(frac, 0, 1) * (bwid - 4); if (ww > 1) { ctx.fillStyle = col; rr(bx + 22, by + 3.5, ww, 4, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(bx + 22, by + 3.5, ww, 1.6, 0.8); ctx.fill(); }
      text(valTxt, bx + bw, by + 10, flash ? col : '#cfd8e0', 10.5, 'right', 700);
      ctx.restore(); by += 13.5;
    };
    row('hp', hpR, lowHp ? '#ff4a44' : '#e0564e', `${Math.ceil(S.hp)}/${maxHp()}`, lowHp, '命');
    row('st', sr, lowS ? '#ff5a3a' : lowS2 ? '#ffb24a' : '#7fd86a', `${Math.round(S.stamina)}/${sm}`, lowS, '力');
    row('hu', S.hunger / 100, lowH ? '#ff6a3a' : '#d9903a', Math.round(S.hunger) + '%', lowH, '饱');
    row('re', S.rest / 100, lowR ? '#ff8a3a' : '#4a9ad9', Math.round(S.rest) + '%', lowR, '休');
    if (S.infection > 0.5) row('in', S.infection / 100, S.infection >= 100 ? '#e03a8a' : S.infection >= 60 ? '#d0745a' : '#a070c8', Math.round(S.infection) + '%', S.infection >= 100, '染');
    // 经验细金线
    const xr = clamp(S.xp / xpNext(), 0, 1);
    ctx.fillStyle = 'rgba(255,214,106,0.14)'; ctx.fillRect(bx, y + hgt - 7, bw, 2.5); ctx.fillStyle = '#e8c24a'; ctx.fillRect(bx, y + hgt - 7, bw * xr, 2.5);
    // 异常小图标
    if (icons.length) {
      let ix = x + 10, iy = y + 93;
      for (let i = 0; i < Math.min(7, icons.length); i++) { const ic = icons[i]; const wd = 30 + String(ic.txt).length * 7;
        ctx.save(); if (ic.blink) ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(gameT * 6));
        ctx.fillStyle = hexA(ic.col, 0.2); rr(ix, iy, wd, 18, 5); ctx.fill(); ctx.strokeStyle = hexA(ic.col, 0.9); ctx.lineWidth = 1.2; rr(ix, iy, wd, 18, 5); ctx.stroke();
        text(ic.k + ' ' + ic.txt, ix + wd / 2, iy + 13, ic.col, 10.5, 'center', 800); ctx.restore(); ix += wd + 4; }
    }
  }

  // ================= 右上：区域 · 危险 · 威胁细条 · 任务追踪（半透明小字） =================
  {
    const rx = W - 16;
    // 区域名 + 危险等级
    if (sc.danger === 0) {
      text('安全屋 · 休整区', rx, 30, '#9fd8b0', 16, 'right', 800);
      text(`难度「${diff().name}」 · 击杀 ${S.kills} · 尸潮 ${S.hordes} · 用时 ${fmtTime(S.playTime)}`, rx, 48, 'rgba(160,178,190,0.72)', 11, 'right', 600);
    } else {
      const dcol = DANGER_COL[sc.danger] || '#ffd66a';
      const nm = sc.name.replace(/\s*·?\s*(街区|区域)?$/, '');
      text(nm, rx - 74, 30, '#ffe2b0', 16, 'right', 800);
      // 危险等级方块 ×5
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i < sc.danger ? dcol : 'rgba(255,255,255,0.13)'; rr(rx - 66 + i * 13, 17, 10, 12, 3); ctx.fill(); }
      // 威胁值细条
      const hAt = hordeAt(); const warnAt = Math.max(40, hAt - 32); const tv = TH.v;
      const tcol = TH.horde ? '#ff4a3a' : tv >= warnAt ? '#ff9a3a' : tv >= hAt * 0.4 ? '#e8c24a' : '#6fa8d8';
      const warnBlink = TH.horde || tv >= warnAt || TH.warn;
      const bw = 206, bx = rx - bw, byy = 38;
      ctx.save(); if (warnBlink) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = 'rgba(6,9,13,0.55)'; rr(bx - 4, byy - 4, bw + 8, 13, 6); ctx.fill();
      ctx.fillStyle = hexA(tcol, 0.9); rr(bx, byy - 1.5, Math.max(2, clamp(tv / hAt, 0, 1) * bw), 5, 2.5); ctx.fill();
      if (tv >= warnAt) { ctx.fillStyle = '#fff'; text(TH.horde ? `尸潮 ${TH.wave}/${TH.waves} 波` : `⚠ 威胁 ${Math.round(tv)}/${hAt}`, bx - 10, byy + 4, '#ffb89a', 10.5, 'right', 800); }
      else text(`威胁 ${Math.round(tv)}/${hAt}`, bx - 10, byy + 4, 'rgba(190,205,218,0.8)', 10.5, 'right', 700);
      ctx.restore();
      if (TH.cooldown > 0) text(`冷却 ${Math.ceil(TH.cooldown)}s`, bx + bw, byy + 17, 'rgba(150,168,182,0.7)', 9.5, 'right', 600);
      else if (inDistrict) text(`产出 ${Math.round(lootMult() * 100)}% · 第${S.visits[sc.id] || 1}次`, bx + bw, byy + 17, 'rgba(150,168,182,0.7)', 9.5, 'right', 600);
    }
    // 任务追踪（2~3 行）
    let qy = sc.danger === 0 ? 72 : 80;
    const activeQ = S.quests.filter(q => !q.claimed);
    ctx.fillStyle = 'rgba(6,9,13,0.34)'; rr(rx - 268, qy - 15, 264, 20 + 17 * Math.min(3, activeQ.length + (S.npcQuest ? 1 : 0)) + (activeQ.length || S.npcQuest ? 0 : 16), 8); ctx.fill();
    text(`任务追踪 · ${activeQ.length}${S.npcQuest ? '＋委托' : ''}`, rx - 8, qy, 'rgba(255,214,140,0.92)', 11.5, 'right', 800);
    qy += 17; let qn = 0;
    if (S.npcQuest && qn < 3) { const q = S.npcQuest; const dn = q.prog >= q.need; const ttl = q.title.replace('老陈的委托 · ', '').slice(0, 15); text(`◆ 老陈·${ttl} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 8, qy, dn ? '#9fe8a0' : 'rgba(255,214,106,0.92)', 11, 'right', 700); qy += 17; qn++; }
    for (const q of activeQ) { if (qn >= 3) break; const dn = q.prog >= q.need; const ttl = q.title.length > 16 ? q.title.slice(0, 15) + '…' : q.title; text(`· ${ttl} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 8, qy, dn ? 'rgba(159,232,160,0.95)' : 'rgba(208,220,230,0.84)', 11, 'right', 600); qy += 17; qn++; }
    if (!qn) text('回安全屋任务板接任务（E 任务板）', rx - 8, qy, 'rgba(150,168,182,0.75)', 11, 'right', 600);
  }

  // ================= 顶部中间：尸潮警告横幅 / Boss 血条 =================
  if (inDistrict && bossRef && !bossRef.dead) {
    const bw = 380, bx = W / 2 - bw / 2, by = 14;
    ctx.fillStyle = 'rgba(20,8,14,0.78)'; rr(bx, by, bw, 34, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,150,0.62)'; ctx.lineWidth = 1.6; rr(bx, by, bw, 34, 8); ctx.stroke();
    text(`☠ ${ZOMBIE_NAME[bossRef.type] || '特殊感染者'}  Lv.${bossRef.danger || sc.danger}`, bx + 12, by + 15, '#ff8ac0', 12.5, 'left', 800);
    text(`${Math.ceil(bossRef.hp)} / ${bossRef.maxHp}`, bx + bw - 12, by + 15, '#ffd0e0', 11.5, 'right', 700);
    bar(bx + 12, by + 20, bw - 24, 9, bossRef.hp / bossRef.maxHp, '#e03a8a', 'rgba(0,0,0,0.5)');
  }
  if (inDistrict && TH.horde && TH.waves > 0) {
    const pulse = 0.62 + 0.38 * Math.sin(gameT * 6.5); const bw = 420, bx = W / 2 - bw / 2, by = (bossRef && !bossRef.dead) ? 54 : 16;
    ctx.fillStyle = `rgba(128,14,10,${0.74 * pulse})`; rr(bx, by, bw, 28, 8); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,100,${0.85 * pulse})`; ctx.lineWidth = 1.5; rr(bx, by, bw, 28, 8); ctx.stroke();
    const alive = zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0);
    text(`☠ 尸 潮 来 袭 · 第 ${TH.wave}/${TH.waves} 波 · 场上 ${alive} 只${TH.pending > 0 ? ' · 增援将至' : ''}`, W / 2, by + 18.5, '#ffe6dc', 13.5, 'center', 800);
  } else if (inDistrict && TH.v >= Math.max(40, hordeAt() - 32)) {
    const pulse = 0.5 + 0.5 * Math.sin(gameT * 7); const bw = 330, bx = W / 2 - bw / 2, by = 16;
    ctx.fillStyle = `rgba(120,60,10,${0.62 * pulse})`; rr(bx, by, bw, 24, 7); ctx.fill();
    text(`⚠ 威胁过高：丧尸正在聚集（${Math.round(TH.v)}/${hordeAt()}）`, W / 2, by + 16, '#ffe8c8', 12.5, 'center', 800);
  }

  // ================= 左下：当前武器 + 弹药 + 耐久 + 护具 =================
  {
    const x = 14, y = H - 80, w0 = 236, h0 = 68;
    ctx.fillStyle = 'rgba(8,11,15,0.62)'; rr(x, y, w0, h0, 10); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.16)'; ctx.lineWidth = 1; rr(x, y, w0, h0, 10); ctx.stroke();
    const qlv = st ? (st.lv || 1) : 1; const qcol = st ? QUAL_COL[qlv] : '#8fa0ac';
    // 武器图标（58px）
    ctx.save(); ctx.beginPath(); rr(x + 6, y + 6, 70, 38, 6); ctx.clip(); drawWeaponIcon(S.weaponId, x + 41, y + 25, 58); ctx.restore();
    const rawN = wDisplayName(S.weaponId); const wn = rawN.length > 8 ? rawN.slice(0, 7) + '…' : rawN;
    const tx = x + 82, tr = x + w0 - 8;
    text(wn, tx, y + 17, qcol, 12.5, 'left', 800);
    if (w.kind === 'gun') {
      const mag = st.mag, ms = magSize(S.weaponId), res = S.bag[w.ammo] || 0;
      text(`${mag}`, tx, y + 37, mag === 0 ? '#ff6a5a' : '#fff', 18, 'left', 800);
      const mw = mag >= 100 ? 32 : mag >= 10 ? 21 : 11;
      text(`/ ${ms}  备 ${res}`, tx + mw, y + 36, '#b8c4ce', 11, 'left', 700);
      const dr = clamp(st.dur / wDurMax(S.weaponId), 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(tx, y + 43, 140, 4, 2); ctx.fill(); ctx.fillStyle = dr < 0.3 ? '#d94a4a' : '#8fa0ac'; rr(tx, y + 43, Math.max(2, dr * 140), 4, 2); ctx.fill();
      if (st.jammed) text('卡壳 R', tr, y + 17, Math.floor(gameT * 5) % 2 ? '#ff5a4a' : '#ffb04a', 11, 'right', 800);
      else if (P.reloading) text(P.reloadKind === 'unjam' ? '排障…' : '装填…', tr, y + 17, '#7fd4ff', 11, 'right', 700);
      else if (st.mods && st.mods.suppressor) text('消音', tr, y + 17, '#8fe0b0', 10.5, 'right', 700);
    } else if (S.weaponId === 'fists') {
      text('徒手', tx, y + 37, '#b8c4ce', 13, 'left', 700);
    } else {
      const dr = clamp(st.dur / wDurMax(S.weaponId), 0, 1);
      text(`耐久 ${Math.ceil(st.dur)}/${wDurMax(S.weaponId)}`, tx, y + 32, dr < 0.25 ? '#ff8a7a' : '#c8d2da', 11.5, 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(tx, y + 38, 140, 4, 2); ctx.fill(); ctx.fillStyle = dr < 0.25 ? '#d94a4a' : '#c9a24a'; rr(tx, y + 38, Math.max(2, dr * 140), 4, 2); ctx.fill();
      if (st.dur <= 0) text('损毁', tr, y + 17, '#ff5a4a', 11, 'right', 800);
    }
    // 护具 4 小条（头/躯/腿/包）一行排列
    for (let i = 0; i < 4; i++) { const inst = S.gear[ARMOR_SLOTS[i]]; const pct = inst ? clamp(inst.dur / durMaxOf(inst), 0, 1) : 0; const bx2 = tx + i * 36, by2 = y + 52;
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(bx2, by2, 33, 12, 3); ctx.fill();
      if (inst) { ctx.fillStyle = pct > 0.5 ? '#5fb87a' : pct > 0.2 ? '#e8b24a' : '#d94a4a'; rr(bx2, by2, Math.max(4, pct * 33), 12, 3); ctx.fill(); }
      text(['头', '躯', '腿', '包'][i], bx2 + 16.5, by2 + 9.5, inst ? '#0b1014' : '#5a646c', 8.5, 'center', 900); }
    // 潜行 / 噪音小指示
    const nr = inDistrict ? P.noiseR : 0;
    const nCol = nr < 2 ? '#7fd4ff' : nr < 4 ? '#e8c24a' : nr < 6.5 ? '#ff9a3a' : '#ff5a4a';
    const stance = !inDistrict ? '安全' : P.crouch ? '潜行' : nr >= 4.5 ? '奔跑' : nr >= 4 ? '脚步' : nr >= 2 ? '安静' : '静谧';
    text(`噪音 ${nf1(nr)}·${stance}`, x + 8, y + 60, P.crouch ? '#9fe8a0' : nCol, 10, 'left', 700);
  }

  // ================= 右下：交互提示在中间；快捷栏（收起式 1 行/2 行小格）+ 一行小字 =================
  {
    const x0 = W - 14, rw = 232; let ry = H - 80;
    ctx.fillStyle = 'rgba(8,11,15,0.52)'; rr(x0 - rw, ry, rw, 68, 10); ctx.fill();
    // 仅显示已拥有的武器（最多 12 格，6 列 × 2 行）
    const owned = []; for (let i = 0; i < SLOTS.length; i++) if (S.weapons[SLOTS[i]] && S.weapons[SLOTS[i]].owned) owned.push(SLOTS[i]);
    const cols = 7, cw = 30, chh = 20;
    for (let i = 0; i < Math.min(14, owned.length); i++) { const id = owned[i], ws = S.weapons[id]; const cx = x0 - rw + 5 + (i % cols) * (cw + 2), cy = ry + 5 + Math.floor(i / cols) * (chh + 2); const sel = S.weaponId === id;
      ctx.fillStyle = sel ? 'rgba(255,214,106,0.92)' : 'rgba(110,128,146,0.34)'; rr(cx, cy, cw - 1, chh, 4); ctx.fill();
      const qc = QUAL_COL[ws.lv || 1];
      text(WEAPONS[id].short, cx + (cw - 1) / 2, cy + 13.5, sel ? '#1c1408' : qc, 10, 'center', 800);
      if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; rr(cx, cy, cw - 1, chh, 4); ctx.stroke(); }
    }
    if (!owned.length) text('（无武器）', x0 - rw / 2, ry + 17, '#5f7080', 10.5, 'center', 600);
    // 一行小字
    text('Tab 背包 · C 人物 · Y 天赋 · V 徒手 · R 装弹 · F 食/拾取 · G 药 · 1~] 切枪', x0 - 4, ry + 60, 'rgba(156,172,186,0.72)', 9.5, 'right', 600);
    // 背包容量/负重小字（快捷栏上方）
    const tw = totalWeight(), cc = carryCap(), over = tw > cc;
    text(`背包 ${bagUsed()}/${bagCap()} 格 · ${nf1(tw)}/${cc}kg` + (over ? ' 超重' : ''), x0 - 4, ry - 6, over ? '#ff9a6a' : 'rgba(176,192,206,0.78)', 10.5, 'right', 600);
    text(`护具 ${Math.round(armorDurabilityPct() * 100)}% · 评分 ${gearScore()} · 声望 ${S.rep}`, x0 - 4, ry - 20, 'rgba(150,166,180,0.66)', 10, 'right', 500);
  }
}

// ------------------------------ 开锁小游戏（v6 精致锁芯 / 指针 UI） ------------------------------
function drawLockGame() {
  const lk = LOCK; if (!lk) return;
  ctx.fillStyle = 'rgba(2,5,8,0.70)'; ctx.fillRect(0, 0, W, H);
  const px = 250, py = 128, pw = 780, ph = 464;
  const fl = clamp((lk.flash || 0) / 0.35, 0, 1);
  // 面板
  ctx.fillStyle = 'rgba(14,19,25,0.975)'; rr(px, py, pw, ph, 16); ctx.fill();
  const bg = ctx.createLinearGradient(0, py, 0, py + 90); bg.addColorStop(0, 'rgba(255,214,106,0.09)'); bg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = bg; rr(px, py, pw, 90, 16); ctx.fill();
  ctx.strokeStyle = fl > 0 ? `rgba(255,90,80,${0.4 + 0.6 * fl})` : 'rgba(255,214,106,0.42)'; ctx.lineWidth = fl > 0 ? 4 : 2; rr(px, py, pw, ph, 16); ctx.stroke();
  if (fl > 0) { // 失败红闪：整块面板描红 + 边缘脉冲
    ctx.fillStyle = `rgba(255,60,50,${0.12 * fl})`; rr(px, py, pw, ph, 16); ctx.fill();
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.9); g.addColorStop(0, 'rgba(255,40,30,0)'); g.addColorStop(1, `rgba(255,50,40,${0.34 * fl})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 标题
  text('开锁', px + 30, py + 40, '#ffe2b0', 24, 'left', 800);
  text(`· ${lk.node ? lk.node.name : ''}`, px + 84, py + 40, '#c8d2da', 18, 'left', 700);
  const lockCol = (typeof LOCK_COL !== 'undefined' && LOCK_COL[lk.L]) || DANGER_COL[lk.L] || '#ffd66a';
  ctx.fillStyle = hexA(lockCol, 0.18); rr(px + pw - 30 - 130, py + 18, 130, 28, 8); ctx.fill(); ctx.strokeStyle = hexA(lockCol, 0.8); ctx.lineWidth = 1.4; rr(px + pw - 30 - 130, py + 18, 130, 28, 8); ctx.stroke();
  text(`${(typeof LOCK_NAMES !== 'undefined' && LOCK_NAMES[lk.L]) || '锁'}  Lv.${lk.L}`, px + pw - 95, py + 37, lockCol, 14, 'center', 800);
  text(`工具：${lk.tool.name} · 有效开锁等级 ${lk.eff}（开锁 Lv.${skillLv('lockpick')} ${lk.tool.skillBonus >= 0 ? '+' : ''}${lk.tool.skillBonus}） · 需成功 ${lk.need} 次`, px + 30, py + 70, '#a8b6c4', 13.5, 'left', 600);

  // ---- 锁芯（右侧） ----
  {
    const cx = px + pw - 96, cy = py + 58;
    ctx.fillStyle = '#0c1116'; circle(cx, cy, 44); ctx.fill();
    const gg = ctx.createLinearGradient(cx - 40, cy - 40, cx + 40, cy + 40); gg.addColorStop(0, '#f0d888'); gg.addColorStop(0.5, '#b8903a'); gg.addColorStop(1, '#6a5220');
    ctx.strokeStyle = gg; ctx.lineWidth = 7; circle(cx, cy, 40); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; circle(cx, cy, 44); ctx.stroke();
    // 刻度
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + gameT * 0.2; ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,214,106,0.75)' : 'rgba(255,214,106,0.28)'; ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 29, cy + Math.sin(a) * 29); ctx.lineTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35); ctx.stroke(); }
    // 锁孔（随指针旋转）
    const spin = (lk.ptr || 0) * Math.PI * 2 * 0.5 + (lk.dir || 1) * 0.4;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin);
    ctx.fillStyle = '#05080b'; circle(0, 0, 11); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0); ctx.lineTo(3, 16); ctx.lineTo(-3, 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = lk.tool.color || '#9fd8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke(); ctx.fillStyle = lk.tool.color || '#9fd8ff'; circle(0, -30, 4); ctx.fill();
    ctx.restore();
  }
  // ---- 轨道 ----
  const bx = px + 50, bw = pw - 100, by = py + 186, bh = 64;
  ctx.fillStyle = '#080d12'; rr(bx - 4, by - 4, bw + 8, bh + 8, 14); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.22)'; ctx.lineWidth = 1.5; rr(bx - 4, by - 4, bw + 8, bh + 8, 14); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.025)'; rr(bx, by, bw, bh, 10); ctx.fill();
  const zx = bx + (lk.zoneX - lk.zoneW / 2) * bw, zw = Math.max(8, lk.zoneW * bw);
  const zg = ctx.createLinearGradient(zx, 0, zx + zw, 0); zg.addColorStop(0, 'rgba(70,210,120,0.20)'); zg.addColorStop(0.5, 'rgba(120,255,165,0.46)'); zg.addColorStop(1, 'rgba(70,210,120,0.20)');
  ctx.fillStyle = zg; rr(zx, by + 5, zw, bh - 10, 8); ctx.fill(); ctx.strokeStyle = `rgba(110,236,150,${0.7 + 0.3 * Math.sin(gameT * 6)})`; ctx.lineWidth = 2; rr(zx, by + 5, zw, bh - 10, 8); ctx.stroke();
  for (let i = 0; i <= 20; i++) { const tx = bx + bw * i / 20; ctx.fillStyle = i % 5 === 0 ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.08)'; ctx.fillRect(tx - 0.8, by + 6, 1.6, i % 5 === 0 ? bh - 12 : 8); }
  // 指针（带发光）
  const pxp = bx + clamp(lk.ptr, 0, 1) * bw; const bad = (lk.flash || 0) > 0;
  const pc = bad ? '#ff5a4a' : '#ffd66a';
  ctx.save(); ctx.shadowColor = pc; ctx.shadowBlur = 14; ctx.fillStyle = pc;
  ctx.fillRect(pxp - 2.5, by - 14, 5, bh + 28);
  ctx.beginPath(); ctx.moveTo(pxp - 13, by - 14); ctx.lineTo(pxp + 13, by - 14); ctx.lineTo(pxp, by + 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(pxp - 13, by + bh + 14); ctx.lineTo(pxp + 13, by + bh + 14); ctx.lineTo(pxp, by + bh - 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  // 失败：从指针处扩散的红色噪音波纹
  if (bad) { for (let k = 0; k < 3; k++) { const pp = (1 - fl + k * 0.33) % 1; ctx.strokeStyle = `rgba(255,90,80,${0.55 * fl * (1 - pp)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(pxp, by + bh / 2, 20 + pp * 130, 22 + pp * 52, 0, 0, Math.PI * 2); ctx.stroke(); } }
  // ---- 进度 ----
  text(`进度 ${lk.stage} / ${lk.need}`, bx, by + bh + 46, '#dfe8ee', 18, 'left', 800);
  for (let i = 0; i < lk.need; i++) { const cx2 = bx + 150 + i * 32, cy2 = by + bh + 40; ctx.fillStyle = i < lk.stage ? '#5fe08a' : 'rgba(255,255,255,0.12)'; circle(cx2, cy2, 11); ctx.fill(); if (i === lk.stage) { ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 2; circle(cx2, cy2, 14); ctx.stroke(); } if (i < lk.stage) text('✓', cx2, cy2 + 4.5, '#062014', 13, 'center', 900); }
  text(`绿区宽 ${Math.round(lk.zoneW * 100)}% · 指针速度 ${nf1(lk.speed)} · 已失误 ${lk.fails} 次`, bx + bw, by + bh + 46, '#8fa0ac', 12.5, 'right', 600);
  // 提示信息
  ctx.fillStyle = bad ? 'rgba(120,24,20,0.55)' : 'rgba(255,214,106,0.08)'; rr(bx, by + bh + 66, bw, 32, 8); ctx.fill();
  text(lk.msg, bx + bw / 2, by + bh + 87, bad ? '#ff9a8a' : '#ffd66a', 15.5, 'center', 700);
  const alive = zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0);
  text(`门外丧尸：${alive} 只 · 威胁值 ${Math.round(TH.v)} · 失误会增加噪音与威胁（卡锁 / 警铃 / 引来尸群）`, px + pw / 2, py + ph - 54, alive > 0 ? '#e8a48a' : '#8fa0ac', 12.5, 'center', 600);
  // 键位胶囊
  const hint1 = '空格 在绿区推进', hint2 = 'Esc / Q 放弃';
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; rr(px + pw / 2 - 168, py + ph - 44, 168, 28, 14); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.5)'; ctx.lineWidth = 1.4; rr(px + pw / 2 - 168, py + ph - 44, 168, 28, 14); ctx.stroke();
  text(hint1, px + pw / 2 - 84, py + ph - 25, '#ffe2b0', 13, 'center', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(px + pw / 2 + 4, py + ph - 44, 164, 28, 14); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.4)'; rr(px + pw / 2 + 4, py + ph - 44, 164, 28, 14); ctx.stroke();
  text(hint2, px + pw / 2 + 86, py + ph - 25, '#b8c4ce', 13, 'center', 600);
}

// ------------------------------ 渲染后处理（v6）：动态准星（后坐力扩散）+ 爆头提示 ------------------------------
function v5PostRender() {
  if (S.phase !== 'playing' || S.panel || LOCK || !world || P.dead) return;
  // 准星（仅枪械；安全屋外/内均可显示，安全屋内更淡）
  const w = WEAPONS[S.weaponId];
  V6C.spreadKick = Math.max(0, (V6C.spreadKick || 0) - (V6C.spreadKick || 0) * 0.12 - 0.04);
  if (w && w.kind === 'gun' && S.sceneId !== 'safehouse') {
    const mx = mouse.x, my = mouse.y; const sp = V6C.spreadKick || 0;
    const base = 9 + sp * 0.8 + (S.rest < LOW_REST ? 4 : 0) + (painEff() > 30 ? 4 : 0);
    ctx.save(); ctx.strokeStyle = 'rgba(255,244,214,0.88)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a); ctx.beginPath(); ctx.moveTo(mx + c * base, my + s * base); ctx.lineTo(mx + c * (base + 7), my + s * (base + 7)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,244,214,0.9)'; ctx.beginPath(); ctx.arc(mx, my, 1.6, 0, Math.PI * 2); ctx.fill();
    if (st0_jammed()) { ctx.strokeStyle = 'rgba(255,90,74,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 10, my - 10); ctx.lineTo(mx + 10, my + 10); ctx.moveTo(mx + 10, my - 10); ctx.lineTo(mx - 10, my + 10); ctx.stroke(); }
    ctx.restore();
  }
  // 爆头准星提示（鼠标移到丧尸头部区间）
  for (const z of zombies) {
    if (z.dead) continue; const d = ZOMBIES[z.type]; const s = d.h / 1.7;
    const sx = z.x * PPM - camX; if (sx < -40 || sx > W + 40) continue;
    const hy = GY - d.h * PPM - 44;
    const dx = mouse.x - sx, dy = mouse.y - hy;
    if (dx * dx + dy * dy < 30 * 30) {
      ctx.save(); ctx.strokeStyle = Math.floor(gameT * 6) % 2 ? '#ffd54a' : '#ff8a4a'; ctx.lineWidth = 2.2;
      circle(sx, hy, 14 + Math.sin(gameT * 8) * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx - 24, hy); ctx.lineTo(sx - 11, hy); ctx.moveTo(sx + 11, hy); ctx.lineTo(sx + 24, hy); ctx.moveTo(sx, hy - 24); ctx.lineTo(sx, hy - 11); ctx.stroke();
      if (WEAPONS[S.weaponId].kind === 'gun') text(`爆头 ${Math.round(v5HeadCritChance(S.weaponId) * 100)}%`, sx, hy - 24, '#ffd54a', 12, 'center', 800);
      ctx.restore();
    }
  }
}
function st0_jammed() { const st = S.weaponId === 'fists' ? null : S.weapons[S.weaponId]; return !!(st && st.jammed); }

// 测试导出
try { if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, { V6C, V6_PM, V6_PS, v6IkElbow }); } catch (e) { }