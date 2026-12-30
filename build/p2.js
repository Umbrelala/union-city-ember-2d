// ============================== 状态 ==============================
function newWeaponState(id) {
  const w = WEAPONS[id];
  return { owned: false, dur: w.kind === 'melee' ? (w.durMax || 0) : (w.durMax || 100), mag: 0, mods: { sight: false, stock: false, extmag: false, suppressor: false }, jammed: false, lv: 1, affix: null };
}
function baseState() {
  const ws = {}; for (const id in WEAPONS) if (id !== 'fists') ws[id] = newWeaponState(id);
  ws.bat.owned = true; ws.bat.dur = WEAPONS.bat.durMax;
  ws.pistol.owned = true;     // 初始：棒球棍 + 手枪（空弹匣）
  const perDist = (v) => { const o = {}; for (const k of DISTRICT_IDS) o[k] = v(); return o; };
  return {
    phase: 'title', sceneId: 'safehouse', panel: null, wbTab: 0, rcTab: 0, safeCat: 'all', lastTab: 'stash',
    // —— v5 职业 / 天赋 / 通关结算 / 场景事件 ——
    cls: null, talents: {}, talentPoints: 1, cleared: false, ending: null, evT: 26, sub: null, fieldEvent: null,
    hp: 80, hunger: 100, rest: 100, infection: 0, level: 1, xp: 0, attrPoints: 0, skillPoints: 0, attrLeft: 5,
    // —— v3 状态异常 ——
    bleed: 0, bleedT: 0, pain: 0, painkiller: 0, fatigue: 0, nausea: 0,
    attrs: { str: 0, con: 0, per: 0, int: 0, luk: 0 },
    skills: { melee: 0, pistol: 0, rifle: 0, shotgun: 0, lockpick: 0, survival: 0, craft: 0 },
    weaponId: 'bat', weapons: ws,
    gear: { head: null, torso: { def: 'jacket', dur: 18, affix: null }, legs: { def: 'jeans', dur: 20, affix: null }, backpack: { def: 'satchel', dur: 14, affix: null } },
    bag: {}, stash: {}, stashW: {}, stashA: [],
    day: 1, playTime: 0, kills: 0, noiseCount: 0, hordes: 0, locksPicked: 0, deaths: 0, stealthKills: 0, backstabs: 0,
    visits: perDist(() => 0), looted: perDist(() => []), jammed: perDist(() => []), fixtureUsed: perDist(() => []),
    unlocked: { hardware: false, police: false },
    flags: { armoryOpened: false, vaultOpened: false, finalOpened: false, radioFixed: false, relicBadge: false, relicNote: false, relicRing: false },
    // 5 个设施，初始均为 Lv1，上限 Lv5
    fac: { bed: 1, storage: 1, workbench: 1, kitchen: 1, defense: 1 },
    packExt: 0,                                           // 背包扩容次数（每次 +4 格，最多 3 次）
    // —— v8：昼夜时钟 / 动态天气 / 灶台与烹饪 Buff / 上次武器 ——
    clock: 9 * 60, weather: 'clear', wxT: 200, stove: false, buffs: {}, lastWeapon: null,
    quests: [], radioUsed: false, startThreat: 0,
    stories: [],                                          // 已解锁剧情 id
    raidRisk: 0, raids: 0, lastRaid: null,                // 夜袭（防御工事）系统
    lastDeathCause: '',
    scenesVisited: ['safehouse'], visitLoot: 0, result: null, saveExists: false,
    // —— v4 ——
    difficulty: 'normal',                 // 难度：easy 生存 / normal 标准 / hard 硬核
    stamina: 80,                          // 体力值（近战/推击/跳跃/奔跑消耗，静止回复）
    rep: 0,                               // 声望（任务/尸潮/救人提升，解锁商人层级）
    npcQuest: null, npcQDone: 0,          // 老陈的委托
    pending: perDist(() => ({})),         // 搜刮弹窗待拾取战利品：pending[街区][容器id] = [{k,n}|{k:'weapon',id}|{k:'armor'}]（跨离开/读档保留）
    shopTrades: 0, encDone: 0
  };
}
let S = baseState();

// 运行时（不存档）
const P = { x: 13.6, y: 0, vy: 0, onGround: true, aim: 0, walkT: 0, speedX: 0, attackCd: 0, attackAnim: 0, attackSide: 1, reloading: false, reloadT: 0, reloadTotal: 1, reloadKind: 'reload', pushCd: 0, pushAnim: 0, invuln: 0, holdE: 0, dead: false,
  crouch: false, sprint: false, noiseR: 0.4, noiseHold: 0, stepT: 0, useT: 0, useTotal: 0, useItem: null, jumpAnim: 0, landT: 0,
  stamDelay: 0, kb: 0, hurtStun: 0 };   // v4：体力回复延迟 / 被击退速度 / 受击硬直
let zombies = [], reserveLeft = 0, camX = 0, shake = 0, hurtFlash = 0, world = null, FXS = [];
let hitStop = 0;          // v4：命中顿帧（秒，真实时间；期间世界 dt ×0.12）
let LOOTPOP = null;       // v4：搜刮拾取小弹窗 { scene, nodeId, x, y, items, flash }
const TH = { v: 0, horde: false, wave: 0, waves: 0, waveTimer: 0, pending: 0, cooldown: 0, warn: false, alarm: 0, alarmNoiseT: 0, power: true, elapsed: 0 };
const FX = { floaters: [], rings: [], parts: [], slashes: [], tracers: [], booms: [], decals: [], drops: [], wallHoles: [] };   // drops：物理掉落物（抛物线+弹跳+磁吸拾取）
const mouse = { x: W * 0.7, y: GY - 130, down: false };
const keys = {};
const justPressed = new Set();
let hot = [];
let promptInfo = null;
let TOAST = { text: '', t: 0 };
let lastTime = 0, gameT = 0;
let lowRestWarned = false, lowHungerWarned = false, starveWarned = false, clearedWarned = false, hordeWarned = false;
let LOCK = null;   // 开锁小游戏状态
let DLG = null;            // 当前剧情对话框（不打断战斗）
let dialogQueue = [];      // 待播剧情队列
let bossRef = null;        // 场上的特殊感染者（Boss 血条用）

