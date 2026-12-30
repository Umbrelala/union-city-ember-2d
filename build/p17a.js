// =====================================================================================
//  v13 增量层 A（p17a）：数据 + 逻辑
//   1) 武器 / 护具 / 全部物品 丢弃（安全屋回收区持久可取回；野外脚下掉落可拾取、离开场景消失）、分解、锁定
//   2) 开局格子：初始背包 12 + 背包容量（帆布包 12 = 24 格）· 储物箱 28 格起 · 堆叠上限（材料 99 / 食物 15 / 医疗 10 / 弹药 60~120）
//   3) 满格拾取紧凑选择（丢弃一件并拾取 / 只拿材料·高价值 / 送入储物箱 / 放弃）
//   4) 属性深化（5 主属性每点效果 + 派生属性）、技能 12 项（战斗 6 + 生存 6）0~10 级 + Lv.3/6/10 里程碑真实生效
//   5) 一键整理、属性 / 技能洗点；天赋点节奏保持 v12（初始 1 · 每 5 级 +1 · 里程碑 +1），不改动
// =====================================================================================
const V13 = { attrTab: 'attr', derivedOpen: true, menu: null, prompt: null, sel: null, tidyT: 0, respecArm: 0, dropArm: 0 };

// ------------------------------ 1) 技能表扩充（12 项） ------------------------------
(function () {
  const add = [
    { id: 'smg', name: '冲锋枪 / 自动武器', desc: '冲锋枪 / 卡宾枪：伤害 +7%/级，散布 −5%/级，故障率 −6%/级' },
    { id: 'heavy', name: '弩 / 重武器', desc: '弩 / 破拆大锤：伤害 +6%/级，弩装填更快（Lv.3/6/10 里程碑：重武专精 · 破甲重击 · 蓄势待发）' },
    { id: 'stealth', name: '潜行 / 隐蔽', desc: '每级：噪音 −5%、背刺伤害 +6%、被发现距离 −4%（Lv.3 背刺 · Lv.6 噪音降低 · Lv.10 暗杀）' },
    { id: 'medical', name: '医疗 / 急救', desc: '每级：医疗读条 −4%、治疗量 +3%、抗感染 +3%（Lv.3 读条缩短 · Lv.6 抗感染 · Lv.10 低血自救）' },
    { id: 'trade', name: '交易 / 交涉', desc: '每级：任务经验 +4%、商人折扣 −2%（Lv.3 讨价还价 · Lv.6 人脉 · Lv.10 大客户）' }
  ];
  for (const s of add) if (!SKILLS.some(x => x.id === s.id)) SKILLS.push(s);
})();
const V13_SKILL_GROUP = { cbt: ['melee', 'pistol', 'rifle', 'shotgun', 'smg', 'heavy'], srv: ['lockpick', 'stealth', 'medical', 'craft', 'survival', 'trade'] };
const V13_SKILL_IDS = V13_SKILL_GROUP.cbt.concat(V13_SKILL_GROUP.srv);
const V13_SKILL_LABEL = { melee: '近战熟练', pistol: '手枪 / 左轮熟练', rifle: '步枪 / 精确熟练', shotgun: '霰弹枪熟练', smg: '冲锋枪 / 自动武器', heavy: '弩 / 重武器', lockpick: '开锁', stealth: '潜行 / 隐蔽', medical: '医疗 / 急救', craft: '制作 / 维修', survival: '生存 / 搜刮', trade: '交易 / 交涉' };
// 里程碑（Lv.3 / 6 / 10）：全部为真实生效的数值 / 机制（见下方 v13* 钩子函数）
const V13_MS = {
  melee:    { 3: ['连击·击退增强', '击退力度 +15.0%；连击第 2 段伤害 +8.0%'], 6: ['重击破甲', '过顶重击无视 50.0% 丧尸护甲'], 10: ['横扫', '挥砍距离 +0.5m；重击 / 斧 / 大锤横扫身前身后全部目标'] },
  pistol:   { 3: ['快速换弹', '装填时间 −20.0%'], 6: ['防卡壳·精准', '手枪故障率 −75.0%，散布 −15.0%'], 10: ['快速连射', '半自动手枪射击间隔 −14.0%'] },
  rifle:    { 3: ['后坐力降低', '后坐力 −25.0%'], 6: ['穿透增强', '子弹穿透 +1'], 10: ['弱点伤害', '爆头暴击伤害 ×2.5（原 ×2.15）'] },
  shotgun:  { 3: ['近距击退', '4.0m 内命中击退 +35.0%'], 6: ['弹药节省', '20.0% 概率不消耗弹药'], 10: ['群体硬直', '每颗弹丸使命中目标硬直 +0.35s'] },
  smg:      { 3: ['射速控制', '散布 −15.0%'], 6: ['弹药节省', '25.0% 概率不消耗弹药'], 10: ['可靠供弹', '故障率 −65.0%'] },
  heavy:    { 3: ['重武专精', '破拆大锤 / 弩 伤害 +12.0%'], 6: ['破甲重击', '弩穿透 +1；大锤击退 +25.0%'], 10: ['蓄势待发', '大锤挥砍距离 +0.3m；弩装填 −25.0%'] },
  lockpick: { 3: ['绿区更宽', '开锁绿区宽度 +25.0%'], 6: ['失败不卡锁', '失败卡锁概率 −60.0%'], 10: ['降级·静音', '开锁判定 +1 级（高等级锁降级处理），开锁噪音 −50.0%'] },
  stealth:  { 3: ['背刺', '背刺伤害 +25.0%'], 6: ['噪音降低', '移动 / 攻击噪音 −20.0%'], 10: ['暗杀', '背刺伤害再 ×1.6（合计 +100.0%）'] },
  medical:  { 3: ['读条缩短', '医疗读条 −20.0%'], 6: ['抗感染', '治疗效果 +2 点，感染抗性 +15.0%'], 10: ['低血自救', '生命 <30% 时医疗读条 −40.0%、额外治疗 +3 点'] },
  survival: { 3: ['搜刮发现', '搜刮发现 +8.0%'], 6: ['尸潮预警·节食', '饱腹消耗再 −10.0%，威胁积累 −6.0%'], 10: ['稀有保底', '稀有物资概率再 +10.0%'] },
  craft:    { 3: ['省料', '维修材料消耗 −10.0%'], 6: ['高级配方·改装', '制作判定视作 制作 Lv.+1（解锁高级配方 / 改装）'], 10: ['高效维修', '维修材料消耗再 −20.0%，单次维修上限 +10.0%'] },
  trade:    { 3: ['讨价还价', '商人折扣 −6.0%（累计 −2.0%/级）'], 6: ['人脉', '任务经验额外 +10.0%，领取任务声望 +1'], 10: ['大客户', '领取任务额外获得 绷带 ×1，商人折扣再 −10.0%'] }
};
function v13MsOn(id, lv, th) { return (lv || 0) >= th; }
function v13SkillName(id) { return V13_SKILL_LABEL[id] || id; }
function v13SkillCost(id) { const lv = skillLv(id); return lv >= MAX_SKILL ? null : SKILL_COSTS[lv]; }
function v13SkillEff(id, lv) {
  lv = lv || 0; const p = (v) => nf1(v) + '%';
  switch (id) {
    case 'melee': return `近战伤害 +${p(lv * 12)} · 耐久消耗 −${p(Math.min(35, lv * 3.5))} · 击退 ${lv >= 3 ? '+15.0%' : '+0.0%'}`;
    case 'pistol': return `伤害 +${p(lv * 8)} · 散布 −${p(lv * 5)} · 换弹 −${p(Math.min(30, lv * 3))}`;
    case 'rifle': return `伤害 +${p(lv * 10)} · 散布 −${p(lv * 5)} · 换弹 −${p(Math.min(30, lv * 3))}`;
    case 'shotgun': return `伤害 +${p(lv * 10)} · 散布 −${p(lv * 4)} · 硬直 ${lv >= 10 ? '+0.35s' : '+0.0s'}`;
    case 'smg': return `伤害 +${p(lv * 7)} · 散布 −${p(lv * 5)} · 故障 −${p(lv * 6)}`;
    case 'heavy': return `大锤 / 弩 伤害 +${p(lv * 6 + (lv >= 3 ? 12 : 0))} · 弩装填 −${p(lv * 2.5)}`;
    case 'lockpick': return `开锁判定 +${Math.floor(lv / 2) + (lv >= 10 ? 1 : 0)} · 绿区 +${p(lv * 1.5)} · 卡锁 −${p(lv * 4 + (lv >= 6 ? 60 : 0))}`;
    case 'stealth': return `噪音 −${p(lv * 5 + (lv >= 6 ? 20 : 0))} · 背刺 +${p(lv * 6 + (lv >= 3 ? 25 : 0) + (lv >= 10 ? 60 : 0))} · 被发现 −${p(lv * 4)}`;
    case 'medical': return `读条 −${p(lv * 4 + (lv >= 3 ? 20 : 0))} · 治疗 +${p(lv * 3)} · 抗感染 +${p(lv * 3 + (lv >= 6 ? 15 : 0))}`;
    case 'craft': return `成功率 +${p(lv * 3)} · 维修省料 −${p(lv * 3 + (lv >= 3 ? 10 : 0) + (lv >= 10 ? 20 : 0))}`;
    case 'survival': return `饱腹 −${p(lv * 6 + (lv >= 6 ? 10 : 0))} · 搜刮发现 +${p(lv * 4 + (lv >= 3 ? 8 : 0))} · 威胁 −${p(lv * 3 + (lv >= 6 ? 6 : 0))}`;
    case 'trade': return `任务经验 +${p(lv * 4 + (lv >= 6 ? 10 : 0))} · 声望 +${lv >= 6 ? 1 : 0} · 折扣 −${p(lv * 2 + (lv >= 3 ? 6 : 0) + (lv >= 10 ? 10 : 0))}`;
  }
  return '';
}
function v13LearnSkill(id) {
  if (!V13_SKILL_IDS.includes(id)) return false;
  const cur = skillLv(id); if (cur >= MAX_SKILL) { Sfx.deny(); return false; }
  const cost = SKILL_COSTS[cur]; const have = S.skillPoints || 0;
  if (have < cost) { Sfx.deny(); showToast(`技能点不足：「${v13SkillName(id)}」升到 Lv.${cur + 1} 需要 ${cost} 点，还差 ${cost - have} 点`, 2.0); return false; }
  S.skillPoints = have - cost; S.skills[id] = cur + 1;
  const ms = V13_MS[id] && V13_MS[id][cur + 1];
  Sfx.good(); showToast(`「${v13SkillName(id)}」升到 Lv.${cur + 1}（消耗 ${cost} 点）` + (ms ? ` · 解锁里程碑「${ms[0]}」：${ms[1]}` : ''), 2.6);
  if (ms) { V13.flashTxt = `技能里程碑 · ${v13SkillName(id)} Lv.${cur + 1} 「${ms[0]}」`; V13.flashT = 2.4; }
  saveGame(); return true;
}

