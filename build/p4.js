// ============================== 场景进入 / 撤离 ==============================
function enterScene(id) {
  S.sceneId = id; S.panel = null; S.visitLoot = 0; LOCK = null; mouse.down = false;
  TH.horde = false; TH.wave = 0; TH.waves = 0; TH.pending = 0; TH.cooldown = 0; TH.warn = false; TH.alarm = 0; TH.alarmPulse = 0; TH.power = true; TH.elapsed = 0; TH.stay = 0;
  P.reloading = false; P.dead = false; P.invuln = 0.8; P.attackCd = 0; P.pushCd = 0; P.vy = 0; P.y = 0; P.onGround = true; P.attackAnim = 0; P.holdE = 0;
  P.crouch = false; P.sprint = false; P.useT = 0; P.useItem = null; P.noiseR = 0.4; P.noiseHold = 0; P.stepT = 0; P.landT = 0; P._poisonT = 0;
  P.x = SCENES[id].spawnX; promptInfo = null;
  P.kb = 0; P.hurtStun = 0; P.stamDelay = 0; hitStop = 0; LOOTPOP = null; S.enc = null; S.encFight = null;   // v4：清物理/弹窗/遭遇状态
  FX.tracers = []; FX.slashes = []; FX.rings = []; FX.floaters = []; FX.parts = []; FX.booms = []; FX.decals = []; FX.drops = []; FX.wallHoles = [];
  hurtFlash = 0; shake = 0; TOAST.t = 0;
  camX = clamp(P.x * PPM - W * 0.42, 0, Math.max(0, SCENES[id].length * PPM - W));
  if (typeof v11OnEnterScene === 'function') v11OnEnterScene(id);   // v11：首次进安全屋 +1 天赋点 / 补齐新武器状态
  if (typeof v12OnEnterScene === 'function') v12OnEnterScene(id);   // v12：天赋点重新核算（每5级+1 / 首次尸潮里程碑）+ 晋升状态兼容
  if (typeof v13OnEnterScene === 'function') v13OnEnterScene(id);   // v13：锁定 / 回收区兼容（离开场景后野外掉落自动回收）
  if (id === 'safehouse') { world = null; zombies = []; reserveLeft = 0; bossRef = null; promptInfo = null; S.stamina = Math.max(S.stamina, Math.round(stamMax() * 0.7)); return; }
  if (!S.visits[id]) { S.visits[id] = 0; if (!S.scenesVisited.includes(id)) S.scenesVisited.push(id); }
  S.visits[id] += 1;
  // 同一街区刷满 4 次后重置（锁、容器、设施重新刷新）
  if (S.visits[id] > 4) { S.visits[id] = 1; S.looted[id] = []; S.jammed[id] = []; S.fixtureUsed[id] = []; }
  const sc = SCENES[id];
  TH.v = Math.min(45, S.startThreat + (sc.danger >= 4 ? 8 : 0)); S.startThreat = 0;
  world = buildWorld(id);
  spawnZombies(id);
  v5OnEnterDistrict(id);   // v5：街区随机驻留商人 + 场景事件计时器
  showToast(`${sc.name} · 危险等级 ${sc.danger}` + (S.visits[id] > 1 ? ` · 第 ${S.visits[id]} 次进入，资源产出 ${Math.round(lootMult() * 100)}%` : ` · 尸潮阈值更高，注意枪声`), 2.8);
}
function travelTo(id) {
  if (S.phase !== 'playing') return;
  if (id === S.sceneId) { S.panel = null; return; }
  if (id === 'safehouse') { enterScene('safehouse'); saveGame(); Sfx.click(); return; }
  const g = gateInfo(id);
  if (!g.ok) { Sfx.deny(); showToast('还不能进入「' + SCENES[id].name + '」：' + g.reqs.filter(r => !r.ok).map(r => r.text).join('；'), 3.6); return; }
  // v4：地图旅行 —— 先结算路程消耗（时间/饱腹/休息）并掷随机遭遇；遭遇处理完才 enterScene(id)
  Sfx.click(); startTravel(id);
}
function extract() {
  if (S.sceneId === 'safehouse') return;
  const id = S.sceneId;
  if (TH.horde) { endHorde(false); showToast('你从尸潮中逃了出来（没有尸潮奖励，威胁残留，夜袭风险 +25）', 2.4); }
  if (id === 'market' && !S.unlocked.hardware) {
    if (gearScore() >= 36 && S.visitLoot > 0) { S.unlocked.hardware = true; showToast('新街区解锁：铁砧五金店（危险等级 2）', 3.4); Sfx.levelup(); }
    else showToast(`带物资撤离可解锁下一街区（需 装备评分 ≥ 36 且搜到过物资；当前评分 ${gearScore()}）`, 3);
  }
  if (id === 'hardware' && S.weapons.axe.owned && !S.unlocked.police) { S.unlocked.police = true; showToast('🔥 无线电收到加密录音……（回安全屋查看剧情对话框）', 3.4); Sfx.levelup(); }
  checkStories();     // 关键任务 / 街区进度 → 解锁无线电剧情段
  enterScene('safehouse'); saveGame();
  showToast('已撤离回安全屋（自动存档）', 2.2);
}

// ============================== 开锁小游戏 ==============================
function bestLockTool(lock) {
  const has = id => (S.bag[id] || 0) > 0;
  if (lock >= 4 && has('decoder')) return { id: 'decoder', name: '电子解码器', skillBonus: 2, greenMul: 1.35, speedMul: 0.8, noiseFail: 2, color: '#6fd8a6' };
  if (lock >= 2 && lock <= 4 && has('cutter')) return { id: 'cutter', name: '断线钳', skillBonus: lock <= 2 ? 2 : 1, greenMul: 1.2, speedMul: 0.9, noiseFail: 5, color: '#9aa4b0' };
  if (lock <= 2 && has('crowbar')) return { id: 'crowbar', name: '撬棍', skillBonus: 1, greenMul: 1.15, speedMul: 0.85, noiseFail: 6, color: '#c0504a' };
  if (has('pick')) return { id: 'pick', name: '发卡', skillBonus: 0, greenMul: 1.0, speedMul: 1.0, noiseFail: 2.5, color: '#d9d2c0' };
  return { id: 'bare', name: '徒手', skillBonus: -1, greenMul: 0.75, speedMul: 1.2, noiseFail: 4, color: '#8f9aa6' };
}
function lockParams(node) {
  const tool = bestLockTool(node.lock); const L = node.lock; const eff = skillLv('lockpick') + tool.skillBonus;
  const green = clamp((0.34 - 0.045 * (L - 1)) * (1 + 0.6 * Math.max(0, eff - L)) + S.attrs.int * 0.012 + skillLv('lockpick') * 0.015, 0.07, 0.5) * tool.greenMul;
  const speed = (0.72 + 0.22 * (L - 1)) * (1 - 0.035 * Math.max(0, eff - L)) * tool.speedMul;
  const need = [0, 2, 3, 3, 4, 5][L];
  return { tool, L, eff, green: Math.min(0.52, green), speed, need };
}
function newLockZone(lk) { const half = lk.zoneW / 2; lk.zoneX = rand(half + 0.03, 1 - half - 0.03); }
function openLock(node) {
  const p = lockParams(node);
  LOCK = { node, L: p.L, tool: p.tool, eff: p.eff, speed: p.speed, zoneW: p.green, zoneX: 0.5, need: p.need, stage: 0, ptr: 0, dir: 1, flash: 0, msg: `按 空格 在指针进入绿色区间时推进（需成功 ${p.need} 次）`, fails: 0, done: false, timer: 0, jammed: false };
  newLockZone(LOCK); mouse.down = false; P.crouch = false; Sfx.click();
}
function lockFail(lk) {
  const k = lk.node; lk.fails += 1; lk.flash = 0.35; Sfx.bad(); if (Sfx.lockBad) Sfx.lockBad(); shake = Math.max(shake, 5);
  const loud = (lk.tool.noiseFail + lk.L * 1.5) * (typeof v13LockNoiseMul === 'function' ? v13LockNoiseMul() : 1);
  emitNoise(P.x, 4 + loud, 'lock', 0); addThreat((5 + lk.L * 2) * threatMul());
  lk.msg = `开锁失败！噪音 +${Math.round(loud)}，威胁值 +${Math.round((5 + lk.L * 2) * threatMul())}`;
  // 卡锁概率
  const jamP = clamp((0.035 * lk.L + 0.04 * lk.fails - S.attrs.luk * 0.01) * (typeof v13LockJamMul === 'function' ? v13LockJamMul() : 1) * (1 - ((S.attrs && S.attrs.luk) || 0) * 0.02), 0.005, 0.4);
  if (Math.random() < jamP || lk.fails >= 4) {
    lk.jammed = true; k.jammed = true; lk.done = true; lk.timer = 1.3;
    if (!S.jammed[S.sceneId].includes(k.id)) S.jammed[S.sceneId].push(k.id);
    showToast(`${k.name} 的锁芯卡死了！这趟打不开了（回安全屋睡一觉再来）`, 3); return;
  }
  // 触发警铃
  const alarmP = (k.kind === 'vault' || k.kind === 'armory' || k.kind === 'shutter') ? 0.3 : 0.08;
  if (Math.random() < alarmP) {
    let trig = false;
    if (TH.power) { for (const f of world.fixtures) { if (f.type === 'alarm' && f.state === 'armed') { f.state = 'triggered'; S.fixtureUsed[S.sceneId].push(f.key + 'trig'); alertRiot(S.sceneId, 18); trig = true; break; } } }
    if (!trig) { addThreat(8 * threatMul()); lk.msg += ' · 锁芯发出刺耳的响声！'; }
  }
  // 高价值锁失败可能直接引出小尸潮
  if (k.value && lk.L >= 4 && Math.random() < 0.45) {
    const n = 3 + lk.L;
    for (let i = 0; i < n; i++) { const fromLeft = i % 2 === 0; const x = clamp(P.x + (fromLeft ? -1 : 1) * rand(5, 8), 2.4, world.len - 1.3); const z = makeZombie(pickWeightedMap(waveWeights()), x); z.state = 'chase'; z.alerted = true; z.alert = 1; zombies.push(z); }
    showToast('警报声引来了小股尸潮！', 2.6); Sfx.horde();
  }
  newLockZone(lk); lk.ptr = 0; lk.dir = 1;
}
function lockSucceed(lk) {
  const k = lk.node; k.opened = true;
  // v25：开锁成功不再引发尸潮——吞掉本次触发键、清空鼠标按下、并把威胁值压在尸潮阈值之下
  justPressed.delete('Space'); justPressed.delete('Enter'); mouse.down = false;
  if (TH && !TH.horde && typeof hordeAt === 'function') TH.v = Math.min(TH.v, Math.max(0, hordeAt() - 2));
  if (!S.looted[S.sceneId].includes(k.id)) S.looted[S.sceneId].push(k.id);
  S.locksPicked += 1; LOCK = null; P.invuln = Math.max(P.invuln, 0.4);
  const xp = Math.round((12 + k.lock * 8 + SCENES[S.sceneId].danger * 3) * (1 + v5T('scav_lock') * 0.2));
  if (typeof v9SetSrc === 'function') v9SetSrc('lock'); addXP(xp); questPush('lock', 1, k.lock); Sfx.good(); if (Sfx.lockOk) Sfx.lockOk();
  emitNoise(P.x, 3 + lk.tool.noiseFail * 0.8, 'lock', 0);
  showToast(`开锁成功！经验 +${xp}`, 1.8);
  lootContainer(k, true);
}
function updateLock(dt) {
  const lk = LOCK; if (!lk) return;
  if (lk.flash > 0) lk.flash -= dt;
  if (lk.done) { lk.timer -= dt; if (lk.timer <= 0) LOCK = null; return; }
  lk.ptr += lk.dir * lk.speed * dt;
  if (lk.ptr >= 1) { lk.ptr = 1; lk.dir = -1; } else if (lk.ptr <= 0) { lk.ptr = 0; lk.dir = 1; }
  if (justPressed.has('Escape') || justPressed.has('KeyQ')) { LOCK = null; showToast('放弃开锁（已发出的噪音不会收回）', 1.4); return; }
  if (justPressed.has('Space') || justPressed.has('Enter')) {
    if (Math.abs(lk.ptr - lk.zoneX) <= lk.zoneW / 2) {
      lk.stage += 1; Sfx.lockTick();
      if (lk.stage >= lk.need) { lockSucceed(lk); return; }
      lk.msg = `漂亮！进度 ${lk.stage}/${lk.need} —— 继续`; newLockZone(lk);
    } else lockFail(lk);
  }
}