function showToast(text, sec) { TOAST.text = text; TOAST.t = sec || 3.2; }

// ============================== 派生数值 ==============================
function facLv(k) { return clamp(S.fac[k] || 1, 1, FAC_MAX); }
function facSum() { let s = 0; for (const k of FAC_KEYS) s += facLv(k); return s; }
const bedRestMul = () => 1 - 0.09 * (facLv('bed') - 1);              // 床铺：休息消耗倍率 1 → 0.64
const sleepHpFrac = () => 0.60 + 0.06 * (facLv('bed') - 1);         // 睡眠回复生命比例 0.60 → 0.84
const sleepHungerCost = () => 28 - 3 * (facLv('bed') - 1);          // 睡眠饱腹消耗 28 → 16
const kitchenYield = () => 1 + Math.floor((facLv('kitchen') - 1) / 2); // 厨房加工产出：1,1,2,2,3
const kitchenFoodMul = () => 1 + 0.12 * (facLv('kitchen') - 1);     // 熟食/净水恢复倍率 1 → 1.48
const repairCapFrac = () => REPAIR_CAP[facLv('workbench') - 1];     // 工作台：维修上限比例
const repairCostMul = () => Math.max(0.35, 1 - 0.10 * (facLv('workbench') - 1) - v5T('gen_craft') * 0.06 - v5T('scav_thrift') * 0.10);    // 工作台：维修零件消耗倍率
const raidDefense = () => facLv('defense') * 14 + facLv('storage') * 2 + Math.floor(gearScore() * 0.04) + Math.min(10, (S.bag.wood || 0) * 2);
const infectionStage = () => S.infection >= 100 ? 2 : S.infection >= 60 ? 1 : 0;   // 0 正常 / 1 低烧 / 2 高热
const painEff = () => S.painkiller > 0 ? 0 : S.pain;                // 止痛药生效期间的“有效疼痛”

