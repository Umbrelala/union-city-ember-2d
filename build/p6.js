// ============================== 渲染：安全屋 ==============================
function drawSafehouse() {
  // 墙面
  const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#0a1015'); g.addColorStop(0.6, '#131c23'); g.addColorStop(1, '#1b262e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY);
  // 砖纹（世界锚定）
  ctx.strokeStyle = 'rgba(0,0,0,0.24)'; ctx.lineWidth = 1; let row = 0;
  for (let y = GY - 12; y > -row * 34; y -= 34, row++) {
    if (y < GY - 5.4 * PPM) break;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    const shift = (row % 2) * 32; const startWx = Math.floor((camX - shift) / 64) * 64 + shift;
    ctx.beginPath(); for (let wx = startWx; wx < camX + W + 64; wx += 64) { const sx = wx - camX; ctx.moveTo(sx, y); ctx.lineTo(sx, y - 34); } ctx.stroke();
  }
  // 地板
  const fg = ctx.createLinearGradient(0, GY, 0, H); fg.addColorStop(0, '#222a30'); fg.addColorStop(1, '#0a0d10'); ctx.fillStyle = fg; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = '#2f3a42'; ctx.fillRect(0, GY, W, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; const p0 = Math.floor(camX / 54) * 54; for (let wx = p0; wx < camX + W + 54; wx += 54) { const sx = wx - camX; ctx.beginPath(); ctx.moveTo(sx, GY + 4); ctx.lineTo(sx - 14, H); ctx.stroke(); }
  // 窗户（月光）
  { const sx = 2.1 * PPM - camX, wy = GY - 3.55 * PPM, ww = 1.35 * PPM, wh = 1.45 * PPM;
    ctx.fillStyle = '#2a343c'; ctx.fillRect(sx - 10, wy - 10, ww + 20, wh + 20); ctx.fillStyle = '#0b1622'; ctx.fillRect(sx, wy, ww, wh);
    ctx.fillStyle = 'rgba(190,220,255,0.5)'; circle(sx + ww * 0.68, wy + wh * 0.3, 16); ctx.fill();
    ctx.fillStyle = '#2a343c'; ctx.fillRect(sx + ww / 2 - 4, wy, 8, wh); ctx.fillRect(sx, wy + wh / 2 - 4, ww, 8);
    // 窗外远处火光
    ctx.fillStyle = `rgba(255,120,50,${0.10 + 0.05 * Math.sin(gameT * 3)})`; ctx.fillRect(sx, wy + wh - 34, ww, 34);
    ctx.fillStyle = 'rgba(140,180,255,0.07)'; ctx.beginPath(); ctx.moveTo(sx, wy + 10); ctx.lineTo(sx + ww, wy + 10); ctx.lineTo(sx + ww + 190, GY + 30); ctx.lineTo(sx + 90, GY + 30); ctx.closePath(); ctx.fill(); }
  // 吊灯暖光
  { const sx = 8.3 * PPM - camX; ctx.fillStyle = '#12181d'; ctx.fillRect(sx - 2, 0, 4, 110); ctx.fillStyle = '#3a3024'; ctx.beginPath(); ctx.moveTo(sx - 34, 138); ctx.lineTo(sx + 34, 138); ctx.lineTo(sx + 20, 108); ctx.lineTo(sx - 20, 108); ctx.closePath(); ctx.fill();
    const lg = ctx.createRadialGradient(sx, 150, 10, sx, 150, 330); lg.addColorStop(0, 'rgba(255,200,120,0.22)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = lg; ctx.fillRect(sx - 340, 0, 680, GY + 40);
    ctx.fillStyle = '#ffe2a8'; circle(sx, 142, 9); ctx.fill(); }
  // 墙上的地图 / 粉笔字
  { const sx = 12.4 * PPM - camX; ctx.fillStyle = 'rgba(220,210,180,0.10)'; ctx.save(); ctx.translate(sx - 30, GY - 3.6 * PPM); ctx.fillStyle = '#c8c0a0'; rr(0, 0, 120, 80, 3); ctx.fill(); ctx.strokeStyle = 'rgba(120,40,30,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, 60); ctx.lineTo(40, 30); ctx.lineTo(70, 44); ctx.lineTo(100, 18); ctx.stroke(); ctx.fillStyle = 'rgba(120,40,30,0.8)'; circle(100, 18, 4); ctx.fill(); ctx.restore(); }
  // 设施（按 x 排序）
  const stations = safeStations();
  for (const st of stations) drawStation(st);
  drawSafehouseDoor();
  // 玩家
  drawPlayer();
  drawWorldFX();
  drawWeather();
  drawPrompt();
}
function drawFXOnly() { }
function drawStation(st) {
  const sx = st.x * PPM - camX; if (sx < -160 || sx > W + 160) return;
  const near = promptInfo && promptInfo.act === st.act;
  if (near) { const gg = ctx.createRadialGradient(sx, GY - 40, 10, sx, GY - 40, 150); gg.addColorStop(0, 'rgba(255,214,106,0.20)'); gg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 160, GY - 200, 320, 240); }
  if (st.act === 'npc') { drawNpcStation(st); return; }   // v4：商人老陈（p8.js）
  if (st.act === 'bed') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 100, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2c22'; ctx.fillRect(sx - 86, GY - 100, 14, 100); ctx.fillRect(sx - 82, GY - 30, 10, 30); ctx.fillRect(sx + 72, GY - 30, 10, 30);
    ctx.fillStyle = '#4a382a'; rr(sx - 84, GY - 48, 168, 18, 4); ctx.fill();
    // 床铺等级越高被子越厚、枕头越多
    const lvB = facLv('bed');
    ctx.fillStyle = '#b8b4a4'; rr(sx - 72, GY - 66 - lvB * 3, 152, 20 + lvB * 3, 6); ctx.fill();
    ctx.fillStyle = '#dcd8c8'; rr(sx - 68, GY - 82 - lvB * 3, 44, 18, 6); ctx.fill(); if (lvB >= 3) { ctx.fillStyle = '#e8e2d2'; rr(sx - 74, GY - 86 - lvB * 3, 30, 14, 5); ctx.fill(); }
    ctx.fillStyle = lvB >= 4 ? '#5a6a7a' : '#4a5a4a'; rr(sx - 14, GY - 72 - lvB * 3, 96, 26 + lvB * 3, 6); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(sx - 10, GY - 64, 88, 3);
    for (let i = 0; i < lvB - 1; i++) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx + 10, GY - 70 - lvB * 3 + i * 8, 64, 3); }
    text(`床铺 Lv.${lvB}`, sx, GY - 132 - lvB * 3, near ? '#ffe2a8' : 'rgba(220,210,190,0.6)', 16, 'center', 700);
  } else if (st.act === 'desk') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 90, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a4632'; rr(sx - 82, GY - 80, 164, 12, 3); ctx.fill();
    ctx.fillStyle = '#3e3024'; ctx.fillRect(sx - 76, GY - 68, 9, 68); ctx.fillRect(sx + 66, GY - 68, 9, 68); ctx.fillRect(sx + 20, GY - 70, 46, 26);
    ctx.fillStyle = '#6a523a'; ctx.fillRect(sx + 24, GY - 62, 38, 6); ctx.fillRect(sx + 24, GY - 52, 38, 6);
    // 台灯
    ctx.fillStyle = '#7a6a4a'; ctx.fillRect(sx - 62, GY - 88, 6, 8); ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.moveTo(sx - 74, GY - 88); ctx.lineTo(sx - 56, GY - 88); ctx.lineTo(sx - 52, GY - 104); ctx.lineTo(sx - 78, GY - 104); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe2a8'; ctx.fillRect(sx - 70, GY - 90, 12, 4);
    const lg = ctx.createRadialGradient(sx - 64, GY - 90, 4, sx - 64, GY - 90, 120); lg.addColorStop(0, 'rgba(255,210,130,0.26)'); lg.addColorStop(1, 'rgba(255,210,130,0)'); ctx.fillStyle = lg; ctx.fillRect(sx - 190, GY - 210, 260, 210);
    // 摊开的书
    ctx.fillStyle = '#e8e0cc'; ctx.fillRect(sx - 30, GY - 86, 30, 7); ctx.fillRect(sx, GY - 86, 30, 7); ctx.fillStyle = '#8a7a5a'; ctx.fillRect(sx - 2, GY - 87, 4, 9);
    // 椅子
    ctx.fillStyle = '#3a2c22'; ctx.fillRect(sx + 96, GY - 70, 9, 70); ctx.fillRect(sx + 80, GY - 38, 34, 8);
    text('书桌', sx, GY - 128, near ? '#ffe2a8' : 'rgba(220,210,190,0.6)', 16, 'center', 700);
    if (S.attrPoints > 0 || S.skillPoints > 0) { const bl = Math.floor(gameT * 2.5) % 2 === 0; ctx.fillStyle = bl ? '#ffd66a' : '#ff9a3a'; circle(sx + 40, GY - 110, 6); ctx.fill(); }
  } else if (st.act === 'bench') {
    const lvW = facLv('workbench');
    // 工具挂板（等级越高挂的工具越多、灯越亮）
    ctx.fillStyle = '#2a221a'; rr(sx - 70, GY - 3.4 * PPM, 140, 92, 4); ctx.fill(); ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 3; rr(sx - 70, GY - 3.4 * PPM, 140, 92, 4); ctx.stroke();
    const nT = 3 + lvW; for (let i = 0; i < nT; i++) { ctx.fillStyle = ['#8f9aa6', '#c9a54a', '#a85a4a', '#8f9aa6', '#6a8a9a', '#9a8a6a', '#c98a5a', '#7a9aa8'][i % 8]; ctx.fillRect(sx - 56 + i * 18, GY - 3.4 * PPM + 16, 8, 30 + (i % 2) * 14); ctx.fillRect(sx - 60 + i * 18, GY - 3.4 * PPM + 12, 16, 8); }
    if (lvW >= 3) { const lg = ctx.createRadialGradient(sx, GY - 150, 6, sx, GY - 150, 150); lg.addColorStop(0, `rgba(140,220,255,${0.06 + lvW * 0.03})`); lg.addColorStop(1, 'rgba(140,220,255,0)'); ctx.fillStyle = lg; ctx.fillRect(sx - 160, GY - 300, 320, 260); }
    drawFixture({ type: 'workbench', x: st.x, noLabel: true });
    text(`工作台 Lv.${lvW}`, sx, GY - 3.4 * PPM - 18, near ? '#ffe2a8' : 'rgba(220,210,190,0.6)', 16, 'center', 700);
  } else if (st.act === 'stash') {
    const lvS = facLv('storage');
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 76, 8, 0, 0, Math.PI * 2); ctx.fill();
    // 旁边的纸箱（等级越高堆得越多）
    ctx.fillStyle = '#6a5a40'; ctx.fillRect(sx - 96, GY - 46, 40, 46); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx - 96, GY - 34, 40, 4);
    if (lvS >= 2) { ctx.fillStyle = '#5a6a50'; ctx.fillRect(sx - 98, GY - 74, 36, 28); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx - 98, GY - 64, 36, 3); }
    if (lvS >= 4) { ctx.fillStyle = '#4a5a68'; ctx.fillRect(sx + 62, GY - 52, 38, 52); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx + 62, GY - 40, 38, 4); }
    ctx.fillStyle = lvS >= 3 ? '#34464a' : '#3c4a3e'; rr(sx - 54, GY - 88, 110, 88, 6); ctx.fill();
    ctx.fillStyle = lvS >= 3 ? '#46605a' : '#4e5e50'; rr(sx - 58, GY - 98 - (lvS - 1) * 2, 118, 20, 5); ctx.fill();
    ctx.fillStyle = '#2a3430'; ctx.fillRect(sx - 40, GY - 78, 8, 78); ctx.fillRect(sx + 32, GY - 78, 8, 78);
    if (lvS >= 5) { ctx.fillStyle = '#8a94a0'; ctx.fillRect(sx - 46, GY - 60, 6, 30); ctx.fillRect(sx + 40, GY - 60, 6, 30); }
    ctx.fillStyle = '#d9b24a'; rr(sx - 9, GY - 72, 18, 20, 4); ctx.fill(); ctx.fillStyle = '#2a2a20'; circle(sx, GY - 60, 3.5); ctx.fill();
    const cap = stashCap(), pct = stashUsed() / cap; ctx.fillStyle = 'rgba(10,14,18,0.7)'; rr(sx - 30, GY - 48, 60, 14, 4); ctx.fill(); text(`${stashUsed()}/${cap}`, sx, GY - 41, pct > 0.9 ? '#ff8a7a' : '#cfe0d6', 12, 'center', 700);
    text(`储物箱 Lv.${lvS}`, sx, GY - 122, near ? '#ffe2a8' : 'rgba(220,210,190,0.6)', 16, 'center', 700);
  } else if (st.act === 'board') {
    // 任务板
    const bxx = sx - 64, byy = GY - 3.3 * PPM;
    ctx.fillStyle = '#4a3a26'; rr(bxx - 6, byy - 6, 140, 104, 4); ctx.fill(); ctx.fillStyle = '#2e2a20'; ctx.fillRect(bxx, byy, 128, 92);
    const notes = [[8, 8, 36, 30, '#d8d2b8', -0.05], [50, 6, 40, 26, '#c9c2a0', 0.04], [96, 12, 26, 34, '#d8d2b8', 0.06], [12, 46, 44, 34, '#b8c8d0', -0.03], [62, 42, 52, 32, '#d8c8a0', 0.02], [20, 70, 30, 18, '#c9c2a0', 0.0]];
    for (const [nx, ny, nw, nh, nc, na] of notes) { ctx.save(); ctx.translate(bxx + nx, byy + ny); ctx.rotate(na); ctx.fillStyle = nc; ctx.fillRect(0, 0, nw, nh); ctx.fillStyle = '#c93a2a'; circle(nw / 2, 3, 3); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let l = 0; l < 3; l++) ctx.fillRect(4, 9 + l * 6, nw - 8, 2); ctx.restore(); }
    // 无线电
    ctx.fillStyle = '#3a2c22'; ctx.fillRect(sx - 46, GY - 118, 92, 8); ctx.fillStyle = '#262e34'; rr(sx - 36, GY - 156, 72, 40, 5); ctx.fill();
    ctx.fillStyle = '#141a1e'; circle(sx - 16, GY - 136, 11); ctx.fill(); ctx.fillStyle = '#4a5a64'; circle(sx - 16, GY - 136, 5); ctx.fill();
    ctx.fillStyle = '#0f2a1c'; ctx.fillRect(sx + 2, GY - 148, 28, 12); const lit = Math.floor(gameT * 3) % 2 === 0 && S.flags.radioFixed; text('88.6', sx + 16, GY - 142, lit ? '#6fe89a' : '#3a8a5a', 10, 'center', 700);
    ctx.fillStyle = lit ? '#ff5a4a' : '#5a2a2a'; circle(sx + 26, GY - 126, 3); ctx.fill(); ctx.strokeStyle = '#8f9aa6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 28, GY - 156); ctx.lineTo(sx + 44, GY - 190); ctx.stroke();
    text('任务板 / 无线电', sx, GY - 3.3 * PPM - 20, near ? '#ffe2a8' : 'rgba(220,210,190,0.6)', 16, 'center', 700);
    // 未领取的奖励提示
    if (S.quests.some(q => !q.claimed && q.prog >= q.need)) { ctx.fillStyle = Math.floor(gameT * 2.5) % 2 === 0 ? '#ffd66a' : '#ff9a3a'; circle(sx + 64, GY - 3.3 * PPM - 6, 7); ctx.fill(); }
  }
}
function drawSafehouseDoor() {
  const sx = 16.9 * PPM - camX; if (sx < -140 || sx > W + 140) return;
  const near = promptInfo && promptInfo.act === 'map';
  if (near) { const gg = ctx.createRadialGradient(sx, GY - 100, 10, sx, GY - 100, 160); gg.addColorStop(0, 'rgba(255,214,106,0.18)'); gg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 170, GY - 280, 340, 320); }
  ctx.fillStyle = '#12181e'; ctx.fillRect(sx - 60, GY - 2.75 * PPM, 120, 2.75 * PPM);
  ctx.fillStyle = '#2c3a46'; ctx.fillRect(sx - 48, GY - 2.6 * PPM, 96, 2.6 * PPM);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(sx - 36, GY - 2.4 * PPM, 72, 100); ctx.strokeRect(sx - 36, GY - 1.0 * PPM, 72, 86);
  ctx.fillStyle = '#c9a54a'; ctx.fillRect(sx + 26, GY - 1.2 * PPM, 8, 22);
  ctx.fillStyle = 'rgba(50,150,100,0.92)'; rr(sx - 62, GY - 2.75 * PPM - 44, 124, 34, 6); ctx.fill(); text('街区地图 →', sx, GY - 2.75 * PPM - 27, '#04140c', 18, 'center', 800);
  ctx.fillStyle = '#1a2228'; ctx.fillRect(sx - 60, GY + 4, 120, 10);
}

