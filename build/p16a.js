// =====================================================================================
//  v12 增量层（p16a）：数据 + 逻辑
//   A. 武器 / 护具统一进背包格与负重（装备后仍占格计重，徒手 0 格 0 重）
//   B. 快捷武器切换（Q 近战循环 / X 远程循环 / 滚轮切远程 / V 徒手） + 切武器动作
//   C. 安全屋一键存入材料（mat / mat+弹药 / 全部非装备）
//   D. 天赋点节奏（初始 1 · 每 5 级 +1 · 首次尸潮 +1 · 晋升 +1）；轻装上阵每层 +1 背包格
//   E. 职业晋升系统：6 基础职业 → 12 条一转专精 → 24 个二转高阶头衔
// =====================================================================================

// 轻装上阵（v12 强化）：每层 负重 +3kg · 移速 +2% · 背包 +1 格
if (TALENT_BY_ID.gen_light) TALENT_BY_ID.gen_light.desc = '负重 +3.0kg/层 · 移速 +2.0%/层 · 背包 +1 格/层';

// ------------------------------ 0) 状态 ------------------------------
const V12 = { tab: 'gen', sel: null, clsSel: null, eqSel: null, sw: 0, swFrom: null, t0: 0, depAmmo: false, depAll: false, respecArm: 0, node: null, flash: 0, flashTxt: '', tpFlash: 0, bagScroll: 0, frame: 0 };

