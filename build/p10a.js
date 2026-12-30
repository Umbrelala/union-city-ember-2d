// =====================================================================================
//  v6 渲染层（p10a）：数字格式 / 相机 / 主循环 / 主题配色 / 安全屋分层场景
//  说明：本文件只重写「绘制与镜头」——所有玩法逻辑、数值、存档结构保持不变。
//  同作用域内后声明的 function 会覆盖同名的旧实现（drawSafehouse / drawDistrict / render / frame ...）。
// =====================================================================================

// ---------- 数值格式：所有小数统一保留 1 位（避免 6.9750000000000005 这类浮点尾巴） ----------
function nf1(v) { const n = Number(v); if (!isFinite(n)) return '0.0'; return (Math.round(n * 10) / 10).toFixed(1); }
function nf2(v) { const n = Number(v); if (!isFinite(n)) return '0.00'; return (Math.round(n * 100) / 100).toFixed(2); }

// ---------- 相机（v6）：死区 + 平滑跟随 + 后坐力回踢 + 受击顿感 ----------
const V6C = { cam: 0, scene: '', kickX: 0, kickY: 0, shakeScale: 0.34, focus: 0, dustT: 0 };

function v6CamReset() { V6C.scene = ''; V6C.kickX = 0; V6C.kickY = 0; }

function v6Camera(dt) {
  const sc = SCENES[S.sceneId]; if (!sc) return;
  const maxCam = Math.max(0, sc.length * PPM - W);
  const px = P.x * PPM;
  if (V6C.scene !== S.sceneId || Math.abs((px - camX) - W * 0.42) > W * 0.72) {
    // 换场景 / 传送（入睡、死亡醒来、读档）→ 直接吸附
    V6C.scene = S.sceneId; V6C.cam = clamp(px - W * 0.42, 0, maxCam);
  }
  const anchor = W * 0.40;                 // 玩家在屏幕上的理想横向位置
  const DEAD = 72;                         // 死区半宽：玩家在 [anchor±72] 内相机不追
  const off = px - V6C.cam;
  let want = V6C.cam;
  if (off > anchor + DEAD) want = px - anchor - DEAD;
  else if (off < anchor - DEAD) want = px - anchor + DEAD;
  // 前瞻：朝向 + 鼠标偏移（轻量，不破坏死区手感）
  const look = clamp(playerFacing() * (P.sprint ? 46 : 26) + (mouse.x - W / 2) * 0.06, -64, 64);
  want = clamp(want + look, 0, maxCam);
  V6C.cam = lerp(V6C.cam, want, 1 - Math.pow(0.0035, dt));
  camX = clamp(V6C.cam, 0, maxCam);
  // 后坐力回弹（只作用于世界层，不晃 UI）
  V6C.kickX = lerp(V6C.kickX, 0, clamp(dt * 13, 0, 1));
  V6C.kickY = lerp(V6C.kickY, 0, clamp(dt * 12, 0, 1));
  // 受击 / 爆头时的轻微镜头缩放闪动
  V6C.focus = lerp(V6C.focus, 0, clamp(dt * 4.5, 0, 1));
}

// 开火钩子（p3 gunAttack 调用）：相机后坐力 + 准星扩散
function v6OnShot(id) {
  const r = (typeof recoilOf === 'function' ? recoilOf(id) : 0.1);
  const dir = playerFacing() > 0 ? -1 : 1;            // 镜头被“顶”向射手背后
  V6C.kickX += dir * (2.2 + r * 26);
  V6C.kickY -= 0.8 + r * 7;
  V6C.focus = Math.min(1, V6C.focus + 0.25 + r * 0.5);
  V6C.spreadKick = Math.min(26, (V6C.spreadKick || 0) + 8 + r * 38);
}

// ---------- 主循环（v6） ----------
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts / 1000; const dt = clamp(now - lastTime, 0, 0.05) || 0; lastTime = now; gameT += dt;
  if (TOAST.t > 0) TOAST.t -= dt;
  try {
    update(dt); v5Tick(dt); if (typeof v19PostUpdate === 'function') v19PostUpdate(dt);
    if (S.phase === 'playing' || S.phase === 'victory') v6Camera(dt);
    handleGlobalKeys(); render(); v5PostRender();
  } catch (err) { console.error('[UC]', err); }
  justPressed.clear();
}

