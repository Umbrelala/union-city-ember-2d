// =====================================================================================
//  v7 增量层（p11a）：多方向近战 / 3 段连击 / 蓄力重击 / 武器专属挥砍曲线
//  说明：后声明同名 function 覆盖旧实现（tryAttack / meleeAttack）。其余系统（伤害倍率、暴击、
//  背刺、护甲减伤、耐久、体力、噪音、威胁值）全部沿用原有数值逻辑，仅增加方向/段数/蓄力表现。
// =====================================================================================
let V7_HIT = null;            // 当前近战命中的武器 id（供 v7HitSfx 区分音效）

// 武器专属挥砍参数：dur 基础挥砍时长(s)、arc 相对弧宽(以 2.05 为基准)、tip 武器尖端距握把像素、kind 音色、col 刀光主色
const V7_SWING = {
  fists:   { dur: 0.20, arc: 1.45, tip: 16, kind: 'fist',  col: [255, 232, 200], thin: 0.26 },
  bat:     { dur: 0.30, arc: 2.05, tip: 66, kind: 'bat',   col: [255, 238, 208], thin: 0.34, chip: '#c9a86a' },
  pipe:    { dur: 0.27, arc: 1.95, tip: 58, kind: 'pipe',  col: [224, 230, 240], thin: 0.30 },
  axe:     { dur: 0.36, arc: 2.20, tip: 64, kind: 'axe',   col: [205, 232, 255], thin: 0.32, chip: '#cfe6ff' },
  machete: { dur: 0.22, arc: 1.75, tip: 60, kind: 'blade', col: [238, 248, 255], thin: 0.20 },
  sledge:  { dur: 0.46, arc: 2.45, tip: 72, kind: 'sledge', col: [255, 164, 84],  thin: 0.38 }
};
const V7_CHARGE = { min: 0.16, full: 0.56, costMul: 2.1 };
const V7_DIR_NAME = { front: '平挥', up: '上挑', down: '下砸', back: '回身', heavy: '重击' };

// 按（武器, 连击段, 方向, 是否蓄力）生成一次挥砍的弧线参数（本地画布角：0=正前，负=朝上，正=朝下）
function v7SwingParams(id, step, dir, heavy) {
  const w = V7_SWING[id] || V7_SWING.fists;
  const k = w.arc / 2.05;
  let base, name;
  if (heavy) { base = dir === 'back' ? [0.5, 3.0] : [-1.44, 1.04]; name = '蓄力重击'; }
  else if (dir === 'back') { base = [0.74, 2.94]; name = step === 2 ? '回身横扫' : '回身反击'; }
  else if (dir === 'up') { base = [0.96, -1.38]; name = '上挑'; }
  else if (dir === 'down') { base = [-1.42, 0.92]; name = '下砸'; }
  else if (step === 1) { base = [0.62, -0.56]; name = '反手横斩'; }
  else if (step === 2) { base = [-1.3, 0.86]; name = '重劈'; }
  else { base = [-1.0, 0.68]; name = '前斜劈'; }
  const mid = (base[0] + base[1]) / 2;
  const a0 = mid + (base[0] - mid) * k, a1 = mid + (base[1] - mid) * k;
  let dur = w.dur * (heavy ? 1.42 : step === 2 ? 1.14 : step === 1 ? 0.88 : 1);
  return { a0, a1, dur, dir, step, heavy, name, col: w.col, thin: w.thin, tip: w.tip, kind: w.kind, chip: w.chip };
}

// 方向判定：背后贴近敌人 → 回身；否则按鼠标/准星相对玩家的角度（上/平/下）+ 连击段数决定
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
  const a = Math.atan2(dyS, Math.abs(dxS) < 2 ? 2 : Math.abs(dxS) * sign(dxS || 1));
  if (step === 1) return 'front';
  if (step === 2) return a < -0.5 ? 'up' : 'down';
  if (a < -0.5) return 'up';
  if (a > 0.5) return 'down';
  return 'front';
}