// ------------------------------ 2) 属性深化 + 派生属性 ------------------------------
const V13_ATTR_DESC = {
  str: { name: '力量', per: '近战伤害 +12.0% / 点 · 负重上限 +3.0kg / 点 · 推搡破门 +3.0% / 点 · 重武器后坐力 −2.0% / 点' },
  con: { name: '体质', per: '生命 +10.0 / 点 · 体力 +6.0 / 点 · 饱腹消耗 −3.0% / 点 · 防咬 +2.0 / 点 · 感染抗性 +3.0% / 点 · 流血抗性 +2.0% / 点' },
  per: { name: '感知', per: '暴击率 +2.5% / 点 · 远程散布 −1.5% / 点 · 搜刮发现 +2.0% / 点 · 锁芯绿区 +1.2% / 点' },
  int: { name: '智力', per: '升级技能点 +10.0% / 点 · 开锁绿区 +1.2% / 点 · 制作成功率 +1.2% / 点 · 医疗读条 −2.0% / 点 · 改装等级 +1 / 4 点' },
  luk: { name: '运气', per: '稀有物资 +2.5% / 点 · 好物概率 +3.0% / 点 · 武器故障 −1.5% / 点 · 开锁防卡死 +1.0% / 点 · 暴击 / 闪避 +1.0% / 点' }
};
function v13InfRes() { const con = (S.attrs && S.attrs.con) || 0; return clamp(con * 0.03 + (skillLv('medical') >= 6 ? 0.15 : 0), 0, 0.75); }
function v13LootFindBonus() { const per = (S.attrs && S.attrs.per) || 0; const sv = skillLv('survival'); return per * 0.02 + (sv >= 3 ? 0.08 : 0) + (sv >= 10 ? 0.10 : 0); }
function v13CraftChanceBonus() { return skillLv('craft') * 0.03; }
function v13RepairCostMul() { const c = skillLv('craft'); return (c >= 3 ? 0.90 : 1) * (c >= 10 ? 0.80 : 1); }
function v13HungerSkillMul() { return skillLv('survival') >= 6 ? 0.90 : 1; }
function v13ThreatSkillMul() { return skillLv('survival') >= 6 ? 0.94 : 1; }
function v13QuestXp(xp) { const tv = skillLv('trade'); return Math.round((xp || 0) * (1 + 0.04 * tv + (tv >= 6 ? 0.10 : 0))); }
function v13TradeReward(q, got) { const tv = skillLv('trade'); if (tv >= 6) { S.rep = (S.rep || 0) + 1; } if (tv >= 10) { const g = grantLoot('bandage', 1); if (g) got.push(g); } }
function v13Derived() {
  const a = S.attrs || { str: 0, con: 0, per: 0, int: 0, luk: 0 };
  const gunId = S.weaponId && WEAPONS[S.weaponId] && WEAPONS[S.weaponId].kind === 'gun' ? S.weaponId : 'pistol';
  const spr = WEAPONS[gunId].spread ? spreadOf(gunId) / WEAPONS[gunId].spread : 1; const rcl = (recoilOf(gunId) / (WEAPONS[gunId].recoil || 0.1));
  const lk = lockParams({ lock: 1 });
  return [
    ['生命上限', nf1(maxHp()) + ' HP', `体质 ${a.con} × 10.0 + 职业 / 天赋 / 专精`],
    ['体力上限', nf1(stamMax()), `体质 ${a.con} × 6.0 · 力量 ${a.str} × 4.0 · 感知 ${a.per} × 2.0`],
    ['负重上限', nf1(carryCap()) + ' kg', `当前 ${nf1(bagWeight())} kg · 力量 ${a.str} × 3.0 + 天赋 / 专精`],
    ['近战倍率', '×' + nf1(damageMul('bat')), `力量 ${a.str} × 12.0% · 近战熟练 Lv.${skillLv('melee')}`],
    ['暴击率', nf1(clamp(critChance() + (typeof v12CritBonus === 'function' ? v12CritBonus() : 0), 0, 1) * 100) + '%', `感知 ${a.per} × 2.5% + 职业 / 天赋`],
    ['远程修正', `散布 ×${nf1(spr)} · 后坐力 ×${nf1(rcl)}`, `感知 ${a.per} · 智力 ${a.int} · 枪械熟练`],
    ['开锁修正', `绿区 ${nf1(lk.green * 100)}% · 判定 +${Math.floor(lk.eff)}`, `开锁 Lv.${skillLv('lockpick')} · 智力 ${a.int} · 感知 ${a.per}`],
    ['搜刮发现', '+' + nf1(v13LootFindBonus() * 100) + '%', `感知 ${a.per} × 2.0% · 生存 / 搜刮 Lv.${skillLv('survival')}`],
    ['感染抗性', nf1(v13InfRes() * 100) + '%', `体质 ${a.con} × 3.0% · 医疗 Lv.${skillLv('medical')}`],
    ['维修效率', `材料 ×${nf1(v13RepairCostMul())} · 制作 ${nf1((craftInfo({ wb: 1, craft: 0, cost: {} }).chance || 0.8) * 100)}%`, `制作 / 维修 Lv.${skillLv('craft')} · 智力 ${a.int}`],
    ['装备评分', nf1(gearScore()), '护具 / 武器 / 背包实时合计'],
    ['背包 / 负重', `${bagUsed()}/${bagCap()} 格`, `${nf1(bagWeight())}/${nf1(carryCap())} kg · 徒手 0 格 0 重`]
  ];
}