// ---------- 渲染入口（v6） ----------
function render() {
  hot = [];
  if (typeof v15PoolTick === 'function') v15PoolTick();   // v10：工坊面板材料池（背包+储物箱共享）
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  if (S.phase === 'title') { drawTitleBg(); drawTitle(); drawToast(); return; }
  const shA = Math.min(6.5, shake * V6C.shakeScale);
  ctx.save();
  if (shA > 0.25) ctx.translate(rand(-shA, shA), rand(-shA * 0.45, shA * 0.45));
  if (Math.abs(V6C.kickX) + Math.abs(V6C.kickY) > 0.15) ctx.translate(V6C.kickX, V6C.kickY);
  if (S.sceneId === 'safehouse' || !world) drawSafehouse(); else drawDistrict();
  ctx.restore();
  if (typeof v11WorldOverlay === 'function') v11WorldOverlay();   // v11：车窗天气/柔光/街区薄雾/路灯光晕/飘尘（缓存精灵，轻量）
  // 拾取小弹窗在震屏变换之外（热区严格对齐鼠标）
  if (!S.panel && !LOCK && LOOTPOP && world && S.sceneId !== 'safehouse') drawLootPop();
  drawHurtVignette();
  if (S.phase === 'playing' || S.phase === 'victory') drawHUD();
  if (S.phase === 'playing') {
    if (LOCK) drawLockGame();
    else if (S.panel) drawPanel();
    if (DLG && !S.panel && !LOCK) drawStoryDialog();
  } else if (S.phase === 'dead') { ctx.fillStyle = 'rgba(20,4,4,0.4)'; ctx.fillRect(0, 0, W, H); }
  if (S.phase === 'dead' || S.phase === 'victory') drawResult();
  drawToast();
  if (typeof v8PostRender === 'function') v8PostRender();   // v8：时钟/天气/Buff 胶囊 + 路障确认卡片
  if (typeof v9PostRender === 'function') v9PostRender();   // v9：升级横幅 + 经验/连杀计时
  if (typeof v14PostRender === 'function') v14PostRender(); // v10：生命垂危医疗提示
  if (typeof v11PostRender === 'function') v11PostRender(); // v11：耐久提示 / 阅读进度 / 天赋点提示
  if (typeof v12PostRender === 'function') v12PostRender(); // v12：切换动作计时 / 下一把武器提示 / 晋升横幅
  if (typeof v13PostRender === 'function') v13PostRender(); // v13：满格拾取紧凑选择 / 里程碑·洗点横幅
  if (typeof v17PostRender === 'function') v17PostRender(); // v17：非临危医疗道具确认卡片（最上层）
  if (typeof v18PostRender === 'function') v18PostRender(); // v18：满包提醒小卡（不暗屏）+ 手持物品提示
}

// ---------- 主题配色（每个街区明显区分色调与布景） ----------
const V6_THEME = {
  safehouse: { sky: ['#070c12', '#0d1822', '#16242e', '#3a4a52'], haze: '255,180,110', far: '#0b1219', near: '#101a22', wall: ['#1a252d', '#1c2830'], trim: '#3d4d58', road: ['#1d252b', '#0a0e12'], plank: ['#2a2f33', '#14181c'], lamp: '255,196,120', amb: '16,24,32', fg: '#05080b' },
  market: { sky: ['#060c15', '#0d1b29', '#1c2b35', '#a3653a'], haze: '255,150,72', far: '#0a131c', near: '#111c26', wall: ['#2a3136', '#33302a', '#243034', '#2f2a24'], trim: '#8a4a2c', road: ['#1b2026', '#0a0c0f'], lamp: '255,198,120', amb: '18,24,30', fg: '#04070a' },
  hardware: { sky: ['#0d0906', '#1c130c', '#2c1f15', '#b06b30'], haze: '255,140,64', far: '#140e0a', near: '#1e1610', wall: ['#33261c', '#2a221c', '#3a2c22', '#241f1b'], trim: '#b0642a', road: ['#221c17', '#0c0a08'], lamp: '255,176,104', amb: '28,20,14', fg: '#070503' },
  police: { sky: ['#03080f', '#0a1524', '#122238', '#3c74b8'], haze: '96,150,230', far: '#081120', near: '#0e1a2c', wall: ['#1a2430', '#1f2c3a', '#17222e', '#243244'], trim: '#2a4a7a', road: ['#171d26', '#080a0e'], lamp: '150,200,255', amb: '14,22,36', fg: '#03060c' },
  hospital: { sky: ['#030f0d', '#0a1f1b', '#112c27', '#3c9478'], haze: '96,200,164', far: '#081613', near: '#0d201d', wall: ['#1a2b27', '#1f322d', '#16241f', '#243833'], trim: '#2e7a66', road: ['#161f1e', '#080c0b'], lamp: '170,255,224', amb: '12,26,22', fg: '#030807' },
  checkpoint: { sky: ['#0f0708', '#1f0d11', '#33151a', '#b8423a'], haze: '255,96,72', far: '#160b0c', near: '#1f1012', wall: ['#28201c', '#2e251e', '#1d211a', '#33271e'], trim: '#8a3a2c', road: ['#1e1818', '#090707'], lamp: '255,150,116', amb: '30,14,14', fg: '#060303' },
  interior: { sky: ['#080a0c', '#101214', '#181614', '#221e1a'], haze: '255,200,140', far: '#090b0d', near: '#111417', wall: ['#1d1f22', '#252220', '#1a1c1e'], trim: '#5a4a36', road: ['#2a2622', '#12100e'], lamp: '220,232,244', amb: '18,18,20', fg: '#050607' }
};
function v6Theme(sc) {
  if (!sc) return V6_THEME.market;
  if (sc.id === 'safehouse') return V6_THEME.safehouse;
  if (sc.interior) {
    const p = V5_PARENT && V5_PARENT[sc.id]; const base = V6_THEME[p] || V6_THEME.market;
    return Object.assign({}, V6_THEME.interior, { lamp: base.lamp, haze: base.haze });
  }
  return V6_THEME[sc.id] || V6_THEME.market;
}