// 挥砍音效（按武器/蓄力区分）
function v7SwingSfx(id, heavy) {
  if (heavy) { Sfx.heavySwing && Sfx.heavySwing(); return; }
  const k = (V7_SWING[id] || V7_SWING.fists).kind;
  if (k === 'bat') Sfx.swingBat && Sfx.swingBat();
  else if (k === 'axe' || k === 'sledge') Sfx.swingAxe && Sfx.swingAxe();
  else if (k === 'blade') Sfx.swingBlade && Sfx.swingBlade();
  else if (k === 'pipe') Sfx.swingPipe && Sfx.swingPipe();
  else Sfx.swingFist && Sfx.swingFist();
}
// 命中音效（球棒/铁管/锤=闷响，斧=劈裂，刀=切割，枪=原枪械命中）
function v7HitSfx(kind, crit) {
  if (kind === 'gun' || kind === 'silent' || V7_HIT === 'gun') { Sfx.hit(); if (crit) Sfx.crit(); return; }
  const k = (V7_SWING[V7_HIT] || V7_SWING.bat).kind;
  if (k === 'blade') Sfx.hitSlice && Sfx.hitSlice();
  else if (k === 'axe') Sfx.hitChop && Sfx.hitChop();
  else if (k === 'fist') Sfx.hit();
  else Sfx.hitBlunt && Sfx.hitBlunt();
  if (crit) Sfx.crit();
}

// 主攻击入口（覆盖旧 tryAttack）——枪械分支与旧逻辑完全一致；近战在冷却中点击会写入连击缓冲
function tryAttack() {
  if (P.dead || S.panel || S.phase !== 'playing' || S.sceneId === 'safehouse' || !world) return;
  if (P.useT > 0) { showToast('正在使用物品……先站稳', 1.2); return; }
  const id = S.weaponId, w = WEAPONS[id];
  if (w.kind === 'melee') {
    if (P.attackCd > 0) { P.attackBuf = 0.24; return; }   // v7 连击缓冲：冷却中点击会接续下一段
    if (P.crouch) P.crouch = false;   // 出手即暴露：攻击自动起身
    if (!weaponUsable(id)) { showToast(`「${w.name}」已损毁——回安全屋工作台维修`, 2.2); Sfx.deny(); S.weaponId = nextUsableWeapon(id); P.attackCd = 0.25; return; }
    meleeAttack(0); return;
  }
  if (P.attackCd > 0) return;
  if (P.crouch) P.crouch = false;
  if (!weaponUsable(id)) { showToast('武器不可用', 2.2); Sfx.deny(); S.weaponId = nextUsableWeapon(id); return; }
  if (P.reloading) return;
  const st = S.weapons[id];
  if (st.jammed) { showToast('卡壳了！按 R 排除故障', 1.6); Sfx.deny(); return; }
  if (st.mag <= 0) {
    if (!startReload()) { if (!P._dryT || gameT - P._dryT > 1.0) { Sfx.empty(); showToast(`${ITEMS[w.ammo].name} 不足`, 1.4); P._dryT = gameT; } }
    return;
  }
  gunAttack();
}

