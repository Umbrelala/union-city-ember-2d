// ============================================================================
//  v5 扩写（一）：职业 / 天赋 / 等级解锁 / 室内子场景 / 街区随机事件 / 街区流浪商人 / 真实感音效
//  说明：本文件在 p7 / p8 之后加载，同名 function 声明会覆盖旧实现（后声明生效）。
// ============================================================================

// ---------- 街区等级解锁表 ----------
const V5_UNLOCK_LV = { market: 1, hardware: 1, police: 2, hospital: 4, checkpoint: 6 };
const V5_REC_SCORE = { hardware: 20, police: 70, hospital: 120, checkpoint: 170 };
SCENES.market.unlockText = '随时可进入';
SCENES.hardware.unlockText = '开局即开放 · 幸存者 Lv.1（推荐装备评分 20）';
SCENES.police.unlockText = '幸存者等级 Lv.2 解锁（推荐装备评分 70）· 无线电「失踪者报案」';
SCENES.hospital.unlockText = '幸存者等级 Lv.4 解锁（推荐装备评分 120）· 需要剧情推进与更好的防护';
SCENES.checkpoint.unlockText = '幸存者等级 Lv.6 解锁（推荐装备评分 170）· 终局区域';

// ---------- 职业（开局选择，不同属性 / 起始物资 / 被动 / 职业天赋树） ----------
const CLASSES = [
  { id: 'scav', name: '拾荒者', col: '#d9b24a', tag: '搜刮 · 制作', attrs: { per: 1, int: 1, luk: 1 }, skills: { survival: 1 },
    items: [['bandage', 2], ['parts', 4], ['food', 2], ['pick', 1], ['cloth', 2]],
    perk: '搜刮产出 +15% · 制作成功率 +5% · 背包里多带一份开锁发卡',
    desc: '在废墟里摸爬滚打的老手，知道哪里藏着好东西。' },
  { id: 'veteran', name: '退伍士兵', col: '#7fae5a', tag: '枪械 · 爆头', attrs: { str: 1, per: 2 }, skills: { pistol: 1, rifle: 1 },
    items: [['ammo9', 18], ['medkit', 1], ['food', 2], ['energybar', 1]],
    perk: '枪械伤害 +10% · 爆头暴击率 +6% · 开局自带 18 发 9mm',
    desc: '从联合城外围防线退下来的老兵，枪法还没生疏。' },
  { id: 'worker', name: '工地壮汉', col: '#e0903a', tag: '近战 · 钝器', attrs: { str: 2, con: 1 }, skills: { melee: 1 },
    items: [['food', 2], ['wood', 2], ['parts', 4], ['crowbar', 1]],
    perk: '生命 +10 · 体力 +10 · 钝器击退 +25% · 近战体力消耗 −15%',
    desc: '扛着钢管能砸穿卷帘门的汉子，讲究一个力大砖飞。' },
  { id: 'nurse', name: '急诊护士', col: '#6fc0d8', tag: '医疗 · 生存', attrs: { int: 2, per: 1 }, skills: { survival: 1 },
    items: [['bandage', 3], ['disinf', 2], ['medkit', 1], ['cleanwater', 2]],
    perk: '医疗物品使用时间 −30% · 感染增长 −25% · 开局自带急救包与消毒剂',
    desc: '见过太多被咬伤的人，知道怎样把命从感染手里抢回来。' }
];

