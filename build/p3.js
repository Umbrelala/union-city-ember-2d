// ============================== 场景 / 世界构建 ==============================
function w2s(mx, mUp) { return { x: mx * PPM - camX, y: GY - mUp * PPM }; }

function buildWorld(id) {
  const sc = SCENES[id]; const seed = hashStr(id + '-v2'); const rng = mulberry32(seed);
  const w = { id, len: sc.length, rng, nodes: [], fixtures: [], exitX: 1.7 };
  // 容器
  for (const def of (NODES[id] || [])) {
    w.nodes.push({
      id: def.id, kind: def.kind, name: def.name || KIND_NAME[def.kind] || '容器', x: def.x, lock: def.lock || 0, value: !!def.value, special: def.special || null,
      opened: (S.looted[id] || []).includes(def.id), jammed: (S.jammed[id] || []).includes(def.id)
    });
  }
  // 设施
  const fx = FIXTURES[id] || {}; const used = S.fixtureUsed[id] || [];
  (fx.barrels || []).forEach((x, i) => w.fixtures.push({ type: 'barrel', key: 'b' + i, x, gone: used.includes('b' + i) }));
  (fx.barricades || []).forEach((x, i) => w.fixtures.push({ type: 'barricade', key: 'r' + i, x, state: used.includes('r' + i) ? 'blocking' : 'open', hp: 100 }));
  (fx.breaker || []).forEach((x, i) => w.fixtures.push({ type: 'breaker', key: 'e' + i, x, off: used.includes('e' + i) }));
  (fx.alarms || []).forEach((x, i) => w.fixtures.push({ type: 'alarm', key: 'a' + i, x, state: used.includes('a' + i + 'off') ? 'off' : (used.includes('a' + i + 'trig') ? 'triggered' : 'armed') }));
  (fx.vending || []).forEach((x, i) => w.fixtures.push({ type: 'vending', key: 'v' + i, x, used: used.includes('v' + i) }));
  (fx.cars || []).forEach((x, i) => w.fixtures.push({ type: 'car', key: 'c' + i, x, alarmed: false }));
  (fx.workbench || []).forEach((x, i) => w.fixtures.push({ type: 'workbench', key: 'w' + i, x }));
  return w;
}

function spawnZombies(id) {
  zombies = []; bossRef = null; FX.floaters = []; FX.rings = []; FX.slashes = []; FX.tracers = []; FX.decals = []; reserveLeft = 0; FX.wallHoles = [];
  const sc = SCENES[id]; if (sc.danger === 0) return;
  reserveLeft = sc.reserve;
  const xs = []; let guard = 0;
  const density = lootMult();   // 重复刷：密度下降
  while (xs.length < sc.spawnMax && guard++ < 240) {
    if (xs.length >= sc.spawnMin && Math.random() > 0.5) continue;
    if (Math.random() > density + 0.1) continue;
    const x = rand(9.5, sc.length - 2.4);
    if (xs.some(o => Math.abs(o - x) < 1.25)) continue;
    xs.push(x);
  }
  for (const x of xs) zombies.push(makeZombie(pickWeightedMap(sc.weights), x));
  // 高危险区（≥4 级）或 3 级区有概率额外驻扎一只特殊感染者（Boss 级）
  if (sc.danger >= 4 || (sc.danger >= 3 && Math.random() < 0.45)) {
    let bx = sc.length - rand(4, 8); if (Math.abs(bx - P.x) < 7) bx = clamp(P.x + 9, 8, sc.length - 2.5);
    const bz = makeZombie('special', bx); bossRef = bz; zombies.push(bz);
  }
}
function makeZombie(type, x) {
  const d = ZOMBIES[type], dg = Math.max(1, SCENES[S.sceneId].danger); const df = diff();
  const tm = (typeof v25TierMul === 'function') ? v25TierMul() : { hp: 1, dmg: 1, xp: 1, lv5: 0 };   // v25/v26：幸存者每 10 级触发的全副本腐化阶段（含等级 +5/阶段）
  const hp = Math.round(d.hp * (1 + 0.15 * (dg - 1)) * df.zHp * tm.hp);   // v4：血量随危险等级 + 难度缩放
  return {
    type, x, hp, maxHp: hp, dir: -1, state: 'patrol', walkT: Math.random() * 10, timer: 0, targetX: x,
    speed: d.spd * (1 + 0.04 * (dg - 1)) * rand(0.92, 1.06), atkCd: 0, senseT: Math.random() * 0.25, windup: 0, windupMax: d.windup,
    stun: 0, flash: 0, lastSeen: 0, alerted: false, dmg: Math.round(d.dmg * (1 + 0.1 * (dg - 1)) * df.zDmg * tm.dmg), xpMul: tm.xp, facing: Math.random() < 0.5 ? -1 : 1, dead: false, anim: Math.random() * 6, lostT: 0,
    armor: d.armor || 0, alert: 0, screamCd: d.screamCd ? rand(1.5, d.screamCd) : 0, screamT: 0, chargeCd: 2, chargeT: 0, boss: !!d.boss, danger: dg, dmgBase: d.dmg, lv: dg + (tm.lv5 || 0),
    kbv: 0, kbH: 0, deadT: 0, fallDir: 1, hitFx: 0, variant: Math.floor(Math.random() * 4)     // v11：4 种体型/配色变体 · v4 物理：击退速度(m/s) / 被打飞高度 / 倒地计时 / 倒向 / 受击白闪
  };
}
function summonReserve(noiseX) {
  if (!world || S.sceneId === 'safehouse') return;
  const len = world.len; let best = clamp(noiseX + rand(-3, 3), 2.4, len - 1.4), bestD = -1;
  // 在 30 个候选点里选离现有丧尸和玩家都最远的（从玩家背后/远处摸过来）
  for (let i = 0; i < 30; i++) {
    const c = rand(2.4, len - 1.4); if (Math.abs(c - P.x) < 2.4) continue;
    let mn = Math.abs(c - P.x) + 1.5;   // 尽量不从玩家脚下钻出来
    for (const z of zombies) if (!z.dead) mn = Math.min(mn, Math.abs(z.x - c));
    if (mn > bestD) { bestD = mn; best = c; }
  }
  const z = makeZombie(pickWeightedMap(SCENES[S.sceneId].weights), best);
  z.state = 'investigate'; z.targetX = noiseX; z.alerted = true; z.alert = 0.5;
  zombies.push(z);
}