// 近战核心（v7）：方向 / 连击 / 蓄力，扇形命中 + 方向性反馈
function meleeAttack(chargeF, forcedDir) {
  chargeF = chargeF || 0; const heavy = chargeF > 0;
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  // ---- 连击段：0 前斜劈 / 1 反手横斩 / 2 重下砸（或回身）；蓄力重击固定为独立重击 ----
  let step = (!heavy && (P.comboT || 0) > 0) ? (((P.comboStep || 0) + 1) % 3) : 0;
  const facing = playerFacing();
  const dir0 = forcedDir || v7PickDir(id, heavy ? 0 : step, facing);
  const dir = heavy ? (dir0 === 'back' ? 'back' : 'heavy') : dir0;
  const sp = v7SwingParams(id, step, dir, heavy);
  // ---- 体力：沿用旧消耗，蓄力重击 ×2.1 ----
  const baseCost = id === 'fists' ? 2 : meleeStamCost(id);
  spendStamina(heavy ? baseCost * V7_CHARGE.costMul : baseCost);
  const slow = stamSlow();
  const anim = sp.dur * (slow > 1 ? 1.12 : 1) * (S.fatigue > 70 ? 1.06 : 1);
  P.attackAnim = anim; P.attackDur = anim;
  P.attackCd = Math.max(fireRateOf(id) * slow * (S.fatigue > 70 ? 1.12 : 1) * (heavy ? 1.12 : 1), anim * 0.92);
  P.comboStep = heavy ? 0 : step; P.comboT = anim + 0.64;
  P.attackDir = dir; P.attackStep = heavy ? 3 : step; P.attackHeavy = heavy; P.attackChargeF = chargeF;
  P.attackSide = sp.a1 >= sp.a0 ? -1 : 1;
  P.swing = sp; P.trail = []; P.trailOn = true;
  if (S.stamina <= 0) FX.floaters.push({ x: P.x, y: 2.3, text: '体力不足·挥砍变慢', col: '#ffd24a', t: 0.8, life: 0.8, size: 13 });
  // ---- 命中判定：以胸口为原点、按本段挥砍弧线（a0→a1，按武器弧宽缩放）判定扇区 ----
  const wtype = wtypeOf(id);
  const stepMul = heavy ? 1.36 : step === 2 ? 1.34 : step === 1 ? 1.02 : 1.0;
  const chargeMul = heavy ? 1 + 0.5 * clamp(chargeF, 0.45, 1) : 1;
  const reach = meleeReachOf(id) * (heavy ? 1.12 : step === 2 ? 1.05 : 1);
  const knock = (w.knock || 1) * (wtype === 'blunt' ? 1.25 : 0.9) * (1 + v5T('worker_knock') * 0.25) * (heavy ? 1.9 : step === 2 ? 1.35 : dir === 'back' ? 1.18 : 1);
  const stunMul = (heavy ? 1.65 : step === 2 ? 1.3 : step === 1 ? 0.92 : 1) * (dir === 'back' ? 1.1 : 1);
  const lo = Math.min(sp.a0, sp.a1) - 0.34, hi = Math.max(sp.a0, sp.a1) + 0.34;
  V7_HIT = id; let hits = 0, backstabbed = false;
  for (const z of zombies) {
    if (z.dead) continue;
    const d = ZOMBIES[z.type]; const zc = d.h * 0.55;
    const dx = z.x - P.x; if (Math.abs(dx) > reach + d.radius + 0.35) continue;
    const hx = dx * facing, dyUp = zc - 1.02;
    const th = Math.atan2(-dyUp, hx);
    const inArc = (th >= lo && th <= hi) || (th + Math.PI * 2 >= lo && th + Math.PI * 2 <= hi) || (th - Math.PI * 2 >= lo && th - Math.PI * 2 <= hi);
    if (!inArc) continue;
    const dist = Math.hypot(hx, dyUp * 0.9); if (dist > reach + d.radius) continue;
    // 潜行背刺：目标尚未发现玩家且玩家位于其背后 → 2.6 倍伤害、近乎无声
    const unaware = z.state === 'patrol' || z.state === 'investigate' || z.stun > 0;
    const behind = sign(dx || 1) === z.facing;
    const back = unaware && behind && !d.boss;
    let dmg = w.dmg * damageMul(id) * rand(0.92, 1.08) * stepMul * chargeMul;
    if (wtype === 'blade') dmg *= 1.10;
    const headCrit = Math.random() < (0.08 + S.attrs.per * 0.02 + v5T('gen_eagle') * 0.08);
    const crit = headCrit || Math.random() < critChance() * 0.5; if (crit) dmg *= CRIT_MUL; if (headCrit) dmg *= 1.12;
    if (back) { dmg *= 2.6 * v5BackstabMul(); backstabbed = true; }
    if (z.armor > 0 && !crit && !back) dmg *= (1 - z.armor * (wtype === 'blunt' ? 0.6 : 1));
    damageZombie(z, dmg, back ? 'backstab' : (headCrit && crit ? 'head' : 'melee'), crit); hits++;
    // 方向性击退 + 受击硬直
    const dirX = sign(dx || facing); const kbRes = d.boss ? 0.22 : z.type === 'brute' ? 0.45 : 1;
    z.kbv += dirX * knock * (crit ? 8.5 : 6.5) * kbRes * (back ? 1.15 : 1);
    const kbHv = heavy ? 0.42 : step === 2 ? 0.3 : 0.22;
    z.kbH = Math.max(z.kbH || 0, d.boss ? 0 : z.type === 'brute' ? 0.08 : kbHv + Math.min(0.25, knock * 0.08));
    const baseStun = id === 'sledge' ? 0.6 : id === 'axe' ? 0.42 : id === 'machete' ? 0.3 : id === 'bat' ? 0.26 : 0.12;
    z.stun = Math.max(z.stun, baseStun * stunMul * (wtype === 'blunt' ? 1.3 : 0.85) * (d.boss ? 0.35 : z.type === 'brute' ? 0.65 : 1));
    z.windup = 0; z.flash = 0.14; z.hitFx = 0.16;
    if (z.type !== 'brute' && !d.boss) z.x = clamp(z.x + dirX * (heavy ? 0.34 : 0.18), 2.2, world.len - 0.9);
    // 命中方向血雾 / 碎屑（按挥砍方向喷溅）
    const vxDir = dirX * (0.8 + step * 0.25 + (heavy ? 0.8 : 0));
    for (let k = 0; k < (heavy ? 8 : 2); k++) FX.parts.push({ x: z.x - dirX * d.radius * 0.5, y: zc + rand(-0.25, 0.3), vx: vxDir * rand(0.9, 2.2), vy: rand(0.3, 2.2), col: pick(['#7a2020', '#5a1717', '#962c2c']), t: rand(0.32, 0.6), life: 0.6, size: rand(2, 4), grav: 10 });
    if (sp.chip && wtype === 'blunt' && !back) { for (let k = 0; k < 3; k++) FX.parts.push({ x: z.x, y: zc + rand(-0.2, 0.3), vx: vxDir * rand(0.6, 1.8), vy: rand(0.8, 2.4), col: sp.chip, t: rand(0.3, 0.5), life: 0.5, size: rand(1.6, 3), grav: 12 }); }
  }
  V7_HIT = id;
  // ---- 音效 / 噪音 / 打击感 ----
  if (backstabbed) {
    S.backstabs += 1; Sfx.backstab();
    FX.floaters.push({ x: P.x, y: 2.15, text: '背刺！', col: '#9fffc0', t: 0.9, life: 0.9, size: 22 });
    emitNoise(P.x, 1.2, 'step', 0);
  } else { v7SwingSfx(id, heavy); emitNoise(P.x, Math.min(heavy ? 3.4 : 2.4, reach), 'step', 0); }
  if (heavy) FX.floaters.push({ x: P.x, y: 2.4, text: '重击！', col: '#ffb060', t: 0.8, life: 0.8, size: 20 });
  else if (dir === 'back' && step === 0 && hits > 0) FX.floaters.push({ x: P.x, y: 2.35, text: '回身反击！', col: '#ffe2a0', t: 0.8, life: 0.8, size: 18 });
  else if (step === 1 && hits > 0) FX.floaters.push({ x: P.x, y: 2.3, text: '连击 2', col: '#d8ecff', t: 0.6, life: 0.6, size: 15 });
  else if (step === 2 && hits > 0) FX.floaters.push({ x: P.x, y: 2.3, text: '连击 3 · 重劈', col: '#ffd27a', t: 0.7, life: 0.7, size: 17 });
  if (hits > 0) {
    const stop = heavy ? 0.085 + chargeF * 0.02 : step === 2 ? 0.062 : backstabbed ? 0.075 : dir === 'back' ? 0.055 : 0.042;
    hitStop = Math.max(hitStop, stop);
    const shk = (id === 'sledge' ? 8 : id === 'axe' ? 5.6 : 3.4) + (heavy ? 3.2 : step === 2 ? 2.0 : 0) + (backstabbed ? 2.6 : 0);
    shake = Math.max(shake, shk);
  }
  if (hits > 0 && id !== 'fists') {
    st.dur = Math.max(0, st.dur - 1 / (1 + skillLv('melee') * 0.06));
    if (st.dur <= 0) { showToast(`「${w.name}」损毁了！切换其他武器或回安全屋维修`, 2.6); Sfx.breakW(); S.weaponId = nextUsableWeapon(id); }
  }
  P.chargeT = 0;
  return { dir, step, heavy, hits };
}