// ============================== 渲染：街区合成 ==============================
function drawDistrict() {
  const sc = SCENES[S.sceneId];
  if (sc.interior && typeof v5DrawInteriorDistrict === 'function' && v5DrawInteriorDistrict(sc)) return;   // v5：室内子场景
  drawSky(sc);
  drawSkyline(0.5, sc.id);
  drawFacades(sc);
  drawMidground(sc, sc.length);
  for (const lx of streetLamps(sc.length)) drawLamp(lx);
  drawGround(sc, sc.length);
  drawExitSign();
  for (const f of world.fixtures) if (f.type === 'barrel' || f.type === 'car' || f.type === 'vending') drawFixture(f);
  for (const n of world.nodes) drawNode(n);
  for (const f of world.fixtures) if (!(f.type === 'barrel' || f.type === 'car' || f.type === 'vending')) drawFixture(f);
  if (world.merchant && !world.merchant.gone) v5DrawMerchant(world.merchant);   // v5：街区随机驻留的流浪商人
  v5DrawInteriorDoor();
  for (const z of zombies) if (!z.dead || (z.deadT || 0) < 9) drawZombie(z);   // v4：尸体倒地动画保留 9 秒
  drawPlayer();
  drawWorldFX();
  drawWeather();
  drawHurtVignette();
  drawPrompt();
}

