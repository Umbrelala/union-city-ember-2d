// =====================================================================================
//  v17 增量层 B（p21b）：AI / 性能层
//   1) 丧尸回走挤压修复：非战斗丧尸（巡逻 / 调查）不再相互顶退 —— 被挡的一只原地等 0.45~0.85s 让路，
//      相向而行时右侧一只转身往回走（明确的新路点），不会来回抖动 / 被推着倒退；战斗态保持原对称推挤
//   2) 尸潮卡顿优化：FX 数组上限裁剪 · 远景降频更激进 · 低帧自适应下调同屏上限（仅尸潮中触发）· 尸体绘制限 14/8 具
//   3) 特殊感染者攻击间隔在 p20c 内加长（brute ×1.95 / special ×2.45 / screamer ×1.5 · 冲撞冷却 5.5→9.0s · 尖啸 7→9.8s · 冲撞前摇 0.5s）
// =====================================================================================
V17.fpsEma = 16; V17.frames = 0; V17.low = false; V17.lowUntil = 0; V17._pt = 0;

// 同屏活跃上限：低帧（仅尸潮中检测）+ 削减 4 只，保证操作跟手
function v19MaxActive() {
  const sc = SCENES[S.sceneId] || {}; const dg = sc.danger || 0;
  const base = dg <= 1 ? 8 : dg === 2 ? 10 : dg === 3 ? 12 : dg === 4 ? 14 : 16;
  return V17.low ? Math.max(5, base - 4) : base;
}
// 远景丧尸降频：8.5m 内全速；8.5~12m 0.05~0.07s 一步；>12m 0.07~0.10s 一步；尸潮/低帧时非战斗态再放慢
function v14ZombieDt(z, dt) {
  if (z.spawnT < 1 || (z.knockT || 0) > 0) return dt;
  const far = Math.abs(z.x - P.x);
  if (far <= 8.5) { z._acc = 0; return dt; }
  const calm = z.state === 'patrol' || z.state === 'investigate';
  const slow = (TH.horde || V17.low) && calm;
  const step = far > 12 ? (slow ? 0.10 : 0.07) : (slow ? 0.08 : 0.05);
  z._acc = (z._acc || 0) + dt;
  if (z._acc < step) return 0;
  const d = z._acc; z._acc = 0; return d;
}
// FX 数组上限：超量丢弃最旧的（尸潮时 scale=0.55 再收紧）
function v17TrimFX(scale) {
  scale = scale || 1;
  const lim = (arr, n) => { if (arr && arr.length > n) arr.splice(0, arr.length - n); };
  lim(FX.parts, Math.round(150 * scale));
  lim(FX.floaters, Math.round(22 * scale));
  lim(FX.tracers, Math.round(22 * scale));
  lim(FX.rings, Math.round(14 * scale));
  lim(FX.slashes, Math.round(16 * scale));
  lim(FX.booms, 8);
  lim(FX.decals, 36);
  lim(FX.drops, Math.round(20 * scale));
  if (FX.wallHoles && FX.wallHoles.length > 40) FX.wallHoles.splice(0, FX.wallHoles.length - 40);
}
// 尸体绘制上限：只画镜头内最近的 14 具（低帧 8 具）
function v17DrawCorpses() {
  let n = 0; const cap = V17.low ? 8 : 14;
  for (const z of zombies) {
    if (!z.dead) continue;
    const sx = z.x * PPM - camX; if (sx < -90 || sx > W + 90) continue;
    if (n++ >= cap) break;
    drawZombie(z);
  }
}
function v17IsCombatState(z) { const s = z.state; return s === 'chase' || s === 'attack' || s === 'scream' || s === 'charge' || s === 'pounce' || s === 'leap' || s === 'recover'; }
// 让非战斗丧尸「停下来等」而不是被顶退
function v17Stall(z, t) {
  z.v17StallT = Math.max(z.v17StallT || 0, t);
  if (z.dir) z.dir = 0;
}

