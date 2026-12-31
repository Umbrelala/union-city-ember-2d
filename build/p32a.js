// =====================================================================================
//  v32 战斗手感与动作层（p32a）：realDt/logicDt 分离 · 顿帧/慢放 · trauma 震屏 · 输入缓冲与翻滚重做
//                                · 平滑分段骨架与分武器持握姿态 · 枪械弹簧后坐/枪口焰/弹壳/曳光
//                                · 分层命中反馈 · 音频声部池 · 缓存键审计
//  覆盖式补丁层：只做「包裹 + 重绘 + 新状态」，不改任何 e 数值公式 / 存档字段 / AI 结构 / 2D Canvas 架构。
// =====================================================================================
(function () {
  const U = (typeof window !== 'undefined' && window.__UC) || {};
  const V21X = (typeof V21 !== 'undefined') ? V21 : {};
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // ---------- 0) 全局状态 ----------
  const V32 = {
    realDt: 0.016, logicDt: 0.016, timeScale: 1, time: 0,
    stopT: 0, slowT: 0, slowScale: 0.36, stopFrame: -1, frameId: 0,
    trauma: 0, kickX: 0, kickY: 0, kickT: 0, kickDur: 0.16, shakeClock: 0,
    buf: { atk: 0, roll: 0, reload: 0, sw: 0, swId: null },
    roll: { on: false, t: 0, dur: 0.40, dir: 1, inv: 0.30, after: 0, cd: 0, hit: false, recover: 0.07, cancels: 0 },
    ghosts: [],
    pose: {
      crouchK: 0, sprintK: 0, stride: 0, armSwing: 0.26, lean: 0.05, aimA: 0, holdK: 1, mA: 0.7, mL: 0.6,
      bagSway: 0, hemSway: 0
    },
    gun: { p: 0, pv: 0, ang: 0, av: 0, pump: 0, slide: 0 },
    muzzle: [],
    floats: [],
    au: { voices: {}, calls: 0, dropped: 0, window: 0.12 },
    stats: { stops: 0, slows: 0, rolls: 0, rollEnds: 0, rollEarly: 0, hits: { light: 0, mid: 0, heavy: 0, crit: 0 }, kicks: 0 },
    cache: { bakes: 0, rollbacks: 0, keys: [], clean: true },
    hooks: {},
    prof: { upd: 0, ren: 0, post: 0, frame: 0 }
  };

  // ---------- 1) 时间基准：realDt（真实）与 logicDt（逻辑） ----------
  // 顿帧/慢放只缩放游戏逻辑（玩家/丧尸/物理/AI）；渲染、UI、粒子、镜头、音频衰减一律走 realDt，rAF 永不停。
  function v32Stop(sec) { if (!(sec > 0)) return; V32.stopT = Math.max(V32.stopT, Math.min(0.14, sec)); V32.stats.stops++; }
  function v32Slow(sec, scale) { if (!(sec > 0)) return; V32.slowT = Math.max(V32.slowT, sec); V32.slowScale = clamp(scale || 0.36, 0.15, 0.8); V32.stats.slows++; }
  function v32Trauma(amt, dirX, dirY) {
    V32.trauma = clamp01(V32.trauma + (amt || 0));
    if (dirX) {
      V32.kickX = dirX * (10 + amt * 26); V32.kickY = (dirY || 0) * (4 + amt * 12);
      V32.kickT = V32.kickDur; V32.stats.kicks++;
    }
  }
  function v32ShakeOffset() {
    const tr = V32.trauma; if (tr <= 0.001) return { x: 0, y: 0 };
    const amp = 30 * tr * tr;
    const t = V32.shakeClock;
    let ox = Math.sin(t * 61.3 + 1.7) * amp * 0.55 + Math.sin(t * 37.1 + 0.3) * amp * 0.35;
    let oy = Math.cos(t * 53.7 + 2.1) * amp * 0.42 + Math.sin(t * 29.3) * amp * 0.22;
    const kk = V32.kickT > 0 ? (V32.kickT / V32.kickDur) : 0;
    ox += V32.kickX * kk; oy += V32.kickY * kk;
    return { x: Math.max(-34, Math.min(34, ox)), y: Math.max(-22, Math.min(22, oy)) };
  }

  // ---------- 2) 主循环（覆盖 frame）：rAF 永不停；逻辑 dt = realDt × 时间缩放 ----------
  const _v32PrevFrame = (typeof frame === 'function') ? frame : null;
  frame = function (ts) {
    requestAnimationFrame(frame);
    const now = ts / 1000;
    let realDt = clamp(now - lastTime, 0, 0.05); if (!(realDt > 0)) realDt = 0;
    lastTime = now;
    V32.frameId++;
    V32.realDt = realDt; V32.time = now;
    V32.shakeClock += realDt;
    // 时间缩放：stop 优先于 slow
    let sc = 1;
    if (V32.slowT > 0) { V32.slowT = Math.max(0, V32.slowT - realDt); sc = Math.min(sc, V32.slowScale); }
    if (V32.stopT > 0) { V32.stopT = Math.max(0, V32.stopT - realDt); sc = Math.min(sc, 0.05); }
    V32.timeScale = sc;
    const logicDt = realDt * sc; V32.logicDt = logicDt;
    gameT += realDt;
    if (TOAST.t > 0) TOAST.t -= realDt * Math.max(0.35, sc);   // toast 也实时淡出（顿帧时稍慢）
    hitStop = 0;   // 旧 hitStop 只作为“本帧内被代码写入的顿帧请求”，由本层统一吸收成 V32.stopT
    const _pt0 = performance.now();
    try {
      update(logicDt);
      v5Tick(logicDt);
      if (typeof v19PostUpdate === 'function') v19PostUpdate(logicDt);
      v32Post(logicDt, realDt);
      if (hitStop > 0) { v32Stop(hitStop); hitStop = 0; }
      if (shake > 0.05) { v32Trauma(Math.min(0.45, shake * 0.042), 0); shake = 0; }
      if (S.phase === 'playing' || S.phase === 'victory') v6Camera(realDt);
      handleGlobalKeys();
      const _pt1 = performance.now();
      render();
      const _pt2 = performance.now();
      v5PostRender();
      if (shake > 0.05) { v32Trauma(Math.min(0.45, shake * 0.042), 0); shake = 0; }
      const _pt3 = performance.now();
      const P32F = V32.prof;
      P32F.upd = P32F.upd * 0.9 + (_pt1 - _pt0) * 0.1; P32F.ren = P32F.ren * 0.9 + (_pt2 - _pt1) * 0.1; P32F.post = P32F.post * 0.9 + (_pt3 - _pt2) * 0.1;
      P32F.frame = P32F.frame * 0.9 + (performance.now() - _pt0) * 0.1;
    } catch (err) { console.error('[UC]', err); }
    justPressed.clear();
  };

  // 翻滚期间屏蔽 update() 里的水平移动输入（位移由翻滚状态机接管，避免叠速）
  const _v32UpdateOrig = update;
  update = function (dt) {
    let m = null;
    if (V32.roll.on) {
      m = [keys['KeyA'], keys['KeyD'], keys['ArrowLeft'], keys['ArrowRight']];
      keys['KeyA'] = keys['KeyD'] = keys['ArrowLeft'] = keys['ArrowRight'] = false;
    }
    try { return _v32UpdateOrig.apply(this, arguments); }
    finally { if (m) { keys['KeyA'] = m[0]; keys['KeyD'] = m[1]; keys['ArrowLeft'] = m[2]; keys['ArrowRight'] = m[3]; } }
  };

  // 粒子 / 飘字 / 贴花 / 残肢物理走真实时间：顿帧时不冻结粒子
  const _v32UpdateFXOrig = updateFX;
  updateFX = function () { return _v32UpdateFXOrig(V32.realDt || 0.016); };

  // ---------- 3) 静态缓存键审计（只读，不改缓存结构）：缓存重建计数暴露给调试接口 ----------
  const _v32EnsureCache = v14EnsureCache;
  const _v32BuildCacheOrig = v14BuildCache;
  v14BuildCache = function () {
    V32.cache.bakes++; V32.cache.rollbacks++;
    try { const k = v14CacheKey(); V32.cache.keys.push(String(k).slice(0, 160)); if (V32.cache.keys.length > 20) V32.cache.keys.shift(); } catch (e) { }
    return _v32BuildCacheOrig.apply(this, arguments);
  };
  // 允许的缓存键字段：sceneId|WxH|dpr|时段|天气|节点/设施签名（不含任何战斗/粒子/尸体状态）
  function v32CacheKeyAudit() {
    let key = ''; try { key = String(v14CacheKey()); } catch (e) { }
    const bad = /(part|shell|blood|decal|gib|corpse|muzzle|recoil|flash|drop|float|hurt|hitStop|trauma)/i.test(key);
    return { key: key.slice(0, 200), ok: !bad, bakes: V32.cache.bakes };
  }

  // ---------- 4) 镜头：trauma² 平滑震动 + 方向冲量（只晃世界层，不晃 UI） ----------
  const _v32DrawDistrict = (typeof drawDistrict === 'function') ? drawDistrict : null;
  const _v32DrawSafe = (typeof drawSafehouse === 'function') ? drawSafehouse : null;
  function v32WithShake(fn, self, args) {
    if (V32.trauma <= 0.001 || !(S.phase === 'playing' || S.phase === 'victory')) return fn.apply(self, args);
    const o = v32ShakeOffset(); if (Math.abs(o.x) + Math.abs(o.y) < 0.2) return fn.apply(self, args);
    ctx.save(); ctx.translate(o.x, o.y);
    try { return fn.apply(self, args); } finally { ctx.restore(); }
  }
  if (_v32DrawDistrict) drawDistrict = function () { return v32WithShake(_v32DrawDistrict, this, arguments); };
  if (_v32DrawSafe) drawSafehouse = function () { return v32WithShake(_v32DrawSafe, this, arguments); };

  // =====================================================================================
  //  5) 输入缓冲（100~150ms）与翻滚状态机
  // =====================================================================================
  const V32_ROLL = { dur: 0.40, inv: 0.30, maxV: 7.4, after: 0.07, bufWin: 0.14 };

  function v32RollCostCd() {
    const low = S.hp < maxHp() * 0.3;
    return { cost: low ? 9 : 16, cd: low ? 1.25 : 2.2 };
  }
  function v32DenyMsg(key, txt) {
    const now = gameT; if (V32[key] && now - V32[key] < 0.55) return;
    V32[key] = now; try { Sfx.deny(); } catch (e) { } showToast(txt, 1.0);
  }
  function v32TryDodge() {
    if (P.dead || S.phase !== 'playing' || S.panel || LOCK || !world || S.sceneId === 'safehouse') return false;
    const r = V32.roll;
    if (r.on) { V32.buf.roll = 0.12; return false; }        // 翻滚中再按：进入 120ms 输入缓冲（不吞输入，冷却允许时自动衔接）
    if (r.cd > 0) { v32DenyMsg('_cdMsg', '翻滚冷却中 ' + nf1(r.cd) + 's'); return false; }
    const cc = v32RollCostCd();
    if (S.stamina < cc.cost) { v32DenyMsg('_stMsg', '体力不足，翻滚不起来'); return false; }
    // 取消：装填 / 使用物品 / 近战收招 / 受击硬直 / 瞄准僵直 / 蓄力
    let cancels = 0;
    if (P.reloading) { P.reloading = false; P.reloadT = 0; P.reloadKind = null; cancels++; }
    if (P.attackAnim > 0) { P.attackAnim = 0; cancels++; }
    if ((P.hurtStun || 0) > 0) { P.hurtStun = 0; cancels++; }
    if ((P.chargeT || 0) > 0) P.chargeT = 0;
    if (P.useT > 0) { try { cancelUse('翻滚打断使用'); } catch (e) { P.useT = 0; P.useItem = null; } cancels++; }
    P.attackBuf = 0; P.attackCd = Math.min(P.attackCd || 0, 0.06);
    spendStamina(cc.cost);
    const dir = (keys['KeyA'] || keys['ArrowLeft']) ? -1 : (keys['KeyD'] || keys['ArrowRight']) ? 1 : (playerFacing() || 1);
    r.on = true; r.t = 0; r.dur = V32_ROLL.dur; r.dir = dir; r.inv = V32_ROLL.inv; r.hit = false; r.after = 0; r.cancels = cancels;
    r.cd = cc.cd;
    V19.dodgeCd = cc.cd; V19.dodgeT = r.inv;
    V32.buf.roll = 0; r.scene = S.sceneId;
    V32.stats.rolls++;
    emitNoise(P.x, 1.7, 'step', 0);
    try { if (Sfx.evade) Sfx.evade(); else if (Sfx.jump) Sfx.jump(); } catch (e) { }
    // 发力尘土（向后喷）
    for (let i = 0; i < 6; i++) FX.parts.push({ x: P.x - dir * 0.12, y: 0.05, vx: -dir * rand(0.5, 1.8), vy: rand(0.25, 1.1), col: 'rgba(150,158,168,0.55)', t: rand(0.25, 0.45), life: 0.45, size: rand(2.2, 4.4), grav: 2.5 });
    FX.floaters.push({ x: P.x, y: 2.05, text: '翻滚闪避', col: '#9fd8ff', t: 0.55, life: 0.55, size: 14 });
    return true;
  }
  // 覆盖旧翻滚入口（v19TryDodge 被 v19PostUpdate 在 justPressed Z 时调用；旧实现会瞬移 → 全部走新状态机）
  try { v19TryDodge = v32TryDodge; } catch (e) { }

  function v32RollTick(dt, realDt) {
    const r = V32.roll;
    if (r.on && (P.dead || S.sceneId === 'safehouse' || r.scene !== S.sceneId)) { r.on = false; r.after = 0; }
    if (r.cd > 0) r.cd = Math.max(0, r.cd - realDt);
    V19.dodgeCd = r.cd; V19.dodgeT = r.on ? Math.max(0, r.inv - r.t) : 0;   // HUD 冷却/无敌指示与状态机同步
    if (r.after > 0) r.after = Math.max(0, r.after - realDt);
    // 残影计时
    for (let i = V32.ghosts.length - 1; i >= 0; i--) { V32.ghosts[i].t -= realDt; if (V32.ghosts[i].t <= 0) V32.ghosts.splice(i, 1); }
    if (!r.on) return;
    r.t += dt;
    const u = clamp(r.t / r.dur, 0, 1);
    const v = V32_ROLL.maxV * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.55);
    const len = (SCENES[S.sceneId] ? SCENES[S.sceneId].length : 40) - 0.7;
    let nx = P.x + r.dir * v * dt; let hit = false;
    if (nx <= 1.9) { nx = 1.9; hit = true; } else if (nx >= len) { nx = len; hit = true; }
    if (!hit && world) {
      for (const z of zombies) {
        if (z.dead) continue;
        if ((z.x - P.x) * r.dir <= 0) continue;                       // 只挡在前方的丧尸（背后的不挡）
        const minD = ((ZOMBIES[z.type] && ZOMBIES[z.type].radius) || 0.3) + 0.30;
        if (Math.abs(nx - z.x) < minD && Math.abs(P.x - z.x) >= minD - 0.02) { nx = z.x - r.dir * minD; hit = true; break; }
        else if (Math.abs(P.x - z.x) < minD - 0.02 && Math.abs(nx - z.x) < minD) { nx = P.x; hit = true; break; }
      }
    }
    P.x = clamp(nx, 1.9, len);
    if (r.t < r.inv) { P.invuln = Math.max(P.invuln, 0.08); }
    r.rollU = u; r.hit = hit;
    // 残影 + 尘土
    if (V32.ghosts.length < 5 && Math.floor(r.t * 45) !== Math.floor((r.t - dt) * 45)) V32.ghosts.push({ sx: P.x * PPM - camX, feetY: GY - (P.y || 0) * PPM, dir: r.dir, t: 0.18, life: 0.18 });
    if (Math.sin(Math.PI * u) > 0.3 && Math.random() < dt * 30) FX.parts.push({ x: P.x - r.dir * 0.25, y: 0.04, vx: -r.dir * rand(0.4, 1.4), vy: rand(0.2, 0.8), col: 'rgba(160,166,176,0.5)', t: rand(0.2, 0.4), life: 0.4, size: rand(2, 3.6), grav: 2 });
    if (hit || u >= 1) {
      r.on = false; r.after = V32_ROLL.after; V32.stats.rollEnds++;
      if (hit && u < 0.92) { V32.stats.rollEarly++; if (Sfx.tick) Sfx.tick(); }
      V19.dodgeT = 0;
    }
  }
  // 翻滚无敌期间对普通伤害免疫（由 hurtPlayer 的 P.invuln 判定处理）；爆炸中心 / 场地持续伤害穿透无敌
  const _v32HurtOrig = (typeof hurtPlayer === 'function') ? hurtPlayer : null;
  if (_v32HurtOrig) {
    hurtPlayer = function (rawDmg, kind, fromZ, causeTxt) {
      let inv0 = 0;
      try {
        if (P.invuln > 0 && V32.roll.on && (kind === 'hazard' || kind === 'blast' || kind === 'explosion')) { inv0 = P.invuln; P.invuln = 0; }
      } catch (e) { }
      try { return _v32HurtOrig.apply(this, arguments); }
      finally { if (inv0) P.invuln = Math.max(P.invuln, inv0); }
    };
  }

  // ---------- 6) 攻击 / 装填 / 切枪：输入缓冲（100~150ms） ----------
  const _v32TryAttackOrig = (typeof tryAttack === 'function') ? tryAttack : null;
  if (_v32TryAttackOrig) {
    tryAttack = function () {
      if (P.dead || S.phase !== 'playing' || S.panel || LOCK || S.sceneId === 'safehouse' || !world) return;
      const inRoll = V32.roll.on || V32.roll.after > 0.02;
      if (inRoll || (P.attackCd || 0) > 0) {
        // 冷却 / 翻滚恢复窗口内点击 → 缓冲，冷却一结束立即兑现（不吞输入）
        V32.buf.atk = 0.13; V32.buf.atkId = S.weaponId; return;
      }
      if (P.reloading) { V32.buf.atk = 0.12; V32.buf.atkId = S.weaponId; return; }
      return _v32TryAttackOrig.apply(this, arguments);
    };
  }
  const _v32StartReloadOrig = (typeof startReload === 'function') ? startReload : null;
  if (_v32StartReloadOrig) {
    startReload = function () {
      if (V32.roll.on) { V32.buf.reload = 0.15; return false; }
      return _v32StartReloadOrig.apply(this, arguments);
    };
  }
  const _v32EquipOrig = (typeof equipWeapon === 'function') ? equipWeapon : null;
  if (_v32EquipOrig) {
    equipWeapon = function (id) {
      if (V32.roll.on) { V32.buf.sw = 0.15; V32.buf.swId = id; return; }
      return _v32EquipOrig.apply(this, arguments);
    };
  }

  function v32BufferTick(realDt) {
    const B = V32.buf;
    if (B.atk > 0) {
      B.atk -= realDt;
      if (!P.dead && S.phase === 'playing' && !S.panel && !LOCK && !V32.roll.on && (P.attackCd || 0) <= 0 && !P.reloading && world && S.sceneId !== 'safehouse') {
        if (B.atkId === S.weaponId) { B.atk = 0; if (_v32TryAttackOrig) _v32TryAttackOrig(); }
        else B.atk = 0;
      }
      if (B.atk <= 0) B.atk = 0;
    }
    if (B.reload > 0) {
      B.reload -= realDt;
      if (B.reload <= 0) { B.reload = 0; if (!V32.roll.on && !P.reloading && !P.dead) { if (_v32StartReloadOrig) _v32StartReloadOrig(); } }
    }
    if (B.sw > 0) {
      B.sw -= realDt;
      if (B.sw <= 0) { B.sw = 0; const id = B.swId; B.swId = null; if (id && !V32.roll.on && _v32EquipOrig) _v32EquipOrig(id); }
    }
    if (B.roll > 0) { B.roll -= realDt; if (B.roll <= 0) B.roll = 0; }
  }

  // ---------- 7) 姿态弹簧 & 后坐弹簧 ----------
  function v32PoseTick(dt) {
    if (!(dt > 0)) dt = 0.016;
    const P32 = V32.pose;
    const moving = Math.abs(P.speedX || 0) > 0.15 && P.onGround !== false;
    const sprint = !!P.sprint && moving;
    const crouch = !!P.crouch && !P.dead;
    const air = P.onGround === false;
    P32.crouchK += ((crouch ? 1 : 0) - P32.crouchK) * (1 - Math.exp(-dt * 14));
    P32.sprintK += ((sprint ? 1 : 0) - P32.sprintK) * (1 - Math.exp(-dt * 9));
    const strideT = (moving ? (sprint ? 0.88 : 0.52) : 0) * (1 - 0.45 * P32.crouchK);
    P32.stride += (strideT - P32.stride) * (1 - Math.exp(-dt * 12));
    const armT = sprint ? 0.95 : moving ? 0.46 : 0.26;
    P32.armSwing += (armT - P32.armSwing) * (1 - Math.exp(-dt * 10));
    let leanT = 0.05 + 0.24 * P32.sprintK + 0.30 * P32.crouchK;
    if (air) leanT += 0.05;
    if ((P.hurtStun || 0) > 0) leanT -= 0.22;
    if (P.pushAnim > 0) leanT += 0.12;
    P32.lean += (leanT - P32.lean) * (1 - Math.exp(-dt * 12));
    // 瞄准角平滑
    let aimLocal = 0;
    try {
      const facing = (typeof v9SafeFacing === 'function' && v9SafeFacing()) || playerFacing();
      const aimAng = P.aim == null ? 0 : P.aim;
      let a = facing > 0 ? aimAng : Math.PI - aimAng;
      while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      aimLocal = Math.max(-1.32, Math.min(1.32, a));
    } catch (e) { }
    P32.aimA += (aimLocal - P32.aimA) * (1 - Math.exp(-dt * 26));
    // 背包/衣摆惯性
    const vx = (P.speedX || 0);
    P32.bagSway += ((clamp(vx, -6, 6) * 0.055) - P32.bagSway) * (1 - Math.exp(-dt * 7));
    P32.hemSway += ((clamp(vx, -6, 6) * 0.03) - P32.hemSway) * (1 - Math.exp(-dt * 5));
    // 枪械后坐弹簧（位置 / 角度 / 速度 / 阻尼）—— 累加与回落，不随机
    const g = V32.gun;
    g.pv += (-380 * g.p - 30 * g.pv) * dt; g.p += g.pv * dt;
    g.av += (-420 * g.ang - 26 * g.av) * dt; g.ang += g.av * dt;
    if (g.pump > 0) g.pump = Math.max(0, g.pump - dt * 2.6);
    if (g.slide > 0) g.slide = Math.max(0, g.slide - dt * 9);
    // 音效/命中飘字等（用真实时间存在于 V32.floats / V32.muzzle）
    for (let i = V32.muzzle.length - 1; i >= 0; i--) { V32.muzzle[i].t -= dt; if (V32.muzzle[i].t <= 0) V32.muzzle.splice(i, 1); }
    for (let i = V32.floats.length - 1; i >= 0; i--) { const f = V32.floats[i]; f.t -= dt; if (f.t <= 0) V32.floats.splice(i, 1); }
  }

  function v32Post(logicDt, realDt) {
    // 翻滚状态机（逻辑步长：顿帧时同样冻结翻滚推进，符合“顿帧只缩放逻辑”）
    v32RollTick(logicDt, realDt);
    v32PoseTick(realDt);
    v32BufferTick(realDt);
    // 震屏衰减：trauma² 平滑衰减，方向冲量指数衰减
    if (V32.trauma > 0) V32.trauma = Math.max(0, V32.trauma - realDt * (1.35 + V32.trauma * 1.6));
    if (V32.kickT > 0) V32.kickT = Math.max(0, V32.kickT - realDt);
    const kd = Math.exp(-realDt * 18); V32.kickX *= kd; V32.kickY *= kd;
    // 翻滚缓冲（受击硬直/装填中按 Z 也能记住 120ms）
    if (V32.buf.roll > 0) {
      V32.buf.roll -= realDt;
      if (!V32.roll.on && !P.dead && S.phase === 'playing' && !S.panel && !LOCK) { const okB = v32TryDodge(); if (okB || V32.roll.cd > 0.05) V32.buf.roll = 0; }
      if (V32.buf.roll < 0) V32.buf.roll = 0;
    }
    // 记录过帧峰值
    if (FX && FX.parts && FX.parts.length > (V32.stats.peakParts || 0)) V32.stats.peakParts = FX.parts.length;
  }

  // =====================================================================================
  //  8) 音频声部池：同一音效并发上限 + 最小间隔 + 全局上限（禁止瞬时叠爆）
  // =====================================================================================
  (function () {
    const DEFS = {
      shootPistol: [2, 0.020], shootHeavy: [2, 0.030], shootSmg: [2, 0.030], shootRifle: [2, 0.025], shootShotgun: [2, 0.035], shootSilenced: [2, 0.022],
      hitBlunt: [2, 0.020], hitSlice: [2, 0.020], hitChop: [2, 0.020], boneCrack: [1, 0.030], headPop: [1, 0.035],
      swingBat: [1, 0.030], swingPipe: [1, 0.030], swingAxe: [1, 0.030], swingBlade: [1, 0.030], swingFist: [1, 0.030], heavySwing: [1, 0.030],
      growl: [1, 0.14], zombie: [1, 0.14], scream: [1, 0.22], roar: [1, 0.28], zombieAttack: [2, 0.05], zombieDie: [1, 0.06],
      hurt: [1, 0.08], reload: [1, 0.05], reloadDone: [1, 0.05], jam: [1, 0.08]
    };
    const GLOBAL_MAX = 9, GLOBAL_WIN = 0.055;
    const W = V32.au.voices; const all = V32.au.all = [];
    function wrap(key) {
      const f = Sfx[key]; if (typeof f !== 'function' || f.__v32pool) return;
      const def = DEFS[key] || [2, 0.02];
      const maxSim = def[0], gap = def[1];
      const w = function () {
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
        while (all.length && now - all[0] > GLOBAL_WIN) all.shift();
        const rec = W[key] || (W[key] = { t: [], last: -9, win: -9, winN: 0 });
        if (now - rec.last < gap) { V32.au.dropped++; return; }               // 同声部最小间隔
        if (now - rec.win > GLOBAL_WIN) { rec.win = now; rec.winN = 0; }
        rec.winN++;
        if (rec.winN > 1 && all.length >= GLOBAL_MAX) { V32.au.dropped++; return; }   // 同一声部在全局窗口内重复叠加才被全局预算拦下（不同声部首次发声不拦）
        while (rec.t.length && now - rec.t[0] > 0.10) rec.t.shift();
        if (rec.t.length >= maxSim) { V32.au.dropped++; return; }
        rec.last = now; rec.t.push(now); all.push(now); V32.au.calls++;
        return f.apply(this, arguments);
      };
      w.__v32pool = true; Sfx[key] = w;
    }
    Object.keys(DEFS).forEach(wrap);
    // 未列入 DEFS 的丧尸/枪声也做并发保护
    ['vocal', 'distantMoan', 'hordeAlarm'].forEach(function (k) { if (Sfx[k]) wrap(k); });
  })();

  // =====================================================================================
  //  9) 枪械 / 近战 / 命中 分层反馈
  // =====================================================================================
  // 9.1 枪械：六层反馈（枪身弹簧后退 + 套筒滑动 + 枪口焰/烟/光池 + 弹壳 + 曳光 + 方向性 kick）
  const _v32GunOrig = (typeof gunAttack === 'function') ? gunAttack : null;
  if (_v32GunOrig) {
    gunAttack = function () {
      const id = S.weaponId, w = WEAPONS[id] || {}, st = S.weapons[id];
      const r = _v32GunOrig.apply(this, arguments);
      try {
        if (w.kind === 'gun' && st && st.mag >= 0 && P.attackAnim > 0) {   // 确实开出去了（卡壳时空枪返回不会设 attackAnim 以外的后坐）
          const rc = (typeof recoilOf === 'function') ? recoilOf(id) : 0.1;
          const g = V32.gun;
          g.pv += 55 + rc * 420; g.av += 3.5 + rc * 26; g.slide = 1;
          if (id === 'shotgun') g.pump = 1;
          // 方向性镜头冲量（反方向） + trauma
          const dir = playerFacing() > 0 ? -1 : 1;
          v32Trauma(Math.min(0.5, 0.10 + rc * 0.82), dir, -0.25);
          // 枪口光池 + 烟（2~3 帧衰减）
          const ang = P.aim || 0;
          const mx = P.x + Math.cos(ang) * 1.34, my = 1.16 - Math.sin(ang) * 0.55;
          V32.muzzle.push({ x: mx, y: my, t: 0.055, life: 0.055, r: 0.34 + rc * 0.9, side: dir, sil: (id === 'silenced' || id === 'crossbow') });
          FX.parts.push({ x: P.x + Math.cos(ang) * 0.95, y: 1.1 - Math.sin(ang) * 0.4, vx: Math.cos(ang) * 0.7 + rand(-0.15, 0.15), vy: 0.5 + rand(0, 0.3), col: 'rgba(190,196,200,0.42)', t: 0.42, life: 0.42, size: 4 + rc * 8, grav: -1.8, smoke: true });
          // 连发枪口上跳累积（后坐弹簧已累加），中段轻微停顿
          if (w.auto) v32Stop(0.008);
        }
      } catch (e) { }
      return r;
    };
  }

  // 9.2 近战：三阶段（预备/发力/随挥）打击感 —— 已有动画曲线在渲染层实现；这里补 命中方向 kick 与 武器质感
  const _v32MeleeOrig = (typeof meleeAttack === 'function') ? meleeAttack : null;
  if (_v32MeleeOrig) {
    meleeAttack = function (chargeF, forcedDir) {
      const id = S.weaponId, w = WEAPONS[id] || {};
      const r = _v32MeleeOrig.apply(this, arguments);
      try {
        if (w.kind === 'melee' && r && r.hits > 0) {
          const heavy = !!r.heavy || r.step === 2;
          const dir = playerFacing() || 1;
          if (id === 'sledge' || id === 'axe' || heavy) v32Trauma(0.30 + (id === 'sledge' ? 0.16 : 0), dir, -0.15);
          else v32Trauma(0.14, dir, 0);
        }
      } catch (e) { }
      return r;
    };
  }

  // 9.3 分层命中反馈：轻 / 中 / 重 / 暴击·爆头·肢解 → 顿帧、慢放、trauma、血雾增补、飘字弹出
  const _v32DamageOrig = (typeof damageZombie === 'function') ? damageZombie : null;
  if (_v32DamageOrig) {
    damageZombie = function (z, dmg, kind, crit) {
      const wasDead = z ? z.dead : false;
      const r = _v32DamageOrig.apply(this, arguments);
      try {
        if (!z) return r;
        const zd = ZOMBIES[z.type] || ZOMBIES.walker;
        const dirX = sign(z.x - P.x || -(z.facing || 1)) || 1;
        const killed = !wasDead && z.dead;
        const cur = (typeof V7_HIT === 'string') ? V7_HIT : '';
        const isShotgun = (V21X.lastGun && WEAPONS[V21X.lastGun] && WEAPONS[V21X.lastGun].ammo === 'ammo12' && kind === 'gun');
        let tier = 0;   // 0 轻 1 中 2 重 3 暴击/爆头/肢解
        if (crit || kind === 'head' || killed) tier = 3;
        else if (isShotgun || cur === 'sledge' || cur === 'axe' || dmg >= 45) tier = 2;
        else if (dmg >= 22) tier = 1;
        V32.stats.hits[['light', 'mid', 'heavy', 'crit'][tier]]++;
        const once = V32.stopFrame !== V32.frameId;
        if (once) {
          V32.stopFrame = V32.frameId;
          if (tier === 0) v32Stop(0.020);
          else if (tier === 1) v32Stop(0.034);
          else if (tier === 2) v32Stop(0.062);
          else { v32Stop(0.095); v32Slow(0.20, 0.38); }
          const amp = [0.10, 0.20, 0.34, 0.46][tier];
          v32Trauma(amp, dirX * 0.8, -0.25);
        }
        // 飘字弹出（重击以上才飘数字，避免刷屏）
        if (tier >= 2) {
          const col = tier === 3 ? (crit || kind === 'head' ? '#ff6a4a' : '#ffb24a') : '#f2e6c8';
          const txt = (tier === 3 && (crit || kind === 'head') ? '暴击 ' : '') + Math.round(dmg);
          if (V32.floats.length >= 14) V32.floats.shift();
          V32.floats.push({ x: z.x + rand(-0.1, 0.1), y: (zd.h || 1.8) * 0.9 + 0.25, text: txt, col: col, size: tier === 3 ? 21 : 16, t: 0.75, life: 0.75, pop: 0 });
        }
      } catch (e) { }
      return r;
    };
  }

  // =====================================================================================
  // 10) 玩家渲染：平滑分段骨架 + 分武器持握 + 翻滚动画 + 残影/枪口光池/飘字叠加
  // =====================================================================================
  function v32Cat(id) {
    const w = WEAPONS[id] || WEAPONS.fists;
    if (id === 'fists') return 'fists';
    if (w.kind === 'melee') {
      if (id === 'bat') return 'bat';
      if (id === 'axe' || id === 'sledge' || id === 'hatchet') return 'heavy';
      if (id === 'machete' || id === 'cleaver' || id === 'stick') return 'blade';
      return 'pipe';
    }
    if (id === 'revolver') return 'revolver';
    if (id === 'pistol' || id === 'silenced' || id === 'deagle') return 'pistol';
    if (id === 'shotgun') return 'shotgun';
    if (id === 'smg') return 'smg';
    if (id === 'rifle' || id === 'carbine') return 'rifle';
    if (id === 'crossbow') return 'crossbow';
    return 'rifle';
  }
  const V32_WCFG = {
    fists: { two: false, idleA: 0.32, idleLen: 0.74, crouchA: 0.40, crouchLen: 0.70, runA: 0.55, runLen: 0.70 },
    bat: { two: false, idleA: -0.98, idleLen: 0.42, crouchA: 0.56, crouchLen: 0.56, runA: 0.95, runLen: 0.50 },
    pipe: { two: false, idleA: 0.62, idleLen: 0.58, crouchA: 0.66, crouchLen: 0.56, runA: 0.95, runLen: 0.50 },
    heavy: { two: true, idleA: 0.62, idleLen: 0.66, crouchA: 0.74, crouchLen: 0.62, runA: 1.0, runLen: 0.52, grip: 0.44 },
    blade: { two: false, idleA: 0.46, idleLen: 0.60, crouchA: 0.64, crouchLen: 0.56, runA: 0.86, runLen: 0.52 }
  };
  const V32_GCFG = {
    pistol: { reach: 0.74, fore: 0, lower: 1.05 },
    revolver: { reach: 0.76, fore: 0, lower: 1.05 },
    shotgun: { reach: 0.66, fore: 26, lower: 0.95 },
    rifle: { reach: 0.64, fore: 27, lower: 0.92 },
    smg: { reach: 0.70, fore: 18, lower: 0.95 },
    crossbow: { reach: 0.68, fore: 22, lower: 0.95 }
  };
  function v32SwingEase(u, heavy) {
    u = clamp(u, 0, 1);
    const wind = heavy ? 0.28 : 0.20, hit = heavy ? 0.64 : 0.60;
    if (u < wind) return -0.08 * (u / wind) * (heavy ? 1.7 : 1);
    if (u < hit) { const t = (u - wind) / (hit - wind); return -0.08 + 1.11 * (t * t * (3 - 2 * t)); }
    const t = (u - hit) / (1 - hit);
    return 1.03 + 0.05 * Math.sin(t * Math.PI) - 0.06 * t;
  }

  function v32DrawGhosts(sx, feetY) {
    for (const g of V32.ghosts) {
      const k = clamp01(g.t / g.life);
      ctx.save(); ctx.globalAlpha = 0.30 * k;
      ctx.fillStyle = '#9fc4de';
      ctx.beginPath(); ctx.ellipse(g.sx, g.feetY - 34, 30 * (1 - 0.2 * k), 34 * (1 - 0.1 * k), 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function v32DrawRoll(sx, feetY, dir) {
    const r = V32.roll, u = clamp(r.t / r.dur, 0, 1);
    const C = v21PlayerColors(), OL = V21_OL, M = V21B;
    ctx.save(); ctx.translate(sx, feetY);
    if (r.t < r.inv) ctx.globalAlpha = 0.94;
    // 接触阴影
    ctx.fillStyle = 'rgba(2,4,7,0.42)'; ctx.beginPath(); ctx.ellipse(0, 4, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
    // 滚动中心：贴地 → 收身滚动
    const rise = Math.sin(Math.PI * u);
    const cy = -30 - rise * 10;
    // 后段起身前倾过渡
    const rollAng = dir * (u < 0.82 ? u / 0.82 : 1) * Math.PI * 2;
    ctx.save(); ctx.translate(0, cy); ctx.rotate(rollAng); ctx.scale(dir, 1);
    // 团身：躯干椭圆 + 收腿 + 抱头
    const bodyRot = -Math.sin(Math.PI * u) * 0.25;
    ctx.save(); ctx.rotate(bodyRot);
    v21Seg(-16, -2, 16, -4, 22, 26, C.top, OL, 2.8);          // 躯干
    v21Seg(8, 4, 24, 10, 12, 10, C.pants, OL, 2.6);            // 大腿（收）
    v21Seg(24, 10, 12, 20, 10, 8.5, C.pantsD, OL, 2.2);        // 小腿（折回）
    v21Seg(-10, 4, -20, 14, 11, 9, C.pantsD, OL, 2.4);         // 另一条腿
    v21Seg(0, -8, 14, -14, 10, 8, C.topD, OL, 2.4);            // 抱头的手臂
    ctx.restore();
    v21HeadPlayer(-10, -12, 0.55, { skin: C.skin, skinD: C.skinD, hair: C.hair, ol: OL }, {});
    ctx.restore();
    ctx.restore();
  }

  function v32DrawPlayer() {
    // 死亡 / 使用物品 等特殊态交回原 v21 渲染（保留原倒地细节）
    if (P.dead) return _v32DrawPlayerOrig.apply(this, arguments);
    const sx = P.x * PPM - camX, feetY = GY - (P.y || 0) * PPM;
    const facing = (typeof v9SafeFacing === 'function' && v9SafeFacing()) || playerFacing();
    const inSafe = S.sceneId === 'safehouse';
    const aimAng = P.aim == null ? 0 : P.aim;
    const M = V21B, OL = V21_OL, P32 = V32.pose;
    const dt = V32.realDt || 0.016;
    v32DrawGhosts(sx, feetY);
    // 翻滚中：专用团身滚动动画（贴地、无瞬移）
    if (V32.roll.on && V32.roll.t > 0) { v32DrawRoll(sx, feetY, V32.roll.dir); return; }

    const shR = Math.max(13, 36 - (P.y || 0) * 18);
    ctx.fillStyle = `rgba(2,4,7,${clamp(0.50 - (P.y || 0) * 0.12, 0.16, 0.50)})`; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR * 0.55, 5.2, 0, 0, Math.PI * 2); ctx.fill();

    const C = v21PlayerColors();
    const id = S.weaponId || 'fists', w = WEAPONS[id] || WEAPONS.fists, isGun = w.kind === 'gun';
    const cat = v32Cat(id);
    const flash = (P.hurtStun > 0 || (hurtFlash || 0) > 0.34);
    const fc = (c) => flash ? '#f0e2dc' : c;

    const moving = P32.stride > 0.04 && P.onGround !== false;
    const air = P.onGround === false;
    const sprint = P32.sprintK > 0.5;
    const cK = P32.crouchK;
    const ph = (P.walkT || 0) * 4.5;
    const br = Math.sin(gameT * 2.2) * 0.9;
    const atkMelee = !!(P.attackAnim > 0 && !isGun && P.swing);
    const swU = atkMelee ? clamp(1 - P.attackAnim / (P.attackDur || P.swing.dur || 0.26), 0, 1) : 0;
    const heavy = !!(P.swing && P.swing.heavy);
    const swE = atkMelee ? v32SwingEase(swU, heavy) : 0;
    const bell = atkMelee ? Math.sin(clamp(swU * 1.1, 0, 1) * Math.PI) : 0;
    const twistLean = atkMelee ? ((P.swing.dir === 'down' || P.swing.dir === 'heavy' ? 0.20 : P.swing.dir === 'back' ? -0.26 : P.swing.dir === 'up' ? -0.13 : 0.13) * bell * (heavy ? 1.4 : 1)) : 0;
    const lungeX = atkMelee ? ((P.swing.dir === 'back' ? -6.5 : 6.0) * bell * (heavy ? 1.3 : 1)) : 0;
    const stepF = atkMelee ? ((P.swing.dir === 'back' ? -8 : 9) * bell) : 0, stepB = atkMelee ? ((P.swing.dir === 'back' ? 6 : -5) * bell) : 0;
    let lean = P32.lean + twistLean;
    if (isGun) lean += clamp(V32.gun.p, -6, 14) * 0.010;      // 枪械后坐：躯干随弹簧后仰/回落
    let hipH = M.hipH - 15 * cK;
    const A = P32.stride * (1 - 0.35 * cK);
    // 受击方向性后仰/扭身
    const hdT = (P.v21HurtT || 0), hdD = (P.v21HurtDir || 0);
    let hitRot = 0; if (hdT > 0) { const k = clamp(hdT / 0.32, 0, 1); hitRot = hdD * 0.34 * k; lean += hdD * 0.22 * k; }

    ctx.save();
    ctx.translate(sx, feetY);
    // 翻滚无敌帧：轻微残影感（半透明+高亮描边）而不是旧闪烁
    if (P.invuln > 0 && V32.roll.after > 0 && !P.dead) ctx.globalAlpha = 0.86;
    ctx.scale(facing, 1);
    ctx.lineJoin = 'round';

    // ---------- 腿 ----------
    let legF, legB;
    if (air) { legF = { a: 0.72, b: 1.15 }; legB = { a: -0.3, b: 0.5 }; hipH += 1; }
    else if (cK > 0.5) { legF = { a: 0.92 + Math.sin(ph) * A * 0.6, b: 1.3 }; legB = { a: 0.2 + Math.sin(ph + Math.PI) * A * 0.6, b: 1.25 }; }
    else if (moving) {
      legF = { a: Math.sin(ph) * A, b: 0.1 + Math.max(0, -Math.sin(ph - 0.5)) * 1.1 * A * 1.8 };
      legB = { a: Math.sin(ph + Math.PI) * A, b: 0.1 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 1.1 * A * 1.8 };
    } else { legF = { a: 0.08, b: 0.08 }; legB = { a: -0.08, b: 0.08 }; }
    const bobY = moving ? -Math.abs(Math.sin(ph)) * 2.0 * (sprint ? 1.3 : 1) : br * 0.4;
    let hipX = lungeX, hipY = -hipH + bobY;
    const LF = v6LegPts(hipX + 2.2 + stepF, hipY, legF.a + (atkMelee ? stepF * 0.012 : 0), legF.b, M.thigh, M.shin, M.foot);
    const LB = v6LegPts(hipX - 2.2 + stepB, hipY, legB.a + (atkMelee ? stepB * 0.012 : 0), legB.b, M.thigh, M.shin, M.foot);
    const lowest = Math.max(LF.ay, LB.ay); const over = lowest + 3; if (over > 0 && !air) { hipY += -over + 0.01; }

    // ---------- 躯干 ----------
    const chestX = hipX + Math.sin(lean) * M.torso, chestY = hipY - Math.cos(lean) * M.torso;
    const perpX = Math.cos(lean), perpY = Math.sin(lean);
    const shF = { x: chestX + perpX * (4.7 + Math.abs(twistLean) * 24), y: chestY + perpY * 4.7 - 1.8 };
    const shB = { x: chestX - perpX * 6.8, y: chestY - perpY * 6.8 - 1.8 };
    const headAng = lean * 0.55 + (P.hurtStun > 0 ? -0.22 : 0) - 0.08 * cK + Math.sin(gameT * 2.2) * 0.012 + hitRot * 0.5;
    const hcx = chestX + Math.sin(lean + (P.hurtStun > 0 ? -0.26 : 0)) * (M.neck + M.headH * 0.48);
    const hcy = chestY - Math.cos(lean + (P.hurtStun > 0 ? -0.26 : 0)) * (M.neck + M.headH * 0.48) - (air ? 1 : 0);

    // ---------- 手臂 & 武器目标 ----------
    const armLen = M.upArm + M.foreArm;
    let handF = { x: shF.x + 4, y: shF.y + armLen * 0.9 }, handB = { x: shB.x + 2, y: shB.y + armLen * 0.92 };
    let weaponAng = null, showWeapon = true, backSupport = false, safeStow = false;
    let meleeSw = 0;
    const attacking = P.attackAnim > 0;
    if (P.useT > 0 && P.useItem) {
      handB = { x: hcx + 8, y: hcy + M.headH * 0.45 }; showWeapon = false; weaponAng = null;
      handF = { x: shF.x + 7, y: shF.y + armLen * 0.8 };
    } else if (P.pushAnim > 0) {
      const a = P32.aimA; const dx = Math.cos(a), dy = Math.sin(a);
      handF = { x: shF.x + dx * armLen * 0.92, y: shF.y + dy * armLen * 0.92 - 3 };
      handB = { x: shB.x + dx * armLen * 0.86, y: shB.y + dy * armLen * 0.86 - 3 };
      showWeapon = false;
    } else if (!isGun) {
      const cfg = V32_WCFG[cat] || V32_WCFG.pipe;
      const sp = P.swing || v7SwingParams(id, 0, 'front', false);
      const safeIdle = inSafe && P.attackAnim <= 0;
      let swT, reachT;
      if (atkMelee) {
        swT = lerp(sp.a0, sp.a1, swE);
        const lenF = cat === 'blade' ? 0.90 : cat === 'heavy' ? 0.80 : 0.84;
        reachT = armLen * lenF * (1 + 0.14 * clamp(swE, 0, 1.05));
        P32.mA = swT; P32.mL = reachT / armLen;
      } else if (safeIdle) {
        showWeapon = false; safeStow = id !== 'fists'; swT = cfg.idleA; reachT = armLen * 0.88;
      } else {
        const chMax = (typeof V7_CHARGE !== 'undefined' && V7_CHARGE.full) ? V7_CHARGE.full : 0.9;
        const charge = clamp((P.chargeT || 0) / chMax, 0, 1);
        let tA = cfg.idleA, tL = cfg.idleLen;
        if (cK > 0.5) { tA = cfg.crouchA; tL = cfg.crouchLen || cfg.idleLen; }
        if (sprint && cK < 0.5) { tA = cfg.runA; tL = cfg.runLen || 0.52; }
        if (charge > 0) { tA = cfg.idleA - 0.55 * charge; tL = cfg.idleLen * (1 - 0.16 * charge); }
        P32.mA += (tA - P32.mA) * (1 - Math.exp(-dt * 13));
        P32.mL += (tL - P32.mL) * (1 - Math.exp(-dt * 13));
        swT = P32.mA + Math.sin(gameT * 1.9) * 0.02 + (moving ? Math.sin(ph) * 0.05 : 0);
        reachT = armLen * P32.mL;
      }
      meleeSw = swT;
      const sw = swT, reach = reachT;
      const shx = shF.x + (atkMelee ? Math.cos(sw) * 4.4 * clamp(swE, 0, 1) : 0), shy = shF.y + (atkMelee ? Math.sin(sw) * 3.2 * clamp(swE, 0, 1) : 0);
      handF = { x: shx + Math.cos(sw) * reach, y: shy + Math.sin(sw) * reach };
      weaponAng = (id === 'fists') ? null : sw;
      if (cfg.two && !safeIdle) {
        const gl = Math.max(10, 26 * (cfg.grip || 0.42));
        handB = { x: handF.x - Math.cos(sw) * gl, y: handF.y - Math.sin(sw) * gl };
        backSupport = true;
      } else if (atkMelee && !safeIdle) {
        const swB = lerp(sp.a0, sp.a1, clamp(swE - 0.18, 0, 1)) * 0.62;
        handB = { x: shB.x + Math.cos(swB) * armLen * 0.60 + 4, y: shB.y + Math.sin(swB) * armLen * 0.60 + 10 };
        backSupport = true;
      }
      if (P.attackAnim > 0 && id !== 'fists') {
        if (!P.trail) P.trail = [];
        if (typeof V7_TRAIL_SAMPLES !== 'undefined') {
          if (V7_TRAIL_SAMPLES._owner !== P.trail) { V7_TRAIL_SAMPLES.length = 0; V7_TRAIL_SAMPLES._owner = P.trail; }
          const tipLen = (sp.tip || 60) * 0.76 * (P.attackHeavy ? 1.12 : 1) * (1 + 0.1 * clamp(swE, 0, 1));
          const dirx = Math.cos(sw), diry = Math.sin(sw);
          const hlx = handF.x - dirx * 8, hly = handF.y - diry * 8;
          const tlx = handF.x + dirx * tipLen, tly = handF.y + diry * tipLen;
          const last = V7_TRAIL_SAMPLES[V7_TRAIL_SAMPLES.length - 1];
          if (!last || last.t !== gameT) {
            V7_TRAIL_SAMPLES.push({
              id, t: gameT, heavy: !!P.attackHeavy, thin: sp.thin || 0.3, kind: sp.kind, col: sp.col, dir: sp.dir, step: sp.step,
              hxw: P.x + hlx * facing / PPM, hyw: P.y - hly / PPM, txw: P.x + tlx * facing / PPM, tyw: P.y - tly / PPM
            });
            if (V7_TRAIL_SAMPLES.length > 40) V7_TRAIL_SAMPLES.shift();
          }
        }
      }
    } else {
      const g = V32_GCFG[cat] || V32_GCFG.rifle;
      const safeGun = inSafe && !attacking && !P.reloading;
      let holdT = 1;
      if (safeGun) holdT = 0;
      else if (P.reloading) holdT = 0.55;
      else if (sprint && cK < 0.5) holdT = 0.72;
      P32.holdK += (holdT - P32.holdK) * (1 - Math.exp(-dt * 11));
      const rec = V32.gun;
      const thAim = P32.aimA - clamp(rec.ang, -0.6, 0.6);
      let th = lerp(g.lower, thAim, P32.holdK);
      if (sprint) th += Math.sin(ph) * 0.05;
      let reach = armLen * g.reach * (1 - 0.14 * (1 - P32.holdK));
      reach -= clamp(rec.p, 0, 14);
      const gx = shF.x + Math.cos(th) * reach, gy = shF.y + Math.sin(th) * reach;
      handF = { x: gx, y: gy }; weaponAng = th;
      const dx = Math.cos(th), dy = Math.sin(th), px = -dy, py = dx;
      if (safeGun && P32.holdK < 0.5) {
        backSupport = false;
      } else {
        backSupport = true;
        let fg = g.fore || 0;
        if (cat === 'shotgun' && rec.pump > 0) { fg -= 15 * Math.sin(clamp(rec.pump, 0, 1) * Math.PI); }
        if (P.reloading) {
          const rp = 1 - P.reloadT / Math.max(0.01, P.reloadTotal || 1);
          const cyc = Math.sin(rp * Math.PI * 2);
          handB = { x: gx - dx * 6 + px * (6 + Math.abs(cyc) * 9), y: gy - dy * 6 + py * (6 + Math.abs(cyc) * 9) + 5 };
        } else if (fg <= 1) {
          handB = { x: gx - dx * 5 + px * 4.5, y: gy - dy * 5 + py * 4.5 };
        } else {
          handB = { x: gx + dx * fg + px * 1.5, y: gy + dy * fg + py * 1.5 };
        }
      }
    }
    const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
    const fsw = -P32.armSwing * 0.62 + 0.05 + (moving ? Math.sin(ph + Math.PI) * P32.armSwing * 0.55 : 0);
    const elbB = backSupport ? v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm)
      : { x: shB.x + Math.sin(fsw) * M.upArm, y: shB.y + Math.cos(fsw) * M.upArm };
    if (!backSupport) { const a2 = fsw + 0.32; handB = { x: elbB.x + Math.sin(a2) * M.foreArm, y: elbB.y + Math.cos(a2) * M.foreArm }; }

    // =============== 绘制（沿用 v21 写实漫画笔法） ===============
    const wUp = 10.8, wFore = 9.4, wThigh = 13.2, wShin = 11.2;
    const armTopF = fc(C.top), armTopB = fc(C.topD), legFc = fc(C.pants), legBc = fc(C.pantsD);

    // 1) 后臂
    v21Seg(shB.x, shB.y, elbB.x, elbB.y, wUp, wUp * 0.9, fc(C.topD), OL, 2.4);
    v21Seg(elbB.x, elbB.y, handB.x, handB.y, wFore, wFore * 0.86, fc(v6Shade(C.topD, 0.9)), OL, 2.4);
    v21DrawHand(handB.x, handB.y, M.handR, fc(C.skinD), OL);

    // 2) 后腿
    v21Seg(hipX - 2.2 + stepB, hipY, LB.kx, LB.ky, wThigh, wShin + 0.6, legBc, OL, 2.6);
    v21Seg(LB.kx, LB.ky, LB.ax, LB.ay, wShin, wShin * 0.82, legBc, OL, 2.6);
    { const c = Math.cos(LB.fa), s2 = Math.sin(LB.fa); v21Seg(LB.ax - c * 4, LB.ay - s2 * 4 + 2.8, LB.ax + c * 12.5, LB.ay + s2 * 12.5 + 2.8, wShin * 0.86, wShin * 0.62, fc(C.shoeD || '#0f1215'), OL, 2.6); }

    // 3) 磨损背包（带惯性轻摆）
    if (S.gear && S.gear.backpack) {
      const bp = S.gear.backpack.def; const bpCol = ({ satchel: '#5a5142', schoolbag: '#34495a', hiking: '#5c4438', milpack: '#3b4236' })[bp] || '#5a5142';
      const bpRot = lean * 0.8 + (atkMelee ? -twistLean * 0.9 : 0) + (moving ? Math.sin(ph * 2) * 0.05 : 0) - P32.bagSway * 0.5;
      ctx.save(); ctx.translate(chestX - 5.2 - (atkMelee ? lungeX * 0.35 : 0) - P32.bagSway, chestY + 9.1 + (atkMelee ? Math.abs(twistLean) * 4 : 0)); ctx.rotate(bpRot);
      v21Poly([[-19.5, -17], [-4, -19.5], [0, 15.6], [-15.6, 18.2]], fc(bpCol), OL, 2.8);
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(-17, -2.6, 14.3, 3.9);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(-18.5, -15.5, 4.5, 26);
      ctx.fillStyle = fc(v6Shade(bpCol, 0.72)); rr(-24.7, 0, 9.1, 16.9, 2.6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(180,170,150,0.20)'; ctx.fillRect(-14.3, -14.3, 7.8, 6.5);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-13, 6.5, 9.1, 2.6);
      ctx.strokeStyle = 'rgba(180,160,120,0.5)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-18.2, -11.7); ctx.lineTo(-2.6, -14.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-1.5, -16); ctx.lineTo(-3, 14); ctx.stroke();
      for (let i = 0; i < (S.packExt || 0); i++) { ctx.fillStyle = fc('#463e30'); rr(-27.3 - (i % 2) * 5.2, -10.4 + i * 11.7, 7.8, 10.4, 2.6); ctx.fill(); }
      ctx.restore();
    }
    // 安全屋待机：武器收在背后
    if (safeStow) {
      ctx.save(); ctx.translate(chestX - 14, chestY + 30); ctx.rotate(-1.2); ctx.scale(0.70, 0.70);
      ctx.globalAlpha *= 0.92; ctx.translate(-4, 0); drawWeaponShape(id, 0);
      ctx.restore();
    }

    // 4) 躯干：旧夹克
    const sw = M.shW, hw = M.hipW;
    const torsoPts = [[hipX - hw, hipY + 2], [hipX + hw, hipY + 2], [chestX + sw * 0.9, chestY + 4], [chestX + sw, chestY - 0.5], [chestX + sw * 0.82, chestY - 4.2], [chestX - sw * 0.9, chestY - 4.2], [chestX - sw * 1.04, chestY], [chestX - sw * 0.92, chestY + 5]];
    v21Poly(torsoPts, fc(C.top), OL, 3.0);
    ctx.save(); v21Path(torsoPts); ctx.clip();
    ctx.fillStyle = fc(C.topD); ctx.beginPath(); ctx.moveTo(chestX - sw * 1.4, chestY - 8); ctx.lineTo(chestX - sw * 0.18, chestY - 8); ctx.lineTo(hipX - hw * 0.05, hipY + 6); ctx.lineTo(hipX - hw * 1.5, hipY + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.1, chestY - 4); ctx.lineTo(chestX + sw * 0.86, chestY - 3); ctx.lineTo(hipX + hw * 0.8, hipY - 2); ctx.lineTo(hipX + hw * 0.1, hipY - 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.42, chestY - 3); ctx.lineTo(hipX + hw * 0.30, hipY + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,160,140,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(chestX + sw * 0.42 + 1.4, chestY - 3); ctx.lineTo(hipX + hw * 0.30 + 1.4, hipY + 1); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hipX - hw - 2.5, hipY - 4, hw * 2.3, 6.4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(hipX - 8.4, hipY + 6.5, 7.2, 5.8, 1.3); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.40)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hipX - 8.4, hipY + 8.4); ctx.lineTo(hipX - 1.2, hipY + 8.4); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(chestX - sw * 0.5, chestY + 16.9, 2.8, 2.0, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.ellipse(chestX + sw * 0.55, chestY + 20, 5.2, 3.6, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 腰带 + 扣
    ctx.fillStyle = fc('#221c16'); ctx.fillRect(hipX - hw - 2, hipY - 5.8, hw * 2 + 4, 5.5);
    ctx.fillStyle = fc('#9a8a58'); ctx.fillRect(hipX + 1.8, hipY - 5.8, 4.4, 5.5);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(hipX + 3.2, hipY - 5.8, 1.6, 5.5);
    // 衣领 + 破旧围巾（带惯性）
    ctx.save(); ctx.translate(chestX, chestY + 0.5); ctx.rotate(lean);
    ctx.fillStyle = fc(C.scarf); rr(-10.4, -5.5, 22, 7.3, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; rr(-10.4, -5.5, 22, 7.3, 3); ctx.stroke();
    const swv = Math.sin(gameT * 7) * 2.6 + (sprint ? 6 : 0) + P32.hemSway;
    ctx.fillStyle = fc(C.scarf); ctx.beginPath(); ctx.moveTo(-7.8, -3.1); ctx.quadraticCurveTo(-19.5 - (sprint ? 9 : 0), 1.3 + swv, -26 - (sprint ? 11.7 : 0), 10.4 + swv); ctx.quadraticCurveTo(-17, 5.2 + swv, -7.8, 1.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
    // 躯干护具
    if (C.torsoDef === 'kevlar' || C.torsoDef === 'riot_vest' || C.torsoDef === 'scrapplate') {
      ctx.save(); ctx.translate(chestX + 0.8, chestY + 4); ctx.rotate(lean);
      const ac = C.torsoDef === 'riot_vest' ? '#333c44' : C.torsoDef === 'scrapplate' ? '#6b6656' : '#33454f';
      v21Poly([[-10.4, -5.2], [10.4, -5.2], [13.6, 3.9], [12.3, 20.8], [-8.4, 20.8], [-12.3, 5.2]], fc(ac), OL, 2.6);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-7.8, -2.6, 15.6, 3.9);
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(2.6, -2.6, 7.8, 20.8);
      if (C.torsoDef === 'scrapplate') { ctx.fillStyle = '#4a463a'; for (let k = 0; k < 3; k++) { ctx.fillRect(-7.8 + (k % 2) * 11.7, 1.3 + k * 6.5, 2.9, 2.9); } }
      if (C.torsoDef === 'riot_vest') { ctx.fillStyle = '#1e252b'; ctx.fillRect(-10.4, 13, 22, 3.4); }
      ctx.restore();
    }

    // 5) 前腿
    v21Seg(hipX + 2.2 + stepF, hipY, LF.kx, LF.ky, wThigh, wShin + 0.6, legFc, OL, 2.6);
    v21Seg(LF.kx, LF.ky, LF.ax, LF.ay, wShin, wShin * 0.82, legFc, OL, 2.6);
    ctx.fillStyle = 'rgba(160,150,130,0.22)'; ctx.beginPath(); ctx.ellipse(LF.kx, LF.ky + 1, wShin * 0.42, wShin * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    { const c = Math.cos(LF.fa), s2 = Math.sin(LF.fa);
      v21Seg(LF.ax - c * 4, LF.ay - s2 * 4 + 2.8, LF.ax + c * 12.5, LF.ay + s2 * 12.5 + 2.8, wShin * 0.86, wShin * 0.62, fc(C.shoe), OL, 2.6);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.ellipse(LF.ax + c * 6.5, LF.ay - 1.6, 4.4, 1.5, LF.fa, 0, Math.PI * 2); ctx.fill(); }

    // 6) 颈 + 头
    v21Seg(chestX + 0.6, chestY - 2, hcx, hcy + M.headH * 0.34, 8.6, 7.8, fc(C.skinD), OL, 2.8);
    v21HeadPlayer(hcx, hcy, headAng, { skin: fc(C.skin), skinD: fc(C.skinD), hair: C.hair, ol: OL }, { headDef: (S.gear && S.gear.head) ? S.gear.head.def : null, sweat: (typeof painEff === 'function' ? painEff() : 0) > 40, frown: P.hurtStun > 0 ? -1 : 0 });

    // 7) 前臂 + 武器（贴合手部；枪械带后坐弹簧）
    v21Seg(shF.x, shF.y, elbF.x, elbF.y, wUp, wUp * 0.9, armTopF, OL, 2.6);
    if (showWeapon && id !== 'fists' && weaponAng !== null) {
      if (typeof V12 !== 'undefined' && V12.sw > 0) { const pp = clamp(1 - V12.sw / 0.26, 0, 1); const kk = Math.sin(pp * Math.PI); ctx.translate(-6 * kk, 15 * kk); ctx.rotate((V12.swDir < 0 ? -1 : 1) * 0.5 * Math.sin(pp * Math.PI * 2)); ctx.globalAlpha *= (0.5 + 0.5 * pp); }
      const _wk = (typeof V22_WSCALE !== 'undefined' && V22_WSCALE[id]) || (isGun ? 0.82 : 0.78);
      ctx.save(); ctx.translate(handF.x, handF.y); ctx.rotate(weaponAng); ctx.scale(_wk, _wk);
      if (isGun) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(2.6, -3.9, 62, 15.2, 5.2); ctx.fill();
        // 套筒/枪栓滑动（后坐瞬间后移）
        if (V32.gun.slide > 0.05) { ctx.fillStyle = 'rgba(0,0,0,0.40)'; rr(4 - V32.gun.slide * 7, -5.4, 16, 7, 1.6); ctx.fill(); }
      }
      ctx.translate(isGun ? -8 : -5.5, isGun ? 1.1 : -2.2);
      drawWeaponShape(id, 0);
      ctx.restore();
    }
    v21Seg(elbF.x, elbF.y, handF.x, handF.y, wFore, wFore * 0.86, armTopF, OL, 3.0);
    v21DrawHand(handF.x, handF.y, M.handR + 0.5, fc(C.skin), OL);
    ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(handF.x - 1.5, handF.y - 4.2, 3.0, 8.4);

    // 8) 使用物品
    if (P.useT > 0 && P.useItem && ITEMS[P.useItem]) {
      ctx.save(); ctx.translate(handB.x, handB.y - 5); ctx.scale(0.56, 0.56); drawItemIcon(P.useItem, 0, 0, 40); ctx.restore();
      v6Glow(handB.x, handB.y - 6, 18, '140,240,170', 0.4);
    }
    // 9) 受击闪白/暗红
    if (flash) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.20; ctx.fillStyle = '#ffe6dc';
      ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 22, 52, lean, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      if ((hurtFlash || 0) > 0.2) { ctx.globalAlpha = 0.30; ctx.fillStyle = '#7a1414'; ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 22, 52, lean, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // =============== 头顶 UI（沿用 v21 语义） ===============
    const topY = feetY - 135 * (cK > 0.5 ? 0.82 : 1);
    if (P.useT > 0 && P.useTotal > 0) {
      const p = 1 - P.useT / P.useTotal; const it = ITEMS[P.useItem];
      v6Ring(sx, topY + 30, 26, p, '#9fe8a0', 4.5);
      ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 52, topY - 8, 104, 22, 6); ctx.fill();
      text(`使用 ${it ? it.name : ''} (${nf1(Math.max(0, P.useT))}s)`, sx, topY + 7, '#c8f5c8', 12.5, 'center', 700);
    }
    if (P.reloading) {
      const p = 1 - P.reloadT / (P.reloadTotal || 1);
      v6Ring(sx, topY + 36, 24, p, P.reloadKind === 'unjam' ? '#ffb24a' : '#7fd4ff', 4.5);
      ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 44, topY - 6, 88, 22, 6); ctx.fill();
      text(P.reloadKind === 'unjam' ? '排除故障' : '装填中', sx, topY + 9, '#cfe6ff', 12.5, 'center', 700);
    }
    if (cK > 0.5 && !P.reloading) { ctx.fillStyle = 'rgba(10,22,16,0.72)'; rr(sx - 30, topY + 4, 60, 19, 5); ctx.fill(); text('潜行中', sx, topY + 17, '#9fe8a0', 12.5, 'center', 800); }
    if (S.bleed > 0 && Math.random() < 0.10) FX.parts.push({ x: P.x + rand(-0.15, 0.15), y: rand(0.5, 1.1), vx: rand(-0.3, 0.3), vy: 0.1, col: '#a01c1c', t: 0.5, life: 0.5, size: rand(2, 3.5), grav: 9 });
    if ((P.chargeT || 0) > 0 && !P.reloading) {
      const full0 = (typeof V7_CHARGE !== 'undefined' && V7_CHARGE.full) ? V7_CHARGE.full : 0.9;
      const cp = clamp(P.chargeT / full0, 0, 1); const full = cp >= 0.999;
      v6Ring(sx, topY + 30, 26, cp, full ? '#ff7a3a' : '#ffd66a', 5);
      if (full) v6Glow(sx, topY + 30, 42, '255,150,70', 0.30);
      ctx.fillStyle = 'rgba(12,8,6,0.78)'; rr(sx - 40, topY - 8, 80, 22, 6); ctx.fill();
      text(full ? '蓄力已满' : '蓄力…', sx, topY + 7, full ? '#ffb060' : '#ffe2a8', 12.5, 'center', 800);
    }
  }

  const _v32DrawPlayerOrig = drawPlayer;
  drawPlayer = function () { return v32DrawPlayer(); };

  // =====================================================================================
  // 11) 世界特效叠加：枪口光池 / 伤害飘字弹出 / 潜行背刺提示
  // =====================================================================================
  function v32DrawExtraFX() {
    // 枪口光池（2~3 帧衰减，径向渐变只对小范围绘制）
    for (const m of V32.muzzle) {
      const sx = m.x * PPM - camX, sy = GY - m.y * PPM;
      if (sx < -40 || sx > W + 40) continue;
      const p = clamp(m.t / m.life, 0, 1), R = (m.sil ? 18 : 56) * m.r / 0.5 * (0.5 + 0.5 * p);
      try { v6Glow(sx, sy, R * 1.8, m.sil ? '200,220,255' : '255,206,130', 0.36 * p); } catch (e) { }
      ctx.save(); ctx.globalAlpha = p * 0.95; ctx.translate(sx, sy);
      ctx.fillStyle = m.sil ? 'rgba(210,225,255,0.8)' : '#fff3c4';
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(m.side * -22, 0); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
      if (!m.sil) { ctx.fillStyle = 'rgba(255,186,90,0.75)'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(m.side * -36, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    // 伤害飘字弹出（缩放 + 上浮 + 淡出）
    for (const f of V32.floats) {
      const sx = f.x * PPM - camX; if (sx < -60 || sx > W + 60) continue;
      const p = 1 - f.t / f.life;
      const pop = 1 + 0.55 * Math.max(0, 1 - p * 5);      // 前 20% 时间放大弹出
      const yy = GY - f.y * PPM - p * 44;
      ctx.save(); ctx.globalAlpha = clamp(f.t / f.life * 1.6, 0, 1);
      ctx.translate(sx, yy); ctx.scale(pop, pop);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,8,10,0.8)'; ctx.font = `800 ${f.size}px ${FONT}`; ctx.textAlign = 'center';
      ctx.strokeText(f.text, 0, 0); ctx.fillStyle = f.col; ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.textAlign = 'left';
    // 潜行背刺提示（潜行中、靠近未发现的丧尸背后）
    if (!P.dead && P.crouch && world && S.sceneId !== 'safehouse') {
      for (const z of zombies) {
        if (z.dead) continue;
        const dx = z.x - P.x; if (Math.abs(dx) > 1.5) continue;
        const unaware = z.state === 'patrol' || z.state === 'investigate' || (z.stun || 0) > 0;
        const behind = sign(dx || 1) === z.facing;
        if (unaware && behind) {
          const sx = z.x * PPM - camX; if (sx < -40 || sx > W + 40) continue;
          const zd = ZOMBIES[z.type] || ZOMBIES.walker; const yy = GY - (zd.h || 1.8) * PPM - 26;
          ctx.save();
          ctx.fillStyle = 'rgba(10,20,14,0.82)'; rr(sx - 46, yy - 12, 92, 22, 6); ctx.fill();
          ctx.strokeStyle = 'rgba(140,240,160,0.55)'; ctx.lineWidth = 1.2; rr(sx - 46, yy - 12, 92, 22, 6); ctx.stroke();
          text('背刺 Q', sx, yy + 3, '#9fffc0', 12.5, 'center', 800);
          ctx.restore();
          break;
        }
      }
    }
  }
  const _v32WorldFXOrig = (typeof drawWorldFX === 'function') ? drawWorldFX : null;
  if (_v32WorldFXOrig) {
    drawWorldFX = function () {
      const r = _v32WorldFXOrig.apply(this, arguments);
      try { v32DrawExtraFX(); } catch (e) { }
      return r;
    };
  }

  // =====================================================================================
  // 12) 调试接口 __UC.v32
  // =====================================================================================
  function v32DebugState() {
    let parts = 0, gibs = 0; try { parts = FX.parts.length; } catch (e) { } try { gibs = (V21X.gibs || []).length; } catch (e) { }
    return {
      realDt: +V32.realDt.toFixed(4), logicDt: +V32.logicDt.toFixed(4), timeScale: +V32.timeScale.toFixed(2),
      stopT: +V32.stopT.toFixed(3), slowT: +V32.slowT.toFixed(3),
      trauma: +V32.trauma.toFixed(3), kickX: +V32.kickX.toFixed(1),
      roll: { on: V32.roll.on, t: +V32.roll.t.toFixed(2), dir: V32.roll.dir, cd: +V32.roll.cd.toFixed(2), invuln: +(P.invuln || 0).toFixed(2), hit: V32.roll.hit },
      buf: { atk: +V32.buf.atk.toFixed(2), roll: +V32.buf.roll.toFixed(2), reload: +V32.buf.reload.toFixed(2), sw: +V32.buf.sw.toFixed(2) },
      gun: { p: +V32.gun.p.toFixed(2), ang: +V32.gun.ang.toFixed(3), pump: +V32.gun.pump.toFixed(2), slide: +V32.gun.slide.toFixed(2) },
      parts, gibs, floats: V32.floats.length, muzzle: V32.muzzle.length, ghosts: V32.ghosts.length,
      audio: { calls: V32.au.calls, dropped: V32.au.dropped, active: V32.au.all ? V32.au.all.length : 0 },
      cache: { bakes: V32.cache.bakes, audit: v32CacheKeyAudit() },
      stats: JSON.parse(JSON.stringify(V32.stats)),
      prof: { upd: +V32.prof.upd.toFixed(2), ren: +V32.prof.ren.toFixed(2), post: +V32.prof.post.toFixed(2), frame: +V32.prof.frame.toFixed(2) }
    };
  }
  try {
    U.v32 = {
      V32, state: v32DebugState,
      stop: v32Stop, slow: v32Slow, trauma: v32Trauma, shakeOffset: v32ShakeOffset,
      tryRoll: v32TryDodge, rollCostCd: v32RollCostCd, cat: v32Cat,
      setBuf: function (k, v) { if (k in V32.buf) V32.buf[k] = v; },
      pose: function () { return JSON.parse(JSON.stringify(V32.pose)); },
      forceHit: function (z, dmg, kind, crit) { return damageZombie(z, dmg, kind || 'melee', !!crit); },
      gun: function () { return JSON.parse(JSON.stringify(V32.gun)); },
      cacheAudit: v32CacheKeyAudit,
      resetCacheCount: function () { V32.cache.bakes = 0; }, sfx: Sfx,
      timeInfo: function () { return { realDt: V32.realDt, logicDt: V32.logicDt, stopT: V32.stopT, slowT: V32.slowT, slowScale: V32.slowScale }; },
      attack: function () { return (typeof tryAttack === 'function') ? tryAttack() : null; },
      fireGun: function () { return (typeof gunAttack === 'function') ? gunAttack() : null; },
      melee: function (c, d) { return (typeof meleeAttack === 'function') ? meleeAttack(c, d) : null; },
      hurt: function (d, k) { return (typeof hurtPlayer === 'function') ? hurtPlayer(d, k || 'bite', null, 'test') : null; }
    };
    // 让 __UC 上的旧引用（p7 捕获的函数声明）指向 v32 包装后的版本，保证外部/验收脚本与内部调用一致
    Object.assign(U, { attack: tryAttack, reload: startReload, equipWeapon: equipWeapon, damageZombie: damageZombie, hurtPlayer: hurtPlayer });
  } catch (e) { console.error('[v32 bridge]', e); }
})();