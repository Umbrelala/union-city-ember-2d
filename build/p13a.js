// =====================================================================================
//  v9 增量层（p13a）：多方向近战 2.0（5 方向 / 3 段独立参数 / 方向性命中反馈）
//                   + 丧尸出生过渡 / 受击方向反馈 / 倒地与起身
//                   + 击杀经验飘字 / 连杀 / 升级横幅数据 / 快捷栏 1-9 逻辑
//  说明：仅覆盖表现与方向判定；伤害倍率、耐久、体力、暴击、背刺、护甲减伤等沿用既有公式。
// =====================================================================================
const V9 = {
  xpShow: 0, xpFlash: 0, gain: 0, gainT: 0,
  banner: null, dot: 0, dotLv: 0,
  combo: 0, comboT: 0,
  qPick: 0, qPickI: -1, qcd: {},
  qCol: false, lastT: 0, muted: {}
};
let V9_XP_SRC = 'misc';

function v9SetSrc(s) { V9_XP_SRC = s || 'misc'; }

// ------------------------------ 1) 挥砍方向与每段独立参数 ------------------------------
// 方向：front 平挥横斩 / up 斜上挑 / down 斜下劈(下砸) / over 过顶重砸(第3段) / back 回身横扫 / heavy 蓄力重击
const V9_ARC = {
  front0: [-1.02, 0.72], front1: [0.70, -0.60],
  up0: [1.06, -1.40], up1: [1.0, -1.32],
  down0: [-1.38, 1.0], down1: [-1.3, 0.94], down2: [-1.52, 1.02],
  over: [-1.72, 1.08], back: [0.76, 3.02], heavy: [-1.52, 1.08]
};
const V9_DIR_LABEL = { front: '平挥', up: '斜上挑', down: '斜下劈', over: '过顶重砸', back: '回身横扫', heavy: '蓄力重击' };

function v9SwingParams(id, step, dir, heavy) {
  const w = V7_SWING[id] || V7_SWING.fists;
  const k = (w.arc || 2.05) / 2.05;
  let base, name, durF = 1.0, lunge = 1.0, kb = 1.0, tw = 1.0;
  if (heavy) { base = V9_ARC.heavy; name = dir === 'back' ? '回身重扫' : '蓄力重击'; durF = 1.42; lunge = 1.15; kb = 1.9; tw = 1.35; }
  else if (dir === 'back') { base = V9_ARC.back; name = step === 2 ? '回身重扫' : step === 1 ? '回身回斩' : '回身横扫'; durF = step === 2 ? 1.12 : 0.96; lunge = 0.8; kb = 1.18; tw = 1.1; }
  else if (dir === 'over') { base = V9_ARC.over; name = '过顶重砸'; durF = 1.2; lunge = 1.1; kb = 1.4; tw = 1.3; }
  else if (dir === 'up') { base = step === 1 ? V9_ARC.up1 : V9_ARC.up0; name = step === 1 ? '反手上挑' : '斜上挑'; durF = step === 1 ? 0.94 : 1.02; lunge = 0.85; kb = 0.95; tw = 1.05; }
  else if (dir === 'down') { base = step === 2 ? V9_ARC.down2 : step === 1 ? V9_ARC.down1 : V9_ARC.down0; name = step === 2 ? '重下砸' : step === 1 ? '斜劈' : '斜下劈'; durF = step === 2 ? 1.14 : 1.04; lunge = 1.05; kb = step === 2 ? 1.35 : 1.08; tw = 1.16; }
  else if (step === 1) { base = V9_ARC.front1; name = '反手横斩'; durF = 0.86; lunge = 0.9; kb = 1.0; tw = 1.02; }
  else if (step === 2) { base = V9_ARC.down2; name = '重下砸'; durF = 1.14; lunge = 1.08; kb = 1.35; tw = 1.2; }
  else { base = V9_ARC.front0; name = dir === 'down' ? '斜下劈' : dir === 'up' ? '斜上挑' : '平挥横斩'; durF = 1.0; lunge = 1.0; kb = 1.0; tw = 1.0; }
  const mid = (base[0] + base[1]) / 2;
  const a0 = mid + (base[0] - mid) * k, a1 = mid + (base[1] - mid) * k;
  const dur = w.dur * durF;
  return { a0, a1, dur, dir, step, heavy, name, col: w.col, thin: w.thin, tip: w.tip, kind: w.kind, chip: w.chip, lunge, kb, twist: tw, label: V9_DIR_LABEL[dir] || name };
}
// 以同名 function 覆盖 p11a 的 v7SwingParams（后声明者生效）
function v7SwingParams(id, step, dir, heavy) { return v9SwingParams(id, step, dir, heavy); }

