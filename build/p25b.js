// =====================================================================================
//  v21 美术层 B（p25b）：方向性受击反馈 + 2D 物理肢解系统（断头 / 断臂 / 断腿·爬行）
//    · 只挂运行时钩子（damageZombie / gunAttack / updateZombie / hurtPlayer / drawWorldFX / enterScene）
//    · 不改任何伤害公式主体、掉落表、AI 状态机；所有新增对象有数量上限，沿用静态缓存与视锥剔除。
// =====================================================================================
const V21 = {
  gibs: [], mist: [], decals: [], float: [],
  kx: 0, ky: 0, kt: 0, lastGun: null, lastHitAt: -9, hitZ: null,
  stats: { decap: 0, arms: 0, legs: 0, gibs: 0, stomps: 0, scav: 0, mists: 0 }
};
const V21_CAPS = { gibs: 34, mist: 64, decals: 46, float: 10 };

function v21Ensure(z) {
  if (!z.v21) z.v21 = { hp: { head: 0, arm: 0, leg: 0 }, noHead: false, noArm: false, noLeg: false, armSide: 1, legSide: 1, hitLean: 0, hitDir: 1, bleed: 0, trailT: 0, looted: false };
  const v = z.v21;
  if (!v.hp) v.hp = { head: 0, arm: 0, leg: 0 };
  if (v.noHead == null) v.noHead = false; if (v.noArm == null) v.noArm = false; if (v.noLeg == null) v.noLeg = false;
  if (!v.armSide) v.armSide = 1; if (!v.legSide) v.legSide = 1; if (v.hitLean == null) v.hitLean = 0; if (!v.hitDir) v.hitDir = 1;
  return v;
}
// ---- 武器分类（按当前命中来源） ----
function v21WeaponInfo(kind) {
  if (kind === 'blast') return { id: 'blast', cls: 'blast', heavy: true };
  const id = (typeof V7_HIT === 'string' && V7_HIT !== 'gun') ? V7_HIT : (V7_HIT === 'gun' ? 'gun' : null);
  if (id === 'gun') {
    const g = V21.lastGun || 'pistol'; const w = WEAPONS[g] || {};
    const cls = w.ammo === 'ammo12' ? 'shotgun' : w.ammo === 'ammo556' ? 'rifle' : (w.auto ? 'smg' : 'pistol');
    return { id: g, cls, heavy: cls === 'shotgun' };
  }
  return { id: id || (S.weaponId || 'fists'), cls: 'melee', heavy: false };
}

// ---- 粒子 / 血雾 / 贴花 ----
function v21Mist(x, y, vx, vy, r, life, col) {
  if (V21.mist.length >= V21_CAPS.mist) V21.mist.shift();
  V21.mist.push({ x, y, vx, vy, r, t: life, life, col: col || 'rgba(104,20,20,', seed: Math.random() });
  V21.stats.mists++;
}
function v21BloodBurst(x, y, dirX, n, power, upBias) {
  n = Math.min(n, 14);
  for (let i = 0; i < n; i++) {
    FX.parts.push({
      x: x + rand(-0.08, 0.08), y: y + rand(-0.1, 0.1),
      vx: dirX * rand(0.6, 2.4) * power + rand(-0.8, 0.8), vy: rand(0.2, 2.2) * power + (upBias || 0),
      col: pick(['#6d1c1c', '#4f1313', '#8a2424', '#5c1717']), t: rand(0.32, 0.62), life: 0.62, size: rand(1.8, 3.6), grav: 12, blood: true
    });
  }
}
function v21SplatDecal(x, r, a) {
  if (V21.decals.length >= V21_CAPS.decals) V21.decals.shift();
  V21.decals.push({ x: x + rand(-0.12, 0.12), r: r, a: a || 0.5, seed: Math.random() });
}
function v21Floater(x, y, text, col) {
  if (V21.float.length >= V21_CAPS.float) V21.float.shift();
  V21.float.push({ x, y, text, col: col || '#ffb4a0', t: 1.0, life: 1.0 });
}

