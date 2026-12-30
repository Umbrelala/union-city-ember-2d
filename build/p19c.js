// =====================================================================================
//  v15 增量层 C（p19c）：尸潮状态机 v2（分批/同屏上限/排队补位/围攻上限/分离力/冷却结算）
//                    + 翻滚闪避（低血更顺）+ 动作路由 + 导出
//  状态机：预警(warnT) → 选边入场(entrySide/entryT) → 按波次排队(pending) → 分批入场(batchT) → 同屏上限排队补位 → 清场结算
// =====================================================================================
const V19H = {
  savedReserve: 0,            // 尸潮期间暂存的后备丧尸数（枪声/嘶吼不再无限招后备）
  entrySide: 0, entryT: 0,    // 入场侧（+1 右 / -1 左）与入口预警剩余时间
  warnT: 0,                   // 开潮预警剩余时间（屏幕边缘脉冲 + 远景剪影 + 地面震动）
  killed: 0, spawned: 0, lastWaveTotal: 0, wavesScale: 1
};

// ---------------- 尸潮参数 ----------------
// 同屏活跃上限：普通 8~12，高危险 14~16
function v19MaxActive() {
  const sc = SCENES[S.sceneId] || {}; const dg = sc.danger || 0;
  return dg <= 1 ? 8 : dg === 2 ? 10 : dg === 3 ? 12 : dg === 4 ? 14 : 16;
}
// 玩家战力系数（装备评分 + 等级）：低战力时压缩单波数量，不刷超出当前输出的尸潮
function v19PowerMul() { return clamp(0.72 + gearScore() / 260 + (S.level || 1) * 0.012, 0.72, 1.12); }
function v19EntryX(side) { const len = world ? world.len : (SCENES[S.sceneId].length || 40); return side > 0 ? len - 2.4 : 2.7; }
function v19PickSide() { const len = world ? world.len : 40; return P.x < len * 0.5 ? 1 : -1; }   // 从离玩家远的一侧 / 画面边缘入场