// ============================== 噪音 / 威胁值 / 尸潮 ==============================
// 只有“响亮”的噪音才会惊动后备丧尸（脚步/近战/潜行不会）
const LOUD_KINDS = { gun: 1, boom: 1, alarm: 1, scream: 1 };
function emitNoise(x, radius, kind, thAdd) {
  if (!world) return;
  if (typeof v8WxNoiseMul === 'function') radius *= v8WxNoiseMul();   // v8：天气（雨/雾/暴雨）改变噪音传播半径
  FX.rings.push({ x, max: radius, t: 0.55, life: 0.55, kind });
  const loud = !!LOUD_KINDS[kind];
  for (const z of zombies) {
    if (z.dead) continue;
    const d = Math.abs(z.x - x);
    const zd = ZOMBIES[z.type];
    const hearR = radius * (zd.hear || 1.25) * (kind === 'step' && z.state === 'chase' ? 0 : 1);
    if (d <= hearR && (z.state === 'patrol' || z.state === 'investigate')) {
      z.state = 'investigate'; z.targetX = clamp(x + rand(-0.8, 0.8), 2.2, world.len - 1); z.timer = 0; z.alerted = true;
      if (z.alert < 0.5) z.alert = 0.5;
    }
  }
  if (loud) {
    // 噪音波及后备丧尸：半径越大、危险等级越高（reserve 越多），引来越多
    const extra = Math.min(reserveLeft, Math.max(1, Math.floor(radius / 4.2)));
    let summoned = 0;
    for (let i = 0; i < extra; i++) { reserveLeft--; summonReserve(x); summoned++; }
    if (summoned > 0 && kind === 'gun') showToast(`枪声引来了 ${summoned} 只额外的丧尸！`, 2.2);
  }
  if (thAdd > 0) addThreat(thAdd * threatMul());
}
// 直接增减威胁值（不受威胁倍率影响，用于“消音/背刺 压低威胁”）
function addThreatFlat(amount) { if (!world || S.sceneId === 'safehouse') return; TH.v = clamp(TH.v + amount, 0, TH_MAX); }
function addThreat(amount) {
  if (!world || S.sceneId === 'safehouse') return;
  if (TH.horde) return;
  TH.v = clamp(TH.v + amount, 0, TH_MAX);
  if (TH.v >= 68 && !TH.warn) { TH.warn = true; showToast('⚠ 尸潮预警：远处传来嘶吼，屏幕边缘在发红……准备应对尸潮！', 3.6); Sfx.horde(); Sfx.hordeWarn(); }
  if (TH.v >= hordeAt() && TH.cooldown <= 0) startHorde();   // v4：难度决定触发阈值（硬核 88 / 标准 100 / 生存 112）
}
function waveWeights() {
  const w = SCENES[S.sceneId].weights;
  return { walker: w.walker + 0.06, runner: w.runner + 0.06, brute: w.brute + (S.level >= 4 ? 0.05 : 0), screamer: w.screamer + 0.02, special: w.special + (S.level >= 6 ? 0.015 : 0) };
}
function startHorde() {
  const sc = SCENES[S.sceneId]; if (!sc || sc.danger === 0) return;
  TH.horde = true; TH.warn = false;
  TH.waves = clamp(1 + Math.floor((sc.danger + Math.floor(S.level / 2)) / 3.0) + diff().waveAdd, 1, 4);   // v4：硬核 +1 波（最多 4 波）
  TH.wave = 0; TH.waveTimer = 0.4; TH.pending = 0; TH.elapsed = 0;
  showToast(`⚠ 尸潮来袭！（${TH.waves} 波）—— 逃向出口撤离，或用路障/爆炸桶/弹药撑过去`, 4); Sfx.horde(); if (Sfx.hordeAlarm) Sfx.hordeAlarm(); shake = Math.max(shake, 9);
}
function updateHorde(dt) {
  if (TH.cooldown > 0) { TH.cooldown -= dt; }
  if (TH.v >= hordeAt() && TH.cooldown <= 0 && !TH.horde) startHorde();
  if (!TH.horde) return;
  TH.elapsed += dt; TH.waveTimer -= dt;
  const alive = zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0);
  if (TH.waveTimer <= 0) {
    if (TH.wave < TH.waves && TH.pending === 0 && alive <= 7) {
      TH.wave++; const sc = SCENES[S.sceneId];
      TH.pending = Math.min(16, Math.round(4 + sc.danger * 1.5 + S.level * 0.4 + (TH.wave - 1) * 1.5));
      TH.waveTimer = 0.5;
      showToast(`第 ${TH.wave}/${TH.waves} 波尸潮从街道两头涌来！`, 2.4); Sfx.horde();
    } else if (TH.pending > 0) {
      const k = Math.min(TH.pending, alive > 10 ? 1 : 2); TH.pending -= k;
      for (let i = 0; i < k; i++) {
        let x = Math.random() < 0.5 ? P.x - rand(5, 9) : P.x + rand(5, 9);
        if (x < 2.4) x = P.x + rand(5, 9); if (x > world.len - 1.4) x = P.x - rand(5, 9);
        x = clamp(x, 2.4, world.len - 1.3);
        const z = makeZombie(pickWeightedMap(waveWeights()), x); z.state = 'chase'; z.alerted = true; z.alert = 1; zombies.push(z);
      }
      TH.waveTimer = 0.8;
    } else if (TH.wave >= TH.waves && alive === 0) { endHorde(true); }
  }
}
function endHorde(survived) {
  TH.horde = false; TH.wave = 0; TH.pending = 0; TH.cooldown = 75; TH.warn = false; TH.elapsed = 0;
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
  showToast(`尸潮退去！经验 +${xp}` + (drops.length ? ` · 获得：${drops.join('、')}` : ''), 4);
}