// 悬停/按住左键的近战循环：处理输入缓冲 + 蓄力计时（由 p4 update 每帧调用）
function v7MeleeHold(dt) {
  if (P.comboT > 0) P.comboT -= dt;
  if (!world || P.dead || S.panel || LOCK || S.phase !== 'playing') { P.chargeT = 0; return; }
  const id = S.weaponId, w = WEAPONS[id];
  if (!w || w.kind !== 'melee') { P.chargeT = 0; P.attackBuf = 0; return; }
  // 1) 连击缓冲：冷却一结束立刻接下一段
  if (P.attackBuf > 0) {
    P.attackBuf -= dt;
    if (P.attackCd <= 0 && P.useT <= 0 && !P.reloading) { P.attackBuf = 0; if (weaponUsable(id)) meleeAttack(0); else { Sfx.deny(); S.weaponId = nextUsableWeapon(id); } }
    return;
  }
  // 2) 蓄力：按住左键、冷却结束后开始蓄力（体力不足无法蓄力）
  if (!mouse.down || P.attackCd > 0 || P.useT > 0 || P.reloading) return;
  const baseCost = id === 'fists' ? 2 : meleeStamCost(id);
  if (S.stamina < baseCost * 1.15) {
    if (!P._chDeny || gameT - P._chDeny > 1.4) { P._chDeny = gameT; showToast('体力不足，无法蓄力重击', 1.2); }
    P.chargeT = 0; return;
  }
  if (P.chargeT <= 0) { Sfx.chargeUp && Sfx.chargeUp(); }
  P.chargeT = (P.chargeT || 0) + dt;
  if (P.chargeT >= V7_CHARGE.full) { P.chargeT = 0; meleeAttack(1); }
}
// 松开左键：若蓄力达到下限 → 按蓄力程度打出重击；否则取消
function v7ReleaseCharge() {
  const ct = P.chargeT || 0; P.chargeT = 0;
  if (ct < V7_CHARGE.min) return;
  if (P.dead || S.panel || LOCK || !world || S.sceneId === 'safehouse') return;
  const w = WEAPONS[S.weaponId]; if (!w || w.kind !== 'melee') return;
  if (P.attackCd > 0) return;
  meleeAttack(clamp(ct / V7_CHARGE.full, 0.45, 1));
}
window.addEventListener('mouseup', (e) => { if (e.button === 0) v7ReleaseCharge(); });

