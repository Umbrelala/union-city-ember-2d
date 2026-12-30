// =====================================================================================
//  v16 增量层 C（p20c）：潜行感知改造 + 飞扑丧尸平衡 + HUD 隐蔽状态 + 状态图标「?」「!」
//   · 视觉：视野锥（距离 + 朝向角度 ±62°，蹲伏 ±42° + 距离×0.5）+ 遮挡（车 / 售货机 / 路障 / 爆炸桶蹲伏 / 断电阴影）
//   · 状态机（沿用现有状态名，避免破坏其它系统）：patrol（巡逻路点 + 停留随机转向）
//       → investigate（可疑「?」：走向最后声源 / 最后目击点，张望后回巡逻，不永久仇恨）
//       → chase（发现「!」：追击；丢失目标 → 回到 investigate 搜索最后目击点 → patrol）
//       → attack / scream / charge（原逻辑保留）→ 飞扑：pounce（前摇 0.64~0.8s，可被打断/推开/闪避）
//       → leap（空中 0.30s，可被 Z 翻滚无敌帧躲开 / 侧移躲开）→ recover（扑空硬直 0.95s，给反击窗口）
//   · 飞扑：仅 runner；伤害 = z.dmg × 0.68（随难度/危险等级已由 makeZombie/hurtPlayer 缩放）；同屏并发 1~2
//   · 受击无敌帧：hurtPlayer 中 P.invuln 0.35 → 0.50 秒
// =====================================================================================
const V16AI = { pouncers: 0, cap: 1, lastBeep: 0, ids: 0 };

function v16S(z) {
  if (!z.v16) z.v16 = { wpX: null, idleT: rand(0.5, 2.0), lookT: 0, lastX: z.x, pounceCd: rand(1.5, 3.2), pounceT: 0, pounceMax: 0.7, dirX: 1, leapT: 0, leapV: 0, leapHit: false, recT: 0, search: false };
  return z.v16;
}
// 飞扑并发上限：普通 1 只；高危险区（≥3）/ 尸潮 / 硬核难度 2 只
function v16PounceCap() {
  const dg = (SCENES[S.sceneId] || {}).danger || 0;
  const hard = (typeof diff === 'function' && diff() && diff().zDmg > 1.05);
  return (TH.horde || dg >= 3 || hard) ? 2 : 1;
}
function v16Pouncers(exclude) {
  let n = 0; for (const o of zombies) { if (o === exclude || o.dead) continue; if (o.state === 'pounce' || o.state === 'leap') n++; }
  return n;
}

// ---------------- 视野锥：距离 + 角度 + 遮挡 + 姿态/阴影 ----------------
function v16SeesPlayer(z, d, sc) {
  if (P.dead || P.y >= 1.0) return false;
  const dxP = P.x - z.x, distP = Math.abs(dxP);
  if (typeof losBlocked === 'function' && losBlocked(z.x, P.x)) return false;   // 车 / 售货机 / 路障 / 蹲伏时爆炸桶遮挡
  let vision = d.awareness * (1 + 0.08 * (sc.danger - 1)) * (typeof v8WxVisionMul === 'function' ? v8WxVisionMul() : 1);
  const chasing = z.state === 'chase' || z.state === 'attack' || z.state === 'scream' || z.state === 'charge' || z.state === 'pounce' || z.state === 'leap';
  if (chasing) vision *= 1.35;
  if (P.crouch) vision *= 0.5;                 // 蹲伏：更难被看到
  if (P.sprint) vision *= 1.12;                // 奔跑：更显眼
  if (!TH.power) vision *= 0.8;                // 断电（阴影）：视野变差
  if (distP > vision) return false;
  if (distP < 1.3) return true;                // 贴身必被察觉
  // 视野锥角度：以丧尸朝向为 0 轴，看向玩家胸口
  const eyeY = d.h * 0.74, tgtY = P.y + 0.92;
  const ang = Math.atan2(tgtY - eyeY, dxP * (z.facing || 1));
  const half = (P.crouch ? 42 : 62) * Math.PI / 180;
  return Math.abs(ang) <= half;
}

