// =====================================================================================
//  v8 增量层（p12a）：数据 + 核心逻辑
//   · 新食材 / 菜肴（带 Buff）· 简易灶台 · 防具拆解表
//   · 负重系统（硬上限：背包重量 ≤ 负重上限；力量 / 天赋「强健体魄」同步加负重 + 加背包格）
//   · 土气 / 昼夜时钟（S.clock / S.weather / S.wxT / S.buffs / S.stove，旧存档缺省自动补全）
//   · Buff：暖身 / 精力 / 愈合 / 铁壁
//   · 沿用原有 S.bag / S.stash / S.pending / FX.drops 数据结构，不改任何旧数值公式（只在原函数外层乘系数）
// =====================================================================================

var V8_MENU = null, V8_HOV = null;   // 背包右键菜单 / 悬停行（p12b 使用）

// ------------------------------ 1) 新物品（食材 + 菜肴） ------------------------------
const V8_NEW_ITEMS = {
  noodle:      { name: '挂面',     short: '面', color: '#e8d8a0', stack: 4, weight: 0.30, kind: 'food', desc: '食材（生）：直接吃 饱腹 +8；在厨房煮成「热汤面」' },
  meat:        { name: '生肉',     short: '肉', color: '#d87878', stack: 4, weight: 0.40, kind: 'food', desc: '食材（生）：直接吃 饱腹 +6，50% 食物中毒；厨房可烤成「炙烤肉排」' },
  egg:         { name: '鸡蛋',     short: '蛋', color: '#f0e6d0', stack: 4, weight: 0.10, kind: 'food', desc: '食材：直接吃 饱腹 +5；可用于「蔬菜浓汤 / 幸存者大餐」' },
  veg:         { name: '土豆蔬菜', short: '菜', color: '#8fc870', stack: 4, weight: 0.25, kind: 'food', desc: '食材：直接吃 饱腹 +8；可用于「热汤面 / 蔬菜浓汤 / 罐头炖菜」' },
  dish_noodle: { name: '热汤面',   short: '汤面', color: '#ffc86a', stack: 2, weight: 0.50, kind: 'food', desc: '饱腹 +60；【暖身】2 分钟：饱腹消耗 −35%、休息消耗 −30%' },
  dish_roast:  { name: '炙烤肉排', short: '肉排', color: '#d88a4a', stack: 2, weight: 0.50, kind: 'food', desc: '饱腹 +55、生命 +10；【精力】100 秒：移速 +8%、近战伤害 +10%' },
  dish_soup:   { name: '蔬菜浓汤', short: '浓汤', color: '#9fd87a', stack: 2, weight: 0.50, kind: 'food', desc: '饱腹 +45、感染 −8；【愈合】80 秒：每 2 秒回复 3 生命' },
  dish_stew:   { name: '罐头炖菜', short: '炖菜', color: '#e0a05a', stack: 2, weight: 0.60, kind: 'food', desc: '饱腹 +75；【铁壁】90 秒：受到的伤害 −15%' },
  dish_feast:  { name: '幸存者大餐', short: '大餐', color: '#ffd66a', stack: 1, weight: 0.60, kind: 'food', desc: '饱腹回满、生命 +20、体力回满、休息 +10；【暖身+精力】2 分钟' }
};
Object.assign(ITEMS, V8_NEW_ITEMS);
for (const k in V8_NEW_ITEMS) { ITEM_ORDER.push(k); STACK[k] = V8_NEW_ITEMS[k].stack; }
// 使用引导时间（与旧表同单位：秒）
Object.assign(USE_TIME, { noodle: 0.8, meat: 0.9, egg: 0.6, veg: 0.7, dish_noodle: 1.0, dish_roast: 1.0, dish_soup: 1.0, dish_stew: 1.1, dish_feast: 1.2 });