const maxHp = () => Math.round((80 + S.attrs.con * 10 + v5T('gen_tough') * 8 + v5T('worker_hide') * 6 + (S.cls === 'worker' ? 10 : 0) + (typeof v12MaxHpBonus === 'function' ? v12MaxHpBonus() : 0)) * (infectionStage() === 2 ? 0.75 : 1));
const xpNext = () => Math.round(55 + Math.pow(S.level, 1.45) * 24);   // v5：放慢前期升级（Lv1 79 / Lv2 120 / Lv3 167 / Lv4 220 / Lv5 278…）
const critChance = () => 0.05 + S.attrs.per * 0.025 + (S.cls === 'veteran' ? 0.03 : 0) + v5T('gen_eagle') * 0.03 + v5T('veteran_steady') * 0.02 + (typeof v12CritBonus === 'function' ? v12CritBonus() : 0);
function primarySkill(w) { return w.skill; }
function skillLv(id) { return S.skills[id] || 0; }
function damageMul(wid) {
  const w = WEAPONS[wid]; const st = S.weapons[wid];
  const qm = 1 + (st && wid !== 'fists' ? (st.lv - 1) * 0.08 + (st.affix === 'sharp' ? 0.12 : 0) : 0);   // v4：品级 +8%/级，锋利 +12%
  if (w.kind === 'melee') return (1 + S.attrs.str * 0.12 + skillLv('melee') * 0.12) * (1 - painEff() * 0.0012) * qm;
  if (w.skill === 'pistol') return (1 + skillLv('pistol') * 0.08) * qm;
  if (w.skill === 'rifle') return (1 + skillLv('rifle') * 0.10) * qm;
  if (w.skill === 'shotgun') return (1 + skillLv('shotgun') * 0.10) * qm;
  return qm;
}
const hungerRate = () => (typeof v11HungerMul === 'function' ? v11HungerMul() : 1) * 0.24 * Math.max(0.25, 1 - S.attrs.con * 0.03 - skillLv('survival') * 0.08) * (S.nausea > 0 ? 2.0 : 1) * diff().hunger * ((typeof v8Buff === 'function' && v8Buff('warm') > 0) ? 0.65 : 1) * (typeof v13HungerSkillMul === 'function' ? v13HungerSkillMul() : 1);   // v8：菜肴 Buff「暖身」饱腹消耗 −35%
const restDrainRate = () => 0.15 * bedRestMul() * (infectionStage() === 2 ? 1.8 : infectionStage() === 1 ? 1.35 : 1) * ((typeof v8Buff === 'function' && v8Buff('warm') > 0) ? 0.70 : 1);   // v8：菜肴 Buff「暖身」休息消耗 −30%
const threatMul = () => { const sc = SCENES[S.sceneId]; if (!sc || sc.danger === 0) return 0; return sc.threatMul * (1 - skillLv('survival') * 0.03) * (1 - 0.04 * facLv('defense')) * v5ThreatMul() * (typeof v13ThreatSkillMul === 'function' ? v13ThreatSkillMul() : 1) * ((typeof v8WxThreatMul === 'function') ? v8WxThreatMul() * v8NightThreatMul() : 1); };   // v8：天气 / 昼夜影响威胁积累
const lootMult = () => clamp(1 - 0.2 * Math.max(0, (S.visits[S.sceneId] || 0) - 1), 0.3, 1) * diff().loot * (1 + (S.cls === 'scav' ? 0.15 : 0) + v5T('gen_scav') * 0.08 + v5T('scav_luck') * 0.10);   // v4：重复刷递减 × 难度掉落倍率
// ---------- v4：难度 / 体力 / 声望 ----------
const diff = () => DIFFS[S.difficulty] || DIFFS.normal;
const hordeAt = () => diff().hordeTh;                 // 威胁值达到该值触发尸潮（硬核 88 更易触发）
const stamMax = () => Math.round(80 + S.attrs.con * 6 + S.attrs.str * 4 + S.attrs.per * 2 + v5T('gen_tough') * 6 + (S.cls === 'worker' ? 10 : 0));   // 体质/力量/感知提升体力上限
const stamRatio = () => clamp(S.stamina / stamMax(), 0, 1);
const PUSH_STAM = 10, JUMP_STAM = 8, SPRINT_STAM = 9;
function spendStamina(n) {
  if (n <= 0) return true;
  const have = S.stamina; S.stamina = Math.max(0, have - n); P.stamDelay = 0.75;
  if (have > 0 && S.stamina <= 0) showToast('体力耗尽！挥舞与移动变慢——停下喘口气（体质/力量可提升体力上限）', 2.0);
  return have > 0;
}
// 体力越低挥舞越慢：满 → 1.0；<25% → 1.22；归零 → 1.55
const stamSlow = () => S.stamina <= 0 ? 1.55 : S.stamina < stamMax() * 0.25 ? 1.22 : 1;
const meleeStamCost = id => { const w = WEAPONS[id]; const c = 5 + (w.weight || 0) * 3.6; return Math.round(c * (S.weapons[id] && S.weapons[id].affix === 'rapid' ? 0.8 : 1) * 10) / 10 * v5MeleeStamMul(id); };
const repTier = () => { let t = 0; for (let i = 0; i < REP_TIERS.length; i++) if (S.rep >= REP_TIERS[i].min) t = i; return t; };
function addRep(n, why) { if (!n) return; S.rep = Math.max(0, (S.rep || 0) + n); if (n > 0) showToast(`声望 +${n}（${why || '幸存者'}） · 当前 ${S.rep}（${REP_TIERS[repTier()].name}）`, 2.6); }
// ---------- v4：武器品级 / 词缀 ----------
const wDurMax = (id) => { const w = WEAPONS[id], st = S.weapons[id]; const base = w.kind === 'melee' ? (w.durMax || 0) : 100; return Math.round(base * (st && st.affix === 'tough' ? 1.25 : 1)); };
const wQualBonus = (st) => st ? (Math.max(0, (st.lv || 1) - 1) * 3 + (st.affix ? 4 : 0)) : 0;
function wDisplayName(id) { const w = WEAPONS[id], st = S.weapons[id]; if (!st || !st.owned) return w.name; return `${w.name}${(st.lv || 1) > 1 ? ' Lv.' + st.lv : ''}${st.affix ? '·' + WEAPON_AFFIXES[st.affix].name : ''}`; }
// 掉落时随机武器等级/词缀：危险越高、运气越高，出高品级的概率越大
function rollWeaponInstance(tierBonus) {
  const dg = Math.max(1, SCENES[S.sceneId] ? SCENES[S.sceneId].danger : 1);
  const r = Math.random() + (dg - 1) * 0.075 + S.attrs.luk * 0.025 + (tierBonus || 0) + (typeof v13LootFindBonus === 'function' ? v13LootFindBonus() : 0);
  const lv = r < 0.42 ? 1 : r < 0.70 ? 2 : r < 0.88 ? 3 : r < 0.97 ? 4 : 5;
  let affix = null; const ap = 0.22 + S.attrs.luk * 0.03 + (dg - 1) * 0.045 + lv * 0.03 + (typeof v13LootFindBonus === 'function' ? v13LootFindBonus() : 0);
  if (Math.random() < ap) affix = pick(WEAPON_AFFIX_KEYS);
  return { lv, affix };
}
function grantWeapon(id, tierBonus) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!st) return null;
  const inst = rollWeaponInstance(tierBonus); const mx = Math.round(((w.kind === 'melee' ? w.durMax : 100)) * (inst.affix === 'tough' ? 1.25 : 1));
  const newScore = w.score + (inst.lv - 1) * 3 + (inst.affix ? 4 : 0);
  if (!st.owned) {
    st.owned = true; st.lv = inst.lv; st.affix = inst.affix; st.dur = mx; st.mag = 0; st.jammed = false;
    return `新武器「${w.name}·${QUAL[inst.lv]}${inst.affix ? '·' + WEAPON_AFFIXES[inst.affix].name : ''}」（评分 ${newScore}）`;
  }
  const curScore = w.score + (st.lv - 1) * 3 + (st.affix ? 4 : 0);
  if (newScore > curScore) {
    const old = `${QUAL[st.lv]}${st.affix ? '·' + WEAPON_AFFIXES[st.affix].name : ''}`;
    st.lv = inst.lv; st.affix = inst.affix; st.dur = mx; st.jammed = false;
    return `升级武器「${w.name}·${QUAL[inst.lv]}${inst.affix ? '·' + WEAPON_AFFIXES[inst.affix].name : ''}」（原${old}，评分 ${newScore}）`;
  }
  const p = randInt(2, 4); addItem('parts', p);
  return `${w.name}·${QUAL[inst.lv]} 不如手上的（评分 ${newScore}/${curScore}），拆解为 零件×${p}`;
}

