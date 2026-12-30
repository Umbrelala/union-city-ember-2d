// =====================================================================================
//  v11 增量层（p15a）：数据 + 逻辑
//   A 前期近战：耐久损耗 0.25~0.5/命中、破损(40%伤害)、低阶维修/简易制作、掉落权重/保底、丧尸近战击杀掉落
//   B 书籍与笔记：5 类书、保底容器、纸张、书桌抄录；耐久 1 位小数 / <30% 提示
//   C 职业 6 个 + 通用天赋 14 个（每个职业 5 个专属、2~3 层带前置）、天赋点节奏、洗点
//   D 阅读逻辑（首次/重复收益、一次性奖励、连续阅读）
//  所有新增字段都挂在 S.v11 / S.flags 上（可缺省），不改动任何既有存档字段含义。
// =====================================================================================

// ------------------------------ 0) 物品 / 武器 / 配方 扩充 ------------------------------
ITEMS.book.kind = 'note';
ITEMS.book.desc = '幸存者笔记：阅读 +经验/休息；首次阅读额外奖励';
ITEMS.book.stack = 3;
ITEMS.paper = { name: '纸张', short: '纸', color: '#d8cfb8', stack: 6, weight: 0.05, kind: 'mat', desc: '安全屋书桌「整理笔记 / 抄录」的基础材料（书桌 / 书架 / 收银台常见）' };
ITEMS.bk_manual = { name: '生存手册', short: '册', color: '#7fc86a', stack: 1, weight: 0.3, kind: 'note', desc: '生存手册：首次阅读解锁制作 / 医疗 / 开锁提示并获一次性奖励；重复阅读给少量经验' };
ITEMS.bk_map = { name: '地图残页', short: '图', color: '#e0c070', stack: 2, weight: 0.1, kind: 'note', desc: '地图残页：首次阅读标记高危险街区线索（尸潮预警提前）；重复阅读给少量经验' };
ITEMS.bk_care = { name: '武器保养手册', short: '养', color: '#9fb4d8', stack: 1, weight: 0.3, kind: 'note', desc: '武器保养手册：阅读提升保养等级（最多 3 层）→ 单次维修上限 +4%/层；重复阅读给少量经验' };
ITEMS.bk_diary = { name: '日记残篇', short: '篇', color: '#c8a8e0', stack: 2, weight: 0.2, kind: 'note', desc: '日记残篇：首次阅读解锁下一段无线电剧情线索；重复阅读给少量经验' };
const V11_BOOK_IDS = ['book', 'bk_manual', 'bk_map', 'bk_care', 'bk_diary'];
for (const k of ['paper'].concat(V11_BOOK_IDS)) { if (!ITEM_ORDER.includes(k)) ITEM_ORDER.push(k); STACK[k] = ITEMS[k].stack; }
for (const k of V11_BOOK_IDS) { if (typeof V7_RARE !== 'undefined') V7_RARE.add(k); }

Object.assign(WEAPONS, {
  stick:   { name: '小木棍', short: '棍', kind: 'melee', dmg: 10, rate: 0.46, range: 1.85, noise: 2, durMax: 24, weight: 0.7, score: 4,  skill: 'melee', knock: 0.85, tier: 'basic', desc: '开局小木棍：轻便顺手，命中只损耗 0.25~0.5 耐久，破损后仍可挥舞（伤害 40%）' },
  cleaver: { name: '菜刀',   short: '菜', kind: 'melee', dmg: 17, rate: 0.42, range: 1.85, noise: 3, durMax: 26, weight: 0.8, score: 10, skill: 'melee', knock: 0.9,  tier: 'basic', desc: '便利店后厨的菜刀：轻快锋利，对血肉很有效；破损后仍可回工作台修复' },
  hatchet: { name: '简易斧', short: '简', kind: 'melee', dmg: 24, rate: 0.60, range: 2.05, noise: 4, durMax: 28, weight: 1.8, score: 14, skill: 'melee', knock: 1.3,  tier: 'basic', desc: '五金店自制的简易斧：廉价、耐用、可用零件 + 木板低成本修复' }
});
WEAPONS.axe.tier = 'heavy'; WEAPONS.sledge.tier = 'heavy';
const V11_ALLW = SLOTS.concat(['stick', 'cleaver', 'hatchet']);
const V11_BASIC_MELEE = ['stick', 'cleaver', 'bat', 'pipe', 'hatchet', 'machete'];
const V11_EXTRA_W = ['stick', 'cleaver', 'hatchet'];
Object.assign(V7_SWING, {
  stick:   { dur: 0.26, arc: 1.85, tip: 52, kind: 'bat',   col: [236, 214, 180], thin: 0.28, chip: '#c9a86a' },
  cleaver: { dur: 0.22, arc: 1.72, tip: 44, kind: 'blade', col: [238, 248, 255], thin: 0.19 },
  hatchet: { dur: 0.30, arc: 1.95, tip: 50, kind: 'axe',   col: [210, 236, 255], thin: 0.30, chip: '#cfe6ff' }
});
RECIPES.push(
  { id: 'mk_stick',   cat: 'gear', name: '近战武器 · 小木棍',   out: 'weapon:stick',   cnt: 1, cost: { wood: 1, cloth: 1 },        wb: 1, craft: 0, desc: '木棍 + 布料缠柄：工作台 Lv.1 零门槛的低阶近战' },
  { id: 'mk_cleaver', cat: 'gear', name: '近战武器 · 菜刀',     out: 'weapon:cleaver', cnt: 1, cost: { parts: 3, metal: 1 },        wb: 1, craft: 0, desc: '零件 + 废铁打磨：轻快锋利的低阶利器' },
  { id: 'mk_hatchet', cat: 'gear', name: '近战武器 · 简易斧',   out: 'weapon:hatchet', cnt: 1, cost: { parts: 4, wood: 1 },         wb: 1, craft: 0, desc: '零件 + 木板：耐用易修，低阶维修首选' }
);
for (const r of RECIPES) if (r.id === 'pipe') r.wb = 1;   // 铁管提前到工作台 Lv.1（前期近战保底）