// ---------- 小工具 ----------
function v6Seed(seed) { return mulberry32(hashSeed(seed)); }
function hashSeed(s) { return hashStr(String(s)); }
function v6Poly(pts, fill, stroke, lw) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
}
function v6Ell(x, y, rx, ry, fill, stroke, lw) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); } }
function v6Grad(x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [p, c] of stops) g.addColorStop(p, c); return g; }
function v6Glow(x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

// 可交互物：微弱发光轮廓 + “E”提示徽记
function v6InteractHint(x, y, near, bob) {
  // x,y：发光中心屏幕坐标；near=当前被提示
  const r = near ? 58 : 44;
  v6Glow(x, y, r * 2.2, '255,214,106', near ? 0.22 + 0.06 * Math.sin(gameT * 5) : 0.10);
  if (!near) return;
  // 提示图标：向上的小三角 + E 键胶囊
  const yy = y - bob + Math.sin(gameT * 4) * 3;
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,18,0.86)'; rr(x - 13, yy - 30, 26, 22, 6); ctx.fill();
  ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 1.6; rr(x - 13, yy - 30, 26, 22, 6); ctx.stroke();
  text('E', x, yy - 19, '#ffe2a8', 14, 'center', 900);
  ctx.fillStyle = '#ffd66a'; ctx.beginPath(); ctx.moveTo(x - 6, yy - 5); ctx.lineTo(x + 6, yy - 5); ctx.lineTo(x, yy + 3); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// =====================================================================================
//  安全屋（v6）：夜色窗景 / 砖墙与管线 / 木地板 / 设施 / 前景暖尘
// =====================================================================================
function drawSafehouse() {
  const th = V6_THEME.safehouse;
  const len = SCENES.safehouse.length * PPM;
  // ---- L0：窗外夜色（视差 0.35）----
  const sg = v6Grad(0, 0, 0, GY, [[0, th.sky[0]], [0.55, th.sky[1]], [1, th.sky[2]]]);
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, GY);
  { // 远处楼群剪影 + 月亮（视差）
    const par = 0.35;
    v6Glow(W * 0.24, 150, 300, th.haze, 0.10);
    v6Ell(W * 0.2, 118, 30, 30, '#d8dee6'); v6Ell(W * 0.2 - 11, 110, 27, 27, th.sky[1]);
    const rng = v6Seed('safe-far');
    for (let i = 0; i < 16; i++) {
      const wx = i * 170 - camX * par * 0.6 - 200; const h = 90 + rng() * 150, w = 60 + rng() * 70;
      const sx = ((wx % (W + 600)) + (W + 600)) % (W + 600) - 300;
      ctx.fillStyle = 'rgba(8,14,20,0.85)'; ctx.fillRect(sx, GY - 140 - h, w, h + 140);
      for (let k = 0; k < 4; k++) if (rng() < 0.4) { ctx.fillStyle = rng() < 0.5 ? 'rgba(255,196,110,0.35)' : 'rgba(140,180,220,0.22)'; ctx.fillRect(sx + 8 + rng() * (w - 20), GY - 120 - h + rng() * h, 6, 9); }
    }
  }
  // ---- L1：后墙（世界锚定，视差 1）----
  const wg = v6Grad(0, 0, 0, GY, [[0, '#0b1116'], [0.55, '#141d24'], [1, '#1c2830']]);
  ctx.fillStyle = wg; ctx.fillRect(0, 0, W, GY);
  // 砖纹
  ctx.strokeStyle = 'rgba(0,0,0,0.26)'; ctx.lineWidth = 1;
  let row = 0;
  for (let y = GY - 6; y > -40; y -= 34, row++) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    const shift = (row % 2) * 32; const startWx = Math.floor((camX - shift) / 64) * 64 + shift;
    ctx.beginPath(); for (let wx = startWx; wx < camX + W + 64; wx += 64) { const sx = wx - camX; ctx.moveTo(sx, y); ctx.lineTo(sx, y - 34); } ctx.stroke();
  }
  // 墙面斑驳污渍（世界锚定）
  for (let i = 0; i < 22; i++) {
    const rng = v6Seed('safe-stain' + i); const wx = rng() * 18; const sx = wx * PPM - camX;
    if (sx < -140 || sx > W + 140) continue;
    const wy = GY - 40 - rng() * 330, rw = 26 + rng() * 70, rh = 18 + rng() * 50;
    ctx.fillStyle = `rgba(0,0,0,${0.10 + rng() * 0.12})`; ctx.beginPath(); ctx.ellipse(sx, wy, rw, rh, rng(), 0, Math.PI * 2); ctx.fill();
  }
  // 顶部管线 + 吊线
  ctx.fillStyle = '#0d1318'; ctx.fillRect(0, 46, W, 10); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 46, W, 2);
  for (let wx = Math.floor(camX / 220) * 220 - 220; wx < camX + W + 220; wx += 220) { const sx = wx - camX; ctx.fillStyle = '#18222a'; ctx.fillRect(sx, 42, 14, 18); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(sx + 12, 46, 3, 10); }
  // 左侧窗户（月光）
  { const sx = 1.55 * PPM - camX, wy = GY - 3.6 * PPM, ww = 1.5 * PPM, wh = 1.5 * PPM;
    if (sx > -240 && sx < W + 60) {
      ctx.fillStyle = '#26323b'; rr(sx - 12, wy - 12, ww + 24, wh + 24, 4); ctx.fill();
      ctx.fillStyle = '#0a1522'; rr(sx, wy, ww, wh, 2); ctx.fill();
      // 窗外远景：月亮 + 楼影
      v6Glow(sx + ww * 0.72, wy + wh * 0.26, 90, '190,220,255', 0.28);
      v6Ell(sx + ww * 0.72, wy + wh * 0.26, 15, 15, '#cfdbe8');
      ctx.fillStyle = 'rgba(16,24,34,0.9)'; for (let k = 0; k < 4; k++) ctx.fillRect(sx + 6 + k * 30, wy + wh - 36 - k % 2 * 16, 24, 40 + k % 2 * 16);
      ctx.fillStyle = `rgba(255,120,50,${0.10 + 0.05 * Math.sin(gameT * 3)})`; ctx.fillRect(sx, wy + wh - 30, ww, 30);
      ctx.fillStyle = '#26323b'; ctx.fillRect(sx + ww / 2 - 4, wy, 8, wh); ctx.fillRect(sx, wy + wh / 2 - 4, ww, 8);
      // 月光斜射进来
      ctx.fillStyle = 'rgba(150,190,255,0.07)'; ctx.beginPath(); ctx.moveTo(sx, wy + 14); ctx.lineTo(sx + ww, wy + 14); ctx.lineTo(sx + ww + 200, GY + 40); ctx.lineTo(sx + 90, GY + 40); ctx.closePath(); ctx.fill();
    } }
  // 吊灯（暖光）
  { const sx = 8.3 * PPM - camX;
    if (sx > -360 && sx < W + 360) {
      ctx.strokeStyle = '#0c1217'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, 104); ctx.stroke();
      v6Poly([[sx - 38, 140], [sx + 38, 140], [sx + 20, 104], [sx - 20, 104]], '#2f2a22', '#0c1014', 2);
      v6Poly([[sx - 30, 140], [sx + 30, 140], [sx + 16, 118], [sx - 16, 118]], '#4a3c2a');
      v6Glow(sx, 150, 330, th.lamp, 0.26);
      v6Ell(sx, 143, 10, 9, '#ffe9bc');
      ctx.fillStyle = 'rgba(255,200,120,0.06)'; ctx.beginPath(); ctx.moveTo(sx - 36, 142); ctx.lineTo(sx + 36, 142); ctx.lineTo(sx + 190, GY + 30); ctx.lineTo(sx - 190, GY + 30); ctx.closePath(); ctx.fill();
    } }
  // 墙上地图
  { const sx = 11.9 * PPM - camX;
    if (sx > -160 && sx < W + 160) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(sx - 62, GY - 3.62 * PPM + 4, 124, 84, 3); ctx.fill();
      ctx.fillStyle = '#c9c1a2'; rr(sx - 64, GY - 3.64 * PPM, 124, 82, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(110,90,50,0.5)'; ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx - 60, GY - 3.64 * PPM + k * 20); ctx.lineTo(sx + 56, GY - 3.64 * PPM + k * 20); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(140,40,30,0.8)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(sx - 50, GY - 3.64 * PPM + 62); ctx.lineTo(sx - 22, GY - 3.64 * PPM + 30); ctx.lineTo(sx + 8, GY - 3.64 * PPM + 44); ctx.lineTo(sx + 40, GY - 3.64 * PPM + 18); ctx.stroke();
      ctx.fillStyle = 'rgba(140,40,30,0.9)'; circle(sx + 40, GY - 3.64 * PPM + 18, 4); ctx.fill();
      text('联合城', sx - 54, GY - 3.64 * PPM + 12, 'rgba(60,50,30,0.85)', 11, 'left', 800);
    } }
  // 粉笔字备忘
  { const sx = 14.2 * PPM - camX;
    if (sx > -140 && sx < W + 140) { text('不要开灯', sx, GY - 3.3 * PPM, 'rgba(230,226,210,0.28)', 17, 'left', 800); text('—— 天黑请噤声', sx + 4, GY - 3.3 * PPM + 22, 'rgba(230,226,210,0.2)', 12, 'left', 600); } }
  // ---- L2：地板 ----
  const fg = v6Grad(0, GY, 0, H, [[0, th.road[0]], [0.5, '#12161a'], [1, th.road[1]]]);
  ctx.fillStyle = fg; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = '#33404a'; ctx.fillRect(0, GY - 3, W, 5); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, GY - 3, W, 1.5);
  // 木地板缝（透视）
  ctx.strokeStyle = 'rgba(0,0,0,0.36)'; ctx.lineWidth = 2;
  { const step = 56; const p0 = Math.floor(camX / step) * step; for (let wx = p0; wx < camX + W + step; wx += step) { const sx = wx - camX; ctx.beginPath(); ctx.moveTo(sx, GY + 2); ctx.lineTo(sx - 18, H); ctx.stroke(); } }
  ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1; for (let k = 1; k < 5; k++) { const yy = GY + k * 26; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
  // 地毯（世界锚定）
  { const rx = 6.2 * PPM - camX; if (rx > -300 && rx < W + 300) { ctx.fillStyle = 'rgba(96,44,36,0.55)'; rr(rx, GY + 22, 300, 58, 10); ctx.fill(); ctx.strokeStyle = 'rgba(220,190,140,0.25)'; ctx.lineWidth = 2; rr(rx + 8, GY + 28, 284, 46, 8); ctx.stroke(); } }
  // ---- L3：设施 ----
  for (const st of safeStations()) drawStation(st);
  drawSafehouseDoor();
  if (typeof v9SafehouseLight === 'function') v9SafehouseLight();   // v9：昼夜窗光 / 灯泡色温 / 台灯暖晕
  // ---- L4：角色 / 特效 / 天气 ----
  drawPlayer();
  drawWorldFX();
  drawWeather();
  // ---- L5：前景暖尘 + 暗角 ----
  v6Dust(th, 26, true);
  v6Vignette(0.42);
  drawPrompt();
}

// 前景飘尘（暖色 / 冷色微尘）
function v6Dust(th, n, warm) {
  for (let i = 0; i < n; i++) {
    const sp = 8 + (i % 5) * 5; const x = ((i * 173 + 40 + Math.sin(gameT * 0.4 + i) * 30 - gameT * sp) % (W + 80) + W + 80) % (W + 80) - 40;
    const y = ((i * 97 + 30 + gameT * (6 + (i % 4) * 4) + Math.sin(gameT * 0.8 + i * 1.7) * 22) % (H - 120)) + 20;
    ctx.fillStyle = warm ? (i % 3 === 0 ? 'rgba(255,196,130,0.16)' : 'rgba(200,210,220,0.09)') : (i % 3 === 0 ? 'rgba(220,230,240,0.14)' : 'rgba(160,180,200,0.08)');
    ctx.fillRect(x, y, i % 3 === 0 ? 2.5 : 1.8, i % 3 === 0 ? 2.5 : 1.8);
  }
}
function v6Vignette(a) {
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.46, W / 2, H / 2, H * 0.98); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}