// ---- 生成独立 2D 物理残肢 ----
function v21SpawnGib(z, kind, opt) {
  opt = opt || {};
  const zd = ZOMBIES[z.type] || ZOMBIES.walker;
  const st = v21ZStyle(z);
  const dirX = opt.dirX || 1;
  const gy = opt.y == null ? zd.h * 0.6 : opt.y;
  let g = {
    kind, x: z.x + (opt.dx || 0), y: gy, vx: dirX * rand(1.2, 3.2) * (opt.pw || 1) + rand(-0.6, 0.6), vy: rand(1.6, 3.8) * (opt.pw || 1) + (opt.up || 0),
    rot: rand(-0.5, 0.5) + (opt.rot || 0), vr: rand(-9, 9), onGround: false, life: 13 + rand(0, 3), trailT: 0, fade: 1, stomped: false, looted: false,
    type: z.type, variant: z.variant || 0, size: (zd.h * PPM / 125) * 0.80 * st.scale, col: st.top, colD: st.topD, skin: st.skin, skinD: st.skinD, r: 0.12
  };
  if (kind === 'head') { g.vx = dirX * rand(1.8, 3.6) * (opt.pw || 1); g.vy = rand(2.6, 4.6); g.vr = rand(-14, 14); g.r = 0.12; }
  else if (kind === 'arm') { g.vx = dirX * rand(1.5, 3.0) * (opt.pw || 1); g.vy = rand(2.0, 3.6); g.r = 0.14; }
  else if (kind === 'leg') { g.vx = dirX * rand(1.0, 2.2) * (opt.pw || 1); g.vy = rand(1.4, 2.8); g.r = 0.16; }
  else if (kind === 'wpn') { g.wcol = pick(['#6a4a2c', '#7d858e', '#3c4249']); g.r = 0.08; g.life = 10; }
  else if (kind === 'armor') { g.wcol = pick(['#4a5a66', '#6b6656', '#3a444e']); g.r = 0.09; g.life = 10; }
  else if (kind === 'bone') { g.r = 0.05; g.life = 8; }
  if (V21.gibs.length >= V21_CAPS.gibs) V21.gibs.shift();
  V21.gibs.push(g); V21.stats.gibs++;
  return g;
}

// ---- 一击内的肢解判定（在原始 damageZombie 之前计算、之后落地） ----
function v21DecideDismember(z, dmg, kind, crit, W) {
  const zd = ZOMBIES[z.type] || ZOMBIES.walker;
  const v = v21Ensure(z);
  const maxHp = Math.max(1, z.maxHp || zd.hp);
  const isBoss = !!zd.boss || !!z.boss, isBrute = z.type === 'brute';
  const heavyMelee = W.cls === 'melee' && (W.id === 'sledge' || W.id === 'axe' || W.id === 'bat') && (crit || dmg >= maxHp * 0.26);
  const res = { decap: false, arm: false, leg: false, pw: 1 };
  // 断头：爆头暴击（枪）/ 斧头 / 重近战爆头 / 霰弹贴脸爆头 / 爆炸 / 头部累计重创
  if (!v.noHead) {
    const headHit = kind === 'head';
    if (W.cls === 'shotgun' && headHit) v.hp.head += dmg * 0.55;
    else if (W.id === 'axe') v.hp.head += dmg * (headHit ? 1.3 : 0.55);
    else if (headHit) v.hp.head += dmg * 0.9;
    else if (W.id === 'machete' || W.id === 'sledge') v.hp.head += dmg * 0.35;
    if (!isBoss) {
      if (!isBrute) {
        if (headHit && crit && (W.cls === 'pistol' || W.cls === 'smg' || W.cls === 'rifle')) res.decap = dmg >= maxHp * 0.55 || z.hp - dmg <= 0;
        else if (headHit && W.cls === 'shotgun' && crit) res.decap = true;
        else if (W.id === 'axe' && (headHit || crit)) res.decap = Math.random() < 0.62;
        else if (heavyMelee && headHit) res.decap = Math.random() < 0.5;
        else if (kind === 'blast' && dmg >= maxHp * 0.45) res.decap = Math.random() < 0.4;
        else if (v.hp.head >= maxHp * 1.05) res.decap = true;
      } else if (headHit && crit && W.cls === 'shotgun' && z.hp - dmg <= 0) res.decap = Math.random() < 0.3;
    }
  }
  // 断臂：斧/砍刀/霰弹/暴击/爆炸 累计
  if (!res.decap && !v.noArm) {
    if (W.cls === 'shotgun') v.hp.arm += dmg * 0.55;
    else if (W.id === 'axe' || W.id === 'machete') v.hp.arm += dmg * (crit ? 0.95 : 0.6);
    else if (crit) v.hp.arm += dmg * 0.5;
    else if (heavyMelee) v.hp.arm += dmg * 0.4;
    else if (kind === 'blast') v.hp.arm += dmg * 0.7;
    if (v.hp.arm >= maxHp * 0.82 || (W.id === 'axe' && crit && Math.random() < 0.38)) res.arm = true;
  }
  // 断腿：斧/霰弹/爆炸/重击 累计（断腿 → 爬行拖血）
  if (!res.decap && !v.noLeg && !res.arm) {
    if (W.id === 'axe') v.hp.leg += dmg * 0.9;
    else if (W.cls === 'shotgun') v.hp.leg += dmg * 0.6;
    else if (kind === 'blast') v.hp.leg += dmg * 0.8;
    else if (crit) v.hp.leg += dmg * 0.45;
    else if (heavyMelee) v.hp.leg += dmg * 0.4;
    if (v.hp.leg >= maxHp * 0.92 || (W.id === 'axe' && Math.random() < 0.16)) res.leg = true;
  }
  // 断腰（爆炸碾压）：直接断头+再飞一件
  if (kind === 'blast' && !isBoss && dmg >= maxHp * 0.75) { res.decap = res.decap || Math.random() < 0.5; res.arm = res.arm || Math.random() < 0.5; res.leg = res.leg || Math.random() < 0.4; res.pw = 1.7; }
  return res;
}