// ============================== 搜刮 / 容器 ==============================
const CONTAINER_DRAWS = { shelf: 1, cooler: 1, counter: 2, toolbox: 1, safe: 2, desk: 1, locker: 1, ammo: 2, medcab: 1, armory: 3, shutter: 2, vault: 3 };
function rollFrom(table, got, gotKeys) {
  // 运气：概率直接把“好物”提级（稀有物资）
  const rareP = 0.05 + S.attrs.luk * 0.02 + skillLv('craft') * 0.01;
  let entry;
  const rarePool = table.filter(r => r.k === 'armor' || WEAPONS[r.k] || r.k === 'book' || r.k === 'medkit' || r.k === 'decoder' || r.k === 'cutter' || r.k === 'chip' || r.k === 'painkiller' || r.k === 'disinf');
  if (Math.random() < rareP && rarePool.length) entry = weightedPick(rarePool); else entry = weightedPick(table);
  const k = entry.k;
  if (gotKeys.has(k) && (k === 'armor' || WEAPONS[k])) return;      // 同一容器不重复出同类装备
  if (ITEMS[k]) {
    const q = Math.max(1, Math.round(randInt(entry.min || 1, entry.max || 1) * Math.max(0.4, lootMult())));
    const txt = grantLoot(k, q); if (txt) { got.push(txt); gotKeys.add(k); }
  } else if (WEAPONS[k] || k === 'armor') {
    const txt = grantLoot(k, 1); if (txt) { got.push(txt); gotKeys.add(k); }
  }
}
function applySpecialLoot(n, got, gotKeys) {
  const push = (txt) => { if (txt) got.push(txt); };
  switch (n.special) {
    case 'safe':
      if (!S.weapons.axe.owned) push(grantLoot('axe', 1)); else push(grantLoot('parts', 4));
      push(grantLoot('ammo12', 4)); push(grantLoot('cloth', 3)); break;
    case 'rifle':
      if (!S.weapons.rifle.owned) push(grantLoot('rifle', 1)); else push(grantLoot('ammo556', 6)); break;
    case 'armory':
      S.flags.armoryOpened = true;
      push(grantLoot('clue_h', 1)); push(grantLoot('ammo556', 8)); push(grantLoot('ammo12', 6)); push(grantLoot('armor', 1)); push(grantLoot('chip', 2));
      if (!S.weapons.shotgun.owned) push(grantLoot('shotgun', 1));
      if (!hasClue('relic_note')) push(grantLoot('relic_note', 1));
      showToast('军械柜打开了！找到「隔离区通行证」——圣玛丽医院的门槛线索', 3.4); checkStories(); break;
    case 'pharmacy':
      push(grantLoot('medkit', 2)); push(grantLoot('anti', 2)); push(grantLoot('disinf', 2)); push(grantLoot('painkiller', 2)); push(grantLoot('cooked', 2)); break;
    case 'vault':
      S.flags.vaultOpened = true;
      push(grantLoot('clue_c', 1)); push(grantLoot('medkit', 2)); push(grantLoot('anti', 2)); push(grantLoot('armor', 1)); push(grantLoot('chip', 3));
      if ((S.bag.decoder || 0) <= 0) push(grantLoot('decoder', 1));
      if (!hasClue('relic_note')) push(grantLoot('relic_note', 1));
      showToast('药品保险库打开了！找到「军用频段密钥」——军事检查站的门槛线索', 3.4); checkStories(); break;
    case 'carmory':
      push(grantLoot('ammo556', 10)); push(grantLoot('ammo12', 8)); push(grantLoot('ammo357', 6)); push(grantLoot('armor', 1)); push(grantLoot('chip', 3));
      if (!S.weapons.rifle.owned) push(grantLoot('rifle', 1)); else push(grantLoot('parts', 3));
      break;
    case 'final':
      push(grantLoot('ammo556', 12)); push(grantLoot('medkit', 2));
      victory(); break;
  }
}
// v4：lootContainer / openContainerLoot / 拾取弹窗逻辑见 p8.js（搜刮改为容器上方的拾取小弹窗，逐件或全部拾取）