// ------------------------------ 0.1) 掉落权重调整（前期近战 + 书籍） ------------------------------
(function v11LootTweak() {
  const setW = (arr, k, w, mn, mx) => { let f = arr.find(r => r.k === k); if (f) { f.w = w; if (mn != null) f.min = mn; if (mx != null) f.max = mx; } else arr.push(mn != null ? { k, w, min: mn, max: mx } : { k, w }); };
  // —— 便利店：小木棍 / 铁管 / 菜刀 + 书 ——
  setW(LOOT.market, 'stick', 10, 1, 1); setW(LOOT.market, 'pipe', 6, 1, 1); setW(LOOT.market, 'cleaver', 5, 1, 1);
  setW(LOOT.market, 'book', 13, 1, 1); setW(LOOT.market, 'bk_manual', 3, 1, 1); setW(LOOT.market, 'bk_map', 2, 1, 1); setW(LOOT.market, 'bk_diary', 3, 1, 1); setW(LOOT.market, 'paper', 8, 1, 2);
  // —— 五金店：球棒 / 撬棍 / 铁管 / 简易斧 / 菜刀 ——
  setW(LOOT.hardware, 'bat', 9); setW(LOOT.hardware, 'crowbar', 6, 1, 1); setW(LOOT.hardware, 'pipe', 7, 1, 1); setW(LOOT.hardware, 'hatchet', 8, 1, 1); setW(LOOT.hardware, 'cleaver', 5, 1, 1); setW(LOOT.hardware, 'stick', 5, 1, 1);
  setW(LOOT.hardware, 'book', 11, 1, 1); setW(LOOT.hardware, 'bk_manual', 5, 1, 1); setW(LOOT.hardware, 'bk_care', 6, 1, 1); setW(LOOT.hardware, 'bk_map', 2, 1, 1); setW(LOOT.hardware, 'paper', 7, 1, 2); setW(LOOT.hardware, 'ducttape', 8, 1, 1);
  // —— 警察局 / 医院 / 检查站：书籍权重整体上调 + 新书种类 ——
  setW(LOOT.police, 'book', 12, 1, 1); setW(LOOT.police, 'bk_manual', 4, 1, 1); setW(LOOT.police, 'bk_diary', 5, 1, 1); setW(LOOT.police, 'bk_map', 4, 1, 1); setW(LOOT.police, 'paper', 7, 1, 2); setW(LOOT.police, 'hatchet', 4, 1, 1); setW(LOOT.police, 'bat', 4);
  setW(LOOT.hospital, 'book', 13, 1, 1); setW(LOOT.hospital, 'bk_manual', 6, 1, 1); setW(LOOT.hospital, 'bk_diary', 4, 1, 1); setW(LOOT.hospital, 'bk_map', 3, 1, 1); setW(LOOT.hospital, 'paper', 6, 1, 2); setW(LOOT.hospital, 'cleaver', 4, 1, 1);
  setW(LOOT.checkpoint, 'book', 10, 1, 1); setW(LOOT.checkpoint, 'bk_map', 5, 1, 1); setW(LOOT.checkpoint, 'bk_care', 4, 1, 1); setW(LOOT.checkpoint, 'bk_diary', 4, 1, 1); setW(LOOT.checkpoint, 'paper', 5, 1, 2); setW(LOOT.checkpoint, 'hatchet', 3, 1, 1);
  // 上锁容器
  setW(LOOT_LOCKED.market, 'book', 12, 1, 1); setW(LOOT_LOCKED.market, 'pipe', 6, 1, 1); setW(LOOT_LOCKED.market, 'cleaver', 5, 1, 1); setW(LOOT_LOCKED.market, 'bk_diary', 3, 1, 1); setW(LOOT_LOCKED.market, 'paper', 6, 1, 2);
  setW(LOOT_LOCKED.hardware, 'book', 12, 1, 1); setW(LOOT_LOCKED.hardware, 'bk_care', 6, 1, 1); setW(LOOT_LOCKED.hardware, 'bk_manual', 5, 1, 1); setW(LOOT_LOCKED.hardware, 'hatchet', 6, 1, 1); setW(LOOT_LOCKED.hardware, 'paper', 5, 1, 2);
  setW(LOOT_LOCKED.police, 'book', 11, 1, 1); setW(LOOT_LOCKED.police, 'bk_diary', 5, 1, 1); setW(LOOT_LOCKED.police, 'bk_manual', 4, 1, 1);
  setW(LOOT_LOCKED.hospital, 'book', 12, 1, 1); setW(LOOT_LOCKED.hospital, 'bk_care', 4, 1, 1); setW(LOOT_LOCKED.hospital, 'bk_manual', 5, 1, 1);
  setW(LOOT_LOCKED.checkpoint, 'book', 9, 1, 1); setW(LOOT_LOCKED.checkpoint, 'bk_map', 5, 1, 1); setW(LOOT_LOCKED.checkpoint, 'bk_care', 4, 1, 1);
})();

// ------------------------------ 1) 状态迁移（可缺省字段，不改动旧存档语义） ------------------------------
function v11EnsureState(s) {
  const st = s || (typeof S !== 'undefined' ? S : null); if (!st) return;
  if (!st.weapons) st.weapons = {};
  for (const id in WEAPONS) { if (id === 'fists') continue; if (!st.weapons[id]) st.weapons[id] = newWeaponState(id); }
  if (!st.flags) st.flags = {};
  if (!st.v11 || typeof st.v11 !== 'object') st.v11 = { read: {}, transT: -999, careLv: 0, recent: null };
  if (!st.v11.read) st.v11.read = {};
  if (typeof st.v11.transT !== 'number') st.v11.transT = -999;
  if (typeof st.v11.careLv !== 'number') st.v11.careLv = 0;
  if (!st.v11.saw) st.v11.saw = {};
  if (typeof st.talentPoints !== 'number') st.talentPoints = 0;
  if (!st.talents) st.talents = {};
}
v11EnsureState(S);

const V11 = {
  readT: 0, readId: null, readPct: 0, readMsg: '', lastT: 0, breakT: 0, lowDurT: 0,
  toastKey: '', toastT: 0, spr: {}, lastBookT: 0, ptsFlash: 0
};

// ------------------------------ 2) 数值：职业 / 天赋 表（v11 扩充） ------------------------------
// 职业（6 个）：拾荒者 / 退伍士兵（巡警）/ 工地壮汉 / 急诊护士（外科医生）/ 机修工·工程师 / 街头飞贼·潜行者
CLASSES.push(
  { id: 'engineer', name: '机修工 · 工程师', col: '#d0a050', tag: '维修 · 工程 · 改装', attrs: { int: 2, str: 1 }, skills: { craft: 1 },
    items: [['parts', 6], ['ducttape', 2], ['wood', 2], ['food', 2], ['paper', 2], ['hatchet', 0]],
    perk: '维修 / 制作零件消耗 −10% · 改装更省料 · 设施升级材料 −8% · 开局自带简易斧与大量零件',
    desc: '在倒塌的汽修厂里泡大的手艺人，什么都能修，什么都舍不得扔。', badge: '工' },
  { id: 'rogue', name: '街头飞贼 · 潜行者', col: '#a678e0', tag: '潜行 · 开锁 · 背刺', attrs: { per: 2, luk: 1 }, skills: { lockpick: 1 },
    items: [['pick', 2], ['bandage', 2], ['food', 2], ['cloth', 2], ['paper', 2], ['cleaver', 0]],
    perk: '移动噪音 −15% · 背刺伤害 +10% · 开锁绿区 +10% · 稀有搜刮 +8% · 开局自带菜刀与发卡',
    desc: '联合城的屋檐和消防梯就是她的路，锁头只是稍慢一点的建议。', badge: '贼' }
);
for (const c of CLASSES) { if (!c.badge) c.badge = c.name.slice(0, 1); }
// 新职业的起始武器（items 中带 [武器id, 0] 的条目只在职业套用时发放武器）
function v5ApplyClassForRun() {
  if (!S.cls || !CLASSES.find(c => c.id === S.cls)) S.cls = 'scav';
  if (S.clsApplied) return;
  S.clsApplied = true; v11EnsureState(S);
  const c = CLASSES.find(x => x.id === S.cls);
  for (const k in c.attrs) S.attrs[k] = Math.min(MAX_ATTR, (S.attrs[k] || 0) + c.attrs[k]);
  for (const k in c.skills) S.skills[k] = (S.skills[k] || 0) + c.skills[k];
  for (const it of c.items) { if (WEAPONS[it[0]]) { const st = S.weapons[it[0]]; if (st) { st.owned = true; st.dur = wDurMax(it[0]); } } else if (ITEMS[it[0]] && it[1] > 0) S.bag[it[0]] = (S.bag[it[0]] || 0) + it[1]; }
  // v11：初始天赋点由「首次进入安全屋」统一发放 1 点（v11OnEnterScene），保证 Lv.2 前必有 1 点可点
}

