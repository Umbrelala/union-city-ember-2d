// =====================================================================================
//  v7 增量层（p11b）：玩家近战/枪械骨架动画（覆盖 drawPlayer）+ 刀光拖尾多边形 + 世界特效（覆盖 drawWorldFX）
//  保留 v6 的分段骨架/配色/镜头逻辑，只重写「挥砍方向动画、刀光、命中反馈与探索层细节」。
// =====================================================================================
const V7_TRAIL_SAMPLES = [];
// 挥砍缓动：前 16% 起手蓄势，随后快速甩出（带一点过冲感）
function v7Ease(u) {
  u = clamp(u, 0, 1);
  if (u < 0.16) return (u / 0.16) * 0.07;
  const t = (u - 0.16) / 0.84; return 0.07 + 0.93 * (1 - Math.pow(1 - t, 2.6));
}
// 刀光带宽系数（随寿命渐细）
function v7TrailW(s, age, L) { if (age < 0 || age > L) return 0; const k = 1 - age / L; return (s.thin || 0.3) * Math.pow(k, 0.8) + 0.015; }
function drawPlayer() {
  const sx = P.x * PPM - camX, feetY = GY - (P.y || 0) * PPM, facing = (typeof v9SafeFacing === 'function' && v9SafeFacing()) || playerFacing();
  const inSafe = S.sceneId === 'safehouse';
  const aimAng = P.aim == null ? 0 : P.aim;
  // 影子（随跳跃缩小）
  const shR = Math.max(10, 30 - (P.y || 0) * 14);
  ctx.fillStyle = `rgba(0,0,0,${clamp(0.42 - (P.y || 0) * 0.12, 0.14, 0.42)})`; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 7, 0, 0, Math.PI * 2); ctx.fill();

  const C = v6PlayerColors();
  const id = S.weaponId || 'fists', w = WEAPONS[id] || WEAPONS.fists, isGun = w.kind === 'gun';
  const flash = (P.hurtStun > 0 || (hurtFlash || 0) > 0.34);
  const fc = (c) => flash ? '#ffe9e2' : c;

  ctx.save();
  ctx.translate(sx, feetY);
  if (P.invuln > 0 && !P.dead && Math.floor(gameT * 30) % 2 === 0) ctx.globalAlpha = 0.62;

  // ---- 死亡倒地：把坐标系旋转 90° 后按站立姿势躺在地上 ----
  if (P.dead) {
    ctx.fillStyle = 'rgba(90,16,14,0.5)'; ctx.beginPath(); ctx.ellipse(0, 2, 62, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(facing > 0 ? -34 : 34, -6); ctx.rotate(facing > 0 ? -Math.PI / 2 : Math.PI / 2); ctx.scale(facing, 1); ctx.scale(V6_PS, V6_PS);
    const M = V6_PM, cols = [fc(C.pants), fc(C.top)];
    v6Limb(-4, -6, 8, -30, 12, cols[0], null); v6Limb(8, -30, 2, -52, 10, cols[0], null);
    v6Limb(-2, -10, 14, -36, 12, cols[1], null); v6Limb(14, -36, 10, -58, 10, cols[1], null);
    v6Limb(-4, -52, -8, -84, 24, cols[1], 'rgba(255,255,255,0.10)');
    v6Limb(-10, -70, 16, -66, 9, cols[1], null); v6Limb(14, -86, 22, -58, 9, cols[1], null);
    ctx.fillStyle = C.ol; ctx.beginPath(); ctx.arc(-4, -102, M.headR + 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = fc(C.skin); ctx.beginPath(); ctx.arc(-4, -102, M.headR, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.restore();
    // 死亡后也画换弹/使用环之类不再显示
    return;
  }

  ctx.scale(facing, 1);
  const S_ = V6_PS;
  ctx.scale(S_, S_);
  ctx.lineJoin = 'round';

  const M = V6_PM;
  const moving = Math.abs(P.speedX || 0) > 0.15 && P.onGround !== false;
  const air = P.onGround === false;
  const sprint = !!P.sprint && moving;
  const crouch = !!P.crouch;
  const ph = (P.walkT || 0) * 4.5;
  // ---------- 姿态参数 ----------
  let hipH = M.hipH, lean = 0.06, A = 0, armA = 0.32;
  const br = Math.sin(gameT * 2.2) * 1.0;
  // v7：近战挥砍时的躯干扭转 / 重心前送 / 脚步（前脚迈步、后脚蹬地）
  const atkMelee = !!(P.attackAnim > 0 && !isGun && P.swing);
  let swU = 0, swE = 0, twistLean = 0, lungeX = 0, stepF = 0, stepB = 0;
  if (atkMelee) {
    const sp0 = P.swing; swU = clamp(1 - P.attackAnim / (P.attackDur || sp0.dur || 0.26), 0, 1); swE = v7Ease(swU);
    const d0 = sp0.dir, amp = sp0.heavy ? 1.5 : 1, bell = Math.sin(clamp(swU * 1.12, 0, 1) * Math.PI);
    twistLean = (d0 === 'down' || d0 === 'heavy' ? 0.20 : d0 === 'back' ? -0.26 : d0 === 'up' ? -0.13 : 0.13) * bell * amp;
    lungeX = (d0 === 'back' ? -5.5 : 5.0) * bell * amp * (sp0.heavy ? 1.2 : 1);
    stepF = (d0 === 'back' ? -8 : 9) * bell * amp; stepB = (d0 === 'back' ? 6 : -5) * bell * amp;
  }
  if (crouch) { hipH = M.hipH - 17; lean = 0.36; A = moving ? 0.4 : 0; armA = 0.22; }
  else if (sprint) { A = 0.82; lean = 0.25; armA = 0.85; }
  else if (moving) { A = 0.52; lean = 0.10; armA = 0.45; }
  if (P.hurtStun > 0) lean = -0.26 + (P.hurtStun / 0.32) * -0.1;
  if (P.pushAnim > 0) lean += 0.16;
  if (P.reloading) lean += 0.05;
  lean += twistLean;

  // ---------- 腿 ----------
  let legF, legB;
  if (air) {
    legF = { a: 0.72, b: 1.15 }; legB = { a: -0.3, b: 0.5 }; hipH += 1;
  } else if (crouch) {
    legF = { a: 0.92 + Math.sin(ph) * A * 0.6, b: 1.3 }; legB = { a: 0.2 + Math.sin(ph + Math.PI) * A * 0.6, b: 1.25 };
  } else if (moving) {
    legF = { a: Math.sin(ph) * A, b: 0.1 + Math.max(0, -Math.sin(ph - 0.5)) * 1.1 * (A / 0.52) * 0.8 };
    legB = { a: Math.sin(ph + Math.PI) * A, b: 0.1 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 1.1 * (A / 0.52) * 0.8 };
  } else {
    legF = { a: 0.07, b: 0.07 }; legB = { a: -0.07, b: 0.07 };
  }
  // 骨盆（含上下起伏）
  const bobY = moving ? -Math.abs(Math.sin(ph)) * 2.2 * (sprint ? 1.3 : 1) : br * 0.45;
  let hipX = lungeX, hipY = -hipH + bobY;
  const LF = v6LegPts(hipX + 2.5 + stepF, hipY, legF.a + (atkMelee ? stepF * 0.012 : 0), legF.b, M.thigh, M.shin, M.foot);
  const LB = v6LegPts(hipX - 2.5 + stepB, hipY, legB.a + (atkMelee ? stepB * 0.012 : 0), legB.b, M.thigh, M.shin, M.foot);
  // 贴地修正：若最低脚踝高于地面过多（下坡/腾空）忽略；若脚穿地则微调
  const lowest = Math.max(LF.ay, LB.ay); const over = (lowest + 3) - 0; if (over > 0 && !air) { const dy = -over + 0.01; hipY += dy; }

  // ---------- 躯干 ----------
  const chestX = hipX + Math.sin(lean) * M.torso, chestY = hipY - Math.cos(lean) * M.torso;
  const perpX = Math.cos(lean), perpY = Math.sin(lean);   // 躯干“向前”方向（用于肩膀偏移）
  const shF = { x: chestX + perpX * (3.5 + (atkMelee ? Math.abs(twistLean) * 26 : 0)), y: chestY + perpY * 3.5 - 1.5 };
  const shB = { x: chestX - perpX * 4.5, y: chestY - perpY * 4.5 - 1.5 };
  const headAng = lean * 0.55 + (P.hurtStun > 0 ? -0.25 : 0) + (crouch ? -0.1 : 0) + Math.sin(gameT * 2.2) * 0.012;
  const hcx = chestX + Math.sin(lean + (P.hurtStun > 0 ? -0.3 : 0)) * (M.neck + M.headR);
  const hcy = chestY - Math.cos(lean + (P.hurtStun > 0 ? -0.3 : 0)) * (M.neck + M.headR) - (air ? 1 : 0);

  // ---------- 手臂目标 ----------
  const armLen = M.upArm + M.foreArm;
  const aimL = facing > 0 ? aimAng : Math.PI - aimAng;
  const clampAim = () => { let a = aimL; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return clamp(a, -1.35, 1.35); };
  let handF = { x: shF.x + 4, y: shF.y + armLen * 0.9 }, handB = { x: shB.x + 2, y: shB.y + armLen * 0.92 };
  let weaponAng = null;      // null = 不画武器（徒手）
  let showWeapon = true, backSupport = false;
  const attacking = P.attackAnim > 0;

  if (P.useT > 0 && P.useItem) {
    // 使用医疗/食物：一手举到嘴边
    const it = ITEMS[P.useItem];
    handB = { x: hcx + 10, y: hcy + M.headR * 0.5 }; showWeapon = false; weaponAng = null;
    handF = { x: shF.x + 8, y: shF.y + armLen * 0.8 };
  } else if (P.pushAnim > 0) {
    // 推击：双臂前推
    const a = clampAim(); const dx = Math.cos(a), dy = Math.sin(a);
    handF = { x: shF.x + dx * armLen * 0.92, y: shF.y + dy * armLen * 0.92 - 3 };
    handB = { x: shB.x + dx * armLen * 0.86, y: shB.y + dy * armLen * 0.86 - 3 };
    showWeapon = false;
  } else if (!isGun) {
    // ---- v7 近战：多方向挥砍（前斜劈 / 上挑 / 下砸 / 回身 / 蓄力重击），起手角→结束角由武器曲线决定 ----
    const sp = P.swing || v7SwingParams(id, 0, 'front', false);
    if (inSafe && P.attackAnim <= 0) { showWeapon = false; weaponAng = null; }   // v9：安全屋收武器待机
    let sw = clamp(clampAim() * 0.8, -0.72, 0.72) + (moving ? Math.sin(ph) * 0.12 : 0) - 0.22;
    if (P.attackAnim > 0) {
      sw = lerp(sp.a0, sp.a1, swE);
      if (swU > 0.88) sw = lerp(sw, sp.a1 * 0.88, (swU - 0.88) / 0.12);   // 末段收势
    }
    const isBlade = wtypeOf(id) === 'blade';
    const reach = armLen * (isBlade ? 0.96 : 0.88) * (P.attackAnim > 0 ? 1 + 0.16 * swE : 1);
    // 肩点随躯干扭转前送 / 上提
    const shx = shF.x + (P.attackAnim > 0 ? Math.cos(sw) * 4.6 * swE : 0), shy = shF.y + (P.attackAnim > 0 ? Math.sin(sw) * 3.4 * swE : 0);
    handF = { x: shx + Math.cos(sw) * reach, y: shy + Math.sin(sw) * reach };
    handB = { x: shB.x + Math.sin(-armA * 0.6 + 0.15) * armLen * 0.9, y: shB.y + Math.cos(-armA * 0.6 + 0.15) * armLen * 0.9 };
    if (P.attackAnim > 0 || !crouch) {
      const swB = P.attackAnim > 0 ? lerp(sp.a0, sp.a1, clamp(swE - 0.2, 0, 1)) * 0.72 : sw - 0.35;
      handB = { x: shB.x + Math.cos(swB) * armLen * 0.62 + 4, y: shB.y + Math.sin(swB) * armLen * 0.62 + 10 }; backSupport = true;
    }
    weaponAng = sw;
    if (id === 'fists' || (inSafe && P.attackAnim <= 0)) weaponAng = null;
    // v7 刀光采样：记录本帧「柄部 / 尖端」在本地空间的位置，换算为世界米坐标（用于渐细拖尾多边形）
    if (P.attackAnim > 0 && id !== 'fists') {
      if (!P.trail) P.trail = [];
      if (V7_TRAIL_SAMPLES._owner !== P.trail) { V7_TRAIL_SAMPLES.length = 0; V7_TRAIL_SAMPLES._owner = P.trail; }
      const tipLen = (sp.tip || 60) * (P.attackHeavy ? 1.12 : 1) * (1 + 0.1 * swE);
      const dirx = Math.cos(sw), diry = Math.sin(sw);
      const hlx = handF.x - dirx * 8, hly = handF.y - diry * 8;
      const tlx = handF.x + dirx * tipLen, tly = handF.y + diry * tipLen;
      const last = V7_TRAIL_SAMPLES[V7_TRAIL_SAMPLES.length - 1];
      if (!last || last.t !== gameT) {
        V7_TRAIL_SAMPLES.push({
          id, t: gameT, heavy: !!P.attackHeavy, thin: sp.thin || 0.3, kind: sp.kind, col: sp.col, dir: sp.dir, step: sp.step,
          hxw: P.x + hlx * S_ * facing / PPM, hyw: P.y - hly * S_ / PPM, txw: P.x + tlx * S_ * facing / PPM, tyw: P.y - tly * S_ / PPM
        });
        if (V7_TRAIL_SAMPLES.length > 40) V7_TRAIL_SAMPLES.shift();
      }
    }
  } else {
    // ---- 枪械：瞄准抬手 / 后坐力 / 换弹 / 收枪 ----
    let th = clampAim();
    if (P.reloading) { const p = 1 - P.reloadT / P.reloadTotal; th = lerp(th, 0.95, 0.85) + Math.sin(p * Math.PI * 2) * 0.04; }
    if (inSafe && !attacking) th = 0.42;       // 安全屋里枪口朝下
    let reach = armLen * (w.kind === 'pistol' || w.kind === 'revolver' ? 0.70 : w.kind === 'smg' ? 0.72 : 0.62);
    let kick = 0; if (attacking && isGun) kick = clamp(P.attackAnim / 0.14, 0, 1);
    if (kick > 0) { th -= 0.07 * kick; reach -= 5.5 * kick; }
    const gx = shF.x + Math.cos(th) * reach, gy = shF.y + Math.sin(th) * reach;
    handF = { x: gx, y: gy };
    weaponAng = th;
    // 后手托枪/握把
    const px = -Math.sin(th), py = Math.cos(th);
    if (w.kind === 'pistol' || w.kind === 'revolver') handB = { x: gx - Math.cos(th) * 8 + px * 5, y: gy - Math.sin(th) * 8 + py * 5 };
    else handB = { x: gx - Math.cos(th) * 20 + px * 2, y: gy - Math.sin(th) * 20 + py * 2 };
    if (P.reloading) {
      const p = 1 - P.reloadT / P.reloadTotal; const cyc = Math.sin(p * Math.PI * 2);
      handB = { x: gx - Math.cos(th) * 6 + px * (8 + Math.abs(cyc) * 12), y: gy - Math.sin(th) * 6 + py * (8 + Math.abs(cyc) * 12) + 6 };
    }
    backSupport = true;
    if (P.reloading || (inSafe && !attacking)) backSupport = !!P.reloading;
  }
  const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
  const elbB = backSupport ? v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm)
                           : { x: shB.x + Math.sin(-armA * 0.62 + 0.05) * M.upArm, y: shB.y + Math.cos(-armA * 0.62 + 0.05) * M.upArm };
  if (!backSupport) { const a2 = -armA * 0.62 + 0.05 + 0.32; handB = { x: elbB.x + Math.sin(a2) * M.foreArm, y: elbB.y + Math.cos(a2) * M.foreArm }; }

  // =============== 开始绘制 ===============
  const wUp = 8.6, wFore = 7.6, wThigh = 11.2, wShin = 9.6;
  const hiTop = 'rgba(255,255,255,0.20)', hiSkin = 'rgba(255,255,255,0.24)';
  const armTopF = fc(C.top), armTopB = fc(C.topD);
  const legFc = fc(C.pants), legBc = fc(C.pantsD);

  // 1) 后臂（远侧，较暗）
  v6DrawArm(shB, elbB, handB, armTopB, v6Shade(armTopB, 0.85), fc(C.skinD), wUp, wFore, M.handR, null, fc(C.skinD));

  // 2) 后腿
  v6DrawLeg(LB, hipX - 2.5, hipY, legBc, null, fc(C.shoe), null, wThigh, wShin, M.foot, null);

  // 3) 背包（身后）
  if (S.gear.backpack) {
    const bp = S.gear.backpack.def; const bpCol = ({ satchel: '#6b5a3e', schoolbag: '#3e5a6b', hiking: '#7a4a3a', milpack: '#3a4434' })[bp] || '#6b5a3e';
    const bpRot = lean * 0.8 + (atkMelee ? -twistLean * 0.9 : 0) + (moving ? Math.sin(ph * 2) * 0.05 : 0);
    ctx.save(); ctx.translate(chestX - 2 - (atkMelee ? lungeX * 0.35 : 0), chestY + 8 + (atkMelee ? Math.abs(twistLean) * 4 : 0)); ctx.rotate(bpRot);
    v6OutlineRR(-17, -14, 17, 32, 6, fc(bpCol), 2.4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-15, 0, 13, 3);
    ctx.fillStyle = fc(v6Shade(bpCol, 0.75)); rr(-19, 2, 6, 12, 2); ctx.fill();
    for (let i = 0; i < (S.packExt || 0); i++) { ctx.fillStyle = fc('#4a4030'); rr(-22 - (i % 2) * 4, -8 + i * 9, 6, 8, 2); ctx.fill(); }
    ctx.restore();
  }

  // 4) 躯干（带渐变明暗 + 腰带 + 护甲）
  ctx.save();
  ctx.beginPath();
  const nx = Math.cos(lean), ny = Math.sin(lean); // 躯干前向单位
  v6Poly([[hipX - M.hipW, hipY + 2], [hipX + M.hipW, hipY + 2], [chestX + M.shW, chestY + 2], [chestX - M.shW * 1.05, chestY + 2], [chestX - M.shW * 0.9, chestY - 4], [chestX + M.shW * 0.85, chestY - 4]], fc(C.top), C.ol, 3.4);
  ctx.clip();
  // 暗面（背侧 40%）
  v6Poly([[chestX - M.shW * 1.3, chestY + 6], [chestX - M.shW * 0.15, chestY + 6], [hipX - M.hipW * 0.1, hipY + 4], [hipX - M.hipW * 1.3, hipY + 4]], fc(C.topD));
  // 亮面（前胸受光）
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; v6Poly([[chestX + 2, chestY - 4], [chestX + M.shW * 0.8, chestY - 4], [hipX + M.hipW * 0.7, hipY], [hipX + 1, hipY]]);
  // 腰带
  ctx.fillStyle = fc('#2a221a'); ctx.fillRect(hipX - 12, hipY - 7, 24, 6); ctx.fillStyle = fc('#c9a24a'); ctx.fillRect(hipX + 2, hipY - 7, 5, 6);
  // 衣服破损 / 口袋
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(hipX - 9, hipY + 16, 9, 8);
  ctx.restore();
  // 护甲（躯干护具）
  if (C.torsoDef === 'kevlar' || C.torsoDef === 'riot_vest' || C.torsoDef === 'scrapplate') {
    ctx.save(); ctx.translate(chestX, chestY + 2); ctx.rotate(lean);
    const ac = C.torsoDef === 'riot_vest' ? '#3a444e' : C.torsoDef === 'scrapplate' ? '#8a7f66' : '#3e5266';
    v6OutlineRR(-9, -3, 20, 24, 4, fc(ac), 2.2); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-7, -1, 16, 4);
    if (C.torsoDef === 'scrapplate') { ctx.fillStyle = '#5a5242'; ctx.fillRect(-7, 6, 4, 4); ctx.fillRect(4, 6, 4, 4); ctx.fillRect(-7, 14, 4, 4); ctx.fillRect(4, 14, 4, 4); }
    if (C.torsoDef === 'riot_vest') { ctx.fillStyle = '#232b33'; ctx.fillRect(-9, 14, 20, 3); }
    ctx.restore();
  }
  // 围巾（职业色，随风飘动）
  { ctx.save(); ctx.translate(chestX, chestY + 1); ctx.rotate(lean);
    ctx.fillStyle = fc(C.scarf); rr(-11, -5, 23, 8, 3.5); ctx.fill(); ctx.strokeStyle = C.ol; ctx.lineWidth = 2; rr(-11, -5, 23, 8, 3.5); ctx.stroke();
    const sw = Math.sin(gameT * 7) * 3 + (sprint ? 6 : 0);
    ctx.fillStyle = fc(C.scarf); ctx.beginPath(); ctx.moveTo(-9, -3); ctx.quadraticCurveTo(-20 - (sprint ? 8 : 0), 2 + sw, -26 - (sprint ? 10 : 0), 10 + sw); ctx.quadraticCurveTo(-18, 6 + sw, -8, 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.ol; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore(); }

  // 5) 前腿
  v6DrawLeg(LF, hipX + 2.5, hipY, legFc, null, fc(C.shoe), C.shoeHi, wThigh, wShin, M.foot, hiTop);

  // 6) 颈 + 头
  v6Limb(chestX, chestY - 1, hcx, hcy + M.headR * 0.4, 9, fc(C.skinD), null, C.ol);
  v6DrawHead(hcx, hcy, M.headR, headAng, { skin: fc(C.skin), skinD: fc(C.skinD), hair: C.hair, ol: C.ol }, { headDef: S.gear.head ? S.gear.head.def : null, sweat: painEff() > 40, frown: (P.hurtStun > 0 ? -3 : 0) });

  // 7) 前臂 + 武器（武器在手臂之下、躯干之上绘制；手在武器上方）
  // 先画手肘到手的上臂段（让武器压在前臂上更自然）
  v6Limb(shF.x, shF.y, elbF.x, elbF.y, wUp, armTopF, hiTop);
  // 武器
  if (showWeapon && id !== 'fists' && weaponAng !== null) {
    ctx.save(); ctx.translate(handF.x, handF.y); ctx.rotate(weaponAng);
    // 枪身投影
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(2, -3, 56, 14, 4); ctx.fill();
    ctx.translate(-2, -1.5);
    drawWeaponShape(id, 0);
    ctx.restore();
  }
  v6Limb(elbF.x, elbF.y, handF.x, handF.y, wFore, armTopF, hiTop);
  // 前手
  ctx.fillStyle = C.ol; ctx.beginPath(); ctx.arc(handF.x, handF.y, M.handR + 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = fc(C.skin); ctx.beginPath(); ctx.arc(handF.x, handF.y, M.handR, 0, Math.PI * 2); ctx.fill();

  // 8) 使用物品时手里的东西
  if (P.useT > 0 && P.useItem && ITEMS[P.useItem]) {
    ctx.save(); ctx.translate(handB.x, handB.y - 5); ctx.scale(0.62, 0.62); drawItemIcon(P.useItem, 0, 0, 40); ctx.restore();
    // 医疗十字微光
    v6Glow(handB.x, handB.y - 6, 20, '140,240,170', 0.4);
  }
  // 9) 受击闪白遮罩感（额外的一层白光轮廓）
  if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 20, 44, lean, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }

  ctx.restore();   // 结束本地坐标

  // =============== 头顶 UI（屏幕坐标，不受镜像影响） ===============
  const topY = feetY - 150 * (crouch ? 0.82 : 1);
  if (P.useT > 0 && P.useTotal > 0) {
    const p = 1 - P.useT / P.useTotal; const it = ITEMS[P.useItem];
    // 环形进度（v6：围绕头部的环）
    v6Ring(sx, topY + 34, 30, p, '#9fe8a0', 4.5);
    ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 52, topY - 8, 104, 22, 6); ctx.fill();
    text(`使用 ${it ? it.name : ''} (${nf1(Math.max(0, P.useT))}s)`, sx, topY + 7, '#c8f5c8', 12.5, 'center', 700);
  }
  if (P.reloading) {
    const p = 1 - P.reloadT / P.reloadTotal;
    v6Ring(sx, topY + 40, 26, p, P.reloadKind === 'unjam' ? '#ffb24a' : '#7fd4ff', 4.5);
    ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 44, topY - 6, 88, 22, 6); ctx.fill();
    text(P.reloadKind === 'unjam' ? '排除故障' : '装填中', sx, topY + 9, '#cfe6ff', 12.5, 'center', 700);
  }
  if (crouch && !P.reloading) { ctx.fillStyle = 'rgba(10,22,16,0.72)'; rr(sx - 30, topY + 4, 60, 19, 5); ctx.fill(); text('潜行中', sx, topY + 17, '#9fe8a0', 12.5, 'center', 800); }
  if (S.bleed > 0 && Math.random() < 0.14) FX.parts.push({ x: P.x + rand(-0.15, 0.15), y: rand(0.5, 1.1), vx: rand(-0.3, 0.3), vy: 0.1, col: '#a01c1c', t: 0.5, life: 0.5, size: rand(2, 3.5), grav: 9 });
  // v7：蓄力环（按住左键蓄力时围绕头顶） + 当前段位小徽标
  if ((P.chargeT || 0) > 0 && !P.reloading) {
    const cp = clamp(P.chargeT / V7_CHARGE.full, 0, 1); const full = cp >= 0.999;
    v6Ring(sx, topY + 34, 30, cp, full ? '#ff7a3a' : '#ffd66a', 5);
    if (full) v6Glow(sx, topY + 34, 46, '255,150,70', 0.30);
    ctx.fillStyle = 'rgba(12,8,6,0.78)'; rr(sx - 40, topY - 8, 80, 22, 6); ctx.fill();
    text(full ? '蓄力已满' : '蓄力…', sx, topY + 7, full ? '#ffb060' : '#ffe2a8', 12.5, 'center', 800);
  }
}