// ============================== 设施互动 ==============================
function addUsed(key) { if (!S.fixtureUsed[S.sceneId].includes(key)) S.fixtureUsed[S.sceneId].push(key); }
function explodeBarrel(b) {
  b.gone = true; addUsed(b.key); Sfx.boom(); shake = Math.max(shake, 16);
  FX.booms.push({ x: b.x, t: 0.45, life: 0.45, r: 3.6 });
  emitNoise(b.x, 14 + 2 * SCENES[S.sceneId].danger, 'boom', 0);
  addThreat(20 * threatMul());
  for (const z of zombies) { if (z.dead) continue; const dd = Math.abs(z.x - b.x); if (dd < 3.6) { const dmg = 95 * (1 - (dd / 3.6) * 0.55) * (z.type === 'brute' ? 0.8 : 1); damageZombie(z, dmg, 'blast', false); z.stun = Math.max(z.stun, 0.8); z.windup = 0; } }
  const pd = Math.abs(P.x - b.x);
  if (pd < 2.6) hurtPlayer(24 * (1 - (pd / 2.6) * 0.6), 'hazard', null, '被爆炸波及');
  showToast('爆炸桶引爆！巨响会把整条街的丧尸都引过来', 2.4);
}
function interactFixture(f) {
  if (typeof v8FixtureGate === 'function' && v8FixtureGate(f)) return;   // v8：路障搭建需二次确认
  const sc = S.sceneId;
  if (f.type === 'barricade') {
    if (f.state === 'open') {
      if ((S.bag.wood || 0) < 1) { Sfx.deny(); showToast('没有木板：搜刮能捡到，安全屋工作台也能用零件制作「路障木板」', 2.4); return; }
      takeItem('wood', 1); f.state = 'blocking'; f.hp = 100; addUsed(f.key); emitNoise(P.x, 3.5, 'work', 0); Sfx.craft();
      showToast('路障已设置：能挡住丧尸，被撞击会逐渐破损；还能挡住丧尸的视线', 2.2);
    }
    return;
  }
  if (f.type === 'breaker') {
    if (f.off) return;
    if (skillLv('lockpick') < 1 && skillLv('craft') < 1) { Sfx.deny(); showToast('需要 开锁 Lv.1 或 制作 Lv.1 才能安全拉闸', 2.6); return; }
    f.off = true; TH.power = false; addUsed(f.key);
    for (const a of world.fixtures) { if (a.type === 'alarm' && a.state === 'triggered') { a.state = 'off'; addUsed(a.key + 'off'); } }
    TH.v = Math.max(0, TH.v - 10); TH.warn = TH.v >= 68 && TH.warn; Sfx.craft();
    showToast('电闸已拉下：警铃与警报器全部失效，丧尸视野 −20%，威胁值 −10', 2.8);
    for (const z of zombies) if (!z.dead) z.alert = Math.min(z.alert, 0.3);
    return;
  }
  if (f.type === 'alarm') {
    if (f.state === 'off') return;
    const was = f.state; f.state = 'off'; addUsed(f.key + 'off');
    if (was === 'triggered') { TH.alarm = 0; TH.v = Math.max(0, TH.v - 10); showToast('警铃已关闭！威胁值 −10', 2.4); }
    else showToast('警铃已关闭（没响，无声）', 2);
    Sfx.craft(); return;
  }
  if (f.type === 'vending') {
    if (f.used) return;
    f.used = true; addUsed(f.key); emitNoise(P.x, 6, 'work', 5 * threatMul()); Sfx.breakW();
    const txt = [grantLoot(Math.random() < 0.5 ? 'food' : 'cooked', randInt(1, 2))]; if (Math.random() < 0.3) txt.push(grantLoot('cleanwater', 1)); if (Math.random() < 0.2) txt.push(grantLoot('bandage', 1));
    const okTxt = txt.filter(Boolean);
    showToast('哐当——自动售货机掉出：' + (okTxt.length ? okTxt.join('、') : '什么都没掉（背包满了？）'), 2.6); return;
  }
  if (f.type === 'car') {
    if (f.alarmed || f.used) return;
    if (Math.random() < 0.45) { f.alarmed = true; alertRiot(sc, 20); showToast('糟了！你碰到了车——警报大作，威胁值大幅上升', 2.8); }
    else {
      f.used = true; emitNoise(P.x, 4, 'work', 2 * threatMul()); Sfx.pickup();
      const g = weightedPick([{ k: 'parts', w: 30, n: 1 }, { k: 'cloth', w: 16, n: 2 }, { k: 'ammo9', w: 18, n: 3 }, { k: 'food', w: 14, n: 1 }, { k: 'wood', w: 14, n: 1 }, { k: 'ammo357', w: 8, n: 4 }, { k: 'chip', w: 4, n: 1 }]);
      const got = grantLoot(g.k, g.n); showToast('翻找车辆后备箱：' + (got || '什么都没有'), 2.2);
    }
    return;
  }
  if (f.type === 'workbench') { S.panel = 'craft'; S.rcTab = 0; mouse.down = false; Sfx.open(); return; }
}
function barricadeBlocking(x, dir, radius) {
  for (const f of world.fixtures) { if (f.type !== 'barricade' || f.state !== 'blocking') continue; const dx = f.x - x; if (sign(dx) === dir && Math.abs(dx) < 0.7 + radius + 0.12) return f; }
  return null;
}
// 视线遮挡：车辆 / 售货机 / 已设置的路障 挡住丧尸视野；玩家蹲伏时爆炸桶也能藏身
function losBlocked(x1, x2) {
  const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
  if (hi - lo < 0.6) return false;
  for (const f of world.fixtures) {
    if (f.x <= lo + 0.25 || f.x >= hi - 0.25) continue;
    if (f.type === 'car' || f.type === 'vending') return true;
    if (f.type === 'barricade' && f.state === 'blocking') return true;
    if (f.type === 'barrel' && !f.gone && P.crouch) return true;
  }
  return false;
}