// 方向判定：背后贴近 → 回身；否则按准星相对玩家胸口的角度（上/平/下）+ 段数
// 第 1 段：上=斜上挑 / 平=平挥 / 下=斜下劈；第 2 段：平=反手横斩；第 3 段：上/平=过顶重砸、下=重下砸
function v7PickDir(id, step, facing) {
  let behindNear = false;
  const reachB = meleeReachOf(id) + 0.6;
  if (world && world.len) for (const z of zombies) {
    if (z.dead) continue;
    const dx = z.x - P.x;
    if (dx * facing < -0.25 && Math.abs(dx) <= reachB + ZOMBIES[z.type].radius) { behindNear = true; break; }
  }
  if (behindNear) return 'back';
  const sx = P.x * PPM - camX, py = GY - 1.15 * PPM;
  const dxS = (mouse.x - sx) * facing, dyS = mouse.y - py;
  const a = Math.atan2(dyS, Math.abs(dxS) < 2 ? 2 : Math.abs(dxS));
  if (step === 2) return a < 0.5 ? 'over' : 'down';
  if (step === 1) return a < -0.5 ? 'up' : a > 0.5 ? 'down' : 'front';
  if (a < -0.5) return 'up';
  if (a > 0.5) return 'down';
  return 'front';
}

// 方向性命中反馈（上挑后仰浮空 / 下砸硬直倒地 / 回身打断扑咬 / 平挥击退）
function v9HitReact(z, dir, step, heavy, dirX, knock, d, kbRes, facing) {
  const kx = knock * 6.5 * kbRes;
  z.hitDir = dir;
  if (dir === 'up') {
    z.kbv += dirX * kx * 0.55; z.kbH = Math.max(z.kbH || 0, heavy ? 0.56 : 0.36); z.tiltBack = 1.05;
    z.stun = Math.max(z.stun, 0.34); z.kbHv = 0.4;
  } else if (dir === 'over' || (dir === 'down' && (step === 2 || heavy))) {
    z.kbv += dirX * kx * 1.25; z.kbH = Math.max(z.kbH || 0, heavy ? 0.64 : 0.34); z.tiltBack = 0.72;
    z.stun = Math.max(z.stun, heavy ? 0.62 : 0.5);
    if (!d.boss && z.type !== 'brute') z.knockT = Math.max(z.knockT || 0, heavy ? 1.05 : 0.9);
    z.kbHv = 0.34;
  } else if (dir === 'down') {
    z.kbv += dirX * kx * 1.02; z.kbH = Math.max(z.kbH || 0, 0.16); z.tiltBack = 0.5;
    z.stun = Math.max(z.stun, step === 1 ? 0.36 : 0.4); z.kbHv = 0.3;
  } else if (dir === 'back') {
    z.kbv += dirX * kx * 1.2; z.tiltBack = 0.52; z.stun = Math.max(z.stun, 0.42); z.kbHv = 0.36;
    // 回身横扫：打断正在前摇的扑咬 / 冲锋 / 嘶吼
    if (z.state === 'attack' || z.state === 'scream' || z.state === 'charge' || (z.windup || 0) > 0) {
      z.state = 'chase'; z.windup = 0; z.chargeT = 0; z.screamT = 0; z.atkCd = Math.max(z.atkCd || 0, 0.95);
      FX.floaters.push({ x: z.x, y: d.h + 0.55, text: '打断扑咬！', col: '#ffe2a0', t: 0.95, life: 0.95, size: 18 });
      Sfx.crit && Sfx.crit();
      shake = Math.max(shake, 6.5);
    }
  } else {
    z.kbv += dirX * kx; z.tiltBack = 0.4; z.stun = Math.max(z.stun, 0.26); z.kbHv = 0.3;
  }
  z.kbv = clamp(z.kbv, -9.5, 9.5);
}