// ============================== 事件提示 ==============================
function alertRiot(sceneId, n) {
  // 警铃/车辆警报响起：大幅提高威胁并全街吸引丧尸
  TH.alarm = 22;
  for (const z of zombies) { if (z.dead) continue; if (z.state === 'patrol') { z.state = 'investigate'; z.targetX = P.x; z.timer = 0; z.alerted = true; z.alert = 0.6; } }
  addThreat(n * threatMul());
  showToast(`刺耳的警报声响彻街区！威胁值 +${Math.round(n * threatMul())}`, 2.8); Sfx.alarm();
}
function damageBarricade(b) {
  b.state = 'blocking'; b.hp -= 12 * (typeof v26BarDmgMul === 'function' ? v26BarDmgMul() : 1);   // v26：防御工事/钢铁要塞 减伤
  if (b.hp <= 0) { b.state = 'broken'; showToast('路障被撞开了！', 1.8); Sfx.breakW(); FX.parts.push({ x: b.x, y: 0.5, vx: rand(-2, 2), vy: rand(1, 3), col: '#b58a52', t: 0.6, life: 0.6, size: 4 }); }
}

// ============================== 玩家战斗 ==============================
function aimAngle() { const px = P.x * PPM - camX, py = GY - 1.15 * PPM; return Math.atan2(mouse.y - py, mouse.x - px); }
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
const playerFacing = () => Math.cos(P.aim) >= 0 ? 1 : -1;

function tryAttack() {
  if (P.attackCd > 0 || P.dead || S.panel || S.phase !== 'playing' || S.sceneId === 'safehouse' || !world) return;
  if (P.useT > 0) { showToast('正在使用物品……先站稳', 1.2); return; }
  if (P.crouch) P.crouch = false;   // 出手即暴露：攻击自动起身
  const id = S.weaponId, w = WEAPONS[id];
  if (!weaponUsable(id)) {
    showToast(w.kind === 'melee' ? `「${w.name}」已损毁——回安全屋工作台维修` : '武器不可用', 2.2); Sfx.deny(); S.weaponId = nextUsableWeapon(id); return;
  }
  if (w.kind === 'melee') { meleeAttack(); return; }
  if (P.reloading) return;
  const st = S.weapons[id];
  if (st.jammed) { showToast('卡壳了！按 R 排除故障', 1.6); Sfx.deny(); return; }
  if (st.mag <= 0) {
    if (!startReload()) { if (!P._dryT || gameT - P._dryT > 1.0) { Sfx.empty(); showToast(`${ITEMS[w.ammo].name} 不足`, 1.4); P._dryT = gameT; } }
    return;
  }
  gunAttack();
}

