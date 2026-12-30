// =====================================================================================
//  v10 性能层（p14a）：静态场景条带缓存（离屏 Canvas） / 渐变·光晕·暗角缓存
//                   / 粒子·弹壳·血迹·尸体·飘字·掉落物上限 / 远景丧尸 AI 降频
//  只改渲染与更新节奏，不改任何玩法数值、存档字段与外观大风格。
// =====================================================================================
const V14 = { bakes: 0, key: '', hits: 0, miss: 0, fails: {}, lastBakeMs: 0, dpr: 1, prof: false, t: {}, n: 0 };
const V14_CACHE = { key: '', data: null };
let V14_BAKING = false;

// ---------------- 1) 渐变对象记忆化（避免每帧 createLinearGradient） ----------------
const V14_GRAD = new Map();
function v6Grad(x0, y0, x1, y1, stops) {
  if (V14_BAKING) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  let k = ''; for (const s of stops) k += s[0] + ':' + s[1] + '|';
  const key = x0 + ',' + y0 + ',' + x1 + ',' + y1 + ',' + k;
  let g = V14_GRAD.get(key); if (g) return g;
  if (V14_GRAD.size > 700) V14_GRAD.clear();
  g = ctx.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); V14_GRAD.set(key, g); return g;
}

// ---------------- 2) 光晕精灵缓存（替代每帧 createRadialGradient） ----------------
const V14_GLOW = new Map();
function v14GlowSprite(col) {
  let c = V14_GLOW.get(col); if (c) return c;
  if (V14_GLOW.size > 60) V14_GLOW.clear();
  c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, `rgba(${col},1)`); rg.addColorStop(0.35, `rgba(${col},0.62)`); rg.addColorStop(0.7, `rgba(${col},0.2)`); rg.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128); V14_GLOW.set(col, c); return c;
}
function v6Glow(x, y, r, col, a) {
  if (!(a > 0.004) || !(r > 0)) return;
  if (x + r < -40 || x - r > W + 40 || y + r < -40 || y - r > H + 40) return;   // 视锥剔除
  const sp = v14GlowSprite(String(col));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 1.08);
  ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); ctx.restore();
}

// ---------------- 3) 暗角 / 受伤 / 感染 / 流血 / 垂危 边缘精灵缓存 ----------------
const V14_VIG = new Map();
function v6Vignette(a) {
  if (V14_BAKING || !(a > 0.004)) return;
  const q = Math.round(a * 40) / 40; if (q <= 0.001) return;
  let c = V14_VIG.get(q);
  if (!c) {
    // v10：整屏 1:1 烘焙（旧实现 1/2 尺寸放大 2 倍 + 每帧径向渐变；软件光栅下缩放重采样 & 渐变重建都很贵）
    c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); const vg = g.createRadialGradient(W / 2, H / 2, H * 0.46, W / 2, H / 2, H * 0.98);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${q})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H); V14_VIG.set(q, c);
  }
  ctx.drawImage(c, 0, 0);
}
const V14_EDGE = new Map();
function v14EdgeSprite(col) {
  let c = V14_EDGE.get(col); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); const rg = g.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.99);
  rg.addColorStop(0, `rgba(${col},0)`); rg.addColorStop(0.6, `rgba(${col},0.28)`); rg.addColorStop(1, `rgba(${col},0.95)`);
  g.fillStyle = rg; g.fillRect(0, 0, W, H); V14_EDGE.set(col, c); return c;
}
// 以整数倍透明度（0..8 → globalAlpha=gi/8）绘制整屏精灵：1:1 整数对齐 = 软件光栅快路径
function v14Edge(col, a) {
  if (!(a > 0.004) || V14_BAKING) return;
  const gi = Math.max(1, Math.min(8, Math.round(a * 8)));
  ctx.save(); ctx.globalAlpha = gi / 8; ctx.drawImage(v14EdgeSprite(col), 0, 0); ctx.restore();
}
function drawHurtVignette() {
  if (hurtFlash > 0) v14Edge('210,24,24', clamp(hurtFlash / 0.55, 0, 1) * 0.6);
  if (S.phase === 'playing' && S.infection >= 60) { const stage2 = S.infection >= 100; v14Edge('110,210,70', (stage2 ? 0.20 : 0.09) + (stage2 ? 0.09 : 0.04) * Math.sin(gameT * (stage2 ? 5 : 2.5))); }
  if (S.phase === 'playing' && S.bleed > 0) v14Edge('180,20,20', 0.06 * S.bleed + 0.04 * S.bleed * Math.sin(gameT * 4));
  // v10：生命垂危（<30%）暗红脉冲，四边暗红提示
  if (S.phase === 'playing' && !P.dead && S.hp < maxHp() * 0.3) v14Edge('196,18,18', 0.15 + 0.13 * Math.abs(Math.sin(gameT * 3.4)));
}