function drawWorldFX() {
  if (V6C._lastT == null) V6C._lastT = gameT;
  const dt = clamp(gameT - V6C._lastT, 0, 0.1); V6C._lastT = gameT;
  // 1) 地面血迹贴花（世界锚定）
  for (const dd of FX.decals) {
    const dsx = dd.x * PPM - camX; if (dsx < -90 || dsx > W + 90) continue;
    ctx.fillStyle = `rgba(70,16,16,${dd.a})`; ctx.beginPath(); ctx.ellipse(dsx, GY + 10, dd.r * PPM, dd.r * PPM * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(96,20,18,${dd.a * 0.55})`; ctx.beginPath(); ctx.ellipse(dsx + dd.r * PPM * 0.4, GY + 8, dd.r * PPM * 0.34, dd.r * PPM * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  }
  // 2) 墙面弹孔（世界米坐标 → 屏幕；随时间变淡直至消失）
  if (FX.wallHoles && FX.wallHoles.length) {
    for (let i = FX.wallHoles.length - 1; i >= 0; i--) {
      const h = FX.wallHoles[i]; h.t -= dt; if (h.t <= 0) { FX.wallHoles.splice(i, 1); continue; }
      const hx = h.x * PPM - camX, hy = GY - h.y * PPM; if (hx < -20 || hx > W + 20) continue;
      const a = clamp(h.t / 3, 0, 1); const r = 3.2 + (h.r || 0) * 2;
      ctx.fillStyle = `rgba(10,12,14,${0.78 * a})`; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(210,205,190,${0.42 * a})`; ctx.beginPath(); ctx.arc(hx, hy, r + 2, 0, Math.PI * 2); ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(200,196,184,${0.34 * a})`; ctx.stroke();
      ctx.strokeStyle = `rgba(10,12,14,${0.5 * a})`; ctx.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) { const A = k * 1.57 + (h.seed || 0.6) * k; ctx.beginPath(); ctx.moveTo(hx + Math.cos(A) * r, hy + Math.sin(A) * r); ctx.lineTo(hx + Math.cos(A) * (r + 7 + (k % 2) * 4), hy + Math.sin(A) * (r + 7 + (k % 2) * 4)); ctx.stroke(); }
    }
  }
  // 3) 爆炸
  for (const b of FX.booms) {
    const p = 1 - b.t / b.life; const sx = b.x * PPM - camX, sy = GY - 0.8 * PPM; const r = (0.4 + p * 1.0) * b.r * PPM * 0.85;
    const g = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r); g.addColorStop(0, `rgba(255,240,180,${0.9 * (1 - p)})`); g.addColorStop(0.45, `rgba(255,140,50,${0.75 * (1 - p)})`); g.addColorStop(1, 'rgba(120,40,10,0)');
    ctx.fillStyle = g; circle(sx, sy, r); ctx.fill();
    ctx.strokeStyle = `rgba(255,210,150,${0.5 * (1 - p)})`; ctx.lineWidth = 3; circle(sx, sy, r * 1.02); ctx.stroke();
  }
  // 4) 噪音波纹（地面椭圆环）
  for (const r of FX.rings) {
    const p = 1 - r.t / r.life; const rr2 = (0.3 + p * (r.max - 0.3)) * PPM; if (rr2 < 2) continue;
    const quiet = r.kind === 'step' || r.kind === 'lock' || r.kind === 'work';
    const col = r.kind === 'gun' ? '255,205,105' : r.kind === 'boom' ? '255,125,60' : r.kind === 'alarm' ? '255,90,90' : r.kind === 'scream' ? '255,110,220' : r.kind === 'heal' ? '140,240,160' : quiet ? '150,170,185' : '160,190,210';
    ctx.strokeStyle = `rgba(${col},${(quiet ? 0.28 : 0.72) * (1 - p)})`; ctx.lineWidth = quiet ? 1.6 : (r.kind === 'gun' || r.kind === 'boom' ? 3.6 : 2.4);
    ctx.beginPath(); ctx.ellipse(r.x * PPM - camX, GY - 4, rr2, rr2 * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    if (r.kind === 'gun' && p < 0.5) { ctx.strokeStyle = `rgba(${col},${0.32 * (1 - p * 2)})`; ctx.beginPath(); ctx.ellipse(r.x * PPM - camX, GY - 4, rr2 * 0.86, rr2 * 0.36, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 4.5) v7：尸潮预警 —— 远景剪影群（沿地平线挪动）+ 地面震动
  if (TH.horde && world) {
    const n = 26; for (let i = 0; i < n; i++) {
      const spd = 12 + (i % 5) * 9; const gx = ((i * 137 + gameT * spd + camX * 0.35) % (W + 120)) - 60; const gy = GY - 92 - (i % 3) * 22 - 26;
      const sway = Math.sin(gameT * 2.2 + i * 1.3) * 5; const hh = 46 + (i % 4) * 7;
      ctx.fillStyle = `rgba(8,6,8,${0.34 + (i % 3) * 0.06})`;
      ctx.beginPath(); ctx.ellipse(gx, gy + 22, 7, hh * 0.42, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(gx - 5 + sway * 0.3, gy, 10, hh * 0.5);
      ctx.beginPath(); ctx.arc(gx + sway * 0.5, gy - 6, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(gx - 6, gy + hh * 0.45, 4, 14); ctx.fillRect(gx + 2, gy + hh * 0.45, 4, 14);
    }
    // 地面细碎震动（仅渲染层，不影响逻辑）
    shake = Math.max(shake, 0.45 + 0.35 * Math.abs(Math.sin(gameT * 9.5)) + (TH.waveTimer < 1.2 ? 0.6 : 0));
  }
  // 4.6) v7：地面环境碎屑（碎玻璃 / 弹壳 / 旧弹孔，随镜头视差固定在世界锚点，确定性哈希）
  if (world && S.sceneId !== 'safehouse') {
    const sc0 = SCENES[S.sceneId] || {}; const indoor = !!sc0.interior;
    const p0 = Math.floor((camX - 60) / 72) * 72;
    for (let wx = p0; wx < camX + W + 60; wx += 72) {
      const h1 = Math.abs(Math.sin(wx * 0.137 + 1.7)) , h2 = Math.abs(Math.sin(wx * 0.291 + 4.2)), h3 = Math.abs(Math.sin(wx * 0.07 + 9.1));
      const sx0 = wx - camX, yy0 = GY + 12 + h3 * 58;
      if (indoor) {
        // 室内：碎玻璃反光 + 灰尘
        ctx.fillStyle = `rgba(170,220,240,${0.16 + h1 * 0.20})`;
        ctx.beginPath(); ctx.moveTo(sx0 + h2 * 16, yy0); ctx.lineTo(sx0 + h2 * 16 + 5 + h1 * 5, yy0 + 2); ctx.lineTo(sx0 + h2 * 16 + 2, yy0 + 4 + h2 * 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.beginPath(); ctx.ellipse(sx0 + 30 + h1 * 20, yy0 + 4, 16 + h3 * 18, 5, 0.2, 0, Math.PI * 2); ctx.fill();
      } else {
        // 室外：弹壳 + 碎玻璃 + 干涸污渍 + 细小裂纹
        ctx.fillStyle = `rgba(224,180,90,${0.34 + h2 * 0.3})`; ctx.save(); ctx.translate(sx0 + h1 * 34, yy0 + 20 + h2 * 12); ctx.rotate(h3 * 3.1); ctx.fillRect(-4, -1.5, 8, 3); ctx.restore();
        ctx.fillStyle = `rgba(190,220,240,${0.12 + h3 * 0.16})`; ctx.beginPath(); ctx.moveTo(sx0 + 12 + h2 * 40, yy0 + 6); ctx.lineTo(sx0 + 18 + h2 * 40, yy0 + 8); ctx.lineTo(sx0 + 14 + h2 * 40, yy0 + 12); ctx.closePath(); ctx.fill();
        if (h1 > 0.52) { ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(sx0 + 20, yy0 + 26); ctx.lineTo(sx0 + 34 + h2 * 14, yy0 + 30 + h1 * 6); ctx.lineTo(sx0 + 48, yy0 + 26); ctx.stroke(); }
        if (h3 > 0.6) { ctx.fillStyle = 'rgba(52,16,14,0.22)'; ctx.beginPath(); ctx.ellipse(sx0 + 44, yy0 + 34, 12 + h2 * 10, 3.4, 0.1, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }
  // 5) 枪口焰（v7）+ 刀光拖尾带（基于武器尖端/柄部最近数帧位置生成的渐细多边形）
  v7DrawTrails();
  for (const s of FX.slashes) {
    if (s.type === 'muzzle') {
      const p = 1 - s.t / s.life; const sx = s.x * PPM - camX, sy = GY - s.yUp * PPM; const R = s.r * PPM;
      const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, R * 1.6); g.addColorStop(0, `rgba(255,244,200,${0.95 * (1 - p)})`); g.addColorStop(0.4, `rgba(255,170,70,${0.6 * (1 - p)})`); g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; circle(sx, sy, R * 1.6); ctx.fill();
      ctx.fillStyle = `rgba(255,236,170,${1 - p})`;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + s.side * R * (1.5 + (s.big ? 0.8 : 0)) * (0.6 + p), sy - R * 0.42); ctx.lineTo(sx + s.side * R * 0.66, sy); ctx.lineTo(sx + s.side * R * 1.2 * (0.6 + p), sy + R * 0.42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,255,240,${0.9 * (1 - p)})`; circle(sx, sy, R * 0.34); ctx.fill();
    }
    // v7：旧月牙刀光已废弃（改为 v7DrawTrails 的渐细拖尾带）
  }
  // 6) 子弹曳光（带渐隐头尾）
  for (const t of FX.tracers) {
    const a = t.t / t.life; const x1 = t.x1 * PPM - camX, y1 = GY - t.y1 * PPM, x2 = t.x2 * PPM - camX, y2 = GY - t.y2 * PPM;
    ctx.globalAlpha = a; ctx.strokeStyle = t.col || '#ffe0a0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(1, 'rgba(255,240,200,0)'); g.addColorStop(0, 'rgba(255,240,200,0.35)'); // 头部亮
    ctx.globalAlpha = a * 0.6; ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.globalAlpha = a; ctx.fillStyle = '#fffbe8'; circle(x2, y2, 2.4); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // 7) 粒子（血雾 / 弹壳 / 碎屑 / 烟）
  for (const p of FX.parts) {
    const psx = p.x * PPM - camX, psy = GY - p.y * PPM; if (psx < -30 || psx > W + 30) continue;
    const lifeK = clamp(p.t / p.life, 0, 1);
    if (p.smoke) { ctx.globalAlpha = lifeK * 0.42; ctx.fillStyle = p.col; circle(psx, psy, p.size * (1.6 - lifeK * 0.6)); ctx.fill(); }
    else if (p.rot != null) { ctx.globalAlpha = clamp(lifeK * 2.2, 0, 1); ctx.save(); ctx.translate(psx, psy); ctx.rotate(p.rot); ctx.fillStyle = '#2a2416'; ctx.fillRect(-p.size * 1.6, -p.size / 2, p.size * 3.2, p.size); ctx.fillStyle = '#e0b24a'; ctx.fillRect(-p.size * 1.2, -p.size / 2 + 0.6, p.size * 2.4, p.size * 0.5); ctx.restore(); }
    else if (p.blood) { ctx.globalAlpha = lifeK; ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(psx, psy, p.size * 1.25, p.size * 0.82, p.rot || 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.globalAlpha = lifeK; ctx.fillStyle = p.col; ctx.fillRect(psx - p.size / 2, psy - p.size / 2, p.size, p.size); }
  }
  ctx.globalAlpha = 1;
  // 8) 物理掉落物（带地面投影 / 微光 / 名称）
  for (const d of FX.drops) {
    const dsx = d.x * PPM - camX; if (dsx < -70 || dsx > W + 70) continue;
    const sh = clamp(1 - d.y / 2.6, 0.3, 1);
    ctx.fillStyle = `rgba(0,0,0,${0.38 * sh})`; ctx.beginPath(); ctx.ellipse(dsx, GY + 7, 15 * sh, 4.5 * sh, 0, 0, Math.PI * 2); ctx.fill();
    const fl = d.life < 4 && Math.floor(gameT * 8) % 2 === 0;
    const bob = Math.sin(gameT * 3 + (d.x * 7)) * 2;
    const dy = GY - d.y * PPM - 14 + bob;
    ctx.save(); ctx.globalAlpha = fl ? 0.45 : 1;
    const col = (typeof v13DropCol === 'function' && v13DropCol(d)) || (ITEMS[d.k] ? ITEMS[d.k].color : '#ffd66a');
    const g = ctx.createRadialGradient(dsx, dy, 2, dsx, dy, 26); g.addColorStop(0, hexA(col, 0.32)); g.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = g; circle(dsx, dy, 26); ctx.fill();
    ctx.translate(dsx, dy); ctx.rotate(d.rot || 0);
    if (d.wid && typeof drawWeaponIcon === 'function') { ctx.scale(1.1, 1.1); drawWeaponIcon(d.wid, 0, 0, 52); }
    else if (d.arm && typeof drawGearIcon === 'function') drawGearIcon(d.arm.def, 0, 0, 30);
    else drawItemIcon(d.k, 0, 0, 30);
    ctx.restore();
    ctx.globalAlpha = fl ? 0.5 : 0.95; text((typeof v13DropText === 'function' ? v13DropText(d) : ((ITEMS[d.k] ? ITEMS[d.k].name : d.k) + (d.n > 1 ? '×' + d.n : ''))), dsx, dy - 20, col, 11.5, 'center', 700); ctx.globalAlpha = 1;
  }
  // 9) 飘字
  for (const f of FX.floaters) { const p = 1 - f.t / f.life; ctx.globalAlpha = clamp(f.t / f.life * 1.6, 0, 1); const yy = GY - f.y * PPM - p * 36; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,8,10,0.75)'; ctx.font = `800 ${f.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.strokeText(f.text, f.x * PPM - camX, yy); ctx.textAlign = 'left'; text(f.text, f.x * PPM - camX, yy, f.col, f.size, 'center', 800); } ctx.globalAlpha = 1;
}

// ------------------------------ v7 刀光拖尾带（渐细多边形，0.12–0.18s 衰减） ------------------------------
function v7DrawTrails() {
  const now = gameT; const arr = V7_TRAIL_SAMPLES;
  while (arr.length && now - arr[0].t > 0.24) arr.shift();
  if (arr.length < 2) return;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let i = 0;
  while (i < arr.length) {
    const a = arr[i]; let j = i;
    while (j + 1 < arr.length && arr[j + 1].id === a.id && (arr[j + 1].t - arr[j].t) < 0.06 && arr[j + 1].dir === a.dir) j++;
    if (j > i) {
      const L0 = 0.155 + (a.heavy ? 0.025 : 0);
      // 1) 内部半透明带（逐段四边形，尾端渐细、渐隐）
      for (let k = i; k < j; k++) {
        const s0 = arr[k], s1 = arr[k + 1];
        const age0 = now - s0.t, age1 = now - s1.t; const L = L0 + (s0.heavy ? 0.02 : 0);
        if (age1 > L || age0 > L) continue;
        const w0 = v7TrailW(s0, age0, L), w1 = v7TrailW(s1, age1, L);
        if (w0 <= 0.012 || w1 <= 0.012) continue;
        const ix0 = lerp(s0.txw, s0.hxw, w0), iy0 = lerp(s0.tyw, s0.hyw, w0);
        const ix1 = lerp(s1.txw, s1.hxw, w1), iy1 = lerp(s1.tyw, s1.hyw, w1);
        const X0 = s0.txw * PPM - camX, Y0 = GY - s0.tyw * PPM, X1 = s1.txw * PPM - camX, Y1 = GY - s1.tyw * PPM;
        const Q0x = ix0 * PPM - camX, Q0y = GY - iy0 * PPM, Q1x = ix1 * PPM - camX, Q1y = GY - iy1 * PPM;
        const fade = clamp(1 - age1 / L, 0, 1); const col = s1.col || [255, 235, 210];
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${clamp((0.10 + 0.36 * fade) * (s1.heavy ? 1.25 : 1), 0, 0.7)})`;
        ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.lineTo(Q1x, Q1y); ctx.lineTo(Q0x, Q0y); ctx.closePath(); ctx.fill();
      }
      // 2) 外缘亮线（尖端轨迹，随寿命淡出）+ 重击额外橙色外缘
      for (let k = i; k < j; k++) {
        const s0 = arr[k], s1 = arr[k + 1]; const age1 = now - s1.t; const L = L0 + (s0.heavy ? 0.02 : 0);
        if (age1 > L) continue; const fade = clamp(1 - age1 / L, 0, 1);
        const X0 = s0.txw * PPM - camX, Y0 = GY - s0.tyw * PPM, X1 = s1.txw * PPM - camX, Y1 = GY - s1.tyw * PPM;
        const lw = s1.heavy ? 3.2 : s1.kind === 'blade' ? 1.8 : 2.5;
        ctx.lineWidth = lw; ctx.strokeStyle = `rgba(255,252,244,${clamp(0.62 * fade, 0, 1)})`;
        ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
        if (s1.heavy) { ctx.lineWidth = lw + 2.2; ctx.strokeStyle = `rgba(255,116,52,${clamp(0.45 * fade, 0, 1)})`; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke(); }
        if (s1.kind === 'blade' && !s1.heavy) { ctx.lineWidth = lw + 3.2; ctx.strokeStyle = `rgba(150,205,255,${clamp(0.18 * fade, 0, 1)})`; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke(); }
      }
    }
    i = j + 1;
  }
  ctx.restore();
}
try { if (typeof window !== 'undefined' && window.__UC) Object.defineProperty(window.__UC, 'trailSamples', { get() { return V7_TRAIL_SAMPLES; } }); } catch (e) { }