// ---------- 护具 / 负重 / 装备评分 ----------
function affixOf(inst) { if (!inst) return null; return inst.affix || ARMOR_DEFS[inst.def].fixedAffix || null; }
function durMaxOf(inst) { const d = ARMOR_DEFS[inst.def]; return Math.round(d.durMax * (affixOf(inst) === 'mil' ? 1.3 : 1)); }
function armorPieceStats(inst) {
  if (!inst) return { armor: 0, bite: 0, weight: 0, noise: 0, cap: 0, durPct: 0 };
  const d = ARMOR_DEFS[inst.def]; const af = affixOf(inst);
  let armor = d.armor, bite = d.bite, weight = d.weight, noise = 0;
  if (af === 'bite') bite = Math.round(bite * 1.5);
  if (af === 'light') weight *= 0.7;
  if (af === 'silent') noise += 0.15;
  if (af === 'mil') armor += 1;
  const broken = inst.dur <= 0;
  return { armor: broken ? 0 : armor, bite: broken ? 0 : bite, weight, noise: broken ? 0 : noise, cap: broken ? 8 : (d.cap || 0), durPct: clamp(inst.dur / durMaxOf(inst), 0, 1) };
}
function gearStats() {
  let armor = 0, bite = 0, weight = 0, noise = 0, cap = 8;
  for (const slot of ARMOR_SLOTS) { const st = armorPieceStats(S.gear[slot]); armor += st.armor; bite += st.bite; weight += st.weight; noise += st.noise; if (slot === 'backpack') cap = st.cap || 8; }
  armor += v5ArmorBonus() + (typeof v12ArmorBonus === 'function' ? v12ArmorBonus() : 0);
  return { armor, bite, weight, noise: Math.min(0.45, noise), cap };
}
const biteTotal = () => gearStats().bite + S.attrs.con * 2 + v5BiteBonus();
const bagCap = () => 12 + gearStats().cap + (S.packExt || 0) * 4 + (S.cls === 'worker' ? 2 : 0) + v5T('gen_light') + (typeof v12BagCapBonus === 'function' ? v12BagCapBonus() : 0);   // v13：基础背包 12 格 + 背包容量（帆布包 12 → 开局 24 格）；轻装上阵 +1 格/层   // v12：轻装上阵 +1 格/层；v8：力量 +1 格/点，天赋「强健体魄」+1 格/层，工地壮汉 +2 格
function bagUsed() { let u = 0; for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n > 0) u += Math.ceil(n / STACK[k]); } return u; }
function stashUsed() { let u = 0; for (const k of ITEM_ORDER) { const n = S.stash[k] || 0; if (n > 0) u += Math.ceil(n / STACK[k]); } return u; }
const stashCap = () => STASH_CAP[facLv('storage') - 1];
function bagWeight() { let w = 0; for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n > 0) w += n * ITEMS[k].weight; } return w; }
function carryCap() { return 22 + S.attrs.str * 3 + v5T('gen_tough') * 2 + (S.cls === 'worker' ? 3 : 0); }   // v8：天赋「强健体魄」+2kg/层，工地壮汉 +3kg
function totalWeight() { return bagWeight() + gearStats().weight + (WEAPONS[S.weaponId].weight || 0); }
function speedFactor() {
  const over = Math.max(0, totalWeight() - carryCap());
  return clamp(1 - over * 0.025, 0.5, 1) * (1 - Math.min(0.06, totalWeight() * 0.003)) * (1 - S.fatigue * 0.0008) * (1 - painEff() * 0.0006) * ((typeof v8Buff === 'function' && v8Buff('vigor') > 0) ? 1.08 : 1);   // v8：Buff「精力」移速 +8%
}
function weaponScoreOf(id) {
  const w = WEAPONS[id]; if (id === 'fists') return 0; const st = S.weapons[id]; if (!st || !st.owned) return 0;
  let sc = w.score + wQualBonus(st); for (const m in st.mods) if (st.mods[m]) sc += 3;
  if (w.kind === 'melee' && st.dur <= 0) sc = Math.floor(sc / 2);
  if (w.kind === 'gun' && st.dur < 30) sc = Math.floor(sc * 0.8);
  return sc;
}
// 武器分 = 最佳武器 + 次佳武器的一半（鼓励多把武器轮换）
function bestWeaponScore() { let a = 0, b = 0; for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) { const s = weaponScoreOf(id); if (s > a) { b = a; a = s; } else if (s > b) b = s; } return a + Math.floor(b / 2); }
function gearScore() {
  let s = bestWeaponScore();
  for (const slot of ARMOR_SLOTS) {
    const inst = S.gear[slot]; if (!inst) continue;
    const d = ARMOR_DEFS[inst.def]; let sc = d.score + (inst.affix && !d.fixedAffix ? 4 : 0);
    if (inst.dur <= 0) sc = Math.floor(sc / 2);
    s += sc;
  }
  s += facSum() * 4;   // 5 个设施 Lv1~5 → 20 ~ 100 分
  return s;
}
function hasClue(id) { return (S.bag[id] || 0) > 0 || (S.stash[id] || 0) > 0; }