// ---------- 天赋树（通用 6 个 + 每个职业 4 个；每 5 级 +2 点，初始 1 点） ----------
// max: 最大层数；req: 前置天赋 [id, 层数]
const TALENTS = [
  // —— 通用 ——
  { id: 'gen_tough',  tree: 'gen', name: '强健体魄', max: 3, desc: '生命上限 +8/层 · 体力上限 +6/层 · 负重上限 +2kg/层 · 背包 +1 格/层' },
  { id: 'gen_scav',   tree: 'gen', name: '拾荒直觉', max: 3, desc: '搜刮产出 +8%/层 · 材料类掉落额外 +10%/层' },
  { id: 'gen_quiet',  tree: 'gen', name: '轻步潜行', max: 3, desc: '移动噪音 −12%/层 · 背刺伤害 +12%/层', req: ['gen_tough', 1] },
  { id: 'gen_craft',  tree: 'gen', name: '巧手',     max: 3, desc: '制作成功率 +4%/层 · 维修零件消耗 −6%/层' },
  { id: 'gen_eagle',  tree: 'gen', name: '鹰眼',     max: 3, desc: '爆头暴击 +6%/层 · 爆头伤害 +5%/层 · 近战爆头 +8%/层' },
  { id: 'gen_mettle', tree: 'gen', name: '冷静',     max: 3, desc: '疼痛对精度的影响 −15%/层 · 威胁值积累 −5%/层' },
  // —— 拾荒者 ——
  { id: 'scav_luck',  tree: 'cls', cls: 'scav', name: '寻宝嗅觉', max: 2, desc: '搜刮产出 +10%/层 · 稀有物品概率提升' },
  { id: 'scav_thrift',tree: 'cls', cls: 'scav', name: '精打细算', max: 2, desc: '制作成功率 +3%/层 · 维修耗材 −10%/层', req: ['scav_luck', 1] },
  { id: 'scav_lock',  tree: 'cls', cls: 'scav', name: '锁匠手感', max: 2, desc: '开锁绿区更宽 · 开锁获得经验 +20%/层' },
  { id: 'scav_ammo',  tree: 'cls', cls: 'scav', name: '弹药直觉', max: 2, desc: '弹药类掉落 +12%/层' },
  // —— 退伍士兵 ——
  { id: 'veteran_steady', tree: 'cls', cls: 'veteran', name: '稳枪',     max: 2, desc: '暴击率 +2%/层 · 爆头暴击率 +4%/层' },
  { id: 'veteran_gun',    tree: 'cls', cls: 'veteran', name: '弹道精通', max: 2, desc: '枪械伤害 +5%/层', req: ['veteran_steady', 1] },
  { id: 'veteran_armor',  tree: 'cls', cls: 'veteran', name: '战场直觉', max: 2, desc: '护甲减伤 +1/层 · 防咬 +2/层' },
  { id: 'veteran_mag',    tree: 'cls', cls: 'veteran', name: '快速换弹', max: 2, desc: '装填时间 −8%/层 · 弹匣 +1 发/层' },
  // —— 工地壮汉 ——
  { id: 'worker_arm',    tree: 'cls', cls: 'worker', name: '铁臂',   max: 2, desc: '近战伤害 +8%/层' },
  { id: 'worker_knock',  tree: 'cls', cls: 'worker', name: '蛮力',   max: 2, desc: '近战击退 +25%/层 · 硬直 +10%/层', req: ['worker_arm', 1] },
  { id: 'worker_endo',   tree: 'cls', cls: 'worker', name: '耐力',   max: 2, desc: '近战体力消耗 −8%/层' },
  { id: 'worker_hide',   tree: 'cls', cls: 'worker', name: '厚皮',   max: 2, desc: '护甲减伤 +1/层 · 生命上限 +6/层' },
  // —— 急诊护士 ——
  { id: 'nurse_hands',  tree: 'cls', cls: 'nurse', name: '妙手',   max: 2, desc: '医疗物品使用时间 −8%/层' },
  { id: 'nurse_anti',   tree: 'cls', cls: 'nurse', name: '抗体',   max: 2, desc: '感染增长 −12%/层', req: ['nurse_hands', 1] },
  { id: 'nurse_bleed',  tree: 'cls', cls: 'nurse', name: '止血专家', max: 2, desc: '流血伤害 −15%/层 · 绷带回血 +3/层' },
  { id: 'nurse_diet',   tree: 'cls', cls: 'nurse', name: '营养学', max: 2, desc: '食物恢复饱腹 +8%/层' }
];
const TALENT_BY_ID = {}; for (const t of TALENTS) TALENT_BY_ID[t.id] = t;
function v5T(id) { return (S.talents && S.talents[id]) || 0; }
function v5ClassTalents() { return TALENTS.filter(t => t.tree === 'cls' && t.cls === S.cls); }
// 天赋是否可点：返回 { ok, reason, rank, max }
function talentState(id) {
  const t = TALENT_BY_ID[id]; if (!t) return { ok: false, reason: '无此天赋', rank: 0, max: 1 };
  const rank = v5T(id); const max = t.max;
  if (rank >= max) return { ok: false, reason: '已满', rank, max };
  if (t.cls && S.cls !== t.cls) return { ok: false, reason: '职业不符', rank, max };
  if (t.req && v5T(t.req[0]) < t.req[1]) { const rt = TALENT_BY_ID[t.req[0]]; return { ok: false, reason: `需先点「${rt ? rt.name : t.req[0]}」${t.req[1]} 层`, rank, max }; }
  if ((S.talentPoints || 0) <= 0) return { ok: false, reason: '天赋点不足', rank, max };
  return { ok: true, reason: '', rank, max };
}
function talentBuy(id) {
  const st = talentState(id); if (!st.ok) { Sfx.deny(); showToast('无法学习天赋：' + st.reason, 1.8); return false; }
  S.talents[id] = (S.talents[id] || 0) + 1; S.talentPoints -= 1;
  if (id === 'gen_tough' || id === 'worker_hide') S.hp = Math.min(maxHp(), S.hp + 8);
  Sfx.levelup(); saveGame();
  showToast(`天赋提升：${TALENT_BY_ID[id].name} ${S.talents[id]}/${st.max}`, 1.8);
  return true;
}
// 开局套用职业加成（只生效一次）
function v5ApplyClassForRun() {
  if (!S.cls || !CLASSES.find(c => c.id === S.cls)) S.cls = 'scav';
  if (S.clsApplied) return;
  S.clsApplied = true;
  const c = CLASSES.find(x => x.id === S.cls);
  for (const k in c.attrs) S.attrs[k] = Math.min(MAX_ATTR, (S.attrs[k] || 0) + c.attrs[k]);
  for (const k in c.skills) S.skills[k] = (S.skills[k] || 0) + c.skills[k];
  for (const it of c.items) S.bag[it[0]] = (S.bag[it[0]] || 0) + it[1];
  S.talentPoints = Math.max(S.talentPoints || 0, 1);
}