// ------------------------------ 1) 晋升 / 专精数据表 ------------------------------
// 每条一转：4 个专属天赋（第 1 层入门 a → 第 2 层进阶 b / c → 第 3 层精通 core）+ 2 条二转（终极被动 + 终极天赋）
const V12_SPEC_LIST = [
  // ===== 工地壮汉 =====
  { cls: 'worker', id: 'w_guard', name: '重装破阵者', badge: '壁', col: '#e8b24a', role: '重甲 · 击退 · 路障防御', passive: '护甲 +6.0 · 击退 +15% · 路障耐久 +25%',
    t: [['铁骨', 3, '护甲 +3.0/层 · 生命上限 +12.0/层'], ['破阵', 2, '击退 +12%/层 · 重击伤害 +6%/层'], ['路障专家', 2, '路障耐久 +15%/层 · 搭建更省料'], ['壁垒核心', 1, '受到伤害 −8.0% · 重击前摇 −0.1s（核心层）']],
    adv: [{ id: 'w_bulwark', name: '钢铁壁垒', badge: '钢', role: '终极防御', passive: '受到伤害 −12.0% · 护甲 +10.0 · 路障自动修复', ult: ['不动如山', '站立不动 ≥2.0s 后受到的首次伤害 −50.0%'] }, { id: 'w_vanguard', name: '末日先锋', badge: '锋', role: '重击推进', passive: '近战重击伤害 +25.0% · 击杀恢复体力 +10.0', ult: ['破阵冲锋', '重击命中 3 个以上目标时必定暴击'] }] },
  { cls: 'worker', id: 'w_ber', name: '废土狂战', badge: '狂', col: '#ff8a4a', role: '近战连击 · 嗜血 · 重武器', passive: '近战伤害 +10.0% · 重武器耐久损耗 −15.0% · 连击窗口 +0.2s',
    t: [['嗜血', 3, '击杀恢复生命 +4.0/层'], ['连斩', 2, '连击伤害 +8.0%/层'], ['重武专精', 2, '重武器伤害 +8.0%/层 · 挥舞更省体力'], ['狂怒核心', 1, '生命 <40% 时近战伤害 +20.0%（核心层）']],
    adv: [{ id: 'w_slaughter', name: '血肉收割者', badge: '屠', role: '无双收割', passive: '击杀恢复生命 +6.0 · 近战攻速 +10.0%', ult: ['连环收割', '连续击杀 3 只后 5.0s 内近战伤害 +30.0%'] }, { id: 'w_titan', name: '废墟泰坦', badge: '泰', role: '重武霸体', passive: '生命上限 +40.0 · 重武器伤害 +20.0% · 受击硬直 −30.0%', ult: ['泰坦之怒', '生命 <30% 时受到的伤害 −25.0%'] }] },
  // ===== 巡警 / 退伍军人 =====
  { cls: 'veteran', id: 'v_marks', name: '精准射手', badge: '准', col: '#7fc8ff', role: '步枪 · 暴击 · 弱点', passive: '步枪 / 手枪伤害 +8.0% · 暴击率 +8.0% · 射程 +10.0%',
    t: [['稳定射击', 3, '手枪 / 步枪伤害 +4.0%/层'], ['弱点猎手', 2, '暴击率 +5.0%/层 · 暴击倍率 +0.1/层'], ['快速瞄准', 2, '瞄准 / 装填速度 +8.0%/层'], ['一枪毙命', 1, '暴击伤害额外 +25.0%（核心层）']],
    adv: [{ id: 'v_deadeye', name: '幽灵狙击手', badge: '狙', role: '远程点杀', passive: '步枪暴击 +12.0% · 噪音 −25.0%', ult: ['致命瞄准', '静止瞄准 1.0s 后下一枪必定暴击'] }, { id: 'v_ace', name: '王牌枪手', badge: '王', role: '全能射击', passive: '所有枪械伤害 +10.0% · 装填 −15.0%', ult: ['弹幕压制', '换弹完成后 3.0s 内射速 +15.0%'] }] },
  { cls: 'veteran', id: 'v_riot', name: '镇暴老兵', badge: '盾', col: '#ffb04a', role: '霰弹 · 压制 · 护甲', passive: '霰弹伤害 +12.0% · 护甲 +4.0 · 受击硬直 −20.0%',
    t: [['防暴训练', 3, '霰弹伤害 +5.0%/层 · 护甲 +1.0/层'], ['压制射击', 2, '霰弹击退 +15.0%/层 · 硬直 +10.0%/层'], ['贴身霰弹', 2, '近距离（<4.0m）霰弹伤害 +10.0%/层'], ['镇暴核心', 1, '装填霰弹时受到伤害 −20.0%（核心层）']],
    adv: [{ id: 'v_wall', name: '铁壁特警', badge: '壁', role: '正面压制', passive: '受到伤害 −10.0% · 霰弹弹匣 +1', ult: ['盾墙推进', '霰弹命中 3 只以上时回复 5.0 体力'] }, { id: 'v_breaker', name: '破门手', badge: '破', role: '近距清场', passive: '霰弹近距离伤害 +20.0% · 破障 +20.0%', ult: ['破门一击', '对硬直目标伤害 +30.0%'] }] },
  // ===== 急救员 / 外科医生 =====
  { cls: 'nurse', id: 'n_medic', name: '战地医生', badge: '医', col: '#7fe0a8', role: '群体 · 自救 · 抗感染', passive: '医疗效果 +20.0% · 医疗读条 −15.0% · 感染抗性 +15.0%',
    t: [['战地救护', 3, '医疗读条 −5.0%/层 · 绷带治疗 +3.0/层'], ['强心针', 2, '生命 <30% 时医疗速度 +15.0%/层'], ['抗感染疗程', 2, '感染增长 −10.0%/层 · 消毒剂回血 +5.0/层'], ['不眠救星', 1, '低血时自动止血并 +8.0 生命（每 60.0s 一次，核心层）']],
    adv: [{ id: 'n_angel', name: '白衣天使', badge: '慈', role: '群体救治', passive: '医疗效果 +25.0% · 感染抗性 +20.0%', ult: ['生命回响', '使用医疗品后 10.0s 内缓慢回复 15.0 生命'] }, { id: 'n_chief', name: '急诊主任', badge: '主', role: '急救专家', passive: '医疗读条 −20.0% · 绷带治疗 +4.0', ult: ['秒级急救', '低血时医疗读条额外 −30.0%'] }] },
  { cls: 'nurse', id: 'n_pharm', name: '药剂师', badge: '药', col: '#b8e07a', role: '制作药剂 · 增益', passive: '制作医疗品额外 +1 · 药剂类效果 +15.0% · 化学品搜刮 +15.0%',
    t: [['药理精通', 3, '医疗 / 药剂效果 +4.0%/层'], ['浓缩药剂', 2, '抗感染 / 止痛效果 +8.0%/层'], ['自制药方', 2, '服用维生素额外获得 +1.0 休息/层'], ['万灵合剂', 1, '使用任何医疗品同时回复 4.0 饱腹（核心层）']],
    adv: [{ id: 'n_alchemist', name: '炼金术士', badge: '炼', role: '药剂强化', passive: '药剂效果 +20.0% · 化学品搜刮 +25.0%', ult: ['黄金配方', '使用医疗品时 20.0% 概率不消耗'] }, { id: 'n_apo', name: '末日药剂师', badge: '末', role: '抗性大师', passive: '感染抗性 +25.0% · 疼痛 −20.0%', ult: ['免疫血清', '感染值停止增长 60.0s（每街区一次）'] }] },
  // ===== 机修工 / 工程师 =====
  { cls: 'engineer', id: 'e_armorer', name: '军械大师', badge: '械', col: '#ffd66a', role: '枪械改装 · 弹药', passive: '枪械伤害 +8.0% · 弹药制作产出 +1 · 枪械耐久上限 +10.0%',
    t: [['枪械调校', 3, '所有枪械伤害 +4.0%/层'], ['弹药工坊', 2, '弹药类掉落 +15.0%/层'], ['精密改装', 2, '装填速度 +6.0%/层 · 散布 −6.0%/层'], ['军械核心', 1, '枪械卡壳概率减半（核心层）']],
    adv: [{ id: 'e_gunsmith', name: '传奇枪匠', badge: '匠', role: '完美改装', passive: '枪械伤害 +12.0% · 装填 −15.0%', ult: ['一枪入魂', '每个弹匣的第一发伤害 +25.0%'] }, { id: 'e_cannoneer', name: '重炮专家', badge: '炮', role: '重火力', passive: '步枪 / 霰弹伤害 +18.0% · 后坐力 −20.0%', ult: ['火力覆盖', '连续命中同一目标伤害递増 +5.0%（最多 +25.0%）'] }] },
  { cls: 'engineer', id: 'e_defender', name: '防御工程师', badge: '垒', col: '#7fd4ff', role: '路障 · 炮塔 · 设施', passive: '路障 / 设施升级 −10.0% · 路障耐久 +25.0% · 尸潮防御 +15.0%',
    t: [['工事加固', 3, '路障耐久 +10.0%/层 · 尸潮防御 +5.0%/层'], ['哨戒炮塔', 2, '范围内路障伤害 +8.0%/层'], ['设施改造', 2, '设施升级更省料 · 储物 / 净水效率 +6.0%/层'], ['要塞核心', 1, '安全屋与路障附近受到伤害 −10.0%（核心层）']],
    adv: [{ id: 'e_fortress', name: '钢铁要塞', badge: '塞', role: '绝对防御', passive: '路障耐久 +40.0% · 尸潮防御 +20.0%', ult: ['要塞领域', '安全屋设施效果 +15.0%'] }, { id: 'e_architect', name: '末世建筑师', badge: '筑', role: '设施大师', passive: '制作 / 维修省料 15.0% · 拆解返还 +1', ult: ['模块化建造', '升级设施返还 30.0% 材料'] }] },
  // ===== 街头飞贼 / 潜行者 =====
  { cls: 'rogue', id: 'r_assn', name: '暗影刺客', badge: '影', col: '#b89cff', role: '背刺 · 潜行 · 爆发', passive: '背刺 +25.0% · 噪音 −20.0% · 潜行暴击 +10.0%',
    t: [['无声步', 3, '移动噪音 −4.0%/层'], ['致命背刺', 2, '背刺伤害 +12.0%/层'], ['影袭', 2, '潜行首击伤害 +10.0%/层 · 出手更安静'], ['影杀核心', 1, '背刺必定暴击（核心层）']],
    adv: [{ id: 'r_phantom', name: '幽影', badge: '幽', role: '无形潜行', passive: '噪音 −25.0% · 蹲伏移速 +15.0%', ult: ['无影', '静止 1.0s 后噪音降为 0.0'] }, { id: 'r_reaper', name: '午夜死神', badge: '冥', role: '爆发收割', passive: '背刺 / 暴击伤害 +30.0%', ult: ['死神印记', '击杀后下一击背刺伤害 +40.0%'] }] },
  { cls: 'rogue', id: 'r_lock', name: '开锁大师', badge: '锁', col: '#e0c060', role: '高等级锁 · 稀有搜刮', passive: '开锁绿区 +15.0% · 开锁更快 · 稀有搜刮 +12.0%',
    t: [['锁匠直觉', 3, '开锁绿区 +3.0%/层'], ['保险库专家', 2, '上锁容器搜刮品质 +8.0%/层'], ['寻宝嗅觉', 2, '稀有物品掉落 +6.0%/层'], ['万能钥匙', 1, '开锁失误不触发警报（核心层）']],
    adv: [{ id: 'r_keymaster', name: '密钥宗师', badge: '钥', role: '开锁之神', passive: '开锁速度 +25.0% · 绿区 +10.0%', ult: ['万能密钥', '开锁绿区下限提升至 25.0%'] }, { id: 'r_tomb', name: '遗迹大盗', badge: '盗', role: '满载而归', passive: '上锁容器额外掉落 +1 · 搜刮速度 +15.0%', ult: ['满载而归', '上锁容器必出稀有物品'] }] },
  // ===== 拾荒客 / 生存主义者 =====
  { cls: 'scav', id: 's_surv', name: '生存专家', badge: '生', col: '#9fd88a', role: '饱腹 · 负重 · 书籍', passive: '饱腹消耗 −15.0% · 负重 +4.0kg · 阅读经验 +20.0%',
    t: [['荒野食谱', 3, '饱腹消耗 −3.0%/层'], ['负重训练', 2, '负重上限 +2.0kg/层'], ['书虫', 2, '阅读经验 +10.0%/层'], ['求生本能', 1, '受到致命伤时免死一次并回复 20.0% 生命（每 120.0s 一次，核心层）']],
    adv: [{ id: 's_wild', name: '荒野之王', badge: '野', role: '生存之王', passive: '饱腹消耗 −20.0% · 负重 +8.0kg', ult: ['荒野之息', '生命自然恢复速度 +50.0%'] }, { id: 's_sage', name: '废墟学者', badge: '学', role: '知识收集', passive: '阅读经验 +25.0% · 笔记 / 书籍掉率 +10.0%', ult: ['博学', '首次阅读书籍额外奖励翻倍'] }] },
  { cls: 'scav', id: 's_trade', name: '贸易行商', badge: '商', col: '#ffc86a', role: '商人折扣 · 兑换', passive: '商人折扣 15.0% · 兑换更划算 · 搜刮金币 / 稀有物 +10.0%',
    t: [['讨价还价', 3, '商人折扣 +4.0%/层'], ['以物易物', 2, '兑换收益 +8.0%/层'], ['人脉网络', 2, '商店刷新更便宜 · 稀有搜刮 +5.0%/层'], ['商业帝国', 1, '搜刮时额外获得零件×1（核心层）']],
    adv: [{ id: 's_tycoon', name: '废土大亨', badge: '亨', role: '财富帝国', passive: '商人折扣 +15.0% · 兑换收益 +20.0%', ult: ['垄断', '商店出售价格额外 −10.0%'] }, { id: 's_broker', name: '联合城掮客', badge: '掮', role: '情报交易', passive: '任务奖励 +20.0% · 书籍 / 笔记掉率 +10.0%', ult: ['硬通货', '每次搜刮容器额外获得 1 个交易物资'] }] }
];
const V12_SPEC_BY_ID = {};
const V12_ADV_BY_ID = {};
const V12_CLS_SPECS = {};
(function () {
  for (const sp of V12_SPEC_LIST) {
    sp.advIds = sp.adv.map(a => a.id);
    sp.talents = [];
    const ids = ['a', 'b', 'c', 'core'];
    for (let i = 0; i < 4; i++) {
      const row = sp.t[i]; const id = sp.id + '_' + ids[i];
      const tk = { id, tree: 'spec', spec: sp.id, cls: sp.cls, name: row[0], max: row[1], desc: row[2], tier: i < 1 ? 0 : i < 3 ? 1 : 2 };
      if (i === 1 || i === 2) tk.req = [sp.id + '_a', 1];
      if (i === 3) tk.reqs = [[sp.id + '_b', 1], [sp.id + '_c', 1]];
      sp.talents.push(tk);
      if (!TALENT_BY_ID[id]) { TALENTS.push(tk); TALENT_BY_ID[id] = tk; }
    }
    sp.advDefs = [];
    for (const a of sp.adv) {
      const def = { id: a.id, name: a.name, badge: a.badge, role: a.role, passive: a.passive, ult: { name: a.ult[0], desc: a.ult[1] }, spec: sp.id, cls: sp.cls, col: sp.col };
      V12_ADV_BY_ID[a.id] = def; sp.advDefs.push(def);
      const id = a.id + '_ult';
      const tk = { id, tree: 'adv', adv: a.id, spec: sp.id, cls: sp.cls, name: a.ult[0], max: 1, desc: a.ult[1] + ' · 终极天赋', tier: 0 };
      def.talent = tk;
      if (!TALENT_BY_ID[id]) { TALENTS.push(tk); TALENT_BY_ID[id] = tk; }
    }
    V12_SPEC_BY_ID[sp.id] = sp;
    (V12_CLS_SPECS[sp.cls] = V12_CLS_SPECS[sp.cls] || []).push(sp);
  }
})();
const V12_BADGE_COL = { worker: '#e8b24a', veteran: '#7fc8ff', nurse: '#7fe0a8', engineer: '#ffd66a', rogue: '#b89cff', scav: '#9fd88a' };