// 街区门槛检查：返回 { ok, reqs:[{text, ok}], story } —— 综合 任务线索/钥匙 + 装备评分 + 开锁/防咬 + 设施等级 + 剧情
function gateInfo(id) {
  // v5：街区解锁改为「幸存者等级」解锁（初始开放 便利店 + 五金店 两个地点）；装备评分仅作提示，不再卡进度
  const sc = SCENES[id]; const reqs = [];
  if (id === 'market') return { ok: true, reqs, story: '随时可进入' };
  const lv = (typeof V5_UNLOCK_LV !== 'undefined' && V5_UNLOCK_LV[id]) || 1;
  reqs.push({ text: `幸存者等级 ≥ Lv.${lv}（当前 Lv.${S.level}）`, ok: S.level >= lv });
  const rec = (typeof V5_REC_SCORE !== 'undefined' && V5_REC_SCORE[id]) || 0;
  if (rec) reqs.push({ text: `建议装备评分 ≥ ${rec}（当前 ${gearScore()}，仅提示）`, ok: true });
  return { ok: reqs.every(r => r.ok), reqs, story: sc.unlockText };
}

// ---------- 剧情 / 无线电 ----------
function hasStory(id) { return S.stories.includes(id); }
function queueDialog(st) { if (!dialogQueue.includes(st.id) && !(DLG && DLG.st === st.id)) dialogQueue.push(st.id); }
function unlockStory(id, silent) {
  const st = STORIES.find(x => x.id === id);
  if (!st || hasStory(id)) return false;
  S.stories.push(id);
  if (st.gives) for (const g of st.gives) grantLoot(g[0], g[1]);
  if (st.xp) addXP(st.xp);
  if (!silent) { queueDialog(st); showToast(`无线电收到新广播：「${st.title}」（${st.freq}）`, 3.6); }
  return true;
}
// 关键节点调用：按任务/街区进度解锁剧情段（不打断战斗，只入队对话框）
function checkStories() {
  if (!hasStory('st1')) unlockStory('st1', true);
  if (S.unlocked.police) unlockStory('st2');
  if (S.flags.armoryOpened) unlockStory('st3');
  if (S.flags.vaultOpened) unlockStory('st4');
  if (S.flags.finalOpened) unlockStory('st5');
}

// ---------- 制作 / 设施升级 信息 ----------
function craftInfo(r) {
  const wb = facLv('workbench'), sk = skillLv('craft');
  const out = { ok: true, reasons: [], chance: 0, wbOk: wb >= r.wb, skOk: sk >= r.craft, miss: {} };
  if (r.maxCount && (S.packExt || 0) >= r.maxCount) out.reasons.push(`已达上限（${r.maxCount} 次）`);
  if (r.needBp && !((S.bag[r.needBp] || 0) > 0 || (S.stash[r.needBp] || 0) > 0)) out.reasons.push(`需要图纸「${ITEMS[r.needBp].name}」（商人处兑换 / 高区掉落）`);
  if (!out.wbOk) out.reasons.push(`工作台需 Lv.${r.wb}（当前 Lv.${wb}）`);
  if (!out.skOk) out.reasons.push(`制作技能需 Lv.${r.craft}（当前 Lv.${sk}）`);
  for (const k in r.cost) { const need = r.cost[k] - (S.bag[k] || 0); if (need > 0) out.miss[k] = need; }
  if (Object.keys(out.miss).length) out.reasons.push('材料不足：' + Object.keys(out.miss).map(k => `${ITEMS[k].name}×${out.miss[k]}`).join('、'));
  if (r.out && ITEMS[r.out] && bagCanTake(r.out, r.cnt) < r.cnt) out.reasons.push(`背包空间不足（${ITEMS[r.out].name} 需 ${Math.ceil(r.cnt / STACK[r.out])} 格，先腾出空间或存入仓库）`);
  out.ok = out.reasons.length === 0;
  const over = sk - r.craft;
  // 成功率：基准 80%，技能溢出/工作台溢出/智力提供加成；上限 98%（始终保留少量失败风险，失败会损耗材料）
  out.chance = clamp(0.80 + Math.max(0, over) * 0.06 + Math.max(0, wb - r.wb) * 0.04 + (S.attrs.int - 5) * 0.012, 0.45, 0.98);
  return out;
}
function facUpgradeInfo(key) {
  const lv = facLv(key); const cost = FAC_COST[key][lv]; const req = FAC_REQ[key][lv];
  const out = { lv, max: lv >= FAC_MAX, cost: cost || null, req: req || null, miss: {}, ok: true, reasons: [] };
  if (out.max) { out.ok = false; out.reasons.push('已满级'); return out; }
  for (const k in cost) { const need = cost[k] - (S.bag[k] || 0); if (need > 0) out.miss[k] = need; }
  if (req) for (const sk in req) { if (skillLv(sk) < req[sk]) { const sd = SKILLS.find(x => x.id === sk); out.reasons.push(`${sd ? sd.name : sk} 需 Lv.${req[sk]}（当前 Lv.${skillLv(sk)}）`); } }
  if (Object.keys(out.miss).length) out.reasons.push('材料不足：' + Object.keys(out.miss).map(k => `${ITEMS[k].name}×${out.miss[k]}`).join('、'));
  out.ok = out.reasons.length === 0;
  return out;
}
// 设施每级效果的人话描述（面板用）
function facEffectText(key, lv) {
  if (key === 'bed') return `休息消耗 −${Math.round((1 - (1 - 0.09 * (lv - 1))) * 100)}% · 睡眠回复 ${Math.round((0.60 + 0.06 * (lv - 1)) * 100)}% 生命 · 睡眠饱腹消耗 ${28 - 3 * (lv - 1)}`;
  if (key === 'storage') return `仓库容量 ${STASH_CAP[lv - 1]} 格（分类存放：食物药品/弹药/材料/工具/任务）`;
  if (key === 'workbench') {
    const cap = Math.round(REPAIR_CAP[lv - 1] * 100);
    const maxRec = RECIPES.filter(r => facLv('workbench') >= r.wb);
    return `可制作 ${maxRec.length}/${RECIPES.length} 种配方 · 维修上限 ${cap}% · 维修耗材 −${Math.round((1 - (1 - 0.10 * (lv - 1))) * 100)}% · 成功率 +${(lv - 1) * 5}%`;
  }
  if (key === 'kitchen') return `加工产出 ${1 + Math.floor((lv - 1) / 2)} 份/批 · 熟食净水恢复 +${Math.round(((1 + 0.12 * (lv - 1)) - 1) * 100)}%（Lv3 起每批 2 份）`;
  if (key === 'defense') return `夜袭防御值 +${lv * 14} · 威胁积累 −${lv * 4}% · 尸潮奖励 +${lv * 8}% · 夜袭损失 −${lv * 5}%`;
  return '';
}