// ---------- 室内子场景（每个街区走到尽头可进屋深入搜索；室内尽头的后门直接撤离） ----------
const V5_INTERIOR = { market: 'market_in', hardware: 'hardware_in', police: 'police_in', hospital: 'hospital_in', checkpoint: 'checkpoint_in' };
const V5_PARENT = {}; for (const k in V5_INTERIOR) V5_PARENT[V5_INTERIOR[k]] = k;
Object.assign(SCENES, {
  market_in: { id: 'market_in', name: '便利店 · 后仓冷库', short: '后仓', danger: 1, length: 22, spawnX: 2.4, spawnMin: 2, spawnMax: 4, interior: true,
    weights: { walker: 0.58, runner: 0.42, brute: 0, screamer: 0, special: 0 }, reserve: 0, threatMul: 0.85, mul: 1.25, weather: 'ember', sky: 0,
    desc: '货架背后是堆满纸箱的后仓与冷库，角落里还有一只员工铁柜。' },
  hardware_in: { id: 'hardware_in', name: '五金店 · 后院仓库', short: '后院', danger: 2, length: 24, spawnX: 2.4, spawnMin: 3, spawnMax: 5, interior: true,
    weights: { walker: 0.50, runner: 0.30, brute: 0.10, screamer: 0.10, special: 0 }, reserve: 0, threatMul: 0.95, mul: 1.3, weather: 'ash', sky: 1,
    desc: '铁皮棚下的木料堆与零件箱——高区高级材料的早期来源。' },
  police_in: { id: 'police_in', name: '警察局 · 证物档案室', short: '档案室', danger: 3, length: 26, spawnX: 2.4, spawnMin: 4, spawnMax: 6, interior: true,
    weights: { walker: 0.38, runner: 0.30, brute: 0.16, screamer: 0.11, special: 0.05 }, reserve: 1, threatMul: 1.05, mul: 1.38, weather: 'rain', sky: 2,
    desc: '一排排铁证物柜，最里面是上锁的档案柜（Lv3）。' },
  hospital_in: { id: 'hospital_in', name: '医院 · 地下药库', short: '地下药库', danger: 4, length: 28, spawnX: 2.4, spawnMin: 5, spawnMax: 8, interior: true,
    weights: { walker: 0.30, runner: 0.28, brute: 0.19, screamer: 0.14, special: 0.09 }, reserve: 1, threatMul: 1.15, mul: 1.45, weather: 'fog', sky: 3,
    desc: '潮湿阴冷的地下药库，冷藏柜里还有没用完的抗生素。' },
  checkpoint_in: { id: 'checkpoint_in', name: '检查站 · 地下指挥所', short: '指挥所', danger: 5, length: 30, spawnX: 2.4, spawnMin: 6, spawnMax: 9, interior: true,
    weights: { walker: 0.24, runner: 0.26, brute: 0.24, screamer: 0.14, special: 0.12 }, reserve: 2, threatMul: 1.3, mul: 1.55, weather: 'storm', sky: 4,
    desc: '掩体深处的指挥所，电子保险柜（Lv5）就在最里面——通关的钥匙。' }
});
Object.assign(NODES, {
  market_in: [
    { id: 'mi-box-1', kind: 'shelf', name: '纸箱堆', x: 6.2 }, { id: 'mi-cooler-1', kind: 'cooler', name: '冷库', x: 9.6 },
    { id: 'mi-shelf-1', kind: 'shelf', x: 12.8 }, { id: 'mi-box-2', kind: 'toolbox', name: '杂物箱', x: 15.6 },
    { id: 'mi-cab-1', kind: 'locker', name: '员工铁柜', x: 18.6, lock: 2, value: true }, { id: 'mi-box-3', kind: 'shelf', x: 20.2 }
  ],
  hardware_in: [
    { id: 'hi-pile-1', kind: 'toolbox', name: '零件箱', x: 6.0 }, { id: 'hi-pile-2', kind: 'shelf', name: '木料堆', x: 9.4 },
    { id: 'hi-safe-1', kind: 'safe', name: '院藏保险箱', x: 12.6, lock: 3, value: true }, { id: 'hi-pile-3', kind: 'toolbox', x: 15.8 },
    { id: 'hi-pile-4', kind: 'shelf', x: 18.8 }, { id: 'hi-cab-1', kind: 'locker', name: '铁皮工具柜', x: 21.8, lock: 2, value: true }
  ],
  police_in: [
    { id: 'pi-cab-1', kind: 'locker', name: '证物柜', x: 6.2 }, { id: 'pi-desk-1', kind: 'desk', name: '档案桌', x: 9.6 },
    { id: 'pi-ammo-1', kind: 'ammo', name: '证物弹药箱', x: 12.4 }, { id: 'pi-cab-2', kind: 'locker', name: '上锁档案柜', x: 15.8, lock: 3, value: true },
    { id: 'pi-cab-3', kind: 'locker', x: 19.0 }, { id: 'pi-safe-1', kind: 'safe', name: '证物保险柜', x: 23.2, lock: 4, value: true }
  ],
  hospital_in: [
    { id: 'hi2-cab-1', kind: 'medcab', name: '冷藏药柜', x: 6.2 }, { id: 'hi2-shelf-1', kind: 'shelf', name: '药品架', x: 9.8 },
    { id: 'hi2-vault-1', kind: 'vault', name: '药库保险柜', x: 13.6, lock: 4, value: true }, { id: 'hi2-cab-2', kind: 'medcab', x: 17.2 },
    { id: 'hi2-cab-3', kind: 'medcab', name: '抗生素冷藏箱', x: 20.8 }, { id: 'hi2-locker-1', kind: 'locker', name: '药库铁柜', x: 25.2, lock: 3, value: true }
  ],
  checkpoint_in: [
    { id: 'ci-crate-1', kind: 'ammo', name: '指挥所弹药箱', x: 6.4 }, { id: 'ci-cab-1', kind: 'locker', name: '武器铁柜', x: 10.2, lock: 4, value: true },
    { id: 'ci-armory-1', kind: 'armory', name: '指挥所军械柜', x: 14.2, lock: 4, value: true }, { id: 'ci-crate-2', kind: 'ammo', x: 18.4 },
    { id: 'ci-desk-1', kind: 'desk', name: '参谋桌', x: 21.6 }, { id: 'ci-vault-1', kind: 'vault', name: '备用电子保险柜', x: 27.0, lock: 5, value: true }
  ]
});
Object.assign(FIXTURES, {
  market_in:     { barrels: [11.2], barricades: [8.2, 16.8], breaker: [4.6], alarms: [], vending: [], cars: [], workbench: [] },
  hardware_in:   { barrels: [10.8, 19.6], barricades: [7.8], breaker: [], alarms: [16.9], vending: [], cars: [], workbench: [8.0] },
  police_in:     { barrels: [11.6], barricades: [8.4, 17.4], breaker: [4.8], alarms: [12.8], vending: [], cars: [], workbench: [] },
  hospital_in:   { barrels: [12.4, 22.0], barricades: [8.6, 18.4], breaker: [4.8], alarms: [15.0], vending: [], cars: [], workbench: [19.0] },
  checkpoint_in: { barrels: [9.0, 20.0], barricades: [7.6, 16.4, 23.4], breaker: [4.8], alarms: [12.6, 22.4], vending: [], cars: [], workbench: [17.0] }
});
Object.assign(LOOT, {
  market_in:   [ { k: 'food', w: 18, min: 1, max: 2 }, { k: 'cloth', w: 16, min: 1, max: 3 }, { k: 'parts', w: 16, min: 1, max: 2 }, { k: 'rawfood', w: 10, min: 1, max: 2 },
    { k: 'dirtywater', w: 10, min: 1, max: 2 }, { k: 'ammo9', w: 10, min: 2, max: 5 }, { k: 'bandage', w: 8, min: 1, max: 1 }, { k: 'ducttape', w: 7, min: 1, max: 1 }, { k: 'armor', w: 5 } ],
  hardware_in: [ { k: 'parts', w: 24, min: 2, max: 3 }, { k: 'wood', w: 16, min: 2, max: 4 }, { k: 'metal', w: 14, min: 1, max: 2 }, { k: 'ducttape', w: 10, min: 1, max: 2 },
    { k: 'cloth', w: 10, min: 1, max: 2 }, { k: 'chip', w: 8, min: 1, max: 1 }, { k: 'powder', w: 5, min: 1, max: 1 }, { k: 'ammo12', w: 7, min: 1, max: 3 }, { k: 'armor', w: 6 } ],
  police_in:   [ { k: 'ammo9', w: 16, min: 3, max: 8 }, { k: 'ammo357', w: 10, min: 2, max: 6 }, { k: 'ammo556', w: 10, min: 2, max: 5 }, { k: 'chip', w: 14, min: 1, max: 2 },
    { k: 'powder', w: 12, min: 1, max: 2 }, { k: 'metal', w: 10, min: 1, max: 2 }, { k: 'ducttape', w: 8, min: 1, max: 2 }, { k: 'medkit', w: 8, min: 1, max: 1 }, { k: 'armor', w: 14 } ],
  hospital_in: [ { k: 'medkit', w: 16, min: 1, max: 2 }, { k: 'anti', w: 14, min: 1, max: 2 }, { k: 'disinf', w: 12, min: 1, max: 2 }, { k: 'chip', w: 14, min: 1, max: 2 },
    { k: 'ducttape', w: 10, min: 1, max: 2 }, { k: 'powder', w: 9, min: 1, max: 2 }, { k: 'cloth', w: 8, min: 2, max: 3 }, { k: 'armor', w: 16 }, { k: 'book', w: 6, min: 1, max: 1 } ],
  checkpoint_in: [ { k: 'chip', w: 18, min: 2, max: 3 }, { k: 'powder', w: 14, min: 1, max: 2 }, { k: 'metal', w: 12, min: 2, max: 3 }, { k: 'ammo556', w: 12, min: 3, max: 6 },
    { k: 'ammo12', w: 10, min: 2, max: 5 }, { k: 'ducttape', w: 8, min: 1, max: 2 }, { k: 'armor', w: 18 }, { k: 'medkit', w: 8, min: 1, max: 1 }, { k: 'rifle', w: 5 }, { k: 'deagle', w: 5 } ]
});
Object.assign(LOOT_LOCKED, {
  market_in:   [ { k: 'food', w: 14, min: 1, max: 2 }, { k: 'cloth', w: 16, min: 2, max: 3 }, { k: 'parts', w: 16, min: 2, max: 3 }, { k: 'ducttape', w: 12, min: 1, max: 2 }, { k: 'chip', w: 10, min: 1, max: 1 }, { k: 'armor', w: 14 } ],
  hardware_in: [ { k: 'parts', w: 22, min: 2, max: 4 }, { k: 'metal', w: 18, min: 1, max: 2 }, { k: 'ducttape', w: 12, min: 1, max: 2 }, { k: 'chip', w: 12, min: 1, max: 2 }, { k: 'wood', w: 12, min: 2, max: 3 }, { k: 'armor', w: 14 }, { k: 'pipe', w: 6 } ],
  police_in:   [ { k: 'ammo9', w: 12, min: 4, max: 10 }, { k: 'ammo556', w: 10, min: 3, max: 6 }, { k: 'chip', w: 14, min: 2, max: 2 }, { k: 'powder', w: 14, min: 1, max: 2 }, { k: 'armor', w: 20 }, { k: 'deagle', w: 7 }, { k: 'carbine', w: 5 } ],
  hospital_in: [ { k: 'medkit', w: 16, min: 1, max: 2 }, { k: 'anti', w: 14, min: 2, max: 2 }, { k: 'chip', w: 14, min: 2, max: 2 }, { k: 'ducttape', w: 10, min: 2, max: 2 }, { k: 'armor', w: 22 }, { k: 'silenced', w: 6 }, { k: 'bp_kevlar', w: 5, min: 1, max: 1 } ],
  checkpoint_in: [ { k: 'chip', w: 20, min: 2, max: 3 }, { k: 'powder', w: 14, min: 2, max: 2 }, { k: 'metal', w: 14, min: 2, max: 3 }, { k: 'armor', w: 22 }, { k: 'rifle', w: 8 }, { k: 'carbine', w: 8 }, { k: 'bp_riot', w: 6, min: 1, max: 1 } ]
});
RELIC_BY_DIST.market_in = 'relic_badge'; RELIC_BY_DIST.hardware_in = 'relic_badge'; RELIC_BY_DIST.police_in = 'relic_note'; RELIC_BY_DIST.hospital_in = 'relic_note'; RELIC_BY_DIST.checkpoint_in = 'relic_ring';