// ------------------------------ 2) 状态补齐 / 兼容 ------------------------------
function v12EnsureState(st) {
  const s = st || S;
  if (!s.v12 || typeof s.v12 !== 'object') s.v12 = {};
  const v = s.v12;
  if (v.spec === undefined) v.spec = null; if (v.adv === undefined) v.adv = null;
  if (typeof v.promoTP !== 'number') v.promoTP = 0;
  if (typeof v.hordesTier !== 'number') v.hordesTier = 0;
  if (!s.flags) s.flags = {};
  if (!Array.isArray(s.armorBag)) s.armorBag = [];
  if (!s.talents || typeof s.talents !== 'object') s.talents = {};
  if (typeof s.talentPoints !== 'number') s.talentPoints = 0;
  if (typeof s.xp !== 'number') s.xp = 0; if (typeof s.level !== 'number' || s.level < 1) s.level = 1;
  if (typeof s.hordes !== 'number') s.hordes = 0;
  if (typeof s.attrs !== 'object' || !s.attrs) s.attrs = { str: 0, con: 0, int: 0, per: 0, luk: 0 };
  if (v.spec && (!V12_SPEC_BY_ID[v.spec] || V12_SPEC_BY_ID[v.spec].cls !== s.cls)) { v.spec = null; v.adv = null; }
  if (v.adv) { const sd = V12_SPEC_BY_ID[v.spec]; if (!sd || !sd.advIds.includes(v.adv)) v.adv = null; }
  return v;
}
function v12SpecDef() { if (!S.v12 || !S.v12.spec) return null; return V12_SPEC_BY_ID[S.v12.spec] || null; }
function v12AdvDef() { if (!S.v12 || !S.v12.adv) return null; return V12_ADV_BY_ID[S.v12.adv] || null; }
function v12HasSpec(id) { return !!(S.v12 && S.v12.spec === id); }
function v12HasAdv(id) { return !!(S.v12 && S.v12.adv === id); }
function v12HasCls(id) { return S.cls === id; }
function v12RelicCount() { let n = 0; for (const k of ['relic_badge', 'relic_note', 'relic_ring']) n += (S.bag[k] || 0) > 0 || (S.stash[k] || 0) > 0 ? 1 : 0; return n; }
function v12BaseClsSpent(cls) { let n = 0; for (const t of TALENTS) if (t.tree === 'cls' && t.cls === (cls || S.cls)) n += v5T(t.id); return n; }
function v12SpecSpent(specId) { let n = 0; for (const t of TALENTS) if ((t.tree === 'spec' || t.tree === 'adv') && (t.spec === specId)) n += v5T(t.id); return n; }
function v12CoreRank() { const sd = v12SpecDef(); return sd ? v5T(sd.id + '_core') : 0; }