// 近战核心（v9 重制）：方向 / 3 段（独立起手-结束角、倍率、体力、击退、顿帧）/ 蓄力
function meleeAttack(chargeF, forcedDir) {
  chargeF = chargeF || 0; const heavy = chargeF > 0;
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  let step = (!heavy && (P.comboT || 0) > 0) ? (((P.comboStep || 0) + 1) % 3) : 0;
  const facing = playerFacing();
  const dir0 = forcedDir || v7PickDir(id, heavy ? 0 : step, facing);
  const dir = heavy ? (dir0 === 'back' ? 'back' : 'heavy') : dir0;
  const sp = v9SwingParams(id, step, dir, heavy);
  // ---- 体力：各段独立消耗（2 段略省 / 3 段重击更耗），蓄力重击 ×2.1 ----
  const baseCost = id === 'fists' ? 2 : meleeStamCost(id);
  const stepCost = heavy ? V7_CHARGE.costMul : step === 2 ? 1.22 : step === 1 ? 0.94 : 1.0;
  spendStamina(baseCost * stepCost);
  const slow = stamSlow();
  const anim = sp.dur * (slow > 1 ? 1.12 : 1) * (S.fatigue > 70 ? 1.06 : 1);
  P.attackAnim = anim; P.attackDur = anim;
  P.attackCd = Math.max(fireRateOf(id) * slow * (S.fatigue > 70 ? 1.12 : 1) * (heavy ? 1.12 : 1), anim * 0.92);
  P.comboStep = heavy ? 0 : step; P.comboT = anim + 0.64;
  P.attackDir = dir; P.attackStep = heavy ? 3 : step; P.attackHeavy = heavy; P.attackChargeF = chargeF;
  P.attackSide = sp.a1 >= sp.a0 ? -1 : 1;
  P.swing = sp; P.trail = []; P.trailOn = true;
  if (S.stamina <= 0) FX.floaters.push({ x: P.x, y: 2.3, text: '体力不足·挥砍变慢', col: '#ffd24a', t: 0.8, life: 0.8, size: 13 });
  // ---- 命中判定：按本段弧线（含方向）判定扇区 ----
  const wtype = wtypeOf(id);
  const stepMul = heavy ? 1.36 : step === 2 ? 1.34 : step === 1 ? 1.02 : 1.0;
  const chargeMul = heavy ? 1 + 0.5 * clamp(chargeF, 0.45, 1) : 1;
  const reach = meleeReachOf(id) * (heavy ? 1.12 : step === 2 ? 1.05 : 1) + (typeof v13MeleeReachBonus === 'function' ? v13MeleeReachBonus(id, heavy) : 0);
  const knock = (w.knock || 1) * (wtype === 'blunt' ? 1.25 : 0.9) * (1 + v5T('worker_knock') * 0.25) * (heavy ? 1.9 : step === 2 ? 1.35 : dir === 'back' ? 1.18 : sp.kb || 1) * (typeof v13SkillKnockMul === 'function' ? v13SkillKnockMul(id, heavy) : 1);
  const stunMul = (heavy ? 1.65 : step === 2 ? 1.3 : step === 1 ? 0.92 : 1) * (dir === 'back' ? 1.1 : 1);
  const lo = Math.min(sp.a0, sp.a1) - 0.34, hi = Math.max(sp.a0, sp.a1) + 0.34;
  V7_HIT = id; let hits = 0, backstabbed = false, interrupted = 0;
  for (const z of zombies) {
    if (z.dead) continue;
    const d = ZOMBIES[z.type]; const zc = d.h * 0.55;
    const dx = z.x - P.x; if (Math.abs(dx) > reach + d.radius + 0.35) continue;
    const hx = dx * facing, dyUp = zc - 1.02;
    const th = Math.atan2(-dyUp, hx);
    const inArc = (th >= lo && th <= hi) || (th + Math.PI * 2 >= lo && th + Math.PI * 2 <= hi) || (th - Math.PI * 2 >= lo && th - Math.PI * 2 <= hi);
    const sweep = (typeof v13SweepActive === 'function' && v13SweepActive(id, heavy || step === 2));
    if (!inArc && !sweep) continue;
    const dist = Math.hypot(hx, dyUp * 0.9); if (dist > reach + d.radius) continue;
    const unaware = z.state === 'patrol' || z.state === 'investigate' || z.stun > 0;
    const behind = sign(dx || 1) === z.facing;
    const back = unaware && behind && !d.boss;
    let dmg = w.dmg * damageMul(id) * rand(0.92, 1.08) * stepMul * chargeMul * (typeof v11BrokenMul === 'function' ? v11BrokenMul(id) : 1) * (heavy ? 1 + v5T('worker_heavy') * 0.10 : 1);   // v11：破损 40% / 重击专精
    if (wtype === 'blade') dmg *= 1.10;
    if (typeof v13MeleeDmgMul === 'function') dmg *= v13MeleeDmgMul(id, heavy, step);
    const headCrit = Math.random() < (0.08 + S.attrs.per * 0.02 + v5T('gen_eagle') * 0.08);
    const crit = headCrit || Math.random() < critChance() * 0.5; if (crit) dmg *= CRIT_MUL; if (headCrit) dmg *= 1.12;
    if (back) { dmg *= 2.6 * v5BackstabMul(); backstabbed = true; }
    if (z.armor > 0 && !crit && !back) dmg *= (1 - z.armor * (wtype === 'blunt' ? 0.6 : 1) * (heavy && typeof v13ArmorPierceMul === 'function' ? v13ArmorPierceMul(heavy) : 1));
    const wasWindup = z.state === 'attack' || z.state === 'scream' || z.state === 'charge';
    damageZombie(z, dmg, back ? 'backstab' : (headCrit && crit ? 'head' : 'melee'), crit); hits++;
    const dirX = sign(dx || facing); const kbRes = d.boss ? 0.22 : z.type === 'brute' ? 0.45 : 1;
    const kbMul = heavy ? 1.28 : 1;
    v9HitReact(z, dir, step, heavy, dirX, knock * kbMul * (crit ? 1.3 : 1), d, kbRes, facing);
    if ((dir === 'back' || (heavy && Math.abs(dx) < 1.2)) && wasWindup && z.state === 'chase') interrupted++;
    const kbHv = heavy ? 0.42 : step === 2 ? 0.3 : 0.22;
    z.kbH = Math.max(z.kbH || 0, kbHv + Math.min(0.25, knock * 0.08)); z.kbHv = z.kbHv || 0.3;
    const baseStun = id === 'sledge' ? 0.6 : id === 'axe' ? 0.42 : id === 'machete' ? 0.3 : id === 'bat' ? 0.26 : 0.12;
    z.stun = Math.max(z.stun, baseStun * stunMul * (wtype === 'blunt' ? 1.3 : 0.85) * (d.boss ? 0.35 : z.type === 'brute' ? 0.65 : 1));
    z.windup = 0; z.flash = 0.16; z.hitFx = 0.18;
    if (z.type !== 'brute' && !d.boss) z.x = clamp(z.x + dirX * (heavy ? 0.34 : 0.2), 2.2, world.len - 0.9);
    // 方向性血雾：上挑向上抛 / 下砸向下压 / 回身向身后扫
    const vxDir = dirX * (0.8 + step * 0.25 + (heavy ? 0.8 : 0));
    const vyBias = dir === 'up' ? 1.5 : (dir === 'down' || dir === 'over' || heavy) ? -0.25 : 0.55;
    const pn = heavy ? 12 : step === 2 ? 8 : 3;
    for (let k = 0; k < pn; k++) FX.parts.push({ x: z.x - dirX * d.radius * 0.5, y: zc + rand(-0.25, 0.3), vx: vxDir * rand(0.9, 2.2), vy: rand(0.3, 2.2) + vyBias, col: pick(['#7a2020', '#5a1717', '#962c2c']), t: rand(0.32, 0.6), life: 0.6, size: rand(2, 4.2), grav: 10 });
    if (sp.chip && wtype === 'blunt' && !back) { for (let k = 0; k < 3; k++) FX.parts.push({ x: z.x, y: zc + rand(-0.2, 0.3), vx: vxDir * rand(0.6, 1.8), vy: rand(0.8, 2.4), col: sp.chip, t: rand(0.3, 0.5), life: 0.5, size: rand(1.6, 3), grav: 12 }); }
  }
  V7_HIT = id;
  // ---- 音效 / 噪音 / 打击感（每段独立顿帧 + 震屏） ----
  if (backstabbed) {
    S.backstabs += 1; Sfx.backstab();
    FX.floaters.push({ x: P.x, y: 2.15, text: '背刺！', col: '#9fffc0', t: 0.9, life: 0.9, size: 22 });
    emitNoise(P.x, 1.2, 'step', 0);
  } else { v7SwingSfx(id, heavy); emitNoise(P.x, Math.min(heavy ? 3.4 : 2.4, reach), 'step', 0); }
  if (heavy) FX.floaters.push({ x: P.x, y: 2.4, text: '过顶重击！', col: '#ffb060', t: 0.8, life: 0.8, size: 20 });
  else if (dir === 'back' && hits > 0 && !interrupted) FX.floaters.push({ x: P.x, y: 2.35, text: '回身横扫！', col: '#ffe2a0', t: 0.8, life: 0.8, size: 18 });
  else if (step === 1 && hits > 0) FX.floaters.push({ x: P.x, y: 2.3, text: sp.name + ' · 连击 2', col: '#d8ecff', t: 0.6, life: 0.6, size: 15 });
  else if (step === 2 && hits > 0 && !interrupted) FX.floaters.push({ x: P.x, y: 2.3, text: sp.name + ' · 连击 3', col: '#ffd27a', t: 0.7, life: 0.7, size: 17 });
  else if (dir === 'up' && hits > 0) FX.floaters.push({ x: P.x, y: 2.3, text: '上挑 · 后仰', col: '#bfe6ff', t: 0.55, life: 0.55, size: 14 });
  if (hits > 0) {
    const stop = heavy ? 0.09 + chargeF * 0.02 : step === 2 ? 0.07 : backstabbed ? 0.075 : dir === 'back' ? 0.06 : dir === 'up' ? 0.045 : dir === 'down' ? 0.058 : 0.045;
    hitStop = Math.max(hitStop, stop);
    const shk = (id === 'sledge' ? 8 : id === 'axe' ? 5.6 : 3.4) + (heavy ? 3.4 : step === 2 ? 2.4 : dir === 'over' ? 2.6 : 0) + (backstabbed ? 2.6 : 0);
    shake = Math.max(shake, shk);
  }
  if (hits > 0 && id !== 'fists') {
    if (typeof v11MeleeWear === 'function') { v11MeleeWear(id, step, heavy); v11WeaponBroken(id); }   // v11：普通命中 0.25~0.5 耐久；归零→破损(40% 伤害)，不消失不自动换
    else { st.dur = Math.max(0, st.dur - 1 / (1 + skillLv('melee') * 0.06)); if (st.dur <= 0) { showToast(`「${w.name}」损毁了！切换其他武器或回安全屋维修`, 2.6); Sfx.breakW(); S.weaponId = nextUsableWeapon(id); } }
  }
  P.chargeT = 0;
  return { dir, step, heavy, hits, name: sp.name };
}