// —— 通用天赋：原 6 个 + 新增 8 个（上限 3 层） ——
(function v11TalentExt() {
  const byId = {}; for (const t of TALENTS) byId[t.id] = t;
  byId.gen_tough.tier = 0; byId.gen_scav.tier = 0; byId.gen_craft.tier = 0; byId.gen_eagle.tier = 0; byId.gen_mettle.tier = 0; byId.gen_quiet.tier = 1;
  // 既有职业天赋补层数
  const tiers = { scav_luck: 0, scav_thrift: 1, scav_lock: 0, scav_ammo: 0, veteran_steady: 0, veteran_gun: 1, veteran_armor: 0, veteran_mag: 0,
    worker_arm: 0, worker_knock: 1, worker_endo: 0, worker_hide: 0, nurse_hands: 0, nurse_anti: 1, nurse_bleed: 0, nurse_diet: 0 };
  for (const id in tiers) if (byId[id]) byId[id].tier = tiers[id];
  const ADD = [
    // —— 通用新增 ——
    { id: 'gen_repair',   tree: 'gen', tier: 0, name: '基础维修', max: 3, desc: '近战耐久损耗 −10%/层 · 维修零件消耗 −8%/层' },
    { id: 'gen_scavenge', tree: 'gen', tier: 0, name: '翻箱倒柜', max: 3, desc: '搜刮书籍/笔记发现率 +10%/层 · 书保底触发更快' },
    { id: 'gen_diet',     tree: 'gen', tier: 0, name: '节食耐渴', max: 3, desc: '饱腹消耗 −8%/层' },
    { id: 'gen_bandage',  tree: 'gen', tier: 1, name: '快速包扎', max: 3, req: ['gen_repair', 1], desc: '医疗引导时间 −10%/层 · 低血红区急救额外 −5%/层' },
    { id: 'gen_ammoget',  tree: 'gen', tier: 0, name: '弹药收集', max: 3, desc: '搜刮弹药概率 +10%/层（每层额外掷一次弹药）' },
    { id: 'gen_night',    tree: 'gen', tier: 1, name: '夜行者 · 警觉', max: 3, req: ['gen_quiet', 1], desc: '夜间视野 +12%/层 · 尸潮预警提前 1.5 秒/层 · 移动噪音 −6%/层' },
    { id: 'gen_read',     tree: 'gen', tier: 0, name: '读书记忆', max: 3, desc: '阅读经验 +15%/层 · 首次阅读额外 +6 经验/层' },
    { id: 'gen_light',    tree: 'gen', tier: 0, name: '轻装上阵', max: 3, desc: '负重上限 +3kg/层 · 移速 +2%/层' },
    // —— 拾荒客 · 生存主义者 追加 ——
    { id: 'scav_pack',    tree: 'cls', cls: 'scav', tier: 1, name: '生存背包', max: 2, req: ['scav_luck', 1], desc: '背包 +2 格/层 · 负重 +2kg/层 · 饱腹消耗 −6%/层' },
    // —— 巡警 / 退伍军人 追加 ——
    { id: 'veteran_warn', tree: 'cls', cls: 'veteran', tier: 1, name: '巡警警觉', max: 2, req: ['veteran_steady', 1], desc: '尸潮预警提前 2 秒/层 · 枪声噪音 −8%/层' },
    // —— 工地壮汉 追加 ——
    { id: 'worker_heavy', tree: 'cls', cls: 'worker', tier: 2, name: '重击专精', max: 2, req: ['worker_knock', 1], desc: '蓄力重击伤害 +10%/层 · 重击体力消耗 −8%/层' },
    // —— 外科医生 / 急救员 追加 ——
    { id: 'nurse_rescue', tree: 'cls', cls: 'nurse', tier: 2, name: '低血自救', max: 2, req: ['nurse_anti', 1], desc: '生命低于 30% 时医疗引导 −15%/层 · 医疗回血 +10%/层' },
    // —— 机修工 · 工程师（5 个） ——
    { id: 'eng_save',    tree: 'cls', cls: 'engineer', tier: 0, name: '省料维修', max: 3, desc: '维修零件消耗 −10%/层 · 制作成功率高 2%/层' },
    { id: 'eng_lock',    tree: 'cls', cls: 'engineer', tier: 0, name: '电子开锁', max: 2, desc: '开锁绿区 +10%/层 · 上锁容器更少损坏工具' },
    { id: 'eng_fac',     tree: 'cls', cls: 'engineer', tier: 1, name: '设施工程', max: 2, req: ['eng_save', 1], desc: '设施升级材料 −8%/层（每项至少 1）' },
    { id: 'eng_mod',     tree: 'cls', cls: 'engineer', tier: 1, name: '枪械改装', max: 2, req: ['eng_save', 1], desc: '枪械改装零件 −10%/层 · 武器保养手册单次维修上限额外 +2%/层' },
    { id: 'eng_salvage', tree: 'cls', cls: 'engineer', tier: 2, name: '拆解返还', max: 2, req: ['eng_mod', 1], desc: '拆解护具零件返还 +20%/层 · 修理护具零件 −10%/层' },
    // —— 街头飞贼 · 潜行者（5 个） ——
    { id: 'rog_quiet',   tree: 'cls', cls: 'rogue', tier: 0, name: '猫步', max: 2, desc: '移动噪音 −10%/层 · 蹲伏移速 +6%/层' },
    { id: 'rog_lock',    tree: 'cls', cls: 'rogue', tier: 0, name: '快手开锁', max: 2, desc: '开锁指针速度 −8%/层 · 开锁绿区 +4%/层' },
    { id: 'rog_back',    tree: 'cls', cls: 'rogue', tier: 1, name: '背刺大师', max: 2, req: ['rog_quiet', 1], desc: '背刺伤害 +15%/层' },
    { id: 'rog_loot',    tree: 'cls', cls: 'rogue', tier: 0, name: '顺手牵羊', max: 2, desc: '稀有搜刮概率 +6%/层 · 书籍笔记发现率 +8%/层' },
    { id: 'rog_agile',   tree: 'cls', cls: 'rogue', tier: 1, name: '灵巧', max: 2, req: ['rog_lock', 1], desc: '近战体力消耗 −10%/层 · 利器伤害 +4%/层' }
  ];
  for (const t of ADD) if (!byId[t.id]) TALENTS.push(t);
})();
TALENTS.forEach((t, i) => { if (t.tier == null) t.tier = 0; if (!t.id) t.id = 't' + i; });
for (const t of TALENTS) { TALENT_BY_ID[t.id] = t; }   // v11：新增天赋同步进查找表（talentState / talentBuy 用）
const V11_TIER_NAME = ['入门', '进阶', '精通'];
function v11ClassDef(id) { return CLASSES.find(c => c.id === id) || CLASSES[0]; }
function v11TalentUnlocked(t) { if (!t.req) return true; return v5T(t.req[0]) >= t.req[1]; }
function v11TalentPointsFor(lv) { if (lv === 2) return 1; if (lv % 5 === 0) return 2; if (lv % 2 === 0) return 1; return 0; }
function v11SpentTalents() { let n = 0; for (const k in (S.talents || {})) n += S.talents[k] || 0; return n; }