// ---------------- 每帧后置（update 之后调用）：翻滚按键 / 性能监控 / FX 上限 / 分离让路 / 围攻上限 ----------------
function v19PostUpdate(dt) {
  if (V19.dodgeCd > 0) V19.dodgeCd = Math.max(0, V19.dodgeCd - dt);
  if (V19.dodgeT > 0) V19.dodgeT = Math.max(0, V19.dodgeT - dt);
  // ---- 性能：整帧耗时 EMA；仅在尸潮中、且连续偏高时进入「低帧模式」（离开尸潮立即复位，保证确定性测试不受影响） ----
  try {
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (V17._pt) {
      const ms = Math.min(80, Math.max(0, now - V17._pt));
      V17.fpsEma = V17.fpsEma * 0.92 + ms * 0.08; V17.frames++;
      if (TH && TH.horde) {
        if (!V17.low) { if (V17.frames > 40 && V17.fpsEma > 29) { V17.low = true; V17.lowUntil = gameT + 3.0; } }
        else if (V17.fpsEma < 20) { if (gameT > V17.lowUntil) V17.low = false; }
        else V17.lowUntil = Math.max(V17.lowUntil, gameT + 1.2);
      } else V17.low = false;
    }
    V17._pt = now;
  } catch (e) { }
  v17TrimFX(V17.low ? 0.55 : 1);
  if (S.phase !== 'playing') return;
  if (justPressed.has('KeyZ') && !P.dead && !S.panel && !LOCK && world && S.sceneId !== 'safehouse') v19TryDodge();
  if (!world || S.sceneId === 'safehouse') return;
  const act = []; for (const z of zombies) if (!z.dead) act.push(z);
  if (!act.length) return;
  act.sort((a, b) => a.x - b.x);
  // 1) 分离力：战斗态对称推挤（防叠墙）；非战斗态改为「被挡让路 / 转身」，不再互相顶退
  for (let i = 0; i < act.length; i++) {
    const a = act[i], ra = ZOMBIES[a.type].radius;
    for (let j = i + 1; j < act.length; j++) {
      const b = act[j], rb = ZOMBIES[b.type].radius;
      const minD = (ra + rb) * 0.94, d = b.x - a.x; if (d > minD) break;
      const overlap = minD - d; if (overlap <= 0) continue;
      const push = Math.min(0.085, overlap * 0.38 + 0.003);
      const ca = v17IsCombatState(a), cb = v17IsCombatState(b);
      if (ca && cb) { a.x -= push; b.x += push; continue; }
      if (ca && !cb) { if (b.v17StallT > 0) b.x += push * 1.2; continue; }      // 追击中的丧尸不被闲逛的顶回：只让闲逛者让位
      if (!ca && cb) { if (a.v17StallT > 0) a.x -= push * 1.2; continue; }
      // 两只都非战斗：判断谁在往前走
      const va = a.v16 || null, vb = b.v16 || null;
      const aMoving = (a.state === 'investigate') || (va && va.wpX != null && Math.abs(va.wpX - a.x) > 0.35 && !(a.v17StallT > 0));
      const bMoving = (b.state === 'investigate') || (vb && vb.wpX != null && Math.abs(vb.wpX - b.x) > 0.35 && !(b.v17StallT > 0));
      if (aMoving && !bMoving) { v17Stall(a, 0.45 + Math.random() * 0.4); continue; }         // 走的那个停一步等对方
      if (bMoving && !aMoving) { v17Stall(b, 0.45 + Math.random() * 0.4); continue; }
      if (!aMoving && !bMoving) { a.x -= push * 0.45; b.x += push * 0.45; continue; }          // 都在停：轻微分开避免完全重合
      // 都在走（巡逻路径交叉）：a 停一步让路；若 b 正朝 a 走来（相向），b 转身往回走（明确新路点），避免死锁与来回顶退
      if (a.state === 'investigate' && b.state === 'investigate') { a.x -= push * 0.35; b.x += push * 0.35; continue; }
      const facingEach = (a.facing || 0) > 0 && (b.facing || 0) < 0;
      if (facingEach && a.state === 'patrol' && b.state === 'patrol') {
        v17Stall(a, 0.55);
        b.v17StallT = Math.max(b.v17StallT || 0, 0.12);
        if (vb) vb.wpX = null; b.v17Turn = sign(b.x - a.x || 1) || 1;
      } else v17Stall(a, 0.45 + Math.random() * 0.3);
    }
  }
  // 2) 围攻上限：同时贴身攻击者最多 2（尸潮 / 5 级危险区 3）；其余打断前摇并被推回外围徘徊
  const capAtk = (TH.horde || (SCENES[S.sceneId].danger || 0) >= 4) ? 3 : 2;
  const atkers = [];
  for (const z of act) {
    const rng = ZOMBIES[z.type].range;
    if (z.state === 'attack' || (z.state === 'chase' && Math.abs(z.x - P.x) <= rng + 0.3 && (z.atkCd || 0) <= 0.3)) atkers.push(z);
  }
  if (atkers.length > capAtk) {
    atkers.sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
    for (let i = capAtk; i < atkers.length; i++) {
      const z = atkers[i];
      if (z.state === 'attack' || z.state === 'scream') { z.state = 'chase'; z.windup = 0; }
      z.atkCd = Math.max(z.atkCd || 0, rand(0.55, 1.0));
      const away = sign(z.x - P.x) || (z.facing ? -z.facing : 1);
      z.kbv = away * rand(1.6, 2.8); z.kbH = Math.max(z.kbH || 0, 0);
    }
  }
  for (const z of act) z.x = clamp(z.x, 2.3, world.len - 0.9);
}

try {
  if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, {
    V17, v19PostUpdate, v19MaxActive, v14ZombieDt, v17TrimFX, v17DrawCorpses, v17Stall, v17IsCombatState
  });
} catch (e) { }