function v5AllSceneIds() { const o = DISTRICT_IDS.slice(); for (const k in V5_INTERIOR) o.push(V5_INTERIOR[k]); return o; }
function v5EnsureDistArrays(id) {
  const ids = id ? [id] : v5AllSceneIds();
  for (const k of ids) {
    if (!Array.isArray(S.looted[k])) S.looted[k] = [];
    if (!Array.isArray(S.jammed[k])) S.jammed[k] = [];
    if (!Array.isArray(S.fixtureUsed[k])) S.fixtureUsed[k] = [];
    if (!S.pending[k] || typeof S.pending[k] !== 'object') S.pending[k] = {};
    if (typeof S.visits[k] !== 'number') S.visits[k] = 0;
  }
}
// 睡一觉：所有街区（含室内）重新补给（修复「休息次日搜刮地点没有更新」）
function v5ResetWorldForNewDay() {
  for (const k of v5AllSceneIds()) {
    S.looted[k] = []; S.jammed[k] = []; S.fixtureUsed[k] = []; S.pending[k] = {}; S.visits[k] = 0;
  }
  S.customNodes = {};   // 事件/空投临时容器一并清除
  S.fieldEvent = null;
}

// ---------- 街区事件 & 流浪商人状态（进入街区时调用） ----------
function v5OnEnterDistrict(id) {
  v5EnsureDistArrays(id);
  S.evT = 18 + Math.random() * 16; S.fieldEvent = null; S.evtN = (S.evtN || 0) + 1;
  if (!world) return;
  world.merchant = null;
  if (V5_INTERIOR[id]) return;   // 室内不驻留商人
  // 流浪商人：按「天 + 街区」哈希决定是否驻留（约 60%），不再常驻安全屋
  let seed = hashStr(id + '-d' + S.day + '-m') % 100;
  if (S.forceMerchant || seed < 60) {
    const len = SCENES[id].length;
    world.merchant = { x: 5.5 + (hashStr(id + '-mx' + S.day) % 100) / 100 * Math.max(2, len - 14), gone: false };
    if (!S.merchantHinted) { S.merchantHinted = true; showToast('提示：街区里有个推着货车的流浪商人（老陈）——可以在他那里以物易物、接委托、修高级装备', 3.2); }
  }
  // 之前触发、尚未拾取的事件容器重新放回（空投箱跨离开保留）
  const cn = (S.customNodes && S.customNodes[id]) || [];
  for (const def of cn) world.nodes.push({ id: def.id, kind: def.kind, name: def.name, x: def.x, lock: 0, value: !!def.value, special: null, opened: (S.looted[id] || []).includes(def.id), jammed: false, evt: true });
}
// 调试 / 测试钩子：强制在当前街区放出商人
function v5SpawnMerchant(x) { if (!world) return null; world.merchant = { x: x || Math.max(4, Math.min(SCENES[S.sceneId].length - 4, P.x + 1.5)), gone: false }; return world.merchant; }