// 洗点：首次免费，之后消耗 零件×2 + 笔记(任意书)×1（或 纸张×3）
function v11RespecCost() {
  if (!S.v11) v11EnsureState(S);
  if (!S.flags.v11RespecUsed) return { free: true, items: {} };
  return { free: false, items: { parts: 2, paper: 3 } };
}
function v11Respec() {
  if (v11SpentTalents() <= 0) { Sfx.deny(); showToast('还没有已点天赋，无需洗点', 1.6); return false; }
  const c = v11RespecCost();
  if (!c.free) { for (const k in c.items) if ((S.bag[k] || 0) < c.items[k]) { Sfx.deny(); showToast(`洗点需要 ${Object.keys(c.items).map(q => `${ITEMS[q].name}×${c.items[q]}`).join(' + ')}`, 2.0); return false; } }
  if (!c.free) for (const k in c.items) takeItem(k, c.items[k]);
  const refund = v11SpentTalents();
  S.talents = {}; S.talentPoints = (S.talentPoints || 0) + refund;
  S.hp = Math.min(maxHp(), S.hp);
  if (c.free) S.flags.v11RespecUsed = true;
  V11.ptsFlash = 1.6; Sfx.good && Sfx.good(); saveGame();
  showToast(`洗点完成：返还 ${refund} 点天赋点（${c.free ? '本次免费' : '消耗 ' + Object.keys(c.items).map(q => ITEMS[q].name + '×' + c.items[q]).join(' + ')}）`, 2.6);
  return true;
}
function talentBuy(id) {
  const t = TALENT_BY_ID[id]; const st = talentState(id);
  if (!st.ok) { Sfx.deny(); showToast('无法学习天赋：' + st.reason, 1.8); if (st.reason === '天赋点不足') V11.ptsFlash = 1.2; return false; }
  S.talents[id] = (S.talents[id] || 0) + 1; S.talentPoints -= 1;
  if (id === 'gen_tough' || id === 'worker_hide') S.hp = Math.min(maxHp(), S.hp + 8);
  Sfx.levelup(); saveGame();
  showToast(`天赋提升：${t.name} ${S.talents[id]}/${st.max}（${V11_TIER_NAME[t.tier || 0]}）· 剩余天赋点 ${S.talentPoints}`, 2.2);
  return true;
}

// ------------------------------ 3) 数值接入既有公式（同名覆盖，行为向后兼容） ------------------------------
function wtypeOf(id) { const w = WEAPONS[id]; if (!w || w.kind !== 'melee') return 'none'; return (id === 'axe' || id === 'machete' || id === 'cleaver' || id === 'hatchet') ? 'blade' : 'blunt'; }
function weaponUsable(id) { if (id === 'fists') return true; const st = S.weapons[id]; if (!st || !st.owned) return false; return true; }   // v11：近战破损(耐久 0)仍可使用，伤害 40%
function v11IsBroken(id) { const w = WEAPONS[id], st = S.weapons[id]; return !!(w && w.kind === 'melee' && st && st.owned && st.dur <= 0.0001); }
function v11BrokenMul(id) { return v11IsBroken(id) ? 0.4 : 1; }
function v11DurPct(id) { const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return 1; const mx = wDurMax(id); return mx > 0 ? clamp(st.dur / mx, 0, 1) : 1; }
function speedFactor() {
  const over = Math.max(0, totalWeight() - carryCap());
  return clamp(1 - over * 0.025, 0.5, 1) * (1 - Math.min(0.06, totalWeight() * 0.003)) * (1 - S.fatigue * 0.0008) * (1 - painEff() * 0.0006) * ((typeof v8Buff === 'function' && v8Buff('vigor') > 0) ? 1.08 : 1) * (1 + v5T('gen_light') * 0.02);
}
function v11HungerMul() { return clamp(1 - v5T('gen_diet') * 0.08 - v5T('scav_pack') * 0.06 - (S.cls === 'scav' ? 0.0 : 0), 0.45, 1); }
function v11NoiseMul() { return clamp(1 - v5T('gen_night') * 0.06 - v5T('veteran_warn') * 0.08, 0.5, 1); }
function v5UseTimeMul(id) {
  let m = 1; const it = ITEMS[id];
  if (it && (it.kind === 'med' || id === 'vitamins')) {
    if (S.cls === 'nurse') m -= 0.30; m -= v5T('nurse_hands') * 0.08; m -= v5T('gen_bandage') * 0.10;
    if (S.hp < maxHp() * 0.3) m -= v5T('nurse_rescue') * 0.15 + v5T('gen_bandage') * 0.05;
  }
  return Math.max(0.40, m);
}
function v5NoiseMul() { return clamp(1 - v5T('gen_quiet') * 0.12 - v5T('gen_night') * 0.06 - (S.cls === 'rogue' ? 0.15 : 0) - v5T('rog_quiet') * 0.10, 0.3, 1); }
function v5BackstabMul() { return 1 + v5T('gen_quiet') * 0.12 + (S.cls === 'rogue' ? 0.10 : 0) + v5T('rog_back') * 0.15; }
function v5LockGreenBonus() { return (S.cls === 'scav' ? -0.03 : 0) - v5T('scav_lock') * 0.03 - v5T('eng_lock') * 0.04 - v5T('rog_lock') * 0.02; }
function v5MeleeStamMul(id) {
  const wt = wtypeOf(id); let m = 1; if (S.cls === 'worker') m -= 0.15; if (wt === 'blade') m -= 0.10; if (wt === 'blunt' && S.cls === 'worker') m -= 0.10;
  m -= v5T('worker_endo') * 0.08 + v5T('rog_agile') * 0.10; if (S.cls === 'rogue' && wt === 'blade') m -= 0.08;
  return Math.max(0.45, m);
}
function v5HealBonus(id) { return id === 'bandage' ? (S.cls === 'nurse' ? 3 : 0) + v5T('nurse_bleed') * 3 + v5T('nurse_rescue') * 2 : 0; }
function carryCap() { return 22 + S.attrs.str * 3 + v5T('gen_tough') * 2 + v5T('gen_light') * 3 + v5T('scav_pack') * 2 + (S.cls === 'worker' ? 3 : 0); }
function damageMul(wid) {
  const w = WEAPONS[wid]; const st = S.weapons[wid];
  const qm = 1 + (st && wid !== 'fists' ? (st.lv - 1) * 0.08 + (st.affix === 'sharp' ? 0.12 : 0) : 0);
  const pain = 1 - painEff() * 0.0012 * (1 - v5T('gen_mettle') * 0.15);
  if (w.kind === 'melee') { const blade = wtypeOf(wid) === 'blade' ? 1 + v5T('rog_agile') * 0.04 : 1; return (1 + S.attrs.str * 0.12 + skillLv('melee') * 0.12 + v5T('worker_arm') * 0.08) * pain * qm * blade * ((typeof v8Buff === 'function' && v8Buff('vigor') > 0) ? 1.10 : 1); }
  const gunBonus = (S.cls === 'veteran' ? 0.10 : 0) + v5T('veteran_gun') * 0.05;
  if (w.skill === 'pistol') return (1 + skillLv('pistol') * 0.08) * qm * (1 + gunBonus);
  if (w.skill === 'rifle') return (1 + skillLv('rifle') * 0.10) * qm * (1 + gunBonus);
  if (w.skill === 'shotgun') return (1 + skillLv('shotgun') * 0.10) * qm * (1 + gunBonus);
  return qm;
}
function lockParams(node) {
  const tool = bestLockTool(node.lock); const L = node.lock; const eff = skillLv('lockpick') + tool.skillBonus;
  let green = clamp((0.34 - 0.045 * (L - 1)) * (1 + 0.6 * Math.max(0, eff - L)) + S.attrs.int * 0.012 + skillLv('lockpick') * 0.015, 0.07, 0.5) * tool.greenMul;
  green *= 1 + (S.cls === 'scav' ? 0.12 : 0) + v5T('scav_lock') * 0.12 + v5T('eng_lock') * 0.10 + v5T('rog_lock') * 0.04 + (S.cls === 'rogue' ? 0.10 : 0);
  let speed = (0.72 + 0.22 * (L - 1)) * (1 - 0.035 * Math.max(0, eff - L)) * tool.speedMul;
  speed *= 1 - v5T('rog_lock') * 0.08;
  const need = [0, 2, 3, 3, 4, 5][L];
  return { tool, L, eff, green: Math.min(0.60, green), speed, need };
}
// 制作：成功率 + 工程师/手册加成（材料池由 v10 v15PoolTick 负责：背包 + 储物箱）
function craftInfo(r) {
  const wb = facLv('workbench'), sk = skillLv('craft') + (skillLv('craft') >= 6 ? 1 : 0);   // v13：制作 Lv.6 里程碑「高级配方·改装」判定视为 +1 级
  const out = { ok: true, reasons: [], chance: 0, wbOk: wb >= r.wb, skOk: sk >= r.craft, miss: {} };
  if (r.maxCount && (S.packExt || 0) >= r.maxCount) out.reasons.push(`已达上限（${r.maxCount} 次）`);
  if (r.needBp && !((S.bag[r.needBp] || 0) > 0 || (S.stash[r.needBp] || 0) > 0)) out.reasons.push(`需要图纸「${ITEMS[r.needBp].name}」`);
  if (!out.wbOk) out.reasons.push(`工作台需 Lv.${r.wb}（当前 Lv.${wb}）`);
  if (!out.skOk) out.reasons.push(`制作技能需 Lv.${r.craft}（当前 Lv.${sk}）`);
  for (const k in r.cost) { const need = r.cost[k] - (S.bag[k] || 0); if (need > 0) out.miss[k] = need; }
  if (Object.keys(out.miss).length) out.reasons.push('材料不足：' + Object.keys(out.miss).map(k => `${ITEMS[k].name}×${out.miss[k]}`).join('、'));
  if (r.out && ITEMS[r.out] && bagCanTake(r.out, r.cnt) < r.cnt) out.reasons.push('背包空间不足');
  out.ok = out.reasons.length === 0;
  const over = sk - r.craft;
  out.chance = clamp(0.80 + Math.max(0, over) * 0.06 + Math.max(0, wb - r.wb) * 0.04 + (S.attrs.int - 5) * 0.012 + (S.cls === 'scav' ? 0.05 : 0) + (S.cls === 'engineer' ? 0.05 : 0) + v5T('gen_craft') * 0.04 + v5T('scav_thrift') * 0.03 + v5T('eng_save') * 0.02 + ((S.v11 && S.v11.manual) ? 0.03 : 0) + (typeof v13CraftChanceBonus === 'function' ? v13CraftChanceBonus() : 0), 0.45, 0.98);
  return out;
}