// ------------------------------ 3) 属性 / 技能 洗点（首次免费，之后 笔记×1 或 零件×3） ------------------------------
function v13EnsureState(st) {
  st = st || S; if (!st.v13 || typeof st.v13 !== 'object') st.v13 = {};
  const v = st.v13;
  if (!Array.isArray(v.safeDrops)) v.safeDrops = [];
  if (!v.locks || typeof v.locks !== 'object') v.locks = {};
  if (!v.base && st.attrs) v.base = { str: st.attrs.str || 0, con: st.attrs.con || 0, per: st.attrs.per || 0, int: st.attrs.int || 0, luk: st.attrs.luk || 0 };
  if (!v.uidSeq) v.uidSeq = 1;
  if (!st.skills) st.skills = {};
  return v;
}
function v13SpentAttr() { const b = v13EnsureState(S).base, a = S.attrs || {}; return ['str', 'con', 'per', 'int', 'luk'].reduce((n, k) => n + Math.max(0, (a[k] || 0) - (b[k] || 0)), 0); }
function v13SpentSkill() { let n = 0; for (const id of V13_SKILL_IDS) { const lv = skillLv(id); for (let i = 0; i < lv; i++) n += SKILL_COSTS[i]; } return n; }
function v13RespecCost() { return S.flags && S.flags.v13AttrRespecUsed ? { note: 1 } : null; }
function v13RespecAttrSkills() {
  const spentA = v13SpentAttr(), spentS = v13SpentSkill();
  if (spentA + spentS <= 0 && !(S.attrPoints > 0)) { Sfx.deny(); showToast('没有已投入的属性 / 技能点，无需洗点', 1.6); return false; }
  if (S.flags.v13AttrRespecUsed) {
    const hasNote = (S.bag.book || 0) + (S.stash.book || 0) >= 1;
    if (hasNote) { if ((S.bag.book || 0) > 0) takeItem('book', 1); else takeFromStash('book', 1); }
    else if ((S.bag.parts || 0) + (S.stash.parts || 0) >= 3) { let need = 3; const b = Math.min(need, S.bag.parts || 0); if (b > 0) { takeItem('parts', b); need -= b; } if (need > 0) takeFromStash('parts', need); }
    else { Sfx.deny(); showToast('洗点需要 幸存者笔记 ×1 或 零件 ×3（背包 + 储物箱）', 2.0); return false; }
  }
  const v = v13EnsureState(S); S.attrs = Object.assign({}, v.base);
  S.attrPoints = (S.attrPoints || 0) + spentA;
  for (const id of V13_SKILL_IDS) S.skills[id] = 0;
  S.skillPoints = (S.skillPoints || 0) + spentS;
  S.flags.v13AttrRespecUsed = true;
  S.hp = Math.min(S.hp, maxHp()); S.stamina = Math.min(S.stamina, stamMax());
  Sfx.levelup && Sfx.levelup(); V13.flashTxt = `已洗点：返还 属性点 ×${spentA} · 技能点 ×${spentS}（派生属性已重新计算）`; V13.flashT = 2.6;
  showToast(`洗点完成：返还 属性点 ×${spentA}、技能点 ×${spentS}；首次免费，之后每次消耗 笔记×1 或 零件×3`, 2.8);
  saveGame(); return true;
}
function v13SpendAttr(id) {
  if (!V13_ATTR_DESC[id] || !S.attrPoints || S.attrPoints <= 0 || (S.attrs[id] || 0) >= MAX_ATTR) { Sfx.deny(); showToast(S.attrPoints <= 0 ? '没有可用属性点（升级获得）' : `「${V13_ATTR_DESC[id].name}」已达上限 ${MAX_ATTR}`, 1.6); return false; }
  S.attrs[id] += 1; S.attrPoints -= 1; if (id === 'con') S.hp = Math.min(maxHp(), S.hp + 10);
  Sfx.good(); saveGame(); return true;
}

// ------------------------------ 4) 堆叠上限 / 背包与储物箱扩容 / 配方 ------------------------------
(function () {
  for (const k in ITEMS) {
    const it = ITEMS[k]; const kind = it.kind; let cap = 1;
    if (k === 'book') cap = 20;
    else if (/^ammo9$|^ammo357$|^ammo556$/.test(k)) cap = 120;
    else if (/^ammo12$|^bolt$/.test(k)) cap = 60;
    else if (kind === 'mat') cap = 99;
    else if (kind === 'food') cap = 15;
    else if (kind === 'med') cap = 10;
    else if (kind === 'note') cap = 20;
    else if (kind === 'tool' || kind === 'bp' || kind === 'quest') cap = 1;
    else cap = Math.max(10, Math.min(99, it.stack || 10));
    STACK[k] = cap; it.stack = cap;
  }
  // 安全屋储物箱初始容量 28 格（Lv.1~5：28 / 40 / 56 / 72 / 88）
  const caps = [28, 40, 56, 72, 88]; for (let i = 0; i < caps.length; i++) STASH_CAP[i] = caps[i];
  // 背包升级配方：登山包 / 军用背包（工作台 Lv.2 / Lv.3，制作 Lv.1 / Lv.3）
  const bagRecipes = [
    { id: 'bag_hiking', cat: 'gear', name: '背包升级 · 登山包（容量 20 格）', out: 'armor:hiking', cnt: 1, cost: { cloth: 6, parts: 6, ducttape: 2 }, wb: 2, craft: 1, desc: '帆布挎包 → 双肩书包 → 登山包：背包容量 +8 格（相对帆布包），更耐用的背部护具' },
    { id: 'bag_milpack', cat: 'gear', name: '背包升级 · 军用背包（容量 24 格）', out: 'armor:milpack', cnt: 1, cost: { cloth: 8, parts: 10, metal: 4, chip: 2 }, wb: 3, craft: 3, desc: '登山包 → 军用背包：背包容量 +12 格（相对帆布包），稀有级护甲 +1 / 防咬 +2' }
  ];
  for (const r of bagRecipes) if (!RECIPES.some(x => x.id === r.id)) RECIPES.push(r);
})();

// ------------------------------ 5) 锁定 / 引用解析 / 名称 ------------------------------
function v13Uid(inst) { const v = v13EnsureState(S); if (inst && !inst.uid) inst.uid = 'u' + (v.uidSeq++); return inst ? inst.uid : ''; }
function v13Ref(key) {
  let s = String(key == null ? '' : key); const i = s.indexOf('|'); if (i >= 0) s = s.slice(i + 1);
  if (s.startsWith('w:')) return { t: 'w', id: s.slice(2) };
  if (s.startsWith('a:eq:')) { const slot = s.slice(5); return S.gear[slot] ? { t: 'a', key: s, slot, eq: true, inst: S.gear[slot] } : null; }
  if (s.startsWith('a:')) { const idx = Number(s.slice(2)); const bag = v7ArmorBag(); return bag[idx] ? { t: 'a', key: s, idx, inst: bag[idx] } : null; }
  if (s.startsWith('k:')) return ITEMS[s.slice(2)] ? { t: 'item', k: s.slice(2) } : null;
  if (ITEMS[s]) return { t: 'item', k: s };
  return null;
}
function v13RefName(ref) {
  if (!ref) return '';
  if (ref.t === 'w') return WEAPONS[ref.id] ? WEAPONS[ref.id].name : ref.id;
  if (ref.t === 'a') { const inst = ref.eq ? S.gear[ref.slot] : (ref.inst || v7ArmorBag()[ref.idx]); return inst && ARMOR_DEFS[inst.def] ? ARMOR_DEFS[inst.def].name : '护具'; }
  return ITEMS[ref.k] ? ITEMS[ref.k].name : ref.k;
}
function v13RefKey(ref) { if (!ref) return ''; if (ref.t === 'w') return 'w:' + ref.id; if (ref.t === 'a') { const inst = ref.eq ? S.gear[ref.slot] : ref.inst; return 'a:' + v13Uid(inst); } return 'k:' + ref.k; }
function v13LockKey(ref) { return v13RefKey(ref); }
function v13IsLocked(ref) { if (!ref) return false; return !!v13EnsureState(S).locks[v13LockKey(ref)]; }
function v13Unlock(ref) { const v = v13EnsureState(S); const k = v13LockKey(ref); if (v.locks[k]) { delete v.locks[k]; return true; } return false; }
function v13ToggleLock(ref) {
  if (!ref) return false; const v = v13EnsureState(S); const k = v13LockKey(ref);
  if (v.locks[k]) { delete v.locks[k]; showToast(`已解锁「${v13RefName(ref)}」`, 1.4); }
  else { v.locks[k] = 1; showToast(`已锁定「${v13RefName(ref)}」：不会被误丢 / 误分解 / 拆分`, 1.8); }
  Sfx.click && Sfx.click(); saveGame(); return true;
}

