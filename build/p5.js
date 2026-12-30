// ============================== 渲染：公共绘图工具 ==============================
function rr(x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function text(str, x, y, col, size, align, weight) { ctx.font = `${weight || 600} ${size || 16}px ${FONT}`; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || '#e8eef2'; ctx.fillText(str, x, y); }
function wrapLines(str, maxW, size, weight) { ctx.font = `${weight || 500} ${size}px ${FONT}`; const out = []; let cur = ''; for (const ch of str) { if (ch === '\n') { out.push(cur); cur = ''; continue; } if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; }
function fmtTime(t) { const s = Math.floor(t); return `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`; }
function bar(x, y, w, h, pct, col, bg) { ctx.fillStyle = bg || 'rgba(255,255,255,0.10)'; rr(x, y, w, h, h / 2); ctx.fill(); const ww = Math.max(0, Math.min(1, pct)) * (w - 4); if (ww > 0.5) { ctx.fillStyle = col; rr(x + 2, y + 2, ww, h - 4, (h - 4) / 2); ctx.fill(); } }

const SKY_COL = {
  market: ['#070c12', '#101c26', '#1e2a2b', '#c98a3e'], hardware: ['#0d0a08', '#1e1610', '#30231a', '#e08a3a'],
  police: ['#050a12', '#0d1826', '#172636', '#5ea0e8'], hospital: ['#05100e', '#0c1d1a', '#142c28', '#5fc898'],
  checkpoint: ['#100809', '#201014', '#34191b', '#e0644a']
};
const BUILD_COL = {
  market: ['#26302c', '#332a24', '#1c2629', '#2a261f'], hardware: ['#33251b', '#29221c', '#3a2e26', '#221e1c'],
  police: ['#1a242f', '#1f2c3a', '#17202b', '#24303e'], hospital: ['#1a2926', '#1f2f2b', '#16231f', '#253431'],
  checkpoint: ['#28201c', '#2e251e', '#1d211a', '#33271e']
};
const SIGN_NAMES = {
  market: ['好邻居便利店', '永利当铺', '老街面馆', '洁净洗衣'], hardware: ['铁砧五金', '老张汽修', '城建建材', '钥匙锁匠'],
  police: ['第 9 分局', '联合城法院', '档案局', '临时拘留所'], hospital: ['圣玛丽医院', '门诊药房', '急诊中心', '病理楼'],
  checkpoint: ['军事检查站', '军需仓库', '3 号哨塔', '指挥所']
};

// ============================== 渲染：街区 / 背景 ==============================
function drawSky(sc) {
  const c = SKY_COL[sc.id] || SKY_COL.market; const g = ctx.createLinearGradient(0, 0, 0, GY + 20);
  g.addColorStop(0, c[0]); g.addColorStop(0.55, c[1]); g.addColorStop(0.86, c[2]); g.addColorStop(1, c[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY + 8);
  // 雾霾光晕
  const hg = ctx.createRadialGradient(W * 0.32, GY - 30, 10, W * 0.32, GY - 30, 520);
  hg.addColorStop(0, 'rgba(255,150,70,0.16)'); hg.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = hg; ctx.fillRect(0, GY - 520, W, 640);
  // 月亮 / 冷云
  const mx = 980, my = 96;
  const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 120); mg.addColorStop(0, 'rgba(200,220,255,0.22)'); mg.addColorStop(1, 'rgba(200,220,255,0)');
  ctx.fillStyle = mg; ctx.fillRect(mx - 130, my - 130, 260, 260);
  ctx.fillStyle = '#cfd9e6'; circle(mx, my, 34); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,44,0.55)'; circle(mx - 12, my - 8, 30); ctx.fill();
  // 缓慢飘动的云带
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 + gameT * (5 + i)) % (W + 500)) - 250, cy = 60 + i * 42;
    ctx.fillStyle = 'rgba(12,18,26,0.5)'; ctx.beginPath(); ctx.ellipse(cx, cy, 220, 26 + i * 4, 0, 0, Math.PI * 2); ctx.fill();
  }
}
function drawSkyline(par, scId) {
  const base = GY + 4; const col = 'rgba(10,16,24,0.92)';
  for (let i = 0; i < 22; i++) {
    const rng = mulberry32(hashStr(scId + '-sky' + i));
    const wx = i * 4.6 - 4, wm = 3.2 + rng() * 2.2, hm = 3.4 + rng() * 5.2;
    const sx = wx * PPM - camX * par - 120; if (sx > W + 60 || sx + wm * PPM < -60) continue;
    ctx.fillStyle = col; ctx.fillRect(sx, base - hm * PPM, wm * PPM, hm * PPM);
    // 屋顶天线/水塔
    if (rng() < 0.4) { ctx.fillRect(sx + wm * PPM * 0.3, base - hm * PPM - 26, 3, 26); }
    if (rng() < 0.3) { ctx.fillStyle = 'rgba(10,16,24,0.92)'; ctx.fillRect(sx + wm * PPM * 0.62, base - hm * PPM - 18, 20, 14); }
    // 零星亮窗
    for (let k = 0; k < 7; k++) { if (rng() < 0.3) { const lx = sx + 8 + rng() * (wm * PPM - 20), ly = base - hm * PPM + 12 + rng() * (hm * PPM - 40); ctx.fillStyle = rng() < 0.5 ? 'rgba(255,196,110,0.35)' : 'rgba(140,180,220,0.22)'; ctx.fillRect(lx, ly, 6, 9); } }
  }
}
function drawFacades(sc) {
  const dg = sc.danger, cols = BUILD_COL[sc.id] || BUILD_COL.market, names = SIGN_NAMES[sc.id] || SIGN_NAMES.market;
  const seg = 7.5;
  for (let i = -1; i < Math.ceil(sc.length / seg) + 1; i++) {
    const wx = -2.5 + i * seg; const sx = wx * PPM - camX, wpx = seg * PPM - 8;
    if (sx > W + 40 || sx + wpx < -40) continue;
    const rng = mulberry32(hashStr(sc.id + '-b' + i));
    const hm = 5.0 + rng() * 2.6; const top = GY - hm * PPM;
    // 楼体
    ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(sx, top, wpx, hm * PPM);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(sx, top, wpx, 8); ctx.fillRect(sx + wpx - 6, top, 6, hm * PPM);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(sx, top + hm * PPM * 0.52, wpx, 5);   // 层间腰线
    // 砖缝
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1;
    for (let y = top + 24; y < GY - 10; y += 22) { ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + wpx, y); ctx.stroke(); }
    // 锈迹水痕
    for (let k = 0; k < 3; k++) { const rx = sx + rng() * wpx; ctx.fillStyle = 'rgba(120,62,28,0.20)'; ctx.fillRect(rx, top + rng() * 60, 6 + rng() * 10, 60 + rng() * hm * PPM * 0.4); }
    // 二楼窗户
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const ww = 74, wh = 78; const wx2 = sx + 34 + c * 196, wy2 = top + 46 + r * 150;
      ctx.fillStyle = '#0a0f14'; ctx.fillRect(wx2, wy2, ww, wh);
      const lit = rng(); ctx.fillStyle = lit < 0.16 ? 'rgba(255,190,110,0.30)' : lit < 0.3 ? 'rgba(110,160,210,0.14)' : 'rgba(30,44,56,0.65)'; ctx.fillRect(wx2 + 4, wy2 + 4, ww - 8, wh - 8);
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(wx2 + ww / 2 - 2, wy2, 4, wh); ctx.fillRect(wx2, wy2 + wh / 2 - 2, ww, 4);
      if (rng() < 0.4) { ctx.strokeStyle = 'rgba(150,170,190,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(wx2 + rng() * ww, wy2); ctx.lineTo(wx2 + rng() * ww, wy2 + wh * 0.5); ctx.stroke(); }
      // 破碎玻璃
      ctx.fillStyle = '#0a0f14'; if (rng() < 0.5) { ctx.beginPath(); ctx.moveTo(wx2 + 4, wy2 + 4); ctx.lineTo(wx2 + 30 + rng() * 20, wy2 + 4); ctx.lineTo(wx2 + 4, wy2 + 30 + rng() * 30); ctx.closePath(); ctx.fill(); }
    }
    // 底层：招牌 / 卷帘门 / 店面
    const sy = GY - 3.05 * PPM;
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(sx + 16, sy, wpx - 32, 46);
    ctx.fillStyle = ['#7a3a2a', '#2a4a5a', '#5a4a22', '#3a3a4a'][i & 3]; ctx.fillRect(sx + 20, sy + 4, wpx - 40, 38);
    text(names[Math.abs(i) % names.length], sx + wpx / 2, sy + 23, 'rgba(240,225,200,0.78)', 22, 'center', 800);
    // 卷帘门 / 橱窗
    const gy0 = GY - 2.55 * PPM;
    ctx.fillStyle = '#171d22'; ctx.fillRect(sx + 44, gy0, wpx - 88, 2.55 * PPM - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
    for (let y = gy0 + 8; y < GY; y += 12) { ctx.beginPath(); ctx.moveTo(sx + 44, y); ctx.lineTo(sx + wpx - 44, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(110,150,190,0.10)'; ctx.fillRect(sx + 56, gy0 + 10, wpx / 2 - 70, 2.2 * PPM);
    // 封条
    if (rng() < 0.6) { ctx.save(); ctx.translate(sx + wpx * 0.62, gy0 + 90); ctx.rotate(-0.32); ctx.fillStyle = 'rgba(220,200,90,0.38)'; ctx.fillRect(-56, -9, 112, 18); text('封锁线', 0, 0, 'rgba(30,26,10,0.9)', 13, 'center', 800); ctx.restore(); }
    // 落水管
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(sx + 10, top, 5, hm * PPM);
  }
}
function streetLamps(len) { const out = []; for (let x = 5.6; x < len - 1; x += 10.4) out.push(x); return out; }
function drawLamp(lx) {
  const sx = lx * PPM - camX; if (sx < -160 || sx > W + 160) return;
  const top = GY - 4.6 * PPM; const on = TH.power !== false;
  // 冷色光锥
  if (on) {
    const flick = 0.085 + 0.02 * Math.sin(gameT * 7 + lx);
    const cg = ctx.createLinearGradient(0, top, 0, GY);
    cg.addColorStop(0, `rgba(130,190,255,${flick + 0.06})`); cg.addColorStop(1, 'rgba(130,190,255,0.015)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(sx + 30, top + 16); ctx.lineTo(sx - 66, GY + 6); ctx.lineTo(sx + 250, GY + 6); ctx.lineTo(sx + 78, top + 16); ctx.closePath(); ctx.fill();
    const gg = ctx.createRadialGradient(sx + 54, top + 14, 2, sx + 54, top + 14, 70); gg.addColorStop(0, 'rgba(190,225,255,0.5)'); gg.addColorStop(1, 'rgba(190,225,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(sx - 20, top - 56, 150, 140);
  }
  // 灯杆
  ctx.fillStyle = '#232a31'; ctx.fillRect(sx, top, 9, 4.6 * PPM);
  ctx.fillStyle = '#2c343c'; ctx.fillRect(sx, top, 84, 8);
  ctx.fillStyle = on ? '#cfe6ff' : '#3a444e'; rr(sx + 56, top + 8, 34, 9, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx + 2, top + 40, 5, 120);   // 锈迹
}
function drawGround(sc, len) {
  const g = ctx.createLinearGradient(0, GY, 0, H); g.addColorStop(0, '#1b2026'); g.addColorStop(0.35, '#12161a'); g.addColorStop(1, '#07090b');
  ctx.fillStyle = g; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = '#2b343c'; ctx.fillRect(0, GY, W, 4);                 // 路缘石
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, GY + 4, W, 3);
  // 裂缝 / 积水 / 杂物（世界锚定的确定性伪随机）
  for (let i = 0; i < Math.ceil(len / 1.1); i++) {
    const rng = mulberry32(hashStr(sc.id + '-g' + i)); const wx = i * 1.1 + rng() * 0.6; const sx = wx * PPM - camX; if (sx < -120 || sx > W + 120) continue;
    const k = rng();
    if (k < 0.36) {   // 裂缝
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, GY + 14 + rng() * 30); ctx.lineTo(sx + 16 + rng() * 24, GY + 30 + rng() * 46); ctx.lineTo(sx + 34 + rng() * 30, GY + 44 + rng() * 50); ctx.stroke();
    } else if (k < 0.5) {   // 积水
      ctx.fillStyle = 'rgba(90,140,190,0.12)'; ctx.beginPath(); ctx.ellipse(sx, GY + 42 + rng() * 30, 26 + rng() * 34, 5 + rng() * 4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (k < 0.68) {  // 碎石
      ctx.fillStyle = 'rgba(90,100,110,0.5)'; for (let j = 0; j < 4; j++) ctx.fillRect(sx + rng() * 34, GY + 16 + rng() * 60, 4 + rng() * 7, 3 + rng() * 4);
    } else if (k < 0.8) {   // 杂草
      ctx.strokeStyle = 'rgba(90,110,70,0.55)'; ctx.lineWidth = 2; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(sx + j * 5, GY + 8); ctx.lineTo(sx + j * 5 + (rng() - 0.5) * 12, GY - 2 - rng() * 8); ctx.stroke(); }
    } else if (k < 0.9) {   // 褪色标线
      ctx.fillStyle = 'rgba(200,190,120,0.13)'; ctx.fillRect(sx, GY + 88, 42, 7);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, H - 66, W, 66);
}
function drawExitSign() {
  if (!world) return; const sx = world.exitX * PPM - camX; if (sx < -140 || sx > W + 140) return;
  // 撤离门
  ctx.fillStyle = '#1c2a24'; ctx.fillRect(sx - 34, GY - 2.5 * PPM, 68, 2.5 * PPM);
  ctx.fillStyle = '#0d1411'; ctx.fillRect(sx - 24, GY - 2.3 * PPM, 48, 2.3 * PPM);
  ctx.fillStyle = '#3a5a46'; ctx.fillRect(sx - 24, GY - 2.3 * PPM, 48, 8);
  ctx.fillStyle = '#9fe0b0'; circle(sx + 14, GY - 1.2 * PPM, 4); ctx.fill();
  // EXIT 灯牌
  const on = Math.floor(gameT * 2) % 2 === 0;
  ctx.fillStyle = on ? 'rgba(60,220,130,0.9)' : 'rgba(40,150,90,0.6)'; rr(sx - 44, GY - 3.05 * PPM, 88, 30, 6); ctx.fill();
  text('撤离 EXIT', sx, GY - 3.05 * PPM + 16, '#04140c', 17, 'center', 800);
  ctx.fillStyle = 'rgba(60,220,130,0.10)'; ctx.fillRect(sx - 80, GY - 0.2 * PPM, 160, 0.2 * PPM);
}

// ============================== 渲染：容器 / 设施 ==============================
const KIND_SIZE = { shelf: [1.3, 2.15], cooler: [1.25, 2.0], counter: [1.45, 1.05], toolbox: [0.95, 0.6], safe: [0.85, 0.95], desk: [1.45, 0.82], locker: [0.85, 1.9], ammo: [1.05, 0.62], medcab: [0.85, 0.95], armory: [1.25, 2.05], shutter: [1.7, 2.45], vault: [1.15, 1.35] };
const KIND_COL = { shelf: '#4a4238', cooler: '#35505a', counter: '#5a4634', toolbox: '#7a3328', safe: '#2a3038', desk: '#5a4a36', locker: '#3a4a52', ammo: '#3e4a2c', medcab: '#6a7478', armory: '#2c3640', shutter: '#46505a', vault: '#28323c' };
function drawNode(n) {
  const sz = KIND_SIZE[n.kind] || [1.1, 1.2]; const wpx = sz[0] * PPM, hpx = sz[1] * PPM;
  const sx = n.x * PPM - camX; if (sx + wpx / 2 < -30 || sx - wpx / 2 > W + 30) return;
  const x0 = sx - wpx / 2, y0 = GY - hpx; const col = KIND_COL[n.kind] || '#444';
  // 价格标签牌
  ctx.save(); if (n.opened) ctx.globalAlpha = 0.55;
  // 主体
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x0 + 5, y0 + 6, wpx, hpx);
  ctx.fillStyle = col; rr(x0, y0, wpx, hpx, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x0 + 3, y0 + 3, wpx - 6, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; rr(x0, y0, wpx, hpx, 5); ctx.stroke();
  // 分类型细节
  ctx.save();
  if (n.kind === 'shelf' || n.kind === 'desk') {
    const rows = n.kind === 'shelf' ? 3 : 1; for (let r = 0; r < rows; r++) { const sy = y0 + hpx * (r + 1) / (rows + 1); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0 + 8, sy, wpx - 16, 5); for (let k = 0; k < 4; k++) { ctx.fillStyle = ['#b5573a', '#c9a54a', '#5a8a6a', '#7a8a9a', '#b58a52'][(k + r + n.id.length) % 5]; ctx.fillRect(x0 + 14 + k * (wpx - 28) / 4, sy - 20 - (k % 2) * 5, 16, 19 + (k % 2) * 5); } }
  } else if (n.kind === 'cooler') {
    ctx.fillStyle = 'rgba(140,200,230,0.16)'; ctx.fillRect(x0 + 10, y0 + 18, wpx - 20, hpx - 34); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + wpx / 2 - 2, y0 + 18, 4, hpx - 34);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#c9524a', '#4a8ac9', '#c9b24a'][k]; ctx.fillRect(x0 + 18 + k * (wpx - 40) / 3, y0 + 60 + k * 28, 13, 24); ctx.fillRect(x0 + 22 + k * (wpx - 40) / 3, y0 + 84 + k * 28 - 50 + 50, 5, 8); }
  } else if (n.kind === 'counter') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 + 10, y0 + hpx * 0.2, wpx - 20, hpx * 0.3);
    ctx.fillStyle = '#8a9aa6'; ctx.fillRect(x0 + wpx * 0.3, y0 + hpx * 0.1, wpx * 0.4, hpx * 0.28); ctx.fillStyle = '#1a2228'; ctx.fillRect(x0 + wpx * 0.34, y0 + hpx * 0.14, wpx * 0.32, hpx * 0.18);
  } else if (n.kind === 'toolbox') {
    ctx.fillStyle = '#3a1a14'; ctx.fillRect(x0 + 6, y0 + hpx * 0.38, wpx - 12, 5); ctx.fillStyle = '#d8b25a'; ctx.fillRect(sx - 16, y0 + 4, 32, 10); ctx.fillRect(sx - 4, y0 + 12, 8, 10);
  } else if (n.kind === 'safe' || n.kind === 'vault') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + 10, y0 + 12, wpx - 20, hpx - 24); circle(sx, y0 + hpx / 2, Math.min(wpx, hpx) * 0.26); ctx.fillStyle = '#1a2026'; ctx.fill(); ctx.strokeStyle = '#8f9aa6'; ctx.lineWidth = 3; circle(sx, y0 + hpx / 2, Math.min(wpx, hpx) * 0.26); ctx.stroke();
    ctx.fillStyle = '#8f9aa6'; ctx.fillRect(sx - 2, y0 + hpx / 2 - 12, 4, 24); ctx.fillStyle = n.opened ? '#4ad98a' : '#d94a4a'; circle(sx + wpx * 0.3, y0 + 22, 4); ctx.fill();
  } else if (n.kind === 'locker') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(sx - 2, y0 + 10, 4, hpx - 14);
    for (let r = 0; r < 3; r++) { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x0 + 12, y0 + 26 + r * 26, 10, 3); ctx.fillRect(x0 + wpx - 22, y0 + 26 + r * 26, 10, 3); }
  } else if (n.kind === 'ammo') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x0 + 6, y0 + 10, wpx - 12, 4); ctx.fillRect(x0 + 6, y0 + hpx - 16, wpx - 12, 4);
    ctx.fillStyle = 'rgba(220,200,120,0.7)'; text('★', sx, y0 + hpx / 2 + 6, 'rgba(220,200,120,0.8)', 22, 'center', 800);
  } else if (n.kind === 'medcab') {
    ctx.fillStyle = '#dfe6e8'; ctx.fillRect(sx - 12, y0 + hpx / 2 - 12, 24, 8); ctx.fillRect(sx - 4, y0 + hpx / 2 - 20, 8, 24); ctx.fillStyle = 'rgba(200,60,50,0.9)'; ctx.fillRect(sx - 12, y0 + hpx / 2 - 12, 24, 8); ctx.fillRect(sx - 4, y0 + hpx / 2 - 20, 8, 24);
  } else if (n.kind === 'armory') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 + 10, y0 + 12, wpx - 20, hpx - 24);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = '#8a949e'; ctx.fillRect(x0 + 20 + k * (wpx - 40) / 3, y0 + 36, 6, hpx - 96); ctx.fillRect(x0 + 16 + k * (wpx - 40) / 3, y0 + 50, 14, 6); }
    ctx.fillStyle = '#d9b24a'; ctx.fillRect(x0 + 10, y0 + hpx - 44, wpx - 20, 5);
  } else if (n.kind === 'shutter') {
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; for (let y = y0 + 10; y < GY - 4; y += 14) { ctx.beginPath(); ctx.moveTo(x0 + 4, y); ctx.lineTo(x0 + wpx - 4, y); ctx.stroke(); }
    ctx.fillStyle = '#1a2228'; ctx.fillRect(x0 + wpx * 0.38, GY - 52, 10, 40);
  }
  ctx.restore();
  ctx.restore();
  // 锁 / 状态徽记
  if (!n.opened) {
    if (n.lock > 0) {
      const c = n.jammed ? '#d94a4a' : (skillLv('lockpick') + bestLockTool(n.lock).skillBonus >= n.lock - 1 ? '#ffd66a' : '#8a8f96');
      ctx.fillStyle = 'rgba(10,14,18,0.85)'; rr(sx - 28, y0 - 30, 56, 24, 6); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 2; rr(sx - 28, y0 - 30, 56, 24, 6); ctx.stroke();
      text(n.jammed ? '卡死' : '锁 ' + n.lock, sx, y0 - 18, c, 15, 'center', 800);
    }
    if (n.value) { ctx.fillStyle = 'rgba(255,214,106,0.9)'; text('★', sx, y0 - (n.lock > 0 ? 46 : 14), '#ffd66a', 18, 'center', 800); }
  } else {
    const pc = popCount(S.sceneId, n.id);   // v4：容器里还有没拾完的战利品 → 闪烁徽章
    if (pc > 0) { ctx.fillStyle = Math.floor(gameT * 3) % 2 ? 'rgba(255,214,106,0.95)' : 'rgba(255,170,60,0.95)'; rr(sx - 46, y0 - 28, 92, 22, 6); ctx.fill(); text(`✦ 剩余 ${pc} 件`, sx, y0 - 17, '#241a06', 12.5, 'center', 800); }
    else { ctx.fillStyle = 'rgba(10,14,18,0.7)'; rr(sx - 26, y0 - 26, 52, 20, 5); ctx.fill(); text('已搜空', sx, y0 - 16, '#8a949c', 13, 'center', 700); }
  }
  // 名牌
  text(n.name, sx, GY + 22, 'rgba(200,210,218,0.55)', 13, 'center', 600);
}
function drawFixture(f) {
  const sx = f.x * PPM - camX; if (sx < -160 || sx > W + 160) return;
  if (f.type === 'barrel') {
    if (f.gone) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 40, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(40,30,24,0.9)'; ctx.fillRect(sx - 16, GY - 10, 10, 8); ctx.fillRect(sx + 8, GY - 14, 12, 9); return; }
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(sx, GY + 6, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a2a22'; rr(sx - 22, GY - 76, 44, 76, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx - 20, GY - 66, 40, 5); ctx.fillRect(sx - 20, GY - 22, 40, 5);
    ctx.fillStyle = '#e8c24a'; ctx.beginPath(); ctx.moveTo(sx, GY - 60); ctx.lineTo(sx + 15, GY - 34); ctx.lineTo(sx - 15, GY - 34); ctx.closePath(); ctx.fill(); text('!', sx, GY - 44, '#3a1a10', 16, 'center', 900);
    return;
  }
  if (f.type === 'barricade') {
    if (f.state === 'open') { ctx.strokeStyle = 'rgba(200,170,110,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeRect(sx - 42, GY - 96, 84, 96); ctx.setLineDash([]); text('路障位', sx, GY - 50, 'rgba(200,170,110,0.4)', 14, 'center', 700); return; }
    if (f.state === 'broken') { ctx.fillStyle = '#6b4a2a'; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(sx - 30 + i * 30, GY - 6); ctx.rotate((i - 1) * 0.5); ctx.fillRect(-34, -8, 68, 10); ctx.restore(); } return; }
    // 木板钉成的路障
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#8a6238', '#7a5630', '#96703e'][i]; ctx.save(); ctx.translate(sx, GY - 28 - i * 28); ctx.rotate((i - 1) * 0.05); rr(-50, -10, 100, 20, 2); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-46, -8, 92, 3); ctx.restore(); }
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sx - 40, GY - 98, 8, 98); ctx.fillRect(sx + 32, GY - 98, 8, 98);
    ctx.fillStyle = '#2a241e'; for (let i = 0; i < 6; i++) { circle(sx - 40 + (i % 2) * 76, GY - 86 + Math.floor(i / 2) * 28, 3); ctx.fill(); }
    bar(sx - 40, GY - 118, 80, 9, f.hp / 100, '#c9a24a');
    return;
  }
  if (f.type === 'breaker') {
    ctx.fillStyle = '#2a3138'; rr(sx - 24, GY - 1.75 * PPM, 48, 70, 5); ctx.fill(); ctx.strokeStyle = '#12161a'; ctx.lineWidth = 2; rr(sx - 24, GY - 1.75 * PPM, 48, 70, 5); ctx.stroke();
    ctx.fillStyle = '#0c1014'; ctx.fillRect(sx + 12, GY - 1.75 * PPM + 8, 6, 54);
    ctx.fillStyle = f.off ? '#4ad98a' : '#d94a4a'; ctx.fillRect(sx - 4, GY - 1.75 * PPM + (f.off ? 34 : 12), 26, 16);
    text('电闸', sx, GY - 1.75 * PPM - 12, 'rgba(200,210,220,0.6)', 14, 'center', 700);
    if (f.off) text('已断电', sx, GY - 1.75 * PPM + 86, 'rgba(74,217,138,0.8)', 13, 'center', 700);
    return;
  }
  if (f.type === 'alarm') {
    const y = GY - 2.0 * PPM;
    ctx.fillStyle = '#3a1e1e'; rr(sx - 26, y - 24, 52, 30, 5); ctx.fill();
    ctx.fillStyle = f.state === 'off' ? '#4a4f55' : '#c9302a'; circle(sx, y - 2, 20); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; circle(sx - 6, y - 8, 6); ctx.fill();
    if (f.state === 'triggered') { const p = (gameT * 2) % 1; ctx.strokeStyle = `rgba(255,90,80,${0.8 * (1 - p)})`; ctx.lineWidth = 3; circle(sx, y - 2, 24 + p * 40); ctx.stroke(); ctx.strokeStyle = `rgba(255,90,80,${0.5 * (1 - p)})`; circle(sx, y - 2, 24 + p * 70); ctx.stroke(); }
    text('警铃', sx, y + 22, 'rgba(220,180,180,0.6)', 13, 'center', 700);
    return;
  }
  if (f.type === 'vending') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(sx - 44, GY - 2.2 * PPM + 8, 96, 2.2 * PPM);
    ctx.fillStyle = f.used ? '#243038' : '#2a4a5e'; rr(sx - 48, GY - 2.2 * PPM, 96, 2.2 * PPM, 6); ctx.fill();
    ctx.fillStyle = f.used ? '#0e1418' : 'rgba(140,220,255,0.28)'; ctx.fillRect(sx - 38, GY - 2.2 * PPM + 18, 52, 2.2 * PPM - 100);
    if (!f.used) { for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = ['#d95a4a', '#d9b24a', '#4a9ad9'][(r + c) % 3]; ctx.fillRect(sx - 34 + c * 16, GY - 2.2 * PPM + 30 + r * 24, 10, 16); } }
    ctx.fillStyle = '#0c1216'; ctx.fillRect(sx + 20, GY - 2.2 * PPM + 40, 20, 30); ctx.fillStyle = f.used ? '#3a4a52' : '#4ad98a'; ctx.fillRect(sx + 24, GY - 2.2 * PPM + 46, 12, 5);
    ctx.fillStyle = '#0a0e12'; ctx.fillRect(sx - 36, GY - 64, 72, 26);
    text(f.used ? '售罄' : '饮料/零食', sx, GY - 51, f.used ? '#5a646c' : '#9fd8ff', 14, 'center', 700);
    return;
  }
  if (f.type === 'car') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 100, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3f36'; ctx.beginPath(); ctx.moveTo(sx - 92, GY - 20); ctx.lineTo(sx - 86, GY - 58); ctx.lineTo(sx - 48, GY - 62); ctx.lineTo(sx - 28, GY - 96); ctx.lineTo(sx + 34, GY - 96); ctx.lineTo(sx + 56, GY - 62); ctx.lineTo(sx + 94, GY - 56); ctx.lineTo(sx + 98, GY - 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,150,170,0.22)'; ctx.beginPath(); ctx.moveTo(sx - 22, GY - 64); ctx.lineTo(sx - 26, GY - 90); ctx.lineTo(sx + 30, GY - 90); ctx.lineTo(sx + 48, GY - 64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx - 90, GY - 34, 186, 4);
    ctx.fillStyle = '#101214'; circle(sx - 56, GY - 18, 19); ctx.fill(); circle(sx + 58, GY - 18, 19); ctx.fill(); ctx.fillStyle = '#4a5058'; circle(sx - 56, GY - 18, 8); ctx.fill(); circle(sx + 58, GY - 18, 8); ctx.fill();
    ctx.fillStyle = f.alarmed ? (Math.floor(gameT * 6) % 2 ? '#ffb03a' : '#a85a10') : '#5a2a24'; ctx.fillRect(sx - 96, GY - 50, 12, 10); ctx.fillRect(sx + 88, GY - 50, 12, 10);
    text(f.alarmed ? '警报中！' : f.used ? '已翻过' : '废弃车辆', sx, GY - 112, f.alarmed ? '#ff9a5a' : 'rgba(200,210,218,0.55)', 14, 'center', 700);
    return;
  }
  if (f.type === 'workbench') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(sx - 74, GY - 92, 152, 94);
    ctx.fillStyle = '#4a3c2c'; rr(sx - 72, GY - 92, 144, 14, 3); ctx.fill();
    ctx.fillStyle = '#2e261e'; ctx.fillRect(sx - 64, GY - 78, 12, 78); ctx.fillRect(sx + 52, GY - 78, 12, 78); ctx.fillRect(sx - 44, GY - 50, 88, 8);
    // 台钳 + 工具
    ctx.fillStyle = '#5a6670'; ctx.fillRect(sx - 52, GY - 112, 26, 20); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(sx - 60, GY - 110, 12, 8);
    ctx.fillStyle = '#c9a54a'; ctx.fillRect(sx + 14, GY - 110, 30, 18); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sx + 24, GY - 122, 6, 14);
    ctx.fillStyle = '#3a4650'; ctx.fillRect(sx + 50, GY - 150, 16, 58); ctx.fillRect(sx - 66, GY - 150, 16, 12);
    if (!f.noLabel) text('工作台', sx, GY - 168, 'rgba(220,200,160,0.65)', 15, 'center', 700);
  }
}