// ---------------- 丧尸 AI（覆盖 p4 updateZombie） ----------------
function updateZombie(z, dt) {
  if (typeof v9PreZombie === 'function' && v9PreZombie(z, dt)) return;
  const d = ZOMBIES[z.type]; const sc = SCENES[S.sceneId]; const v = v16S(z);
  if (z.flash > 0) z.flash -= dt;
  if (z.hitFx > 0) z.hitFx -= dt;
  if (v.pounceCd > 0) v.pounceCd -= dt;
  // 击退速度 → 位移
  if (Math.abs(z.kbv) > 0.1) {
    z.x = clamp(z.x + z.kbv * dt, 2.3, world.len - 0.9);
    z.kbv -= sign(z.kbv) * Math.min(Math.abs(z.kbv), 26 * dt);
    if (z.kbH > 0) { z.kbH -= dt * 1.9; if (z.kbH < 0) z.kbH = 0; }
    if (z.stun < 0.12 && z.state !== 'charge' && z.state !== 'leap') z.stun = Math.max(z.stun, 0.12);
  } else { z.kbv = 0; if (z.kbH > 0 && z.state !== 'leap') z.kbH = Math.max(0, z.kbH - dt * 1.9); }
  if (z.atkCd > 0) z.atkCd -= dt;
  if (z.screamCd > 0) z.screamCd -= dt;
  if (z.chargeCd > 0) z.chargeCd -= dt;
  // 硬直：打断前摇（含飞扑蓄力/飞扑/嘶吼/冲撞）—— 推开/踹击/重击都能打断飞扑
  if (z.stun > 0) {
    z.stun -= dt; z.windup = 0;
    if (z.state === 'scream' || z.state === 'charge') { z.state = 'chase'; z.chargeWind = 0; }
    if (z.state === 'pounce' || z.state === 'leap' || z.state === 'recover') {
      if (z.state === 'pounce' || z.state === 'leap') FX.floaters.push({ x: z.x, y: d.h + 0.15, text: '飞扑被打断！', col: '#9fd8ff', t: 0.8, life: 0.8, size: 16 });
      z.state = 'chase'; z.kbH = 0; v.leapT = 0; v.pounceCd = Math.max(v.pounceCd, 1.4);
    }
    return;
  }
  const dxP = P.x - z.x, distP = Math.abs(dxP), dirP = sign(dxP || 1);
  const spdState = z.state === 'chase' ? 10 : z.state === 'attack' ? 2 : z.state === 'charge' ? 18 : z.state === 'pounce' ? 1.5 : z.state === 'leap' ? 14 : z.state === 'recover' ? 1 : 4.5;
  z.anim += dt * spdState;
  // ---------- 视野感知（每 0.2 秒一次；距离 + 角度 + 遮挡） ----------
  z.senseT -= dt;
  if (z.senseT <= 0) {
    z.senseT = 0.2;
    if (!P.dead && v16SeesPlayer(z, d, sc)) {
      const chasing = z.state === 'chase' || z.state === 'attack' || z.state === 'scream' || z.state === 'charge' || z.state === 'pounce' || z.state === 'leap' || z.state === 'recover';
      if (!chasing) {
        if (z.state === 'investigate') showToast('！丧尸锁定了你', 1.0);
        else showToast('！丧尸发现了你', 1.2);
        if (z.state === 'patrol' || z.state === 'investigate') { z.state = 'chase'; }
      }
      z.alerted = true; z.alert = 1; z.lastSeen = 0; v.lastX = P.x; v.search = false;
    } else if (z.state === 'patrol' || z.state === 'investigate') {
      z.alert = Math.max(0, z.alert - 0.08);
    }
  }
  switch (z.state) {
    case 'patrol': {   // 巡逻路径点 + 停留 / 随机转向
      if (z.v17StallT > 0) { z.v17StallT -= dt; z.dir = 0; break; }   // v17：前方被挡 → 原地等让路（不被顶退）
      z.alert = Math.max(0, z.alert - dt * 0.1);
      if (v.idleT > 0) {           // 停留张望：随机转向
        v.idleT -= dt; v.lookT -= dt; z.dir = 0;
        if (v.lookT <= 0) { v.lookT = rand(0.55, 1.35); z.facing = pick([-1, 1]); }
        if (v.idleT <= 0) v.wpX = null;
        break;
      }
      if (v.wpX == null) { if (z.v17Turn) { v.wpX = clamp(z.x + rand(2.6, 4.6) * z.v17Turn, 3.0, world.len - 1.8); z.v17Turn = 0; } else v.wpX = clamp(z.x + rand(3.2, 6.0) * pick([-1, 1]), 3.0, world.len - 1.8); }
      const dxw = v.wpX - z.x, sw = sign(dxw || 1);
      if (Math.abs(dxw) > 0.35) {
        z.x += sw * 0.46 * z.speed * dt * (P.crouch ? 0.9 : 1); z.facing = sw; z.dir = sw;
      } else { v.idleT = rand(0.9, 2.2); v.lookT = 0; }
      if (z.x <= 3.02) { z.x = 3.02; v.wpX = null; v.idleT = 0.5; } else if (z.x >= world.len - 1.62) { z.x = world.len - 1.62; v.wpX = null; v.idleT = 0.5; }
      break;
    }
    case 'investigate': {   // 可疑「?」：走向声源 / 最后目击点，张望后回巡逻（不永久仇恨）
      if (z.v17StallT > 0) { z.v17StallT -= dt; break; }   // v17：让路等待
      const dx = z.targetX - z.x; const s = sign(dx || 1);
      if (Math.abs(dx) > 0.45) {
        const blk = barricadeBlocking(z.x, s, d.radius);
        if (blk) { z.x = blk.x - s * (0.7 + d.radius); if (z.atkCd <= 0) { damageBarricade(blk); z.atkCd = 0.9; } }
        else { z.x += s * z.speed * 0.78 * dt; z.facing = s; }
        z.timer = 0; v.lookT = 0;
      } else {
        z.timer += dt; v.lookT -= dt;
        if (v.lookT <= 0) { v.lookT = rand(0.65, 1.4); z.facing = pick([-1, 1]); }   // 原地张望
        if (z.timer > (v.search ? 3.4 : 2.6)) { z.state = 'patrol'; z.alerted = false; z.alert = Math.max(0, z.alert - 0.25); z.walkT = 0; z.timer = 0; v.search = false; v.wpX = null; v.idleT = 0.35; }
      }
      break;
    }
    case 'chase': {
      z.lastSeen += dt; z.alert = Math.min(1, z.alert + dt * 2);
      // 嘶吼丧尸
      if (z.type === 'screamer' && z.screamCd <= 0 && distP < 11 && !P.dead) { z.state = 'scream'; z.screamT = 1.05; z.screamMax = 1.05; z.windup = 0; Sfx.growl(); break; }
      // 特殊感染者冲撞
      if (d.boss && z.chargeCd <= 0 && distP > 2.6 && distP < 8 && !P.dead) {
        const blk = barricadeBlocking(z.x, dirP, d.radius);
        if (!blk) { z.state = 'charge'; z.chargeT = 0.62; z.chargeWind = 0.5; z.chargeDir = dirP; z.chargeHit = false; z.facing = dirP; Sfx.roar(); FX.floaters.push({ x: z.x, y: d.h + 0.25, text: '冲撞蓄力！侧移躲开', col: '#ff8a3a', t: 0.7, life: 0.7, size: 15 }); break; }   // v17：冲撞前摇 0.5s
      }
      // 飞扑丧尸（runner）：中距离蓄力前摇 0.64~0.8 秒（红橙警示/下蹲/音效），可被推开/闪避/侧移/障碍打断；同屏并发 ≤ 1~2
      if (z.type === 'runner' && v.pounceCd <= 0 && !P.dead && P.y < 0.5 && distP >= 2.2 && distP <= 5.6 && z.atkCd <= 0.35) {
        const blk = barricadeBlocking(z.x, dirP, d.radius);
        if (!blk && v16Pouncers(z) < v16PounceCap()) {
          z.state = 'pounce'; v.pounceT = rand(0.64, 0.80); v.pounceMax = v.pounceT; v.dirX = dirP; z.facing = dirP; z.windup = 0;
          if (Sfx.growl) Sfx.growl();
          FX.floaters.push({ x: z.x, y: d.h + 0.3, text: '飞扑蓄力！快闪开', col: '#ff8a3a', t: 0.8, life: 0.8, size: 16 });
          FX.rings.push({ x: z.x, max: 1.8, t: 0.45, life: 0.45, kind: 'alarm' });
          break;
        }
      }
      if (distP > d.range - 0.12) {
        const blk = barricadeBlocking(z.x, dirP, d.radius);
        if (blk) { z.x = blk.x - dirP * (0.7 + d.radius); z.windup = 0; if (z.atkCd <= 0) { damageBarricade(blk); z.atkCd = 1.0; } }
        else { z.x += dirP * z.speed * dt; z.facing = dirP; }
      }
      if (distP <= d.range && P.y < 0.4 && z.atkCd <= 0 && !P.dead) { z.state = 'attack'; z.windup = d.windup; z.windupMax = d.windup; z.facing = dirP; }
      // 丢失目标：回到 investigate 搜索「最后目击点」，再回巡逻（不永久锁仇恨）
      const loseR = d.awareness * (1 + 0.08 * (sc.danger - 1)) * 1.7;
      if ((distP > loseR && z.lastSeen > 2.2) || (z.lastSeen > 3.2)) {
        z.state = 'investigate'; z.targetX = clamp(v.lastX, 2.4, world.len - 1.3); z.timer = 0; z.lostT = d.awareness; z.facing = dirP; z.alerted = false; z.alert = 0.5; v.search = true; v.lookT = 0.8;
      }
      break;
    }
    case 'pounce': {   // 蓄力前摇（下蹲 + 红橙警示 + 音效）：可被推开/伤害硬直打断，也可侧移/翻滚躲开
      v.pounceT -= dt; z.facing = v.dirX; z.windup = clamp(1 - v.pounceT / Math.max(0.01, v.pounceMax), 0, 1);
      if (P.dead || P.y >= 1.1) { z.state = 'chase'; z.windup = 0; v.pounceCd = 1.2; break; }
      if (v.pounceT <= 0) {
        z.state = 'leap'; v.leapT = 0.30; v.leapV = clamp((P.x - z.x) / 0.30, -8.2, 8.2); v.leapHit = false; z.windup = 0;
        FX.rings.push({ x: z.x, max: 1.4, t: 0.25, life: 0.25, kind: 'boom' });
      }
      break;
    }
    case 'leap': {     // 飞扑：空中 0.30s，只扑向起跳瞬间的方向（侧移 / 翻滚可躲）
      v.leapT -= dt;
      const prog = clamp(1 - v.leapT / 0.30, 0, 1);
      z.x = clamp(z.x + v.leapV * dt, 2.3, world.len - 0.9);
      z.kbH = Math.sin(prog * Math.PI) * 1.15; z.facing = sign(v.leapV || 1);
      // 撞上路障：被挡下并硬直
      const blk = barricadeBlocking(z.x, sign(v.leapV || 1), d.radius);
      if (blk && Math.abs(blk.x - z.x) < 0.9) {
        if (z.atkCd <= 0) { damageBarricade(blk); z.atkCd = 0.8; }
        z.state = 'recover'; v.recT = 1.0; z.kbH = 0; z.stun = 0; FX.floaters.push({ x: z.x, y: d.h + 0.1, text: '撞上路障！', col: '#ffe2a0', t: 0.8, life: 0.8, size: 15 });
        break;
      }
      if (!v.leapHit && !P.dead && Math.abs(P.x - z.x) < 0.95 && P.y < 1.0) {
        v.leapHit = true;
        hurtPlayer(z.dmg * 0.68, 'bite', z, '被飞扑丧尸扑咬');
        P.invuln = Math.max(P.invuln || 0, 0.5);   // 扑咬后额外保护帧，防同帧叠加
      }
      if (v.leapT <= 0) {
        z.state = 'recover'; v.recT = 0.95; z.kbH = 0; v.pounceCd = rand(3.4, 4.8);
        if (!v.leapHit) FX.floaters.push({ x: z.x, y: d.h + 0.15, text: '扑空！反击窗口', col: '#9fffc0', t: 0.8, life: 0.8, size: 15 });
      }
      break;
    }
    case 'recover': {  // 扑空 / 撞障硬直：不移动不攻击，给玩家反击 / 背刺窗口
      v.recT -= dt; z.windup = 0; z.kbH = 0;
      if (v.recT <= 0) { z.state = 'chase'; z.atkCd = Math.max(z.atkCd, 0.35); }
      break;
    }
    case 'scream': {
      z.screamT -= dt; z.facing = dirP; z.windup = 1 - z.screamT / (z.screamMax || 1.05);
      if (z.screamT <= 0) {
        const R = (d.screamR || 15) * (1 + 0.06 * (sc.danger - 1));
        Sfx.scream(); shake = Math.max(shake, 6);
        emitNoise(z.x, R, 'scream', 0);
        addThreat(11 * threatMul());
        for (const o of zombies) { if (o.dead || o === z) continue; if (Math.abs(o.x - z.x) < R && (o.state === 'patrol' || o.state === 'investigate')) { o.state = 'investigate'; o.targetX = clamp(z.x + rand(-1.5, 1.5), 2.2, world.len - 1); o.alert = 0.8; o.alerted = true; o.timer = 0; } }
        showToast('嘶吼丧尸发出尖啸！威胁值上升，周围丧尸被惊动，后备丧尸被引来', 2.8);
        FX.floaters.push({ x: z.x, y: d.h + 0.2, text: '嘶吼！！', col: '#ff6ad8', t: 1.0, life: 1.0, size: 20 });
        z.screamCd = (d.screamCd || 7) * 1.4; z.state = 'chase'; z.windup = 0;   // v17：尖啸冷却 7→9.8s
      }
      break;
    }
    case 'charge': {
      if (z.chargeWind > 0) { z.chargeWind -= dt; z.windup = clamp(1 - z.chargeWind / 0.5, 0, 1); z.x += (z.chargeDir || dirP) * z.speed * 0.3 * dt; break; }   // v17：冲撞前摇 0.5s（红橙警示 · 可侧移/翻滚/障碍打断）
      z.chargeT -= dt; z.facing = z.chargeDir || dirP;
      const blk = barricadeBlocking(z.x, z.chargeDir, d.radius);
      if (blk) { damageBarricade(blk); damageBarricade(blk); z.chargeT = 0; z.chargeWind = 0; z.stun = Math.max(z.stun, 0.8); z.chargeCd = 8.5; Sfx.breakW(); break; }
      z.x = clamp(z.x + z.chargeDir * z.speed * 3.0 * dt, 2.3, world.len - 0.9);
      if (!z.chargeHit && Math.abs(P.x - z.x) < d.range * 0.85 && P.y < 0.9 && !P.dead) {
        z.chargeHit = true; hurtPlayer(z.dmg * 1.15, 'charge', z, '被特殊感染者撞飞');
        P.invuln = Math.max(P.invuln, 0.45); shake = Math.max(shake, 10);
      }
      if (z.chargeT <= 0) { z.state = 'chase'; z.chargeCd = 9.0; }   // v17：冲撞冷却 5.5→9.0s
      break;
    }
    case 'attack': {
      if (distP > d.range + 0.55 || P.y > 0.5 || P.dead) { z.state = 'chase'; z.windup = 0; break; }
      z.facing = dirP; z.windup -= dt;
      if (z.windup <= 0) {
        if (distP <= d.range + 0.35 && P.y < 0.45 && !P.dead) hurtPlayer(z.dmg, 'bite', z, d.boss ? '被特殊感染者撕咬' : z.type === 'brute' ? '被厚皮丧尸重击' : z.type === 'screamer' ? '被嘶吼丧尸抓伤' : '被丧尸撕咬');
        z.atkCd = rand(0.85, 1.15) * (z.type === 'brute' ? 1.95 : z.boss ? 2.45 : z.type === 'screamer' ? 1.5 : 1); z.state = 'chase'; z.windup = 0;   // v17：特殊感染者攻击间隔加长（brute ×1.95 / 特殊感染者 ×2.45 / 嘶吼 ×1.5）
      }
      break;
    }
    default: z.state = 'patrol'; break;
  }
  // 边界 & 不能与玩家重叠（飞扑中不做推挤）
  z.x = clamp(z.x, 2.3, world.len - 0.9);
  if (P.y >= 1.25 || z.state === 'leap' || z.state === 'recover') return;
  const minD = d.radius + 0.32; const ddx = z.x - P.x;
  if (Math.abs(ddx) < minD && !P.dead) {
    z.x = clamp(P.x + sign(ddx || z.facing) * minD, 2.3, world.len - 0.9);
    if (z.state === 'patrol' || z.state === 'investigate') { z.state = 'chase'; z.alerted = true; z.alert = 1; z.lastSeen = 0; v.lastX = P.x; }
  }
}