// ------------------------------ 6) 丢弃 / 分解 ------------------------------
const V13_NODROP = ['clue_p', 'clue_h', 'clue_c', 'relic_badge', 'relic_note', 'relic_ring'];
function v13CanDrop(ref, silent) {
  if (!ref) return false;
  if (ref.t === 'item') { const it = ITEMS[ref.k]; if (!it) return false;
    if (it.kind === 'quest' || it.kind === 'bp' || V13_NODROP.includes(ref.k)) { if (!silent) { Sfx.deny(); showToast(`「${it.name}」是任务 / 钥匙 / 剧情关键道具：不可丢弃、不可分解、死亡不掉落`, 2.2); } return false; } }
  if (v13IsLocked(ref)) { if (!silent) { Sfx.deny(); showToast(`「${v13RefName(ref)}」已锁定：先在右键菜单 / 详情里点「解锁」`, 2.0); } return false; }
  return true;
}
function v13DropAskNeeded(ref) {
  if (!ref) return false;
  if (ref.t === 'w') { const st = S.weapons[ref.id], w = WEAPONS[ref.id]; return !!(st && w && ((st.lv || 1) >= 4 || (w.score || 0) >= 24)); }
  if (ref.t === 'a') { const inst = ref.eq ? S.gear[ref.slot] : ref.inst; const d = inst && ARMOR_DEFS[inst.def]; return !!(d && (d.rarity === '史诗' || d.rarity === '稀有' || (d.score || 0) >= 20)); }
  return false;
}
function v13DropText(d) {
  if (d.wid) return WEAPONS[d.wid] ? WEAPONS[d.wid].name : d.wid;
  if (d.arm) return ARMOR_DEFS[d.arm.def] ? ARMOR_DEFS[d.arm.def].name : '护具';
  return ITEMS[d.k] ? ITEMS[d.k].name + ((d.n || 1) > 1 ? '×' + d.n : '') : d.k;
}
function v13DropCol(d) { if (d.wid && WEAPONS[d.wid]) { const st = S.weapons[d.wid]; return QUAL_COL[(d.winst && d.winst.lv) || 1] || '#ffd66a'; } if (d.arm && ARMOR_DEFS[d.arm.def]) return RARITY_COL[ARMOR_DEFS[d.arm.def].rarity] || '#ffd66a'; return ITEMS[d.k] ? ITEMS[d.k].color : '#ffd66a'; }
function v13PushDrop(kind, data, v) {
  v = v || v13EnsureState(S);
  const name = kind === 'item' ? (ITEMS[data.k] ? ITEMS[data.k].name + ((data.n || 1) > 1 ? '×' + data.n : '') : data.k) : kind === 'w' ? WEAPONS[data.id].name : ARMOR_DEFS[data.inst.def].name;
  if (S.sceneId === 'safehouse') { v.safeDrops.push(Object.assign({ kind, t: S.day || 1 }, data)); if (v.safeDrops.length > 40) v.safeDrops.shift(); showToast(`「${name}」已丢到安全屋回收区（储物箱旁 · 可随时取回，不会消失）`, 2.0); return 'safe'; }
  const d = { x: clamp(P.x + (Math.random() < 0.5 ? -0.4 : 0.4), 1.9, SCENES[S.sceneId].length - 0.8), y: 1.1, vx: rand(-1.2, 1.2), vy: rand(1.6, 2.6), rot: 0, spin: rand(-4, 4), t: 0, life: 90, taken: false, magnet: false, fromPlayer: true, cool: 0.9 };
  if (kind === 'item') { d.k = data.k; d.n = data.n; } else if (kind === 'w') { d.wid = data.id; d.winst = data.inst; } else { d.arm = data.inst; }
  FX.drops.push(d); showToast(`「${name}」已丢在脚下：可再次拾取，离开场景后回收消失`, 2.0);
  return 'wild';
}
function v13DropRef(ref) {
  if (ref && ref.t === 'a' && !ref.eq && !ref.inst) ref = v13Ref(ref.key || ('a:' + ref.idx));
  if (!ref) return false; const v = v13EnsureState(S); let res = null;
  if (ref.t === 'item') {
    const k = ref.k, n = S.bag[k] || 0; if (n <= 0) return false;
    delete S.bag[k]; res = v13PushDrop('item', { k, n }, v);
    if (S.invSel === k) S.invSel = null; if (S.dropAsk) S.dropAsk = null;
  } else if (ref.t === 'w') {
    const id = ref.id, st = S.weapons[id]; if (!st || !st.owned) return false;
    const wasCur = S.weaponId === id; const inst = { lv: st.lv || 1, affix: st.affix || null, dur: st.dur, mag: st.mag || 0 };
    st.owned = false; st.mag = 0;
    if (wasCur) { const nx = v12CarriedMelee()[0] || 'fists'; equipWeapon(nx); S.lastMelee = nx === 'fists' ? null : nx; }   // 先自动卸下并清空当前武器槽
    if (S.lastMelee === id) S.lastMelee = null;
    res = v13PushDrop('w', { id, inst }, v);
    if (S.invSel === 'w:' + id) S.invSel = null; if (V12 && V12.eqSel === 'w:' + id) V12.eqSel = null;
  } else if (ref.t === 'a') {
    const d = ARMOR_DEFS[ref.eq ? (S.gear[ref.slot] || {}).def : (ref.inst && ref.inst.def)]; if (!d) return false;
    let inst = null;
    if (ref.eq) { inst = S.gear[ref.slot]; if (!inst) return false; S.gear[ref.slot] = null; }   // 先自动卸下并清空对应槽位
    else { const bag = v7ArmorBag(); const i = bag.indexOf(ref.inst); if (i < 0) return false; inst = bag.splice(i, 1)[0]; }
    res = v13PushDrop('a', { inst }, v);
    if (S.invSel === ref.key || (String(S.invSel).startsWith('a:'))) { if (S.invSel === ref.key) S.invSel = null; }
    if (V12 && V12.eqSel === ref.key) V12.eqSel = null;
  }
  if (res) { Sfx.drop && Sfx.drop(); saveGame(); }
  return !!res;
}
function v13ActDrop(key, force) {
  const ref = v13Ref(key); if (!ref) return false;
  if (!v13CanDrop(ref)) return false;
  if (!force && v13DropAskNeeded(ref) && S.dropAsk !== 'x:' + v13RefKey(ref)) {
    S.dropAsk = 'x:' + v13RefKey(ref); Sfx.click && Sfx.click();
    showToast(`「${v13RefName(ref)}」是稀有 / 高价值物品：再点一次确认丢弃${ref.eq || (ref.t === 'w' && S.weaponId === ref.id) ? '（会先自动卸下并清空槽位）' : ''}`, 2.6);
    return false;
  }
  S.dropAsk = null; return v13DropRef(ref);
}
// 分解：按稀有度 + 耐久返还 废铁 / 零件 / 布料 / 胶带（低耐久略低，但不清零）
function v13SalvageYield(ref) {
  if (!ref) return null;
  const out = {}; const add = (k, n) => { if (n > 0) out[k] = (out[k] || 0) + n; };
  if (ref.t === 'w') {
    const w = WEAPONS[ref.id], st = S.weapons[ref.id]; if (!w || !st || !st.owned) return null; if (w.kind === 'melee' && ref.id === 'bat' && false) return null;
    const lv = st.lv || 1; const mx = wDurMax ? wDurMax(ref.id) : (w.kind === 'melee' ? w.durMax : 100); const ratio = clamp((st.dur || 0) / Math.max(1, mx), 0, 1); const f = 0.55 + 0.45 * ratio;
    const base = 0.8 + lv * 0.55;
    add('metal', Math.max(1, Math.round((w.kind === 'melee' ? base : base * 0.9) * f)));
    add('parts', Math.max(1, Math.round(base * (w.kind === 'melee' ? 0.75 : 1.15) * f)));
    if (w.kind === 'melee' || lv >= 3) add('cloth', Math.max(1, Math.round(0.5 + lv * 0.35 * f)));
    add('ducttape', Math.max(1, Math.round(Math.max(1, lv * 0.5) * f)));
    if (w.kind === 'gun' && (lv >= 3 || w.score >= 24)) add('chip', Math.max(1, Math.round(lv * 0.35 * f)));
  } else if (ref.t === 'a') {
    const inst = ref.eq ? S.gear[ref.slot] : ref.inst; const d = inst && ARMOR_DEFS[inst.def]; if (!d) return null;
    const rk = d.rarity === '史诗' ? 4 : d.rarity === '稀有' ? 3 : 1; const ratio = clamp(inst.dur / Math.max(1, durMaxOf(inst)), 0, 1); const f = 0.55 + 0.45 * ratio;
    add('metal', Math.max(1, Math.round((0.6 + rk * 0.5 + (d.weight || 0) * 0.25) * f)));
    add('cloth', Math.max(1, Math.round((0.8 + rk * 0.55 + (d.slot === 'backpack' ? 0.8 : 0)) * f)));
    if (rk >= 3) add('parts', Math.max(1, Math.round(rk * 0.6 * f)));
    add('ducttape', Math.max(1, Math.round((0.3 + rk * 0.3) * f)));
    if (rk >= 4 || d.cap) add('parts', Math.max(1, Math.round((d.cap ? 2 : 1) * f)));
  } else if (ref.t === 'item') {
    const it = ITEMS[ref.k]; if (!it) return null;
    if (it.kind === 'tool') { add('metal', 1); add('parts', 1); }
    else if (it.kind === 'note' || it.kind === 'book') { add('paper', 2); add('cloth', 1); }
    else return null;
  }
  return out;
}
function v13CanSalvage(ref) { if (!ref) return false; if (ref.t === 'item') { const it = ITEMS[ref.k]; return !!(it && (it.kind === 'tool' || it.kind === 'note')); } return ref.t === 'w' || ref.t === 'a'; }
function v13SalvageRef(ref) {
  if (ref && ref.t === 'a' && !ref.eq && !ref.inst) ref = v13Ref(ref.key || ('a:' + ref.idx));
  if (!ref) return false;
  if (!v13CanSalvage(ref)) { Sfx.deny(); showToast('该物品不能分解（武器 / 护具 / 工具 / 书籍可分解）', 1.8); return false; }
  if (ref.t === 'item') { const it = ITEMS[ref.k]; if (it.kind === 'quest' || it.kind === 'bp') { Sfx.deny(); showToast(`「${it.name}」是任务 / 图纸道具，不可分解`, 1.8); return false; } }
  if (v13IsLocked(ref)) { Sfx.deny(); showToast(`「${v13RefName(ref)}」已锁定：先解锁再分解`, 1.8); return false; }
  const y = v13SalvageYield(ref); if (!y) { Sfx.deny(); showToast('无法分解', 1.4); return false; }
  // 先腾格：材料堆叠合并，放不下的进回收区 / 提示
  const name = v13RefName(ref); const v = v13EnsureState(S);
  if (ref.t === 'w') { const st = S.weapons[ref.id]; if (!st || !st.owned) return false; const wasCur = S.weaponId === ref.id; st.owned = false; st.mag = 0; if (wasCur) { const nx = v12CarriedMelee()[0] || 'fists'; equipWeapon(nx); S.lastMelee = nx === 'fists' ? null : nx; } if (S.invSel === 'w:' + ref.id) S.invSel = null; if (S.lastMelee === ref.id) S.lastMelee = null; }
  else if (ref.t === 'a') { if (ref.eq) { if (!S.gear[ref.slot]) return false; S.gear[ref.slot] = null; } else { const bag = v7ArmorBag(); const i = bag.indexOf(ref.inst); if (i < 0) return false; bag.splice(i, 1); } if (S.invSel === ref.key) S.invSel = null; }
  else { const n = S.bag[ref.k] || 0; if (n <= 0) return false; takeItem(ref.k, 1); if (n <= 1 && S.invSel === ref.k) S.invSel = null; }
  const got = [];
  for (const k in y) { const n = y[k]; let left = n; const cap = STACK[k] || 99;
    let cur = S.bag[k] || 0; let room = bagCap() - (bagUsed() - (cur > 0 ? Math.ceil(cur / cap) : 0)); let can = Math.max(0, Math.min(left, room * cap - cur));
    if (can > 0) { S.bag[k] = cur + can; questPush('collect:' + k, can); left -= can; got.push(`${ITEMS[k].name}×${can}`); }
    if (left > 0) { v.safeDrops.push({ kind: 'item', k, n: left, t: S.day || 1 }); got.push(`${ITEMS[k].name}×${left}（背包满，已转入${S.sceneId === 'safehouse' ? '安全屋回收区' : '回收区'}）`); } }
  Sfx.craft && Sfx.craft(); V13.flashTxt = `分解「${name}」→ ${got.join(' · ')}`; V13.flashT = 1.8;
  showToast(`分解「${name}」：获得 ${got.join(' · ')}（背包 ${bagUsed()}/${bagCap()} 格 · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg）`, 2.6);
  saveGame(); return true;
}