// ============================== 丧尸 AI：巡逻 → 警觉(调查) → 追击 → 攻击 ==============================
// 视野锥（朝向 + 距离 + 障碍遮挡 + 蹲伏/断电影响）叠加 听觉（emitNoise 驱动）
function updateZombie(z, dt) {
  if (typeof v9PreZombie === 'function' && v9PreZombie(z, dt)) return;
  const d = ZOMBIES[z.type]; const sc = SCENES[S.sceneId];
  if (z.flash > 0) z.flash -= dt;
  if (z.hitFx > 0) z.hitFx -= dt;
  // v4 物理：击退速度 → 位移（摩擦衰减 26 m/s²）；被打飞时 z.kbH 是离地高度（抛物线）
  if (Math.abs(z.kbv) > 0.1) {
    z.x = clamp(z.x + z.kbv * dt, 2.3, world.len - 0.9);
    z.kbv -= sign(z.kbv) * Math.min(Math.abs(z.kbv), 26 * dt);
    if (z.kbH > 0) { z.kbH -= dt * 1.9; if (z.kbH < 0) z.kbH = 0; }
    if (z.stun < 0.12 && z.state !== 'charge') z.stun = Math.max(z.stun, 0.12);   // 被击退时短暂僵直
  } else { z.kbv = 0; if (z.kbH > 0) z.kbH = Math.max(0, z.kbH - dt * 1.9); }
  if (z.atkCd > 0) z.atkCd -= dt;
  if (z.screamCd > 0) z.screamCd -= dt;
  if (z.chargeCd > 0) z.chargeCd -= dt;
  if (z.stun > 0) { z.stun -= dt; z.windup = 0; if (z.state === 'scream' || z.state === 'charge') z.state = 'chase'; return; }
  const dxP = P.x - z.x, distP = Math.abs(dxP), dirP = sign(dxP || 1);
  const spdState = z.state === 'chase' ? 10 : z.state === 'attack' ? 2 : z.state === 'charge' ? 18 : 4.5;
  z.anim += dt * spdState;
  // ---------- 视野感知（每 0.2 秒一次） ----------
  z.senseT -= dt;
  if (z.senseT <= 0) {
    z.senseT = 0.2;
    if (!P.dead) {
      const dgMul = 1 + 0.08 * (sc.danger - 1);
      let vision = d.awareness * dgMul * (typeof v8WxVisionMul === 'function' ? v8WxVisionMul() : 1);   // v8：天气影响丧尸视野
      if (P.crouch) vision *= 0.55;          // 蹲伏：更难被看到
      if (P.sprint) vision *= 1.1;
      if (!TH.power) vision *= 0.8;          // 断电：视野变差
      const chasing = z.state === 'chase' || z.state === 'attack' || z.state === 'scream' || z.state === 'charge';
      if (chasing) vision *= 1.35;
      const inFront = sign(dxP || z.facing) === z.facing || distP < 1.5;   // 正后方只有贴身才察觉
      if (P.y < 1.0 && distP <= vision && inFront && !losBlocked(z.x, P.x)) {
        if (!chasing) { z.state = 'chase'; showToast('！丧尸发现了你', 1.2); }
        z.alerted = true; z.alert = 1; z.lastSeen = 0;
      } else if (!chasing && distP > vision * 1.25) {
        z.alert = Math.max(0, z.alert - 0.08);
      }
    }
  }
  switch (z.state) {
    case 'patrol': {
      z.alert = Math.max(0, z.alert - dt * 0.1);
      z.walkT -= dt;
      if (z.walkT <= 0) { z.walkT = rand(2.2, 5.2); z.dir = pick([-1, 1, 1, 0]); if (z.lostT > 0) { z.dir = z.facing; z.lostT = 0; } }
      if (z.dir !== 0) { z.x += z.dir * 0.5 * z.speed * dt; z.facing = z.dir; }
      if (z.x < 3.0) { z.x = 3.0; z.dir = 1; } if (z.x > world.len - 1.6) { z.x = world.len - 1.6; z.dir = -1; }
      break;
    }
    case 'investigate': {   // 受噪音吸引：走向声源张望
      const dx = z.targetX - z.x; const s = sign(dx || 1);
      if (Math.abs(dx) > 0.45) {
        const blk = barricadeBlocking(z.x, s, d.radius);
        if (blk) { z.x = blk.x - s * (0.7 + d.radius); if (z.atkCd <= 0) { damageBarricade(blk); z.atkCd = 0.9; } }
        else { z.x += s * z.speed * 0.8 * dt; z.facing = s; }
        z.timer = 0;
      } else { z.timer += dt; z.facing = z.facing || 1; if (z.timer > 2.4) { z.state = 'patrol'; z.alerted = false; z.alert = Math.max(0, z.alert - 0.25); z.walkT = 0; } }
      break;
    }
    case 'chase': {
      z.lastSeen += dt; z.alert = Math.min(1, z.alert + dt * 2);
      // 嘶吼丧尸：靠近后停下蓄力嘶吼（可被推开/伤害打断）
      if (z.type === 'screamer' && z.screamCd <= 0 && distP < 11 && !P.dead) { z.state = 'scream'; z.screamT = 1.05; z.screamMax = 1.05; z.windup = 0; Sfx.growl(); break; }
      // 特殊感染者：中距离蓄力冲撞
      if (d.boss && z.chargeCd <= 0 && distP > 2.6 && distP < 8 && !P.dead) {
        const blk = barricadeBlocking(z.x, dirP, d.radius);
        if (!blk) { z.state = 'charge'; z.chargeT = 0.62; z.chargeDir = dirP; z.chargeHit = false; z.facing = dirP; Sfx.roar(); break; }
      }
      if (distP > d.range - 0.12) {
        const blk = barricadeBlocking(z.x, dirP, d.radius);
        if (blk) { z.x = blk.x - dirP * (0.7 + d.radius); z.windup = 0; if (z.atkCd <= 0) { damageBarricade(blk); z.atkCd = 1.0; } }  // 每只丧尸约每秒撞一次路障，避免每帧都扣耐久
        else { z.x += dirP * z.speed * dt; z.facing = dirP; }
      }
      if (distP <= d.range && P.y < 0.4 && z.atkCd <= 0 && !P.dead) { z.state = 'attack'; z.windup = d.windup; z.windupMax = d.windup; z.facing = dirP; }
      if (distP > (d.awareness * (1 + 0.08 * (sc.danger - 1))) * 1.7 && z.lastSeen > 2.5) { z.state = 'investigate'; z.targetX = clamp(P.x, 2.4, world.len - 1.3); z.timer = 0; z.lostT = d.awareness; z.facing = dirP; z.alerted = false; z.alert = 0.5; }
      break;
    }
    case 'scream': {   // 嘶吼前摇：张嘴吸气 —— 打断它可以避免警报扩散
      z.screamT -= dt; z.facing = dirP; z.windup = 1 - z.screamT / (z.screamMax || 1.05);
      if (z.screamT <= 0) {
        const R = (d.screamR || 15) * (1 + 0.06 * (sc.danger - 1));
        Sfx.scream(); shake = Math.max(shake, 6);
        emitNoise(z.x, R, 'scream', 0);
        addThreat(11 * threatMul());
        for (const o of zombies) { if (o.dead || o === z) continue; if (Math.abs(o.x - z.x) < R && (o.state === 'patrol' || o.state === 'investigate')) { o.state = 'investigate'; o.targetX = clamp(z.x + rand(-1.5, 1.5), 2.2, world.len - 1); o.alert = 0.8; o.alerted = true; o.timer = 0; } }
        showToast('嘶吼丧尸发出尖啸！威胁值上升，周围丧尸被惊动，后备丧尸被引来', 2.8);
        FX.floaters.push({ x: z.x, y: d.h + 0.2, text: '嘶吼！！', col: '#ff6ad8', t: 1.0, life: 1.0, size: 20 });
        z.screamCd = d.screamCd || 7; z.state = 'chase'; z.windup = 0;
      }
      break;
    }
    case 'charge': {   // 特殊感染者冲撞：撞到路障/玩家才停，可跳过/走位躲开
      z.chargeT -= dt; z.facing = z.chargeDir || dirP;
      const blk = barricadeBlocking(z.x, z.chargeDir, d.radius);
      if (blk) { damageBarricade(blk); damageBarricade(blk); z.chargeT = 0; z.stun = Math.max(z.stun, 0.8); z.chargeCd = 5; Sfx.breakW(); break; }
      z.x = clamp(z.x + z.chargeDir * z.speed * 3.0 * dt, 2.3, world.len - 0.9);
      if (!z.chargeHit && Math.abs(P.x - z.x) < d.range * 0.85 && P.y < 0.9 && !P.dead) {
        z.chargeHit = true; hurtPlayer(z.dmg * 1.15, 'charge', z, '被特殊感染者撞飞');
        P.invuln = Math.max(P.invuln, 0.45); shake = Math.max(shake, 10);
      }
      if (z.chargeT <= 0) { z.state = 'chase'; z.chargeCd = 5.5; }
      break;
    }
    case 'attack': {   // 前摇：有明显抬手动作，玩家可走位/跳跃/推开打断
      if (distP > d.range + 0.55 || P.y > 0.5 || P.dead) { z.state = 'chase'; z.windup = 0; break; }
      z.facing = dirP; z.windup -= dt;
      if (z.windup <= 0) {
        if (distP <= d.range + 0.35 && P.y < 0.45 && !P.dead) hurtPlayer(z.dmg, 'bite', z, d.boss ? '被特殊感染者撕咬' : z.type === 'brute' ? '被厚皮丧尸重击' : z.type === 'screamer' ? '被嘶吼丧尸抓伤' : '被丧尸撕咬');
        z.atkCd = rand(0.85, 1.15) * (z.type === 'brute' ? 1.25 : 1); z.state = 'chase'; z.windup = 0;
      }
      break;
    }
  }
  // 边界 & 不能与玩家重叠（玩家不能穿过丧尸；跳到 1.25 m 以上可以从头顶越过）
  z.x = clamp(z.x, 2.3, world.len - 0.9);
  if (P.y >= 1.25) return;
  const minD = d.radius + 0.32; const ddx = z.x - P.x;
  if (Math.abs(ddx) < minD && !P.dead) {
    z.x = clamp(P.x + sign(ddx || z.facing) * minD, 2.3, world.len - 0.9);
    if (z.state === 'patrol') { z.state = 'chase'; z.alerted = true; z.alert = 1; z.lastSeen = 0; }
  }
}