function startHorde() {
  const sc = SCENES[S.sceneId]; if (!sc || sc.danger === 0 || TH.horde) return;
  TH.horde = true; TH.warn = false;
  TH.waves = clamp(1 + Math.floor((sc.danger + Math.floor(S.level / 2)) / 3.0) + diff().waveAdd, 1, 4);   // 硬核 +1 波（最多 4 波）
  TH.wave = 0; TH.waveTimer = 2.2; TH.pending = 0; TH.elapsed = 0;      // 2.2 秒预警后才选第一波
  V19H.savedReserve = reserveLeft; reserveLeft = 0;                     // 尸潮期间暂停后备丧尸召唤（防雪崩）
  V19H.killed = 0; V19H.spawned = 0; V19H.entrySide = 0; V19H.entryT = 0; V19H.warnT = 2.2; V19H.lastWaveTotal = 0;
  showToast(`⚠ 尸潮预警！约 2 秒后第 1/${TH.waves} 波从街区两端分批涌入——可逃向出口撤离（E），或用路障 / 爆炸桶 / 弹药撑过去`, 4);
  Sfx.horde(); if (Sfx.hordeAlarm) Sfx.hordeAlarm(); shake = Math.max(shake, 7);
}
function updateHorde(dt) {
  if (TH.cooldown > 0) TH.cooldown -= dt;
  if (V19H.entryT > 0) V19H.entryT -= dt;
  if (V19H.warnT > 0) V19H.warnT -= dt;
  if (!TH.horde && TH.v >= hordeAt() && TH.cooldown <= 0) startHorde();
  if (!TH.horde) return;
  if (!world) return;
  TH.elapsed += dt; TH.waveTimer -= dt;
  const cap = v19MaxActive(), sc = SCENES[S.sceneId];
  let alive = 0; for (const z of zombies) if (!z.dead) alive++;
  if (TH.waveTimer > 0) return;
  if (TH.wave < TH.waves && TH.pending === 0 && alive <= Math.max(4, Math.min(7, cap - 4))) {
    // ---- 新一波：选边入场 + 入口预警，再分批刷 ----
    TH.wave++;
    const raw = 4 + sc.danger * 1.5 + S.level * 0.4 + (TH.wave - 1) * 1.5;
    const total = clamp(Math.round(raw * v19PowerMul() * V19H.wavesScale), 3, 14);
    TH.pending = total; V19H.lastWaveTotal = total; V19H.entrySide = v19PickSide(); V19H.entryT = 2.0;
    TH.waveTimer = rand(2.0, 3.4);       // 波与波间隔 2~4 秒喘息
    showToast(`第 ${TH.wave}/${TH.waves} 波：${V19H.entrySide > 0 ? '右侧' : '左侧'}街区尽头传来嚎叫（${total} 只分批涌入，同屏上限 ${cap}）`, 2.6);
    Sfx.horde(); shake = Math.max(shake, 5);
    FX.rings.push({ x: v19EntryX(V19H.entrySide), max: 9, t: 0.9, life: 0.9, kind: 'alarm' });
    return;
  }
  if (TH.pending > 0) {
    if (alive >= cap) { TH.waveTimer = 0.45; return; }     // 同屏已满：余下在场景外排队，按间隔补位
    const room = cap - alive;
    const batchMax = Math.max(2, Math.min(4, Math.round(2 + sc.danger * 0.4)));
    const k = Math.min(TH.pending, room, batchMax);
    const side = V19H.entrySide || v19PickSide();
    for (let i = 0; i < k; i++) {
      let x = v19EntryX(side) + (side > 0 ? -1 : 1) * (i * 0.55 + rand(0, 0.35));
      x = clamp(x, 2.4, world.len - 1.2);
      const z = makeZombie(pickWeightedMap(waveWeights()), x); z.state = 'chase'; z.alerted = true; z.alert = 1; z.lastSeen = 0; z.v19Batch = 1;
      zombies.push(z); TH.pending--; V19H.spawned++;
    }
    V19H.entryT = Math.max(V19H.entryT, 1.2);
    TH.waveTimer = TH.pending > 0 ? rand(2.0, 3.2) : 1.0;   // 每批之间 2~4 秒喘息
    return;
  }
  if (TH.wave >= TH.waves && alive === 0) endHorde(true);
}
function endHorde(survived) {
  TH.horde = false; TH.wave = 0; TH.pending = 0; TH.cooldown = 75; TH.warn = false; TH.elapsed = 0;
  const sc0 = SCENES[S.sceneId];
  reserveLeft = Math.max(reserveLeft, Math.min(sc0 ? sc0.reserve || 0 : 0, V19H.savedReserve || 0));
  V19H.savedReserve = 0; V19H.warnT = 0; V19H.entryT = 0;
  if (!survived) { TH.v = 30; S.raidRisk = clamp(S.raidRisk + 25, 0, 100); return; }
  const sc = SCENES[S.sceneId]; TH.v = 0; S.hordes += 1;
  const xp = Math.round((40 + sc.danger * 15 + S.level * 4) * (1 + facLv('defense') * 0.08) * diff().xp);
  if (typeof v9SetSrc === 'function') v9SetSrc('horde'); addXP(xp); questPush('horde', 1);
  S.raidRisk = clamp(S.raidRisk - 10, 0, 100);
  const table = [{ k: 'ammo556', w: 20, n: 6 }, { k: 'ammo12', w: 18, n: 5 }, { k: 'parts', w: 20, n: 3 }, { k: 'medkit', w: 20, n: 1 }, { k: 'armor', w: 14 }, { k: 'cooked', w: 12, n: 2 }, { k: 'chip', w: 10, n: 1 }, { k: 'cloth', w: 14, n: 3 }];
  if (sc.danger >= 2) table.push({ k: 'metal', w: 12, n: 2 }, { k: 'ducttape', w: 10, n: 1 });
  if (sc.danger >= 3) table.push({ k: 'powder', w: 10, n: 1 });
  if (sc.danger >= 4) table.push({ k: 'sledge', w: 4 }, { k: 'carbine', w: 4 }, { k: 'bp_kevlar', w: 3, n: 1 });
  const drops = []; for (let i = 0; i < (sc.danger >= 4 ? 3 : 2); i++) { const r = weightedPick(table); const got = grantLoot(r.k, r.n || 0); if (got) drops.push(got); }
  addRep(3 + sc.danger * 2, '撑过尸潮');
  showToast(`尸潮退去！经验 +${xp} · 声望 +${3 + sc.danger * 2}` + (drops.length ? ` · 获得：${drops.join('、')}` : '') + ` · 威胁冷却 75 秒`, 4.2);
}
// 威胁累积：尸潮期间大幅降低（枪声/搜刮不再滚雪球），非尸潮保持原节奏
function addThreat(amount) {
  if (!world || S.sceneId === 'safehouse') return;
  if (TH.horde) amount *= 0.12;
  TH.v = clamp(TH.v + amount, 0, TH_MAX);
  if (TH.v >= 68 && !TH.warn) { TH.warn = true; showToast('⚠ 尸潮预警：远处传来嘶吼，屏幕边缘在发红……准备应对尸潮！', 3.6); Sfx.horde(); Sfx.hordeWarn(); }
  if (TH.v >= hordeAt() && TH.cooldown <= 0 && !TH.horde) startHorde();
}