// ------------------------------ 2) 丧尸：出生过渡 / 受击方向 / 倒地与起身 ------------------------------
// 由 p4 updateZombie 头部钩子调用；返回 true 表示本帧跳过 AI（出生过渡 / 倒地中）
function v9PreZombie(z, dt) {
  if (z.spawnT == null) z.spawnT = Math.abs(z.x - P.x) > 2.0 ? 0 : 1;
  if (z.spawnT < 1) {
    z.spawnT = Math.min(1, z.spawnT + dt * 2.5);
    z.anim += dt * 6.5; z.flash = Math.max(0, (z.flash || 0) - dt); z.hitFx = Math.max(0, (z.hitFx || 0) - dt);
    if (Math.random() < dt * 16) FX.parts.push({ x: z.x + rand(-0.25, 0.25), y: 0.08, vx: rand(-0.9, 0.9), vy: rand(0.5, 1.4), col: 'rgba(160,156,144,0.55)', t: rand(0.3, 0.55), life: 0.55, size: rand(2, 4.2), grav: 3 });
    if (z.spawnT < 1) return true;
  }
  if (z.tiltBack > 0) z.tiltBack = Math.max(0, z.tiltBack - dt * 3.4);
  if (z.knockT > 0) {
    z.knockT -= dt; z.windup = 0; z.flash = Math.max(0, (z.flash || 0) - dt); z.hitFx = Math.max(0, (z.hitFx || 0) - dt);
    if (Math.abs(z.kbv) > 0.1) { z.x = clamp(z.x + z.kbv * dt, 2.3, world.len - 0.9); z.kbv -= sign(z.kbv) * Math.min(Math.abs(z.kbv), 24 * dt); } else z.kbv = 0;
    if (z.knockT > 0.4) { z.kbH = 0; z.stun = Math.max(z.stun || 0, 0.4); return true; }   // 倒地不起
    z.stun = Math.max(z.stun || 0, 0.1);
  }
  return false;
}