// ---------- 武器数值（受技能 / 改装件 / 状态影响） ----------
function magSize(id) { const w = WEAPONS[id]; return Math.round(w.mag * (S.weapons[id].mods.extmag ? 1.4 : 1)) + v5MagBonus(); }
function noiseOf(id) { const w = WEAPONS[id]; const st = S.weapons[id]; let n = w.noise; if (st && st.mods.suppressor) n *= 0.45; if (st && st.affix === 'quiet') n *= 0.82; n *= (1 - gearStats().noise); if (S.sceneId !== 'safehouse') n *= 1 + 0.07 * (SCENES[S.sceneId].danger - 1); return Math.max(1.5, n); }
function spreadOf(id) {
  const w = WEAPONS[id], st = S.weapons[id], sk = skillLv(w.skill);
  let sp = w.spread; if (st.mods.sight) sp *= 0.7; if (st.mods.stock) sp *= 0.8; if (st.affix === 'steady') sp *= 0.82;
  sp *= Math.max(0.45, 1 - sk * 0.05);
  if (S.rest < LOW_REST) sp += ((LOW_REST - S.rest) / LOW_REST) * 0.16;   // 缺觉：散布明显变大
  sp += painEff() * 0.0012;                                               // 疼痛：明显手抖
  if (S.nausea > 0) sp += 0.02;
  sp += infectionStage() * 0.012;                                         // 发烧
  return sp;
}
function reloadTimeOf(id) { const w = WEAPONS[id]; return w.reload * Math.max(0.6, 1 - skillLv(w.skill) * 0.03) * (1 + painEff() * 0.0022 + S.fatigue * 0.0018) * v5ReloadMul(); }
function recoilOf(id) { const w = WEAPONS[id]; return (w.recoil || 0.1) * (S.weapons[id].mods.stock ? 0.65 : 1); }
function jamChanceOf(id) { const w = WEAPONS[id], st = S.weapons[id]; return Math.max(0.002, w.jamBase * (1 + (1 - st.dur / wDurMax(id)) * 2.2) * (1 - skillLv(w.skill) * 0.06)); }
function fireRateOf(id) { const w = WEAPONS[id], st = S.weapons[id]; return w.rate * (st && st.affix === 'rapid' ? 0.88 : 1); }
function weaponUsable(id) { if (id === 'fists') return true; const st = S.weapons[id]; if (!st || !st.owned) return false; if (WEAPONS[id].kind === 'melee') return st.dur > 0; return true; }
function nextUsableWeapon(from) { const L = (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS); const i = L.indexOf(from); for (let k = 1; k <= L.length; k++) { const w = L[(i + k) % L.length]; if (weaponUsable(w)) return w; } return 'fists'; }
function repairWeapon(id, amount) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!st || !st.owned) return false;
  const mx = wDurMax(id);
  if (st.dur >= mx) return false;
  st.dur = Math.min(mx, st.dur + amount); return true;
}

// ============================== 背包 / 储物箱 / 物品 ==============================
function addItem(id, n) {
  if (!n || n <= 0 || !ITEMS[id]) return 0;
  const cap = STACK[id]; const cur = S.bag[id] || 0;
  const usedByItem = cur > 0 ? Math.ceil(cur / cap) : 0;
  const otherUsed = bagUsed() - usedByItem;
  const room = bagCap() - otherUsed;
  const canTake = room * cap - cur;
  const take = Math.min(n, Math.max(0, canTake));
  if (take > 0) { S.bag[id] = cur + take; questPush('collect:' + id, take); }
  if (take < n) showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${ITEMS[id].name} 有 ${n - take} 个带不走`, 2.6);
  return take;
}
function bagCanTake(id, n) {   // 估算背包还能放下多少个（制作/加工前校验，避免扣了材料却放不下成品）
  const cap = STACK[id]; const cur = S.bag[id] || 0;
  const usedByItem = cur > 0 ? Math.ceil(cur / cap) : 0;
  const room = bagCap() - (bagUsed() - usedByItem);
  return Math.min(n, Math.max(0, room * cap - cur));
}
function takeItem(id, n) { const cur = S.bag[id] || 0; if (cur < n) return false; if (cur === n) delete S.bag[id]; else S.bag[id] = cur - n; return true; }
function addToStash(id, n) {
  const cap = STACK[id]; const cur = S.stash[id] || 0;
  const usedBy = cur > 0 ? Math.ceil(cur / cap) : 0; const room = stashCap() - (stashUsed() - usedBy);
  const take = Math.min(n, Math.max(0, room * cap - cur));
  if (take > 0) S.stash[id] = cur + take;
  if (take < n) showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）`, 2.2);
  return take;
}
function takeFromStash(id, n) { const cur = S.stash[id] || 0; if (cur < n) return false; if (cur === n) delete S.stash[id]; else S.stash[id] = cur - n; return true; }