function meleeAttack() {
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  // v4：体力系统 —— 挥砍消耗体力（越重越耗）；体力越低挥舞越慢（攻击冷却 × stamSlow）
  const stamCost = id === 'fists' ? 2 : meleeStamCost(id);
  spendStamina(stamCost);
  P.attackCd = fireRateOf(id) * stamSlow() * (S.fatigue > 70 ? 1.12 : 1); P.attackAnim = 0.26; P.attackSide = (P.attackSide || 1) * -1;
  if (S.stamina <= 0) FX.floaters.push({ x: P.x, y: 2.3, text: '体力不足·挥砍变慢', col: '#ffd24a', t: 0.8, life: 0.8, size: 13 });
  // v5：近战武器分「利器 / 钝器」——按武器类型决定小幅挥舞范围（弧宽/长度/击退/硬直），力量与天赋可小幅提升
  const wtype = wtypeOf(id);
  const reach = meleeReachOf(id); const arcHalf = meleeArcOf(id);
  let hits = 0, backstabbed = false; const knock = (w.knock || 1) * (wtype === 'blunt' ? 1.25 : 0.9) * (1 + v5T('worker_knock') * 0.25);
  for (const z of zombies) {
    if (z.dead) continue;
    const d = ZOMBIES[z.type]; const zc = d.h * 0.55;
    const dx = z.x - P.x;
    if (Math.abs(dx) > reach + d.radius) continue;
    // 以玩家胸口为原点，检查丧尸中心是否在挥砍弧内（前方 ±1.05 弧度）
    const az = Math.atan2(zc - 1.05, dx);
    if (Math.abs(angDiff(az, -P.aim)) > arcHalf) continue;
    // 潜行背刺：目标尚未发现玩家（巡逻/调查/硬直）且玩家位于其背后 → 2.6 倍伤害、近乎无声、额外经验
    const unaware = z.state === 'patrol' || z.state === 'investigate' || z.stun > 0;
    const behind = sign(dx || 1) === z.facing;      // 丧尸面朝方向与“丧尸→玩家”的背离方向一致 => 玩家在背后
    const back = unaware && behind && !d.boss;
    let dmg = w.dmg * damageMul(id) * rand(0.92, 1.08);
    if (wtype === 'blade') dmg *= 1.10;       // 利器：伤害更高、更省体力（见 meleeStamCost）
    const headCrit = Math.random() < (0.08 + S.attrs.per * 0.02 + v5T('gen_eagle') * 0.08);
    const crit = headCrit || Math.random() < critChance() * 0.5; if (crit) dmg *= CRIT_MUL; if (headCrit) dmg *= 1.12;
    if (back) { dmg *= 2.6 * v5BackstabMul(); backstabbed = true; }
    // 厚皮丧尸：非暴击且非背刺时按护甲比例减伤
    if (z.armor > 0 && !crit && !back) dmg *= (1 - z.armor * (wtype === 'blunt' ? 0.6 : 1));   // 钝器破甲更有效
    damageZombie(z, dmg, back ? 'backstab' : (headCrit && crit ? 'head' : 'melee'), crit); hits++;
    // v4 物理反馈：命中击退（速度衰减模拟）+ 受击硬直；重武器 / 暴击 / 背刺更强；厚皮与 Boss 抗性高
    const dir = sign(dx || playerFacing()); const kbRes = d.boss ? 0.22 : z.type === 'brute' ? 0.45 : 1;
    z.kbv += dir * knock * (crit ? 8.5 : 6.5) * kbRes * (back ? 1.15 : 1);
    z.kbH = Math.max(z.kbH || 0, d.boss ? 0 : z.type === 'brute' ? 0.08 : 0.22 + Math.min(0.25, knock * 0.08));
    z.stun = Math.max(z.stun, (back ? 0.7 : id === 'sledge' ? 0.6 : id === 'axe' ? 0.42 : id === 'machete' ? 0.3 : id === 'bat' ? 0.26 : 0.12) * (wtype === 'blunt' ? 1.3 : 0.85) * (d.boss ? 0.35 : z.type === 'brute' ? 0.65 : 1));
    z.windup = 0; z.flash = 0.14; z.hitFx = 0.16;
    if (z.type !== 'brute' && !d.boss) z.x = clamp(z.x + dir * 0.18, 2.2, world.len - 0.9);
  }
  FX.slashes.push({ x: P.x, ang: P.aim, reach, t: 0.2, life: 0.2, side: P.attackSide || 1, back: backstabbed });
  if (backstabbed) {
    S.backstabs += 1; Sfx.backstab();
    FX.floaters.push({ x: P.x, y: 2.15, text: '背刺！', col: '#9fffc0', t: 0.9, life: 0.9, size: 22 });
    emitNoise(P.x, 1.2, 'step', 0);     // 背刺近乎无声
  } else { Sfx.swing(); emitNoise(P.x, Math.min(2.4, reach), 'step', 0); }
  if (hits > 0) { hitStop = Math.max(hitStop, backstabbed ? 0.075 : 0.04); shake = Math.max(shake, backstabbed ? 6 : id === 'sledge' ? 8 : 3.2); }
  if (hits > 0 && id !== 'fists') {
    st.dur = Math.max(0, st.dur - 1 / (1 + skillLv('melee') * 0.06));
    if (st.dur <= 0) { showToast(`「${w.name}」损毁了！切换其他武器或回安全屋维修`, 2.6); Sfx.breakW(); S.weaponId = nextUsableWeapon(id); }
  }
}

function startReload() {
  if (P.reloading || P.dead || P.useT > 0) return false;
  if (S.sceneId === 'safehouse') return false;
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  if (w.kind !== 'gun') return false;
  if (st.jammed) { P.reloading = true; P.reloadKind = 'unjam'; P.reloadTotal = 0.8; P.reloadT = 0.8; Sfx.reload(); if (Sfx.gunClick) Sfx.gunClick(); return true; }
  if (st.mag >= magSize(id)) return false;
  if ((S.bag[w.ammo] || 0) <= 0) { showToast(`没有 ${ITEMS[w.ammo].name} 了`, 1.6); Sfx.empty(); return false; }
  P.reloading = true; P.reloadKind = 'reload'; P.reloadTotal = reloadTimeOf(id); P.reloadT = P.reloadTotal; Sfx.reload(); if (Sfx.gunClick) Sfx.gunClick(); return true;
}
function finishReload() {
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  P.reloading = false;
  if (P.reloadKind === 'unjam') { st.jammed = false; showToast('故障排除', 1.2); Sfx.click(); return; }
  const need = magSize(id) - st.mag; const have = S.bag[w.ammo] || 0; const take = Math.min(need, have);
  if (take > 0) { st.mag += take; takeItem(w.ammo, take); Sfx.reloadDone(); }
}