// p3 damageZombie 头部钩子：爆头/暴击的额外血雾与奖励飘字（不改伤害公式）
function v9PreDamage(z, dmg, kind, crit) {
  const d = ZOMBIES[z.type] || ZOMBIES.walker; const hy = (d.h || 1.8) * 0.86;
  if (kind === 'head') {
    for (let k = 0; k < 14; k++) FX.parts.push({ x: z.x + rand(-0.08, 0.08), y: hy + rand(-0.08, 0.08), vx: rand(-2.9, 2.9), vy: rand(0.6, 3.6), col: pick(['#a01c1c', '#7a1414', '#c93030', '#e8dcc0']), t: rand(0.35, 0.72), life: 0.72, size: rand(2, 4.6), grav: 12 });
    V9.curTarget = z; addXP(Math.max(2, Math.round(3 * diff().xp)), 'head'); V9.curTarget = null;
  } else if (crit) {
    for (let k = 0; k < 8; k++) FX.parts.push({ x: z.x, y: hy - 0.15 + rand(-0.14, 0.14), vx: rand(-2.2, 2.2), vy: rand(0.5, 2.8), col: pick(['#a01c1c', '#7a1414', '#c93030']), t: rand(0.32, 0.62), life: 0.62, size: rand(2, 4.2), grav: 12 });
    V9.curTarget = z; addXP(Math.max(1, Math.round(2 * diff().xp)), 'crit'); V9.curTarget = null;
  }
}

// p3 击杀分支钩子：记录被击杀者位置/类型，连杀计数
function v9NoteKill(z, kind) {
  const d = ZOMBIES[z.type] || ZOMBIES.walker;
  V9.lastKill = { x: z.x, y: (d.h || 1.8) + 0.32, type: z.type, yup: d.h || 1.8 };
  V9_XP_SRC = 'kill';
  V9.combo = (V9.comboT > 0 ? V9.combo : 0) + 1; V9.comboT = 6.5;
  if (V9.combo >= 3) {
    FX.floaters.push({ x: P.x, y: 2.62, text: TH.horde ? `尸潮击杀 ×${V9.combo}` : `${V9.combo} 连杀！`, col: '#ffb44a', t: 1.15, life: 1.15, size: 19 });
  } else if (V9.combo === 2) {
    FX.floaters.push({ x: P.x, y: 2.55, text: '2 连杀', col: '#ffd88a', t: 0.75, life: 0.75, size: 15 });
  }
}