// =====================================================================================
//  钩子 1：damageZombie —— 方向性反馈（顿帧/震屏/闪白暗红/后仰击退/血雾）+ 肢解 + 残骸
// =====================================================================================
(function () {
  const origDamage = damageZombie;
  damageZombie = function (z, dmg, kind, crit) {
    if (!z || z.dead) return origDamage(z, dmg, kind, crit);
    const zd = ZOMBIES[z.type] || ZOMBIES.walker;
    const v = v21Ensure(z);
    const W = v21WeaponInfo(kind);
    const dirX = sign(z.x - P.x || -(z.facing || 1)) || 1;
    const maxHp = Math.max(1, z.maxHp || zd.hp);
    const D = v21DecideDismember(z, dmg, kind, crit, W);
    let dmg2 = dmg;
    if (D.decap) dmg2 = Math.max(dmg, z.hp + 50);          // 断头即死
    const res = origDamage(z, dmg2, kind, crit);

    // ---- 方向性受击反馈 ----
    const isBoss = !!zd.boss || !!z.boss, isBrute = z.type === 'brute';
    const kbRes = isBoss ? 0.22 : isBrute ? 0.45 : 1;
    let imp = 1.6;
    if (W.id === 'bat') imp = 4.6; else if (W.id === 'sledge') imp = 4.2; else if (W.id === 'axe') imp = 2.4; else if (W.id === 'pipe') imp = 3.4; else if (W.id === 'machete') imp = 2.0;
    else if (W.cls === 'shotgun') imp = 5.2; else if (W.cls === 'smg') imp = 1.6; else if (W.cls === 'rifle') imp = 2.8; else if (W.cls === 'pistol') imp = 1.8;
    else if (W.cls === 'blast') imp = 8.5;
    if (crit) imp *= 1.25;
    z.kbv = clamp((z.kbv || 0) + dirX * imp * kbRes, -11, 11);
    // 霰弹枪：群体轰退——命中目标 1.3m 内的其它丧尸被气浪推开（不受伤）
    if (W.cls === 'shotgun' && kind === 'gun') {
      for (const zz of zombies) { if (zz === z || zz.dead) continue; const dd = Math.abs(zz.x - z.x); if (dd < 1.3) { const d2 = sign(zz.x - z.x || dirX) || dirX; zz.kbv = clamp((zz.kbv || 0) + d2 * 2.2 * (1 - dd / 1.3), -8, 8); if (zz.v21 === undefined || zz.v21) { const vz = v21Ensure(zz); vz.hitLean = Math.max(vz.hitLean || 0, 0.8); } } }
    }
    if (W.id === 'bat' || W.id === 'sledge' || W.cls === 'blunt') { z.kbH = Math.max(z.kbH || 0, (crit ? 0.36 : 0.2) + Math.max(0, imp - 3) * 0.05); z.kbHv = z.kbHv || 0.3; }
    if (W.cls === 'blast') { z.kbH = Math.max(z.kbH || 0, 0.5); z.kbHv = 0.4; }
    v.hitLean = 1.2; v.hitDir = dirX; v.flashT = 0.16;
    z.v21Flash = 0.13; z.v21FlashR = crit ? 0.16 : 0.06;
    V21.kx = dirX * (crit ? 6.5 : 3.6 + Math.min(3, imp * 0.5)); V21.kt = 0.14;
    // 命中点（世界米，向上为正）
    const hy = kind === 'head' ? zd.h * 0.84 : clamp(0.45 + rand(0, 0.25) + zd.h * 0.28, 0.4, zd.h * 0.8);
    const hx = z.x - dirX * zd.radius * 0.35;
    // 血雾 + 血滴 + 地面贴花
    const mistCol = W.cls === 'shotgun' ? 'rgba(118,24,22,' : 'rgba(92,18,18,';
    v21Mist(hx, hy, dirX * rand(0.4, 1.4), rand(0.1, 0.5), zd.radius * (W.cls === 'shotgun' ? 1.5 : 1.05) + 0.1, 0.34, mistCol);
    if (W.cls === 'shotgun') { v21Mist(hx + dirX * 0.1, hy + 0.08, dirX * 1.2, 0.4, 0.42, 0.42, mistCol); v21BloodBurst(hx, hy, dirX, 12, 1.5, 0.5); }
    else if (W.id === 'axe') { v21Mist(hx, hy, dirX * 0.5, 0.2, 0.24, 0.3, mistCol); v21BloodBurst(hx, hy, dirX, 7, 1.1, 0.3); }
    else if (W.id === 'bat' || W.id === 'sledge') { v21BloodBurst(hx, hy, dirX, 5, 1.2, 0.7); for (let k = 0; k < 3; k++) FX.parts.push({ x: hx, y: hy, vx: dirX * rand(0.8, 2), vy: rand(0.8, 2.2), col: 'rgba(226,220,200,0.9)', t: 0.45, life: 0.45, size: rand(1.6, 2.8), grav: 12 }); }
    else if (W.cls === 'smg' || W.cls === 'rifle') { v21BloodBurst(hx, hy, dirX, 5, 1.2, 0.15); v21Mist(hx + dirX * 0.18, hy, dirX * 1.6, 0.25, 0.2, 0.24, mistCol); }
    else if (W.cls === 'blast') { v21BloodBurst(hx, hy, dirX, 10, 1.8, 1.0); v21Mist(hx, hy, dirX, 0.3, 0.5, 0.42, mistCol); }
    else if (crit) v21BloodBurst(hx, hy, dirX, 6, 1.2, 0.4);
    if (Math.random() < (crit ? 0.6 : 0.22)) v21SplatDecal(z.x - dirX * rand(0.2, 0.6), rand(0.18, 0.34), 0.42);

    // ---- 肢解落地 ----
    if (D.decap && !v.noHead) {
      v.noHead = true; v.hp.head = 0;
      v21SpawnGib(z, 'head', { dirX, y: zd.h * 0.84, pw: 1.15, up: 0.6, rot: dirX > 0 ? 0.4 : -0.4 });
      v21BloodBurst(z.x, zd.h * 0.85, dirX, 12, 1.6, 0.9); v21Mist(z.x, zd.h * 0.85, dirX * 0.8, 0.5, 0.42, 0.45, mistCol);
      v21SplatDecal(z.x, zd.radius * 1.5, 0.6);
      v21Floater(z.x, zd.h + 0.32, '断头！', '#ff6a5a');
      V21.stats.decap++; shake = Math.max(shake, 9); hitStop = Math.max(hitStop, 0.07);
    }
    if (D.arm && !v.noArm && !v.noHead) {
      v.noArm = true; v.armSide = Math.random() < 0.5 ? 1 : -1;
      v21SpawnGib(z, 'arm', { dirX, y: zd.h * 0.62, pw: 1.0, up: 0.3 });
      v21BloodBurst(z.x, zd.h * 0.62, dirX, 9, 1.3, 0.5); v21Mist(z.x, zd.h * 0.62, dirX * 0.6, 0.3, 0.32, 0.38, mistCol);
      v21SplatDecal(z.x + dirX * 0.2, zd.radius * 1.1, 0.52);
      v21Floater(z.x, zd.h + 0.2, '断臂！', '#ffb08a');
      V21.stats.arms++; shake = Math.max(shake, 6.5);
    }
    if (D.leg && !v.noLeg && !v.noHead) {
      v.noLeg = true; v.legSide = -1; v.bleed = 8;
      v21SpawnGib(z, 'leg', { dirX, y: 0.42, pw: 0.9, up: 0.2 });
      v21BloodBurst(z.x, 0.4, dirX, 9, 1.2, 0.4); v21Mist(z.x, 0.4, dirX * 0.5, 0.25, 0.3, 0.36, mistCol);
      v21SplatDecal(z.x + dirX * 0.3, zd.radius * 1.2, 0.55);
      v21Floater(z.x, zd.h + 0.12, '断腿·爬行！', '#ff8a6a');
      V21.stats.legs++; shake = Math.max(shake, 5.5);
    }
    // 武器 / 护具碎片（重击、斧劈、霰弹、爆炸）：脱离骨架的小碎片
    if ((W.id === 'axe' || W.cls === 'shotgun' || W.cls === 'blast' || W.id === 'sledge') && Math.random() < (res ? 0.8 : 0.42)) {
      const n = W.cls === 'blast' ? 2 : 1;
      for (let k = 0; k < n; k++) v21SpawnGib(z, (k % 2 === 0 ? 'wpn' : 'armor'), { dirX, y: hy + 0.1, pw: 1.2, up: 0.4 });
    }
    if (res && (W.id === 'axe' || crit) && Math.random() < 0.5) v21SpawnGib(z, 'bone', { dirX, y: hy, pw: 1.0, up: 0.3 });
    // 已死亡且被断头的尸体：尸体不再画头（由 z.v21.noHead 控制）
    return res;
  };
})();