// ============================== 渲染：交互提示 ==============================
function drawPrompt() {
  const pr = promptInfo; if (!pr || LOCK || S.panel || S.phase !== 'playing') return;
  ctx.font = `700 17px ${FONT}`; const tw = ctx.measureText(pr.text).width; const w = Math.min(W - 40, tw + 52), x = W / 2 - w / 2, y = 560, h = 42;
  ctx.fillStyle = 'rgba(6,10,14,0.88)'; rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = pr.act === 'none' ? 'rgba(140,156,170,0.4)' : pr.hold === 'lock' ? 'rgba(255,214,106,0.75)' : 'rgba(120,220,160,0.65)'; ctx.lineWidth = 2; rr(x, y, w, h, 10); ctx.stroke();
  text(pr.text, W / 2, y + (pr.hold === 'lock' && keys['KeyE'] ? 17 : 22), pr.act === 'none' ? '#c0cad2' : pr.hold === 'lock' ? '#ffe2a8' : '#d8f2e2', 17, 'center', 700);
  if (pr.hold === 'lock' && keys['KeyE']) { bar(x + 16, y + h - 11, w - 32, 6, P.holdE / 0.45, '#ffd66a'); }
}

// ============================== 渲染：剧情对话框（底部，不阻塞战斗） ==============================
function drawStoryDialog() {
  // 剧情对话框：放在屏幕底部中间的空白条（左侧背包格 0~372 与右侧武器栏 930~1266 之间），不遮挡角色、提示条与 HUD
  if (!DLG) return;
  const st = DLG.st; const bw = 542, bh = 88, bx = W / 2 - bw / 2, by = H - bh - 14;
  const a = clamp(DLG.t / 0.25, 0, 1);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,12,18,0.93)'; rr(bx, by, bw, bh, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,106,0.55)'; ctx.lineWidth = 2; rr(bx, by, bw, bh, 12); ctx.stroke();
  // 左侧无线电图标
  ctx.fillStyle = '#20282e'; rr(bx + 12, by + 16, 46, 54, 8); ctx.fill(); ctx.strokeStyle = 'rgba(140,200,170,0.6)'; ctx.lineWidth = 2; rr(bx + 12, by + 16, 46, 54, 8); ctx.stroke();
  ctx.fillStyle = '#0f2a1c'; ctx.fillRect(bx + 18, by + 23, 34, 14); text(st.freq.replace(' MHz', ''), bx + 35, by + 30, Math.floor(gameT * 3) % 2 ? '#6fe89a' : '#3a8a5a', 10, 'center', 800);
  ctx.fillStyle = '#5a6a74'; circle(bx + 26, by + 52, 6); ctx.fill(); ctx.fillStyle = '#ff6a4a'; circle(bx + 45, by + 52, 3.5); ctx.fill();
  text(`无线电 · ${st.title}`, bx + 68, by + 21, '#ffd66a', 14.5, 'left', 800);
  text(st.speaker || '', bx + bw - 16, by + 21, '#8fa8b8', 12, 'right', 600);
  const lines = wrapLines(st.lines[DLG.line], bw - 84, 14.5, 600);
  for (let i = 0; i < Math.min(2, lines.length); i++) text(lines[i], bx + 68, by + 42 + i * 19, '#e8eef2', 14.5, 'left', 600);
  // 行进度点 + 跳过提示
  for (let i = 0; i < Math.min(8, st.lines.length); i++) { ctx.fillStyle = i === DLG.line ? '#ffd66a' : i < DLG.line ? 'rgba(255,214,106,0.4)' : 'rgba(255,255,255,0.15)'; circle(bx + bw - 104 + i * 11, by + bh - 11, 3); ctx.fill(); }
  text('T 继续 ▸', bx + bw - 16, by + bh - 11, '#8fa0ac', 11, 'right', 600);
  // 剩余时间细条
  const maxT = 4.6 + st.lines[DLG.line].length * 0.095; bar(bx + 68, by + bh - 13, 250, 4, 1 - DLG.t / maxT, 'rgba(255,214,106,0.5)', 'rgba(255,255,255,0.05)');
  ctx.globalAlpha = 1;
}