// 食材 / 菜肴进街区掉落表（只追加，不动旧行；危险越高越容易出好食材）
(function v8AddFoodLoot() {
  const add = (tbl, k, w, mn, mx) => { if (tbl && !tbl.some(r => r.k === k)) tbl.push({ k, w, min: mn, max: mx }); };
  add(LOOT.market, 'noodle', 11, 1, 2); add(LOOT.market, 'veg', 11, 1, 2); add(LOOT.market, 'egg', 9, 1, 2); add(LOOT.market, 'meat', 5, 1, 1);
  add(LOOT.hardware, 'noodle', 6, 1, 1); add(LOOT.hardware, 'veg', 6, 1, 1); add(LOOT.hardware, 'meat', 5, 1, 1);
  add(LOOT.police, 'egg', 5, 1, 2); add(LOOT.police, 'meat', 5, 1, 1); add(LOOT.police, 'noodle', 4, 1, 1);
  add(LOOT.hospital, 'veg', 6, 1, 2); add(LOOT.hospital, 'egg', 6, 1, 2); add(LOOT.hospital, 'noodle', 5, 1, 1);
  add(LOOT.checkpoint, 'meat', 7, 1, 2); add(LOOT.checkpoint, 'noodle', 6, 1, 2); add(LOOT.checkpoint, 'egg', 5, 1, 2); add(LOOT.checkpoint, 'veg', 5, 1, 2);
  for (const k of ['market_in', 'hardware_in', 'police_in', 'hospital_in', 'checkpoint_in']) {
    const t = LOOT[k]; if (!t) continue;
    add(t, 'noodle', 9, 1, 2); add(t, 'veg', 9, 1, 2); add(t, 'egg', 7, 1, 2); add(t, 'meat', 5, 1, 1);
  }
})();

// ------------------------------ 2) Buff 定义 ------------------------------
const V8_BUFFS = {
  warm:    { name: '暖身', ch: '暖', col: '#ffb060', desc: '饱腹消耗 −35% · 休息消耗 −30%' },
  vigor:   { name: '精力', ch: '劲', col: '#7fe0a0', desc: '移速 +8% · 近战伤害 +10%' },
  regen:   { name: '愈合', ch: '愈', col: '#ff8a8a', desc: '每 2 秒回复 3 生命' },
  fortify: { name: '铁壁', ch: '壁', col: '#8fc8ff', desc: '受到的伤害 −15%' }
};
const V8_DISH_BUFF = {
  dish_noodle: { txt: '【暖身】饱腹消耗 −35%、休息消耗 −30%', buffs: [['warm', 120]] },
  dish_roast:  { txt: '【精力】移速 +8%、近战伤害 +10%', buffs: [['vigor', 100]] },
  dish_soup:   { txt: '【愈合】每 2 秒回复 3 生命', buffs: [['regen', 80]] },
  dish_stew:   { txt: '【铁壁】受到的伤害 −15%', buffs: [['fortify', 90]] },
  dish_feast:  { txt: '【暖身 + 精力】双 Buff 2 分钟', buffs: [['warm', 120], ['vigor', 120]] }
};
function v8Buffs() { if (!S.buffs || typeof S.buffs !== 'object' || Array.isArray(S.buffs)) S.buffs = {}; return S.buffs; }
function v8Buff(id) { return (S.buffs && S.buffs[id]) > 0 ? S.buffs[id] : 0; }
function v8BuffDur(sec) { return Math.round(sec * (1 + 0.12 * (facLv('kitchen') - 1))); }   // 厨房等级越高，Buff 越久（Lv1→5：1.0→1.48）
function v8AddBuff(id, sec) { const b = v8Buffs(); b[id] = Math.max(b[id] || 0, Math.round(sec)); }
function v8ClearBuffs() { S.buffs = {}; }