// ---------------- 翻滚闪避（Z 键）：短无敌 + 位移；低血时冷却更短、更省体力 ----------------
function v19TryDodge() {
  if (P.dead || S.phase !== 'playing') return false;
  const low = S.hp < maxHp() * 0.3;
  if (V19.dodgeCd > 0) return false;
  const cost = low ? 9 : 16, cd = low ? 1.25 : 2.2;
  if (S.stamina < cost) { Sfx.deny(); showToast('体力不足，翻滚不起来', 1.2); return false; }
  spendStamina(cost);
  const dir = (keys['KeyA'] || keys['ArrowLeft']) ? -1 : (keys['KeyD'] || keys['ArrowRight']) ? 1 : playerFacing();
  const nx = clamp(P.x + dir * 1.9, 1.9, (SCENES[S.sceneId] ? SCENES[S.sceneId].length : 40) - 0.7);
  for (let i = 0; i < 5; i++) FX.parts.push({ x: P.x + (nx - P.x) * (i / 5), y: 0.9, vx: -dir * rand(0.2, 1.2), vy: rand(0.2, 1.2), col: 'rgba(150,200,230,0.5)', t: 0.3, life: 0.3, size: rand(3, 5), grav: 1 });
  P.x = nx; P.invuln = Math.max(P.invuln || 0, 0.40); V19.dodgeCd = cd; V19.dodgeT = 0.28; P.kb = dir * 2.0;
  emitNoise(P.x, 1.8, 'step', 0); if (Sfx.jump) Sfx.jump();
  FX.floaters.push({ x: P.x, y: 2.1, text: low ? '翻滚闪避！' : '翻滚', col: '#9fd8ff', t: 0.55, life: 0.55, size: 15 });
  return true;
}