function grantArmor(poolKey) {
  const sc = SCENES[poolKey] ? poolKey : S.sceneId; const pool = ARMOR_POOL[sc] || ARMOR_POOL.market;
  const row = weightedPick(pool.map(r => ({ def: r[0], w: r[1] })));
  const d = ARMOR_DEFS[row.def];
  let affix = d.fixedAffix || null;
  const affixChance = 0.14 + S.attrs.luk * 0.02 + (SCENES[sc].danger - 1) * 0.03;
  if (!affix && Math.random() < affixChance) affix = pick(['bite', 'light', 'silent', 'mil']);
  return equipArmorInst({ def: row.def, dur: Math.round(d.durMax * (affix === 'mil' ? 1.3 : 1)), affix });
}
// 获得一件护具：与当前部位比较评分，更好则换上
function equipArmorInst(inst) {
  const d = ARMOR_DEFS[inst.def];
  const cur = S.gear[d.slot];
  const newScore = d.score + (inst.affix && !d.fixedAffix ? 4 : 0);
  const curScore = cur ? ARMOR_DEFS[cur.def].score + (cur.affix && !ARMOR_DEFS[cur.def].fixedAffix ? 4 : 0) : -1;
  const afTxt = inst.affix ? `[${AFFIXES[inst.affix].name}]` : '';
  if (newScore >= curScore) { S.gear[d.slot] = inst; return `换上 ${d.name}${afTxt}（${SLOT_NAMES[d.slot]}）` + (cur ? `，旧的${ARMOR_DEFS[cur.def].name}丢弃` : ''); }
  return `发现 ${d.name}${afTxt}（不如身上的，丢弃）`;
}
// 统一掉落发放：k 可以是物品 id / 武器 id / 'armor'
function grantLootBase(k, n) {
  if (ITEMS[k]) {
    // 关键任务道具（线索 / 遗物）：即使背包已满也必定带走，否则会卡死后续街区的解锁链
    const MUST = ['clue_p', 'clue_h', 'clue_c', 'relic_badge', 'relic_note', 'relic_ring'];
    if (MUST.includes(k)) {
      const q = n || 1; S.bag[k] = (S.bag[k] || 0) + q;
      questPush('collect:' + k, q);
      if (bagUsed() > bagCap()) showToast('关键道具已塞进背包（略微超出格数上限）', 2.2);
      return `${ITEMS[k].name}（关键道具，必定带走）`;
    }
    const got = addItem(k, n || 1); return got > 0 ? `${ITEMS[k].name}×${got}` : null;
  }
  if (WEAPONS[k]) return grantWeapon(k, n || 0);   // v4：随机品级/词缀（n 作为额外品级加成，默认 0）
  if (k === 'armor') return grantArmor();
  return null;
}