// 首次搜刮奖励（p4 onInteract loot 分支钩子）
function v9FirstLoot(n) {
  if (!S.flags) S.flags = {};
  const k = 'v9first_' + S.sceneId + '_' + n.id;
  if (S.flags[k]) return;
  S.flags[k] = true;
  addXP(Math.max(4, Math.round(6 * diff().xp)), 'loot');
}

// ------------------------------ 3) 经验飘字 / 连杀 / 升级 ------------------------------
const V9_KILL_COL = { walker: '#9fd8ff', runner: '#7fe8c0', brute: '#ffb060', screamer: '#ff8ae0', special: '#ff6a5a' };
function v9XpFloater(n, src) {
  if (!(n > 0)) return;
  const txt = '+' + n + ' EXP';
  if (src === 'kill' && V9.lastKill) {
    const k = V9.lastKill;
    FX.floaters.push({ x: k.x, y: k.y, col: V9_KILL_COL[k.type] || '#bfe3ff', text: txt + (V9.combo >= 2 ? '  ×' + V9.combo : ''), t: 1.15, life: 1.15, size: V9.combo >= 3 ? 19 : 17 });
  } else if (src === 'head' || src === 'crit') {
    const z = (typeof V9.curTarget === 'object' && V9.curTarget) || null;
    FX.floaters.push({ x: z ? z.x : P.x + rand(-0.2, 0.2), y: z ? (ZOMBIES[z.type].h || 1.8) + (src === 'head' ? 0.52 : 0.3) : 2.5, col: src === 'head' ? '#ff9a5a' : '#ffd54a', text: txt + (src === 'head' ? ' 爆头' : ' 暴击'), t: 0.95, life: 0.95, size: 14 });
  } else if (src === 'lock') {
    FX.floaters.push({ x: P.x, y: 2.5, col: '#ffd66a', text: txt + ' 开锁', t: 1.2, life: 1.2, size: 18 });
  } else if (src === 'horde') {
    FX.floaters.push({ x: P.x, y: 2.6, col: '#ff8a6a', text: txt + ' 尸潮生存', t: 1.35, life: 1.35, size: 21 });
  } else if (src === 'quest') {
    FX.floaters.push({ x: P.x, y: 2.55, col: '#9fe8a0', text: txt + ' 任务', t: 1.25, life: 1.25, size: 19 });
  } else if (src === 'loot') {
    FX.floaters.push({ x: P.x, y: 2.45, col: '#8fd8ff', text: txt + ' 首次搜刮', t: 1.15, life: 1.15, size: 16 });
  } else {
    FX.floaters.push({ x: P.x, y: 2.4, col: '#ffe08a', text: txt, t: 1.1, life: 1.1, size: 16 });
  }
  V9.lastKill = null;
}

// 覆盖 p9 的 addXP：保留原有等级/属性点/技能点/天赋点规则，追加飘字、经验条高亮、升级横幅与少量回复
function addXP(n, src) {
  n = Math.max(0, Math.round(n));
  const s = src || V9_XP_SRC || 'misc'; V9_XP_SRC = 'misc';
  S.xp += n;
  if (n > 0) { V9.gain += n; V9.gainT = 1.0; V9.xpFlash = 1; v9XpFloater(n, s); if (s !== 'kill' && s !== 'head' && s !== 'crit' && s !== 'lock' && s !== 'quest' && s !== 'horde' && s !== 'loot' && !V9.muted.genericXp) { /* 其它来源由原逻辑的 toast 提示，这里仅显示飘字 */ } }
  let leveled = false, guard = 0;
  while (S.xp >= xpNext() && guard++ < 50) {
    S.xp -= xpNext(); S.level += 1; S.attrPoints += 1;
    const sp = Math.floor(10 * (1 + S.attrs.int * 0.1));
    S.skillPoints += sp; leveled = true;
    let tp = 0;
    if (S.level % 5 === 0) { S.talentPoints = (S.talentPoints || 0) + 2; tp = 2; }
    // 升级瞬间：恢复部分生命/体力
    S.hp = Math.min(maxHp(), S.hp + maxHp() * 0.35);
    S.stamina = Math.min(stamMax(), S.stamina + stamMax() * 0.5);
    V9.banner = { t: 0, dur: 1.1, hold: 3.0, lv: S.level, ap: 1, sp, tp };
    V9.dot = 1e9; V9.dotLv = S.level;
    V9.xpFlash = 1;
    if (Sfx.v9Level) Sfx.v9Level(); else Sfx.levelup && Sfx.levelup();
    FX.floaters.push({ x: P.x, y: 2.5, text: 'LEVEL UP!', col: '#ffe27a', t: 1.3, life: 1.3, size: 24 });
  }
  if (typeof checkStories === 'function') checkStories();
  return leveled;
}