function gunAttack() {
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  P.attackAnim = 0.14;
  V7_HIT = 'gun';
  if (Math.random() < jamChanceOf(id)) { st.jammed = true; P.attackCd = 0.3; Sfx.jam(); showToast('枪械卡壳！按 R 排除故障', 2.2); shake = Math.max(shake, 3); return; }
  P.attackCd = fireRateOf(id) * (stamSlow() > 1 ? 1.12 : 1); if (!(typeof v13SaveAmmo === 'function' && v13SaveAmmo(id))) st.mag -= 1;
  spendStamina(w.auto ? 0.9 : 1.6);     // v4：开枪也耗一点体力（连续压制会喘）
  const ang = P.aim; const side = playerFacing();
  const mx = P.x + Math.cos(ang) * 0.9, myUp = 1.18 - Math.sin(ang) * 0.5;   // 枪口（屏幕 y 向下 → 世界向上取反）
  const sp = spreadOf(id); const baseDmg = w.dmg * damageMul(id);
  const nr = noiseOf(id); const silentShot = nr <= 4.5;
  const hitKind = silentShot ? 'silent' : 'gun';
  const pellets = w.pellets || 1;
  for (let i = 0; i < pellets; i++) {
    const a = ang + (Math.random() - 0.5) * 2 * sp * (pellets > 1 ? 2.2 : 1);
    const dx = Math.cos(a), dy = -Math.sin(a);       // 世界向上坐标下的方向（dy>0 向上）
    const range = w.range * 1.1; let px = mx, py = myUp; const hitSet = new Set(); let pierce = (w.pierce || 1) + (typeof v13PierceBonus === 'function' ? (v13PierceBonus(id) || 0) : 0);
    for (let t = 0.35; t <= range; t += 0.16) {
      px = mx + dx * t; py = myUp + dy * t;
      if (px < 1.6 || px > world.len - 0.3 || py < 0) break;
      // 子弹命中爆炸桶 → 直接引爆
      let hitBarrel = false;
      for (const f of world.fixtures) { if (f.type === 'barrel' && !f.gone && Math.abs(px - f.x) < 0.5 && py < 1.5) { explodeBarrel(f); hitBarrel = true; break; } }
      if (hitBarrel) { t = range + 1; break; }
      for (const z of zombies) {
        if (z.dead || hitSet.has(z)) continue;
        const zd = ZOMBIES[z.type]; const x2 = px - z.x;
        if (Math.abs(x2) > zd.radius * 1.12) continue;
        if (py < 0.05 || py > zd.h * 1.02) continue;
        hitSet.add(z);
        let dmg = baseDmg * rand(0.9, 1.1);
        // v5：头部判定 —— 弹着点落在头部区间（身高 80% 以上）触发爆头暴击（×2.15）；命中头部未暴击也有 1.16 倍伤害
        const isHead = py >= zd.h * 0.80;
        const hc = isHead ? v5HeadCritChance(id) : critChance() * 0.40;
        const crit = Math.random() < hc;
        if (isHead) { dmg *= crit ? 2.15 * (typeof v13HeadMul === 'function' ? v13HeadMul(id) : 1) : 1.16; if (crit) { S.headshots = (S.headshots || 0) + 1; } }
        else if (crit) dmg *= CRIT_MUL;
        // 厚皮丧尸护甲：非暴击时按护甲比例减伤
        if (z.armor > 0 && !crit) dmg *= (1 - z.armor);
        damageZombie(z, dmg, isHead && crit ? 'head' : hitKind, crit);
        if (typeof v13PostGunHit === 'function') v13PostGunHit(z, id, dmg);
        z.kbv += dx * (zd.boss ? 0.9 : z.type === 'brute' ? 1.6 : 3.2) * (1 + (w.recoil || 0.1) * 2) * (typeof v13GunKnockMul === 'function' ? v13GunKnockMul(id, z.type === 'brute' || z.boss ? 99 : 1) : 1);   // v4：子弹冲击力（击退）
        FX.parts.push({ x: px, y: py, vx: dx * rand(0.5, 2), vy: rand(0.5, 2.5), col: '#7a2020', t: 0.4, life: 0.4, size: rand(2, 3.5), grav: 8 });
        pierce--; if (pierce <= 0) { t = range + 1; break; }
      }
    }
    px = clamp(px, 1.7, world.len - 0.3);
    FX.tracers.push({ x1: mx, y1: myUp, x2: px, y2: Math.max(0, py), t: 0.09, life: 0.09, col: silentShot ? '#d8e8b0' : '#ffe2a0' });
    if (hitSet.size === 0) { if (!FX.wallHoles) FX.wallHoles = []; FX.wallHoles.push({ x: px, y: py, t: 14, r: Math.random(), seed: Math.random() }); if (FX.wallHoles.length > 60) FX.wallHoles.shift(); }
  }
  FX.slashes.push({ type: 'muzzle', x: mx, yUp: myUp, t: 0.07, life: 0.07, r: (w.recoil || 0.1) * 2.2 + 0.22, side });
  shake = Math.max(shake, Math.min(14, recoilOf(id) * 40));
  if (typeof v6OnShot === 'function') v6OnShot(id);
  // 逐武器差异化音效
  if (w.ammo === 'ammo12') Sfx.shootShotgun();
  else if (w.ammo === 'ammo556') Sfx.shootRifle();
  else if (w.auto) Sfx.shootSmg();
  else if (silentShot) Sfx.shootSilenced();
  else if (w.ammo === 'ammo357') Sfx.shootHeavy();
  else Sfx.shootPistol();
  // 抛壳：带重力与地面弹跳的弹壳粒子（v4：旋转 + 更长存留）
  for (let i = 0; i < Math.min(3, pellets); i++) FX.parts.push({ x: P.x + Math.cos(ang) * 0.5, y: 1.2, vx: -side * rand(1.4, 3.0), vy: rand(1.8, 3.4), col: '#e0b85a', t: 1.1, life: 1.1, size: 2.6, grav: 14, spin: rand(8, 18), rot: 0, shell: true });
  FX.parts.push({ x: mx, y: myUp, vx: Math.cos(ang) * 0.6, vy: 0.8, col: 'rgba(200,200,200,0.5)', t: 0.35, life: 0.35, size: 5, grav: -1.5, smoke: true });
  hitStop = Math.max(hitStop, 0.012);
  // 枪声：噪音半径（米）→ 吸引丧尸 / 后备丧尸 / 威胁值；消音射击威胁增益更低
  emitNoise(P.x, nr, 'gun', silentShot ? 0.8 + nr * 0.25 : 2 + nr * 0.42);
  P.noiseR = Math.max(P.noiseR, nr * 0.55); P.noiseHold = 0.45;
  // 枪械耐久：每次开火磨损
  st.dur = Math.max(0, st.dur - 0.35);
  S.noiseCount += 1;
}