// ------------------------------ 3) 负重系统（硬上限） + 力量/天赋同步加格 ------------------------------
// 背包格数：护具容量 + 背包扩容×4 + 力量×1 格 + 天赋「强健体魄」×1 格 + 职业（工地壮汉 +2 格）
// 仅按“格子”算还能放几个（旧逻辑，改名保留）
function v8SlotsCanTake(id, n) {
  const cap = STACK[id]; const cur = S.bag[id] || 0;
  const usedByItem = cur > 0 ? Math.ceil(cur / cap) : 0;
  const room = bagCap() - (bagUsed() - usedByItem);
  return Math.min(n, Math.max(0, room * cap - cur));
}
// 仅按“负重”算还能拿几个
function v8WeightCanTake(id, n) {
  const wEach = ITEMS[id] ? (ITEMS[id].weight || 0) : 0;
  if (wEach <= 0) return n;
  const free = Math.max(0, carryCap() - bagWeight());
  return Math.max(0, Math.floor((free + 1e-6) / wEach));
}
// 综合（格子 + 负重）还能拿几个
function bagCanTake(id, n) { if (!ITEMS[id]) return 0; return Math.min(n, v8SlotsCanTake(id, n), v8WeightCanTake(id, n)); }
function addItem(id, n) {
  if (!n || n <= 0 || !ITEMS[id]) return 0;
  const slotCap = v8SlotsCanTake(id, n), weightCap = v8WeightCanTake(id, n);
  const take = Math.min(n, slotCap, weightCap);
  if (take > 0) { S.bag[id] = (S.bag[id] || 0) + take; questPush('collect:' + id, take); }
  if (take < n) {
    if (weightCap < slotCap) showToast(`负重已满（${nf1(bagWeight())}/${nf1(carryCap())} kg）：${ITEMS[id].name} 有 ${n - take} 个拿不动——加力量/点「强健体魄」提负重，或回仓库卸货`, 2.8);
    else showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${ITEMS[id].name} 有 ${n - take} 个带不走`, 2.6);
  }
  return take;
}

// ------------------------------ 4) 天气 / 昼夜时钟 ------------------------------
const V8_WX = {
  clear: { name: '晴',   ch: '晴', vis: 1.00, noise: 1.00, threat: 1.00, col: '#ffe0a0', tip: '能见度好，无额外影响' },
  ember: { name: '余烬', ch: '烬', vis: 0.96, noise: 1.00, threat: 1.02, col: '#ff9a4a', tip: '余烬飘散：威胁积累 +2%' },
  ash:   { name: '落灰', ch: '灰', vis: 0.90, noise: 1.00, threat: 1.00, col: '#c8b8a8', tip: '落灰弥漫：丧尸视野 −10%' },
  rain:  { name: '冷雨', ch: '雨', vis: 0.92, noise: 0.85, threat: 0.92, col: '#8fc0e8', tip: '冷雨：噪音传播 −15%，威胁积累 −8%' },
  fog:   { name: '毒雾', ch: '雾', vis: 0.74, noise: 0.95, threat: 0.95, col: '#9fd8c0', tip: '毒雾：丧尸视野 −26%，威胁积累 −5%' },
  storm: { name: '暴雨', ch: '暴', vis: 0.86, noise: 0.68, threat: 0.88, col: '#a0c8ff', tip: '暴雨：噪音传播 −32%，威胁积累 −12%' }
};
const V8_WX_BY_DANGER = {
  0: [['clear', 46], ['ember', 18], ['ash', 14], ['rain', 14], ['fog', 4], ['storm', 4]],
  1: [['clear', 28], ['ember', 22], ['ash', 18], ['rain', 16], ['fog', 8], ['storm', 8]],
  2: [['clear', 22], ['ember', 20], ['ash', 18], ['rain', 18], ['fog', 11], ['storm', 11]],
  3: [['clear', 18], ['ember', 16], ['ash', 16], ['rain', 20], ['fog', 15], ['storm', 15]],
  4: [['clear', 14], ['ember', 12], ['ash', 14], ['rain', 20], ['fog', 20], ['storm', 20]],
  5: [['clear', 10], ['ember', 12], ['ash', 14], ['rain', 18], ['fog', 20], ['storm', 26]]
};
function v8Weather() { return V8_WX[S.weather] ? S.weather : ((SCENES[S.sceneId] && SCENES[S.sceneId].weather) || 'clear'); }
function v8Wx() { return V8_WX[v8Weather()] || V8_WX.clear; }
function v8WxNoiseMul() { return v8Wx().noise; }
function v8WxVisionMul() { return v8Wx().vis; }
function v8WxThreatMul() { return v8Wx().threat; }
// 昼夜：0:00~5:00 夜晚 / 5:00~7:00 黎明 / 7:00~17:30 白天 / 17:30~19:30 黄昏 / 19:30~24:00 夜晚
function v8DayPhase() {
  const m = (((S.clock || 0) % 1440) + 1440) % 1440;
  if (m >= 300 && m < 420) return { id: 'dawn', name: '黎明', night: 0.35 };
  if (m >= 420 && m < 1050) return { id: 'day', name: '白天', night: 0 };
  if (m >= 1050 && m < 1170) return { id: 'dusk', name: '黄昏', night: 0.4 };
  return { id: 'night', name: '夜晚', night: 1 };
}
const V8_CLOCK_RATE = { day: 1.8, dawn: 1.4, dusk: 1.4, night: 1.1 };   // 游戏分钟 / 现实秒（白天流速快，夜晚更漫长）
function v8ClockRate() { return V8_CLOCK_RATE[v8DayPhase().id] || 1.5; }
function v8ClockText() { const m = Math.floor((((S.clock || 0) % 1440) + 1440) % 1440); const h = Math.floor(m / 60), mm = m % 60; return `${h < 10 ? '0' : ''}${h}:${mm < 10 ? '0' : ''}${mm}`; }
function v8AddClock(mins) {
  if (!mins) return;
  S.clock = (S.clock || 0) + mins;
  if (S.clock >= 1440) { S.clock -= 1440; S.day += 1; showToast(`午夜过去 —— 第 ${S.day} 天，丧尸在黑暗里更躁动了`, 2.6); }
}
function v8NightThreatMul() { return 1 + 0.12 * v8DayPhase().night; }
function v8RerollWeather(silent) {
  const sc = SCENES[S.sceneId]; const dg = sc && sc.danger ? sc.danger : 0;
  const tbl = V8_WX_BY_DANGER[dg] || V8_WX_BY_DANGER[1];
  const wp = weightedPick(tbl.map(r => ({ k: r[0], w: r[1] }))); const nx = wp && V8_WX[wp.k] ? wp.k : 'clear';
  S.weather = nx; S.wxT = rand(150, 270);
  if (!silent) { showToast(`天气变化：${V8_WX[nx].name} —— ${V8_WX[nx].tip}`, 2.8); if (Sfx.click) Sfx.click(); }
  return nx;
}
// 每帧驱动：Buff 计时 / 愈合回血 / 时钟流速 / 天气轮换（只在探索中推进；面板/开锁/死亡暂停）
function v8WorldTick(dt) {
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return;
  // ---- Buff 计时 ----
  const b = v8Buffs();
  for (const id in b) {
    if (!(b[id] > 0)) { delete b[id]; continue; }
    b[id] -= dt;
    if (b[id] <= 0) { delete b[id]; showToast(`「${(V8_BUFFS[id] || { name: id }).name}」效果结束了`, 1.6); }
  }
  if (v8Buff('regen') > 0 && S.hp > 0 && S.hp < maxHp()) {
    P._regenT = (P._regenT || 0) + dt;
    if (P._regenT >= 2) { P._regenT -= 2; S.hp = Math.min(maxHp(), S.hp + 3); FX.floaters.push({ x: P.x, y: 2.02, text: '+3', col: '#9fe8a0', t: 0.7, life: 0.7, size: 13 }); }
  } else P._regenT = 0;
  // ---- 时钟 / 天气 ----
  if (typeof S.clock !== 'number') S.clock = 9 * 60;
  if (typeof S.wxT !== 'number') S.wxT = 200;
  S.clock += v8ClockRate() * dt;
  if (S.clock >= 1440) { S.clock -= 1440; S.day += 1; showToast(`午夜过去 —— 第 ${S.day} 天，丧尸在黑暗里更躁动了`, 2.6); }
  S.wxT -= dt;
  if (S.wxT <= 0) v8RerollWeather(false);
}

// ------------------------------ 5) 食物 / 菜肴效果（覆盖 applyItem）+ 智能进食顺序 ------------------------------
function v8ApplyDish(id, consume) {
  const mh = maxHp(); const fx = [];
  if (id === 'noodle') { S.hunger = clamp(S.hunger + 8, 0, 100); fx.push('饱腹 +8'); Sfx.eat(); }
  else if (id === 'egg') { S.hunger = clamp(S.hunger + 5, 0, 100); fx.push('饱腹 +5'); Sfx.eat(); }
  else if (id === 'veg') { S.hunger = clamp(S.hunger + 8, 0, 100); fx.push('饱腹 +8'); Sfx.eat(); }
  else if (id === 'meat') { S.hunger = clamp(S.hunger + 6, 0, 100); fx.push('饱腹 +6'); if (Math.random() < 0.5) { S.nausea = 26; fx.push('食物中毒！'); poisonWarn(); } Sfx.eat(); }
  else {
    const db = V8_DISH_BUFF[id];
    if (id === 'dish_noodle') { S.hunger = clamp(S.hunger + 60, 0, 100); fx.push('饱腹 +60'); }
    else if (id === 'dish_roast') { S.hunger = clamp(S.hunger + 55, 0, 100); S.hp = Math.min(mh, S.hp + 10); fx.push('饱腹 +55', '生命 +10'); }
    else if (id === 'dish_soup') { S.hunger = clamp(S.hunger + 45, 0, 100); S.infection = Math.max(0, S.infection - 8); fx.push('饱腹 +45', '感染 −8'); }
    else if (id === 'dish_stew') { S.hunger = clamp(S.hunger + 75, 0, 100); fx.push('饱腹 +75'); }
    else if (id === 'dish_feast') { S.hunger = 100; S.hp = Math.min(mh, S.hp + 20); S.stamina = stamMax(); S.rest = clamp(S.rest + 10, 0, 100); P.stamDelay = 0; fx.push('饱腹回满', '生命 +20', '体力回满'); }
    if (db) for (const row of db.buffs) { const sec = v8BuffDur(row[1]); v8AddBuff(row[0], sec); fx.push(`【${V8_BUFFS[row[0]].name}】${sec}s`); }
    Sfx.eat();
  }
  if (consume) takeItem(id, 1);
  if (fx.length) {
    showToast(`${ITEMS[id].name}：${fx.join('，')}`, 2.6);
    FX.floaters.push({ x: P.x, y: 1.95, text: fx[0], col: '#9fe8a0', t: 1.0, life: 1.0, size: 16 });
    FX.rings.push({ x: P.x, max: 1.6, t: 0.35, life: 0.35, kind: 'heal' });
  }
  return fx;
}
// F 键智能进食：优先热乎的菜肴（带 Buff）→ 安全熟食 → 净水 → 罐头 → 食材
function tryEat() {
  if (P.dead || S.phase !== 'playing' || S.panel || LOCK || P.useT > 0) return;
  if (LOOTPOP) { lootTakeAll(); return; }
  if (v8Buff('warm') > 0 && (S.bag.cooked || 0) > 0) { startUse('cooked'); return; }
  if (S.hunger >= 98) { showToast('现在不饿（饱腹 ' + Math.round(S.hunger) + '）', 1.4); return; }
  const order = ['dish_feast', 'dish_stew', 'dish_noodle', 'dish_roast', 'dish_soup', 'cooked', 'cleanwater', 'food', 'energybar', 'noodle', 'egg', 'veg', 'rawfood', 'dirtywater', 'meat'];
  let id = null;
  for (const k of order) if ((S.bag[k] || 0) > 0) { id = k; break; }
  if (!id) { showToast('背包里没有能吃的东西（搜刮便利店 / 回安全屋厨房做菜）', 1.8); Sfx.deny(); return; }
  startUse(id);
}

// ------------------------------ 6) 简易灶台 + 烹饪配方 ------------------------------
const V8_STOVE_COST = { parts: 5, wood: 3, cloth: 2 };
function v8StoveInfo() {
  const atSafe = S.sceneId === 'safehouse';
  const miss = {}; for (const k in V8_STOVE_COST) { const d = V8_STOVE_COST[k] - (S.bag[k] || 0); if (d > 0) miss[k] = d; }
  const built = !!S.stove;
  return { cost: V8_STOVE_COST, atSafe, miss, built, ok: !built && atSafe && !Object.keys(miss).length, wbOk: atSafe && facLv('workbench') >= 1 };
}
function v8BuildStove() {
  const info = v8StoveInfo();
  if (info.built) return false;
  if (!info.atSafe) { Sfx.deny(); showToast('只能在安全屋厨房里搭灶台（现场工作台搭不了）', 2.0); return false; }
  if (!info.wbOk) { Sfx.deny(); showToast('需要安全屋工作台 Lv.1 才能搭灶台', 1.8); return false; }
  if (Object.keys(info.miss).length) { Sfx.deny(); showToast('材料不足：还缺 ' + Object.keys(info.miss).map(k => `${ITEMS[k].name}×${info.miss[k]}`).join('、'), 2.2); return false; }
  for (const k in V8_STOVE_COST) takeItem(k, V8_STOVE_COST[k]);
  S.stove = true; Sfx.craft(); saveGame();
  showToast('简易灶台搭好了！在「工坊 → 制作 → 烹饪」里用食材做菜——每道菜都带 Buff 效果', 3.0);
  return true;
}
// 菜肴配方：in 食材 + fuel 木板燃料；kitchen = 净水厨房等级门槛
const V8_COOK_RECIPES = [
  { id: 'c_noodle', out: 'dish_noodle', in: { noodle: 2, veg: 1 }, fuel: { wood: 1 }, kitchen: 1, name: '热汤面',   desc: '饱腹 +60 · 【暖身】2 分钟' },
  { id: 'c_roast',  out: 'dish_roast',  in: { meat: 2 }, fuel: { wood: 1 }, kitchen: 1, name: '炙烤肉排', desc: '饱腹 +55 · 生命 +10 · 【精力】100 秒' },
  { id: 'c_soup',   out: 'dish_soup',   in: { veg: 2, egg: 1 }, fuel: { wood: 1 }, kitchen: 2, name: '蔬菜浓汤', desc: '饱腹 +45 · 感染 −8 · 【愈合】80 秒' },
  { id: 'c_stew',   out: 'dish_stew',   in: { meat: 1, veg: 1, food: 1 }, fuel: { wood: 1 }, kitchen: 3, name: '罐头炖菜', desc: '饱腹 +75 · 【铁壁】90 秒' },
  { id: 'c_feast',  out: 'dish_feast',  in: { meat: 1, egg: 2, veg: 2, noodle: 1 }, fuel: { wood: 2 }, kitchen: 4, name: '幸存者大餐', desc: '饱腹回满 · 生命 +20 · 体力回满 · 【暖身+精力】2 分钟' }
];
function v8CookReason(r) {
  if (S.sceneId !== 'safehouse') return '只能在安全屋厨房做菜';
  if (!S.stove) return '还没灶台（先打造简易灶台）';
  const kl = facLv('kitchen');
  if (kl < r.kitchen) return `净水厨房需 Lv.${r.kitchen}`;
  const needAll = Object.assign({}, r.in, r.fuel); const miss = Object.keys(needAll).filter(k => (S.bag[k] || 0) < needAll[k]);
  if (miss.length) return '缺 ' + miss.map(k => `${ITEMS[k].name}×${needAll[k] - (S.bag[k] || 0)}`).join(' ');
  if (bagCanTake(r.out, 1) <= 0) return '背包满了 / 负重不足';
  return '';
}
function v8Cook(id) {
  const r = V8_COOK_RECIPES.find(x => x.id === id); if (!r) return false;
  const why = v8CookReason(r);
  if (why) { Sfx.deny(); showToast('无法做菜：' + why, 2.2); return false; }
  const needAll = Object.assign({}, r.in, r.fuel);
  for (const k in needAll) takeItem(k, needAll[k]);
  const got = addItem(r.out, 1);
  Sfx.craft(); saveGame();
  const db = V8_DISH_BUFF[r.out];
  showToast(`出锅：${ITEMS[r.out].name} ×${got} · ${db ? db.txt + '（' + v8BuffDur(db.buffs[0][1]) + ' 秒）' : ''}`, 2.8);
  return true;
}

// ------------------------------ 7) 防具拆解（备用护具 → 材料） ------------------------------
const V8_SALVAGE = {
  cap: { cloth: 1 }, hardhat: { parts: 1, cloth: 1 }, riot_helm: { parts: 2, metal: 1 },
  jacket: { cloth: 2 }, leather: { cloth: 2, ducttape: 1 }, scrapplate: { parts: 2, cloth: 1 }, kevlar: { cloth: 3, ducttape: 2 }, riot_vest: { metal: 2, cloth: 3, ducttape: 2 },
  jeans: { cloth: 2 }, workpants: { cloth: 2, parts: 1 }, riot_legs: { cloth: 2, metal: 1, ducttape: 1 },
  satchel: { cloth: 2 }, schoolbag: { cloth: 3 }, hiking: { cloth: 3, parts: 1 }, milpack: { cloth: 3, parts: 2, ducttape: 1 }
};
function v8SalvageYields(inst) {
  const d = ARMOR_DEFS[inst.def]; const y = Object.assign({}, V8_SALVAGE[inst.def] || { cloth: 1 });
  if (inst.affix && !d.fixedAffix) y.parts = (y.parts || 0) + 1;    // 带随机词缀的护具多拆 1 零件
  return y;
}
function v8SalvageArmor(idx) {
  const bag = v7ArmorBag(); const inst = bag[idx]; if (!inst || !ARMOR_DEFS[inst.def]) return false;
  const y = v8SalvageYields(inst); const gotTxt = []; let any = false;
  for (const k in y) { const can = bagCanTake(k, y[k]); if (can > 0) { const g = addItem(k, can); if (g > 0) { any = true; gotTxt.push(`${ITEMS[k].name}×${g}`); } } }
  if (!any) { Sfx.deny(); showToast('背包已满或负重不足，拆下来的材料拿不走——先腾出空间', 2.0); return false; }
  bag.splice(idx, 1);
  Sfx.craft(); showToast(`拆解「${ARMOR_DEFS[inst.def].name}」→ ${gotTxt.join('、')}`, 2.2);
  if (S.sceneId === 'safehouse') saveGame();
  return true;
}

// ------------------------------ 8) 徒手攻击切换（V 键 / 装备护具页按钮） ------------------------------
function v8ToggleFists() { if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false; return v8ToggleFistsRaw(); }
function v8ToggleFistsRaw() {
  if (S.weaponId === 'fists') {
    const back = (S.lastWeapon && S.lastWeapon !== 'fists' && S.weapons[S.lastWeapon] && S.weapons[S.lastWeapon].owned) ? S.lastWeapon : nextUsableWeapon('fists');
    if (back && back !== 'fists' && weaponUsable(back)) { equipWeapon(back); S.lastWeapon = back; showToast(`收起拳头，换回「${WEAPONS[back].name}」`, 1.4); return true; }
    Sfx.deny(); showToast('没有可换回的武器——先搜一把', 1.5); return false;
  }
  S.lastWeapon = S.weaponId;
  S.weaponId = 'fists'; P.reloading = false; P.attackCd = Math.max(P.attackCd, 0.15);
  Sfx.click(); showToast('收起武器 · 赤手空拳（近战不耗耐久、体力消耗极低；再按 V 换回武器）', 2.2);
  return true;
}

// ------------------------------ 9) 路障搭建二次确认 ------------------------------
let V8_CONFIRM = null;     // { key, f, born }
function fixturePrompt(f) {
  if (f.type === 'barricade') {
    if (f.state === 'open') {
      const hasW = (S.bag.wood || 0) >= 1;
      if (V8_CONFIRM && V8_CONFIRM.key === f.key) return { text: `再按 E 确认搭建路障（消耗木板×1 · 当前 ${S.bag.wood || 0}）`, fixture: f, act: 'fixture' };
      return { text: hasW ? `E 搭建路障（消耗木板×1，当前 ${S.bag.wood || 0}）· 需确认` : `搭建路障需要 木板×1（当前 ${S.bag.wood || 0}）`, fixture: f, act: hasW ? 'fixture' : 'none' };
    }
    if (f.state === 'blocking') return { text: `路障已设置（耐久 ${Math.max(0, Math.round(f.hp))}%）—— 丧尸会被挡住并撞坏它，还能遮挡视线`, act: 'none' };
    return null;
  }
  return v8OldFixturePrompt(f);
}
// 非路障部分沿用旧版 fixturePrompt 逻辑（逐条照抄 p4 原版，避免递归调用）
function v8OldFixturePrompt(f) {
  switch (f.type) {
    case 'barrel': return f.gone ? null : { text: '爆炸桶：用远程武器射击引爆（尸群克星，但巨响会引来更多）', act: 'none' };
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
function v8DoBuildBarricade(f) {
  V8_CONFIRM = null;
  if (!f || f.state !== 'open') return false;
  if ((S.bag.wood || 0) < 1) { Sfx.deny(); showToast('没有木板：搜刮能捡到，安全屋工作台也能用零件制作「路障木板」', 2.4); return false; }
  takeItem('wood', 1); f.state = 'blocking'; f.hp = 100; addUsed(f.key); emitNoise(P.x, 3.5, 'work', 0); Sfx.craft();
  showToast('路障已设置：能挡住丧尸，被撞击会逐渐破损；还能挡住丧尸的视线', 2.2);
  return true;
}
function v8FixtureGate(f) {
  if (!f || f.type !== 'barricade' || f.state !== 'open') return false;
  if ((S.bag.wood || 0) < 1) { Sfx.deny(); showToast('没有木板：搜刮能捡到，安全屋工作台也能用零件制作「路障木板」', 2.4); return true; }
  if (V8_CONFIRM && V8_CONFIRM.key === f.key) { v8DoBuildBarricade(f); return true; }
  V8_CONFIRM = { key: f.key, f, born: gameT }; Sfx.click();
  showToast('搭建路障会消耗 木板×1 并发出噪音——再按一次 E 或点击「确认搭建」', 2.4);
  return true;
}

// ------------------------------ 10) 钩子函数（由 p3/p4/p7/p8/p9/p10a/p11c 原函数在对应位置调用） ------------------------------
function v8AfterSleep(before) {
  if (S.phase !== 'playing' && S.phase !== 'dead') return;
  S.clock = 7 * 60 + 5;                                           // 睡醒 = 次日清晨 07:05
  S.weather = pick(['clear', 'clear', 'clear', 'ember', 'ash', 'rain']); S.wxT = rand(200, 320);
  v8ClearBuffs(); V8_CONFIRM = null; V8_MENU = null;
}