// ============================== 渲染：中景视差层（路牌/弃车/围栏/垃圾堆/霓虹，随镜头 0.55 倍速移动） ==============================
function drawMidground(sc, len) {
  const par = 0.55; const base = GY + 2;
  for (let i = 0; i < Math.ceil(len / 3.2); i++) {
    const rng = mulberry32(hashStr(sc.id + '-mg' + i)); const wx = i * 3.2 + rng() * 1.4;
    const sx = wx * PPM - camX * par - 120; if (sx < -280 || sx > W + 200) continue;
    ctx.fillStyle = 'rgba(14,18,22,0.85)'; ctx.fillRect(sx, base - 1.0 * PPM, 3.4 * PPM, 1.0 * PPM);
    const k = rng();
    if (k < 0.22) {
      ctx.fillStyle = 'rgba(16,20,24,0.9)'; rr(sx + 20, base - 1.55 * PPM, 2.0 * PPM, 0.62 * PPM, 14); ctx.fill(); rr(sx + 44, base - 1.92 * PPM, 1.1 * PPM, 0.45 * PPM, 12); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.9)'; circle(sx + 52, base - 1.0 * PPM, 15); ctx.fill(); circle(sx + 1.62 * PPM, base - 1.0 * PPM, 15); ctx.fill();
    } else if (k < 0.4) {
      ctx.fillStyle = 'rgba(12,15,18,0.95)'; ctx.fillRect(sx + 60, base - 4.2 * PPM, 8, 3.2 * PPM); ctx.fillRect(sx + 22, base - 4.0 * PPM, 84, 6);
      ctx.strokeStyle = 'rgba(12,15,18,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 24, base - 3.95 * PPM); ctx.quadraticCurveTo(sx + 150, base - 3.4 * PPM, sx + 280, base - 3.95 * PPM); ctx.stroke();
    } else if (k < 0.55) {
      ctx.fillStyle = 'rgba(20,24,26,0.9)'; ctx.beginPath(); ctx.moveTo(sx, base - 1.0 * PPM); ctx.lineTo(sx + 12, base - 1.9 * PPM); ctx.lineTo(sx + 70, base - 1.75 * PPM); ctx.lineTo(sx + 96, base - 1.35 * PPM); ctx.lineTo(sx + 150, base - 1.25 * PPM); ctx.lineTo(sx + 190, base - 1.0 * PPM); ctx.closePath(); ctx.fill();
    } else if (k < 0.7) {
      ctx.strokeStyle = 'rgba(30,36,40,0.9)'; ctx.lineWidth = 3; for (let j = 0; j < 9; j++) { ctx.beginPath(); ctx.moveTo(sx + j * 38, base - 1.0 * PPM); ctx.lineTo(sx + j * 38 + (rng() - 0.5) * 8, base - 1.75 * PPM); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(sx, base - 1.62 * PPM); ctx.lineTo(sx + 304, base - 1.6 * PPM); ctx.stroke();
    } else if (k < 0.8) {
      ctx.fillStyle = 'rgba(24,26,24,0.9)'; ctx.beginPath(); ctx.ellipse(sx + 80, base - 1.1 * PPM, 70, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(14,16,16,0.95)'; circle(sx + 130, base - 1.16 * PPM, 18); ctx.fill();
    } else if (k < 0.87) {
      const flick = (Math.sin(gameT * 9 + i * 2.1) > 0.2 ? 0.75 : 0.3);
      ctx.fillStyle = 'rgba(14,16,20,0.95)'; ctx.fillRect(sx + 70, base - 3.45 * PPM, 6, 2.45 * PPM); ctx.fillRect(sx + 196, base - 3.45 * PPM, 6, 2.45 * PPM);
      ctx.fillStyle = 'rgba(18,22,28,0.95)'; ctx.fillRect(sx + 40, base - 4.5 * PPM, 190, 80);
      ctx.fillStyle = `rgba(255,${sc.id === 'hospital' ? 90 : 170},${sc.id === 'police' ? 220 : 90},${0.5 * flick})`; ctx.fillRect(sx + 52, base - 4.4 * PPM, 166, 60);
      text('安全区 →', sx + 135, base - 4.4 * PPM + 30, `rgba(20,10,10,${0.8 * flick})`, 26, 'center', 900);
    }
  }
  // 低空薄雾带
  const fg = ctx.createLinearGradient(0, GY - 90, 0, GY + 6); fg.addColorStop(0, 'rgba(120,150,170,0)'); fg.addColorStop(1, `rgba(${sc.id === 'hospital' ? '110,180,160' : sc.id === 'hardware' ? '200,130,80' : '120,150,180'},0.10)`);
  ctx.fillStyle = fg; ctx.fillRect(0, GY - 90, W, 96);
}

// ============================== 渲染：角色 / 丧尸 ==============================
function drawWeaponShape(id, sw) {
  ctx.save(); ctx.rotate(sw || 0);
  const steel = '#b4bec8', dark = '#3a4048', wood = '#8a5a32';
  if (id === 'fists') { ctx.fillStyle = '#d7b08a'; circle(30, 2, 9); ctx.fill(); }
  else if (id === 'bat') { ctx.fillStyle = wood; ctx.beginPath(); ctx.moveTo(8, -3.5); ctx.lineTo(62, -6.5); ctx.lineTo(62, 6.5); ctx.lineTo(8, 3.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#4a2e16'; ctx.fillRect(0, -4, 10, 8); }
  else if (id === 'axe') { ctx.fillStyle = wood; ctx.fillRect(4, -3.5, 56, 7); ctx.fillStyle = steel; ctx.beginPath(); ctx.moveTo(46, -4); ctx.lineTo(68, -22); ctx.lineTo(76, 2); ctx.lineTo(66, 24); ctx.lineTo(46, 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c93a2a'; ctx.fillRect(46, -4, 6, 10); }
  else if (id === 'pipe') { ctx.fillStyle = steel; ctx.fillRect(6, -4.5, 60, 9); ctx.fillStyle = '#7a828c'; rr(58, -6.5, 11, 13, 3); ctx.fill(); ctx.fillStyle = '#8a5a32'; ctx.fillRect(10, -5.5, 16, 11); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(27, -4.5, 4, 9); ctx.fillStyle = '#5a4030'; ctx.fillRect(38, -4.5, 3, 9); }
  else if (id === 'pistol') { ctx.fillStyle = dark; rr(10, -8, 26, 10, 2); ctx.fill(); ctx.fillRect(12, 0, 9, 13); ctx.fillStyle = steel; ctx.fillRect(32, -6, 7, 4); }
  else if (id === 'silenced') { ctx.fillStyle = dark; rr(10, -8, 22, 10, 2); ctx.fill(); ctx.fillRect(12, 0, 9, 13); ctx.fillStyle = '#20242a'; rr(28, -9, 28, 14, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(30, -8, 24, 3); }
  else if (id === 'revolver') { ctx.fillStyle = '#8a929c'; rr(10, -7, 30, 9, 2); ctx.fill(); ctx.fillStyle = dark; ctx.fillRect(12, 1, 9, 13); ctx.fillStyle = '#5a626c'; circle(22, -2, 7); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(38, -6, 6, 4); }
  else if (id === 'shotgun') { ctx.fillStyle = wood; ctx.fillRect(0, -4, 36, 10); ctx.fillStyle = dark; rr(30, -6, 22, 9, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(50, -4, 32, 6); ctx.fillStyle = wood; rr(48, 3, 17, 7, 2); ctx.fill(); }
  else if (id === 'smg') { ctx.fillStyle = dark; rr(8, -9, 30, 13, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(34, -4, 11, 5); ctx.fillStyle = '#262b31'; ctx.fillRect(18, 4, 8, 18); ctx.fillRect(6, -3, 7, 8); }
  else if (id === 'rifle') { ctx.fillStyle = wood; rr(0, -4, 28, 10, 2); ctx.fill(); ctx.fillStyle = dark; rr(24, -6, 22, 9, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(44, -3, 42, 4); ctx.fillStyle = '#1c2228'; rr(26, -15, 18, 6, 2); ctx.fill(); ctx.fillRect(24, -9, 4, 4); ctx.fillRect(50, -9, 4, 4); }
  else if (id === 'crossbow') { ctx.strokeStyle = wood; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(60, 0); ctx.stroke(); ctx.strokeStyle = '#aab4be'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(42, 0, 24, -1.15, 1.15); ctx.stroke(); ctx.strokeStyle = '#dfe6ec'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(42 + 24 * Math.cos(-1.15), 24 * Math.sin(-1.15)); ctx.lineTo(18, 0); ctx.lineTo(42 + 24 * Math.cos(1.15), 24 * Math.sin(1.15)); ctx.stroke(); }
  ctx.restore();
}
function drawPlayer() {
  const sx = P.x * PPM - camX, feetY = GY - P.y * PPM, facing = playerFacing();
  const air = !P.onGround;
  const moving = Math.abs(P.speedX) > 0.1 && P.onGround;
  const crouching = P.crouch;
  const bob = moving ? Math.abs(Math.sin(P.walkT * 2)) * 3 : Math.sin(gameT * 2) * 0.8;
  // 阴影（随跳跃高度缩小，但保持最小半径：v2 里负半径会导致椭圆绘制异常、角色消失）
  const shR = Math.max(8, 28 - P.y * 12);
  ctx.fillStyle = `rgba(0,0,0,${clamp(0.45 - P.y * 0.12, 0.15, 0.45)})`;
  ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(sx, feetY);
  if (P.invuln > 0 && !P.dead && Math.floor(gameT * 30) % 2 === 0) ctx.globalAlpha = 0.55;
  // 蹲伏：整体压低到 0.74 高度；落地缓冲：轻微下蹲
  const sq = crouching ? 0.74 : (P.landT > 0 ? 1 - P.landT * 0.35 : 1);
  ctx.scale(1, sq);
  const g = S.gear;
  const torsoCol = g.torso ? ({ jacket: '#56644a', leather: '#6b4630', kevlar: '#2d3b49', riot_vest: '#222a32', scrapplate: '#6a6252' })[g.torso.def] || '#56644a' : '#56644a';
  const legCol = g.legs ? ({ jeans: '#2f4054', workpants: '#4a4636', riot_legs: '#262c33' })[g.legs.def] || '#2f4054' : '#2f4054';
  // 冲刺：身体前倾
  const lean = P.sprint && moving ? facing * 0.09 : 0;
  ctx.save(); ctx.rotate(lean);
  // —— 腿 ——
  if (air) {
    // 跳跃姿势：前腿抬起、后腿收起
    ctx.fillStyle = legCol;
    ctx.save(); ctx.translate(-facing * 2, -46); ctx.rotate(facing * 0.55); ctx.fillRect(-6, 0, 11, 42); ctx.restore();
    ctx.save(); ctx.translate(facing * 4, -46); ctx.rotate(-facing * 0.35); ctx.fillRect(-6, 0, 11, 40); ctx.restore();
    ctx.fillStyle = '#171c21'; ctx.fillRect(facing * 16 - 7, -22, 14, 8); ctx.fillRect(-facing * 22 - 7, -6, 15, 8);
  } else if (crouching) {
    ctx.fillStyle = legCol; ctx.fillRect(-18, -34, 14, 30); ctx.fillRect(2, -30, 14, 26);
    ctx.fillStyle = '#171c21'; ctx.fillRect(-21, -6, 17, 6); ctx.fillRect(2, -6, 18, 6);
  } else {
    const stride = moving ? Math.sin(P.walkT * 4) * 12 : 0;
    ctx.fillStyle = legCol; ctx.fillRect(-12 + stride * 0.55, -46, 11, 44); ctx.fillRect(1 - stride * 0.55, -46, 11, 44);
    ctx.fillStyle = '#171c21'; ctx.fillRect(-14 + stride * 0.55, -7, 15, 7); ctx.fillRect(-1 - stride * 0.55, -7, 15, 7);
  }
  // —— 背包（身后，按朝向） ——
  if (g.backpack) {
    const bpCol = ({ satchel: '#6b5a3e', schoolbag: '#3e5a6b', hiking: '#7a4a3a', milpack: '#3a4434' })[g.backpack.def] || '#6b5a3e';
    const bw = ({ satchel: 12, schoolbag: 16, hiking: 19, milpack: 20 })[g.backpack.def] || 12;
    const py = crouching ? -70 : -88;
    ctx.fillStyle = bpCol; rr(-facing * (15 + bw * 0.4) - bw / 2, py, bw, 40, 5); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-facing * (15 + bw * 0.4) - bw / 2 + 2, py + 16, bw - 4, 4);
    // 背包扩容侧袋（每次扩容 +4 格，视觉上多一个小口袋）
    const ext = (S.packExt || 0);
    for (let i = 0; i < ext; i++) { ctx.fillStyle = '#4a4030'; rr(-facing * (15 + bw * 0.4) - bw / 2 - facing * (6 + i * 6), py + 6 + i * 12, 7, 10, 2); ctx.fill(); }
  }
  // —— 躯干 ——
  ctx.fillStyle = torsoCol; rr(-16, -88 + bob * 0.3, 32, 46, 7); ctx.fill();
  // v5：职业围巾（职业辨识色）+ 布料褶线
  if (typeof CLASSES !== 'undefined' && S.cls && CLASSES[S.cls]) {
    const cc = CLASSES[S.cls].col; ctx.fillStyle = cc; rr(-15, -89 + bob * 0.3, 30, 8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-15, -83 + bob * 0.3, 30, 2);
    ctx.fillStyle = cc; const tx0 = facing * 11; ctx.beginPath(); ctx.moveTo(tx0, -86 + bob * 0.3); ctx.lineTo(tx0 + facing * 17, -72 + Math.sin(gameT * 6) * 3 + bob * 0.3); ctx.lineTo(tx0 + facing * 13, -77 + bob * 0.3); ctx.closePath(); ctx.fill();
  }
  if (g.torso && (g.torso.def === 'kevlar' || g.torso.def === 'riot_vest' || g.torso.def === 'scrapplate')) {
    ctx.fillStyle = g.torso.def === 'riot_vest' ? '#3a444e' : g.torso.def === 'scrapplate' ? '#8a7f66' : '#3e5266'; ctx.fillRect(-12, -80 + bob * 0.3, 24, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(-12, -78 + bob * 0.3, 24, 4);
    if (g.torso.def === 'scrapplate') { ctx.fillStyle = '#5a5242'; ctx.fillRect(-13, -66, 4, 4); ctx.fillRect(9, -66, 4, 4); ctx.fillRect(-13, -56, 4, 4); ctx.fillRect(9, -56, 4, 4); ctx.fillStyle = '#3a3428'; ctx.fillRect(-13, -50 + bob * 0.3, 26, 3); }
  }
  // 衣服磨损补丁
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-11, -52 + bob * 0.3, 9, 8);
  // —— 头 ——
  const hy = -100 + bob * 0.3;
  ctx.fillStyle = '#d7b08a'; circle(facing * 2, hy, 12.5); ctx.fill();
  ctx.fillStyle = '#1a1a1c'; ctx.fillRect(facing * 6, hy - 3, 4, 3);
  // 头部护具
  if (g.head) {
    const hd = g.head.def;
    if (hd === 'cap') { ctx.fillStyle = '#3a5a7a'; ctx.beginPath(); ctx.arc(facing * 2, hy - 2, 13, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(Math.min(facing * 2, facing * 2 + facing * 20), hy - 4, 20, 4); }
    else if (hd === 'hardhat') { ctx.fillStyle = '#d9a63a'; ctx.beginPath(); ctx.arc(facing * 2, hy - 2, 14, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(facing * 2 - 14, hy - 4, 28, 4); }
    else { ctx.fillStyle = '#2a323b'; ctx.beginPath(); ctx.arc(facing * 2, hy - 1, 15, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.fillStyle = '#1a2026'; ctx.fillRect(facing * 4 - 8, hy - 4, 16, 5); }
  } else { ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(facing * 2, hy - 3, 12.5, Math.PI, Math.PI * 2); ctx.fill(); }
  // 疼痛时的冷汗
  if (painEff() > 40) { ctx.fillStyle = 'rgba(160,220,255,0.75)'; circle(facing * 12, hy - 9 - Math.sin(gameT * 5) * 2, 2.2); ctx.fill(); }
  // —— 武器手臂 / 使用物品姿势 ——
  const id = S.weaponId;
  if (P.useT > 0 && P.useItem) {
    const it = ITEMS[P.useItem];
    ctx.strokeStyle = torsoCol; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(facing * 6, -72); ctx.lineTo(facing * 11, hy + 8); ctx.stroke();
    ctx.fillStyle = it.color; rr(facing * 11 - 8, hy + 5, 16, 16, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(facing * 11 - 6, hy + 8, 12, 3);
    ctx.fillStyle = '#d7b08a'; circle(facing * 11, hy + 12, 5); ctx.fill();
  } else {
    ctx.save(); ctx.translate(facing * 4, -72 + bob * 0.3);
    let sw = 0;
    if (P.attackAnim > 0) { const w = WEAPONS[id]; if (w.kind === 'melee') { const pr = 1 - P.attackAnim / 0.26; sw = Math.sin(pr * Math.PI) * 1.05 * (P.attackSide || 1); } }
    ctx.rotate(P.aim + sw);
    drawWeaponShape(id, 0);
    ctx.strokeStyle = torsoCol; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(WEAPONS[id].kind === 'melee' ? 24 : 26, 2); ctx.stroke();
    ctx.fillStyle = '#d7b08a'; circle(WEAPONS[id].kind === 'melee' ? 26 : 28, 2, 5); ctx.fill();
    ctx.restore();
  }
  // 推开动作冲击圈
  if (P.pushAnim > 0) { const p = 1 - P.pushAnim / 0.25; ctx.strokeStyle = `rgba(160,215,255,${0.7 * p})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(facing * 10, -60, 34 + p * 70, facing > 0 ? -0.9 : Math.PI - 0.9, facing > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke(); }
  ctx.restore();   // lean
  ctx.restore();   // translate + scale
  // —— 头顶 UI：使用物品进度条 / 装填 / 潜行·奔跑 ——
  const topY = feetY - 150 * sq;
  if (P.useT > 0 && P.useTotal > 0) {
    const p = 1 - P.useT / P.useTotal; const it = ITEMS[P.useItem];
    ctx.fillStyle = 'rgba(0,0,0,0.62)'; rr(sx - 44, topY, 88, 12, 6); ctx.fill();
    ctx.fillStyle = '#9fe8a0'; rr(sx - 42, topY + 2, 84 * p, 8, 4); ctx.fill();
    text(`使用 ${it ? it.name : ''}…`, sx, topY - 12, '#c8f5c8', 13, 'center', 700);
  }
  if (P.reloading) {
    const p = 1 - P.reloadT / P.reloadTotal; ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(sx - 36, topY, 72, 9, 4); ctx.fill();
    ctx.fillStyle = P.reloadKind === 'unjam' ? '#ffb24a' : '#7fd4ff'; rr(sx - 34, topY + 2, 68 * p, 5, 2); ctx.fill();
    text(P.reloadKind === 'unjam' ? '排除故障' : '装填中', sx, topY - 10, '#cfe6ff', 13, 'center', 700);
  }
  if (crouching) { ctx.fillStyle = 'rgba(10,22,16,0.78)'; rr(sx - 30, topY - 28, 60, 20, 5); ctx.fill(); text('潜行中', sx, topY - 18, '#9fe8a0', 13, 'center', 800); }
  else if (P.sprint && moving) text('奔跑', sx, topY - 16, '#ffd24a', 13, 'center', 800);
  if (S.rest < LOW_REST && Math.floor(gameT * 3) % 2 === 0) text('疲惫', sx, topY - (crouching ? 46 : 18), '#ffb24a', 14, 'center', 800);
  // 流血滴落粒子
  if (S.bleed > 0 && Math.random() < 0.14) FX.parts.push({ x: P.x + rand(-0.15, 0.15), y: rand(0.5, 1.1), vx: rand(-0.3, 0.3), vy: 0.1, col: '#a01c1c', t: 0.5, life: 0.5, size: rand(2, 3.5), grav: 9 });
}
function drawZombie(z) {
  const d = ZOMBIES[z.type]; const sx = z.x * PPM - camX; if (sx < -170 || sx > W + 170) return;
  if (z.dead) { drawZombieCorpse(z, sx); return; }   // v4：尸体用物理倒地动画绘制（不再凭空消失）
  const s = d.h / 1.7; const f = z.facing || -1;
  const chasing = z.state === 'chase' || z.state === 'attack' || z.state === 'charge' || z.state === 'scream';
  const scn = SCENES[S.sceneId] || {};
  // —— 视野锥（巡逻/调查：青色扇形，被车辆/售货机/路障遮挡；蹲伏时射程缩短） ——
  if ((z.state === 'patrol' || z.state === 'investigate') && TH.power !== false && world) {
    let vr = d.awareness * (1 + 0.08 * (Math.max(1, scn.danger || 1) - 1)); if (P.crouch) vr *= 0.55;
    let len = vr * PPM * 0.92;
    for (const fx of world.fixtures) { const dx = (fx.x - z.x) * f; if (dx > 0.35 && (fx.type === 'car' || fx.type === 'vending' || (fx.type === 'barricade' && fx.state === 'blocking'))) len = Math.min(len, dx * PPM); }
    const ex = sx + f * len, ey = GY - 1.25 * PPM;
    const g = ctx.createLinearGradient(sx, ey, ex, ey); g.addColorStop(0, 'rgba(120,210,255,0.18)'); g.addColorStop(1, 'rgba(120,210,255,0.015)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx + f * 8, ey); ctx.lineTo(ex, ey - len * 0.36); ctx.lineTo(ex, ey + len * 0.22); ctx.closePath(); ctx.fill();
  } else if (chasing) {
    const g = ctx.createRadialGradient(sx, GY - 1.1 * PPM, 6, sx, GY - 1.1 * PPM, 74 * s); g.addColorStop(0, 'rgba(255,80,60,0.17)'); g.addColorStop(1, 'rgba(255,80,60,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - 84 * s, GY - 1.1 * PPM - 84 * s, 168 * s, 124 * s);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, 24 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(sx, GY);
  const sway = Math.sin(z.anim) * (chasing ? 5 : 2.4) * s;
  const hit = z.flash > 0;
  const c1 = hit ? '#e8f0e0' : d.col, c2 = hit ? '#c8d4c0' : d.col2, ch = hit ? '#f0f4e8' : d.head;
  // 特殊感染者：脉动光环
  if (d.boss) { ctx.strokeStyle = `rgba(255,60,50,${0.25 + 0.2 * Math.sin(gameT * 6)})`; ctx.lineWidth = 3; circle(0, -100 * s, 56 * s + Math.sin(gameT * 6) * 4); ctx.stroke(); }
  // 腿
  ctx.fillStyle = c2;
  if (z.type === 'runner' || z.type === 'screamer') { ctx.fillRect(-10 * s + sway * 0.7, -44 * s, 9 * s, 44 * s); ctx.fillRect(2 * s - sway * 0.7, -44 * s, 9 * s, 44 * s); }
  else { ctx.fillRect(-13 * s + sway * 0.4, -44 * s, 12 * s, 44 * s); ctx.fillRect(2 * s - sway * 0.4, -44 * s, 12 * s, 44 * s); }
  // 躯干（前倾；冲撞时几乎水平）
  ctx.save(); ctx.rotate(f * (z.state === 'charge' ? 0.5 : chasing ? 0.16 : 0.06));
  ctx.fillStyle = c1; rr(-16 * s, -90 * s, 32 * s, 48 * s, 6 * s); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-15 * s, -72 * s, 30 * s, 4 * s); ctx.fillRect(-9 * s, -90 * s, 4 * s, 20 * s);
  if (z.type === 'brute') {   // 厚皮：骨甲板
    ctx.fillStyle = 'rgba(160,172,184,0.55)'; rr(-15 * s, -86 * s, 30 * s, 10 * s, 3); ctx.fill(); rr(-15 * s, -70 * s, 30 * s, 10 * s, 3); ctx.fill(); rr(-15 * s, -54 * s, 30 * s, 8 * s, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-15 * s, -75 * s, 30 * s, 3 * s); ctx.fillRect(-15 * s, -59 * s, 30 * s, 3 * s);
  } else if (z.type === 'screamer') {   // 嘶吼者：裸露喉囊
    ctx.fillStyle = 'rgba(210,150,210,0.4)'; circle(f * 4 * s, -78 * s, 10 * s); ctx.fill();
    ctx.fillStyle = 'rgba(60,30,70,0.5)'; ctx.fillRect(-4 * s, -88 * s, 8 * s, 26 * s);
  } else if (d.boss) {   // 特殊感染者：背刺 + 腐化纹路
    ctx.fillStyle = '#20161a';
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-f * 10 * s, (-82 + k * 10) * s); ctx.lineTo(-f * 32 * s, (-88 + k * 11) * s); ctx.lineTo(-f * 10 * s, (-71 + k * 10) * s); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,70,60,0.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f * 2 * s, -86 * s); ctx.lineTo(f * 10 * s, -74 * s); ctx.lineTo(f * 2 * s, -64 * s); ctx.lineTo(f * 12 * s, -52 * s); ctx.stroke();
  } else if (z.type === 'walker') { ctx.fillStyle = 'rgba(120,30,30,0.4)'; ctx.fillRect(-10 * s, -64 * s, 12 * s, 9 * s);
    ctx.strokeStyle = 'rgba(200,190,170,0.35)'; ctx.lineWidth = 1.6; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-2 * s, (-60 - k * 6) * s); ctx.lineTo(10 * s, (-62 - k * 6) * s); ctx.stroke(); }   // v5：外露肋骨
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.moveTo(-16 * s, -46 * s); ctx.lineTo(-8 * s, -40 * s); ctx.lineTo(-12 * s, -42 * s); ctx.lineTo(-4 * s, -44 * s); ctx.closePath(); ctx.fill();   // 破烂衣角
  } else if (z.type === 'runner') { ctx.fillStyle = 'rgba(220,214,196,0.5)'; ctx.fillRect(-12 * s, -70 * s, 22 * s, 5 * s); ctx.fillRect(-8 * s, -84 * s, 18 * s, 4 * s); ctx.fillStyle = 'rgba(150,40,40,0.5)'; ctx.fillRect(2 * s, -56 * s, 9 * s, 8 * s); }   // v5：奔跑者绷带与血渍
  ctx.restore();
  // 头
  const screaming = z.state === 'scream';
  const hx = f * 7 * s * (z.state === 'attack' ? 1.7 : screaming ? 0.3 : 1) + sway * 0.3, hy = -101 * s - (screaming ? Math.sin((1 - z.screamT / (z.screamMax || 1)) * Math.PI) * 4 * s : 0);
  ctx.fillStyle = ch; circle(hx, hy, 12.5 * s); ctx.fill();
  if (z.type === 'screamer' || screaming) {
    const open = screaming ? (1 - z.screamT / (z.screamMax || 1)) : 0.35;
    ctx.fillStyle = '#1c0d1c'; ctx.beginPath(); ctx.ellipse(hx + f * 6 * s, hy + 3 * s, (4 + open * 4) * s, (3 + open * 7) * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,110,220,${0.5 + open * 0.4})`; ctx.lineWidth = 2; circle(hx + f * 6 * s, hy + 3 * s, (7 + open * 6) * s); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(20,10,10,0.7)'; ctx.fillRect(hx + f * 2 * s, hy + 4 * s, 8 * s, 2.5 * s);
  }
  if (d.boss) { const gg = ctx.createRadialGradient(hx + f * 5 * s, hy - 3 * s, 1, hx + f * 5 * s, hy - 3 * s, 18 * s); gg.addColorStop(0, 'rgba(255,60,60,0.8)'); gg.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = gg; ctx.fillRect(hx - 22 * s + f * 5 * s, hy - 22 * s, 44 * s, 40 * s); }
  ctx.fillStyle = d.eye; ctx.fillRect(hx + f * 3 * s, hy - 3 * s, 3 * s, 3 * s); ctx.fillRect(hx + f * 8 * s, hy - 3 * s, 2.5 * s, 3 * s);
  if (z.type === 'brute') { ctx.fillStyle = 'rgba(150,160,172,0.75)'; rr(hx - 9 * s, hy + 5 * s, 18 * s, 5 * s, 2); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; for (let k = 0; k < 3; k++) ctx.fillRect((hx - 6 + k * 5) * s, hy + 5 * s, 1.4 * s, 5 * s); }   // v5：厚皮金属下颚护具
  if (z.type === 'runner') { ctx.fillStyle = 'rgba(200,60,50,0.7)'; circle(hx + f * 7 * s, hy + 8 * s, 2.2 * s); ctx.fill(); }
  // 手臂
  const shx = f * 9 * s, shy = -84 * s; let hx2, hy2;
  if (z.state === 'attack') { const pr = clamp(1 - z.windup / z.windupMax, 0, 1); hx2 = shx + f * (12 + pr * 12) * s; hy2 = shy - (28 + pr * 20) * s; }
  else if (screaming) { hx2 = shx + f * 6 * s; hy2 = shy + 14 * s + Math.sin(z.anim * 3) * 3; }
  else if (z.state === 'charge') { hx2 = shx + f * 38 * s; hy2 = shy + 6 * s; }
  else if (chasing) { hx2 = shx + f * 32 * s; hy2 = shy + 2 * s + Math.sin(z.anim) * 5; }
  else if (z.state === 'investigate') { hx2 = shx + f * 22 * s; hy2 = shy - 6 * s + Math.sin(z.anim) * 4; }
  else { hx2 = shx + f * 10 * s; hy2 = shy + 20 * s + sway; }
  ctx.strokeStyle = c1; ctx.lineWidth = (z.type === 'brute' || d.boss ? 9.5 : z.type === 'runner' ? 6 : 7.5) * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(shx, shy); ctx.lineTo(hx2, hy2); ctx.stroke();
  ctx.fillStyle = ch; circle(hx2, hy2, 4.8 * s); ctx.fill();
  if (d.boss) { ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(hx2 + f * 4 * s, hy2 - 4 * s + k * 4 * s); ctx.lineTo(hx2 + f * 16 * s, hy2 - 7 * s + k * 6 * s); ctx.stroke(); } }
  // 冲撞速度线
  if (z.state === 'charge') { ctx.strokeStyle = 'rgba(255,120,90,0.55)'; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-f * (30 + k * 16) * s, (-40 - k * 22) * s); ctx.lineTo(-f * (70 + k * 16) * s, (-40 - k * 22) * s); ctx.stroke(); } }
  // 嘶吼声波
  if (screaming) { const pr = clamp(1 - z.screamT / (z.screamMax || 1), 0, 1); ctx.strokeStyle = `rgba(255,110,220,${0.6 * pr})`; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(hx + f * 8 * s, hy + 2 * s, (14 + k * 12 + pr * 26) * s, -0.7, 0.7); ctx.stroke(); } }
  ctx.restore();
  // —— v4：丧尸头顶常显「名称 · 等级 · 血量」并按危险等级着色；状态标记（巡逻 / ? / ! / !! / 嘶!! / 晕） ——
  const dg = z.danger || 1; const dcol = DANGER_COL[dg] || '#ff6a5a';
  const topY = GY - d.h * PPM - 28 - (z.kbH || 0) * PPM * 0.5;
  const nm = `${ZOMBIE_NAME[z.type] || '丧尸'}  Lv.${dg}`;
  ctx.font = `800 12.5px ${FONT}`; const nw = Math.max(62 * s, ctx.measureText(nm).width + 16);
  ctx.fillStyle = z.hitFx > 0 ? 'rgba(80,20,16,0.85)' : 'rgba(8,12,16,0.74)'; rr(sx - nw / 2, topY - 19, nw, 17, 5); ctx.fill();
  ctx.strokeStyle = dcol + 'aa'; ctx.lineWidth = 1.2; rr(sx - nw / 2, topY - 19, nw, 17, 5); ctx.stroke();
  text(nm, sx, topY - 7, dcol, 12.5, 'center', 800);
  bar(sx - 26 * s, topY, 52 * s, 7, Math.max(0, z.hp / z.maxHp), dcol, 'rgba(0,0,0,0.6)');
  if (z.hp < z.maxHp || d.boss || z.type === 'brute') text(`${Math.max(0, Math.ceil(z.hp))}/${z.maxHp}`, sx, topY + 18, '#ffe0d8', 10.5, 'center', 700);
  if (z.armor > 0 && z.hp < z.maxHp) text('甲', sx + 34 * s, topY + 4, '#9fb4c8', 12, 'center', 800);
  if (z.stun > 0) text(z.type === 'brute' ? '抗' : '晕', sx, topY - 26, '#ffd24a', 16, 'center', 800);
  else if (screaming) text('嘶!!', sx, topY - 26, '#ff6ad8', 18, 'center', 900);
  else if (z.state === 'attack') text('!!', sx, topY - 26, '#ffd24a', 22, 'center', 900);
  else if (z.state === 'investigate') text('?', sx, topY - 26, '#9fd8ff', 20, 'center', 800);
  else if (chasing) text('!', sx, topY - 26, '#ff6a5a', 22, 'center', 900);
  else if (z.alert > 0.05) bar(sx - 14, topY - 28, 28, 5, z.alert, z.alert > 0.6 ? '#ffb24a' : '#ffe07a');
  if (z.state === 'investigate' && z.stun <= 0) { ctx.fillStyle = 'rgba(159,216,255,0.7)'; circle(z.targetX * PPM - camX, GY - 4, 4); ctx.fill(); }
}

// ============================== 渲染：特效 ==============================
function drawWorldFX() {
  // 地面血迹贴花（世界锚定）
  for (const dd of FX.decals) {
    const dsx = dd.x * PPM - camX; if (dsx < -90 || dsx > W + 90) continue;
    ctx.fillStyle = `rgba(74,18,18,${dd.a})`; ctx.beginPath(); ctx.ellipse(dsx, GY + 12, dd.r * PPM, dd.r * PPM * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  }
  // 爆炸
  for (const b of FX.booms) {
    const p = 1 - b.t / b.life; const sx = b.x * PPM - camX, sy = GY - 0.8 * PPM; const r = (0.4 + p * 1.0) * b.r * PPM * 0.85;
    const g = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r); g.addColorStop(0, `rgba(255,240,180,${0.9 * (1 - p)})`); g.addColorStop(0.45, `rgba(255,140,50,${0.75 * (1 - p)})`); g.addColorStop(1, 'rgba(120,40,10,0)');
    ctx.fillStyle = g; circle(sx, sy, r); ctx.fill();
  }
  // 噪音波纹（地面椭圆环）：step/lock/work 为小噪音（淡），gun/boom/alarm/scream 为响亮噪音
  for (const r of FX.rings) {
    const p = 1 - r.t / r.life; const rr2 = (0.3 + p * (r.max - 0.3)) * PPM; if (rr2 < 2) continue;
    const quiet = r.kind === 'step' || r.kind === 'lock' || r.kind === 'work';
    const col = r.kind === 'gun' ? '255,205,105' : r.kind === 'boom' ? '255,125,60' : r.kind === 'alarm' ? '255,90,90' : r.kind === 'scream' ? '255,110,220' : r.kind === 'heal' ? '140,240,160' : quiet ? '150,170,185' : '160,190,210';
    ctx.strokeStyle = `rgba(${col},${(quiet ? 0.3 : 0.75) * (1 - p)})`; ctx.lineWidth = quiet ? 1.6 : (r.kind === 'gun' || r.kind === 'boom' ? 4 : 2.5);
    ctx.beginPath(); ctx.ellipse(r.x * PPM - camX, GY - 4, rr2, rr2 * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    if (r.kind === 'gun' && p < 0.5) { ctx.strokeStyle = `rgba(${col},${0.35 * (1 - p * 2)})`; ctx.beginPath(); ctx.ellipse(r.x * PPM - camX, GY - 4, rr2 * 0.86, rr2 * 0.36, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 刀光 / 枪口焰
  for (const s of FX.slashes) {
    if (s.type === 'muzzle') { const p = 1 - s.t / s.life; const sx = s.x * PPM - camX, sy = GY - s.yUp * PPM; ctx.fillStyle = `rgba(255,235,170,${1 - p})`; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + s.side * s.r * PPM, sy - s.r * PPM * 0.45); ctx.lineTo(sx + s.side * s.r * PPM * 0.7, sy); ctx.lineTo(sx + s.side * s.r * PPM, sy + s.r * PPM * 0.45); ctx.closePath(); ctx.fill(); circle(sx, sy, s.r * PPM * 0.3); ctx.fill(); }
    else { const p = 1 - s.t / s.life; const cx = s.x * PPM - camX, cy = GY - 1.05 * PPM; const sw = (1 - p) * 0.5 * s.side;
      ctx.strokeStyle = s.back ? `rgba(170,255,200,${0.9 * (1 - p * 0.6)})` : `rgba(228,240,250,${0.85 * (1 - p * 0.6)})`; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, s.reach * PPM * 0.82, s.ang - 0.95 + sw, s.ang + 0.95 + sw); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, s.reach * PPM * 0.9, s.ang - 0.8 + sw, s.ang + 0.8 + sw); ctx.stroke(); }
  }
  // 子弹曳光
  for (const t of FX.tracers) { const a = t.t / t.life; ctx.strokeStyle = t.col; ctx.globalAlpha = a; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t.x1 * PPM - camX, GY - t.y1 * PPM); ctx.lineTo(t.x2 * PPM - camX, GY - t.y2 * PPM); ctx.stroke(); ctx.globalAlpha = 1; }
  // 碎屑粒子（v4：弹壳带旋转、烟雾会扩散；均受重力与地面弹跳）
  for (const p of FX.parts) {
    ctx.globalAlpha = clamp(p.t / p.life, 0, 1); ctx.fillStyle = p.col;
    const psx = p.x * PPM - camX, psy = GY - p.y * PPM;
    if (p.rot) { ctx.save(); ctx.translate(psx, psy); ctx.rotate(p.rot); ctx.fillRect(-p.size * 1.4, -p.size / 2, p.size * 2.8, p.size * 0.8); ctx.restore(); }
    else if (p.smoke) { circle(psx, psy, p.size); ctx.fill(); }
    else ctx.fillRect(psx - p.size / 2, psy - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  // v4：物理掉落物（从丧尸/容器弹出 → 落地弹跳 → 靠近磁吸自动拾取），带地面投影与名称
  for (const d of FX.drops) {
    const dsx = d.x * PPM - camX; if (dsx < -70 || dsx > W + 70) continue;
    const sh = clamp(1 - d.y / 2.6, 0.3, 1);
    ctx.fillStyle = `rgba(0,0,0,${0.38 * sh})`; ctx.beginPath(); ctx.ellipse(dsx, GY + 7, 15 * sh, 4.5 * sh, 0, 0, Math.PI * 2); ctx.fill();
    const fl = d.life < 4 && Math.floor(gameT * 8) % 2 === 0;
    ctx.save(); ctx.globalAlpha = fl ? 0.45 : 1; ctx.translate(dsx, GY - d.y * PPM - 14); ctx.rotate(d.rot || 0);
    drawItemIcon(d.k, 0, 0, 32); ctx.restore();
    ctx.globalAlpha = fl ? 0.5 : 0.95; text((ITEMS[d.k] ? ITEMS[d.k].name : d.k) + (d.n > 1 ? '×' + d.n : ''), dsx, GY - d.y * PPM - 36, ITEMS[d.k] ? ITEMS[d.k].color : '#fff', 11.5, 'center', 700); ctx.globalAlpha = 1;
  }
  // 飘字
  for (const f of FX.floaters) { const p = 1 - f.t / f.life; ctx.globalAlpha = clamp(f.t / f.life * 1.6, 0, 1); text(f.text, f.x * PPM - camX, GY - f.y * PPM - p * 34, f.col, f.size, 'center', 800); } ctx.globalAlpha = 1;
}
function drawWeather() {
  const sc = SCENES[S.sceneId] || {}; const wt = (S.phase === 'title' || S.sceneId === 'safehouse') ? 'ember' : (sc.weather || 'ember');
  if (wt === 'rain' || wt === 'storm') {
    ctx.strokeStyle = 'rgba(150,190,230,0.30)'; ctx.lineWidth = 1.4;
    const n = wt === 'storm' ? 90 : 56;
    for (let i = 0; i < n; i++) { const x = ((i * 197 + 100 - gameT * 620) % (W + 260) + W + 260) % (W + 260) - 130; const y = ((i * 131 + gameT * 980 * (0.8 + (i % 3) * 0.12)) % (H + 40)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22); ctx.stroke(); }
    if (wt === 'storm') { const fl = Math.sin(gameT * 1.1) > 0.94; if (fl) { ctx.fillStyle = 'rgba(200,220,255,0.12)'; ctx.fillRect(0, 0, W, H); } }
  } else if (wt === 'fog') {
    for (let i = 0; i < 3; i++) { const fx = ((i * 520 + gameT * (14 + i * 8)) % (W + 600)) - 300; const g = ctx.createRadialGradient(fx, GY - 70, 20, fx, GY - 70, 330); g.addColorStop(0, 'rgba(150,200,190,0.14)'); g.addColorStop(1, 'rgba(150,200,190,0)'); ctx.fillStyle = g; ctx.fillRect(fx - 340, GY - 400, 680, 460); }
    for (let i = 0; i < 26; i++) { const x = ((i * 211 + 60 - gameT * 26) % (W + 80) + W + 80) % (W + 80) - 40; const y = ((i * 97 + 60 + Math.sin(gameT * 0.7 + i) * 30) % (H - 160)) + 40; ctx.fillStyle = 'rgba(170,220,200,0.16)'; ctx.fillRect(x, y, 3, 3); }
  } else {
    // 余烬 / 灰烬
    for (let i = 0; i < 46; i++) {
      const sp = 14 + (i % 5) * 7; const x = ((i * 173 + 40 - gameT * sp) % (W + 80) + W + 80) % (W + 80) - 40;
      const y = ((i * 97 + 30 + gameT * (10 + (i % 4) * 6) + Math.sin(gameT + i) * 20) % (H - 140)) + 30;
      if (wt === 'ash') ctx.fillStyle = i % 3 === 0 ? 'rgba(220,200,180,0.35)' : 'rgba(160,160,160,0.22)';
      else ctx.fillStyle = i % 3 === 0 ? 'rgba(255,150,70,0.5)' : 'rgba(170,180,190,0.22)';
      ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }
  }
  // 暗角
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function drawHurtVignette() {
  // 受伤红晕
  if (hurtFlash > 0) {
    const a = clamp(hurtFlash / 0.55, 0, 1) * 0.6;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.86); g.addColorStop(0, 'rgba(200,20,20,0)'); g.addColorStop(1, `rgba(210,24,24,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 感染（低烧/高热）：绿色边缘脉冲
  if (S.phase === 'playing' && S.infection >= 60) {
    const stage2 = S.infection >= 100; const a = (stage2 ? 0.20 : 0.09) + (stage2 ? 0.09 : 0.04) * Math.sin(gameT * (stage2 ? 5 : 2.5));
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95); g.addColorStop(0, 'rgba(90,200,60,0)'); g.addColorStop(1, `rgba(110,210,70,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 流血：暗红边缘脉冲（层数越多越明显）
  if (S.phase === 'playing' && S.bleed > 0) {
    const a = 0.06 * S.bleed + 0.04 * S.bleed * Math.sin(gameT * 4);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); g.addColorStop(0, 'rgba(160,10,10,0)'); g.addColorStop(1, `rgba(170,16,16,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 威胁/尸潮/警报 边缘脉冲
  if (S.phase === 'playing' && S.sceneId !== 'safehouse' && world) {
    let col = null, a = 0;
    if (TH.horde) { col = '255,60,50'; a = 0.32 + 0.2 * Math.sin(gameT * 8); }
    else if (TH.v >= 68) { col = '255,140,50'; a = 0.18 + 0.18 * Math.sin(gameT * 5); }
    else if ((TH.alarmPulse || 0) > 0 && world.fixtures.some(f => f.type === 'alarm' && f.state === 'triggered')) { col = '255,90,90'; a = 0.14 + 0.12 * Math.sin(gameT * 9); }
    if (col) {
      const g1 = ctx.createLinearGradient(0, 0, 70, 0); g1.addColorStop(0, `rgba(${col},${a})`); g1.addColorStop(1, `rgba(${col},0)`);
      const g2 = ctx.createLinearGradient(W, 0, W - 70, 0); g2.addColorStop(0, `rgba(${col},${a})`); g2.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g1; ctx.fillRect(0, 0, 70, H); ctx.fillStyle = g2; ctx.fillRect(W - 70, 0, 70, H);
      const g3 = ctx.createLinearGradient(0, 0, 0, 50); g3.addColorStop(0, `rgba(${col},${a})`); g3.addColorStop(1, `rgba(${col},0)`);
      const g4 = ctx.createLinearGradient(0, H, 0, H - 50); g4.addColorStop(0, `rgba(${col},${a})`); g4.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g3; ctx.fillRect(0, 0, W, 50); ctx.fillStyle = g4; ctx.fillRect(0, H - 50, W, 50);
    }
  }
}