// ------------------------------ 4) 近战耐久 / 破损 / 维修（v11-A） ------------------------------
const V11_WEAR = { normal: 0.30, step1: 0.28, step2: 0.44, heavy: 0.62 };
function v11WearMul(id) {
  let m = 1 - Math.min(0.35, skillLv('melee') * 0.035) - v5T('gen_repair') * 0.10 - (S.cls === 'engineer' ? 0.10 : 0);
  return clamp(m, 0.30, 1);
}
// 每次命中扣耐久：普通命中 0.25~0.5（3 段/重击另算），返回本次损耗
function v11MeleeWear(id, step, heavy) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st || w.kind !== 'melee') return 0;
  const base = heavy === true || heavy === 'heavy' ? V11_WEAR.heavy : heavy === 2 || step === 2 ? V11_WEAR.step2 : heavy === 1 || step === 1 ? V11_WEAR.step1 : V11_WEAR.normal;
  const tierMul = w.tier === 'heavy' ? 1.25 : 1.0;
  // 重击：分段 + 蓄力；基础维修/工程师/近战熟练降低
  let loss = base * tierMul * v11WearMul(id);
  loss = Math.round(loss * 100) / 100;
  st.dur = Math.max(0, Math.round((st.dur - loss) * 100) / 100);
  if (st.dur > 0) st.brokenFlag = false;
  return loss;
}
// 耐久归零：不消失、不自动换武器 → 进入「破损」状态（伤害 40%，仍可维修/分解）
function v11WeaponBroken(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st || w.kind !== 'melee') return false;
  if (st.dur > 0.0001) { st.brokenFlag = false; return false; }
  if (st.brokenFlag) return false;
  st.brokenFlag = true; V11.breakT = 3.0; V11.toastKey = 'break'; V11.toastT = 3.4;
  if (Sfx.breakW) Sfx.breakW();
  showToast(`「${w.name}」已破损！伤害降为 40%，仍可挥舞——回安全屋工作台用 零件 + 布料/胶带 低成本修复`, 3.2);
  return true;
}
// 单次维修可恢复量：工作台等级上限 + 武器保养手册（+4%/层）+ 工程师「枪械改装」（+2%/层）
function v11RestoreAmt(id) {
  const w = WEAPONS[id]; const mx = wDurMax(id);
  const care = Math.min(3, (S.v11 && S.v11.careLv) || 0) * 0.04 + v5T('eng_mod') * 0.02 + (skillLv('craft') >= 10 ? 0.03 : 0);
  return Math.max(1, Math.ceil(mx * Math.min(1, repairCapFrac() * (skillLv('craft') >= 10 ? 1.10 : 1) + care)));
}
function v11RepairCost(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st || !st.owned || w.kind !== 'melee') return null;
  const mx = wDurMax(id); const miss = Math.round((mx - st.dur) * 100) / 100;
  if (miss <= 0) return { parts: 0, cloth: 0, tape: 0, restore: 0, mx, miss: 0, broken: false };
  const restore = Math.min(miss, v11RestoreAmt(id));
  const mul = repairCostMul() * (1 - v5T('gen_repair') * 0.08) * (1 - v5T('eng_save') * 0.10) * (S.cls === 'engineer' ? 0.90 : 1) * (typeof v13RepairCostMul === 'function' ? v13RepairCostMul() : 1);
  const rate = w.tier === 'heavy' ? 0.22 : 0.14;
  const parts = Math.max(1, Math.ceil(restore * rate * clamp(mul, 0.25, 2)));
  const broken = st.dur <= 0.0001; let cloth = 0, tape = 0;
  if (broken) { if (v11CountMat('ducttape') > 0) tape = 1; else cloth = 1; }
  return { parts, cloth, tape, restore, mx, miss, broken };
}
function v11CountMat(k) { return (S.bag[k] || 0) + (S.sceneId === 'safehouse' ? (S.stash[k] || 0) : 0); }
function v11SpendMat(k, n) {
  const b = Math.min(S.bag[k] || 0, n); if (b > 0) takeItem(k, b);
  const left = n - b; if (left > 0 && S.sceneId === 'safehouse') { const s = Math.min(S.stash[k] || 0, left); if (s > 0) takeFromStash(k, s); }
}
function doRepairWeapon(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st || !st.owned) return;
  const mx = w.kind === 'melee' ? wDurMax(id) : 100; if (st.dur >= mx && !st.jammed) return;
  if (w.kind !== 'melee') {   // 枪械沿用原逻辑：零件维修
    const cost = repairCostWeapon(id); if (v11CountMat('parts') < cost) { Sfx.deny(); showToast(`零件不足（需要 ${cost}，有 ${v11CountMat('parts')}）`, 1.8); return; }
    v11SpendMat('parts', cost); const before = st.dur; st.dur = Math.min(mx, st.dur + Math.max(1, Math.ceil(mx * repairCapFrac()))); st.jammed = false;
    Sfx.craft(); if (S.sceneId === 'safehouse') saveGame();
    showToast(`维修完成：${w.name} 耐久 +${nf1(st.dur - before)} → ${nf1(st.dur)}/${mx}（单次上限 ${Math.round(repairCapFrac() * 100)}%）`, 2.4);
    return;
  }
  // v11：近战低阶维修 —— 工作台 Lv.1 即可修全部基础近战；破损需额外 胶带×1（没有则 布料×1）
  const c = v11RepairCost(id);
  const lack = [];
  if (v11CountMat('parts') < c.parts) lack.push(`零件×${c.parts}（有 ${v11CountMat('parts')}）`);
  if (c.cloth && v11CountMat('cloth') < c.cloth) lack.push(`布料×${c.cloth}`);
  if (c.tape && v11CountMat('ducttape') < c.tape) lack.push(`胶带×${c.tape}`);
  if (lack.length) { Sfx.deny(); showToast(`维修材料不足：需要 ${lack.join('、')}`, 2.2); return; }
  v11SpendMat('parts', c.parts); if (c.cloth) v11SpendMat('cloth', c.cloth); if (c.tape) v11SpendMat('ducttape', c.tape);
  const before = st.dur; st.dur = Math.min(mx, Math.round((st.dur + c.restore) * 100) / 100); if (st.dur > 0) st.brokenFlag = false;
  Sfx.craft(); if (S.sceneId === 'safehouse') saveGame();
  showToast(`维修完成：${w.name} 耐久 +${nf1(st.dur - before)} → ${nf1(st.dur)}/${mx}（${c.broken ? '破损修复 · ' : ''}零件×${c.parts}${c.cloth ? ' 布料×' + c.cloth : ''}${c.tape ? ' 胶带×' + c.tape : ''}）`, 2.6);
}
function repairCostWeapon(id) {
  const w = WEAPONS[id], st = S.weapons[id]; const mx = w.kind === 'melee' ? wDurMax(id) : 100; const miss = mx - st.dur; if (miss <= 0) return 0;
  if (w.kind === 'melee') { const c = v11RepairCost(id); return c ? c.parts : 0; }
  const restore = Math.min(miss, Math.max(1, Math.ceil(mx * repairCapFrac())));
  return Math.max(1, Math.ceil(restore * 0.12 * (1 + (1 - st.dur / mx) * 0.5) * (1 - Math.min(0.3, skillLv('craft') * 0.05)) * repairCostMul() * (typeof v13RepairCostMul === 'function' ? v13RepairCostMul() : 1)));
}