// ============================== 渲染：HUD ==============================
function drawHUD() {
  const gs = gearStats(); const w = WEAPONS[S.weaponId]; const st = S.weaponId === 'fists' ? null : S.weapons[S.weaponId]; const sc = SCENES[S.sceneId];
  const inDistrict = sc.danger > 0 && S.sceneId !== 'safehouse';
  // ---------- 左上：生存状态（生命/饱腹/休息/体力/感染/经验）+ 状态异常图标 ----------
  ctx.fillStyle = 'rgba(8,12,16,0.76)'; rr(14, 12, 442, 206, 10); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.18)'; ctx.lineWidth = 1; rr(14, 12, 442, 206, 10); ctx.stroke();
  text(`Lv.${S.level}`, 28, 34, '#ffd66a', 22, 'left', 800);
  text(`幸存者 · 第 ${S.day} 天`, 96, 34, '#c8d2da', 16, 'left', 700);
  if (S.attrPoints > 0 || S.skillPoints > 0) text(`点数待分配（${S.attrPoints}属/${S.skillPoints}技）→安全屋书桌`, 446, 34, Math.floor(gameT * 2) % 2 ? '#ffd66a' : '#ffb04a', 12, 'right', 700);
  // 生命
  bar(28, 44, 414, 17, S.hp / maxHp(), S.infection >= 100 ? '#b8443e' : '#d94a44'); if (P.invuln > 0.05 && !P.dead) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(28, 44, 414, 17, 9); ctx.fill(); }
  text(`生命 ${Math.ceil(S.hp)} / ${maxHp()}` + (infectionStage() === 2 ? '（高热·上限↓）' : ''), 36, 53, '#fff', 12.5, 'left', 700);
  // 饱腹（低饱腹闪烁）
  const lowH = S.hunger < LOW_HUNGER; ctx.globalAlpha = lowH ? 0.45 + 0.55 * Math.abs(Math.sin(gameT * 6)) : 1;
  bar(28, 63, 414, 12, S.hunger / 100, lowH ? '#ff6a3a' : '#d9903a'); text(`饱腹 ${Math.round(S.hunger)}%` + (lowH ? '  ⚠ 饥饿：归零后每秒 −3 生命' : ''), 36, 70, '#fff', 11.5, 'left', 700); ctx.globalAlpha = 1;
  // 休息（低休息闪烁）
  const lowR = S.rest < LOW_REST; ctx.globalAlpha = lowR ? 0.45 + 0.55 * Math.abs(Math.sin(gameT * 6 + 1)) : 1;
  bar(28, 77, 414, 12, S.rest / 100, lowR ? '#ff8a3a' : '#4a9ad9'); text(`休息 ${Math.round(S.rest)}%` + (lowR ? '  ⚠ 疲惫：远程散布↑ 装填变慢' : ''), 36, 84, '#fff', 11.5, 'left', 700); ctx.globalAlpha = 1;
  // v4 体力（近战/推击/跳跃/奔跑消耗；<25% 闪烁提示，归零挥舞变慢）
  const sm = stamMax(), sr = stamRatio(), lowS = S.stamina <= 0, lowS2 = sr < 0.25;
  ctx.globalAlpha = lowS ? 0.4 + 0.6 * Math.abs(Math.sin(gameT * 8)) : lowS2 ? 0.6 + 0.4 * Math.abs(Math.sin(gameT * 5)) : 1;
  bar(28, 91, 414, 12, sr, lowS ? '#ff5a3a' : lowS2 ? '#ffb24a' : '#7fd86a');
  text(`体力 ${Math.round(S.stamina)} / ${sm}` + (lowS ? '  ⚠ 体力耗尽：挥舞/移动变慢，停下喘口气' : lowS2 ? '  ⚠ 体力偏低' : '  （体质↑ 力量↑ 提升上限）'), 36, 98, '#fff', 11.5, 'left', 700); ctx.globalAlpha = 1;
  // 感染（进度条 + 阶段闪烁；无感染时留一行淡字）
  const infl = S.infection;
  if (infl > 0.5) { const fl = infl >= 100 ? Math.floor(gameT * 6) % 2 === 0 : infl >= 60 ? Math.floor(gameT * 2.5) % 2 === 0 : true;
    ctx.globalAlpha = fl ? 1 : 0.55; bar(28, 105, 414, 10, infl / 100, infl >= 100 ? '#e03a8a' : infl >= 60 ? '#d06a4a' : '#b06ad9');
    text(`感染 ${Math.round(infl)}%` + (infl >= 100 ? ' · 高热！生命上限 −25%，尽快用抗生素/急救包' : infl >= 60 ? ' · 低烧：休息消耗↑ 射击精度↓' : ' · 消毒剂/抗生素可清除'), 36, 111.5, '#f0e0ff', 10.5, 'left', 800); ctx.globalAlpha = 1;
  } else text('未感染 · 被咬有概率感染，防咬值可降低概率', 36, 111.5, 'rgba(140,170,150,0.6)', 10.5, 'left', 600);
  // 经验
  bar(28, 117, 300, 9, S.xp / xpNext(), '#e8c24a'); text(`经验 ${S.xp}/${xpNext()}`, 334, 122.5, '#ffe2a0', 11, 'left', 700);
  // 状态图标行（最多 6 个：3 列 × 2 行）
  const icons = [];
  if (S.bleed > 0) icons.push({ k: '血', n: S.bleed, col: '#d94a44', txt: `流血 ×${S.bleed}`, sub: '每层 −1.1 HP/s · 绷带止血', blink: true });
  if (infl >= 60) icons.push({ k: '染', n: Math.round(infl), col: infl >= 100 ? '#e03a8a' : '#c05a9a', txt: infl >= 100 ? '高热' : '低烧', sub: '感染进度 ' + Math.round(infl) + '%', blink: infl >= 100 });
  if (painEff() > 5) icons.push({ k: '痛', n: Math.round(painEff()), col: '#ff9a4a', txt: `疼痛 ${Math.round(painEff())}`, sub: '近战/射击精度↓', blink: false });
  if (S.fatigue > 8) icons.push({ k: '疲', n: Math.round(S.fatigue), col: '#8fb4d0', txt: `疲劳 ${Math.round(S.fatigue)}`, sub: '装填/移速↓', blink: S.fatigue > 60 });
  if (S.painkiller > 0) icons.push({ k: '药', n: Math.ceil(S.painkiller), col: '#6fe89a', txt: `镇痛 ${Math.ceil(S.painkiller)}s`, sub: '疼痛不生效', blink: false });
  if (S.nausea > 0) icons.push({ k: '毒', n: Math.ceil(S.nausea), col: '#9fd85a', txt: `食物中毒 ${Math.ceil(S.nausea)}s`, sub: '饱腹消耗×2 散布↑', blink: false });
  if (lowS && icons.length < 6) icons.push({ k: '力', n: 0, col: '#ff7a4a', txt: '体力耗尽', sub: '挥舞/移速变慢', blink: true });
  if (lowR && icons.length < 6) icons.push({ k: '眠', n: 0, col: '#ffb24a', txt: '休息不足', sub: '远程散布↑', blink: true });
  if (lowH && icons.length < 6) icons.push({ k: '饿', n: 0, col: '#ff7a4a', txt: '饥饿', sub: '按 F 进食', blink: true });
  if (!icons.length) text('状态良好 · 无异常', 30, 143, 'rgba(160,220,170,0.75)', 13, 'left', 600);
  for (let i = 0; i < Math.min(6, icons.length); i++) { const ic = icons[i]; const ix = 28 + (i % 3) * 140, iy = 134 + Math.floor(i / 3) * 29;
    const bl = ic.blink && Math.floor(gameT * 4) % 2 === 0;
    ctx.fillStyle = bl ? 'rgba(120,30,30,0.7)' : 'rgba(255,255,255,0.06)'; rr(ix, iy, 26, 26, 5); ctx.fill();
    ctx.strokeStyle = ic.col; ctx.lineWidth = 1.5; rr(ix, iy, 26, 26, 5); ctx.stroke();
    text(ic.k, ix + 13, iy + 13, ic.col, 14, 'center', 900);
    text(ic.txt, ix + 32, iy + 8, '#e8eef2', 11.5, 'left', 700); text(ic.sub, ix + 32, iy + 21, '#8fa0ac', 9.5, 'left', 500); }

  // ---------- 顶部中间：街区 / 危险等级 / 威胁 ----------
  ctx.fillStyle = 'rgba(8,12,16,0.76)'; rr(468, 12, 382, 88, 10); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.18)'; rr(468, 12, 382, 88, 10); ctx.stroke();
  if (sc.danger === 0) {
    text('安全屋 · 休整区', 659, 33, '#9fd8b0', 19, 'center', 800);
    text('床铺 / 书桌 / 工作台 / 储物箱 / 任务板 / 街区地图 / 天赋树', 659, 58, '#8fa0ac', 12.5, 'center', 600);
    text(`难度「${diff().name}」 · 击杀 ${S.kills} · 开锁 ${S.locksPicked} · 尸潮 ${S.hordes} · 死亡 ${S.deaths} · 用时 ${fmtTime(S.playTime)}`, 659, 80, '#6f8090', 12, 'center', 600);
  } else {
    text(sc.name, 640, 31, '#ffe2b0', 18, 'center', 800);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i < sc.danger ? DANGER_COL[sc.danger] : 'rgba(255,255,255,0.12)'; rr(716 + i * 14, 25, 10, 10, 3); ctx.fill(); }
    text(`危险 ${sc.danger}`, 790, 31, DANGER_COL[sc.danger], 13, 'left', 700);
    const hAt = hordeAt(); const warnAt = Math.max(40, hAt - 32);
    const tv = TH.v; const tcol = TH.horde ? '#ff4a3a' : tv >= warnAt ? '#ff9a3a' : tv >= hAt * 0.4 ? '#e8c24a' : '#6fa8d8';
    const warnBlink = TH.horde || tv >= warnAt || TH.warn;
    ctx.globalAlpha = warnBlink ? 0.55 + 0.45 * Math.abs(Math.sin(gameT * 7)) : 1;
    bar(482, 46, 354, 18, tv / hAt, tcol);
    if (TH.horde) text(`⚠ 尸潮 第 ${TH.wave}/${TH.waves} 波 · 场上丧尸 ${zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0)} 只${TH.pending > 0 ? ' · 还有增援在路上' : ''}`, 659, 55.5, '#fff', 13, 'center', 800);
    else text(`威胁值 ${Math.round(tv)} / ${hAt}` + (tv >= warnAt ? ' · ⚠ 尸潮预警！' : '') + (TH.cooldown > 0 ? ` · 尸潮冷却 ${Math.ceil(TH.cooldown)}s` : ''), 659, 55.5, '#fff', 13, 'center', 800);
    ctx.globalAlpha = 1;
    text(`威胁倍率 ×${nf1(threatMul())} · 产出 ${Math.round(lootMult() * 100)}%（第${S.visits[sc.id] || 1}次）· 后备 ${reserveLeft} · 电闸${TH.power ? '开' : '关'}`, 659, 83, '#8fa0ac', 11.5, 'center', 600);
  }
  // Boss 血条（特殊感染者）
  if (inDistrict && bossRef && !bossRef.dead) {
    ctx.fillStyle = 'rgba(20,8,14,0.82)'; rr(468, 106, 382, 42, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,150,0.6)'; ctx.lineWidth = 2; rr(468, 106, 382, 42, 8); ctx.stroke();
    text(`☠ ${ZOMBIE_NAME[bossRef.type] || '特殊感染者'}  Lv.${bossRef.danger || sc.danger}`, 482, 120, '#ff8ac0', 14, 'left', 800);
    text(`${Math.ceil(bossRef.hp)} / ${bossRef.maxHp}`, 838, 120, '#ffd0e0', 12, 'right', 700);
    bar(482, 128, 354, 13, bossRef.hp / bossRef.maxHp, '#e03a8a');
  }
  // 尸潮预警横幅
  if (inDistrict && TH.horde && TH.waves > 0) {
    const ws = TH.waves; const pulse = 0.65 + 0.35 * Math.sin(gameT * 6);
    ctx.fillStyle = `rgba(120,14,10,${0.78 * pulse})`; rr(W / 2 - 210, 152, 420, 30, 8); ctx.fill();
    text(`☠ 尸 潮 来 袭 · 第 ${TH.wave}/${ws} 波 —— 快跑、堵门或利用爆炸桶！`, W / 2, 167, '#ffe2d8', 14.5, 'center', 800);
  } else if (inDistrict && TH.v >= Math.max(40, hordeAt() - 32)) {
    const pulse = 0.55 + 0.45 * Math.sin(gameT * 7);
    ctx.fillStyle = `rgba(120,60,10,${0.7 * pulse})`; rr(W / 2 - 190, 152, 380, 28, 8); ctx.fill();
    text(`⚠ 威胁过高：丧尸正在聚集（${Math.round(TH.v)}/${hordeAt()}）`, W / 2, 166, '#ffe8c8', 14, 'center', 800);
  }

  // ---------- 右上：武器 / 护具 / 负重 / 噪音 ----------
  ctx.fillStyle = 'rgba(8,12,16,0.76)'; rr(856, 12, 410, 176, 10); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.18)'; rr(856, 12, 410, 176, 10); ctx.stroke();
  const qlv = st ? (st.lv || 1) : 1; const qcol = QUAL_COL[qlv];
  const wname = wDisplayName(S.weaponId); const wn = wname.length > 11 ? wname.slice(0, 10) + '…' : wname;
  text(wn, 870, 31, qcol, 15.5, 'left', 800);
  // 行1右侧：评分 / 防咬 / 护甲（右对齐，避免与品级文字相撞）
  text(`防咬 ${biteTotal()}`, 1262, 31, '#c98cff', 12.5, 'right', 700);
  text(`护甲 ${gs.armor}`, 1186, 31, '#9fc8e8', 12.5, 'right', 700);
  text(`评分 ${gearScore()}`, 1108, 31, '#ffd66a', 13.5, 'right', 800);
  // 行2左侧：品级 · 品质名 · 词缀（颜色=品级）
  text(S.weaponId === 'fists' ? '徒手 · 无品级' : `品级${qlv} · ${QUAL[qlv]}${st && st.affix ? ' · ' + WEAPON_AFFIXES[st.affix].name : ''}`, 870, 49, qcol, 11.5, 'left', 700);
  if (w.kind === 'gun') {
    const mag = st.mag, ms = magSize(S.weaponId), res = S.bag[w.ammo] || 0;
    text(`${mag}`, 870, 72, mag === 0 ? '#ff6a5a' : '#fff', 25, 'left', 800);
    text(`/ ${ms}  备弹 ${res}`, 914 + (mag >= 10 ? 12 : 0), 75, '#c8d2da', 14, 'left', 700);
    bar(870, 82, 130, 7, st.dur / wDurMax(S.weaponId), st.dur < 30 ? '#d94a4a' : '#8fa0ac'); text(ITEMS[w.ammo].name + (st.mods && st.mods.suppressor ? ' · 消音' : ''), 870, 102, '#8fa0ac', 11, 'left', 600);
    if (st.jammed) text('卡壳！按 R 排除', 1262, 72, Math.floor(gameT * 5) % 2 ? '#ff5a4a' : '#ffb04a', 13, 'right', 800);
    else if (P.reloading) text(P.reloadKind === 'unjam' ? '排除故障…' : '装填中…', 1262, 72, '#7fd4ff', 13, 'right', 700);
    else if (S.rest < LOW_REST) text('疲惫·散布↑', 1262, 72, Math.floor(gameT * 4) % 2 ? '#ffb04a' : '#ff7a5a', 12, 'right', 800);
    else if (painEff() > 30) text('疼痛·精度↓', 1262, 72, '#ff9a4a', 12, 'right', 800);
    let mx = 870; for (const m of MOD_ORDER) { if (!(w.mods || []).includes(m)) continue; const on = st.mods[m]; ctx.fillStyle = on ? 'rgba(111,216,166,0.9)' : 'rgba(255,255,255,0.10)'; rr(mx, 104, 30, 13, 4); ctx.fill(); text(MODS[m].name.slice(0, 2), mx + 15, 111, on ? '#062014' : '#6a7680', 9.5, 'center', 800); mx += 33; }
  } else if (S.weaponId === 'fists') { text('无弹药 · 无耐久', 870, 74, '#8fa0ac', 14, 'left', 600); text('尽快找件趁手的家伙（Q/空格 推击可脱身）', 870, 98, '#6f8090', 11.5, 'left', 600); }
  else { const mxd = wDurMax(S.weaponId); bar(870, 58, 130, 9, st.dur / mxd, st.dur < mxd * 0.25 ? '#d94a4a' : '#c9a24a'); text(`耐久 ${Math.ceil(st.dur)} / ${mxd}`, 870, 80, '#c8d2da', 13, 'left', 700); if (st.dur <= 0) text('已损毁！需维修', 1262, 72, '#ff5a4a', 12.5, 'right', 800); text(w.kind === 'melee' ? `近战 · 背刺×2.6 · 耗体${meleeStamCost(S.weaponId)}` : '远程 · 需装填', 870, 104, '#8fa0ac', 10.5, 'left', 600); }
  // 护甲四格（头/躯/腿/包）
  for (let i = 0; i < 4; i++) { const slot = ARMOR_SLOTS[i]; const inst = S.gear[slot]; const bx = 1036 + i * 57;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(bx, 40, 53, 32, 5); ctx.fill();
    const pct = inst ? clamp(inst.dur / durMaxOf(inst), 0, 1) : 0; text(['头', '躯', '腿', '包'][i], bx + 6, 50, inst ? '#dfe8ee' : '#5a646c', 12, 'left', 800);
    const af = inst ? affixOf(inst) : null; if (af) text(AFFIXES[af].name.slice(0, 1), bx + 42, 50, '#c98cff', 11, 'center', 800);
    bar(bx + 4, 59, 45, 8, pct, pct > 0.5 ? '#5fb87a' : pct > 0.2 ? '#e8b24a' : '#d94a4a'); }
  // 负重（靠右，避开左侧武器说明文字）
  const tw = totalWeight(), cc = carryCap(), over = tw > cc;
  text(`负重 ${tw.toFixed(1)}/${cc}kg` + (over ? ' 超重·移速↓' : ''), 1262, 88, over ? '#ff9a6a' : '#b8c4ce', 12, 'right', 700);
  bar(1040, 96, 222, 8, tw / cc, over ? '#d94a4a' : '#6f9ac0');
  // 噪音等级 + 附近丧尸警觉统计
  const nr = inDistrict ? P.noiseR : 0;
  const nLabel = nr < 0.6 ? '静谧' : nr < 2 ? '安静' : nr < 4 ? '脚步' : nr < 6.5 ? '嘈杂' : '震耳';
  const nCol = nr < 2 ? '#7fd4ff' : nr < 4 ? '#e8c24a' : nr < 6.5 ? '#ff9a3a' : '#ff5a4a';
  text(`噪音 ${nr.toFixed(1)} · ${P.crouch ? '潜行' : (nr >= 4.5 ? '奔跑' : nLabel)}`, 870, 137, nCol, 12.5, 'left', 700);
  bar(870, 147, 130, 8, nr / 10, nCol);
  if (inDistrict) {
    let nPat = 0, nAlert = 0, nChase = 0;
    for (const z of zombies) { if (z.dead) continue; if (z.state === 'chase' || z.state === 'attack' || z.state === 'charge' || z.state === 'scream') nChase++; else if (z.state === 'investigate') nAlert++; else nPat++; }
    text(`丧尸 巡逻 ${nPat} · 警觉 ${nAlert} · 追击 ${nChase}`, 1262, 137, nChase > 0 ? '#ff8a7a' : nAlert > 0 ? '#ffe08a' : '#8fa0ac', 12, 'right', 700);
  } else text('安全屋 · 无威胁', 1262, 137, '#7fb89a', 12, 'right', 600);
  text(`移速 ×${nf1(speedFactor())} · 背包 ${bagUsed()}/${bagCap()} 格 · 声望 ${S.rep}（${REP_TIERS[repTier()].name}）`, 870, 170, '#8fa0ac', 11.5, 'left', 600);
  text(`护具耐久 ${Math.round(armorDurabilityPct() * 100)}%`, 1262, 170, '#8fa0ac', 11.5, 'right', 600);

  // ---------- 右侧：任务追踪（v4） ----------
  ctx.fillStyle = 'rgba(8,12,16,0.72)'; rr(856, 196, 410, 96, 10); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.16)'; rr(856, 196, 410, 96, 10); ctx.stroke();
  const activeQ = S.quests.filter(q => !q.claimed).slice(0, 3);
  text(`任务追踪 · 进行中 ${S.quests.filter(q => !q.claimed).length}${S.npcQuest ? ' · 老陈委托 1' : ''}`, 870, 215, '#ffe2b0', 13.5, 'left', 800);
  let qy = 234; const QSTEP = 17.5;
  if (S.npcQuest) { const q = S.npcQuest; const dn = q.prog >= q.need; text(`◆ 老陈：${q.title.replace('老陈的委托 · ', '')}  ${q.prog}/${q.need}` + (dn ? '  ✔ 可领取' : ''), 870, qy, dn ? '#9fe8a0' : '#ffd66a', 11.5, 'left', 700); qy += QSTEP; }
  for (const q of activeQ) { if (qy > 268) break; const dn = q.prog >= q.need; const ttl = q.title.length > 19 ? q.title.slice(0, 18) + '…' : q.title; text(`· ${ttl}  ${q.prog}/${q.need}` + (dn ? '  ✔ 可领取' : ''), 870, qy, dn ? '#9fe8a0' : '#c8d2da', 11.5, 'left', 600); qy += QSTEP; }
  if (!S.npcQuest && !activeQ.length) { text('暂无任务 → 回安全屋任务板（E 任务板 / 面板 T）接取；老陈也有委托', 870, 236, '#8fa0ac', 11.5, 'left', 600); if (inDistrict) text('当前追踪：活着回去，把东西存进储物箱。', 870, 256, '#6f8090', 11.5, 'left', 600); }
  if ((activeQ.length || S.npcQuest) && qy <= 272) text('任务进度随搜刮 / 开锁 / 击杀 / 尸潮实时推进', 870, 286, '#5f7080', 10.5, 'left', 600);

  // ---------- 左下：背包格（v4：图标化） ----------
  ctx.fillStyle = 'rgba(8,12,16,0.76)'; rr(14, H - 108, 358, 96, 10); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.18)'; rr(14, H - 108, 358, 96, 10); ctx.stroke();
  const cap = bagCap(); text(`背包 ${bagUsed()} / ${cap} 格`, 26, H - 93, '#c8d2da', 13, 'left', 700); text(`${bagWeight().toFixed(1)} kg · 储物箱 ${stashUsed()}/${stashCap()}`, 360, H - 93, '#8fa0ac', 11.5, 'right', 600);
  let ci = 0;
  for (const k of ITEM_ORDER) { let n = S.bag[k] || 0; if (n <= 0) continue; const stk = STACK[k]; while (n > 0 && ci < cap && ci < 28) { const cnt = Math.min(n, stk); n -= cnt; const c = ci % 14, r = Math.floor(ci / 14); const cx = 24 + c * 23, cy = H - 82 + r * 25;
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(cx, cy, 21, 21, 4); ctx.fill();
      drawItemIcon(k, cx + 10.5, cy + 10.5, 21);
      text(String(cnt), cx + 20.5, cy + 18, '#fff', 9, 'right', 800); ci++; } }
  for (; ci < Math.min(cap, 28); ci++) { const c = ci % 14, r = Math.floor(ci / 14); ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(24 + c * 23, H - 82 + r * 25, 21, 21, 4); ctx.fill(); }
  if (bagUsed() > cap) text('超载！', 360, H - 66, '#ff6a5a', 12, 'right', 800);

  // ---------- 右下：武器快捷栏（14 格：7×2）& 操作 ----------
  ctx.fillStyle = 'rgba(8,12,16,0.76)'; rr(W - 350, H - 128, 336, 116, 10); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.18)'; rr(W - 350, H - 128, 336, 116, 10); ctx.stroke();
  const KEY_LBL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '[', ']'];
  for (let i = 0; i < SLOTS.length; i++) { const id = SLOTS[i], ws = S.weapons[id]; const cx = W - 344 + (i % 7) * 47, cy = H - 122 + Math.floor(i / 7) * 30; const sel = S.weaponId === id; const usable = weaponUsable(id);
    ctx.fillStyle = sel ? 'rgba(255,214,106,0.92)' : ws.owned ? 'rgba(120,140,160,0.42)' : 'rgba(255,255,255,0.05)'; rr(cx, cy, 43, 26, 5); ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; rr(cx, cy, 43, 26, 5); ctx.stroke(); }
    const qc = ws.owned ? QUAL_COL[ws.lv || 1] : '#465058';
    text(KEY_LBL[i], cx + 3, cy + 8, sel ? '#3a2a08' : '#8fa0ac', 8.5, 'left', 700);
    text(WEAPONS[id].short, cx + 14, cy + 18, sel ? '#1a1408' : ws.owned ? (usable ? qc : '#7a848c') : '#465058', 13, 'center', 800);
    if (ws.owned && (ws.lv || 1) > 1) text('★' + ws.lv, cx + 40, cy + 9, sel ? '#3a2a08' : qc, 8, 'right', 800);
    if (ws.owned && ws.affix) { ctx.fillStyle = sel ? '#3a2a08' : '#cfd8e0'; circle(cx + 39, cy + 19, 2.2); ctx.fill(); } }
  text('左键 攻击 · R 装弹 · Q/空格 推击 · W 跳', W - 344, H - 53.5, '#a8b6c2', 10, 'left', 600);
  text('S 蹲伏潜行 · Shift 奔跑 · C 人物 · Y 天赋 · G 用药', W - 344, H - 41.5, '#8f9eac', 10, 'left', 600);
  text('E 交互/搜刮 · F 进食 · T 跳过对话 · Esc 关面板', W - 344, H - 29.5, '#8f9eac', 10, 'left', 600);
  text('1~9 0 - = [ ] / 滚轮 切枪 · ★品级 ●词缀', W - 344, H - 17.5, '#7f909e', 10, 'left', 600);
}