function damageZombie(z, dmg, kind, crit) {
  if (z.dead) return false;
  if (typeof v9PreDamage === 'function') v9PreDamage(z, dmg, kind, crit);
  dmg = Math.max(1, dmg);
  z.hp -= dmg; z.flash = 0.12; z.hitFx = 0.18; hitStop = Math.max(hitStop, crit ? 0.045 : 0.022);
  shake = Math.max(shake, crit ? 5 : 2.2);
  FX.floaters.push({ x: z.x + rand(-0.15, 0.15), y: ZOMBIES[z.type].h + 0.15, text: (kind === 'backstab' ? '背刺 ' : kind === 'head' ? '爆头 ' : crit ? '暴击 ' : '') + Math.round(dmg), col: kind === 'backstab' ? '#9fffc0' : kind === 'head' ? '#ff7a4a' : crit ? '#ffd54a' : (kind === 'gun' || kind === 'silent') ? '#ff9a72' : '#f2f4f6', t: 0.85, life: 0.85, size: crit || kind === 'backstab' ? 26 : 18 });
  if (typeof v7HitSfx === 'function') v7HitSfx(kind, crit); else { Sfx.hit(); if (crit) Sfx.crit(); }
  if (z.state !== 'chase' && z.state !== 'attack' && z.state !== 'scream' && z.state !== 'charge') { z.state = 'chase'; z.alerted = true; }
  z.alert = 1; z.lastSeen = 0; z.lostT = 0;
  if (z.hp <= 0) {
    z.dead = true; z.hp = 0; S.kills += 1; z.deadT = 0; z.fallDir = sign(z.kbv || (P.x - z.x) || 1); z.kbH = Math.max(z.kbH || 0, z.type === 'brute' || z.boss ? 0.15 : 0.45);
    const dg = z.danger || 1;
    let xp = ZOMBIES[z.type].xp * (1 + 0.15 * (dg - 1)) * (z.xpMul || 1);
    if (kind === 'backstab') xp *= 1.5;         // 潜行击杀：额外经验
    if (typeof v9NoteKill === 'function') v9NoteKill(z, kind);
    addXP(xp);
    // 消音击杀 / 背刺：压低威胁值（潜行路线奖励）
    if (kind === 'silent' || kind === 'backstab') { addThreatFlat(-2.5); if (S.stealthKills !== undefined) S.stealthKills += (kind === 'backstab' ? 1 : 1); }
    questPush('kill', 1); questPush('clear:' + S.sceneId, 1);
    // 血泊贴花 + 血雾
    FX.decals.push({ x: z.x, r: rand(0.4, 0.7), a: 0.5, col: '#4a1212' });
    if (FX.decals.length > 36) FX.decals.shift();
    for (let i = 0; i < (crit ? 14 : 9); i++) FX.parts.push({ x: z.x, y: 0.7 + Math.random() * 0.6, vx: rand(-3.2, 3.2) + sign(z.kbv) * 1.2, vy: rand(0.6, 3.8), col: pick(['#6d1f1f', '#4a1515', '#8a2a2a', '#3a4a3c']), t: rand(0.45, 0.8), life: 0.8, size: rand(1.8, 4.5), grav: 11 });
    onZombieDeath(z, kind);
    return true;
  }
  return false;
}

// 特殊感染者：掉落稀有护具 + 电子元件 + 本街区遗物（若尚未持有）
function randHighArmor() {
  const pool = ARMOR_POOL[SCENES[S.sceneId].danger >= 4 ? 'checkpoint' : 'police'] || ARMOR_POOL.police;
  const row = weightedPick(pool.map(r => ({ def: r[0], w: r[1] })));
  const d = ARMOR_DEFS[row.def]; let affix = d.fixedAffix || null;
  if (!affix) affix = pick(['bite', 'light', 'silent', 'mil']);
  return { def: row.def, dur: Math.round(d.durMax * (affix === 'mil' ? 1.3 : 1)), affix };
}
function onZombieDeath(z, kind) {
  const d = ZOMBIES[z.type];
  if (z.type === 'special') {
    Sfx.roar(); shake = Math.max(shake, 12);
    const drops = [];
    { const ai = equipArmorInst(randHighArmor()); if (ai) drops.push(ai); }
    const c = randInt(2, 3); grantLoot('chip', c); drops.push('电子元件×' + c);
    const relicKey = RELIC_BY_DIST[S.sceneId];
    if (relicKey && !(S.bag[relicKey] > 0) && !(S.stash[relicKey] > 0)) { const g = grantLoot(relicKey, 1); if (g) drops.push(g); }
    else { const g = grantLoot('parts', 3); if (g) drops.push(g); }
    const g2 = grantLoot('ammo556', 4); if (g2) drops.push(g2);
    showToast('★ 特殊感染者倒下了！掉落：' + drops.join('、'), 4);
    FX.rings.push({ x: z.x, max: 8, t: 0.6, life: 0.6, kind: 'boom' });
    if (bossRef === z) bossRef = null;
  } else if (z.type === 'screamer') {
    FX.rings.push({ x: z.x, max: 5, t: 0.45, life: 0.45, kind: 'scream' });
  }
  // v4：普通丧尸掉落物改为「物理掉落」（小物品从尸体弹出、弹跳落地，走近自动吸附拾取）
  const dg = SCENES[S.sceneId].danger || 1;
  const dTable = [{ k: 'cloth', w: 30 }, { k: 'parts', w: 28 }, { k: 'bandage', w: 14 }, { k: 'rawfood', w: 12 }, { k: 'ammo9', w: 14, min: 2, max: 4 }];
  if (dg >= 2) dTable.push({ k: 'wood', w: 10, n: 1 }, { k: 'metal', w: 10 }, { k: 'ducttape', w: 6 });
  if (dg >= 3) dTable.push({ k: 'powder', w: 9 }, { k: 'chip', w: 7 }, { k: 'ammo357', w: 8, min: 2, max: 4 }, { k: 'ammo12', w: 6, min: 2, max: 3 });
  if (dg >= 4) dTable.push({ k: 'ammo556', w: 10, min: 3, max: 6 }, { k: 'medkit', w: 6 }, { k: 'vitamins', w: 5 });
  const dropChance = (z.type === 'brute' || z.type === 'screamer') ? 0.55 : 0.24;
  const nDrops = (z.type === 'brute' || z.type === 'screamer') ? 2 : 1;
  if (z.type !== 'special' && Math.random() < dropChance * clamp(diff().loot, 0.7, 1.3)) {
    for (let i = 0; i < nDrops; i++) { const r = weightedPick(dTable); spawnDrop(r.k, r.n || randInt(r.min || 1, r.max || 1), z.x + rand(-0.4, 0.4)); }
  }
  if (typeof v11OnZombieDeath === 'function') v11OnZombieDeath(z, kind);   // v11：近战击杀掉破损武器/零件/布料/书籍
}