// ============================== 升级 / 任务 / 存档 ==============================
// 任务进度推送：key 与任务 push 字段匹配（collect:物品id / lock / clear:街区id / horde）
function questPush(key, n, meta) {
  const nq = S.npcQuest;
  if (nq && !nq.claimed && nq.prog < nq.need && nq.push === key && !(nq.type === 'lock' && (meta || 0) < nq.lockLv)) {
    nq.prog = Math.min(nq.need, nq.prog + (n || 1));
    if (nq.prog >= nq.need) { showToast(`老陈的委托达成：${nq.title}（找窗边的老陈领取）`, 3.0); Sfx.good(); }
  }
  for (const q of S.quests) {
    if (q.claimed || q.prog >= q.need || q.push !== key) continue;
    if (q.type === 'lock' && (meta || 0) < q.lockLv) continue;
    q.prog = Math.min(q.need, q.prog + (n || 1));
    if (q.prog >= q.need) { showToast(`任务目标达成：${q.title}（回安全屋任务板领取）`, 3.2); Sfx.good(); }
  }
}
function curMaxDanger() {
  let m = 1;
  for (const id of DISTRICT_IDS) { if (SCENES[id].danger <= m) continue; if (gateInfo(id).ok) m = SCENES[id].danger; }
  return m;
}
function makeQuestFromTemplate(t) {
  const need = t.min ? randInt(t.min, t.max) : (t.need || 1);
  let danger = t.minDanger || 1;
  if (t.type === 'clear' && SCENES[t.district]) danger = SCENES[t.district].danger;
  if (t.type === 'lock') danger = t.lockLv;
  if (t.type === 'relic' && SCENES[t.district]) danger = Math.max(1, Math.min(5, SCENES[t.district].danger));
  if (t.type === 'horde' || t.type === 'radio') danger = Math.max(1, Math.min(5, curMaxDanger()));
  const push = (t.type === 'collect' || t.type === 'relic') ? 'collect:' + t.item : (t.type === 'clear' ? 'clear:' + t.district : t.type);
  const xp = Math.round(t.xp * (1 + 0.12 * (danger - 1)));
  const q = { uid: 'q' + Math.random().toString(36).slice(2, 8), tplKey: t.type + ':' + (t.item || t.district || t.lockLv || t.need || '0'), type: t.type, push, danger, need, prog: 0, xp, claimed: false };
  const TN = { collect: '搜刮物资', lock: '开锁悬赏', clear: '清理尸群', horde: '尸潮生存', relic: '寻回遗物', radio: '修复无线电' };
  q.title = (TN[t.type] || '悬赏') + ' · 危险' + danger + (t.item && ITEMS[t.item] ? `（${ITEMS[t.item].name}）` : (t.district && SCENES[t.district] ? `（${SCENES[t.district].short || SCENES[t.district].name}）` : '') + (t.lockLv ? `（Lv.${t.lockLv} 锁）` : ''));
  q.text = t.text(need, t.lockLv || 0, t.district ? SCENES[t.district].short : '');
  if (t.item) q.item = t.item;
  if (t.lockLv) q.lockLv = t.lockLv;
  if (t.district) q.district = t.district;
  if (t.cost) q.cost = t.cost;
  q.items = (t.items || []).map(r => r.slice());
  if (t.key && ITEMS[t.key]) q.key = t.key;
  return q;
}
function genQuest(exclude) {
  const md = Math.max(2, curMaxDanger());
  let list = QUEST_POOL.filter(t => t.minDanger <= md && !(exclude && exclude.includes(t.type + ':' + (t.item || t.district || t.lockLv || t.need || '0'))));
  if (!list.length) list = QUEST_POOL.filter(t => t.minDanger <= md);
  return makeQuestFromTemplate(pick(list));
}
// 每次刷新 3 个任务；已领取的空位重新生成
function refreshQuests(full) {
  if (full || !S.quests.length) { S.quests = []; for (let i = 0; i < 3; i++) S.quests.push(genQuest(S.quests.map(q => q.tplKey))); return; }
  const keep = S.quests.filter(q => !q.claimed);
  while (keep.length < 3) keep.push(genQuest(keep.map(q => q.tplKey)));
  S.quests = keep;
}
function addXP(n) {
  S.xp += Math.max(0, Math.round(n));
  let leveled = false;
  while (S.xp >= xpNext()) {
    S.xp -= xpNext(); S.level += 1; S.attrPoints += 1;
    const sp = Math.floor(10 * (1 + S.attrs.int * 0.1));
    S.skillPoints += sp; leveled = true;
    let tpTxt = '';
    if (S.level % 5 === 0) { S.talentPoints = (S.talentPoints || 0) + 2; tpTxt = ' · 天赋点 +2（按 C 打开人物面板 → 天赋树）'; }   // v5：每 5 级给 2 点天赋
    showToast(`升级！Lv.${S.level} · 属性点 +1（按 C 随时分配），技能点 +${sp}${tpTxt}`, 3.6); Sfx.levelup();
  }
  return leveled;
}
function saveGame() {
  try {
    const d = JSON.parse(JSON.stringify(S));
    delete d.phase; delete d.panel; delete d.result; delete d.wbTab; delete d.rcTab; delete d.safeCat; delete d.lastTab; delete d.saveExists; delete d.invSel; delete d.invSrc; delete d.invCat; delete d.dropAsk;
    d.savedAt = Date.now(); d.savedDay = S.day;
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    S.saveExists = true; return true;
  } catch (e) { return false; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
    const d = JSON.parse(raw); const b = baseState(); const merged = Object.assign(b, d);
    merged.attrs = Object.assign(baseState().attrs, d.attrs || {});
    merged.skills = Object.assign(baseState().skills, d.skills || {});
    merged.gear = Object.assign(baseState().gear, d.gear || {});
    merged.unlocked = Object.assign(baseState().unlocked, d.unlocked || {});
    merged.flags = Object.assign(baseState().flags, d.flags || {});
    merged.fac = Object.assign(baseState().fac, d.fac || {});
    for (const k of FAC_KEYS) merged.fac[k] = clamp(merged.fac[k] || 1, 1, FAC_MAX);
    for (const id in b.weapons) {
      const src = (d.weapons || {})[id] || {};
      merged.weapons[id] = Object.assign({}, b.weapons[id], src);
      merged.weapons[id].mods = Object.assign({ sight: false, stock: false, extmag: false, suppressor: false }, src.mods || {});
    }
    merged.visits = Object.assign(baseState().visits, d.visits || {});
    merged.looted = Object.assign(baseState().looted, d.looted || {});
    merged.jammed = Object.assign(baseState().jammed, d.jammed || {});
    merged.fixtureUsed = Object.assign(baseState().fixtureUsed, d.fixtureUsed || {});
    merged.stories = Array.isArray(d.stories) ? d.stories : [];
    merged.pending = Object.assign(baseState().pending, d.pending || {});
    for (const k of DISTRICT_IDS) if (!merged.pending[k] || typeof merged.pending[k] !== 'object') merged.pending[k] = {};
    if (!DIFFS[merged.difficulty]) merged.difficulty = 'normal';
    merged.stamina = typeof d.stamina === 'number' ? clamp(d.stamina, 0, 999) : merged.stamina;
    merged.rep = d.rep || 0; merged.npcQuest = d.npcQuest || null; merged.npcQDone = d.npcQDone || 0;
    merged.armorBag = Array.isArray(d.armorBag) ? d.armorBag : [];
    merged.stashW = (d.stashW && typeof d.stashW === 'object' && !Array.isArray(d.stashW)) ? d.stashW : {};
    merged.stashA = Array.isArray(d.stashA) ? d.stashA : [];
    merged.cls = d.cls || null; merged.talents = Object.assign({}, d.talents || {}); merged.talentPoints = d.talentPoints || 0;
    merged.cleared = !!d.cleared; merged.ending = d.ending || null; merged.evT = typeof d.evT === 'number' ? d.evT : 26; merged.fieldEvent = null; merged.sub = null;
    for (const id in merged.weapons) { const st = merged.weapons[id]; if (!st.lv || st.lv < 1) st.lv = 1; if (st.affix && !WEAPON_AFFIXES[st.affix]) st.affix = null; }
    merged.phase = 'playing'; merged.attrLeft = 0; merged.result = null; merged.panel = null; merged.rcTab = 0; merged.wbTab = 0; merged.saveExists = true;
    if (!Array.isArray(merged.quests) || !merged.quests.length) refreshQuests(true);
    S = merged;
    return true;
  } catch (e) { return false; }
}