// 钩子 2：gunAttack —— 记录本次开火武器（用于霰弹/步枪/冲锋枪的差异化反馈）
(function () {
  const origGun = gunAttack;
  gunAttack = function () { V21.lastGun = S.weaponId; return origGun(); };
})();

// 钩子 3：updateZombie —— 断腿爬行限速 / 断臂减攻（仅包裹原调用，不改 AI 结构）
(function () {
  const origUpd = updateZombie;
  updateZombie = function (z, dt) {
    const v = z.v21;
    if (!v || z.dead) return origUpd(z, dt);
    const px = z.x; let dmgSave = 0;
    if (v.noArm) { dmgSave = z.dmg; z.dmg = z.dmg * 0.5; }
    if (v.noLeg && (z.state === 'charge')) z.state = 'chase';
    if (v.noHead && z.state === 'scream') z.state = 'chase';
    origUpd(z, dt);
    if (v.noArm && dmgSave) z.dmg = dmgSave;
    if (v.noLeg && !z.dead) {
      const maxStep = 0.80 * dt; const dx = z.x - px;
      if (Math.abs(dx) > maxStep) z.x = clamp(px + sign(dx) * maxStep, 2.3, world.len - 0.9);
    }
    return;
  };
})();

// 钩子 4：hurtPlayer —— 玩家方向性受击（后仰方向 + 血雾 + 镜头方向震动）
(function () {
  const origHurt = hurtPlayer;
  hurtPlayer = function (rawDmg, kind, fromZ, cause) {
    const hp0 = S.hp, inv0 = P.invuln;
    const r = origHurt(rawDmg, kind, fromZ, cause);
    if (S.hp < hp0) {
      const dirX = fromZ ? sign(P.x - fromZ.x || 1) : -(P.v21LastFoeDir || 1);
      P.v21HurtDir = dirX; P.v21HurtT = 0.34; V21.kx = dirX * 5.5; V21.kt = 0.16; P.v21HurtKind = kind || 'melee';
      const hy = 0.95 + rand(-0.2, 0.2), hx = P.x + dirX * 0.1;
      v21Mist(hx, hy, dirX * 0.7, 0.25, 0.26, 0.34, 'rgba(96,20,20,');
      for (let i = 0; i < 6; i++) FX.parts.push({ x: hx, y: hy, vx: dirX * rand(0.4, 1.6), vy: rand(0.4, 2.0), col: pick(['#7a1c1c', '#5a1515']), t: 0.45, life: 0.45, size: rand(1.8, 3.2), grav: 11, blood: true });
      if (Math.random() < 0.5) v21SplatDecal(P.x, rand(0.14, 0.24), 0.34);
    }
    return r;
  };
})();