// ---------- WebAudio 音效扩展（挥棒风声 / 闷响 / 劈裂 / 切割 / 换弹咔哒 / 开锁成败 / 尸潮警报） ----------
Object.assign(Sfx, {
  swingBat() { tone(150, 0.09, 'sawtooth', 0.034, 82); noiseBurst(0.15, 0.036, 680, 1.2, 'bandpass'); },
  swingPipe() { tone(172, 0.09, 'sawtooth', 0.032, 92); noiseBurst(0.13, 0.034, 860, 1.2, 'bandpass'); },
  swingAxe() { tone(214, 0.10, 'sawtooth', 0.03, 104); noiseBurst(0.17, 0.042, 1150, 1.4, 'bandpass'); },
  swingBlade() { tone(540, 0.06, 'triangle', 0.026, 270); noiseBurst(0.12, 0.036, 2700, 2.2, 'bandpass'); },
  swingFist() { noiseBurst(0.08, 0.028, 560, 1, 'bandpass'); },
  chargeUp() { tone(150, 0.18, 'sine', 0.022, 330); },
  heavySwing() { tone(118, 0.16, 'sawtooth', 0.052, 58); noiseBurst(0.24, 0.062, 500, 1.0, 'bandpass'); },
  hitBlunt() { tone(94, 0.14, 'square', 0.06, 46); noiseBurst(0.09, 0.062, 360, 1); },
  hitChop() { tone(128, 0.12, 'square', 0.055, 54); noiseBurst(0.13, 0.078, 920, 1.4, 'bandpass'); },
  hitSlice() { noiseBurst(0.10, 0.06, 2500, 2.2, 'bandpass'); tone(430, 0.06, 'triangle', 0.035, 180); },
  gunClick() { tone(880, 0.03, 'square', 0.024); noiseBurst(0.03, 0.02, 3000, 1, 'bandpass'); },
  lockOk() { tone(620, 0.07, 'triangle', 0.045, 930); setTimeout(() => tone(930, 0.12, 'triangle', 0.04, 1240), 80); },
  lockBad() { tone(178, 0.14, 'square', 0.058, 88); noiseBurst(0.12, 0.05, 500, 1); },
  hordeAlarm() { tone(320, 0.5, 'sawtooth', 0.045, 190); setTimeout(() => tone(258, 0.6, 'sawtooth', 0.045, 140), 220); noiseBurst(0.6, 0.05, 600, 1.5, 'bandpass'); }
});

// 给世界渲染用：把本地（角色坐标，已镜像 facing 前）武器尖端/柄部采样换算成世界米坐标
function v7TrailEmit(sp, baseAim, facing, heavy) {
  // 由 drawPlayer 每帧在本地空间调用：传入 hilt(lx,ly) 与 tip(lx,ly) 的本地像素坐标 → 这里换算成世界米
  void sp; void baseAim; void facing; void heavy;
}