function tryPush() {
  if (P.pushCd > 0 || P.dead || S.phase !== 'playing' || S.panel || S.sceneId === 'safehouse' || !world) return;
  spendStamina(PUSH_STAM);              // v4：推击消耗体力
  P.pushCd = 1.1 * (stamSlow() > 1 ? 1.15 : 1); P.pushAnim = 0.25; Sfx.push();
  if (P.useT > 0) cancelUse('推开丧尸，使用中断');
  const facing = playerFacing();
  // 推击本身也有物理：尘土粒子 + 轻微前冲
  for (let i = 0; i < 5; i++) FX.parts.push({ x: P.x + facing * 0.6, y: 0.25, vx: facing * rand(1, 3), vy: rand(0.3, 1.4), col: 'rgba(170,170,160,0.5)', t: 0.4, life: 0.4, size: rand(2, 4), grav: 3 });
  let any = false;
  for (const z of zombies) {
    if (z.dead) continue;
    const dx = z.x - P.x;
    if (Math.abs(dx) <= 2.05 && sign(dx) === facing) {
      const zd = ZOMBIES[z.type];
      // v4：推击 = 给丧尸一个击退速度（物理滑行衰减）+ 被打飞的小抛物线 + 硬直
      z.kbv = facing * (z.boss ? 2.4 : z.type === 'brute' ? 4.6 : 8.2);
      z.kbH = Math.max(z.kbH || 0, z.boss ? 0 : z.type === 'brute' ? 0.12 : 0.32);
      z.x = clamp(z.x + facing * 0.12, 2.2, world.len - 0.9);
      z.stun = Math.max(z.stun, z.boss ? 0.32 : z.type === 'brute' ? 0.5 : 0.9); z.windup = 0; z.hitFx = 0.12;
      for (let i = 0; i < 4; i++) FX.parts.push({ x: z.x, y: 0.9, vx: facing * rand(1, 2.5), vy: rand(0.6, 2), col: '#6d1f1f', t: 0.35, life: 0.35, size: rand(2, 3.5), grav: 9 });
      if (z.state === 'scream') { z.state = 'chase'; }
      if (z.state === 'patrol' || z.state === 'investigate') { z.state = 'chase'; z.alert = 1; }
      z.lastSeen = 0; z.lostT = 0; any = true;
      FX.floaters.push({ x: z.x, y: zd.h + 0.1, text: '推开', col: '#9fd8ff', t: 0.6, life: 0.6, size: 16 });
    }
  }
  // 推击也能打断正在蓄力的嘶吼/攻击（已包含在 stun 中）；对付普通丧尸还能把它们推离同伴
  emitNoise(P.x, 2.2, 'step', 0);
  if (any) shake = Math.max(shake, 2);
}