// 昼夜染色整屏精灵（原 v8TimeTint 每帧 createLinearGradient + 全屏填充 ≈ 2.2ms → 1:1 贴图 0.12ms）
const V14_TINT = new Map();
const V14_TINT_DEF = {
  out_day: [[0, 'rgba(255,232,180,0.10)'], [0.55, 'rgba(255,228,180,0.045)'], [1, 'rgba(255,226,180,0)']],
  out_dusk: [[0, 'rgba(255,120,60,0.16)'], [0.6, 'rgba(255,100,50,0.07)'], [1, 'rgba(120,50,40,0.06)']],
  out_dawn: [[0, 'rgba(255,170,120,0.11)'], [0.6, 'rgba(180,120,110,0.05)'], [1, 'rgba(60,40,60,0.04)']],
  out_night: [[0, 'rgba(8,14,42,0.34)'], [0.55, 'rgba(6,10,30,0.22)'], [1, 'rgba(3,6,20,0.12)']],
  in_night: [[0, 'rgba(8,12,30,0.16)'], [1, 'rgba(8,12,30,0.16)']],
  in_dusk: [[0, 'rgba(255,110,60,0.05)'], [1, 'rgba(255,110,60,0.05)']],
};
function v14TintSprite(indoor, phId) {
  const key = (indoor ? 'in_' : 'out_') + phId; const df = V14_TINT_DEF[key]; if (!df) return null;
  let c = V14_TINT.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); for (const [p, col] of df) gr.addColorStop(p, col); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  V14_TINT.set(key, c); return c;
}