// ------------------------------ 4) 快捷栏 1-9（绑定食物 / 医疗 / 武器） ------------------------------
const V9_QUICK_FOOD = ['dish_feast', 'dish_stew', 'dish_noodle', 'dish_roast', 'dish_soup', 'cooked', 'food', 'cleanwater', 'energybar'];
const V9_QUICK_MED = ['medkit', 'bandage', 'painkiller', 'anti', 'disinf'];
function v9QuickEnsure() {
  if (!Array.isArray(S.quick) || S.quick.length !== 9) { const q = Array.isArray(S.quick) ? S.quick.slice(0, 9) : []; while (q.length < 9) q.push(null); S.quick = q; }
  for (let i = 0; i < 9; i++) {
    const b = S.quick[i]; if (!b) continue; const p = String(b).split(':'); const k = p[0], id = p[1];
    if (k === 'w') { if (!(S.weapons[id] && S.weapons[id].owned)) S.quick[i] = null; }
    else if (k === 'i') { if (!ITEMS[id] || ((S.bag[id] || 0) <= 0 && !(S.weapons[id] && S.weapons[id].owned))) S.quick[i] = null; }
    else S.quick[i] = null;
  }
  const used = new Set(S.quick.filter(Boolean));
  const pool = [];
  for (const w of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) if (S.weapons[w] && S.weapons[w].owned) pool.push('w:' + w);
  for (const k of V9_QUICK_FOOD) if ((S.bag[k] || 0) > 0) pool.push('i:' + k);
  for (const k of V9_QUICK_MED) if ((S.bag[k] || 0) > 0) pool.push('i:' + k);
  for (const b of pool) { if (used.has(b)) continue; if (S.quickBan && S.quickBan[b]) continue; const i = S.quick.indexOf(null); if (i < 0) break; S.quick[i] = b; used.add(b); }   // v25：手动解除过的条目不再自动塞回
}
function v9QuickSlot(i) {
  v9QuickEnsure(); const b = S.quick[i]; if (!b) return null;
  const p = b.split(':'); return { kind: p[0], id: p[1], key: b };
}
function v9QuickUse(i) {
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false;
  const sl = v9QuickSlot(i);
  if (!sl) { showToast(`快捷栏 ${i + 1} 是空槽——在背包里选中物品点「绑定快捷栏」`, 1.5); return false; }
  if (S.sceneId === 'safehouse' && sl.kind === 'w') { showToast('安全屋里已收起武器，出门再切枪', 1.4); return false; }
  if (sl.kind === 'w') { if (S.weaponId === sl.id) return true; equipWeapon(sl.id); V9.qPick = 0.35; V9.qPickI = i; return true; }
  const id = sl.id, it = ITEMS[id]; if (!it) return false;
  if (P.useT > 0) { showToast('正在使用物品……', 1.0); return false; }
  if (it.kind === 'food' && S.hunger >= 98) { showToast('饱腹已满，吃不下', 1.3); Sfx.deny(); return false; }
  if ((typeof v14Avail === 'function' ? v14Avail(id) : (S.bag[id] || 0)) <= 0) { v9QuickEnsure(); return false; }
  if (it.kind === 'food' || it.kind === 'med' || it.kind === 'book' || V8_NEW_ITEMS[id]) {
    const ok = startUse(id); if (ok) { V9.qPick = 0.35; V9.qPickI = i; } return !!ok;
  }
  showToast(`「${it.name}」是材料，不能直接使用（可用于制作 / 维修 / 装填）`, 1.5); return false;
}
function v9QuickKey(justPressed) {
  if (S.phase !== 'playing' || S.panel || LOCK) return false;
  for (let i = 0; i < 9; i++) if (justPressed.has('Digit' + (i + 1))) { v9QuickUse(i); return true; }
  return false;
}
function v9BindQuick(id) {
  if (!id) return;
  id = String(id);                                   // v25：v12 背包/仓库面板传入的是带前缀的键（w:bat / i:canned / a:…）
  const _pm = id.match(/^([a-z]):(.+)$/); if (_pm) id = _pm[2];
  const _isWeapon = !!(WEAPONS[id] && S.weapons[id] && S.weapons[id].owned);
  if (!ITEMS[id] && !_isWeapon) {                    // 护具等不可放入快捷栏的条目
    const _ad = (typeof ARMOR_DEFS !== 'undefined') && ARMOR_DEFS[id];
    if (_ad) showToast(`「${_ad.name}」是护具，不能放进快捷栏（在背包里装备）`, 1.6);
    return;
  }
  if (_isWeapon) {
    v9QuickEnsure(); const key = 'w:' + id; const ex = S.quick.indexOf(key);
    if (ex >= 0) { showToast(`「${WEAPONS[id].name}」已在快捷栏 ${ex + 1}`, 1.4); return; }
    let i = S.quick.indexOf(null); if (i < 0) i = 8; S.quick[i] = key;
    showToast(`「${WEAPONS[id].name}」已绑定到快捷栏 ${i + 1}`, 1.5); Sfx.click && Sfx.click(); return;
  }
  const key = 'i:' + id;
  if (!Array.isArray(S.quick) || S.quick.length !== 9) v9QuickEnsure();
  const ex = S.quick.indexOf(key);
  if (ex >= 0) { S.quick[ex] = null; (S.quickBan = S.quickBan || {})[key] = 1; showToast(`已解除「${ITEMS[id].name}」的快捷栏绑定（可随时再点绑定）`, 1.5); Sfx.click && Sfx.click(); return; }
  if (S.quickBan) delete S.quickBan[key];
  v9QuickEnsure(); const ex2 = S.quick.indexOf(key);
  if (ex2 >= 0) { showToast(`「${ITEMS[id].name}」已在快捷栏 ${ex2 + 1}`, 1.4); return; }
  let i = S.quick.indexOf(null); if (i < 0) i = 8; S.quick[i] = key;
  showToast(`「${ITEMS[id].name}」已绑定到快捷栏 ${i + 1}`, 1.5); Sfx.click && Sfx.click();
}