// ------------------------------ 7) 回收区（安全屋持久）/ 地面掉落拾取 / 满格提示 ------------------------------
function v13TakeSafeDrop(idx) {
  const v = v13EnsureState(S); const sd = v.safeDrops[idx]; if (!sd) return false;
  if (sd.kind === 'item') { const can = bagCanTake(sd.k, sd.n); if (can <= 0) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：先腾出 ${Math.ceil(sd.n / STACK[sd.k] || 1)} 格（可丢弃 / 分解 / 存入储物箱）`, 2.2); return false; }
    const take = Math.min(can, sd.n); S.bag[sd.k] = (S.bag[sd.k] || 0) + take; questPush('collect:' + sd.k, take); sd.n -= take; if (sd.n <= 0) v.safeDrops.splice(idx, 1);
    Sfx.pickup && Sfx.pickup(); showToast(`取回 ${ITEMS[sd.k].name}×${take}` + (sd.n > 0 ? `（背包满，回收区还剩 ×${sd.n}）` : ''), 1.8); saveGame(); return true; }
  if (sd.kind === 'w') { const r = v13GiveWeaponInst(sd.id, sd.inst || {}); if (!r) return false; v.safeDrops.splice(idx, 1); Sfx.pickup && Sfx.pickup(); showToast(r, 2.2); saveGame(); return true; }
  const r = equipArmorInst(sd.inst); if (!r) return false; v.safeDrops.splice(idx, 1); Sfx.pickup && Sfx.pickup(); showToast(r, 2.2); saveGame(); return true;
}
function v13GiveWeaponInst(id, inst) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return null;
  if (!st.owned) { const need = v12WeaponGrids(id); if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${w.name} 需要 ${need} 格，先腾出空间`, 2.2); return null; } }
  st.owned = true; st.lv = inst.lv || st.lv || 1; st.affix = inst.affix !== undefined ? inst.affix : (st.affix || null); st.dur = clamp(inst.dur !== undefined ? inst.dur : st.dur, 0, wDurMax(id)); st.mag = inst.mag || 0; st.jammed = false;
  return `取回武器「${w.name}·${QUAL[st.lv]}」（耐久 ${nf1(st.dur)}/${nf1(wDurMax(id))} · 占 ${v12WeaponGrids(id)} 格）`;
}
function v13PromptBagFull(d) { V13.prompt = { d, name: v13DropText(d) }; if (d) d.life = Math.max(d.life || 0, 45); Sfx.deny(); }
function v13PromptLootFull(k, n) { V13.prompt = { k, n, name: ITEMS[k] ? ITEMS[k].name : k }; Sfx.deny(); }
function v13PickDrop(d) {
  if (d.cool > 0) return 'wait';
  if (d.wid) { if (!(S.weapons[d.wid] && S.weapons[d.wid].owned) && v12BagFree() < v12WeaponGrids(d.wid)) { v13PromptBagFull(d); return 'wait'; } const r = v13GiveWeaponInst(d.wid, d.winst || {}); if (r) { d.taken = true; FX.floaters.push({ x: P.x, y: 2.05, text: '+ ' + r, col: '#c8f0a0', t: 1.0, life: 1.0, size: 12.5 }); Sfx.pickup(); saveGame(); return 'taken'; } v13PromptBagFull(d); return 'wait'; }
  if (d.arm) { if (v12BagFree() < v12ArmorGrids(d.arm)) { v13PromptBagFull(d); return 'wait'; } const r = equipArmorInst(d.arm); if (r) { d.taken = true; FX.floaters.push({ x: P.x, y: 2.05, text: '+ ' + r, col: '#c8f0a0', t: 1.0, life: 1.0, size: 12 }); Sfx.pickup(); saveGame(); return 'taken'; } v13PromptBagFull(d); return 'wait'; }
  if (d.k && ITEMS[d.k]) { const n = d.n || 1; if (bagCanTake(d.k, n) < n) { v13PromptBagFull(d); return 'wait'; }
    const g = grantLootBase(d.k, n); if (g) { d.taken = true; FX.floaters.push({ x: P.x, y: 2.05, text: '+ ' + g, col: '#c8f0a0', t: 1.0, life: 1.0, size: 14 }); Sfx.pickup(); saveGame(); return 'taken'; } }
  return 'wait';
}
// grantLoot 包装：背包放不下时不静默失败，弹出紧凑选择（丢弃一件并拾取 / 只拿材料·高价值 / 放弃）
function grantLoot(k, n) {
  n = n || 1;
  if (ITEMS[k] && !V13_NODROP.includes(k) && typeof v13PromptLootFull === 'function') {
    if (bagCanTake(k, n) < n) { v13PromptLootFull(k, n); return null; }
  }
  return grantLootBase(k, n);
}
const V13_JUNK_RANK = { dirtywater: 0, rawfood: 1, powder: 2, wood: 3, herb: 4, cloth: 5, metal: 6, parts: 7, ducttape: 8, suppkit: 9, food: 10, cooked: 11, energybar: 12, cleanwater: 13, ammo12: 14, bolt: 15, ammo357: 16, ammo556: 17, ammo9: 18 };
function v13DropIsValuable(d) {
  if (d.wid) return (WEAPONS[d.wid].score || 0) >= 16 || ((d.winst && d.winst.lv) || 1) >= 3;
  if (d.arm) { const dd = ARMOR_DEFS[d.arm.def]; return dd && (dd.rarity !== '普通' || (dd.score || 0) >= 16); }
  const it = ITEMS[d.k]; if (!it) return false; return it.kind === 'mat' || /^ammo|^bolt$/.test(d.k) || it.kind === 'med' || it.kind === 'note';
}
function v13DropNeedGrids(d) { if (d.wid) return v12WeaponGrids(d.wid); if (d.arm) return v12ArmorGrids(d.arm); const cur = S.bag[d.k] || 0; const cap = STACK[d.k] || 1; return cur > 0 ? (Math.ceil((cur + (d.n || 1)) / cap) - Math.ceil(cur / cap)) : 1; }
function v13FindJunk(need) {
  const cands = [];
  for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n <= 0 || !ITEMS[k]) continue; const it = ITEMS[k];
    if (it.kind === 'quest' || it.kind === 'bp' || it.kind === 'tool' || it.kind === 'note' || V13_NODROP.includes(k)) continue;
    if (v13EnsureState(S).locks['k:' + k]) continue;
    cands.push({ k, rank: (V13_JUNK_RANK[k] !== undefined ? V13_JUNK_RANK[k] : 6), grids: Math.ceil(n / (STACK[k] || 1)) }); }
  cands.sort((a, b) => a.rank - b.rank || b.grids - a.grids);
  const picked = []; let freed = 0;
  for (const c of cands) { picked.push(c.k); freed += c.grids; if (freed >= need) break; }
  return freed >= need ? picked : null;
}
function v13PromptSolve(opt) {
  const pr = V13.prompt; if (!pr) return false; V13.prompt = null;
  if (opt === 'give') { if (pr.d) { pr.d.cool = 2.5; pr.d.life = Math.max(pr.d.life || 0, 30); } showToast(pr.d ? '已放弃拾取（物品留在脚下）' : '已放弃拾取', 1.4); return true; }
  if (opt === 'stash') {
    if (S.sceneId !== 'safehouse') { showToast('只能回到安全屋储物箱旁才能直接送入储物箱', 1.8); V13.prompt = pr; return false; }
    if (pr.k) { const got = addToStash(pr.k, pr.n); if (got >= pr.n) { showToast(`已直接送入储物箱：${ITEMS[pr.k].name}×${got}`, 1.8); Sfx.pickup && Sfx.pickup(); return true; } }
    V13.prompt = pr; return false;
  }
  if (opt === 'valuable') { const val = pr.d ? v13DropIsValuable(pr.d) : (ITEMS[pr.k].kind === 'mat' || /^ammo|^bolt$/.test(pr.k) || ITEMS[pr.k].kind === 'med' || ITEMS[pr.k].kind === 'note');
    if (!val) { if (pr.d) { pr.d.cool = 2.2; pr.d.life = Math.max(pr.d.life || 0, 30); } showToast(`「${pr.name}」不是材料 / 高价值物品，已放弃拾取`, 1.8); return true; } }
  // 'swap' 或 'valuable'（且是材料 / 高价值）：丢弃背包里最低价值的非锁定堆叠来腾格
  const need = pr.d ? Math.max(1, v13DropNeedGrids(pr.d)) : 1; const before = bagUsed();
  const junk = v13FindJunk(need);
  if (!junk || !junk.length) { showToast('背包里没有可丢弃的低价值物品（任务 / 锁定 / 书籍 / 装备均保留）：请先整理或存入储物箱', 2.4); V13.prompt = pr; return false; }
  for (const k of junk) { const n = S.bag[k] || 0; if (n > 0) { delete S.bag[k]; v13PushDrop('item', { k, n }, v13EnsureState(S)); } }
  const freed = before - bagUsed();
  if (pr.d) { pr.d.cool = 0; const r = v13PickDrop(pr.d); if (r !== 'taken') { showToast(`已丢弃 ${junk.length} 件（腾出 ${freed} 格）仍不够拾取，已放弃`, 2.0); V13.prompt = pr; return false; } return true; }
  if (pr.k) { const g = grantLootBase(pr.k, pr.n); if (g) { FX.floaters.push({ x: P.x, y: 2.05, text: '+ ' + g, col: '#c8f0a0', t: 1.0, life: 1.0, size: 13 }); Sfx.pickup(); saveGame(); return true; } V13.prompt = pr; return false; }
  return true;
}