const V5_EVENTS = [
  { id: 'airdrop', name: '空投物资', w: d => 3, run: () => {
      const len = SCENES[S.sceneId].length; const dir = Math.random() < 0.5 ? -1 : 1;
      const x = clamp(P.x + dir * (5 + Math.random() * 6), 3, len - 1.6);
      const id = 'evt-air-' + S.evtN + '-' + Math.floor(Math.random() * 999);
      const kind = Math.random() < 0.5 ? 'ammo' : 'toolbox';
      (S.customNodes = S.customNodes || {}); (S.customNodes[S.sceneId] = S.customNodes[S.sceneId] || []).push({ id, kind, name: '空投补给箱', x: Math.round(x * 10) / 10, value: true });
      world.nodes.push({ id, kind, name: '空投补给箱', x: Math.round(x * 10) / 10, lock: 0, value: true, special: null, opened: false, jammed: false, evt: true });
      Sfx.good(); return '随机事件 · 空投物资：一个补给箱落在附近（物资更好，但也可能引来丧尸）';
    } },
  { id: 'pack', name: '游荡尸群', w: d => 1.5 + d * 0.8, run: () => {
      const len = SCENES[S.sceneId].length; const dir = P.x < len / 2 ? 1 : -1; const n = 1 + Math.floor(Math.random() * 2) + (SCENES[S.sceneId].danger >= 3 ? 1 : 0);
      const types = ['walker', 'walker', 'runner']; if (SCENES[S.sceneId].danger >= 3) types.push('screamer');
      for (let i = 0; i < n; i++) { const x = clamp(P.x + dir * (8 + i * 1.4 + Math.random() * 2), 2.2, len - 1.2); const z = makeZombie(types[Math.floor(Math.random() * types.length)], x); zombies.push(z); if (z.boss) bossRef = z; }
      addThreat(5 * threatMul()); Sfx.growl(); return `随机事件 · 游荡尸群：${n} 只丧尸从${dir > 0 ? '前方' : '身后'}晃了过来——蹲下慢走可以避开`;
    } },
  { id: 'cache', name: '遗落的背包', w: d => 3, run: () => {
      const pool = SCENES[S.sceneId].danger >= 3 ? [['chip', 1], ['parts', 3], ['bandage', 2], ['ammo9', 6], ['metal', 1], ['powder', 1], ['ducttape', 1]] : [['parts', 2], ['cloth', 2], ['food', 1], ['ammo9', 4], ['wood', 2], ['bandage', 1], ['ducttape', 1]];
      const a = pool[Math.floor(Math.random() * pool.length)], b = pool[Math.floor(Math.random() * pool.length)];
      const g1 = grantLoot(a[0], a[1]), g2 = grantLoot(b[0], b[1]);
      Sfx.pickup(); return `随机事件 · 遗落的背包：${[g1, g2].filter(Boolean).join('、') || '空空如也'}`;
    } },
  { id: 'scent', name: '腥臭的嘶吼', w: d => 1 + d * 0.6, run: () => {
      const add = 6 + SCENES[S.sceneId].danger * 2; TH.v = clamp(TH.v + add, 0, 100); Sfx.roar();
      return `随机事件 · 远处传来嘶吼：威胁值 +${add}（别让它满格，否则触发尸潮）`;
    } },
  { id: 'vending', name: '售货机掉落', w: d => 2, run: () => {
      const it = [['energybar', 1], ['dirtywater', 1], ['food', 1], ['bandage', 1]][Math.floor(Math.random() * 4)];
      const g = grantLoot(it[0], it[1]); Sfx.rat(); return `随机事件 · 售货机咔哒一响：${g || '掉下来的东西没接住'}`;
    } },
  { id: 'debris', name: '废弃建材堆', w: d => 2, run: () => {
      const g = (grantLoot('wood', 2) || '') + '、' + (grantLoot('parts', 2) || ''); return `随机事件 · 墙角堆着可拆的建材：${g}`;
    } }
];
function v5TriggerFieldEvent(forceId) {
  if (!world || S.sceneId === 'safehouse') return null;
  const d = SCENES[S.sceneId].danger;
  let ev;
  if (forceId) ev = V5_EVENTS.find(e => e.id === forceId);
  else { let tot = 0; for (const e of V5_EVENTS) tot += e.w(d); let r = Math.random() * tot; for (const e of V5_EVENTS) { r -= e.w(d); if (r <= 0) { ev = e; break; } } }
  if (!ev) return null;
  const msg = ev.run(); S.fieldEvent = { id: ev.id, name: ev.name, t: 6, msg };
  showToast(msg, 3.2);
  return ev.id;
}
// 每帧逻辑（由 v5 版 frame 调用）
function v5Tick(dt) { v5TickInner(dt); if (typeof v8WorldTick === 'function') v8WorldTick(dt); }   // v8：外层包装 → 昼夜/天气/Buff 在安全屋也推进
function v5TickInner(dt) {
  if (S.phase !== 'playing' || S.panel || !world || S.sceneId === 'safehouse' || P.dead) return;
  if (typeof S.evT !== 'number') S.evT = 24;
  if (V5_PARENT[S.sceneId]) return;        // 室内不触发街区事件
  S.evT -= dt;
  if (S.evT <= 0) { S.evT = 26 + Math.random() * 22; if (!TH.horde) v5TriggerFieldEvent(); }
  if (S.fieldEvent && S.fieldEvent.t > 0) S.fieldEvent.t -= dt;
  // 商人被丧尸贴身会收摊躲避
  const m = world.merchant;
  if (m && !m.gone) { for (const z of zombies) if (!z.dead && Math.abs(z.x - m.x) < 2.4) { m.gone = true; showToast('老陈推着货车躲进了小巷，下次再来找他吧', 2.4); break; } }
}