// ---------------- 每帧后置（update 之后调用）：分离力 / 围攻上限 / 翻滚按键 ----------------
function v19PostUpdate(dt) {
  if (V19.dodgeCd > 0) V19.dodgeCd = Math.max(0, V19.dodgeCd - dt);
  if (V19.dodgeT > 0) V19.dodgeT = Math.max(0, V19.dodgeT - dt);
  if (S.phase !== 'playing') return;
  if (justPressed.has('KeyZ') && !P.dead && !S.panel && !LOCK && world && S.sceneId !== 'safehouse') v19TryDodge();
  if (!world || S.sceneId === 'safehouse') return;
  const act = []; for (const z of zombies) if (!z.dead) act.push(z);
  if (!act.length) return;
  act.sort((a, b) => a.x - b.x);
  // 1) 分离力：相邻丧尸水平重叠时互相推开，避免叠成一堵墙
  for (let i = 0; i < act.length; i++) {
    const a = act[i], ra = ZOMBIES[a.type].radius;
    for (let j = i + 1; j < act.length; j++) {
      const b = act[j], rb = ZOMBIES[b.type].radius;
      const minD = (ra + rb) * 0.94, d = b.x - a.x; if (d > minD) break;
      const overlap = minD - d; if (overlap <= 0) continue;
      const push = Math.min(0.085, overlap * 0.38 + 0.003); const dir = d >= 0 ? 1 : -1;
      a.x -= dir * push; b.x += dir * push;
    }
  }
  // 2) 围攻上限：同时贴身攻击者最多 2（尸潮 / 5 级危险区 3）；其余打断前摇并被推回外围徘徊（0.5~1.0 秒后才再尝试）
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

// ---------------- 动作路由（挂在 v13OnAction 首行） ----------------
function v19OnAction(id, p) {
  switch (id) {
    case 'v19_help': V19.titleHelp = !V19.titleHelp; Sfx.click && Sfx.click(); return true;
    case 'v19_tab': S.rcTab = +p | 0; V19.craftPick = null; V19.cookPick = null; return true;
    case 'v19_noop': return true;
    case 'v19_cpage': { const sp = String(p).split(':'); const cat = +sp[0] | 0, d = +sp[1] | 0; const cnt = RECIPES.filter(r => r.cat === RC_CATS[cat].cat).length; const pages = Math.max(1, Math.ceil(cnt / 5)); V19.craftPage = V19.craftPage || {}; let pg = (V19.craftPage[cat] || 0) + d; if (pg < 0) pg = 0; if (pg > pages - 1) pg = pages - 1; V19.craftPage[cat] = pg; V19.craftPick = null; Sfx.click && Sfx.click(); return true; }
    case 'craft_rc': {
      const rId = String(p); const r = RECIPES.find(x => x.id === rId); if (!r) return true;
      const info = craftBlockReason(r, craftInfo(r));
      if (info.ok) { V19.craftPick = null; v19CraftNow(rId, 'normal'); return true; }
      if (info.block === 'bag' && info.reasons.length === 1) {
        if (v19AtSafe()) { V19.craftPick = V19.craftPick === rId ? null : rId; Sfx.click && Sfx.click(); return true; }
        Sfx.deny(); showToast(`无法制作：${info.bagWhy ? info.bagWhy.txt : '背包放不下'}——先丢弃 / 分解一件腾格，或回安全屋存入储物箱`, 2.4); return true;
      }
      craftRecipe(rId); return true;
    }
    case 'v19_cp_stash': { const rId = V19.craftPick; V19.craftPick = null; if (rId) v19CraftNow(rId, 'stash'); return true; }
    case 'v19_cp_bag': { V19.craftPick = null; V19.cookPick = null; S.panel = 'inv'; S.invSrc = 'bag'; S.invCat = 'all'; S.panel = 'inv'; Sfx.click && Sfx.click(); showToast('先丢弃 / 分解 / 存入储物箱腾出一格，再回工坊继续制作', 2.6); return true; }
    case 'v19_cp_cancel': V19.craftPick = null; V19.cookPick = null; Sfx.click && Sfx.click(); return true;
    case 'v8_cook': {
      const rId = String(p); const r = V8_COOK_RECIPES.find(x => x.id === rId); if (!r) return true;
      const e = v19CookEval(r);
      if (e.ok) { V19.cookPick = null; v19CookNow(rId, 'normal'); return true; }
      if (e.block === 'bag') { V19.cookPick = V19.cookPick === rId ? null : rId; Sfx.click && Sfx.click(); return true; }
      v19CookNow(rId, 'normal'); return true;
    }
    case 'v19_ck_eat': { const rId = V19.cookPick; V19.cookPick = null; if (rId) v19CookNow(rId, 'eat'); return true; }
    case 'v19_ck_stash': { const rId = V19.cookPick; V19.cookPick = null; if (rId) v19CookNow(rId, 'stash'); return true; }
    case 'v8_build_stove': v8BuildStove(); return true;
    case 'kcraft': kitchenCraft(String(p)); return true;
  }
  return false;
}
try {
  Object.assign(window.__UC, {
    V19, V19H, v19Avail, v19Take, v19StashAdd, v19StashCanTake, v19BagWhy, v19CraftNow, v19CookNow, v19CookEval, v19MaxActive, v19PowerMul, v19TryDodge,
    craftInfo, craftRecipe, v8Cook, v8CookReason, v8StoveInfo, v8BuildStove, kitchenCraft, startHorde, updateHorde, endHorde, addThreat, v19OnAction, v19PostUpdate,
    TH, V8_COOK_RECIPES, makeZombie, CLASSES, DIFFS
  });
} catch (e) {}