// ------------------------------ 3) 天赋点节奏（新规则） ------------------------------
// 初始 1 点 · 每 5 级 +1（Lv.5 / 10 / 15 / 20 …）· 首次尸潮里程碑 +1 · 每次晋升 +1
function v11TalentPointsFor(lv) { return (lv > 0 && lv % 5 === 0) ? 1 : 0; }
function v12HordeMilestone() { return (S.hordes || 0) >= 1 ? 1 : 0; }
function v12EarnedTP() { return 1 + Math.floor((S.level || 1) / 5) + v12HordeMilestone() + ((S.v12 && S.v12.promoTP) || 0); }
function v12NextPointLevel() { const lv = S.level || 1; return Math.floor(lv / 5 + 1) * 5; }
// 重新计算可用点数 = 累计获得 − 已投入（保留已学层数；旧存档多余点数返还，缺点数不会出现负数）
function v12AuditTP(announce) {
  v12EnsureState(S);
  const earned = v12EarnedTP(), spent = v11SpentTalents();
  const avail = Math.max(0, earned - spent);
  const before = S.talentPoints || 0;
  S.talentPoints = avail;
  if (avail !== before && announce) {
    V11.ptsFlash = 1.6;
    if (avail > before) showToast(`天赋点重新核算：累计 ${earned} − 已点 ${spent} → 可用 ${avail}（+${avail - before}）`, 2.6);
    else showToast(`天赋点重新核算：累计 ${earned} − 已点 ${spent} → 可用 ${avail}（旧规则多出的 ${before - avail} 点已收回）`, 2.6);
  }
  return { earned, spent, avail };
}
function v12OnEnterScene(id) {
  v12EnsureState(S);
  const r = v12AuditTP(false);
  if (id === 'safehouse' && S.phase === 'playing' && !S.flags.v12HordeTip && (S.hordes || 0) >= 1) {
    S.flags.v12HordeTip = true; V11.ptsFlash = 1.6;
    showToast('首次尸潮里程碑达成：天赋点 +1（已计入可用点数）· 累计获得 ' + r.earned + ' 点', 3.0);
  }
}

// ------------------------------ 4) 数据接入：占格 / 重量 / 图标资料 ------------------------------
function v12WeaponGrids(id) { const w = WEAPONS[id]; if (!w || id === 'fists') return 0; if (w.kind === 'melee') return 1; if (id === 'smg') return 2; return w.skill === 'pistol' ? 1 : 2; }   // 近战/手枪 1 格；步枪/霰弹/冲锋枪/弩 2 格
function v12ArmorGrids(inst) { if (!inst || !ARMOR_DEFS[inst.def]) return 0; return (ARMOR_DEFS[inst.def].weight || 0) > 1.5 ? 2 : 1; }
function v12ArmorWeight(inst) { if (!inst || !ARMOR_DEFS[inst.def]) return 0; return ARMOR_DEFS[inst.def].weight || 0; }
function v12WeaponWeight(id) { const w = WEAPONS[id]; return (w && w.weight) || 0; }
function v12GridLabel(n) { return n + ' 格'; }
function v12AllArmorInsts() { const out = []; for (const slot of ARMOR_SLOTS) if (S.gear[slot]) out.push({ eq: true, slot, inst: S.gear[slot] }); const bag = v7ArmorBag(); for (let i = 0; i < bag.length; i++) if (bag[i] && ARMOR_DEFS[bag[i].def]) out.push({ eq: false, idx: i, inst: bag[i] }); return out; }
function v12ArmorGridsEquipped() { let u = 0; for (const slot of ARMOR_SLOTS) if (S.gear[slot]) u += v12ArmorGrids(S.gear[slot]); return u; }
function v12ArmorGridsBag() { let u = 0; for (const inst of v7ArmorBag()) u += v12ArmorGrids(inst); return u; }
function v12WeaponGridsOwned() { let u = 0; for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) if (S.weapons[id] && S.weapons[id].owned) u += v12WeaponGrids(id); return u; }
function v12BagFree() { return bagCap() - bagUsed(); }
// v12：覆盖背包统计（道具 + 武器 + 护具 全部计入占格与负重；装备后仍占格计重；徒手 0 格 0 重）
function bagUsed() {
  let u = 0;
  for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n > 0) u += Math.ceil(n / STACK[k]); }
  u += v12WeaponGridsOwned() + v12ArmorGridsBag() + v12ArmorGridsEquipped();
  return u;
}
function bagWeight() {
  let w = 0;
  for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n > 0) w += n * (ITEMS[k].weight || 0); }
  for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) if (S.weapons[id] && S.weapons[id].owned) w += v12WeaponWeight(id);
  for (const inst of v7ArmorBag()) w += v12ArmorWeight(inst);
  for (const slot of ARMOR_SLOTS) if (S.gear[slot]) w += v12ArmorWeight(S.gear[slot]);
  return w;
}
function totalWeight() { return bagWeight(); }
function v12BagCapBonus() { return 0; }   // 预留钩子（p2 bagCap 已接入 gen_light +1 格/层 与本钩子）

// 武器获得：背包没有足够格子时禁止拾取（留在搜刮弹窗里，不会凭空消失）
function grantWeapon(id, tierBonus) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return null;
  if (!st.owned) { const need = v12WeaponGrids(id); if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${w.name} 需要 ${need} 格，先腾出空间或丢弃物品`, 2.4); return null; } }
  const inst = rollWeaponInstance(tierBonus); const mx = Math.round(((w.kind === 'melee' ? w.durMax : 100)) * (inst.affix === 'tough' ? 1.25 : 1));
  const newScore = w.score + (inst.lv - 1) * 3 + (inst.affix ? 4 : 0);
  if (!st.owned) {
    st.owned = true; st.lv = inst.lv; st.affix = inst.affix; st.dur = mx; st.mag = 0; st.jammed = false;
    return `新武器「${w.name}·${QUAL[inst.lv]}${inst.affix ? '·' + WEAPON_AFFIXES[inst.affix].name : ''}」（评分 ${newScore} · 占 ${v12WeaponGrids(id)} 格 · ${nf1(v12WeaponWeight(id))}kg）`;
  }
  const curScore = w.score + (st.lv - 1) * 3 + (st.affix ? 4 : 0);
  if (newScore > curScore) {
    const old = `${QUAL[st.lv]}${st.affix ? '·' + WEAPON_AFFIXES[st.affix].name : ''}`;
    st.lv = inst.lv; st.affix = inst.affix; st.dur = mx; st.jammed = false;
    return `升级武器「${w.name}·${QUAL[inst.lv]}${inst.affix ? '·' + WEAPON_AFFIXES[st.affix].name : ''}」（原${old}，评分 ${newScore}）`;
  }
  const p = randInt(2, 4); addItem('parts', p);
  return `${w.name}·${QUAL[inst.lv]} 不如手上的（评分 ${newScore}/${curScore}），拆解为 零件×${p}`;
}
// 护具获得：背包没有足够格子时禁止拾取（返回 null，搜刮弹窗保留该护具）
function equipArmorInst(inst) {
  if (!inst || !ARMOR_DEFS[inst.def]) return null;
  const d = ARMOR_DEFS[inst.def]; const cur = S.gear[d.slot];
  const newScore = d.score + (inst.affix && !d.fixedAffix ? 4 : 0);
  const curScore = cur ? ARMOR_DEFS[cur.def].score + (cur.affix && !ARMOR_DEFS[cur.def].fixedAffix ? 4 : 0) : -1;
  const need = v12ArmorGrids(inst);
  // 更优 → 换上：净增格 = 新护具格（旧护具进备用仍占格）；次优 → 进备用：净增格 = 新护具格
  if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${d.name} 需要 ${need} 格，先腾出空间或丢弃物品`, 2.4); return null; }
  const afTxt = inst.affix ? `[${AFFIXES[inst.affix].name}]` : '';
  const bag = v7ArmorBag();
  if (newScore >= curScore) {
    S.gear[d.slot] = inst;
    if (cur) { bag.push(cur); if (bag.length > 24) { const dd = bag.shift(); addItem('parts', 2); } }
    return `换上 ${d.name}${afTxt}（${SLOT_NAMES[d.slot]} · 占 ${need} 格 · ${nf1(v12ArmorWeight(inst))}kg）` + (cur ? `，旧的${ARMOR_DEFS[cur.def].name}收进背包备用格` : '');
  }
  bag.push(inst); if (bag.length > 24) { bag.shift(); addItem('parts', 2); }
  return `发现 ${d.name}${afTxt}（不如身上的，已收进背包备用格 · 占 ${need} 格）`;
}
function grantArmor(poolKey) {
  const sc = SCENES[poolKey] ? poolKey : S.sceneId; const pool = ARMOR_POOL[sc] || ARMOR_POOL.market;
  const row = weightedPick(pool.map(r => ({ def: r[0], w: r[1] })));
  const d = ARMOR_DEFS[row.def];
  let affix = d.fixedAffix || null;
  const affixChance = 0.14 + S.attrs.luk * 0.02 + (SCENES[sc].danger - 1) * 0.03 + (typeof v13LootFindBonus === 'function' ? v13LootFindBonus() : 0);
  if (!affix && Math.random() < affixChance) affix = pick(['bite', 'light', 'silent', 'mil']);
  return equipArmorInst({ def: row.def, dur: Math.round(d.durMax * (affix === 'mil' ? 1.3 : 1)), affix });
}