// ------------------------------ 8) 一键整理 ------------------------------
const V13_TIDY_GRP = { mat: 0, med: 1, food: 2, ammo: 3, tool: 4, bp: 5, note: 6, quest: 7 };
function v13Tidy() {
  const grp = (k) => { const it = ITEMS[k]; if (!it) return 9; if (/^ammo|^bolt$/.test(k)) return 3; return V13_TIDY_GRP[it.kind] !== undefined ? V13_TIDY_GRP[it.kind] : 8; };
  const keys = ITEM_ORDER.slice(); keys.sort((a, b) => grp(a) - grp(b) || String(ITEMS[a].name || '').localeCompare(String(ITEMS[b].name || ''), 'zh'));
  ITEM_ORDER.length = 0; for (const k of keys) ITEM_ORDER.push(k);
  for (const src of [S.bag, S.stash]) for (const k of Object.keys(src)) if (!(src[k] > 0)) delete src[k];
  const stacks = ITEM_ORDER.reduce((n, k) => n + ((S.bag[k] || 0) > 0 ? Math.ceil(S.bag[k] / STACK[k]) : 0), 0);
  V13.tidyT = 1.4; Sfx.click && Sfx.click();
  showToast(`已一键整理：材料 → 药品 → 食物 → 弹药 → 工具 → 图纸 → 书籍 → 任务物品；相同物品合并堆叠（占用 ${stacks} 格 · ${bagUsed()}/${bagCap()} 格）`, 2.6);
  saveGame(); return true;
}