// ---------- 数值助手（职业 / 天赋接入既有公式） ----------
function wtypeOf(id) { const w = WEAPONS[id]; if (!w || w.kind !== 'melee') return 'none'; return (id === 'axe' || id === 'machete') ? 'blade' : 'blunt'; }
function meleeReachOf(id) { const w = WEAPONS[id]; return w.range * (1 + S.attrs.str * 0.015 + v5T('worker_arm') * 0.03); }
function meleeArcOf(id) { const wt = wtypeOf(id); return (wt === 'blade' ? 0.86 : 1.16) + S.attrs.per * 0.012 + (S.cls === 'worker' ? 0.08 : 0); }
function v5HeadCritChance(id) {
  let c = 0.42 + critChance() + v5T('gen_eagle') * 0.06 + (S.cls === 'veteran' ? 0.06 : 0) + v5T('veteran_steady') * 0.04;
  const st = S.weapons[id]; if (st && st.mods && st.mods.sight) c += 0.05;
  return clamp(c, 0.05, 0.95);
}
function damageMul(wid) {
  const w = WEAPONS[wid]; const st = S.weapons[wid];
  const qm = 1 + (st && wid !== 'fists' ? (st.lv - 1) * 0.08 + (st.affix === 'sharp' ? 0.12 : 0) : 0);
  const pain = 1 - painEff() * 0.0012 * (1 - v5T('gen_mettle') * 0.15);
  if (w.kind === 'melee') return (1 + S.attrs.str * 0.12 + skillLv('melee') * 0.12 + v5T('worker_arm') * 0.08) * pain * qm * ((typeof v8Buff === 'function' && v8Buff('vigor') > 0) ? 1.10 : 1);   // v8：Buff「精力」近战伤害 +10%
  const gunBonus = (S.cls === 'veteran' ? 0.10 : 0) + v5T('veteran_gun') * 0.05;
  if (w.skill === 'pistol') return (1 + skillLv('pistol') * 0.08) * qm * (1 + gunBonus);
  if (w.skill === 'rifle') return (1 + skillLv('rifle') * 0.10) * qm * (1 + gunBonus);
  if (w.skill === 'shotgun') return (1 + skillLv('shotgun') * 0.10) * qm * (1 + gunBonus);
  return qm;
}
function craftInfo(r) {
  const wb = facLv('workbench'), sk = skillLv('craft');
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
  // v5：成功率附加 职业（拾荒者 +5%）/ 天赋「巧手」「精打细算」加成；上限仍为 98%
  out.chance = clamp(0.80 + Math.max(0, over) * 0.06 + Math.max(0, wb - r.wb) * 0.04 + (S.attrs.int - 5) * 0.012 + (S.cls === 'scav' ? 0.05 : 0) + v5T('gen_craft') * 0.04 + v5T('scav_thrift') * 0.03, 0.45, 0.98);
  return out;
}
function v5UseTimeMul(id) { let m = 1; const it = ITEMS[id]; if (it && (it.kind === 'med' || id === 'vitamins')) { if (S.cls === 'nurse') m -= 0.30; m -= v5T('nurse_hands') * 0.08; } return Math.max(0.45, m); }
function v5InfectionMul() { let m = 1; if (S.cls === 'nurse') m -= 0.25; m -= v5T('nurse_anti') * 0.12; m -= v5T('gen_mettle') * 0.05; return Math.max(0.25, m); }
function v5MeleeStamMul(id) { const wt = wtypeOf(id); let m = 1; if (S.cls === 'worker') m -= 0.15; if (wt === 'blade') m -= 0.10; if (wt === 'blunt' && S.cls === 'worker') m -= 0.10; m -= v5T('worker_endo') * 0.08; return Math.max(0.5, m); }
function v5BleedMul() { return Math.max(0.3, 1 - v5T('nurse_bleed') * 0.15); }
function v5ThreatMul() { return Math.max(0.5, 1 - v5T('gen_mettle') * 0.05); }
function v5NoiseMul() { return Math.max(0.4, 1 - v5T('gen_quiet') * 0.12); }
function v5BackstabMul() { return 1 + v5T('gen_quiet') * 0.12; }
function v5HealBonus(id) { return id === 'bandage' ? (S.cls === 'nurse' ? 3 : 0) + v5T('nurse_bleed') * 3 : 0; }
function v5MagBonus() { return v5T('veteran_mag') * 1; }
function v5ReloadMul() { return Math.max(0.55, 1 - v5T('veteran_mag') * 0.08); }
function v5ArmorBonus() { return v5T('veteran_armor') * 1 + v5T('worker_hide') * 1; }
function v5BiteBonus() { return v5T('veteran_armor') * 2; }
function v5LockGreenBonus() { return (S.cls === 'scav' ? -0.03 : 0) - v5T('scav_lock') * 0.03; }
function v5DropBonus(kind) { return kind === 'ammo' ? v5T('scav_ammo') * 0.12 : kind === 'mat' ? v5T('gen_scav') * 0.10 : 0; }