// ============================== 交互提示 ==============================
function safeStations() {
  return [
    { id: 'bed', x: 4.4, name: '床铺（睡眠）', act: 'bed' },
    { id: 'desk', x: 6.9, name: '书桌（属性 / 技能 / 读书）', act: 'desk' },
    { id: 'bench', x: 9.6, name: '工作台（制作 / 维修 / 改装 / 设施升级）', act: 'bench' },
    { id: 'stash', x: 12.4, name: '储物箱（分类存取物资）', act: 'stash' },
    { id: 'board', x: 15.0, name: '任务板 / 无线电（悬赏任务 · 剧情线索）', act: 'board' }
  ];   // v5：流浪商人老陈不再常驻安全屋——会在各个街区随机驻留
}
function computeSafePrompt() {
  if (P.dead) return null;
  let best = null, bd = 1.45;
  for (const st of safeStations()) { const d = Math.abs(st.x - P.x); const rr2 = st.act === 'npc' ? NPC.range : 1.45; if (d < rr2 && d < bd) { bd = d; best = st; } }
  if (best) return { text: 'E ' + best.name, act: best.act };
  if (P.x >= 16.2) return { text: 'E 查看街区地图（出发搜刮）', act: 'map' };
  return null;
}
function computePrompt() {
  if (P.dead) return null;
  if (S.sceneId === 'safehouse') return computeSafePrompt();
  if (!world) return null;
  if (P.x <= 2.75) return { text: TH.horde ? 'E 撤离（尸潮中逃跑：没有尸潮奖励，威胁残留 30）' : 'E 撤离回安全屋', act: 'exit' };
  // v5：街区尽头 —— 街道尽头可「进屋深入」（室内子场景），室内尽头「走到尽头」直接撤离
  const lenNow = SCENES[S.sceneId].length;
  if (P.x >= lenNow - 2.3) {
    if (V5_INTERIOR[S.sceneId]) return { text: `E 进入室内深入搜索：${SCENES[V5_INTERIOR[S.sceneId]].name}（走到尽头可从后门撤离）`, act: 'inner' };
    if (V5_PARENT[S.sceneId]) return { text: 'E 走到尽头 · 带着搜到的物资撤离回安全屋', act: 'exit' };
  }
  // v5：流浪商人（在街区里随机驻留）
  if (world.merchant && !world.merchant.gone && Math.abs(P.x - world.merchant.x) < 1.6) return { text: 'E 流浪商人老陈（以物易物 · 委托 · 情报 · 精修）', act: 'npc' };
  let node = null, nd = 1e9, pend = null, pd = 1e9;
  for (const n of world.nodes) {
    const d = Math.abs(n.x - P.x);
    if (!n.opened) { if (d < nd) { nd = d; node = n; } }
    else if (popCount(S.sceneId, n.id) > 0 && d < pd) { pd = d; pend = n; }   // v4：已搜过但还有没拾完的战利品
  }
  if (pend && pd <= INTERACT_RANGE + 0.35 && !(node && nd <= INTERACT_RANGE + 0.35 && nd < pd)) {
    return { text: `E 查看战利品：${pend.name}（剩余 ${popCount(S.sceneId, pend.id)} 件）`, node: pend, act: 'loot_pop' };
  }
  let fix = null, fd = 1e9;
  for (const f of world.fixtures) { const d = Math.abs(f.x - P.x); if (d < fd) { fd = d; fix = f; } }
  const nodeOk = node && nd <= INTERACT_RANGE + 0.35, fixOk = fix && fd <= INTERACT_RANGE;
  if (nodeOk && (!fixOk || nd <= fd)) {
    if (node.lock === 0) return { text: `E 搜刮：${node.name}${node.value ? '（高价值 ★）' : ''}`, node, act: 'loot' };
    if (node.jammed) return { text: `${node.name}：锁芯已卡死（本次无法打开）`, node, act: 'none' };
    const tool = bestLockTool(node.lock); const eff = skillLv('lockpick') + tool.skillBonus;
    if (eff < node.lock - 1) return { text: `${node.name}（${LOCK_NAMES[node.lock]}）：需要开锁 Lv.${node.lock - 1}+ 或对应工具（当前 Lv.${skillLv('lockpick')} · ${tool.name}）`, node, act: 'none' };
    return { text: `按住 E 开锁：${node.name}（${LOCK_NAMES[node.lock]} · ${tool.name} · 有效等级 ${eff}）`, node, hold: 'lock', act: 'lock' };
  }
  if (fixOk) return fixturePrompt(fix);
  return null;
}
function fixturePrompt(f) {
  switch (f.type) {
    case 'barrel': return f.gone ? null : { text: '爆炸桶：用远程武器射击引爆（尸群克星，但巨响会引来更多）', act: 'none' };
    case 'barricade':
      if (f.state === 'open') return { text: `E 设置路障（消耗木板×1，当前 ${S.bag.wood || 0}）`, fixture: f, act: 'fixture' };
      if (f.state === 'blocking') return { text: `路障已设置（耐久 ${Math.max(0, Math.round(f.hp))}%）—— 丧尸会被挡住并撞坏它，还能遮挡视线`, act: 'none' };
      return null;
    case 'breaker': return f.off ? { text: '电闸已关闭：警铃与警报器全部失效，丧尸视野变差', act: 'none' } : { text: 'E 拉下电闸（关闭警铃/警报器、丧尸视野 −20%、威胁 −10；需 开锁 Lv.1 或 制作 Lv.1）', fixture: f, act: 'fixture' };
    case 'alarm':
      if (f.state === 'off') return null;
      return f.state === 'triggered' ? { text: 'E 关闭正在作响的警铃（威胁 −10，止住警报脉冲）', fixture: f, act: 'fixture' } : { text: 'E 提前关闭警铃（无声，免得开锁失败时被触发）', fixture: f, act: 'fixture' };
    case 'vending': return f.used ? { text: '自动售货机（已售罄）', act: 'none' } : { text: 'E 敲击自动售货机（耗时、有噪音，出食物/净水/可能出绷带）', fixture: f, act: 'fixture' };
    case 'car':
      if (f.alarmed) return { text: '车辆警报大作！噪音会持续吸引丧尸', act: 'none' };
      if (f.used) return { text: '后备箱已翻过', act: 'none' };
      return { text: 'E 翻找车辆后备箱（45% 触发车辆警报，威胁大幅上升）', fixture: f, act: 'fixture' };
    case 'workbench': return { text: 'E 使用现场工作台（制作 / 维修 / 改装）', fixture: f, act: 'fixture' };
  }
  return null;
}
function onInteract() {
  const pr = promptInfo; if (!pr || S.phase !== 'playing' || S.panel || LOCK || P.dead) return;
  if (pr.act === 'exit') { extract(); return; }
  if (pr.act === 'inner') { const t = V5_INTERIOR[S.sceneId]; if (t) { Sfx.open(); enterScene(t, true); } return; }
  if (pr.act === 'loot') {
    const n = pr.node; n.opened = true; if (!S.looted[S.sceneId].includes(n.id)) S.looted[S.sceneId].push(n.id);
    if (typeof v9FirstLoot === 'function') v9FirstLoot(n);
    lootContainer(n); return;      // v4：开容器 → 在容器上方弹出拾取小弹窗
  }
  if (pr.act === 'loot_pop') { openPendingPop(pr.node); return; }
  if (pr.act === 'npc') { S.panel = 'shop'; mouse.down = false; Sfx.open(); return; }
  if (pr.act === 'none' || pr.act === 'lock') return;
  if (pr.fixture) { interactFixture(pr.fixture); return; }
  if (pr.act === 'bed') { S.panel = 'bed'; mouse.down = false; Sfx.open(); return; }
  if (pr.act === 'desk') { S.panel = 'desk'; mouse.down = false; Sfx.open(); return; }
  if (pr.act === 'bench') { S.panel = 'craft'; S.rcTab = 0; mouse.down = false; Sfx.open(); return; }
  if (pr.act === 'stash') { S.panel = 'stash'; mouse.down = false; Sfx.open(); return; }
  if (pr.act === 'board') { S.panel = 'board'; mouse.down = false; Sfx.open(); return; }
  if (pr.act === 'map') { S.panel = 'map'; mouse.down = false; Sfx.open(); return; }
}