function wearArmor(amount) {
  const order = ['torso', 'legs', 'head', 'backpack'].filter(s => S.gear[s] && S.gear[s].dur > 0);
  if (!order.length) return;
  const each = amount / order.length;
  for (const s of order) { const inst = S.gear[s]; inst.dur = Math.max(0, inst.dur - each); }
}
// 受伤：kind = 'bite' 撕咬 / 'melee' 抓击 / 'charge' 冲撞 / 'hazard' 环境
function hurtPlayer(rawDmg, kind, fromZ, causeTxt) {
  if (P.invuln > 0 || P.dead) return;
  if (typeof v8Buff === 'function' && v8Buff('fortify') > 0) rawDmg *= 0.85;   // v8：Buff「铁壁」受到的伤害 −15%
  const gs = gearStats(); let dmg = rawDmg, bite = kind === 'bite';
  if (bite) dmg = rawDmg * (1 - Math.min(0.62, biteTotal() * 0.030));
  else if (kind === 'hazard') dmg = rawDmg;
  else dmg = rawDmg * (1 - Math.min(0.6, gs.armor * 0.035));
  if (kind !== 'hazard') dmg *= diff().zDmg;            // v4：难度影响丧尸造成的伤害
  dmg = Math.max(1, dmg * rand(0.9, 1.1));
  S.hp -= dmg; P.invuln = 0.5; hurtFlash = 0.55; shake = Math.max(shake, bite ? 7 : 4); Sfx.hurt();
  // v4 物理反馈：被击退（速度）+ 短硬直（移动变慢）；冲撞更狠
  const kbDir = fromZ ? sign(P.x - fromZ.x || 1) : -sign(P.x - 0.1);
  P.kb = kbDir * (kind === 'charge' ? 6.5 : bite ? 1.8 : 2.6); P.hurtStun = kind === 'charge' ? 0.32 : 0.12;
  hitStop = Math.max(hitStop, kind === 'charge' ? 0.06 : 0.03);
  S.lastDamageSrc = causeTxt || (bite ? '被丧尸撕咬' : kind === 'charge' ? '被特殊感染者撞飞' : kind === 'hazard' ? '环境伤害' : '被丧尸抓击');
  FX.floaters.push({ x: P.x, y: 2.0, text: '-' + Math.round(dmg), col: '#ff5a4a', t: 0.8, life: 0.8, size: 20 });
  FX.decals.push({ x: P.x, r: 0.25, a: 0.35, col: '#5a1414' });
  if (P.useT > 0) cancelUse('受到攻击，使用中断');
  if (bite) {
    wearArmor(1.0);
    // 概率感染：防咬值 / 体质越高越不容易中招；中招后感染值上升，≥60 低烧，≥100 高热（生命上限 −25%、休息消耗大增）
    const p = clamp(0.52 - biteTotal() * 0.022, 0.06, 0.52);
    if (Math.random() < p) {
      const add = Math.max(4, Math.round(randInt(16, 28) * v5InfectionMul() * (1 - (typeof v13InfRes === 'function' ? v13InfRes() : 0))));
      S.infection = clamp(S.infection + add, 0, 100);
      FX.floaters.push({ x: P.x, y: 2.25, text: `感染风险 +${add}`, col: '#c8ff6a', t: 1.0, life: 1.0, size: 15 });
      if (S.infection >= 100 && !P._infWarn) { P._infWarn = true; showToast('高热发作！生命上限 −25%、命中下降、休息消耗大增——快用抗生素 / 急救包', 3.6); }
      else showToast('被咬伤了！及时用消毒剂/抗生素降低感染（G 键用药）', 2.4);
    }
    // 概率流血（1~3 层，每层持续掉血）；概率疼痛（降低近战/射击精度）
    if (Math.random() < 0.4) { S.bleed = Math.min(3, S.bleed + randInt(1, 2)); if (!S.bleedT) S.bleedT = 18; showToast('伤口在流血！按 G 用绷带止血', 2.2); }
    S.pain = clamp(S.pain + randInt(12, 22), 0, 100);
    S.raidRisk = clamp(S.raidRisk + 1, 0, 100);
  } else if (kind !== 'hazard') {
    wearArmor(0.7);
    if (Math.random() < 0.25) S.pain = clamp(S.pain + randInt(5, 10), 0, 100);
  }
  if (S.bagUsed) { /* noop */ }
  if (S.hp <= 0) { S.hp = 0; die(S.lastDamageSrc); }
}

function die(cause) {
  if (P.dead) return;
  P.dead = true; S.deaths += 1;
  const causeTxt = cause || S.lastDamageSrc || '未知原因';
  S.lastDeathCause = causeTxt;
  // 死亡惩罚（不删档）：丢失一半随身物资、装备耐久 −25%、威胁/夜袭风险推进
  const lost = [];
  const lossFrac = diff().deathLoss;     // v4：难度决定死亡丢失比例（生存 1/4 · 标准 1/2 · 硬核 3/4）
  const v10Kept = [];
  for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n > 0) { if (typeof v15IsProtected === 'function' && v15IsProtected(k)) { v10Kept.push(`${ITEMS[k].name}×${n}`); continue; } const l = Math.ceil(n * lossFrac); const keep = n - l; if (keep > 0) S.bag[k] = keep; else delete S.bag[k]; lost.push(`${ITEMS[k].name}×${l}`); } }
  S.lastDeathKept = v10Kept.slice();
  for (const s of ARMOR_SLOTS) { const inst = S.gear[s]; if (inst) { inst.dur = Math.max(0, inst.dur - Math.max(1, Math.round(durMaxOf(inst) * 0.25))); } }
  for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) { const st = S.weapons[id]; if (!st || !st.owned) continue; st.jammed = false; if (WEAPONS[id].kind === 'melee') st.dur = Math.max(0, st.dur - 3); else st.dur = Math.max(0, st.dur - 10); }
  S.weaponId = nextUsableWeapon('fists');
  S.startThreat = 25;
  S.raidRisk = clamp(S.raidRisk + 15, 0, 100);
  S.bleed = 0; S.bleedT = 0; S.nausea = 0; S.pain = 20; S.painkiller = 0; S.fatigue = 0;
  S.infection = Math.min(S.infection, 60);
  S.stamina = stamMax(); P.kb = 0; P.hurtStun = 0; hitStop = 0; LOOTPOP = null; S.panel = null;   // v4：醒来体力回满、清空搜刮弹窗
  S.sceneId = 'safehouse';   // 存档落在安全屋（醒来）
  S.day += 1; S.hunger = clamp(S.hunger - 30, 20, 100);
  S.rest = clamp(S.rest + 40, 0, 100);
  S.result = {
    title: '你倒在了废墟中……', sub: '联合城不怜悯弱者。但余烬未熄——你会醒在安全屋的床上。',
    rows: [
      ['主要死因', causeTxt],
      ['丢掉了（未存入安全屋的物资）', `${lost.length ? lost.join('、') : '（身无长物）'} · 难度「${diff().name}」丢失 ${Math.round(lossFrac * 100)}%`],
      ['任务 / 关键道具（已保留）', v10Kept.length ? v10Kept.join('、') : '（身上没有任务道具）'], ['护具耐久', '−25%'], ['武器耐久', '近战 −3 / 枪械 −10'],
      ['威胁 / 夜袭', `明日开场威胁值 +25 · 夜袭风险 +15（当前 ${Math.round(S.raidRisk)}%）`], ['天数', `第 ${S.day} 天`], ['累计死亡', S.deaths + ' 次']
    ], btn: '回安全屋醒来', kind: 'death'
  };
  saveGame();
  S.phase = 'dead';
  Sfx.hurt();
}