// ---------------- 潜行状态（HUD 胶囊） ----------------
function v16StealthInfo() {
  if (S.sceneId === 'safehouse' || !world || P.dead) return null;
  let susp = 0, hunt = 0, pounce = 0;
  for (const z of zombies) {
    if (z.dead) continue;
    const stt = z.state;
    if (stt === 'chase' || stt === 'attack' || stt === 'scream' || stt === 'charge' || stt === 'recover') hunt++;
    else if (stt === 'pounce' || stt === 'leap') { hunt++; pounce++; }
    else if (stt === 'investigate') susp++;
  }
  const noise = P.noiseR || 0.4;
  let label = '', col = '#5fd39b';
  if (hunt > 0) { label = pounce > 0 ? '已暴露 · 飞扑来袭！' : '已暴露 · 被追击'; col = '#ff7a6a'; }
  else if (susp > 0) { label = '可疑 · 丧尸正在调查'; col = '#f0c15a'; }
  else { label = P.crouch ? '隐蔽 · 蹲伏潜行' : P.sprint ? '较显眼 · 奔跑中' : '未暴露 · 低速潜行'; col = P.crouch ? '#5fd39b' : '#9fd8ff'; }
  return { label, col, noise, susp, hunt, pounce, hidden: hunt === 0 && susp === 0 };
}