// ============================== 渲染：开锁小游戏 ==============================
function drawLockGame() {
  const lk = LOCK; ctx.fillStyle = 'rgba(2,5,8,0.74)'; ctx.fillRect(0, 0, W, H);
  const px = 250, py = 140, pw = 780, ph = 450;
  ctx.fillStyle = 'rgba(16,22,28,0.97)'; rr(px, py, pw, ph, 14); ctx.fill(); ctx.strokeStyle = lk.flash > 0 ? `rgba(255,90,80,${clamp(lk.flash / 0.35, 0, 1)})` : 'rgba(255,214,106,0.45)'; ctx.lineWidth = lk.flash > 0 ? 5 : 2; rr(px, py, pw, ph, 14); ctx.stroke();
  text(`开锁 · ${lk.node.name}`, px + 30, py + 38, '#ffe2b0', 24, 'left', 800);
  text(`${LOCK_NAMES[lk.L]}（Lv.${lk.L}） · 工具：${lk.tool.name} · 有效开锁等级 ${lk.eff}（开锁 Lv.${skillLv('lockpick')} ${lk.tool.skillBonus >= 0 ? '+' : ''}${lk.tool.skillBonus}） · 需成功 ${lk.need} 次`, px + 30, py + 74, '#b8c4ce', 15, 'left', 600);
  // 锁芯
  const cx = px + pw - 78, cy = py + 60; ctx.fillStyle = '#2a333c'; circle(cx, cy, 30); ctx.fill(); ctx.strokeStyle = lk.tool.color; ctx.lineWidth = 5; circle(cx, cy, 30); ctx.stroke(); ctx.fillStyle = '#0a0e12'; circle(cx, cy, 9); ctx.fill(); ctx.fillRect(cx - 3, cy, 6, 17);
  // 轨道
  const bx = px + 60, bw = pw - 120, by = py + 190, bh = 56;
  ctx.fillStyle = '#0c1217'; rr(bx, by, bw, bh, 10); ctx.fill();
  const zx = bx + (lk.zoneX - lk.zoneW / 2) * bw, zw = Math.max(6, lk.zoneW * bw);
  const zg = ctx.createLinearGradient(zx, 0, zx + zw, 0); zg.addColorStop(0, 'rgba(80,220,130,0.28)'); zg.addColorStop(0.5, 'rgba(120,255,160,0.5)'); zg.addColorStop(1, 'rgba(80,220,130,0.28)');
  ctx.fillStyle = zg; rr(zx, by + 4, zw, bh - 8, 6); ctx.fill(); ctx.strokeStyle = '#5fe08a'; ctx.lineWidth = 2; rr(zx, by + 4, zw, bh - 8, 6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 1; i < 10; i++) ctx.fillRect(bx + bw * i / 10, by + 4, 2, bh - 8);
  // 指针
  const pxp = bx + lk.ptr * bw;
  ctx.fillStyle = lk.done && lk.jammed ? '#ff5a4a' : '#ffd66a'; ctx.fillRect(pxp - 3, by - 12, 6, bh + 24);
  ctx.beginPath(); ctx.moveTo(pxp - 12, by - 12); ctx.lineTo(pxp + 12, by - 12); ctx.lineTo(pxp, by + 4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(pxp - 12, by + bh + 12); ctx.lineTo(pxp + 12, by + bh + 12); ctx.lineTo(pxp, by + bh - 4); ctx.closePath(); ctx.fill();
  // 进度
  text(`进度 ${lk.stage} / ${lk.need}`, px + 60, by + bh + 48, '#dfe8ee', 18, 'left', 800);
  for (let i = 0; i < lk.need; i++) { ctx.fillStyle = i < lk.stage ? '#5fe08a' : 'rgba(255,255,255,0.14)'; circle(px + 210 + i * 32, by + bh + 48, 11); ctx.fill(); if (i < lk.stage) text('✓', px + 210 + i * 32, by + bh + 48, '#062014', 13, 'center', 900); }
  text(`绿区宽 ${Math.round(lk.zoneW * 100)}% · 指针速度 ${nf1(lk.speed)} · 已失误 ${lk.fails} 次`, px + pw - 60, by + bh + 48, '#8fa0ac', 13, 'right', 600);
  text(lk.msg, px + pw / 2, by + bh + 94, lk.flash > 0 ? '#ff8a7a' : '#ffd66a', 17, 'center', 700);
  const alive = zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0);
  text(`门外丧尸：${alive} 只 · 威胁值 ${Math.round(TH.v)} · 失败会增加噪音与威胁，可能卡锁 / 触发警铃 / 引来小股尸潮`, px + pw / 2, by + bh + 126, alive > 0 ? '#ff9a7a' : '#8fa0ac', 13.5, 'center', 600);
  text('[空格] 在绿区内推进　　[Esc / Q] 放弃开锁', px + pw / 2, py + ph - 24, '#c8d2da', 15, 'center', 700);
}