// 钩子 5：enterScene —— 切换场景时清空全部残肢 / 血雾 / 贴花
(function () {
  const origEnter = enterScene;
  enterScene = function (id) {
    V21.gibs.length = 0; V21.mist.length = 0; V21.decals.length = 0; V21.float.length = 0; V21.kx = 0; V21.kt = 0;
    P.v21HurtT = 0; P.v21HurtDir = 0;
    return origEnter(id);
  };
})();

// =====================================================================================
//  每帧更新（由 v19PostUpdate 包装调用）：残肢物理 / 血雾 / 贴花 / 爬行拖血 / 踩踏与搜刮淡出
// =====================================================================================
function v21Update(dt) {
  if (!(dt > 0)) dt = 0.016;
  if (V21.kt > 0) { V21.kt -= dt; const k = clamp(V21.kt / 0.14, 0, 1); V21.kx *= Math.pow(0.0008, dt); if (V21.kt <= 0) V21.kx = 0; }
  else V21.kx = 0;
  if (P.v21HurtT > 0) P.v21HurtT = Math.max(0, P.v21HurtT - dt);
  for (const z of zombies) {
    const v = z.v21; if (!v) continue;
    if (v.hitLean > 0) v.hitLean = Math.max(0, v.hitLean - dt * 6.5);
    if (z.v21Flash > 0) z.v21Flash = Math.max(0, z.v21Flash - dt);
    if (z.v21FlashR > 0) z.v21FlashR = Math.max(0, z.v21FlashR - dt);
    if (!z.dead && (v.noLeg || v.noHead || v.bleed > 0)) {
      // 爬行 / 断头残躯拖血
      v.trailT = (v.trailT || 0) - dt;
      if (v.trailT <= 0 && Math.abs(z.x - P.x) < 16) {
        v.trailT = v.noLeg ? 0.085 : 0.16;
        const zd = ZOMBIES[z.type] || ZOMBIES.walker;
        FX.parts.push({ x: z.x + rand(-0.2, 0.2), y: rand(0.05, 0.3), vx: rand(-0.4, 0.4), vy: rand(0.1, 0.5), col: pick(['#6a1a1a', '#4c1212', '#7d2222']), t: rand(0.35, 0.6), life: 0.6, size: rand(2, 3.8), grav: 9, blood: true });
        if (Math.random() < 0.10) v21SplatDecal(z.x + rand(-0.25, 0.25), rand(0.16, 0.34), 0.5);
      }
      if (v.noHead && !z.dead && Math.random() < dt * 5) v21Mist(z.x, (ZOMBIES[z.type] || ZOMBIES.walker).h * 0.8, 0.2, 0.2, 0.2, 0.26, 'rgba(96,20,20,');
    }
  }
  // ---- 残肢 2D 物理：初速度 → 重力 → 地面反弹/摩擦 → 旋转衰减 ----
  const G = 23;
  for (let i = V21.gibs.length - 1; i >= 0; i--) {
    const g = V21.gibs[i];
    if (g.fade <= 0.01) { V21.gibs.splice(i, 1); continue; }
    g.life -= dt;
    if (g.life <= 0) g.fade = Math.min(g.fade, 0.98);
    if (!g.onGround) {
      g.vy -= G * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt;
      g.trailT -= dt;
      if (g.trailT <= 0) { g.trailT = 0.05; if (Math.abs(g.x - P.x) < 16 && (g.kind === 'head' || g.kind === 'arm' || g.kind === 'leg')) { FX.parts.push({ x: g.x, y: Math.max(0.04, g.y - 0.05), vx: rand(-0.3, 0.3), vy: rand(-0.2, 0.4), col: pick(['#6a1a1a', '#4c1212']), t: 0.5, life: 0.5, size: rand(1.8, 3.2), grav: 9, blood: true }); if (Math.random() < 0.35) v21SplatDecal(g.x, rand(0.12, 0.26), 0.45); } }
      if (g.y <= 0.02) {
        g.y = 0.02;
        if (g.vy < -1.6 * g.size * 0.7) {   // 反弹
          g.vy = -g.vy * 0.34; g.vx *= 0.62; g.vr *= 0.6;
          if (Math.abs(g.x - P.x) < 16) { v21BloodBurst(g.x, 0.08, sign(g.vx || 1), 4, 0.8, 0.4); if (Math.random() < 0.5) v21SplatDecal(g.x, rand(0.16, 0.3), 0.5); }
        } else { g.vy = 0; g.onGround = true; g.vr *= 0.4; g.vx *= 0.4; g.rot = Math.round(g.rot / 1.57) * 1.57 + g.rot * 0.12; if (g.kind === 'head' || g.kind === 'arm' || g.kind === 'leg') { g.rot = g.rot % (Math.PI * 2); v21SplatDecal(g.x, rand(0.2, 0.36), 0.5); } }
      }
    } else {
      // 地面：滚动摩擦
      if (Math.abs(g.vx) > 0.05) { g.x += g.vx * dt; g.vx *= Math.max(0, 1 - 5 * dt); g.rot += g.vr * dt; g.vr *= Math.max(0, 1 - 6 * dt); } else { g.vx = 0; g.vr = 0; }
      g.y = 0.02;
    }
    // 踩踏：玩家跑过/落地 → 碎裂并快速淡出
    if (!g.stomped && g.y < 0.25 && Math.abs(g.x - P.x) < 0.34 && P.onGround !== false && !P.dead) {
      g.stomped = true; g.fade = Math.min(g.fade, 0.99); g.life = Math.min(g.life, 0.28);
      V21.stats.stomps++; v21BloodBurst(g.x, 0.06, sign(g.x - P.x || 1), 5, 0.9, 0.5); v21SplatDecal(g.x, 0.26, 0.5);
      if (typeof Sfx !== 'undefined' && Sfx.hit) Sfx.hit();
    }
    // 搜刮：靠近残骸（躯干/护具/武器碎片）自动翻找一次 → 小概率得到材料
    if (!g.looted && (g.kind === 'torso' || g.kind === 'armor' || g.kind === 'wpn') && g.y < 0.3 && Math.abs(g.x - P.x) < 0.62 && !P.dead) {
      g.looted = true; V21.stats.scav++; g.life = Math.min(g.life, 2.2);
      if (Math.random() < 0.55) {
        const it = pick(['cloth', 'parts', 'cloth', 'metal', 'ducttape']);
        const got = (typeof grantLoot === 'function') ? grantLoot(it, 1) : null;
        if (got) { v21Floater(g.x, 0.5, '搜刮残骸：' + (ITEMS[it] ? ITEMS[it].name : it) + '×1', '#c8e8ff'); }
      }
    }
    // 淡出
    if (g.stomped || g.life < 1.4) g.fade = Math.max(0, g.fade - dt * (g.stomped ? 3.4 : 0.9));
  }
  // 断腿丧尸的额外贴地血痕（更新率低）
  // ---- 血雾 ----
  for (let i = V21.mist.length - 1; i >= 0; i--) {
    const m = V21.mist[i]; m.t -= dt; if (m.t <= 0) { V21.mist.splice(i, 1); continue; }
    m.x += m.vx * dt; m.y += m.vy * dt; m.vy -= 1.2 * dt; m.vx *= Math.max(0, 1 - 2.5 * dt);
  }
  // ---- 贴花 ----
  for (let i = V21.decals.length - 1; i >= 0; i--) {
    const d = V21.decals[i]; if (d.life == null) d.life = 16; d.life -= dt; if (d.life <= 0) V21.decals.splice(i, 1);
  }
  for (let i = V21.float.length - 1; i >= 0; i--) { V21.float[i].t -= dt; if (V21.float[i].t <= 0) V21.float.splice(i, 1); }
  // 上限裁剪
  if (V21.gibs.length > V21_CAPS.gibs) V21.gibs.splice(0, V21.gibs.length - V21_CAPS.gibs);
  if (V21.decals.length > V21_CAPS.decals) V21.decals.splice(0, V21.decals.length - V21_CAPS.decals);
}