// ============================== 进食 / 用药 / 使用通道 ==============================
const USE_TIME = { medkit: 1.2, bandage: 0.85, disinf: 1.1, anti: 1.15, painkiller: 0.9, cooked: 0.5, cleanwater: 0.5, food: 0.5, rawfood: 0.6, dirtywater: 0.6, energybar: 0.5, herb: 0.5, vitamins: 0.5 };
function startUse(id) {
  if (typeof v14UseFromStash === 'function' && (S.bag[id] || 0) <= 0) v14UseFromStash(id);
  if ((S.bag[id] || 0) <= 0) return false;
  P.useItem = id; P.useTotal = (USE_TIME[id] || 1.0) * v5UseTimeMul(id); P.useT = P.useTotal; P.reloading = false; P.crouch = false; P.sprint = false;
  if (id === 'bandage') Sfx.bandage(); else if (id === 'painkiller' || id === 'anti') Sfx.pill(); else if (id === 'disinf') Sfx.drink(); else if (id === 'medkit') Sfx.inject(); else if (id === 'rawfood' || id === 'cooked' || id === 'food') Sfx.eat(); else Sfx.drink();
  showToast(`正在使用：${ITEMS[id].name}……（${(P.useTotal || 1).toFixed(1)} 秒，期间移动变慢、无法攻击）`, 1.6);
  return true;
}
function cancelUse(msg) { if (P.useT > 0 || P.useItem) { P.useT = 0; P.useItem = null; if (msg) showToast(msg, 1.8); } }
function finishUse() {
  const id = P.useItem; P.useT = 0; P.useItem = null; if (!id) return;
  if ((S.bag[id] || 0) <= 0) return;
  applyItem(id, true);
}
function poisonWarn() { if (!P._poisonT || P._poisonT <= 0) { P._poisonT = 4; showToast('食物中毒：饱腹消耗翻倍、命中下降（生食/脏水请在安全屋厨房加工）', 3.0); } }
// 使用物品的即时效果
function applyItem(id, consume) {
  if (typeof V8_NEW_ITEMS !== 'undefined' && V8_NEW_ITEMS[id] && typeof v8ApplyDish === 'function') return v8ApplyDish(id, consume);   // v8：新食材 / 菜肴（带 Buff）
  const mh = maxHp(); const fx = [];
  if (id === 'cooked') { const v = Math.round(52 * kitchenFoodMul()); S.hunger = clamp(S.hunger + v, 0, 100); S.hp = Math.min(mh, S.hp + 6); fx.push(`饱腹 +${v}`, '生命 +6'); }
  else if (id === 'cleanwater') { const v = Math.round(34 * kitchenFoodMul()); S.hunger = clamp(S.hunger + v, 0, 100); S.infection = Math.max(0, S.infection - 4); fx.push(`饱腹 +${v}`, '感染 −4'); }
  else if (id === 'food') { S.hunger = clamp(S.hunger + 30, 0, 100); fx.push('饱腹 +30'); }
  else if (id === 'rawfood') { S.hunger = clamp(S.hunger + 14, 0, 100); fx.push('饱腹 +14'); if (Math.random() < 0.35) { S.nausea = 22; fx.push('食物中毒！'); poisonWarn(); } }
  else if (id === 'dirtywater') { S.hunger = clamp(S.hunger + 10, 0, 100); fx.push('饱腹 +10'); if (Math.random() < 0.40) { S.nausea = 24; fx.push('食物中毒！'); poisonWarn(); } }
  else if (id === 'bandage') { const bh = 8 + v5HealBonus('bandage'); S.bleed = 0; S.bleedT = 0; S.hp = Math.min(mh, S.hp + bh); fx.push('止血', '生命 +' + bh); Sfx.bandage(); }
  else if (id === 'disinf') { S.infection = Math.max(0, S.infection - 15); fx.push('感染 −15'); Sfx.heal(); }
  else if (id === 'anti') { S.infection = Math.max(0, S.infection - 60); fx.push('感染 −60'); Sfx.heal(); }
  else if (id === 'painkiller') { S.pain = 0; S.painkiller = 45; fx.push('疼痛清零，镇痛 45 秒'); Sfx.pill(); }
  else if (id === 'medkit') { S.hp = Math.min(mh, S.hp + 45); S.infection = Math.max(0, S.infection - 30); S.bleed = 0; S.bleedT = 0; fx.push('生命 +45', '感染 −30', '止血'); Sfx.heal(); }
  // v4 新增医疗/食物
  else if (id === 'energybar') { S.hunger = clamp(S.hunger + 20, 0, 100); S.stamina = stamMax(); P.stamDelay = 0; fx.push('饱腹 +20', '体力回满'); Sfx.eat(); }
  else if (id === 'herb') { S.infection = Math.max(0, S.infection - 8); S.hp = Math.min(mh, S.hp + 5); fx.push('感染 −8', '生命 +5'); Sfx.bandage(); }
  else if (id === 'vitamins') { S.fatigue = Math.max(0, S.fatigue - 45); S.pain = Math.max(0, S.pain - 15); fx.push('疲劳 −45', '疼痛 −15'); Sfx.pill(); }
  if (consume) takeItem(id, 1);
  if (fx.length) {
    showToast(`${ITEMS[id].name}：${fx.join('，')}`, 2.4);
    FX.floaters.push({ x: P.x, y: 1.95, text: fx[0], col: '#9fe8a0', t: 1.0, life: 1.0, size: 16 });
    FX.rings.push({ x: P.x, max: 1.6, t: 0.35, life: 0.35, kind: 'heal' });
  }
  return fx;
}
// F 键：进食（优先吃安全食物：熟食 > 净水 > 罐头 > 生食 > 脏水）
function tryEat() {
  if (P.dead || S.phase !== 'playing' || S.panel || LOCK || P.useT > 0) return;
  if (S.hunger >= 98) { showToast('现在不饿（饱腹 ' + Math.round(S.hunger) + '）', 1.4); return; }
  const order = (typeof v8Buff === 'function' && v8Buff('warm') > 0 && (S.bag.cooked || 0) > 0) ? ['cooked', 'cleanwater', 'food', 'energybar', 'rawfood', 'dirtywater'] : ['dish_feast', 'dish_stew', 'dish_noodle', 'dish_roast', 'dish_soup', 'cooked', 'cleanwater', 'food', 'energybar', 'noodle', 'egg', 'veg', 'rawfood', 'dirtywater', 'meat'];   // v8：优先吃带 Buff 的热菜
  let id = null;
  for (const k of order) if ((S.bag[k] || 0) > 0) { id = k; break; }
  if (!id) { showToast('背包里没有能吃的东西（搜刮便利店 / 厨房加工）', 1.8); Sfx.deny(); return; }
  startUse(id);
}
// G 键：智能用药（流血→绷带；感染→抗生素/消毒剂；疼痛→止痛药；重伤→急救包）
function healHint() {
  const has = k => (S.bag[k] || 0) > 0; const mh = maxHp();
  if (S.bleed > 0 && !has('bandage') && !has('medkit')) return '正在流血，但没有绷带/急救包！工作台可用 布料×2 做绷带';
  if (S.infection >= 50 && !has('anti') && !has('medkit') && !has('disinf')) return '感染偏高，但没有抗生素/消毒剂！搜刮医院/警局医疗柜，或在厨房用净水+布料做消毒剂';
  if (S.pain >= 30 && !has('painkiller') && S.painkiller <= 0) return '疼痛难忍，但没有止痛药（医院/警局医疗柜）';
  if (S.hp < mh * 0.7 && !has('medkit') && !has('bandage')) return '生命偏低，但没有医疗物品';
  return '当前状态不需要用药（流血→绷带；感染→消毒剂/抗生素；疼痛→止痛药；重伤→急救包）';
}
function tryHeal() {
  if (P.dead || S.phase !== 'playing' || S.panel || LOCK || P.useT > 0) return;
  const has = k => (S.bag[k] || 0) > 0;
  const mh = maxHp(); let id = null;
  const urgent = S.hp < mh * 0.45;
  if (urgent && has('medkit')) id = 'medkit';
  else if (S.bleed > 0 && has('bandage') && !urgent) id = 'bandage';
  else if (S.infection >= 45 && has('anti')) id = 'anti';
  else if (S.infection >= 25 && has('disinf') && !urgent) id = 'disinf';
  else if (S.pain >= 35 && S.painkiller <= 0 && has('painkiller') && !urgent) id = 'painkiller';
  else if (S.fatigue >= 65 && has('vitamins') && !urgent) id = 'vitamins';
  else if (S.infection >= 12 && S.infection < 25 && has('herb') && !urgent) id = 'herb';
  else if (S.hp < mh * 0.6 && has('medkit')) id = 'medkit';
  else if (S.bleed > 0 && has('bandage')) id = 'bandage';
  else if (S.infection >= 60 && has('medkit')) id = 'medkit';
  if (!id) { showToast(healHint(), 2.2); Sfx.deny(); return; }
  startUse(id);
}

// ============================== 剧情对话框（不打断战斗：只显示，不暂停） ==============================
const DLG_QUEUE = () => dialogQueue;
function startDialogNow() { if (!DLG && dialogQueue.length) { const id = dialogQueue.shift(); const st = STORIES.find(x => x.id === id); if (st) DLG = { st, line: 0, t: 0 }; } }
function updateDialog(dt) {
  if (!DLG) { P._dlgGap = (P._dlgGap || 0) - dt; if (P._dlgGap <= 0 && dialogQueue.length) { startDialogNow(); P._dlgGap = 0.6; } return; }
  DLG.t += dt;
  const maxT = 4.6 + DLG.st.lines[DLG.line].length * 0.095;
  if (DLG.t >= maxT) advanceDialog();
}
function advanceDialog() {
  if (!DLG) return;
  if (DLG.line < DLG.st.lines.length - 1) { DLG.line++; DLG.t = 0; Sfx.tick(); }
  else { DLG = null; P._dlgGap = 0.8; }
}