// ---------------- 4) 静态背景条带烘焙 ----------------
// 关键：W/H 为 const，不改写它——按「每屏一段 k*W」重复调用原静态绘制函数并在离屏 ctx 上 translate(k*W,0)：
//   · 世界锚定层（p=1）：camX = k*W  → 每一段都精确对齐世界坐标，无接缝；
//   · 视差层（p<1）：camX = k*W/p → 在“视差层自身坐标系”里对齐，之后按 camX*p 位移贴图，保留视差滚动。
function v14BakeStrip(p, drawFn) {
  const sc = SCENES[S.sceneId]; const maxCam = Math.max(0, sc.length * PPM - W);
  const pe = p > 0 ? p : 1;   // p=0 仅用于屏幕固定层（sky/fog），条带只覆盖一屏
  const sw = Math.ceil(W + maxCam * pe + 4);
  const cvs = document.createElement('canvas'); cvs.width = Math.ceil(sw * dpr); cvs.height = Math.ceil(H * dpr);
  const g = cvs.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const savedCtx = ctx, savedCam = camX, savedPrompt = promptInfo; const savedMouse = { x: mouse.x, y: mouse.y };
  const t0 = performance.now();
  ctx = g; V14_BAKING = true; promptInfo = null; mouse.x = -9999; mouse.y = -9999;
  for (let k = 0; k * W < sw; k++) {
    camX = p > 0 ? (k * W) / p : k * W;
    // 裁剪到本段 [k*W, (k+1)*W]：相邻段的“视锥外余量”重绘（如上一段的楼房）不会盖住本段已画好的道具；
    // 跨段物体由左右两段各画一半，确定性绘制保证无缝拼接
    g.save(); g.beginPath(); g.rect(k * W, 0, W + 2, H); g.clip(); g.translate(k * W, 0);
    try { drawFn(); } catch (e) { V14.fails[S.sceneId] = String(e && e.message || e); }
    g.restore();
  }
  ctx = savedCtx; camX = savedCam; promptInfo = savedPrompt; mouse.x = savedMouse.x; mouse.y = savedMouse.y; V14_BAKING = false;
  V14.bakes++; V14.lastBakeMs = Math.round((performance.now() - t0) * 10) / 10;
  return { cv: cvs, w: sw, p };
}
function v14Sig() {
  let sig = '';
  if (world) { for (const n of world.nodes) sig += n.opened ? '1' : '0'; sig += '|'; for (const f of world.fixtures) sig += (f.built ? 'b' : f.broken ? 'x' : f.used ? 'u' : '.') + (f.state ? String(f.state)[0] : '.'); sig += '|' + (world.exitX || 0); }
  return sig;
}
function v14CacheKey() {
  const ph = (typeof v8DayPhase === 'function') ? v8DayPhase().id : 'day';
  const wx = (S.weather || 'clear');
  return S.sceneId + '|' + W + 'x' + H + '|' + dpr + '|' + ph + '|' + wx + '|' + v14Sig();
}
function v14BuildCache() {
  const sc = SCENES[S.sceneId], th = v6Theme(sc);
  const D = { interior: !!sc.interior };
  if (!sc.interior) {
    D.sky = (() => { const c = document.createElement('canvas'); c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); const sc0 = ctx, cm = camX; ctx = g; V14_BAKING = true; camX = 0; try { v6Sky(th, sc); } catch (e) { V14.fails[S.sceneId] = String(e); } ctx = sc0; camX = cm; V14_BAKING = false; return { cv: c, w: W, p: 0 }; })();
    D.sk0 = v14BakeStrip(0.07, () => v6Skyline(th, 0.07, 0));
    D.sk1 = v14BakeStrip(0.16, () => v6Skyline(th, 0.16, 1));
    D.fog = (() => { const c = document.createElement('canvas'); c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); const sc0 = ctx; ctx = g; V14_BAKING = true; try { v6FogBand(GY - 260, 220, th.haze, 0.08); } catch (e) { } ctx = sc0; V14_BAKING = false; return { cv: c, w: W, p: 0 }; })();
    D.sk2 = v14BakeStrip(0.30, () => v6Skyline(th, 0.30, 2));
    D.mid = v14BakeStrip(0.52, () => v6MidRuins(sc, th));
    D.world = v14BakeStrip(1, () => {
      v6Facades(sc, th); v6Ground(sc, th); v6StreetStatic(sc, th); v6ExitDoor(sc);
      for (const n of world.nodes) if (n.kind === 'shutter' || n.kind === 'shelf' || n.kind === 'cooler' || n.kind === 'armory' || n.kind === 'locker') drawNode(n);
      for (const f of world.fixtures) if (f.type === 'barrel' || f.type === 'car' || f.type === 'vending') drawFixture(f);
      for (const n of world.nodes) if (!(n.kind === 'shutter' || n.kind === 'shelf' || n.kind === 'cooler' || n.kind === 'armory' || n.kind === 'locker')) drawNode(n);
      for (const f of world.fixtures) if (!(f.type === 'barrel' || f.type === 'car' || f.type === 'vending')) drawFixture(f);
      v5DrawInteriorDoor();
      if (world.merchant) v5DrawMerchant(world.merchant);
    });
  } else {
    const pal = (V5_PARENT && V6_THEME[V5_PARENT[sc.id]]) || th;
    D.world = v14BakeStrip(1, () => {
      ctx.fillStyle = v6Grad(0, 0, 0, GY, [[0, '#07090b'], [0.35, '#12161a'], [1, '#1c1e20']]); ctx.fillRect(0, 0, W, GY);
      const tw = 96, thh = 48, ox = -((camX % tw) + tw) % tw; ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
      for (let y = GY - thh; y > 60; y -= thh) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); const off = (Math.round((GY - y) / thh) % 2) * (tw / 2); for (let x = ox + off; x < W + tw; x += tw) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - thh); ctx.stroke(); } }
      for (let i = 0; i < 10; i++) { const rng = v6Seed(sc.id + '-st' + i); const sx = rng() * W * 1.6 - ((camX * 0.4) % (W * 0.6)); ctx.fillStyle = `rgba(0,0,0,${0.08 + rng() * 0.1})`; ctx.beginPath(); ctx.ellipse(sx, 120 + rng() * 360, 30 + rng() * 60, 20 + rng() * 40, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(0, GY - 92, W, 92); ctx.fillStyle = pal.trim; ctx.globalAlpha = 0.55; ctx.fillRect(0, GY - 94, W, 5); ctx.globalAlpha = 1;
      ctx.fillStyle = '#0a0e11'; ctx.fillRect(0, 0, W, 46); ctx.fillStyle = '#1a222a'; ctx.fillRect(0, 30, W, 8); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 30, W, 2);
      { const ox2 = -((camX % 260) + 260) % 260; for (let x = ox2; x < W + 260; x += 260) { ctx.fillStyle = '#202a32'; ctx.fillRect(x, 26, 14, 16); } }
      v6EachWorld('inwall' + sc.id, 300, (i, sx, rng) => {
        const h = 180 + rng() * 70, w = 120 + rng() * 50; ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(sx, GY - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.03)'; for (let k = 1; k < 4; k++) ctx.fillRect(sx + 8, GY - h + k * h / 4, w - 16, 5);
        for (let k = 0; k < 5; k++) { if (rng() < 0.6) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '120,110,90' : '80,100,110'},0.20)`; ctx.fillRect(sx + 12 + k * (w - 24) / 5, GY - h + 12 + (k % 3) * h / 4, 16, 22); } }
      });
      v6EachWorld('inlamp' + sc.id, 330, (i, sx, rng) => {
        if (sx < -180 || sx > W + 180) return;
        v6Glow(sx, 72, 240, th.lamp, 0.20);
        ctx.strokeStyle = '#0d1216'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 40, 44); ctx.lineTo(sx - 40, 66); ctx.moveTo(sx + 40, 44); ctx.lineTo(sx + 40, 66); ctx.stroke();
        ctx.fillStyle = '#1b232a'; rr(sx - 58, 62, 116, 10, 3); ctx.fill();
        ctx.fillStyle = 'rgba(232,242,250,0.9)'; rr(sx - 48, 70, 96, 6, 3); ctx.fill();
        const cg = v6Grad(0, 72, 0, GY + 30, [[0, `rgba(${th.lamp},0.16)`], [1, `rgba(${th.lamp},0)`]]);
        ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(sx - 48, 74); ctx.lineTo(sx + 48, 74); ctx.lineTo(sx + 210, GY + 34); ctx.lineTo(sx - 210, GY + 34); ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = v6Grad(0, GY, 0, H, [[0, th.road[0]], [0.5, '#15120f'], [1, th.road[1]]]); ctx.fillRect(0, GY, W, H - GY);
      ctx.fillStyle = '#3a3a36'; ctx.fillRect(0, GY - 3, W, 5); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(0, GY - 3, W, 1.5);
      { const step = 84; const p0 = Math.floor((camX - step) / step) * step; ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 2;
        for (let wx = p0; wx < camX + W + step; wx += step) { const sx = wx - camX; ctx.beginPath(); ctx.moveTo(sx, GY + 2); ctx.lineTo(sx - 22, H); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1; for (let k = 1; k < 5; k++) { const yy = GY + k * 26; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); } }
      { const st = 336; const p0 = Math.floor((camX - st) / st) * st; for (let wx = p0; wx < camX + W + st; wx += st) { const sx = wx - camX; ctx.fillStyle = 'rgba(220,180,60,0.42)'; ctx.fillRect(sx, GY + 20, 150, 4); } }
      for (const f of world.fixtures) if (f.type === 'barrel') drawFixture(f);
      for (const n of world.nodes) if (n.kind === 'shutter' || n.kind === 'armory' || n.kind === 'locker' || n.kind === 'shelf') drawNode(n);
      for (const f of world.fixtures) if (f.type !== 'barrel') drawFixture(f);
      for (const n of world.nodes) if (!(n.kind === 'shutter' || n.kind === 'armory' || n.kind === 'locker' || n.kind === 'shelf')) drawNode(n);
      v5DrawInteriorDoor();
      if (world.exitX != null) v6ExitDoor(sc);
      if (world.merchant) v5DrawMerchant(world.merchant);
    });
  }
  return D;
}
function v14EnsureCache() {
  if (!world || !SCENES[S.sceneId]) return false;
  if (V14.fails[S.sceneId]) return false;
  const key = v14CacheKey();
  if (V14_CACHE.key === key && V14_CACHE.data) { V14.hits++; return true; }
  V14_CACHE.key = ''; V14_CACHE.data = null;   // 先释放旧显存
  const t0 = performance.now();
  try { V14_CACHE.data = v14BuildCache(); } catch (e) { V14.fails[S.sceneId] = String(e && e.message || e); return false; }
  V14.miss++; V14.key = key; V14_CACHE.key = key; V14.lastBakeMs = Math.round((performance.now() - t0) * 10) / 10;
  return true;
}
function v14Blit(L) {
  if (!L || !L.cv) return;
  // 整数源偏移 + 1:1 目标尺寸：命中软件/硬件光栅的整数 blit 快路径（小数偏移会触发双线性重采样，慢 ~7 倍）
  const sx = Math.round(clamp(camX * L.p, 0, Math.max(0, L.w - W)));
  if (dpr === 1) ctx.drawImage(L.cv, sx, 0, W, H, 0, 0, W, H);
  else ctx.drawImage(L.cv, sx * dpr, 0, W * dpr, H * dpr, 0, 0, W, H);
}
// 晴天斜向光柱：整屏烘焙一次后 1:1 贴图（原来每帧 4 个 createLinearGradient + 多边形 lighter 填充）
let V14_SHAFT = null;
function v14ShaftSprite() {
  if (V14_SHAFT) return V14_SHAFT;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 0.29 + 0.08) % 1) * W; const gr = g.createLinearGradient(bx, 0, bx + 150, 430);
    gr.addColorStop(0, 'rgba(255,236,190,0.10)'); gr.addColorStop(0.7, 'rgba(255,230,180,0.03)'); gr.addColorStop(1, 'rgba(255,230,180,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + 46, 0); g.lineTo(bx + 190, 430); g.lineTo(bx + 128, 430); g.closePath(); g.fill();
  }
  V14_SHAFT = c; return c;
}
function v14ResetCache() { V14_CACHE.key = ''; V14_CACHE.data = null; }

// ---------------- 5) 街区 / 室内渲染：缓存贴图 + 动态层 ----------------
function v14DynamicActors() {
  for (const z of zombies) if (z.dead) drawZombie(z);
  // 只画视野内（±260px）的活体丧尸，并对可见列表按 x 插入玩家
  const alive = [];
  for (const z of zombies) { if (z.dead) continue; const sx = z.x * PPM - camX; if (sx < -260 || sx > W + 260) continue; alive.push(z); }
  alive.sort((a, b) => a.x - b.x);
  let drewP = false;
  for (const z of alive) { if (!drewP && z.x > P.x) { drawPlayer(); drewP = true; } drawZombie(z); }
  if (!drewP) drawPlayer();
}
function v14Mark(name, t0) { if (!V14.prof) return t0; const t = performance.now(); V14.t[name] = (V14.t[name] || 0) + (t - t0); V14.n = (V14.n || 0) + 1; return t; }
function v14DrawDistrictCached() {
  const sc = SCENES[S.sceneId], th = v6Theme(sc);
  if (sc.interior) { v14DrawInteriorCached(sc); return; }
  const D = V14_CACHE.data; let _t = V14.prof ? performance.now() : 0;
  ctx.drawImage(D.sky.cv, 0, 0, W, H); _t = v14Mark('sky', _t);
  v14Blit(D.sk0); _t = v14Mark('sk0', _t); v14Blit(D.sk1); _t = v14Mark('sk1', _t); ctx.drawImage(D.fog.cv, 0, 0, W, H); _t = v14Mark('fog', _t); v14Blit(D.sk2); _t = v14Mark('sk2', _t); v14Blit(D.mid); _t = v14Mark('mid', _t); v14Blit(D.world); _t = v14Mark('world', _t);
  v6WallHoles(); _t = v14Mark('holes', _t);                       // 弹孔是动态的（战斗中新出现），不进缓存
  v14DynamicActors(); _t = v14Mark('actors', _t);
  drawWorldFX(); _t = v14Mark('fx', _t);
  v6Foreground(sc, th); _t = v14Mark('fg', _t);                // 前景遮挡（少量剪影，开销极低，保持 1.22x 视差）
  drawWeather(); _t = v14Mark('weather', _t);
  v6Vignette(0.5); _t = v14Mark('vig', _t);
  drawPrompt(); _t = v14Mark('prompt', _t);
}
function v14DrawDistrictFallback() {
  const sc = SCENES[S.sceneId]; const th = v6Theme(sc);
  v6Sky(th, sc); v6Skyline(th, 0.07, 0); v6Skyline(th, 0.16, 1); v6FogBand(GY - 260, 220, th.haze, 0.08); v6Skyline(th, 0.30, 2); v6MidRuins(sc, th);
  v6Facades(sc, th); v6WallHoles(); v6Ground(sc, th); v6StreetStatic(sc, th); v6ExitDoor(sc);
  for (const n of world.nodes) if (n.kind === 'shutter' || n.kind === 'shelf' || n.kind === 'cooler' || n.kind === 'armory' || n.kind === 'locker') drawNode(n);
  for (const f of world.fixtures) if (f.type === 'barrel' || f.type === 'car' || f.type === 'vending') drawFixture(f);
  for (const n of world.nodes) if (!(n.kind === 'shutter' || n.kind === 'shelf' || n.kind === 'cooler' || n.kind === 'armory' || n.kind === 'locker')) drawNode(n);
  for (const f of world.fixtures) if (!(f.type === 'barrel' || f.type === 'car' || f.type === 'vending')) drawFixture(f);
  v5DrawInteriorDoor(); if (world.merchant) v5DrawMerchant(world.merchant);
  v14DynamicActors(); drawWorldFX(); v6Foreground(sc, th); drawWeather(); v6Vignette(0.5); drawPrompt();
}
function drawDistrict() {
  const sc = SCENES[S.sceneId]; if (!sc || !world) return;
  const cached = (S.phase === 'playing' || S.phase === 'victory') && v14EnsureCache();
  if (cached) { if (V14_CACHE.data.interior) v14DrawInteriorCached(sc); else v14DrawDistrictCached(); }
  else if (sc.interior) v6DrawInterior(sc);                                    // 回退：原室内绘制
  else v14DrawDistrictFallback();                                              // 回退：原街区逐层绘制
}
function v14DrawInteriorCached(sc) {
  v14Blit(V14_CACHE.data.world);
  v14DynamicActors();
  drawWorldFX();
  v6EachPar('inpillar' + sc.id, 560, 1.25, (i, sx, rng) => {
    if (i % 2 !== 0) return; const w = 46; const g = ctx.createLinearGradient(sx, 0, sx + w, 0); g.addColorStop(0, '#040607'); g.addColorStop(0.5, '#0b1014'); g.addColorStop(1, '#040607');
    ctx.fillStyle = g; ctx.fillRect(sx, 0, w, H); ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(sx + 6, 0, 4, H);
  });
  drawWeather();
  v6Vignette(0.55);
  drawPrompt();
}

// ---------------- 6) 粒子 / 弹壳 / 血迹 / 尸体 / 飘字 / 掉落物 上限 + 对象裁剪 ----------------
const V14_CAPS = { parts: 60, floaters: 20, decals: 30, drops: 30, rings: 10, slashes: 8, tracers: 14, booms: 6, dead: 12, wallHoles: 60 };
function v14CapFX() {
  const F = FX; if (!F) return;
  if (F.parts && F.parts.length > V14_CAPS.parts) F.parts.splice(0, F.parts.length - V14_CAPS.parts);
  if (F.floaters && F.floaters.length > V14_CAPS.floaters) F.floaters.splice(0, F.floaters.length - V14_CAPS.floaters);
  if (F.decals && F.decals.length > V14_CAPS.decals) F.decals.splice(0, F.decals.length - V14_CAPS.decals);
  if (F.drops && F.drops.length > V14_CAPS.drops) F.drops.splice(0, F.drops.length - V14_CAPS.drops);
  if (F.rings && F.rings.length > V14_CAPS.rings) F.rings.splice(0, F.rings.length - V14_CAPS.rings);
  if (F.slashes && F.slashes.length > V14_CAPS.slashes) F.slashes.splice(0, F.slashes.length - V14_CAPS.slashes);
  if (F.tracers && F.tracers.length > V14_CAPS.tracers) F.tracers.splice(0, F.tracers.length - V14_CAPS.tracers);
  if (F.booms && F.booms.length > V14_CAPS.booms) F.booms.splice(0, F.booms.length - V14_CAPS.booms);
  if (F.wallHoles && F.wallHoles.length > V14_CAPS.wallHoles) F.wallHoles.splice(0, F.wallHoles.length - V14_CAPS.wallHoles);
  // 尸体残留上限：只保留最近 N 具，超出淘汰最旧的
  let dead = 0; for (let i = zombies.length - 1; i >= 0; i--) { if (zombies[i].dead) { dead++; if (dead > V14_CAPS.dead) { zombies.splice(i, 1); } } }
}
// 远景丧尸 AI 降频：距离 > 8.5m 的丧尸累计到 0.05s 才更新一次（速度不变，只是 20Hz）
function v14ZombieDt(z, dt) {
  if (z.spawnT < 1 || (z.knockT || 0) > 0) return dt;           // 出生过渡/倒地交给各自逻辑
  if (Math.abs(z.x - P.x) <= 8.5) { z._acc = 0; return dt; }
  z._acc = (z._acc || 0) + dt;
  if (z._acc < 0.05) return 0;
  const d = z._acc; z._acc = 0; return d;
}
function v14Perf() { return { bakes: V14.bakes, hits: V14.hits, miss: V14.miss, lastBakeMs: V14.lastBakeMs, key: V14_CACHE.key, fails: V14.fails, parts: FX.parts ? FX.parts.length : 0, floaters: FX.floaters ? FX.floaters.length : 0, decals: FX.decals ? FX.decals.length : 0, drops: FX.drops ? FX.drops.length : 0, zombies: zombies.length, dead: zombies.reduce((n, z) => n + (z.dead ? 1 : 0), 0), grads: V14_GRAD.size, glows: V14_GLOW.size }; }