// ---------- 通关结算（评级 S/A/B/C + 详细统计） ----------
function victory() {
  S.phase = 'victory'; S.cleared = true;
  const diffId = S.difficulty;
  let pts = 0;
  pts += S.level * 6 + S.hordes * 10 + S.kills * 0.4 + Math.min(30, S.stealthKills * 1.5) + Math.min(20, S.locksPicked * 1.2) + S.day * 1.2 + facSum() * 3 + (S.deaths === 0 ? 15 : -S.deaths * 3);
  const diffMul = diffId === 'hard' ? 1.35 : diffId === 'easy' ? 0.8 : 1;
  pts = Math.round(pts * diffMul);
  const grade = pts >= 210 ? 'S' : pts >= 165 ? 'A' : pts >= 115 ? 'B' : 'C';
  const gcol = { S: '#ffd66a', A: '#9fe8a0', B: '#7fc8f0', C: '#c8d2da' }[grade];
  const cls = CLASSES.find(c => c.id === S.cls);
  const tcnt = Object.values(S.talents || {}).reduce((a, b) => a + b, 0);
  S.ending = { grade, pts, day: S.day, cls: S.cls, diff: diffId, time: S.playTime };
  S.result = { title: '逃出生天！撤离成功', kind: 'victory', grade, gradeCol: gcol,
    sub: `指挥所的电子保险柜里，加密电台还在工作——你接通了城外的幸存者车队。林夏一直在那台电台前等你。联合城的故事暂告一段落，但你还可以带着这份结算继续搜刮。`,
    rows: [['通关评级', `${grade} 级 · 综合得分 ${pts}`],
      ['职业 / 难度', `${cls ? cls.name : '拾荒者'} · ${diff().name}`],
      ['通关等级', 'Lv.' + S.level + ' · 天赋 ' + tcnt + ' 层'],
      ['累计击杀', S.kills + ' 只（潜行 ' + S.stealthKills + ' · 背刺 ' + S.backstabs + ' · 爆头 ' + (S.headshots || 0) + '）'],
      ['开锁 / 尸潮 / 夜袭', `${S.locksPicked} 次 / ${S.hordes} 次 / ${S.raids || 0} 次`],
      ['设施与声望', `设施总等级 ${facSum()} · 声望 ${S.rep}`],
      ['存活天数 / 死亡', `第 ${S.day} 天 · 死亡 ${S.deaths} 次`],
      ['总用时', fmtTime(S.playTime)]],
    btn: '继续探索（回到安全屋）' };
  saveGame(); Sfx.levelup(); mouse.down = false;
}
function resultOk() {
  const r = S.result; S.result = null; mouse.down = false;
  if (r && r.kind === 'victory') { S.phase = 'playing'; S.cleared = true; enterScene('safehouse'); saveGame(); showToast(`通关评级 ${r.grade || 'A'} 级 · 你带着通关的余韵回到安全屋，可以继续探索 / 刷高难街区`, 2.8); }
  else { P.dead = false; S.hp = Math.max(S.hp, Math.round(maxHp() * 0.45)); S.bleed = 0; S.bleedT = 0; S.phase = 'playing'; enterScene('safehouse'); saveGame(); showToast(`你在安全屋的床上醒来……丢了 ${Math.round(diff().deathLoss * 100)}% 随身物资（难度「${diff().name}」），整装再出发`, 3); }
}