// ------------------------------ 5) 掉落保底 + 丧尸近战击杀掉落（v11-A/B） ------------------------------
function v11RollBook(kind, locked) {
  const pool = [];
  const add = (k, w) => pool.push({ k, w });
  if (kind === 'desk' || kind === 'counter' || kind === 'shelf') { add('book', 32); add('bk_manual', 16); add('bk_map', 12); add('bk_diary', 16); add('bk_care', 10); }
  else if (kind === 'medcab') { add('book', 26); add('bk_manual', 28); add('bk_diary', 14); add('bk_care', 12); add('bk_map', 8); }
  else if (kind === 'locker' || kind === 'safe' || kind === 'vault' || kind === 'armory' || kind === 'shutter' || kind === 'ammo' || kind === 'toolbox' || kind === 'cooler') { add('book', 28); add('bk_map', 16); add('bk_care', 18); add('bk_manual', 14); add('bk_diary', 16); }
  else { add('book', 34); add('bk_manual', 16); add('bk_map', 14); add('bk_diary', 16); add('bk_care', 12); }
  if (locked) { add('bk_care', 8); add('bk_map', 8); add('bk_manual', 6); }
  return weightedPick(pool).k;
}
// p8 lootContainer 钩子：每个危险街区保底书籍容器（首搜优先出 1 本；重复刷递减但不为零）
function v11LootGuarantee(n, entries, keys, instant, lockedBonus) {
  const sc = S.sceneId; const def = SCENES[sc]; const dg = def ? def.danger || 0 : 0; if (dg <= 0) return;
  v11EnsureState(S);
  const visit = S.visits[sc] || 0;
  if (!S.flags.v11Pity) S.flags.v11Pity = {};
  let st = S.flags.v11Pity[sc]; if (!st || st.v !== visit) st = S.flags.v11Pity[sc] = { v: visit, n: 0, got: 0 };
  st.n++;
  const hasBook = entries.some(e => ITEMS[e.k] && ITEMS[e.k].kind === 'note');
  const firstVisit = visit <= 1;
  const bonus = v5T('gen_scavenge') * 0.10 + v5T('scav_luck') * 0.05 + v5T('rog_loot') * 0.08 + ((S.v11 && S.v11.manual) ? 0.05 : 0);
  // 纸张：桌面 / 货架 / 收银台常见
  if ((n.kind === 'desk' || n.kind === 'counter' || n.kind === 'shelf') && entries.length <= 2 && Math.random() < 0.4) pushEntry(entries, { k: 'paper', n: randInt(1, 2) });
  if (hasBook) { st.got++; } else {
    // 首搜：第一只容器概率最高；同一次探索最多保底 1 本（got===0 才有硬保底）
    const chance = (st.got > 0 ? 0.10 : st.n <= 1 ? (firstVisit ? 0.88 : 0.50) : (firstVisit ? 0.55 : 0.20)) + bonus;
    const force = st.got === 0 && st.n >= 3;
    if (force || Math.random() < chance) {
      const bk = v11RollBook(n.kind, lockedBonus === 2 || !!lockedBonus);
      pushEntry(entries, { k: bk, n: 1 }); keys.add(bk); st.got++;
    }
  }
  // 弹药收集：每层额外掷一次弹药
  const am = v5T('gen_ammoget');
  if (am > 0 && (S.bag.ammo9 || 0) >= 0) {
    for (let i = 0; i < am; i++) if (Math.random() < 0.30) { const r = weightedPick([{ k: 'ammo9', w: 40, min: 2, max: 4 }, { k: 'ammo12', w: 16, min: 1, max: 3 }, { k: 'ammo357', w: 14, min: 1, max: 3 }, { k: 'ammo556', w: 10, min: 1, max: 3 }, { k: 'bolt', w: 10, min: 2, max: 4 }]); pushEntry(entries, { k: r.k, n: randInt(r.min, r.max) }); keys.add(r.k); break; }
  }
}
// 丧尸近战击杀：小概率掉「破损武器 / 零件 / 布料」（自给循环）
function v11OnZombieDeath(z, kind) {
  const kd = String(kind || '');
  if (kd === 'gun' || kd === 'silent' || kd === 'head') { if (kd !== 'head') return; }
  if (!z || z.type === 'special') return;
  const dg = (SCENES[S.sceneId] && SCENES[S.sceneId].danger) || 1;
  const meleeKill = kd === 'melee' || kd === 'backstab' || kd === 'head' || kd === '';
  if (!meleeKill) return;
  const ch = (z.type === 'brute' ? 0.30 : 0.16) * clamp(diff().loot, 0.8, 1.2);
  if (Math.random() < ch) {
    const r = weightedPick([{ k: 'parts', w: 34 }, { k: 'cloth', w: 28 }, { k: 'ducttape', w: dg >= 2 ? 10 : 4 }, { k: 'paper', w: 14 }, { k: 'book', w: 8 }, { k: 'bk_diary', w: 3 }, { k: 'bk_map', w: 2 }]);
    if (r.k === 'book' || r.k === 'bk_diary' || r.k === 'bk_map') { grantLoot(r.k, 1); }
    else if (typeof spawnDrop === 'function') { spawnDrop(r.k, r.k === 'parts' ? randInt(1, 2) : 1, z.x + rand(-0.4, 0.4)); }
    else grantLoot(r.k, 1);
  }
  if (Math.random() < 0.08 + (dg >= 2 ? 0.04 : 0)) {   // 破损武器：随机前期近战，耐久 12%~35%
    const wid = pick(V11_BASIC_MELEE); const st = S.weapons[wid]; if (st) {
      if (!st.owned) { const g = grantWeapon(wid, 0); if (g) showToast(`丧尸掉落了「${WEAPONS[wid].name}」…`, 1.6); }
      const cur = S.weapons[wid]; cur.dur = Math.max(1, Math.round(wDurMax(wid) * rand(0.12, 0.35) * 10) / 10);
      if (typeof spawnDrop === 'function') spawnDrop('parts', 1, z.x + rand(-0.4, 0.4));
      showToast(`从丧尸尸体上捡到破损的「${WEAPONS[wid].name}」（耐久 ${nf1(cur.dur)}/${wDurMax(wid)}）——可回工作台修`, 2.4);
    }
  }
}

