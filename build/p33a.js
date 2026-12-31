// =====================================================================================
//  v33 生成安全距离层（p33a）：尸潮 / 后备召唤 / 开门引怪 统一远离主角、单侧入场、特殊感染者限 1 只
//  覆盖式补丁：不改数值公式 / 存档 / 渲染，只在每帧逻辑末尾（v19PostUpdate 包裹）对“本帧新生成的
//  已警觉/特殊感染者”做一次落点校正（首次出现的僵尸对象才会被处理，已入场的一律不动）。
// =====================================================================================
(function () {
  const U = (typeof window !== 'undefined' && window.__UC) || {};
  const V33 = {
    seen: new WeakSet(), warned: new WeakSet(),
    moved: 0, downgraded: 0, specialWarns: 0, checked: 0, lastMove: null
  };
  const SC = () => SCENES[S.sceneId];

  // 场景内还活着几只特殊感染者（不含自己）
  function aliveSpecials(exclude) {
    let n = 0; for (const z of zombies) { if (z !== exclude && !z.dead && z.type === 'special') n++; }
    return n;
  }
  // 选“离主角更远的那一侧”（也即靠近街区远端、背后留出撤离方向的那侧），并给出安全落点
  function v33Side() {
    const len = world.len;
    const rightRoom = len - 1.3 - P.x, leftRoom = P.x - 2.4;
    return { dir: rightRoom >= leftRoom ? 1 : -1, room: Math.max(rightRoom, 0), len };
  }
  function v33FarX(minD) {
    if (!world) return P.x;
    const s = v33Side(); const len = s.len;
    const room = Math.max(0.4, s.dir > 0 ? (len - 1.25 - P.x) : (P.x - 2.45));
    let d = Math.min(Math.max(minD, room * 0.62), Math.max(0.5, room - 0.3));
    if (d < minD) d = Math.max(0.5, room - 0.3);                     // 场景太短时尽量贴远端
    let nx = clamp(P.x + s.dir * d, 2.45, len - 1.25);
    // 与已有丧尸错开 0.55m，避免叠成一坨
    for (let k = 0; k < 7; k++) {
      const crowded = zombies.some(o => !o.dead && o !== null && Math.abs(o.x - nx) < 0.5);
      if (!crowded) break;
      const cand = nx - s.dir * 0.55 * (k + 1);
      if (Math.abs(cand - P.x) < Math.max(3.2, minD * 0.55)) break;
      nx = clamp(cand, 2.45, len - 1.25);
    }
    return nx;
  }
  function v33WarnSpecial(x) {
    const right = x > P.x;
    V33.specialWarns++;
    try { FX.rings.push({ x, max: 7, t: 0.85, life: 0.85, kind: 'alarm' }); } catch (e) { }
    try { shake = Math.max(shake, 3); } catch (e) { }
    try { if (Sfx.roar) Sfx.roar(); else if (Sfx.horde) Sfx.horde(); } catch (e) { }
    try { showToast(`⚠ 特殊感染者从${right ? '右侧' : '左侧'}街区尽头逼近（约 ${Math.max(1, Math.round(Math.abs(x - P.x)))} 米）—— 别被夹在中间，可向另一侧撤离`, 2.8); } catch (e) { }
  }
  function copyLife(src, dst) {
    // 降级替换（特殊 → 厚皮/奔跑）：保留原状态，让下一帧行为连续
    dst.state = src.state; dst.alerted = src.alerted; dst.alert = src.alert; dst.lastSeen = src.lastSeen || 0;
    dst.facing = src.facing; dst.timer = src.timer || 0; dst.targetX = dst.x; dst.v19Batch = src.v19Batch || 0;
    dst.V33Downgraded = 1;
  }
  function isDangerSpawn(z) {
    return z.type === 'special' || z.state === 'chase' || (z.alerted && (z.alert || 0) >= 0.4);
  }
  function v33MinD(z) {
    const sp = z.type === 'special';
    const horde = (typeof TH !== 'undefined' && TH && TH.horde);
    return sp ? 12 : (horde ? 8 : 6);
  }

  // ---------- 主校正：只处理“首次出现”的僵尸对象 ----------
  function v33Pass(force) {
    if (!world || S.sceneId === 'safehouse') { for (const z of zombies) V33.seen.add(z); return; }
    for (let i = 0; i < zombies.length; i++) {
      const z = zombies[i];
      if (!z) continue;
      if (!force && V33.seen.has(z)) continue;
      V33.seen.add(z);
      if (z.dead) continue;
      if (!isDangerSpawn(z)) continue;
      V33.checked++;
      const sp = z.type === 'special';
      const minD = v33MinD(z);
      const dist = Math.abs(z.x - P.x);
      const tooClose = dist < minD;
      const overCap = sp && aliveSpecials(z) >= 1;
      const side = v33Side();
      const nearSide = ((z.x - P.x) * side.dir) < 0;           // 生成在“离主角更近/撤离方向”的那一侧 → 统一挪到远侧，避免前后夹击
      if (!tooClose && !overCap && !nearSide) {
        if (sp && !V33.warned.has(z)) { V33.warned.add(z); v33WarnSpecial(z.x); }
        continue;
      }
      const nx = (tooClose || nearSide) ? v33FarX(minD) : z.x;
      if (overCap) {
        // 同时在场最多 1 只特殊感染者：多出来的当场降级为厚皮（高危险区）/ 奔跑丧尸，位置同样拉远
        const dg = (SC() && SC().danger) || 1;
        const rep = makeZombie(dg >= 4 ? 'brute' : 'runner', nx);
        copyLife(z, rep);
        zombies[i] = rep; V33.seen.add(rep); V33.downgraded++;
        V33.lastMove = { from: +z.x.toFixed(1), to: +nx.toFixed(1), kind: 'downgrade→' + rep.type, t: gameT };
        if (typeof bossRef !== 'undefined' && bossRef === z) bossRef = rep;
        continue;
      }
      if (tooClose || nearSide) {
        V33.lastMove = { from: +z.x.toFixed(1), to: +nx.toFixed(1), kind: z.type, t: gameT };
        z.x = nx; z.lastSeen = 0; z.targetX = nx; z.stun = Math.max(z.stun || 0, 0.25);   // 刚出现给 0.25s 硬直，给玩家反应时间
        V33.moved++;
        if (sp && !V33.warned.has(z)) { V33.warned.add(z); v33WarnSpecial(nx); }
      }
    }
  }

  // ---------- 挂钩：v19PostUpdate 之后执行（同帧生效，僵尸从未被“画在主角脸上”） ----------
  const _v33Post = (typeof v19PostUpdate === 'function') ? v19PostUpdate : null;
  if (_v33Post) {
    v19PostUpdate = function (dt) {
      const r = _v33Post.apply(this, arguments);
      try { v33Pass(false); } catch (e) { console.error('[v33]', e); }
      return r;
    };
  }

  // ---------- 调试接口 ----------
  try {
    U.v33 = {
      V33, farX: v33FarX, side: v33Side, minD: v33MinD,
      state: function () {
        let specials = 0, alerted = 0; for (const z of zombies) { if (z.dead) continue; if (z.type === 'special') specials++; if (isDangerSpawn(z)) alerted++; }
        return { moved: V33.moved, downgraded: V33.downgraded, specialWarns: V33.specialWarns, checked: V33.checked, specialsAlive: specials, alertedAlive: alerted, lastMove: V33.lastMove };
      },
      relocateNow: function () { v33Pass(true); return U.v33.state(); }
    };
  } catch (e) { console.error('[v33 bridge]', e); }
})();