// ------------------------------ 9) 公式与钩子（技能里程碑 / 属性深化真实生效） ------------------------------
function v13WSkill(id) { const w = WEAPONS[id]; if (!w) return 'melee'; if (id === 'smg' || id === 'carbine') return 'smg'; if (id === 'crossbow' || id === 'sledge') return 'heavy'; return w.skill || 'melee'; }
function v13DmgSkillMul(id) {
  let m = 1; const w = WEAPONS[id]; if (!w || w.kind === 'melee') return m;
  const s = v13WSkill(id), lv = skillLv(s);
  if (s === 'smg') m *= 1 + 0.07 * lv;
  else if (s === 'heavy') m *= 1 + 0.06 * lv + (lv >= 3 ? 0.12 : 0);
  return m;
}
function spreadOf(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return 0.05; const sks = v13WSkill(id); const sk = skillLv(sks);
  let sp = w.spread || 0.05; if (st.mods && st.mods.sight) sp *= 0.7; if (st.mods && st.mods.stock) sp *= 0.8; if (st.affix === 'steady') sp *= 0.82;
  sp *= Math.max(0.45, 1 - sk * 0.05);
  sp *= Math.max(0.5, 1 - ((S.attrs && S.attrs.per) || 0) * 0.015);
  if (sks === 'pistol' && skillLv('pistol') >= 6) sp *= 0.85;
  if (sks === 'smg' && skillLv('smg') >= 3) sp *= 0.85;
  if (sks === 'shotgun') sp *= Math.max(0.5, 1 - skillLv('shotgun') * 0.04 * 0.25);
  if (S.rest < LOW_REST) sp += ((LOW_REST - S.rest) / LOW_REST) * 0.16;
  sp += painEff() * 0.0012; if (S.nausea > 0) sp += 0.02; sp += infectionStage() * 0.012;
  return sp;
}
function reloadTimeOf(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return 1; const sks = v13WSkill(id), pl = skillLv(sks);
  let t = (w.reload || 1) * Math.max(0.6, 1 - pl * 0.03) * (1 + painEff() * 0.0022 + S.fatigue * 0.0018) * v5ReloadMul();
  if (sks === 'pistol' && pl >= 3) t *= 0.80;
  if (sks === 'heavy' && pl >= 10 && id === 'crossbow') t *= 0.75;
  return t;
}
function recoilOf(id) {
  const w = WEAPONS[id]; if (!w) return 0.1; const st = S.weapons[id];
  let r = (w.recoil || 0.1) * (st && st.mods && st.mods.stock ? 0.65 : 1); const sks = v13WSkill(id);
  if (sks === 'rifle' && skillLv('rifle') >= 3) r *= 0.75;
  r *= Math.max(0.6, 1 - 0.02 * ((S.attrs && S.attrs.str) || 0));
  return r;
}
function jamChanceOf(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return 0; const sks = v13WSkill(id);
  let p = Math.max(0.002, (w.jamBase || 0.02) * (1 + (1 - st.dur / wDurMax(id)) * 2.2) * (1 - skillLv(sks) * 0.06));
  p *= Math.max(0.5, 1 - 0.015 * ((S.attrs && S.attrs.luk) || 0));
  if (sks === 'pistol' && skillLv('pistol') >= 6) p *= 0.25;
  if (sks === 'smg' && skillLv('smg') >= 10) p *= 0.35;
  return Math.max(0.0005, p);
}
function fireRateOf(id) { const w = WEAPONS[id], st = S.weapons[id]; let r = (w ? w.rate : 0.5) * (st && st.affix === 'rapid' ? 0.88 : 1); if (v13WSkill(id) === 'pistol' && skillLv('pistol') >= 10 && w && !w.auto) r *= 0.86; return r; }
function v13SaveAmmo(id) { const s = v13WSkill(id); if (s === 'shotgun' && skillLv('shotgun') >= 6) return Math.random() < 0.20; if (s === 'smg' && skillLv('smg') >= 6) return Math.random() < 0.25; return false; }
function v13PierceBonus(id) { const s = v13WSkill(id); if (s === 'rifle' && skillLv('rifle') >= 6) return 1; if (s === 'heavy' && id === 'crossbow' && skillLv('heavy') >= 6) return 1; return 0; }
function v13HeadMul(id) { return (v13WSkill(id) === 'rifle' && skillLv('rifle') >= 10) ? (2.5 / 2.15) : 1; }
function v13GunKnockMul(id, t) { let m = 1; const s = v13WSkill(id); if (s === 'shotgun' && skillLv('shotgun') >= 3 && t <= 4) m *= 1.35; if (id === 'crossbow' && skillLv('heavy') >= 6) m *= 1.2; return m; }
function v13PostGunHit(z, id, t) { if (!z) return; if (v13WSkill(id) === 'shotgun' && skillLv('shotgun') >= 10) z.stun = Math.max(z.stun || 0, 0.35); }
// 近战
function v13MeleeDmgMul(id, heavy, step) { let m = 1; const lv = skillLv('melee'); if (lv >= 3) { if (step === 2) m *= 1.08; if (heavy) m *= 1.06; } if (id === 'sledge') { const hv = skillLv('heavy'); m *= 1 + 0.06 * hv + (hv >= 3 ? 0.12 : 0); } return m; }
function v13SkillKnockMul(id, heavy) { let m = 1; if (skillLv('melee') >= 3) m *= 1.15; if (id === 'sledge' && skillLv('heavy') >= 6) m *= 1.25; return m; }
function v13ArmorPierceMul(heavy) { return (heavy && skillLv('melee') >= 6) ? 0.5 : 1; }
function v13SweepActive(id, heavy) { return skillLv('melee') >= 10 && (heavy || id === 'sledge' || id === 'axe'); }
function v13MeleeReachBonus(id, heavy) { let b = 0; if (skillLv('melee') >= 10) b += 0.5; if (id === 'sledge' && skillLv('heavy') >= 10) b += 0.3; return b; }
// 开锁（覆盖 lockParams：开锁技能 Lv.3/6/10 里程碑 + 感知/智力 每点效果）
function lockParams(node) {
  const tool = bestLockTool(node.lock); const L = node.lock; const lv = skillLv('lockpick');
  const eff = lv + tool.skillBonus + (lv >= 10 ? 1 : 0);   // Lv.10 降级：判定 +1 级
  const per = (S.attrs && S.attrs.per) || 0, int = (S.attrs && S.attrs.int) || 0;
  let green = clamp((0.34 - 0.045 * (L - 1)) * (1 + 0.6 * Math.max(0, eff - L)) + int * 0.012 + per * 0.012 + lv * 0.015, 0.07, 0.5) * tool.greenMul;
  green *= 1 + (S.cls === 'scav' ? 0.12 : 0) + v5T('scav_lock') * 0.12 + v5T('eng_lock') * 0.10 + v5T('rog_lock') * 0.04 + (S.cls === 'rogue' ? 0.10 : 0) + (lv >= 3 ? 0.25 : 0);
  let speed = (0.72 + 0.22 * (L - 1)) * (1 - 0.035 * Math.max(0, eff - L)) * tool.speedMul;
  speed *= 1 - v5T('rog_lock') * 0.08;
  const need = [0, 2, 3, 3, 4, 5][L];
  return { tool, L, eff, green: Math.min(0.70, green), speed, need };
}
function v13LockJamMul() { return skillLv('lockpick') >= 6 ? 0.40 : 1; }
function v13LockNoiseMul() { return skillLv('lockpick') >= 10 ? 0.50 : 1; }
// 医疗 / 潜行 / 生存 / 制作 / 交易 包装（包裹 p16a 的 v5* 版本）
function v5UseTimeMul(id) {
  let m = v5UseTimeMulBase(id); const it = ITEMS[id];
  if (it && (it.kind === 'med' || id === 'vitamins')) {
    const lv = skillLv('medical'); m *= Math.max(0.45, 1 - lv * 0.04 - ((S.attrs && S.attrs.int) || 0) * 0.02);
    if (lv >= 3) m *= 0.80; if (lv >= 10 && S.hp < maxHp() * 0.3) m *= 0.60;
  }
  return Math.max(0.2, m);
}
function v5HealBonus(id) {
  let b = v5HealBonusBase(id); const it = ITEMS[id], lv = skillLv('medical');
  if (it && it.kind === 'med') { b += lv * 1.5; if (lv >= 6) b += 2; if (lv >= 10 && S.hp < maxHp() * 0.3) b += 3; }
  return b;
}
function v5NoiseMul() { const lv = skillLv('stealth'); return clamp(v5NoiseMulBase() * Math.max(0.45, 1 - lv * 0.05 - (lv >= 6 ? 0.20 : 0)), 0.08, 1); }
function v5BackstabMul() { const lv = skillLv('stealth'); let m = v5BackstabMulBase() * (1 + 0.06 * lv); if (lv >= 3) m *= 1.25; if (lv >= 10) m *= 1.6; return m; }
function damageMul(wid) { return v12DamageMulBase(wid) * v13DmgSkillMul(wid); }