// ------------------------------ 5) 动作路由 + 导出 ------------------------------
function v9OnAction(id, p) {
  if (typeof v15OnAction === 'function' && v15OnAction(id, p)) return true;
  if (typeof v11OnAction === 'function' && v11OnAction(id, p)) return true;   // v11：阅读/抄录/洗点
  if (id === 'v9_quick') { v9QuickUse(+p || 0); return true; }
  if (id === 'v9_bind') { v9BindQuick(S.invSel); return true; }
  if (id === 'v9_qfold') { V9.qCol = !V9.qCol; Sfx.click && Sfx.click(); return true; }
  if (id === 'v9_lvdot') { if (S.phase === 'playing') { S.panel = 'char'; mouse.down = false; V9.dot = 0; Sfx.open && Sfx.open(); } return true; }
  return false;
}

// v9 计时器（由 v9PostRender 每帧调用，纯表现状态）
function v9Tick(dt) {
  if (V9.xpFlash > 0) V9.xpFlash = Math.max(0, V9.xpFlash - dt * 2.0);
  if (V9.gainT > 0) V9.gainT = Math.max(0, V9.gainT - dt);
  if (V9.comboT > 0) { V9.comboT -= dt; if (V9.comboT <= 0) V9.combo = 0; }
  if (V9.qPick > 0) V9.qPick = Math.max(0, V9.qPick - dt);
  if (V9.banner) {
    V9.banner.t += dt;
    for (let i = 0; i < 9; i++) if (V9.qcd[i] > 0) V9.qcd[i] = Math.max(0, V9.qcd[i] - dt);
    if (V9.banner.t >= V9.banner.dur + V9.banner.hold) V9.banner = null;
  }
  const lim = (P && P.dead) ? 0 : 1e9;
  if (V9.dot > lim) V9.dot = lim;
  const target = clamp(S.xp / xpNext(), 0, 1);
  V9.xpShow = Math.abs(target - V9.xpShow) < 0.002 ? target : V9.xpShow + (target - V9.xpShow) * clamp(dt * 6, 0, 1);
  // 技能冷却（快捷栏显示用）：换枪/使用后的短暂公共冷却
  for (let i = 0; i < 9; i++) if (V9.qcd[i] > 0) V9.qcd[i] = Math.max(0, V9.qcd[i] - dt);
}
Object.assign(Sfx, {
  v9Level() {
    tone(523, 0.1, 'triangle', 0.06, 659); setTimeout(() => tone(659, 0.1, 'triangle', 0.06, 784), 90);
    setTimeout(() => tone(784, 0.12, 'triangle', 0.065, 1046), 180); setTimeout(() => tone(1046, 0.28, 'triangle', 0.07, 1318), 290);
    setTimeout(() => noiseBurst(0.25, 0.03, 5200, 3, 'bandpass'), 300);
  },
  v9HitDir(dir) { if (dir === 'up') tone(420, 0.08, 'triangle', 0.035, 720); else if (dir === 'down' || dir === 'over') { tone(88, 0.16, 'square', 0.07, 42); noiseBurst(0.12, 0.07, 300, 1); } }
});
try { if (typeof window !== 'undefined' && window.__UC) Object.defineProperty(window.__UC, 'V9', { get() { return V9; } }); } catch (e) { }