// ------------------------------ 6) 书籍与阅读（v11-B/D） ------------------------------
const V11_BOOKS = {
  book:      { id: 'book',      name: '幸存者笔记', title: '幸存者笔记', kindName: '幸存者笔记', color: '#7fb4d8', xp: 30, rest: 6, minutes: 2, repeatXp: 8, repeatRest: 3, role: '经验 / 休息',
    src: '便利店收银台 · 书桌 / 书架 · 警局办公桌 · 丧尸背包 · 任务奖励 · 书桌抄录', firstText: '首次阅读：额外 +20 经验，休息 +8（理清求生思路）' },
  bk_manual: { id: 'bk_manual', name: '生存手册',   title: '生存手册 · 急救与制作', kindName: '生存手册', color: '#7fc86a', xp: 24, rest: 2, minutes: 3, repeatXp: 10, repeatRest: 0, role: '解锁 / 强化制作 · 医疗 · 开锁提示',
    src: '五金店 / 医院医疗柜 · 警局办公桌 · 上锁容器 · 任务奖励', firstText: '首次阅读：永久 制作成功率 +3% · 解锁提示「省料切口 / 止血按压 / 锁芯复位」，并获赠 胶带×1、绷带×1' },
  bk_map:    { id: 'bk_map',    name: '地图残页',   title: '地图残页 · 高危街区', kindName: '地图残页', color: '#e0c070', xp: 18, rest: 2, minutes: 2, repeatXp: 8, repeatRest: 0, role: '标记高危险街区线索',
    src: '警察局 / 检查站办公桌与铁柜 · 上锁容器 · 丧尸背包', firstText: '首次阅读：标记高危险街区线索（尸潮 / 特殊感染者出没点），尸潮预警提前，并获赠 零件×2' },
  bk_care:   { id: 'bk_care',   name: '武器保养手册', title: '武器保养手册', kindName: '武器保养手册', color: '#9fb4d8', xp: 20, rest: 2, minutes: 3, repeatXp: 10, repeatRest: 0, role: '维修 / 改装加成',
    src: '五金店工具柜 · 检查站补给箱 · 上锁容器', firstText: '阅读即提升保养等级（最多 3 层）：单次维修上限 +4%/层；读满后再读只给经验' },
  bk_diary:  { id: 'bk_diary',  name: '日记残篇',   title: '日记残篇 · 无线电线索', kindName: '日记残篇', color: '#c8a8e0', xp: 26, rest: 3, minutes: 2, repeatXp: 9, repeatRest: 0, role: '剧情无线电线索',
    src: '警局 / 医院 / 检查站办公桌 · 丧尸背包 · 任务奖励', firstText: '首次阅读：解锁下一段尚未收听的无线电剧情线索，并额外 +10 经验' }
};
function v11BookCount(id) { return (S.bag[id] || 0) + (S.stash[id] || 0); }
function v11CareLv() { return Math.min(3, (S.v11 && S.v11.careLv) || 0); }
function v11ReadOnce(id, quiet) {
  const B = V11_BOOKS[id]; if (!B) return null;
  let src = (S.bag[id] || 0) > 0 ? 'bag' : (S.stash[id] || 0) > 0 ? 'stash' : null;
  if (!src) return null;
  v11EnsureState(S);
  if (src === 'bag') takeItem(id, 1); else takeFromStash(id, 1);
  const first = !S.v11.read[id]; const readMul = 1 + v5T('gen_read') * 0.15;
  let xp = 0, fx = [];
  if (first) {
    xp = Math.round((B.xp + Math.round(({ book: 20, bk_manual: 0, bk_map: 0, bk_care: 0, bk_diary: 10 }[id] || 0) + v5T('gen_read') * 6) * (1 + S.attrs.int * 0.03) * readMul));
  } else {
    xp = Math.round(B.repeatXp * (1 + S.attrs.int * 0.015) * readMul);
  }
  S.rest = clamp(S.rest + (first ? B.rest + (id === 'book' ? 2 : 0) : B.repeatRest), 0, 100);
  S.playTime += (B.minutes || 2) * 60;
  if (typeof v9SetSrc === 'function') v9SetSrc('misc');
  addXP(xp); fx.push(`经验 +${xp}`);
  if (first) {
    S.v11.read[id] = true;
    if (id === 'bk_manual') { S.v11.manual = true; const g1 = addItem('ducttape', 1), g2 = addItem('bandage', 1); fx.push('制作成功率 +3%（永久）', '解锁提示：省料切口 / 止血按压 / 锁芯复位', (g1 ? '胶带×1' : ''), (g2 ? '绷带×1' : '')); }
    else if (id === 'bk_map') { S.v11.mapMark = true; const g = addItem('parts', 2); fx.push('标记高危街区线索（尸潮预警提前）', g ? '零件×2' : ''); }
    else if (id === 'bk_care') { S.v11.careLv = Math.min(3, v11CareLv() + 1); fx.push(`保养等级 ${S.v11.careLv}/3`, `单次维修上限 +${S.v11.careLv * 4}%`); }
    else if (id === 'bk_diary') { let un = null; if (typeof STORIES !== 'undefined' && typeof unlockStory === 'function') { const next = STORIES.find(s => !hasStory(s.id)); if (next) { unlockStory(next.id); un = next.title; } } fx.push(un ? `解锁无线电线索《${un}》` : '线索与现有档案已核对（无新档案）'); }
    else fx.push('首次阅读奖励');
  } else if (id === 'bk_care' && v11CareLv() < 3) { S.v11.careLv = Math.min(3, v11CareLv() + 1); fx.push(`保养等级 ${S.v11.careLv}/3`); }
  S.v11.recent = { id, xp, first, t: gameT };
  return { id, xp, first, src, fx: fx.filter(Boolean) };
}
// 覆盖 v7 readBook(bookId)：支持 5 类书 + 短暂阅读进度/翻书反馈
function readBook(bookId) {
  const id = (bookId && V11_BOOKS[bookId]) ? bookId : (V11.readId && V11_BOOKS[V11.readId] && (S.bag[V11.readId] || 0) + (S.stash[V11.readId] || 0) > 0 ? V11.readId : 'book');
  if (v11BookCount(id) <= 0) { Sfx.deny(); showToast(`没有「${V11_BOOKS[id].name}」可读——搜刮书桌 / 书架 / 收银台，或在书桌用纸张抄录`, 2.0); return false; }
  const r = v11ReadOnce(id); if (!r) return false;
  V11.readT = 1.15; V11.readId = id; V11.readPct = 0; V11.readMsg = `翻完${V11_BOOKS[id].name}：${r.fx.join('，')}`;
  V11.lastBookT = gameT;
  if (Sfx.tick) Sfx.tick(); setTimeout(() => { try { Sfx.tick && Sfx.tick(); Sfx.good && Sfx.good(); } catch (e) { } }, 180);
  if (S.sceneId === 'safehouse') saveGame();
  showToast(`翻完${V11_BOOKS[id].name}：${r.fx.join('，')}（耗时 ${V11_BOOKS[id].minutes || 2} 分钟）`, 2.6);
  return true;
}
// 连续阅读到无书（背包 + 仓库）
function readAllBooks() {
  v11EnsureState(S); let n = 0, xpAll = 0; const names = {};
  for (let guard = 0; guard < 40; guard++) {
    let pickId = null;
    for (const id of V11_BOOK_IDS) if (v11BookCount(id) > 0) { pickId = id; break; }
    if (!pickId) break;
    const r = v11ReadOnce(pickId, true); if (!r) break;
    n++; xpAll += r.xp; names[r.id] = (names[r.id] || 0) + 1;
  }
  if (!n) { Sfx.deny(); showToast('没有可阅读的书籍 / 笔记（背包与储物箱都是空的）', 1.8); return 0; }
  V11.readT = Math.min(2.4, 0.9 + n * 0.28); V11.readId = 'book'; V11.readPct = 0;
  V11.readMsg = `连续阅读 ${n} 本：经验 +${xpAll}（${Object.keys(names).map(k => V11_BOOKS[k].name + '×' + names[k]).join(' ')}）`;
  V11.lastBookT = gameT;
  if (Sfx.good) Sfx.good(); if (S.sceneId === 'safehouse') saveGame();
  showToast(V11.readMsg + ' · 已读到无书', 2.8);
  return n;
}
// 安全屋书桌：整理笔记 / 抄录（消耗 纸张×2 + 游戏时间 90 秒 → 低阶笔记 幸存者笔记×1；每经过 90 秒游戏时间可再抄录）
function v11Transcribe() {
  if (S.sceneId !== 'safehouse') { Sfx.deny(); showToast('整理笔记只能在安全屋书桌 / 阅读台进行', 1.8); return false; }
  v11EnsureState(S);
  if ((S.bag.paper || 0) < 2) { Sfx.deny(); showToast(`纸张不足（需要 2，有 ${S.bag.paper || 0}）——搜刮书桌 / 书架 / 收银台`, 2.0); return false; }
  const cd = 90; const last = S.v11.transT; const el = S.playTime - last;
  if (last > 0 && el < cd) { Sfx.deny(); showToast(`刚整理过笔记：再活动 ${Math.ceil(cd - el)} 秒（游戏时间）就能再抄录一本`, 1.8); return false; }
  if (bagCanTake('book', 1) < 1) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格），先腾出格子`, 1.8); return false; }
  takeItem('paper', 2); addItem('book', 1); S.rest = clamp(S.rest + 4, 0, 100); S.playTime += cd; S.v11.transT = S.playTime;
  V11.readT = 1.0; V11.readId = 'book'; V11.readPct = 0; V11.readMsg = '整理笔记完成：幸存者笔记 ×1（纸张×2 · 耗时 1.5 分钟）';
  Sfx.craft && Sfx.craft(); saveGame();
  showToast('整理笔记完成：幸存者笔记 ×1（消耗 纸张×2 · 90 秒游戏时间）', 2.4);
  return true;
}

// ------------------------------ 7) addXP 覆盖（v11 天赋点节奏 + 提示） ------------------------------
function addXP(n, src) {
  n = Math.max(0, Math.round(n));
  const s = src || V9_XP_SRC || 'misc'; V9_XP_SRC = 'misc';
  S.xp += n;
  if (n > 0) { V9.gain += n; V9.gainT = 1.0; V9.xpFlash = 1; v9XpFloater(n, s); }
  let leveled = false, guard = 0;
  while (S.xp >= xpNext() && guard++ < 50) {
    S.xp -= xpNext(); S.level += 1; S.attrPoints += 1;
    const sp = Math.floor(10 * (1 + S.attrs.int * 0.1));
    S.skillPoints += sp; leveled = true;
    let tp = 0;
    tp = v11TalentPointsFor(S.level);
    if (tp > 0) { S.talentPoints = (S.talentPoints || 0) + tp; V11.ptsFlash = 1.6; FX.floaters.push({ x: P.x, y: 2.72, text: `天赋点 +${tp}`, col: '#ffd66a', t: 1.35, life: 1.35, size: 17 }); }
    S.hp = Math.min(maxHp(), S.hp + maxHp() * 0.35);
    S.stamina = Math.min(stamMax(), S.stamina + stamMax() * 0.5);
    V9.banner = { t: 0, dur: 1.1, hold: 3.2, lv: S.level, ap: 1, sp, tp };
    V9.dot = 1e9; V9.dotLv = S.level; V9.xpFlash = 1;
    if (Sfx.v9Level) Sfx.v9Level(); else Sfx.levelup && Sfx.levelup();
    FX.floaters.push({ x: P.x, y: 2.5, text: 'LEVEL UP!', col: '#ffe27a', t: 1.3, life: 1.3, size: 24 });
  }
  if (typeof checkStories === 'function') checkStories();
  return leveled;
}

// ------------------------------ 8) 动作路由（面板按钮） ------------------------------
function v11OnAction(id, p) {
  if (id === 'v11_read1') { readBook(p); return true; }
  if (id === 'v11_readall') { readAllBooks(); return true; }
  if (id === 'v11_transcribe') { v11Transcribe(); return true; }
  if (id === 'v11_respec') { v11Respec(); return true; }
  if (id === 'v11_selbook') { if (V11_BOOKS[p]) { V11.sel = p; Sfx.click && Sfx.click(); } return true; }
  return false;
}

// ------------------------------ 9) 进入场景钩子：首次进安全屋 +1 天赋点；补齐武器状态 ------------------------------
function v11OnEnterScene(id) {
  v11EnsureState(S);
  if (id === 'safehouse' && S.phase === 'playing') {
    if (!S.flags.v11FirstSafe) {
      S.flags.v11FirstSafe = true; const before = S.talentPoints || 0; S.talentPoints = Math.max(before, 1); V11.ptsFlash = 1.8;   // 初始创建/首次进安全屋保底 1 点（不叠加重复发放）
      showToast('首次回到安全屋：天赋点 +1（按 Y 打开天赋树；升级还会继续获得天赋点）', 3.0);
    }
    if (!S.flags.v11ReadHint && v11BookCount('book') + v11BookCount('bk_manual') + v11BookCount('bk_map') + v11BookCount('bk_care') + v11BookCount('bk_diary') > 0) {
      S.flags.v11ReadHint = true; showToast('背包里有书 / 笔记：按 C →「阅读」可一键阅读 1 本或连续读到无书；书桌还能用纸张抄录', 3.0);
    }
    if (!S.flags.v11SpaceHint && S.talentPoints > 0 && v11SpentTalents() === 0) { S.flags.v11SpaceHint = true; showToast('有可用天赋点：按 Y 或 C →「天赋」查看 6 大职业天赋树（首次洗点免费）', 2.8); }
  }
}