// ------------------------------ 10) 动作路由（在 v12 动作之前拦截新动作） ------------------------------
function v13OnAction(id, p) {
  if (typeof v18OnAction === 'function' && v18OnAction(id, p)) return true;
  if (typeof v17OnAction === 'function' && v17OnAction(id, p)) return true;
  if (typeof v16OnAction === 'function' && v16OnAction(id, p)) return true;
  if (typeof v19OnAction === 'function' && v19OnAction(id, p)) return true;
  if (typeof v14OnAction === 'function' && v14OnAction(id, p)) return true;
  switch (id) {
    case 'v13_charTab': V13.attrTab = p; Sfx.click && Sfx.click(); return true;
    case 'v13_derived': V13.derivedOpen = !V13.derivedOpen; Sfx.click && Sfx.click(); return true;
    case 'v13_attradd': v13SpendAttr(p); return true;
    case 'v13_learnskill': v13LearnSkill(p); return true;
    case 'v13_respec_ask': {
      if (v13SpentAttr() + v13SpentSkill() <= 0) { Sfx.deny(); showToast('没有已投入的属性 / 技能点，无需洗点', 1.5); return true; }
      if (V13.respecArm && gameT <= V13.respecArm) { V13.respecArm = 0; v13RespecAttrSkills(); }
      else { V13.respecArm = gameT + 5; Sfx.click && Sfx.click(); showToast('再点一次「确认洗点」：返还全部已投入的属性点 / 技能点（5.0 秒内有效）', 2.2); }
      return true;
    }
    case 'v13_cell': {
      const key = String(p); const ref = v13Ref(key);
      if (ref) { S.panel = 'inv'; S.invSrc = 'bag'; S.invSel = ref.t === 'item' ? ref.k : (ref.t === 'w' ? 'w:' + ref.id : ref.key || ('a:' + ref.idx)); S.dropAsk = null; Sfx.click && Sfx.click(); }
      return true;
    }
    case 'v13_act': {
      const a = String(p).split('|'); const act = a[0]; const key = a.slice(1).join('|'); const ref = v13Ref(key);
      if (act === 'drop') v13ActDrop(key, false);
      else if (act === 'salv') v13SalvageRef(ref);
      else if (act === 'lock') { if (ref && ref.t === 'a' && ref.eq) { ref.inst = S.gear[ref.slot]; } v13ToggleLock(ref); }
      else if (act === 'unequip') { if (ref && ref.t === 'a' && ref.eq) onAction('v7_unequip_a', ref.slot); else if (ref && ref.t === 'w') onAction('v8_equip_fists', null); }
      else if (act === 'equip') { if (ref && ref.t === 'a' && ref.idx !== undefined) onAction('v7_equip_a', ref.idx); else if (ref && ref.t === 'w') onAction('v7_equip_w', ref.id); }
      else if (act === 'use') { S.invSrc = 'bag'; S.invSel = ref ? ref.k : null; onAction('v7_use', null); }
      return true;
    }
    case 'v13_mctx': { const m = V13.menu; if (!m) return true; const it = m.items[+p]; V13.menu = null; if (it && !it.disabled && it.fn) { it.fn(); Sfx.click && Sfx.click(); } return true; }
    case 'v13_popt': v13PromptSolve(String(p)); return true;
    case 'v13_take': v13TakeSafeDrop(+p); return true;
    case 'v13_tidy': v13Tidy(); return true;
    case 'v13_recycle': V13.showRecycle = !V13.showRecycle; Sfx.click && Sfx.click(); return true;
    case 'v7_tidy': v13Tidy(); return true;
    case 'v12_deposit': v12DepositMats(V12.depAll ? 'all' : (V12.depAmmo ? 'mat_ammo' : 'mat')); return true;
    case 'v13_salv_a': { const ref = v13Ref('a:' + p); v13SalvageRef(ref); return true; }
    case 'v13_lock_a': { const ref = v13Ref('a:' + p); if (ref) v13ToggleLock(ref); return true; }
    case 'v13_drop_a': { v13ActDrop('a:' + p, false); return true; }
    case 'v13_skill': v13LearnSkill(p); return true;
    case 'v13_attr': v13SpendAttr(p); return true;
    case 'skill': if (V13_SKILL_IDS.includes(p)) { v13LearnSkill(p); return true; } return false;
    case 'attr': if (V13_ATTR_DESC[p]) { v13SpendAttr(p); return true; } return false;
  }
  return false;
}
function v13PreKeys() {
  if (!justPressed.has('Escape')) return false;
  if (V13.showRecycle && S.panel === 'stash') { V13.showRecycle = false; Sfx.click && Sfx.click(); return true; }
  if (V13.menu) { V13.menu = null; Sfx.click && Sfx.click(); return true; }
  if (V13.prompt) { V13.promptSolve('give'); return true; }
  return false;
}
function v13BlockAttack() { return !!(V13.prompt || V13.menu); }
function v13RightClick(x, y) {
  const ref = function (rt) { return rt && rt.x <= x && x <= rt.x + rt.w && rt.y <= y && y <= rt.y + rt.h; };
  if (V13.menu) { const m = V13.menu; if (ref(m.rect)) { const idx = m.items.findIndex(it => x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h); const it = m.items[idx]; V13.menu = null; if (it && !it.disabled && it.fn) { it.fn(); Sfx.click && Sfx.click(); } return true; } V13.menu = null; return true; }
  if (V13.prompt) return true;
  if (!S.panel) return false;
  if (S.panel === 'inv' || S.panel === 'stash' || S.panel === 'equip' || S.panel === 'char') {
    let hit = null; for (let i = hot.length - 1; i >= 0; i--) { const h = hot[i]; if (h.disabled || !ref(h)) continue;
      if (h.id === 'v7_sel' || h.id === 'v12_eqsel' || h.id === 'v13_cell') { hit = h; break; } }
    if (!hit) { V13.menu = null; return true; }
    let key = String(hit.payload); if (hit.id === 'v12_eqsel' && !key.startsWith('w:') && !key.startsWith('a:')) key = 'w:' + key; if (hit.id === 'v12_eqsel' && key === 'w:fists') return true;
    const rf = v13Ref(key); if (!rf) return true;
    if (S.panel === 'stash' && hit.id === 'v7_sel' && String(hit.payload).startsWith('stash|')) { S.invSel = String(hit.payload).split('|')[1]; S.invSrc = 'stash'; return true; }
    S.invSrc = 'bag'; S.invSel = rf.t === 'item' ? rf.k : (rf.t === 'w' ? 'w:' + rf.id : (rf.key || ('a:' + rf.idx)));
    v13OpenMenu(rf, x, y); return true;
  }
  return false;
}
function v13MenuItems(rf) {
  const key = rf.t === 'item' ? rf.k : (rf.t === 'w' ? 'w:' + rf.id : (rf.eq ? 'a:eq:' + rf.slot : 'a:' + rf.idx));
  const items = []; const it = rf.t === 'item' ? ITEMS[rf.k] : null;
  const curW = rf.t === 'w' && S.weaponId === rf.id;
  if (it && v7CanUse(rf.k)) items.push({ label: it.kind === 'food' ? '使用 / 进食' : (rf.k === 'book' ? '阅读' : '使用'), fn: () => { S.invSrc = 'bag'; S.invSel = rf.k; v7UseSel(); } });
  if (rf.t === 'w') { if (curW) items.push({ label: '卸下（切回徒手）', fn: () => { onAction('v8_equip_fists', null); } }); else items.push({ label: '装备 / 使用中', fn: () => { onAction('v7_equip_w', rf.id); } }); }
  if (rf.t === 'a') { if (rf.eq) items.push({ label: '卸下', fn: () => { onAction('v7_unequip_a', rf.slot); } }); else items.push({ label: '换上', fn: () => { onAction('v7_equip_a', rf.idx); } }); }
  const locked = v13IsLocked(rf);
  items.push({ label: locked ? '解锁' : '锁定', fn: () => { const r2 = v13Ref(key); if (r2) { if (r2.t === 'a' && r2.eq) r2.inst = S.gear[r2.slot]; v13ToggleLock(r2); } } });
  const canDrop = v13CanDrop(rf, true);
  const nItem = it ? (S.bag[rf.k] || 0) : 0;
  items.push({ label: rf.t === 'w' && curW ? '卸下并丢弃' : (rf.t === 'a' && rf.eq ? '卸下并丢弃' : '丢弃'), disabled: !canDrop, fn: () => { if (rf.t === 'item' && nItem > 1) v13DropOne(rf.k); else v13ActDrop(key, false); } });
  if (it && nItem > 1) items.push({ label: `丢弃全部（×${nItem}）`, disabled: !canDrop, fn: () => v13ActDrop(key, false) });
  if (v13CanSalvage(rf)) items.push({ label: '分解（废铁 / 零件 / 布料 / 胶带）', disabled: !v13CanDrop(rf, true), fn: () => { const r2 = v13Ref(key); if (r2) v13SalvageRef(r2); } });
  if (it && (S.bag[rf.k] || 0) >= 2) items.push({ label: '拆分（丢一半 / 存一半）', disabled: !canDrop, fn: () => { S.invSrc = 'bag'; S.invSel = rf.k; v7SplitSel(); } });
  if (it && S.sceneId === 'safehouse') items.push({ label: '存入仓库（×1）', disabled: !((v15AtStash && v15AtStash()) && stashUsed() < stashCap()), fn: () => { onAction('v7_tr', rf.k + '|1|in'); } });
  if (it && S.sceneId === 'safehouse' && (S.bag[rf.k] || 0) >= 2) items.push({ label: '全部存入仓库', disabled: !(v15AtStash && v15AtStash()), fn: () => { onAction('v7_tr', rf.k + '|all|in'); } });
  if (it && v7CanUse(rf.k)) items.push({ label: '拆分', hidden: true, fn: null });
  return items.filter(x => !x.hidden);
}
function v13OpenMenu(rf, x, y) {
  const items = v13MenuItems(rf); const w = 196, hh = 24, h = items.length * hh + 34;
  let mx = clamp(x + 8, 6, W - w - 6), my = clamp(y + 6, 6, H - h - 6);
  V13.menu = { title: v13RefName(rf), sub: rf.t === 'w' ? '武器' : rf.t === 'a' ? '护具' : v7ItemCat(rf.k), items, x: mx, y: my, w, h, rect: { x: mx, y: my, w, h }, hh };
  Sfx.click && Sfx.click();
}

// ------------------------------ 11) 开局 / 进场景 钩子 ------------------------------
function v13OnEnterScene(id) {
  v13EnsureState(S); V13.menu = null; V13.prompt = null;
  for (const slot of ARMOR_SLOTS) if (S.gear[slot]) v13Uid(S.gear[slot]);
  for (const inst of v7ArmorBag()) v13Uid(inst);
  const v = v13EnsureState(S);
  if (!v.tip) { v.tip = 1; setTimeout(() => { }, 0); }
}