// =====================================================================================
//  绘制：贴花 → 血雾 → 残肢/碎片 → 飘字（由 drawWorldFX 包装后调用，在角色/特效之上）
// =====================================================================================
function v21DrawGore() {
  // 1) 贴花（地面血泊，世界锚定 + 视锥剔除）
  for (const d of V21.decals) {
    const sx = d.x * PPM - camX; if (sx < -80 || sx > W + 80) continue;
    const lifeK = d.life != null ? clamp(d.life / 12, 0, 1) : 1;
    const a = d.a * lifeK; const r = d.r * PPM;
    ctx.fillStyle = `rgba(64,12,12,${a})`; ctx.beginPath(); ctx.ellipse(sx, GY + 8, r, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(96,18,16,${a * 0.6})`; ctx.beginPath(); ctx.ellipse(sx + r * 0.45, GY + 6, r * 0.34, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(40,8,8,${a * 0.55})`; ctx.beginPath(); ctx.ellipse(sx - r * 0.4, GY + 10, r * 0.26, r * 0.10, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  // 2) 血雾
  for (const m of V21.mist) {
    const sx = m.x * PPM - camX; if (sx < -80 || sx > W + 80) continue;
    const k = clamp(m.t / m.life, 0, 1); const r = m.r * PPM * (1.7 - k * 0.7);
    const sy = GY - m.y * PPM;
    const g = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r);
    g.addColorStop(0, m.col + (0.62 * k) + ')'); g.addColorStop(0.5, m.col + (0.34 * k) + ')'); g.addColorStop(1, m.col + '0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    for (let d = 0; d < 2; d++) { ctx.fillStyle = m.col + (0.5 * k) + ')'; ctx.beginPath(); ctx.arc(sx + Math.cos(m.seed * 40 + d * 2.4) * r * 0.5, sy + Math.sin(m.seed * 31 + d * 1.9) * r * 0.4, r * 0.12 * (1 + d * 0.4), 0, Math.PI * 2); ctx.fill(); }
  }
  // 3) 残肢 / 碎片
  for (const g of V21.gibs) {
    const sx = g.x * PPM - camX; if (sx < -120 || sx > W + 120) continue;
    const s = g.size, sy = GY - g.y * PPM;
    // 地面影子
    const shK = clamp(1 - g.y / 2.2, 0.25, 1);
    ctx.fillStyle = `rgba(0,0,0,${0.34 * shK * g.fade})`; ctx.beginPath(); ctx.ellipse(g.x * PPM - camX, GY + 6, (g.r * PPM + 4) * shK, 3.4 * shK, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.globalAlpha = g.fade;
    ctx.translate(sx, sy); ctx.rotate(g.rot); ctx.scale(s, s);
    if (g.kind === 'head') {
      v21HeadZombie({ type: g.type, variant: g.variant, id: 0 }, 0, 0, 0, v21ZStyle({ type: g.type, variant: g.variant }), { open: 0.7, size: 1 });
      ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.ellipse(-2, 5, 3.4, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();
    } else if (g.kind === 'arm') {
      v21Seg(-8, -2, 4, 0, 6.4, 5.6, g.skin, V21_OL, 2.2); v21Seg(4, 0, 15, 2, 6.4, 5.2, g.skinD, V21_OL, 2.2); v21DrawHand(17, 2.4, 3.2, g.skin, V21_OL);
      ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.arc(-8, -2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (g.kind === 'leg') {
      v21Seg(-12, -1, 2, 0, 8.4, 7.2, g.col, V21_OL, 2.4); v21Seg(2, 0, 15, 1, 7.2, 5.8, g.skinD, V21_OL, 2.2);
      ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.arc(-12, -1, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14171a'; rr(13, -3.2, 8, 6.4, 2); ctx.fill();
    } else if (g.kind === 'wpn') {
      ctx.fillStyle = g.wcol || '#6a4a2c'; ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(7, -3.2); ctx.lineTo(9, 1.4); ctx.lineTo(-6, 2.6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = V21_OL; ctx.lineWidth = 1.6; ctx.stroke();
    } else if (g.kind === 'armor') {
      ctx.fillStyle = g.wcol || '#4a5a66'; ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(6, -5); ctx.lineTo(8, 3); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = V21_OL; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-4, -3, 7, 1.6);
    } else {
      ctx.fillStyle = '#cfc6b0'; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(0, -2.2); ctx.lineTo(5, 0.4); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = V21_OL; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.restore();
  }
  // 4) 飘字（断头/断臂/搜刮残骸）
  for (const f of V21.float) {
    const p = 1 - f.t / f.life; ctx.globalAlpha = clamp(f.t / f.life * 1.7, 0, 1);
    const yy = GY - f.y * PPM - p * 26;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,8,10,0.8)'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.strokeText(f.text, f.x * PPM - camX, yy); ctx.textAlign = 'left';
    text(f.text, f.x * PPM - camX, yy, f.col, 17, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

// 钩子 6：drawWorldFX —— 原特效之上叠加 v21 血迹 / 血雾 / 残肢 / 飘字
(function () {
  const origFX = drawWorldFX;
  drawWorldFX = function () {
    const r = origFX();
    try { if (world || S.sceneId === 'safehouse') v21DrawGore(); } catch (e) { console.error('[V21 gore]', e); }
    return r;
  };
})();

// 钩子 7：v19PostUpdate —— 每帧推进 v21 物理
(function () {
  const origPost = (typeof v19PostUpdate === 'function') ? v19PostUpdate : function () { };
  v19PostUpdate = function (dt) { const r = origPost(dt); try { v21Update(dt); } catch (e) { console.error('[V21 upd]', e); } return r; };
})();