// ------------------------------ 5) 快捷武器切换 ------------------------------
function v12Carried() { return (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS).filter(id => S.weapons[id] && S.weapons[id].owned); }
function v12CarriedMelee() { return v12Carried().filter(id => WEAPONS[id].kind === 'melee'); }
function v12CarriedRanged() { return v12Carried().filter(id => WEAPONS[id].kind === 'gun'); }
function v12SwitchTo(id, dir) {
  if (id === S.weaponId) return;
  if (id !== 'fists' && !(S.weapons[id] && S.weapons[id].owned)) return;
  equipWeapon(id);   // 内部会写 V12.sw 切换动作时长
  P.attackCd = Math.max(P.attackCd, 0.26);
  V12.sw = 0.26; if (dir) V12.swDir = dir;
}
// Q：近战循环 —— 若当前不是近战，先切到已携带的近战序列；再按则在「徒手 → 已携带近战按顺序循环」
function v12CycleMelee() {
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false;
  if (S.sceneId === 'safehouse') { showToast('安全屋里已收起武器，出门再切枪', 1.4); return false; }
  const list = v12CarriedMelee();
  if (!list.length) { if (S.weaponId !== 'fists') v12SwitchTo('fists', -1); else showToast('没有携带近战武器（赤手空拳）', 1.2); return true; }
  const seq = ['fists'].concat(list);
  let i = seq.indexOf(S.weaponId);
  if (i < 0) {   // 当前是枪械（或其它）→ 先切到已携带近战序列（上次使用的近战，否则第一把）
    let target = list[0]; if (S.lastMelee && list.includes(S.lastMelee)) target = S.lastMelee;
    v12SwitchTo(target, 1); return true;
  }
  v12SwitchTo(seq[(i + 1) % seq.length], 1); return true;
}
// X / 滚轮：远程循环（在已携带远程武器间循环）
function v12CycleRanged(dir) {
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false;
  if (S.sceneId === 'safehouse') { showToast('安全屋里已收起武器，出门再切枪', 1.4); return false; }
  const list = v12CarriedRanged(); if (!list.length) { showToast('没有携带远程武器', 1.2); return false; }
  const step = dir === -1 ? -1 : 1;
  let i = list.indexOf(S.weaponId);
  i = i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length;
  v12SwitchTo(list[i], step); return true;
}
function v12Wheel(e) {
  const list = v12CarriedRanged();
  if (list.length >= 1) { v12CycleRanged(e.deltaY > 0 ? 1 : -1); return; }
  // 没有远程武器：在 徒手 → 近战 序列里循环
  const m = v12CarriedMelee(); if (!m.length) { v12CycleMelee(); return; }
  const seq = ['fists'].concat(m); let i = seq.indexOf(S.weaponId);
  if (i < 0) { v12CycleMelee(); return; }
  const step = e.deltaY > 0 ? 1 : -1;
  v12SwitchTo(seq[(i + step + seq.length) % seq.length], step);
}
function v12NextWeaponHint() {
  const cur = S.weaponId; const ml = v12CarriedMelee(), rl = v12CarriedRanged();
  let nextM = '', nextR = '';
  if (ml.length) { const seq = ['fists'].concat(ml); const i = seq.indexOf(cur); nextM = i < 0 ? (S.lastMelee && ml.includes(S.lastMelee) ? S.lastMelee : ml[0]) : seq[(i + 1) % seq.length]; }
  if (rl.length) { const i = rl.indexOf(cur); nextR = i < 0 ? rl[0] : rl[(i + 1) % rl.length]; }
  return { nextM, nextR };
}