// ---------------- 后置渲染：潜行胶囊 + 「?」「!」 + 飞扑预警（挂在 v14PostRender，帧末最上层） ----------------
function v16DrawStealthHUD() {
  const info = v16StealthInfo(); if (!info) return;
  const x = 14, y = 208, w = 296, h = 32;
  ctx.fillStyle = 'rgba(8,11,15,0.72)'; rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = hexA(info.col, 0.45); ctx.lineWidth = 1.2; rr(x + 0.5, y + 0.5, w - 1, h - 1, 10); ctx.stroke();
  // 眼睛图标
  const ex = x + 18, ey = y + h / 2;
  ctx.strokeStyle = info.col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(ex, ey, 8, 5, 0, 0, Math.PI * 2) : ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = info.col; ctx.beginPath(); ctx.arc(ex, ey, info.hidden ? 2 : 3, 0, Math.PI * 2); ctx.fill();
  text(info.label, x + 32, y + 21, info.col, 13, 'left', 800);
  const nCol = info.noise >= 4 ? '#ff8a6a' : info.noise >= 2.4 ? '#f0c15a' : '#8fe3b4';
  text(`噪音 ${nf1(info.noise)}m`, x + w - 10, y + 21, nCol, 12.5, 'right', 700);
}
function v16DrawZMarkers() {
  if (!world || S.sceneId === 'safehouse' || P.dead || !zombies.length) return;
  const now = gameT;
  for (const z of zombies) {
    if (z.dead) continue;
    const stt = z.state; if (stt === 'patrol' && !(z.alert > 0.25)) continue;
    const zd = ZOMBIES[z.type]; const sx = z.x * PPM - camX;
    if (sx < -30 || sx > W + 30) continue;
    const topY = GY - zd.h * PPM * 1.06 - 26 - (z.kbH || 0) * PPM * 0.6;
    let sym = '', col = '#f0c15a', sz = 24, sub = '';
    if (stt === 'investigate') { sym = '?'; col = '#f0c15a'; sub = '可疑'; }
    else if (stt === 'pounce') {
      const prog = clamp(1 - z.v16.pounceT / Math.max(0.01, z.v16.pounceMax), 0, 1);
      sym = '!'; col = '#ff7a3a'; sz = 28; sub = '飞扑蓄力';
      // 红橙警示圈 + 蓄力条（越接近满越亮）
      ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(now * (10 + prog * 14)));
      ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(sx, topY - 6, 15 + prog * 5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(sx - 26, topY - 36, 52, 6, 3); ctx.fill();
      ctx.fillStyle = '#ff8a3a'; rr(sx - 26, topY - 36, Math.max(3, 52 * prog), 6, 3); ctx.fill();
      // 地面落点预警（起跳方向）
      const tx = (z.x + z.v16.dirX * 2.0) * PPM - camX;
      ctx.save(); ctx.globalAlpha = 0.35 + 0.35 * prog; ctx.strokeStyle = '#ff7a3a'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(sx, GY - 4); ctx.lineTo(tx, GY - 4); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    else if (stt === 'leap') { continue; }
    else if (stt === 'recover') { sym = '硬直'; col = '#9fffc0'; sz = 13; }
    else if (stt === 'chase' || stt === 'attack' || stt === 'scream' || stt === 'charge') { sym = '!'; col = '#ff6a4a'; }
    if (sym) {
      ctx.fillStyle = 'rgba(6,10,16,0.72)'; ctx.beginPath(); ctx.arc(sx, topY - 6, sz * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hexA(col, 0.85); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(sx, topY - 6, sz * 0.78, 0, Math.PI * 2); ctx.stroke();
      text(sym, sx, topY - 6 + (sym === '硬直' ? 4.5 : 8.5), col, sz, 'center', 900);
      if (sub) text(sub, sx, topY - 6 - sz * 0.78 - 6, col, 12, 'center', 700);
    }
  }
}
function v14PostRender() {
  if (S.phase !== 'playing') return;
  if (S.panel || LOCK) return;
  v16DrawZMarkers();
  if (world && S.sceneId !== 'safehouse') v16DrawStealthHUD();
}

// ---------------- 路由 + 导出 ----------------
try {
  if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, {
    V16AI, v16SeesPlayer, v16StealthInfo, v16Pouncers, v16PounceCap, updateZombie, v16DrawStealthHUD, v16DrawZMarkers,
    v19CraftBlockLabel, v19CraftReasonLine, v19CookBlockLabel, V16UI, v14PostRender, drawV7InvPanel, v13DrawCharBag, drawCharPanel, v13Ref
  });
} catch (e) { }