// ============================== 主更新 ==============================
function update(dt) {
  if (S.phase !== 'playing') return;
  updateDialog(dt);
  if (LOCK) { updateLock(dt); return; }
  if (S.panel) { return; }   // 面板打开时暂停世界（单机暂停）
  // v4：命中顿帧（hitStop）——真实时间递减，期间世界以 12% 速度推进，打击更有“卡肉”反馈
  if (hitStop > 0) { hitStop -= dt; dt *= 0.12; }
  const w = WEAPONS[S.weaponId];
  // ---------- 生存状态衰减 ----------
  S.playTime += dt;
  if (P._poisonT > 0) P._poisonT -= dt;
  S.hunger = clamp(S.hunger - hungerRate() * dt, 0, 100);
  S.rest = clamp(S.rest - restDrainRate() * dt, 0, 100);
  if (S.hunger <= 0) {
    S.hp -= STARVE_DPS * dt; S.lastDamageSrc = '饥饿（饱腹归零）';
    if (!starveWarned) { starveWarned = true; showToast('饥饿归零！持续掉血——快吃点东西（F 键进食）', 2.4); }
    if (S.hp <= 0) { S.hp = 0; if (S.sceneId === 'safehouse') { S.hp = 1; S.hunger = 5; } else { die('饥饿（饱腹归零）'); return; } }
  } else starveWarned = false;
  if (S.hunger < LOW_HUNGER && !lowHungerWarned) { lowHungerWarned = true; showToast('饥饿：饱腹度过低，归零后每秒扣血！', 2.6); }
  if (S.hunger > 40) lowHungerWarned = false;
  if (S.rest < LOW_REST && !lowRestWarned) { lowRestWarned = true; showToast('疲惫：休息度不足，远程武器散布明显变大！', 2.6); }
  if (S.rest > 45) lowRestWarned = false;
  if (S.infection > 0) S.infection = Math.max(0, S.infection - dt * 0.12);
  if (S.infection < 100) P._infWarn = false;
  // 流血：每层 1.1 HP/秒；每 18 秒自动凝住一层（绷带/急救包立刻清空）
  if (S.bleed > 0) {
    if (S.sceneId !== 'safehouse' || S.hp > 3) { S.hp -= 1.1 * S.bleed * dt * v5BleedMul(); S.lastDamageSrc = '失血过多（流血未止血）'; }
    S.bleedT -= dt;
    if (S.bleedT <= 0) { S.bleed = Math.max(0, S.bleed - 1); S.bleedT = 18; if (S.bleed === 0) showToast('流血自行止住了', 1.6); }
    if (S.hp <= 0) { S.hp = 0; die('失血过多（流血未止血）'); return; }
  }
  // 疼痛自然消退；止痛药计时；食物中毒计时
  if (S.pain > 0) S.pain = Math.max(0, S.pain - dt * 0.45);
  if (S.painkiller > 0) { S.painkiller = Math.max(0, S.painkiller - dt); if (S.painkiller === 0) showToast('止痛药效过去了', 1.6); }
  if (S.nausea > 0) { S.nausea = Math.max(0, S.nausea - dt); if (S.nausea === 0) showToast('胃里好受些了', 1.6); }
  // 高热/低烧：生命上限下降时回收超出部分
  const mhNow = maxHp(); if (S.hp > mhNow) S.hp = mhNow;

  // ---------- 瞄准与冷却 ----------
  P.aim = aimAngle();
  if (P.attackCd > 0) P.attackCd -= dt;
  if (P.attackAnim > 0) P.attackAnim -= dt;
  if (P.pushCd > 0) P.pushCd -= dt;
  if (P.pushAnim > 0) P.pushAnim -= dt;
  if (P.invuln > 0) P.invuln -= dt;
  if (P.landT > 0) P.landT -= dt;
  if (P.hurtStun > 0) P.hurtStun -= dt;
  // v4：体力回复 —— 停止消耗 0.75 秒后开始回复（体质/力量加成；饥饿或高疲劳时变慢；使用物品时暂停）
  if (P.stamDelay > 0) P.stamDelay -= dt;
  else if (P.useT <= 0 && S.stamina < stamMax()) S.stamina = Math.min(stamMax(), S.stamina + (11 + S.attrs.con * 0.7 + S.attrs.str * 0.3) * dt * (S.hunger < 20 ? 0.5 : 1) * (S.fatigue > 70 ? 0.6 : 1));
  if (hurtFlash > 0) hurtFlash -= dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 30);
  if (P.reloading) { P.reloadT -= dt; if (P.reloadT <= 0) finishReload(); }

  // ---------- 使用物品通道（进食/用药有耗时：期间减速、无法攻击，受伤会中断） ----------
  if (P.useT > 0) { P.useT -= dt; if (P.useT <= 0) finishUse(); }

  // ---------- 蹲伏 / 冲刺 / 移动 ----------
  const wantCrouch = !!(keys['KeyS'] || keys['ControlLeft'] || keys['ControlRight']);   // v5：S 键蹲伏潜行（Ctrl 兼容）；C 键改为人物面板
  P.crouch = wantCrouch && P.onGround && P.useT <= 0 && !P.reloading;
  let mv = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) mv -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mv += 1;
  P.sprint = !!(keys['ShiftLeft'] || keys['ShiftRight']) && mv !== 0 && !P.crouch && P.useT <= 0 && !P.reloading && S.rest > 2 && S.fatigue < 85 && S.stamina > 2;   // v4：没体力跑不动
  if (P.sprint) spendStamina(SPRINT_STAM * dt);       // 奔跑持续消耗体力
  let spd = 4.2 * speedFactor() * (P.attackAnim > 0 ? 0.7 : 1) * (P.reloading ? 0.85 : 1) * (P.y > 0.02 ? 0.92 : 1) * (P.useT > 0 ? 0.35 : 1) * (P.hurtStun > 0 ? 0.35 : 1) * (S.stamina <= 0 ? 0.82 : 1);
  spd *= P.crouch ? 0.5 : P.sprint ? 1.45 : 1;
  P.speedX = mv * spd;
  if (mv !== 0) {
    let nx = P.x + mv * spd * dt;
    // 与丧尸的碰撞：不能穿过丧尸（停在丧尸身体外侧；跳到足够高可以从头顶越过）
    if (world) for (const z of zombies) { if (z.dead) continue; const minD = ZOMBIES[z.type].radius + 0.32; if (Math.abs(nx - z.x) < minD && P.y < 1.2) { nx = z.x - sign(mv) * minD; break; } }
    const lo = 1.9, hi = SCENES[S.sceneId].length - 0.7;
    P.x = clamp(nx, lo, hi); P.walkT += dt * (Math.abs(spd) + 1.2) * 1.15;
    if (P.crouch) P.walkT += dt * 2;   // 蹲行也要有腿部动作
  }
  // v4 物理：被击退（速度衰减滑行）
  if (Math.abs(P.kb) > 0.05) { const lo2 = 1.9, hi2 = SCENES[S.sceneId].length - 0.7; P.x = clamp(P.x + P.kb * dt, lo2, hi2); P.kb -= sign(P.kb) * Math.min(Math.abs(P.kb), 24 * dt); } else P.kb = 0;
  // 跳跃（W / ↑）：真实抛物线物理（米制）：初速 8.6 m/s、重力 28 m/s² → 峰值约 1.32 m、滞空约 0.61 秒
  if ((keys['KeyW'] || keys['ArrowUp']) && P.onGround && P.useT <= 0 && !P.dead) {
    if (S.stamina < JUMP_STAM) { if (!P._jumpDeny || gameT - P._jumpDeny > 0.8) { P._jumpDeny = gameT; Sfx.deny(); showToast('体力不足，跳不起来——停下喘口气', 1.4); } }
    else { spendStamina(JUMP_STAM); P.vy = 8.6; P.onGround = false; P.crouch = false; P.jumpAnim = 0.3; Sfx.jump(); emitNoise(P.x, 1.6, 'step', 0); }
  }
  if (!P.onGround) {
    P.y += P.vy * dt; P.vy -= 28 * dt;
    if (P.y <= 0) { const hard = P.vy < -6.5; P.y = 0; P.vy = 0; P.onGround = true; P.landT = 0.16; Sfx.land(); emitNoise(P.x, hard ? 3.0 : 2.0, 'step', 0); if (hard) shake = Math.max(shake, 1.5); }
  }
  // ---------- 疲劳：冲刺累积 / 休息不足累积 / 休息充足消退 ----------
  if (P.sprint && Math.abs(P.speedX) > 0.5) S.fatigue = clamp(S.fatigue + dt * 1.6, 0, 100);
  else if (S.rest < LOW_REST) S.fatigue = clamp(S.fatigue + dt * 1.2, 0, 100);
  else if (S.rest > 45 && mv === 0) S.fatigue = Math.max(0, S.fatigue - dt * 1.8);
  else if (S.rest > 60) S.fatigue = Math.max(0, S.fatigue - dt * 0.6);

  // ---------- 玩家噪音等级：蹲伏 1.1m < 慢走 3.0m < 奔跑 5.5m < 枪声 ----------
  let baseNoise = 0.4;
  if (P.useT > 0) baseNoise = 0.5;
  else if (mv !== 0 && P.onGround) baseNoise = P.crouch ? 1.1 : P.sprint ? 5.5 : 3.0;
  else if (!P.onGround) baseNoise = 1.2;
  baseNoise *= v5NoiseMul();   // v5：天赋「轻步潜行」降低移动噪音
  if (P.noiseHold > 0) { P.noiseHold -= dt; P.noiseR = Math.max(baseNoise, P.noiseR); }
  else P.noiseR = lerp(P.noiseR, baseNoise, 1 - Math.pow(0.002, dt));
  P.noiseR = Math.max(baseNoise, P.noiseR > baseNoise + 0.05 ? P.noiseR - dt * 6 : P.noiseR);
  // 脚步声：按噪音半径发出声响（蹲伏半径 1.1m 几乎引不动丧尸；奔跑 5.5m 会惊动附近丧尸）
  if (mv !== 0 && P.onGround && P.noiseR >= 1 && P.useT <= 0) {
    P.stepT -= dt;
    if (P.stepT <= 0) { P.stepT = P.crouch ? 0.44 : P.sprint ? 0.24 : 0.33; emitNoise(P.x, P.noiseR, 'step', 0); if (!P.crouch) Sfx.step(); }
  } else P.stepT = 0.06;

  // ---------- 按键动作 ----------
  if (justPressed.has('KeyR')) startReload();
  if (justPressed.has('KeyQ')) { if (typeof v12CycleMelee === 'function') v12CycleMelee(); else { const nxt = nextUsableWeapon(S.weaponId); equipWeapon(nxt); } }
  if (justPressed.has('KeyX') && typeof v12CycleRanged === 'function') v12CycleRanged(1);   // v12：X 远程循环
  if (justPressed.has('KeyV') && typeof v8ToggleFists === 'function') v8ToggleFists();   // v8：V 键 徒手 ⇄ 武器
  if (!(typeof v9QuickKey === 'function' && v9QuickKey(justPressed))) for (let i = 0; i < SLOTS.length; i++) { if (justPressed.has(SLOT_KEYS[i])) { const id = SLOTS[i]; if (id === S.weaponId) continue; if (S.weapons[id] && S.weapons[id].owned) equipWeapon(id); } }   // v4：14 格快捷栏（1~9、0、-、=、[、]）
  if (justPressed.has('Space')) tryPush();
  if (justPressed.has('KeyF')) { if (LOOTPOP) lootTakeAll(); else tryEat(); }   // v8：搜刮弹窗打开时 F = 一键拾取全部
  if (justPressed.has('KeyG')) tryHeal();
  if (justPressed.has('KeyE')) onInteract();
  if (justPressed.has('KeyT') && DLG) advanceDialog();     // 提前跳过当前剧情对白
  // 按住 E 进入开锁小游戏
  if (promptInfo && promptInfo.hold === 'lock' && keys['KeyE'] && !P.dead && !LOCK && !S.panel) {
    P.holdE += dt; if (P.holdE >= 0.45) { P.holdE = 0; openLock(promptInfo.node); }
  } else P.holdE = 0;

  // ---------- 攻击（左键：近战/全自动按住连发，其它武器点发） ----------
  if (world && S.sceneId !== 'safehouse') { if (w.kind === 'melee' && typeof v7MeleeHold === 'function') v7MeleeHold(dt); else if (mouse.down && (w.kind === 'melee' || w.auto)) tryAttack(); }

  // ---------- 世界 ----------
  if (world) {
    TH.stay += dt;
    addThreat(dt * 0.16 * threatMul() * diff().threat);               // 停留时间缓慢增加威胁
    // 正在响的警铃：周期性脉冲
    let trigAlarm = null; for (const f of world.fixtures) if (f.type === 'alarm' && f.state === 'triggered') { trigAlarm = f; break; }
    if (trigAlarm) {
      TH.alarmPulse -= dt;
      if (TH.alarmPulse <= 0) {
        TH.alarmPulse = 1.5; FX.rings.push({ x: trigAlarm.x, max: 13, t: 0.9, life: 0.9, kind: 'alarm' });
        for (const z of zombies) { if (!z.dead && Math.abs(z.x - trigAlarm.x) < 13 && (z.state === 'patrol' || z.state === 'investigate')) { z.state = 'investigate'; z.targetX = trigAlarm.x; z.timer = 0; z.alerted = true; z.alert = 0.6; } }
        addThreat(2.5 * threatMul()); Sfx.alarm();
      }
    }
    updateHorde(dt);
    if (S.phase !== 'playing') return;
    for (const z of zombies) {
      if (!z.dead) { const _dz = (typeof v14ZombieDt === 'function') ? v14ZombieDt(z, dt) : dt; if (_dz > 0) updateZombie(z, _dz); continue; }   // v10：远景丧尸 AI 降频
      // v4：尸体的物理 —— 中弹/被推的倒飞滑行 + 落地（drawZombie 用 z.deadT / fallDir / kbH 画倒地动画）
      z.deadT = Math.min(9, (z.deadT || 0) + dt);
      if (Math.abs(z.kbv) > 0.1) { z.x = clamp(z.x + z.kbv * dt, 2.3, world.len - 0.9); z.kbv -= sign(z.kbv) * Math.min(Math.abs(z.kbv), 22 * dt); }
      if (z.kbH > 0) { z.kbH -= dt * 2.1; if (z.kbH < 0) z.kbH = 0; }
    }
    if (S.encFight) checkEncFight();   // v4：遭遇战全清后发奖励
    if (S.hp <= 0 || P.dead) { if (!P.dead) die(S.lastDamageSrc); return; }
    // 环境音：附近丧尸的低吼（营造氛围，也让玩家凭声音判断方位）
    P._ambT = (P._ambT || 0) - dt;
    if (P._ambT <= 0) {
      P._ambT = rand(3.2, 6.5);
      const near = zombies.filter(z => !z.dead && Math.abs(z.x - P.x) < 13);
      if (near.length) { const z = pick(near); if (z.state === 'chase' || z.state === 'attack') Sfx.growl(); else Sfx.zombie(); }
    }
    // 低血量心跳
    if (S.hp < maxHp() * 0.28) { P._hb = (P._hb || 0) - dt; if (P._hb <= 0) { P._hb = 1.1; Sfx.heartbeat(); } }
  }
  updateFX(dt);
  // 摄像机（带鼠标前瞻）
  const len = SCENES[S.sceneId].length * PPM;
  const tx = clamp(P.x * PPM - W * 0.42 + (mouse.x - W / 2) * 0.12, 0, Math.max(0, len - W));
  camX = lerp(camX, tx, 1 - Math.pow(0.0008, dt));
  promptInfo = (S.sceneId === 'safehouse') ? computeSafePrompt() : computePrompt();
  // v4：玩家离开容器太远 → 自动收起拾取弹窗（未拾取的战利品仍保存在 pending 里，回来按 E 继续拾取）
  if (LOOTPOP) { const n = world ? world.nodes.find(q => q.id === LOOTPOP.nodeId) : null; if (!n || Math.abs(n.x - P.x) > 2.9) closePop(true); }
}
function equipWeapon(id) {
  if (id === S.weaponId) return;
  if (!weaponUsable(id) && id !== 'fists') { Sfx.deny(); return; }
  const v12prev = S.weaponId;
  S.weaponId = id; P.reloading = false; P.attackCd = Math.max(P.attackCd, 0.15); S.selWeapon = id; Sfx.click();
  if (typeof V12 !== 'undefined') { V12.sw = 0.26; V12.swFrom = v12prev; }
  if (v12prev && v12prev !== 'fists' && WEAPONS[v12prev] && WEAPONS[v12prev].kind === 'melee') S.lastMelee = v12prev;
}
function updateFX(dt) {
  for (const f of FX.floaters) { f.t -= dt; f.y += dt * 0.55; }
  FX.floaters = FX.floaters.filter(f => f.t > 0);
  for (const r of FX.rings) r.t -= dt; FX.rings = FX.rings.filter(r => r.t > 0);
  for (const s of FX.slashes) s.t -= dt; FX.slashes = FX.slashes.filter(s => s.t > 0);
  for (const t of FX.tracers) t.t -= dt; FX.tracers = FX.tracers.filter(t => t.t > 0);
  for (const b of FX.booms) b.t -= dt; FX.booms = FX.booms.filter(b => b.t > 0);
  for (const p of FX.parts) {
    p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= (p.grav || 9) * dt;
    if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
    if (p.smoke) { p.size += dt * 14; p.vx *= 0.96; }
    if (p.y < 0) { if (!p.bounced) { p.bounced = 1; if (p.shell && Sfx.tick) Sfx.tick(); } p.y = 0; p.vy *= -(p.shell ? 0.45 : 0.3); p.vx *= 0.5; if (p.shell && Math.abs(p.vy) < 0.6) p.vy = 0; }
  }
  FX.parts = FX.parts.filter(p => p.t > 0);
  // v4：物理掉落物 —— 抛物线弹出、落地弹跳、摩擦减速；玩家靠近 1.15m 时磁吸飞向玩家并自动拾取
  for (const d of FX.drops) {
    if (d.taken) continue;
    d.t += dt; d.life -= dt; if (d.cool > 0) d.cool -= dt;
    const dxp = P.x - d.x, dyp = 1.0 - d.y;
    if (d.magnet || (d.t > 0.35 && Math.abs(dxp) < 1.15 && !P.dead && !(d.cool > 0))) {
      d.magnet = true; const dist = Math.hypot(dxp, dyp) || 0.01; const sp = 9 + d.t * 6;
      d.x += dxp / dist * sp * dt; d.y += dyp / dist * sp * dt;
      if (dist < 0.28) {
        if (typeof v13PickDrop === 'function') { const r13 = v13PickDrop(d); if (r13 === 'taken') continue; d.magnet = false; d.cool = 2.0; continue; }
        d.taken = true; const g = grantLoot(d.k, d.n); if (g) FX.floaters.push({ x: P.x, y: 2.05, text: '+ ' + g, col: '#c8f0a0', t: 1.0, life: 1.0, size: 14 }); Sfx.pickup();
      }
      continue;
    }
    d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= 18 * dt;
    if (d.y <= 0) { d.y = 0; if (Math.abs(d.vy) > 1.2) { d.vy = -d.vy * 0.42; d.vx *= 0.6; d.spin = rand(-6, 6); } else { d.vy = 0; d.vx *= Math.max(0, 1 - 5 * dt); d.spin = 0; } }
    d.rot = (d.rot || 0) + (d.spin || 0) * dt;
    d.x = clamp(d.x, 1.9, SCENES[S.sceneId].length - 0.8);
    if (d.life <= 0) d.taken = true;
  }
  FX.drops = FX.drops.filter(d => !d.taken);
  for (const d of FX.decals) { if (d.grow !== undefined) d.grow += dt; d.a = Math.max(0.12, d.a - dt * 0.006); }
  if (typeof v14CapFX === 'function') v14CapFX();   // v10：粒子/飘字/血迹/尸体/掉落物上限
}