// ------------------------------ 6) 安全屋一键存入材料 ------------------------------
const V12_CRAFT_MATS = ['parts', 'cloth', 'metal', 'ducttape', 'wood', 'chip', 'powder'];
function v12IsCraftMat(k) { if (V12_CRAFT_MATS.includes(k)) return true; const it = ITEMS[k]; return !!(it && it.kind === 'mat' && k !== 'paper' && !it.food && k !== 'herb'); }
function v12DepKeep(k) {
  const it = ITEMS[k]; if (!it) return true;
  if (it.kind === 'quest' || it.kind === 'tool' || it.kind === 'bp') return true;
  if (typeof v15IsProtected === 'function' && v15IsProtected(k)) return true;
  if (k === 'book' || k === 'paper' || it.kind === 'note' || it.kind === 'book') return true;
  return false;
}
// mode: 'mat' = 制作材料；'mat_ammo' = 材料 + 弹药；'all' = 全部非装备（保留任务/钥匙/书籍/纸张/工具/图纸/当前装备）
function v12DepositMats(mode) {
  if (typeof v15AtStash === 'function' && !v15AtStash()) { Sfx.deny(); showToast('需回到安全屋储物箱才能存取（不能远程开箱）', 1.8); return false; }
  if (S.sceneId !== 'safehouse') { Sfx.deny(); showToast('需回到安全屋储物箱才能一键收纳', 1.8); return false; }
  const kinds = [];
  for (const k of ITEM_ORDER) {
    if (!ITEMS[k] || (S.bag[k] || 0) <= 0) continue;
    if (v12DepKeep(k)) continue;
    if (mode === 'all') kinds.push(k);
    else if (v12IsCraftMat(k)) kinds.push(k);
    else if (mode === 'mat_ammo' && (/^ammo|^bolt$/.test(k))) kinds.push(k);
  }
  if (!kinds.length) { Sfx.deny(); showToast(mode === 'all' ? '背包里没有可存入的非装备物品' : '背包里没有可存入的材料（弹药请用「材料+弹药」）', 1.8); return false; }
  const before = bagUsed(); let movedKinds = 0, movedN = 0, full = false;
  for (const k of kinds) {
    const n = S.bag[k] || 0; if (n <= 0) continue;
    const can = addToStash(k, n);   // addToStash 内部按储物箱格数截断并提示
    if (can > 0) { takeItem(k, can); movedKinds++; movedN += can; }
    if (can < n) { full = true; break; }
  }
  if (movedKinds > 0) {
    if (S.invSel && S.invSrc === 'bag' && !(S.bag[S.invSel] > 0)) S.invSel = null;
    Sfx.pickup && Sfx.pickup(); saveGame();
    const freed = before - bagUsed();
    showToast(`已存入 ${freed} 格材料${full ? '（储物箱已满，剩余材料留在背包）' : ''}，剩余背包 ${bagUsed()}/${bagCap()} 格 · 储物箱 ${stashUsed()}/${stashCap()} 格 · 负重 ${nf1(bagWeight())}/${nf1(carryCap())}kg`, 3.0);
    return true;
  }
  Sfx.deny(); showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）——升级储物箱或先整理`, 2.0); return false;
}

// ------------------------------ 7) 晋升 / 转职 / 专精 逻辑 ------------------------------
function v12SpecName(id) { const s = V12_SPEC_BY_ID[id]; return s ? s.name : id; }
function v12AdvName(id) { const a = V12_ADV_BY_ID[id]; return a ? a.name : id; }
function v12PathText() { const sd = v12SpecDef(), ad = v12AdvDef(); const cls = v11ClassDef(S.cls); return `${cls.name}${sd ? ' → ' + sd.name : ''}${ad ? ' → ' + ad.name : ''}`; }
function v12SpecConds(specId) {
  const sp = V12_SPEC_BY_ID[specId]; if (!sp) return [];
  return [
    { txt: '等级达到 Lv.10', cur: S.level || 1, need: 10, unit: '', ok: (S.level || 1) >= 10 },
    { txt: `本职业已点天赋（${sp.cls && v11ClassDef(S.cls).name || ''}）`, cur: Math.min(99, v12BaseClsSpent(S.cls)), need: 3, unit: ' 层', ok: v12BaseClsSpent(S.cls) >= 3, show: `${v12BaseClsSpent(S.cls)}/3` },
    { txt: '尸潮存活记录 / 晋升道具（推荐信·遗物）', cur: Math.min(1, ((S.hordes || 0) >= 1 || v12RelicCount() >= 1) ? 1 : 0), need: 1, unit: '', ok: (S.hordes || 0) >= 1 || v12RelicCount() >= 1, show: `${(S.hordes || 0) >= 1 || v12RelicCount() >= 1 ? 1 : 0}/1` }
  ];
}
function v12AdvConds(advId) {
  const ad = V12_ADV_BY_ID[advId]; if (!ad) return [];
  const sp = V12_SPEC_BY_ID[ad.spec]; const core = sp ? v5T(sp.id + '_core') : 0;
  const hi = Math.min(1, (v12RelicCount() >= 1 || (S.hordes || 0) >= 2) ? 1 : 0);
  return [
    { txt: '等级达到 Lv.20', cur: S.level || 1, need: 20, unit: '', ok: (S.level || 1) >= 20, show: `${Math.min(S.level || 1, 20)}/20` },
    { txt: `一转核心层「${sp ? sp.t[3][0] : '核心'}」`, cur: Math.min(1, core), need: 1, unit: ' 层', ok: core >= 1, show: `${core}/1` },
    { txt: '高危险区任务 / 稀有徽章（遗物·二次尸潮）', cur: hi, need: 1, unit: '', ok: hi >= 1, show: `${hi}/1` }
  ];
}
function v12CanPromote(nodeId) {
  if (V12_SPEC_BY_ID[nodeId]) {
    const sp = V12_SPEC_BY_ID[nodeId];
    if (!v12HasCls(sp.cls)) return { ok: false, why: `需要基础职业「${v11ClassDef(sp.cls).name}」` };
    if (v12HasSpec(sp.id)) return { ok: false, why: '已在当前专精' };
    const cs = v12SpecConds(nodeId); const bad = cs.find(c => !c.ok);
    return bad ? { ok: false, why: `未满足：${bad.txt}（${bad.show != null ? bad.show : `${bad.cur}/${bad.need}`}）` } : { ok: true };
  }
  if (V12_ADV_BY_ID[nodeId]) {
    const ad = V12_ADV_BY_ID[nodeId];
    if (!v12HasSpec(ad.spec)) return { ok: false, why: `需要先一转「${v12SpecName(ad.spec)}」` };
    if (v12HasAdv(ad.id)) return { ok: false, why: '已是当前高阶头衔' };
    const cs = v12AdvConds(nodeId); const bad = cs.find(c => !c.ok);
    return bad ? { ok: false, why: `未满足：${bad.txt}（${bad.show != null ? bad.show : `${bad.cur}/${bad.need}`}）` } : { ok: true };
  }
  return { ok: false, why: '无此晋升节点' };
}
function v12Promote(nodeId) {
  if (S.sceneId !== 'safehouse' && S.phase === 'playing') { /* 也允许在任务板上确认，但必须在安全屋 */ }
  const chk = v12CanPromote(nodeId);
  if (!chk.ok) { Sfx.deny(); showToast('无法晋升：' + chk.why, 2.2); return false; }
  v12EnsureState(S);
  const isSpec = !!V12_SPEC_BY_ID[nodeId];
  if (isSpec) { S.v12.spec = nodeId; S.v12.adv = null; } else { S.v12.adv = nodeId; }
  S.v12.promoTP = (S.v12.promoTP || 0) + 1; S.talentPoints = (S.talentPoints || 0) + 1;
  const def = isSpec ? V12_SPEC_BY_ID[nodeId] : V12_ADV_BY_ID[nodeId];
  V12.flash = 2.6; V12.flashTxt = (isSpec ? '一转晋升 · ' : '二转晋升 · ') + def.name; V12.node = nodeId; V11.ptsFlash = 1.8;
  Sfx.levelup && Sfx.levelup(); saveGame();
  showToast(`${isSpec ? '一转' : '二转'}晋升成功：${def.name}！解锁专属天赋树 · 被动：${def.passive} · 里程碑天赋点 +1`, 3.4);
  return true;
}
// 职业重置：免费一次；之后消耗 幸存者笔记×1 或 零件×3。清除专精/高阶头衔与对应天赋并全额返还点数，保留通用与基础职业天赋
function v12ResetClassCost() {
  v12EnsureState(S);
  if (!S.flags.v12ClassResetUsed) return { free: true };
  if ((S.bag.book || 0) >= 1) return { free: false, pay: { book: 1 } };
  if ((S.bag.parts || 0) >= 3) return { free: false, pay: { parts: 3 } };
  return { free: false, pay: { book: 1 } };
}
function v12ResetClass() {
  v12EnsureState(S);
  if (!S.v12.spec && !S.v12.adv) { Sfx.deny(); showToast('当前尚未晋升，无需重置职业', 1.5); return false; }
  const c = v12ResetClassCost();
  if (!c.free) {
    const pay = c.pay; let okp = true; for (const k in pay) if ((S.bag[k] || 0) < pay[k]) okp = false;
    if (!okp) { Sfx.deny(); showToast('重置职业需要 幸存者笔记×1 或 零件×3', 1.9); return false; }
    for (const k in pay) takeItem(k, pay[k]);
  } else S.flags.v12ClassResetUsed = true;
  let refund = 0;
  for (const k of Object.keys(S.talents || {})) {
    const t = TALENT_BY_ID[k]; if (t && (t.tree === 'spec' || t.tree === 'adv')) { refund += S.talents[k] || 0; delete S.talents[k]; }
  }
  S.v12.spec = null; S.v12.adv = null;
  S.talentPoints = (S.talentPoints || 0) + refund; S.hp = Math.min(maxHp(), S.hp);
  V12.node = null; V12.ptsFlashSet = true; V11.ptsFlash = 1.6; Sfx.good && Sfx.good(); saveGame();
  showToast(`职业已重置为「${v11ClassDef(S.cls).name}」：返还专精天赋 ${refund} 点（${c.free ? '本次免费' : '消耗 ' + Object.keys(c.pay).map(q => ITEMS[q].name + '×' + c.pay[q]).join(' + ')}）· 通用 / 基础职业天赋保留`, 3.0);
  return true;
}

// ------------------------------ 8) 天赋可用性 / 购买（支持 spec / adv 树） ------------------------------
function talentState(id) {
  const t = TALENT_BY_ID[id]; if (!t) return { ok: false, reason: '无此天赋', rank: 0, max: 1 };
  const rank = v5T(id); const max = t.max;
  if (rank >= max) return { ok: false, reason: '已满', rank, max };
  if (t.tree === 'spec' || t.tree === 'adv') {
    const cur = S.v12 || {};
    if (t.tree === 'spec' && cur.spec !== t.spec) return { ok: false, reason: `需先晋升「${V12_SPEC_BY_ID[t.spec] ? V12_SPEC_BY_ID[t.spec].name : t.spec}」`, rank, max };
    if (t.tree === 'adv' && cur.adv !== t.adv) return { ok: false, reason: `需先二转「${V12_ADV_BY_ID[t.adv] ? V12_ADV_BY_ID[t.adv].name : t.adv}」`, rank, max };
  } else if (t.cls && S.cls !== t.cls) return { ok: false, reason: '职业不符', rank, max };
  if (t.req && v5T(t.req[0]) < t.req[1]) { const rt = TALENT_BY_ID[t.req[0]]; return { ok: false, reason: `需先点「${rt ? rt.name : t.req[0]}」${t.req[1]} 层`, rank, max }; }
  if (t.reqs) for (const r of t.reqs) if (v5T(r[0]) < r[1]) { const rt = TALENT_BY_ID[r[0]]; return { ok: false, reason: `需先点「${rt ? rt.name : r[0]}」${r[1]} 层`, rank, max }; }
  if ((S.talentPoints || 0) <= 0) return { ok: false, reason: '天赋点不足', rank, max };
  return { ok: true, reason: '', rank, max };
}
function talentBuy(id) {
  const t = TALENT_BY_ID[id]; const st = talentState(id);
  if (!st.ok) { Sfx.deny(); showToast('无法学习天赋：' + st.reason, 1.8); if (st.reason === '天赋点不足') V11.ptsFlash = 1.2; return false; }
  S.talents[id] = (S.talents[id] || 0) + 1; S.talentPoints -= 1;
  if (id === 'gen_tough' || id === 'worker_hide') S.hp = Math.min(maxHp(), S.hp + 8);
  if (t.tree === 'spec' || t.tree === 'adv') S.hp = Math.min(maxHp(), S.hp);
  Sfx.levelup(); saveGame(); V11.ptsFlash = 1.0;
  showToast(`天赋提升：${t.name} ${S.talents[id]}/${st.max}（${V11_TIER_NAME[t.tier || 0]}）· 剩余天赋点 ${S.talentPoints}`, 2.2);
  return true;
}

// ------------------------------ 9) 晋升被动 / 天赋接入既有公式 ------------------------------
function v12MaxHpBonus() { return v5T('w_guard_a') * 12 + (v12HasAdv('w_titan') ? 40 : 0); }
function v12ArmorBonus() { return v5T('w_guard_a') * 3 + (v12HasSpec('w_guard') ? 6 : 0) + (v12HasSpec('v_riot') ? 4 : 0) + v5T('v_riot_a') * 1 + (v12HasAdv('w_bulwark') ? 10 : 0); }
function v12CritBonus() { return (v12HasSpec('v_marks') ? 0.08 : 0) + (v12HasSpec('r_assn') ? 0.10 : 0) + v5T('v_marks_b') * 0.05 + (v12HasAdv('v_deadeye') ? 0.12 : 0); }
function v12DmgTakenMul() { return Math.max(0.4, 1 - (v12HasSpec('w_guard') ? 0.06 : 0) - v5T('w_guard_core') * 0.08 - (v5T('w_titan') > 0 && S.hp < maxHp() * 0.3 ? 0.25 : 0) - (v12HasAdv('w_bulwark') ? 0.12 : 0) - (v12HasAdv('v_wall') ? 0.10 : 0)); }
function v12HungerMul() { return clamp(1 - (v12HasSpec('s_surv') ? 0.15 : 0) - v5T('s_surv_a') * 0.03 - (v12HasAdv('s_wild') ? 0.20 : 0), 0.35, 1); }
function v11HungerMul() { return clamp(v11HungerMulBase() * v12HungerMul(), 0.30, 1); }
function v11HungerMulBase() { return clamp(1 - v5T('gen_diet') * 0.08 - v5T('scav_pack') * 0.06, 0.45, 1); }
function v5NoiseMulBase() { return clamp(1 - v5T('gen_quiet') * 0.12 - v5T('gen_night') * 0.06 - (S.cls === 'rogue' ? 0.15 : 0) - v5T('rog_quiet') * 0.10 - (v12HasSpec('r_assn') ? 0.20 : 0) - v5T('r_assn_a') * 0.04 - (v12HasAdv('r_phantom') ? 0.25 : 0) - (v12HasAdv('v_deadeye') ? 0.25 : 0), 0.15, 1); }
function v5BackstabMulBase() { return 1 + v5T('gen_quiet') * 0.12 + (S.cls === 'rogue' ? 0.10 : 0) + v5T('rog_back') * 0.15 + (v12HasSpec('r_assn') ? 0.25 : 0) + v5T('r_assn_b') * 0.12 + (v12HasAdv('r_reaper') ? 0.30 : 0); }
function v5LockGreenBonus() { return (S.cls === 'scav' ? -0.03 : 0) - v5T('scav_lock') * 0.03 - v5T('eng_lock') * 0.04 - v5T('rog_lock') * 0.02 - (v12HasSpec('r_lock') ? 0.15 : 0) - v5T('r_lock_a') * 0.03 - (v12HasAdv('r_keymaster') ? 0.10 : 0); }
function v5UseTimeMulBase(id) {
  let m = 1; const it = ITEMS[id];
  if (it && (it.kind === 'med' || id === 'vitamins')) {
    if (S.cls === 'nurse') m -= 0.30; m -= v5T('nurse_hands') * 0.08; m -= v5T('gen_bandage') * 0.10;
    if (S.hp < maxHp() * 0.3) m -= v5T('nurse_rescue') * 0.15 + v5T('gen_bandage') * 0.05;
    m -= (v12HasSpec('n_medic') ? 0.15 : 0) + v5T('n_medic_a') * 0.05 + (v12HasAdv('n_chief') ? 0.20 : 0) + (v12HasAdv('n_angel') ? 0.05 : 0);
    if (S.hp < maxHp() * 0.3) m -= v5T('n_medic_b') * 0.15;
  }
  return Math.max(0.25, m);
}
function v5HealBonusBase(id) { return id === 'bandage' ? (S.cls === 'nurse' ? 3 : 0) + v5T('nurse_bleed') * 3 + v5T('nurse_rescue') * 2 + v5T('n_medic_a') * 3 + (v12HasAdv('n_chief') ? 4 : 0) : 0; }
function carryCap() { return 22 + S.attrs.str * 3 + v5T('gen_tough') * 2 + v5T('gen_light') * 3 + v5T('scav_pack') * 2 + (S.cls === 'worker' ? 3 : 0) + (v12HasSpec('s_surv') ? 4 : 0) + v5T('s_surv_b') * 2 + (v12HasAdv('s_wild') ? 8 : 0); }
function v5ArmorBonusV12() { return 0; }
function v12DamageMulBase(wid) {
  const w = WEAPONS[wid]; const st = S.weapons[wid];
  const qm = 1 + (st && wid !== 'fists' ? (st.lv - 1) * 0.08 + (st.affix === 'sharp' ? 0.12 : 0) : 0);
  const pain = 1 - painEff() * 0.0012 * (1 - v5T('gen_mettle') * 0.15);
  if (w.kind === 'melee') {
    const blade = wtypeOf(wid) === 'blade' ? 1 + v5T('rog_agile') * 0.04 : 1;
    const berserk = (1 + (v12HasSpec('w_ber') ? 0.10 : 0) + v5T('w_ber_b') * 0.08 + (v5T('w_ber_core') > 0 && S.hp < maxHp() * 0.4 ? 0.20 : 0) + (S.hp < maxHp() * 0.4 ? v5T('w_ber_core') * 0.20 : 0));
    const guardCore = 1 + v5T('w_guard_b') * 0.06;   // 重击基础加成（普通攻击也轻微受益，重击另算）
    return (1 + S.attrs.str * 0.12 + skillLv('melee') * 0.12 + v5T('worker_arm') * 0.08) * pain * qm * blade * berserk * guardCore * ((typeof v8Buff === 'function' && v8Buff('vigor') > 0) ? 1.10 : 1);
  }
  const gunBonus = (S.cls === 'veteran' ? 0.10 : 0) + v5T('veteran_gun') * 0.05 + (v12HasAdv('v_ace') ? 0.10 : 0) + (v12HasAdv('e_gunsmith') ? 0.12 : 0) + (v12HasAdv('e_cannoneer') && (w.skill === 'rifle' || w.skill === 'shotgun') ? 0.18 : 0);
  if (w.skill === 'pistol') return (1 + skillLv('pistol') * 0.08) * qm * (1 + gunBonus + v5T('v_marks_a') * 0.04 + (v12HasSpec('v_marks') ? 0.08 : 0) + v5T('e_armorer_a') * 0.04 + (v12HasSpec('e_armorer') ? 0.08 : 0));
  if (w.skill === 'rifle') return (1 + skillLv('rifle') * 0.10) * qm * (1 + gunBonus + v5T('v_marks_a') * 0.04 + (v12HasSpec('v_marks') ? 0.08 : 0) + v5T('e_armorer_a') * 0.04 + (v12HasSpec('e_armorer') ? 0.08 : 0));
  if (w.skill === 'shotgun') return (1 + skillLv('shotgun') * 0.10) * qm * (1 + gunBonus + (v12HasSpec('v_riot') ? 0.12 : 0) + v5T('v_riot_a') * 0.05 + v5T('e_armorer_a') * 0.04 + (v12HasSpec('e_armorer') ? 0.08 : 0));
  return (1 + skillLv('pistol') * 0.08) * qm * (1 + gunBonus);
}

// ------------------------------ 10) 动作路由 ------------------------------
function v12OnAction(id, p) {
  switch (id) {
    case 'v12_tab': V12.tab = p; Sfx.click && Sfx.click(); return true;
    case 'v12_tsel': V12.sel = p; Sfx.click && Sfx.click(); return true;
    case 'v12_csel': V12.clsSel = p; Sfx.click && Sfx.click(); return true;
    case 'v12_node': V12.node = p; Sfx.click && Sfx.click(); return true;
    case 'v12_eqsel': V12.eqSel = p; Sfx.click && Sfx.click(); return true;
    case 'v12_sel': { const a = String(p).split('|'); v12Select(a[0], a.slice(1).join('|')); return true; }
    case 'v7_sel': { const a = String(p).split('|'); const key = a.slice(1).join('|'); if (key.startsWith('w:') || key.startsWith('a:')) v12Select(a[0], key); else v7Select(a[0], key); return true; }
    case 'v12_bind': v9BindQuick(p); return true;
    case 'v12_salvage_a': v8SalvageArmor(Number(p)); return true;
    case 'v12_respec': {
      if (v11SpentTalents() <= 0) { Sfx.deny(); showToast('还没有已点天赋，无需洗点', 1.5); return true; }
      if (V12.respecArm && gameT <= V12.respecArm) { V12.respecArm = 0; v11Respec(); v12EnsureState(S); if (S.v12.spec !== undefined) { S.talentPoints = Math.max(0, (S.talentPoints || 0)); } V11.ptsFlash = 1.6; }
      else { V12.respecArm = gameT + 5; Sfx.click && Sfx.click(); showToast('再点一次「确认洗点」即可返还全部天赋点（5.0 秒内有效）', 2.0); }
      return true;
    }
    case 'v12_deposit': v12DepositMats(p); return true;
    case 'v12_dep_ammo': V12.depAmmo = !V12.depAmmo; Sfx.click && Sfx.click(); return true;
    case 'v12_dep_all': V12.depAll = !V12.depAll; Sfx.click && Sfx.click(); return true;
    case 'v12_promote': v12Promote(p); return true;
    case 'v12_reset_cls': v12ResetClass(); return true;
  }
  return false;
}
function v12Select(src, key) {
  if (String(key).startsWith('w:')) { const id = String(key).slice(2); if (!(S.weapons[id] && S.weapons[id].owned)) return; }
  else if (String(key).startsWith('a:')) { }
  else if (!ITEMS[key] || (src === 'stash' ? (S.stash[key] || 0) : (S.bag[key] || 0)) <= 0) return;
  S.invSel = key; S.invSrc = src; if (S.dropAsk && S.dropAsk !== src + '|' + key) S.dropAsk = null; Sfx.click && Sfx.click();
}
function v9OnAction(id, p) {
  if (typeof v13OnAction === 'function' && v13OnAction(id, p)) return true;
  if (typeof v15OnAction === 'function' && v15OnAction(id, p)) return true;
  if (v12OnAction(id, p)) return true;
  if (typeof v11OnAction === 'function' && v11OnAction(id, p)) return true;
  if (id === 'v9_quick') { v9QuickUse(+p || 0); return true; }
  if (id === 'v9_bind') { v9BindQuick(S.invSel); return true; }
  if (id === 'v9_qfold') { V9.qCol = !V9.qCol; Sfx.click && Sfx.click(); return true; }
  if (id === 'v9_lvdot') { if (S.phase === 'playing') { S.panel = 'char'; mouse.down = false; V9.dot = 0; Sfx.open && Sfx.open(); } return true; }
  return false;
}