// ---------- 剧情解锁：改为按等级解锁（街区等级解锁后自动收到无线电） ----------
function checkStories() {
  if (!hasStory('st1')) unlockStory('st1', true);
  if (S.level >= V5_UNLOCK_LV.police) unlockStory('st2');
  if (S.flags.armoryOpened) unlockStory('st3');
  if (S.flags.vaultOpened) unlockStory('st4');
  if (S.flags.finalOpened) unlockStory('st5');
}
function addXP(n) {
  S.xp += Math.max(0, Math.round(n));
  let leveled = false;
  while (S.xp >= xpNext()) {
    S.xp -= xpNext(); S.level += 1; S.attrPoints += 1;
    const sp = Math.floor(10 * (1 + S.attrs.int * 0.1));
    S.skillPoints += sp; leveled = true;
    let tpTxt = '';
    if (S.level % 5 === 0) { S.talentPoints = (S.talentPoints || 0) + 2; tpTxt = ' · 天赋点 +2（按 T 打开天赋树）'; }
    showToast(`升级！Lv.${S.level} · 属性点 +1（按 C 随时分配）· 技能点 +${sp}${tpTxt}`, 3.6); Sfx.levelup();
  }
  checkStories();
  return leveled;
}

// ---------- 更逼真的丧尸音效（WebAudio 多层合成：喉音 + 气声 + 不规则颤动） ----------
(function () {
  function gurgle(dur, gain, base) {
    // 低频喉音 + 气声带通噪音 + 不规则颤动
    tone(base, dur, 'sawtooth', gain, base * 0.55);
    noiseBurst(dur * 0.9, gain * 0.7, 240 + Math.random() * 180, 2.4, 'bandpass');
    noiseBurst(dur * 0.5, gain * 0.35, 900 + Math.random() * 500, 4, 'bandpass');
    try { setTimeout(() => { tone(base * 1.4, dur * 0.4, 'triangle', gain * 0.6, base * 0.8); noiseBurst(dur * 0.35, gain * 0.5, 420, 3, 'bandpass'); }, dur * 900 * (0.6 + Math.random() * 0.5)); } catch (e) {}
  }
  Sfx.zombie = () => { gurgle(0.28 + Math.random() * 0.12, 0.045, 78 + Math.random() * 22); };
  Sfx.growl = () => { gurgle(0.55 + Math.random() * 0.2, 0.06, 56 + Math.random() * 14); try { setTimeout(() => noiseBurst(0.22, 0.03, 320, 2.2, 'bandpass'), 260); } catch (e) {} };
  Sfx.scream = () => { tone(560, 0.6, 'sawtooth', 0.08, 1210); setTimeout(() => tone(760, 0.45, 'square', 0.045, 300), 70); noiseBurst(0.55, 0.07, 1700, 3, 'bandpass'); setTimeout(() => gurgle(0.35, 0.05, 90), 380); };
  Sfx.roar = () => { tone(52, 0.85, 'sawtooth', 0.14, 30); noiseBurst(0.75, 0.14, 380, 1.2); gurgle(0.6, 0.08, 44); setTimeout(() => noiseBurst(0.4, 0.06, 160, 0.9), 240); };
  Sfx.horde = () => { noiseBurst(1.3, 0.11, 230, 1.6, 'bandpass'); tone(58, 0.7, 'sawtooth', 0.11, 36); for (let i = 0; i < 3; i++) setTimeout(() => gurgle(0.34, 0.05, 66 + i * 18), 180 + i * 260); };
  Sfx.hordeWarn = () => { tone(430, 0.38, 'sawtooth', 0.04, 300); setTimeout(() => tone(430, 0.4, 'sawtooth', 0.045, 290), 460); setTimeout(() => gurgle(0.5, 0.06, 60), 180); };
  Sfx.headshot = () => { noiseBurst(0.12, 0.12, 1500 + Math.random() * 600, 1.2); tone(180, 0.09, 'square', 0.07, 70); setTimeout(() => noiseBurst(0.08, 0.06, 600, 2), 40); };
  Sfx.merchant = () => { tone(520, 0.08, 'triangle', 0.04, 660); setTimeout(() => tone(660, 0.1, 'triangle', 0.04, 780), 110); };
  Sfx.hammer = () => { noiseBurst(0.07, 0.08, 2300, 1, 'bandpass'); tone(190, 0.09, 'square', 0.05, 95); setTimeout(() => noiseBurst(0.05, 0.05, 1700, 1, 'bandpass'), 55); };
  Sfx.cloth = () => { noiseBurst(0.14, 0.04, 2600, 1.6, 'bandpass'); };
})();

// ---------- 开锁：职业/天赋让绿区更宽 ----------
function lockParams(node) {
  const tool = bestLockTool(node.lock); const L = node.lock; const eff = skillLv('lockpick') + tool.skillBonus;
  let green = clamp((0.34 - 0.045 * (L - 1)) * (1 + 0.6 * Math.max(0, eff - L)) + S.attrs.int * 0.012 + skillLv('lockpick') * 0.015, 0.07, 0.5) * tool.greenMul;
  green *= 1 + (S.cls === 'scav' ? 0.12 : 0) + v5T('scav_lock') * 0.12;
  const speed = (0.72 + 0.22 * (L - 1)) * (1 - 0.035 * Math.max(0, eff - L)) * tool.speedMul;
  const need = [0, 2, 3, 3, 4, 5][L];
  return { tool, L, eff, green: Math.min(0.56, green), speed, need };
}
