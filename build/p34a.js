// =====================================================================================
//  v34 覆盖层（p34a.js）—— 地区多任务化 + 地区 NPC 生态 + 任务独占工具/配方奖励
//  · 纯追加覆盖层：不改 v27/v28(v32)/v33 代码，最终 index.html 仍为单文件 2D Canvas 可运行形态
//  · 存档：全部挂在 S.v34（字段带默认值，旧档读取时自动补全）；主线进度/委托进度/声望/独占工具/评价
//  · 缓存键：v14BuildCache/v14BakeStrip 完全不动；NPC、装置、炮塔曳光、诱饵、提示、飘字全走动态绘制层
//  · 数据：
//      V34_DIST[地区] = { name, short, device:{id,name,x,hint}, chain:[主线步骤], daily:[本地委托池] }
//      步骤 obj = { kind:'device'|'loot'|'lock'|'kill'|'silentkill'|'breaker'|'alarm'|'barricade'|'horde'|'extract', ... }
//      步骤评价 = { loudMax, noAlarm, limit, intact }（撤离类目标结算时判定）
//      V34_NPC[地区] = [ { id, name, role, x, cond, intro, intel, barter[], heal[], repair, tool } ]
//      V34_TOOLS[toolId] = { name, dist, desc }（独占工具：潜行鞋/破拆工具包/消音件/样本冷箱/穿甲弹配方/诱饵罐）
//  · 状态字段 S.v34 = { ver, rep{dist}, main{dist:0..3}, mp{dist}, daily{dist:{id,prog}}, cnt{dist},
//                      tools{}, bait, evals{dist}, flags{} }
//  · 运行期 V34 = { npcs[], visit{ loud, alarm, kill, ktype, silentKill, t0, intact, coolerOn, grinderCharge,
//                    evidence, deconUsed, turretOn, turretCd }, menu, baits[], rewarding }
//  · 调试：__UC.v34 = { state, npcs, visit, menu, enter, openNpc, pick, useDevice, interact, prompt, give, rep,
//                      setMain, eval, version }
// =====================================================================================
(function () {
  'use strict';

  const V34_IDS = ['market', 'hardware', 'police', 'hospital', 'checkpoint'];
  const V34_REP_MAX = 100;
  const V34_VER = 1;
  const V34_MED = ['bandage', 'disinf', 'medkit', 'painkiller', 'herb', 'anti'];

  // ---------- 独占工具表 ----------
  const V34_TOOLS = {
    stealthpad: { name: '潜行鞋', dist: 'market', desc: '潜行/蹲行脚步声噪音 −25%，低噪音评价更好拿' },
    breacher: { name: '破拆工具包', dist: 'hardware', desc: '开锁有效等级 +1，开锁噪音 −40%' },
    silencer: { name: '自制消音件', dist: 'police', desc: '枪声噪音 −38%，但枪械伤害 −8%（取舍）' },
    coldbox: { name: '样本冷箱', dist: 'hospital', desc: '搜刮医疗/储物节点 45% 额外多出 1 件医疗物资；样本完整评价受保护' },
    apammo: { name: '穿甲弹配方', dist: 'checkpoint', desc: '枪械伤害 +10%（对护甲/厚皮目标同样生效）' },
    bait: { name: '诱饵罐', dist: 'hardware', desc: '按 Z 朝面向投掷：落点 5.5m 外制造两轮 8m 噪音，把丧尸引开（数量有限）' },
  };

  // ---------- 地区配置 ----------
  const V34_DIST = {
    market: {
      name: '好邻居便利店', short: '便利',
      device: { id: 'cooler', name: '冷柜温控器', x: 9.0, hint: 'E 接通冷柜温控器（低噪音）' },
      chain: [
        { id: 'm1', title: '断电的冷柜', desc: '接通冷柜温控器（E），让冷柜恢复供电', obj: { kind: 'device', dev: 'cooler' }, xp: 40, rep: 10, items: [['bandage', 1]] },
        { id: 'm2', title: '货架上的药', desc: '在便利店搜出 2 件医疗物资（绷带/消毒剂/急救包/止痛药/草药）', obj: { kind: 'loot', ids: V34_MED, n: 2 }, xp: 45, rep: 10, items: [['food', 1]] },
        { id: 'm3', title: '安静地离开', desc: '低噪音撤离：响动 ≤ 1 次、未触发警报（240 秒内）', obj: { kind: 'extract', loudMax: 1, noAlarm: true, limit: 240 }, xp: 55, rep: 12, tool: 'stealthpad' },
      ],
      daily: [
        { id: 'dm1', title: '补货清单', desc: '搜出 2 个零件带回', obj: { kind: 'loot', ids: ['parts'], n: 2 }, rep: 6, xp: 25, items: [['ammo9', 6]] },
        { id: 'dm2', title: '清掉门口的游荡者', desc: '击杀 3 只丧尸', obj: { kind: 'kill', n: 3 }, rep: 6, xp: 25, items: [['food', 1]] },
        { id: 'dm3', title: '安静的清场', desc: '零响动击杀 2 只丧尸（本趟响动次数必须为 0）', obj: { kind: 'silentkill', n: 2 }, rep: 8, xp: 30, items: [['bandage', 1]] },
      ],
    },
    hardware: {
      name: '铁砧五金店', short: '五金',
      device: { id: 'grinder', name: '砂轮切割机', x: 22.6, hint: 'E 启动砂轮切割机（预切 1 次：下次开锁失败被无视）' },
      chain: [
        { id: 'h1', title: '先断电', desc: '拉下配电箱电闸（E），让全店警铃与警报器失效', obj: { kind: 'breaker', n: 1 }, xp: 45, rep: 10, items: [['parts', 1]] },
        { id: 'h2', title: '拆回零件', desc: '在五金店搜出 3 个零件', obj: { kind: 'loot', ids: ['parts'], n: 3 }, xp: 45, rep: 10, items: [['metal', 1]] },
        { id: 'h3', title: '不留响动地撤离', desc: '低噪音撤离：响动 ≤ 1 次、未触发警报（260 秒内）', obj: { kind: 'extract', loudMax: 1, noAlarm: true, limit: 260 }, xp: 60, rep: 12, tool: 'breacher' },
      ],
      daily: [
        { id: 'dh1', title: '修电闸', desc: '拉下配电箱电闸', obj: { kind: 'breaker', n: 1 }, rep: 8, xp: 30, items: [['parts', 1]] },
        { id: 'dh2', title: '拆点废铁', desc: '搜出 3 块废铁', obj: { kind: 'loot', ids: ['metal'], n: 3 }, rep: 6, xp: 25, items: [['wood', 2]] },
        { id: 'dh3', title: '加固路障', desc: '设置 1 个路障（需要木板）', obj: { kind: 'barricade', n: 1 }, rep: 7, xp: 25, items: [['ducttape', 1]] },
      ],
    },
    police: {
      name: '第九分局', short: '警局',
      device: { id: 'evidence', name: '证物登记终端', x: 17.4, hint: 'E 查询证物登记终端（标出本场 ★ 高价值容器）' },
      chain: [
        { id: 'p1', title: '关掉警铃', desc: '关闭一处警铃（E）', obj: { kind: 'alarm', n: 1 }, xp: 50, rep: 11, items: [['ammo9', 8]] },
        { id: 'p2', title: '证据在柜子里', desc: '在本区打开一个 ≥ 3 级的锁', obj: { kind: 'lock', lv: 3, n: 1 }, xp: 55, rep: 11, items: [['chip', 1]] },
        { id: 'p3', title: '无警报撤离', desc: '无警报撤离：全程未触发警铃/车辆警报（300 秒内）', obj: { kind: 'extract', noAlarm: true, limit: 300 }, xp: 65, rep: 13, tool: 'silencer' },
      ],
      daily: [
        { id: 'dp1', title: '静默处理警铃', desc: '关闭 1 处警铃（没响着关闭也算）', obj: { kind: 'alarm', n: 1 }, rep: 8, xp: 30, items: [['ammo9', 8]] },
        { id: 'dp2', title: '撬开高级锁', desc: '打开一个 ≥ 3 级的锁', obj: { kind: 'lock', lv: 3, n: 1 }, rep: 8, xp: 30, items: [['chip', 1]] },
        { id: 'dp3', title: '拆掉尸群锚点', desc: '击杀 1 只嘶吼者或特殊感染者', obj: { kind: 'kill', types: ['screamer', 'special'], n: 1 }, rep: 9, xp: 35, items: [['ammo12', 2]] },
      ],
    },
    hospital: {
      name: '圣玛丽医院', short: '医院',
      device: { id: 'decon', name: '净化喷淋装置', x: 13.9, hint: 'E 启动净化喷淋（感染 −20，会发出工作噪音）' },
      chain: [
        { id: 'hh1', title: '净化消毒', desc: '启动净化喷淋装置（E）', obj: { kind: 'device', dev: 'decon' }, xp: 55, rep: 11, items: [['disinf', 1]] },
        { id: 'hh2', title: '取回样本', desc: '在医院搜出 1 件样本类物资（电子元件=样本冷盒 / 急救包）', obj: { kind: 'loot', ids: ['chip', 'medkit'], n: 1 }, xp: 55, rep: 11, items: [['bandage', 2]] },
        { id: 'hh3', title: '带样本撤离', desc: '物资/样本完整撤离（300 秒内）', obj: { kind: 'extract', intact: true, limit: 300 }, xp: 70, rep: 14, tool: 'coldbox' },
      ],
      daily: [
        { id: 'dhh1', title: '补充医疗物资', desc: '搜出 2 件医疗物资', obj: { kind: 'loot', ids: V34_MED, n: 2 }, rep: 7, xp: 28, items: [['herb', 1]] },
        { id: 'dhh2', title: '清理感染区', desc: '击杀 4 只丧尸', obj: { kind: 'kill', n: 4 }, rep: 6, xp: 26, items: [['disinf', 1]] },
        { id: 'dhh3', title: '零响动取药', desc: '零响动击杀 2 只丧尸', obj: { kind: 'silentkill', n: 2 }, rep: 9, xp: 32, items: [['painkiller', 1]] },
      ],
    },
    checkpoint: {
      name: '军事检查站', short: '检查站',
      device: { id: 'turret', name: '自动炮塔', x: 16.0, hint: 'E 修复/开关自动炮塔（修复需零件×3）' },
      chain: [
        { id: 'c1', title: '修复炮塔', desc: '用零件×3 修复自动炮塔（E），再按 E 启动它', obj: { kind: 'device', dev: 'turret' }, xp: 60, rep: 12, items: [['ammo12', 3]] },
        { id: 'c2', title: '撑过一次尸潮', desc: '在检查站撑过一次尸潮（存活）', obj: { kind: 'horde', n: 1 }, xp: 70, rep: 14, items: [['ammo556', 8]] },
        { id: 'c3', title: '限时撤离', desc: '300 秒内无警报撤离检查站', obj: { kind: 'extract', noAlarm: true, limit: 300 }, xp: 80, rep: 16, tool: 'apammo' },
      ],
      daily: [
        { id: 'dc1', title: '战斗清场', desc: '击杀 5 只丧尸', obj: { kind: 'kill', n: 5 }, rep: 9, xp: 36, items: [['ammo556', 8]] },
        { id: 'dc2', title: '破开军用锁', desc: '打开一个 ≥ 4 级的锁', obj: { kind: 'lock', lv: 4, n: 1 }, rep: 10, xp: 38, items: [['powder', 1]] },
        { id: 'dc3', title: '干净利落', desc: '零响动击杀 2 只丧尸', obj: { kind: 'silentkill', n: 2 }, rep: 10, xp: 38, items: [['ammo12', 3]] },
      ],
    },
  };

  // ---------- 地区 NPC 表（每区 2 个：1 常驻 + 1 条件出现） ----------
  const V34_NPC = {
    market: [
      { id: 'n_m_amei', name: '阿梅', role: '受困店员', x: 16.0, cond: 'always', col: '#d99a6a',
        intro: '“货架后面……我还以为只剩我一个。冷柜断电了，里面的药还能用，前提是先把温控器接通。”',
        intel: '【便利店】冷柜温控器在货架靠里一侧（E 接通）。冷柜恢复供电后搜冷柜会额外掉出医疗物资；收银台警报器响了会引来尸群。',
        barter: [
          { give: [['food', 1]], get: [['bandage', 1]], rep: 0, txt: '罐头×1 → 绷带×1' },
          { give: [['cloth', 3]], get: [['herb', 2]], rep: 10, txt: '布料×3 → 草药×2（地区声望 10）' },
        ],
        tool: { id: 'stealthpad', req: '布料×3 + 零件×2 · 声望 55', cost: [['cloth', 3], ['parts', 2]], rep: 55 },
      },
      { id: 'n_m_xiaobei', name: '小北', role: '拾荒少年', x: 32.4, cond: 'calm', col: '#8fb4d8',
        intro: '“嘘——别出声。我在这儿蹲了半宿，外面那些东西听得见脚步声。”',
        intel: '【便利店】低噪音完成地区主线能拿独占奖励「潜行鞋」：潜行/蹲行脚步声 −25%；本地委托每完成一次，重复刷的声望收益会递减。',
        barter: [
          { give: [['parts', 2]], get: [['ammo9', 8]], rep: 0, txt: '零件×2 → 9mm 弹药×8' },
          { give: [['wood', 2]], get: [['food', 1]], rep: 0, txt: '木板×2 → 罐头×1' },
        ] },
    ],
    hardware: [
      { id: 'n_h_laozhou', name: '老周', role: '维修工', x: 12.0, cond: 'always', col: '#c8a26a',
        intro: '“电闸、切割机、路障……这店里的东西我都修过。家伙坏了，拿零件来。”',
        intel: '【五金店】拉下电闸（E）可让全店警铃失效、丧尸视野 −20%；砂轮切割机预切一次，能无视下一次开锁失败与卡锁。',
        repair: { parts: 1, dur: 20 },
        barter: [
          { give: [['parts', 2]], get: [['wood', 2]], rep: 0, txt: '零件×2 → 木板×2' },
          { give: [['parts', 2], ['ducttape', 1]], get: [['@bait', 2]], rep: 20, txt: '零件×2 + 胶带×1 → 诱饵罐×2（地区声望 20）' },
        ],
        tool: { id: 'breacher', req: '废铁×3 + 零件×3 · 声望 55', cost: [['metal', 3], ['parts', 3]], rep: 55 },
      },
      { id: 'n_h_huique', name: '灰雀', role: '侦察兵', x: 33.4, cond: 'noAlarm', col: '#a0c8a0',
        intro: '“别抬头。三号货架后面有东西在动……我是跟着尸潮的动线过来的。”',
        intel: '【全图】尸群围绕嘶吼者/特殊感染者等锚点聚拢：点杀锚点，周围丧尸会短暂失去目标；硬刚也能过，但潜行绕后窗口就在那 2 秒。',
        barter: [
          { give: [['ammo9', 8]], get: [['ammo12', 4]], rep: 0, txt: '9mm×8 → 12号霰弹×4' },
          { give: [['parts', 3]], get: [['suppkit', 1]], rep: 15, txt: '零件×3 → 消音器零件×1（地区声望 15）' },
        ] },
    ],
    police: [
      { id: 'n_p_chen', name: '陈警官', role: '伤残警员', x: 8.6, cond: 'always', col: '#5a7ab0',
        intro: '“军械柜的锁是四级电子锁。警铃没关就撬，整条街都会醒来。”',
        intel: '【警局】先关警铃（E）再做主线；证物登记终端（E）会标出本场 ★ 高价值容器；无警报撤离能拿「消音件」。',
        barter: [
          { give: [['ammo12', 2]], get: [['ammo9', 10]], rep: 0, txt: '12号霰弹×2 → 9mm 弹药×10' },
          { give: [['parts', 2], ['cloth', 2]], get: [['ammo556', 8]], rep: 15, txt: '零件×2 + 布料×2 → 步枪弹×8（地区声望 15）' },
        ],
        tool: { id: 'silencer', req: '电子元件×2 + 零件×4 · 声望 60', cost: [['chip', 2], ['parts', 4]], rep: 60 },
      },
      { id: 'n_p_su', name: '苏医生', role: '流动医护', x: 23.4, cond: 'hurt', col: '#c87a8a',
        intro: '“你脸色不对——低烧了？坐下，我看看。”',
        intel: '【医护】感染 ≥ 60 会进入低烧并持续恶化：草药/消毒剂能压下去，别让读数飙到 100。',
        heal: [
          { item: 'herb', n: 1, inf: -25, txt: '草药×1 → 感染 −25' },
          { item: 'bandage', n: 2, hp: 30, txt: '绷带×2 → 生命 +30' },
        ],
        barter: [ { give: [['cleanwater', 1]], get: [['herb', 1]], rep: 0, txt: '净水×1 → 草药×1' } ] },
    ],
    hospital: [
      { id: 'n_hh_lin', name: '林医生', role: '感染科医生', x: 15.4, cond: 'always', col: '#8fd0c8',
        intro: '“样本在冷柜里。喷淋装置还能用——先把自己洗干净，再去碰样本。”',
        intel: '【医院】净化喷淋（E）能感染 −20；样本类物资是电子元件（样本冷盒）与急救包；带样本完整撤离给「样本冷箱」。',
        heal: [
          { item: 'disinf', n: 1, inf: -30, txt: '消毒剂×1 → 感染 −30' },
          { item: 'bandage', n: 1, hp: 20, txt: '绷带×1 → 生命 +20' },
        ],
        tool: { id: 'coldbox', req: '急救包×1 + 布料×2 · 声望 60', cost: [['medkit', 1], ['cloth', 2]], rep: 60 },
      },
      { id: 'n_hh_lan', name: '阿兰', role: '值班护士', x: 28.2, cond: 'calm', col: '#d8a8c0',
        intro: '“隔离门后面一直有咳嗽声……别把重武器往那儿招呼，样本会被震坏的。”',
        intel: '【医院】隔离门与感染区咳嗽声会吸引尸群：先净化、再取样本、最后安静撤离。',
        barter: [
          { give: [['cloth', 2]], get: [['bandage', 2]], rep: 0, txt: '布料×2 → 绷带×2' },
          { give: [['herb', 2]], get: [['disinf', 1]], rep: 12, txt: '草药×2 → 消毒剂×1（地区声望 12）' },
        ] },
    ],
    checkpoint: [
      { id: 'n_c_han', name: '韩少尉', role: '留守军官', x: 23.6, cond: 'always', col: '#6a8a6a',
        intro: '“炮塔还能转，缺三颗零件。修好它，再决定是守着路障还是走。”',
        intel: '【检查站】自动炮塔修复需零件×3，启动后会自动射击 11m 内最近的丧尸；撑过一次尸潮才算完成主线第二步。',
        barter: [
          { give: [['ammo9', 12]], get: [['ammo556', 6]], rep: 0, txt: '9mm×12 → 步枪弹×6' },
          { give: [['powder', 1]], get: [['ammo12', 3]], rep: 15, txt: '火药×1 → 12号霰弹×3（地区声望 15）' },
        ],
        tool: { id: 'apammo', req: '火药×2 + 电子元件×1 · 声望 65', cost: [['powder', 2], ['chip', 1]], rep: 65 },
      },
      { id: 'n_c_laok', name: '老K', role: '流动商人', x: 6.6, cond: 'always', col: '#c8b07a',
        intro: '“枪、弹、罐头，我这儿都能换。只认物资，不认钱。”',
        intel: '【商队】诱饵罐按 Z 投出：朝面向 5.5m 外响起两轮 8m 噪音，把尸群引开——不想打就别硬打。',
        barter: [
          { give: [['wood', 1], ['metal', 1]], get: [['@bait', 2]], rep: 0, txt: '木板×1 + 废铁×1 → 诱饵罐×2' },
          { give: [['parts', 3]], get: [['suppkit', 1]], rep: 20, txt: '零件×3 → 消音器零件×1（地区声望 20）' },
          { give: [['food', 2]], get: [['medkit', 1]], rep: 25, txt: '罐头×2 → 急救包×1（地区声望 25）' },
        ] },
    ],
  };

  // ---------- 存档状态 ----------
  function v34Blank() {
    const rep = {}, main = {}, mp = {}, daily = {}, cnt = {}, evals = {};
    for (const k of V34_IDS) { rep[k] = 0; main[k] = 0; mp[k] = 0; daily[k] = null; cnt[k] = 0; evals[k] = {}; }
    return { ver: V34_VER, rep, main, mp, daily, cnt, tools: {}, bait: 0, evals, flags: {} };
  }
  function v34Ensure() {
    if (typeof S === 'undefined' || !S) return v34Blank();
    if (!S.v34 || typeof S.v34 !== 'object') S.v34 = v34Blank();
    const d = S.v34;
    if (!d.rep || typeof d.rep !== 'object') d.rep = {};
    if (!d.main || typeof d.main !== 'object') d.main = {};
    if (!d.mp || typeof d.mp !== 'object') d.mp = {};
    if (!d.daily || typeof d.daily !== 'object') d.daily = {};
    if (!d.cnt || typeof d.cnt !== 'object') d.cnt = {};
    if (!d.evals || typeof d.evals !== 'object') d.evals = {};
    if (!d.tools || typeof d.tools !== 'object') d.tools = {};
    if (!d.flags || typeof d.flags !== 'object') d.flags = {};
    if (typeof d.bait !== 'number') d.bait = 0;
    for (const k of V34_IDS) {
      if (typeof d.rep[k] !== 'number') d.rep[k] = 0;
      if (typeof d.main[k] !== 'number') d.main[k] = 0;
      if (typeof d.mp[k] !== 'number') d.mp[k] = 0;
      if (typeof d.cnt[k] !== 'number') d.cnt[k] = 0;
      if (d.daily[k] === undefined) d.daily[k] = null;
      if (!d.evals[k] || typeof d.evals[k] !== 'object') d.evals[k] = {};
    }
    d.ver = V34_VER;
    return d;
  }

  // ---------- 运行期状态 ----------
  const V34 = {
    npcs: [], menu: null, baits: [], fromTurret: false,
    visit: {},
    rewarding: false,
  };
  function v34ResetVisit() {
    V34.visit = { loud: 0, alarm: false, kill: 0, ktype: {}, silentKill: 0, t0: gameT, intact: true, npcSaved: false, coolerOn: false, grinderCharge: 0, evidence: false, deconUsed: false, turretOn: false, turretCd: 0, hordeSurvived: false };
    V34.baits = [];
  }
  v34ResetVisit();

  function v34F1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function v34Wrap(s, n) { const out = []; for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n)); return out; }

  // ---------- 任务核心 ----------
  function v34ActiveMain() {
    const dist = S.sceneId; const cfg = V34_DIST[dist]; if (!cfg) return null;
    const d = v34Ensure(); const st = d.main[dist] || 0;
    if (st >= cfg.chain.length) return null;
    return { step: cfg.chain[st], idx: st };
  }
  function v34DailyActive() {
    const dist = S.sceneId; const cfg = V34_DIST[dist]; if (!cfg) return null;
    const d = v34Ensure(); const st = d.daily[dist]; if (!st || !st.id) return null;
    const def = cfg.daily.find(q => q.id === st.id); if (!def) return null;
    return { def, state: st };
  }
  function v34NewDaily(dist) {
    const d = v34Ensure(); const cfg = V34_DIST[dist]; if (!cfg) return;
    const pool = cfg.daily; const idx = (d.cnt[dist] || 0) % pool.length; const def = pool[idx];
    d.daily[dist] = { id: def.id, prog: 0, day: S.day || 1 };
    return def;
  }
  function v34GrantTool(id) {
    const d = v34Ensure(); const t = V34_TOOLS[id]; if (!t) return;
    d.tools[id] = true; Sfx.levelup && Sfx.levelup();
    showToast(`获得独占工具：${t.name} —— ${t.desc}`, 4.8);
  }
  function v34AddRep(dist, n, why) {
    const d = v34Ensure(); if (!n || !V34_DIST[dist]) return 0;
    const cnt = d.cnt[dist] || 0;                                  // 重复刷委托收益递减（最低 35%）
    const dim = Math.max(0.35, 1 - 0.1 * cnt);
    const g = Math.max(0.1, Math.round(n * dim * 10) / 10);
    d.rep[dist] = Math.min(V34_REP_MAX, Math.round((d.rep[dist] + g) * 10) / 10);
    showToast(`地区声望 +${v34F1(g)}（${why || '地区任务'}） · ${V34_DIST[dist].name} ${v34F1(d.rep[dist])}/${V34_REP_MAX}`, 2.8);
    return g;
  }
  function v34Gift(items, xp, rep, why) {
    const dist = S.sceneId; const was = V34.rewarding; V34.rewarding = true;
    try {
      if (rep) v34AddRep(dist, rep, why);
      if (xp) addXP(xp);
      if (items) for (const [k, n] of items) { try { if (typeof grantLootBase === 'function') grantLootBase(k, n); else grantLoot(k, n); } catch (e) {} }
    } catch (e) {}
    V34.rewarding = was;
  }
  function v34MainDone(cfg, d, st, step, ev) {
    const dist = S.sceneId;
    d.main[dist] = st + 1; d.mp[dist] = 0; d.evals[dist] = ev || {};
    v34Gift(step.items, step.xp, step.rep, `主线「${step.title}」`);
    if (step.tool && !d.tools[step.tool]) { d.flags['chain_' + dist] = true; v34GrantTool(step.tool); }
    else showToast(`地区主线「${step.title}」完成（${cfg.name}）`, 2.6);
    const nx = cfg.chain[st + 1];
    if (nx) showToast(`新主线目标：${nx.title} —— ${nx.desc}`, 4.0);
    else showToast(`${cfg.name} 地区主线全部完成！可继续刷本地委托冲地区声望，NPC 以物易物与工具兑换已解锁`, 4.2);
  }
  function v34ObjMatch(o, ev) {
    if (!o || o.kind !== ev.kind) return false;
    if (o.kind === 'device') return o.dev === ev.dev;
    if (o.kind === 'lock') return ev.lv >= (o.lv || 1);
    if (o.kind === 'kill') return !o.types || o.types.includes(ev.type);
    if (o.kind === 'loot') return o.ids.includes(ev.k);
    return true;
  }
  function v34CheckMain() {
    const m = v34ActiveMain(); if (!m) return; const o = m.step.obj; if (o.kind === 'extract') return;
    const d = v34Ensure(); if ((d.mp[S.sceneId] || 0) >= (o.n || 1)) v34MainDone(V34_DIST[S.sceneId], d, m.idx, m.step, null);
  }
  function v34CheckDaily() {
    const a = v34DailyActive(); if (!a) return; const need = a.def.obj.n || 1;
    if ((a.state.prog || 0) < need) return;
    const d = v34Ensure(); const dist = S.sceneId;
    d.cnt[dist] = (d.cnt[dist] || 0) + 1; d.daily[dist] = null;
    v34Gift(a.def.items, a.def.xp, a.def.rep, `委托·${a.def.title}`);
    const nx = v34NewDaily(dist);
    if (nx) showToast(`本地委托完成：「${a.def.title}」 · 新委托：${nx.title} —— ${nx.desc}`, 3.6);
  }
  function v34Progress(ev, n) {
    if (V34.rewarding) return;
    const dist = S.sceneId; if (!V34_DIST[dist]) return; n = n || 1;
    const d = v34Ensure();
    const m = v34ActiveMain();
    if (m && v34ObjMatch(m.step.obj, ev)) { d.mp[dist] = (d.mp[dist] || 0) + n; v34CheckMain(); }
    const dl = v34DailyActive();
    if (dl && v34ObjMatch(dl.def.obj, ev)) { dl.state.prog = (dl.state.prog || 0) + n; v34CheckDaily(); }
  }

  // ---------- 进入 / 撤离 ----------
  function v34NpcCondOK(n) {
    const c = n.cond;
    if (c === 'always') return true;
    if (c === 'calm') return !TH.horde && !TH.warn && !V34.visit.alarm;
    if (c === 'noAlarm') return !V34.visit.alarm && !(TH.alarm > 0);
    if (c === 'hurt') return S.hp / Math.max(1, maxHp()) < 0.6 || S.infection > 40;
    return true;
  }
  function v34SpawnNpcs(dist) {
    V34.npcs = [];
    const list = V34_NPC[dist] || []; const cfg = V34_DIST[dist]; const len = SCENES[dist].length;
    const dvx = cfg && cfg.device ? cfg.device.x : 0;
    for (const def of list) {
      if (!v34NpcCondOK(def)) continue;
      let x = def.x;
      if (Math.abs(x - dvx) < 1.6) x += x > dvx ? 1.6 : -1.6;           // 避免和装置重叠
      V34.npcs.push({ id: def.id, def, x: clamp(x, 4.2, len - 3.2), talked: false });
    }
  }
  function v34OnEnter() {
    v34Ensure(); V34.menu = null;
    const dist = S.sceneId;
    if (!V34_DIST[dist]) { V34.npcs = []; return; }
    v34ResetVisit();
    const d = v34Ensure();
    if (!d.daily[dist]) v34NewDaily(dist);
    v34SpawnNpcs(dist);
    const m = v34ActiveMain(); const dl = v34DailyActive();
    if (m) showToast(`【${V34_DIST[dist].name}】主线：${m.step.title} —— ${m.step.desc}`, 3.6);
    if (dl) showToast(`本地委托：${dl.def.title} —— ${dl.def.desc}`, 3.2);
  }
  function v34OnExtract() {
    const dist = S.sceneId; const cfg = V34_DIST[dist]; if (!cfg) return;
    const d = v34Ensure(); const m = v34ActiveMain();
    if (!m || m.step.obj.kind !== 'extract') return;
    const o = m.step.obj; const dt = gameT - V34.visit.t0;
    const ev = {
      done: true, loud: V34.visit.loud, secs: Math.round(dt * 10) / 10,
      silent: V34.visit.loud <= (o.loudMax == null ? 1 : o.loudMax),
      noAlarm: !V34.visit.alarm, intact: !!V34.visit.intact,
      timed: !o.limit || dt <= o.limit, savedNpc: !!V34.visit.npcSaved,
    };
    const okReq = (o.loudMax == null || ev.silent) && (!o.noAlarm || ev.noAlarm) && (!o.limit || ev.timed) && (!o.intact || ev.intact);
    if (okReq) {
      const tags = ['完成 ✔', ev.silent ? '低噪音 ✔' : '', ev.noAlarm ? '无警报 ✔' : '', ev.timed ? '限时 ✔' : '', ev.intact ? '物资完整 ✔' : ''].filter(Boolean).join(' · ');
      showToast(`撤离评价：${tags}（响动 ${ev.loud} 次 · 用时 ${v34F1(ev.secs)}s）`, 4.2);
      v34MainDone(cfg, d, m.idx, m.step, ev);
    } else {
      const miss = [];
      if (o.loudMax != null && !ev.silent) miss.push(`响动 ${ev.loud} > ${o.loudMax}`);
      if (o.noAlarm && !ev.noAlarm) miss.push('触发了警报');
      if (o.limit && !ev.timed) miss.push(`超过 ${o.limit}s`);
      showToast(`撤离评价未达成（${miss.join('、')}）—— 主线保留，可重新进入${cfg.name}再试`, 4.0);
      d.evals[dist] = ev;
    }
  }

  // ---------- 装置 ----------
  function v34DevOn(id) {
    if (id === 'cooler') return V34.visit.coolerOn;
    if (id === 'grinder') return V34.visit.grinderCharge > 0;
    if (id === 'evidence') return V34.visit.evidence;
    if (id === 'decon') return V34.visit.deconUsed;
    if (id === 'turret') return !!(S.v34 && S.v34.flags.turretFixed) && V34.visit.turretOn;
    return false;
  }
  function v34UseDevice(id) {
    const dist = S.sceneId; const cfg = V34_DIST[dist]; const dv = cfg && cfg.device; if (!cfg || !dv || dv.id !== id) return;
    const d = v34Ensure();
    if (id === 'cooler') {
      if (V34.visit.coolerOn) { showToast('冷柜已经恢复供电', 1.6); return; }
      V34.visit.coolerOn = true; emitNoise(P.x, 1.8, 'work', 0); FX.rings.push({ x: dv.x, max: 2.2, t: 0.5, life: 0.5, kind: 'heal' });
      showToast('冷柜温控器接通：冷柜恢复供电，搜冷柜会额外掉出医疗物资', 2.8); Sfx.craft();
      v34Progress({ kind: 'device', dev: 'cooler' }); return;
    }
    if (id === 'grinder') {
      if (V34.visit.grinderCharge > 0) { showToast('砂轮已预切就绪：下一次开锁失败会被无视', 1.8); return; }
      V34.visit.grinderCharge = 1; emitNoise(P.x, 3.0, 'work', 2 * threatMul()); FX.rings.push({ x: dv.x, max: 3.0, t: 0.5, life: 0.5, kind: 'work' });
      showToast('砂轮切割机预切完成：下一次开锁失败不发声、不卡锁、不惊动警铃', 2.8); Sfx.craft(); return;
    }
    if (id === 'evidence') {
      if (V34.visit.evidence) { showToast('终端已查询过：★ 容器已标出', 1.8); return; }
      V34.visit.evidence = true; Sfx.pickup && Sfx.pickup();
      let n = 0;
      for (const nd of (world && world.nodes ? world.nodes : [])) { if (nd.value || nd.lock >= 4 || nd.kind === 'armory' || nd.kind === 'vault') { FX.rings.push({ x: nd.x, max: 1.6, t: 0.9, life: 0.9, kind: 'heal' }); n++; } }
      FX.rings.push({ x: dv.x, max: 2.4, t: 0.5, life: 0.5, kind: 'heal' });
      showToast(`证物登记终端：已标出 ${n} 个高价值/高级锁容器（★）—— 证物柜撬锁时警铃不会响一次`, 3.4); return;
    }
    if (id === 'decon') {
      if (V34.visit.deconUsed) { showToast('喷淋装置的药液已经用完了', 1.8); return; }
      V34.visit.deconUsed = true; S.infection = Math.max(0, S.infection - 20);
      emitNoise(P.x, 4.0, 'work', 2 * threatMul()); FX.rings.push({ x: dv.x, max: 4.0, t: 0.6, life: 0.6, kind: 'work' });
      showToast(`净化喷淋启动：感染 −20（当前 ${v34F1(S.infection)}）· 喷淋声会引来附近丧尸`, 2.8); Sfx.craft();
      v34Progress({ kind: 'device', dev: 'decon' }); return;
    }
    if (id === 'turret') {
      if (!d.flags.turretFixed) {
        if ((S.bag.parts || 0) < 3) { Sfx.deny(); showToast(`自动炮塔缺零件（需要 零件×3，有 ${S.bag.parts || 0}）`, 2.2); return; }
        takeItem('parts', 3); d.flags.turretFixed = true; Sfx.craft(); V34.visit.turretOn = true; V34.visit.turretCd = 0.6;
        showToast('自动炮塔已修复并启动：会自动射击 11m 内最近的目标（每次 46 伤害）', 3.0);
        v34Progress({ kind: 'device', dev: 'turret' }); return;
      }
      V34.visit.turretOn = !V34.visit.turretOn; V34.visit.turretCd = 0.4; Sfx.click();
      showToast(V34.visit.turretOn ? '自动炮塔已启动' : '自动炮塔已关闭（省弹药，避免误引尸群）', 1.8); return;
    }
  }

  // ---------- NPC 菜单 ----------
  function v34GiveGet(k, n) {
    if (k === '@bait') { const d = v34Ensure(); d.bait += n; return '诱饵罐×' + n; }
    if (typeof bagCanTake === 'function' && bagCanTake(k, n) < n) return null;
    return grantLoot(k, n);
  }
  function v34OpenNpc(id) {
    const n = V34.npcs.find(x => x.id === id); if (!n) return;
    v34Ensure(); const def = n.def; const dist = S.sceneId; const d = v34Ensure(); const rep = d.rep[dist] || 0;
    const opts = [];
    opts.push({ label: '听取情报', ok: true, fn: () => { n.talked = true; showToast(`【${def.name}】${def.intel}`, 4.8); Sfx.click && Sfx.click(); } });
    if (def.tool && !d.tools[def.tool.id]) {
      const t = def.tool; const tk = V34_TOOLS[t.id];
      const okRep = rep >= t.rep; const has = t.cost.every(([k, c]) => (S.bag[k] || 0) >= c);
      const costTxt = t.cost.map(([k, c]) => `${ITEMS[k] ? ITEMS[k].short : k}×${c}`).join(' + ');
      opts.push({ label: `★ 兑换独占工具「${tk.name}」（${costTxt} · 地区声望 ${t.rep}）`, ok: okRep && has, deny: !okRep ? `地区声望不足（${v34F1(rep)}/${t.rep}）` : '材料不足', fn: () => {
        for (const [k, c] of t.cost) takeItem(k, c);
        v34GrantTool(t.id); showToast(`${def.name}：${tk.name} —— ${tk.desc}`, 4.6);
      } });
    }
    if (def.heal) for (const h of def.heal) {
      const has = (S.bag[h.item] || 0) >= h.n; const need = h.inf ? S.infection > 0 : S.hp < maxHp();
      opts.push({ label: `✚ 治疗：${h.txt}`, ok: has && need, deny: !has ? `缺少 ${ITEMS[h.item].name}×${h.n}` : '当前不需要', fn: () => {
        takeItem(h.item, h.n); if (h.inf) S.infection = Math.max(0, S.infection + h.inf); if (h.hp) S.hp = Math.min(maxHp(), S.hp + h.hp);
        Sfx.good && Sfx.good(); showToast(`${def.name} 为你处理了伤口（${h.txt}）`, 2.4);
      } });
    }
    if (def.repair) {
      const st = S.weapons[S.weaponId]; const w = WEAPONS[S.weaponId]; const mx = w ? (w.kind === 'melee' ? wDurMax(S.weaponId) : 100) : 100;
      const has = (S.bag.parts || 0) >= def.repair.parts; const need = st && st.dur < mx;
      opts.push({ label: `🔧 维修当前武器（零件×${def.repair.parts} → 耐久 +${def.repair.dur}）`, ok: has && need, deny: !has ? '缺少零件' : '武器耐久已满', fn: () => {
        takeItem('parts', def.repair.parts); st.dur = Math.min(mx, st.dur + def.repair.dur); st.jammed = false; Sfx.craft && Sfx.craft();
        showToast(`老周修好了 ${w ? w.name : '武器'}：耐久 ${v34F1(st.dur)}/${mx}`, 2.4);
      } });
    }
    for (const b of (def.barter || [])) {
      const okRep = rep >= (b.rep || 0); const has = b.give.every(([k, c]) => (S.bag[k] || 0) >= c);
      const canTake = b.get.every(([k, c]) => k === '@bait' || typeof bagCanTake !== 'function' || bagCanTake(k, c) >= c || (S.bag[k] || 0) + c <= 0);
      opts.push({ label: `⇄ ${b.txt}`, ok: okRep && has, deny: !okRep ? `地区声望不足（需 ${b.rep}）` : '材料不足', fn: () => {
        for (const [k, c] of b.give) takeItem(k, c);
        const out = []; for (const [k, c] of b.get) { const g = v34GiveGet(k, c); out.push(g || `${ITEMS[k] ? ITEMS[k].name : k}×${c}`); }
        Sfx.pickup && Sfx.pickup(); showToast(`以物易物完成：${out.join('、')}`, 2.4);
      } });
    }
    opts.push({ label: '结束交谈', ok: true, fn: () => {} });
    const shown = opts.slice(0, 6);
    V34.menu = { npc: n.id, name: def.name, role: def.role, dist, rep, intro: def.intro, opts: shown };
    S.panel = 'v34npc'; mouse.down = false; Sfx.open && Sfx.open();
  }
  function v34DrawMenu() {
    const m = V34.menu; if (!m) return;
    const bw = 640, bh = 150 + Math.min(6, m.opts.length) * 36 + 46, bx = (W - bw) / 2, by = (H - bh) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(4,6,10,0.66)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(14,20,28,0.96)'; rr(bx, by, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(160,220,255,0.38)'; ctx.lineWidth = 1.6; rr(bx, by, bw, bh, 14); ctx.stroke();
    text(`${m.name} · ${m.role}`, bx + 24, by + 38, '#ffe2b0', 20, 'left', 800);
    text(`${V34_DIST[m.dist].name} · 地区声望 ${v34F1(m.rep)}/${V34_REP_MAX}`, bx + bw - 24, by + 36, '#9fd8ff', 13.5, 'right', 700);
    const lines = v34Wrap(m.intro || '', 30);
    let iy = by + 68; for (let i = 0; i < Math.min(3, lines.length); i++) { text(lines[i], bx + 24, iy, 'rgba(214,226,238,0.92)', 14, 'left', 600); iy += 22; }
    let oy = by + 150;
    for (let i = 0; i < m.opts.length; i++) {
      const o = m.opts[i];
      ctx.fillStyle = o.ok ? 'rgba(40,60,80,0.55)' : 'rgba(30,34,40,0.45)'; rr(bx + 20, oy - 20, bw - 40, 30, 6); ctx.fill();
      text(`[${i + 1}]`, bx + 32, oy, o.ok ? '#ffd98a' : 'rgba(150,160,172,0.7)', 14, 'left', 800);
      let lbl = o.label; if (lbl.length > 40) lbl = lbl.slice(0, 39) + '…';
      text(lbl, bx + 76, oy, o.ok ? '#e8f0f8' : 'rgba(150,160,172,0.72)', 14, 'left', o.ok ? 600 : 400);
      if (!o.ok && o.deny) text(o.deny, bx + bw - 32, oy, 'rgba(230,140,120,0.85)', 12, 'right', 600);
      oy += 36;
    }
    text('按 1~' + Math.min(6, m.opts.length) + ' 选择 · Esc 离开（不消耗时间）', bx + bw - 24, by + bh - 18, 'rgba(150,168,182,0.8)', 12, 'right', 600);
    ctx.restore();
    // 键盘选择（消费 justPressed，避免穿透到其他系统）
    for (let i = 0; i < m.opts.length; i++) {
      const key = 'Digit' + (i + 1);
      if (justPressed.has(key)) {
        justPressed.delete(key); const o = m.opts[i];
        if (!o.ok) { Sfx.deny && Sfx.deny(); showToast(o.deny || '当前无法执行', 1.8); return; }
        S.panel = null; V34.menu = null; mouse.down = false;
        try { o.fn(); } catch (e) {}
        return;
      }
    }
  }

  // ---------- 投掷诱饵（Z） ----------
  function v34ThrowBait() {
    const d = v34Ensure(); if (d.bait <= 0) { Sfx.deny && Sfx.deny(); showToast('没有诱饵罐：找五金店老周或检查站老K 用物资兑换', 2.2); return; }
    const dir = (P.facing === -1 || P.dir === -1) ? -1 : 1; const x = clamp(P.x + dir * 5.5, 2.2, world.len - 1.6);
    d.bait -= 1; V34.baits.push({ x, t: 0.55, ring: 0 });
    Sfx.pickup && Sfx.pickup(); showToast(`投出诱饵罐（剩余 ${d.bait}）：落点 ${v34F1(x)}m`, 1.6);
  }
  function v34Tick(dt) {
    if (typeof S === 'undefined' || !S) return;
    if (!S.v34) v34Ensure();
    // 诱饵飞行 / 响铃
    for (let i = V34.baits.length - 1; i >= 0; i--) {
      const b = V34.baits[i]; b.t -= dt;
      if (b.ring >= 2) { if (b.t <= 0) V34.baits.splice(i, 1); continue; }
      if (b.t <= 0) {
        b.ring++; b.t = 1.5;
        emitNoise(b.x, 8, 'work', 0); FX.rings.push({ x: b.x, max: 8, t: 0.7, life: 0.7, kind: 'work' });
        let c = 0;
        if (typeof zombies !== 'undefined' && zombies) for (const z of zombies) { if (z.dead) continue; if (Math.abs(z.x - b.x) > 8.5) continue; z.state = 'investigate'; z.targetX = b.x; z.alert = Math.max(z.alert || 0, 0.55); z.alerted = true; z.lostT = 0; c++; }
        showToast(b.ring === 1 ? `诱饵罐响了：附近 ${c} 只丧尸被引向落点` : '诱饵罐第二声回响', 2.0);
      }
    }
    if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return;
    const dist = S.sceneId; const cfg = V34_DIST[dist];
    if (!cfg || !world) return;
    if (justPressed.has('KeyZ')) { justPressed.delete('KeyZ'); v34ThrowBait(); }
    // 炮塔
    if (cfg.device && cfg.device.id === 'turret' && V34.visit.turretOn) {
      V34.visit.turretCd -= dt;
      if (V34.visit.turretCd <= 0) {
        let best = null, bd = 11;
        if (zombies) for (const z of zombies) { if (z.dead) continue; const d2 = Math.abs(z.x - cfg.device.x); if (d2 < bd) { bd = d2; best = z; } }
        if (best) {
          V34.visit.turretCd = 2.2; const dmg = 46 * (1 + 0.08 * (SCENES[dist].danger || 0));
          FX.tracers.push({ x1: cfg.device.x, y1: 1.55, x2: best.x, y2: 1.2, t: 0.09, life: 0.09, col: '#9fe8ff' });
          FX.muzzle = FX.muzzle || null;
          V34.fromTurret = true; try { damageZombie(best, dmg, 'gun', false); } catch (e) {} V34.fromTurret = false;
          if (typeof emitNoise === 'function') emitNoise(cfg.device.x, 3.0, 'work', 0);
          Sfx.shot && Sfx.shot('rifle');
        } else V34.visit.turretCd = 0.35;
      }
    }
  }

  // ---------- 提示 / 交互 ----------
  function v34NearestInteractable() {
    if (!world || !V34_DIST[S.sceneId]) return null;
    let best = null, bd = 1.3;
    for (const n of V34.npcs) { const d = Math.abs(n.x - P.x); if (d < bd) { bd = d; best = { text: `E 与 ${n.def.name}（${n.def.role}）交谈`, act: 'v34npc', npcId: n.id, _d: d }; } }
    const dv = V34_DIST[S.sceneId].device;
    if (dv) { const d = Math.abs(dv.x - P.x); if (d < bd) { bd = d; best = { text: dv.hint, act: 'v34dev', devId: dv.id, _d: d }; } }
    return best;
  }

  // ---------- 绘制：世界动态层（NPC / 装置 / 诱饵 / 炮塔） ----------
  function v34DrawWorld() {
    if (!world || S.phase !== 'playing' || !V34_DIST[S.sceneId]) return;
    const cfg = V34_DIST[S.sceneId]; const dv = cfg.device;
    if (dv) {
      const sx = dv.x * PPM - camX;
      if (sx > -80 && sx < W + 80) {
        const on = v34DevOn(dv.id);
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = on ? '#24485a' : '#2a3038'; rr(sx - 20, GY - 66, 40, 66, 6); ctx.fill();
        ctx.strokeStyle = on ? '#7fe0ff' : '#5a6672'; ctx.lineWidth = 2; rr(sx - 20, GY - 66, 40, 66, 6); ctx.stroke();
        ctx.fillStyle = on ? '#9ff4ff' : '#55606c'; rr(sx - 12, GY - 56, 24, 12, 3); ctx.fill();
        ctx.fillStyle = on ? (Math.sin(gameT * 6) > 0 ? '#8dff9a' : '#3a6a44') : '#a05050'; ctx.beginPath(); ctx.arc(sx + 10, GY - 20, 4, 0, Math.PI * 2); ctx.fill();
        text(dv.name, sx, GY - 78, on ? '#a8ecff' : '#c8d2dc', 12.5, 'center', 700);
        if (Math.abs(P.x - dv.x) < 1.3) { ctx.strokeStyle = 'rgba(160,230,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, GY - 34, 34 + Math.sin(gameT * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
      }
    }
    for (const n of V34.npcs) {
      const sx = n.x * PPM - camX; if (sx < -90 || sx > W + 90) continue;
      const b = Math.sin(gameT * 2.2 + n.x) * 1.6; const col = n.def.col || '#c8a26a';
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c3440'; ctx.fillRect(sx - 11, GY - 36, 9, 36); ctx.fillRect(sx + 2, GY - 36, 9, 36);
      ctx.fillStyle = col; rr(sx - 15, GY - 96 + b, 30, 62, 7); ctx.fill();
      ctx.strokeStyle = '#12161c'; ctx.lineWidth = 3; rr(sx - 15, GY - 96 + b, 30, 62, 7); ctx.stroke();
      ctx.fillStyle = '#d8b48a'; ctx.beginPath(); ctx.arc(sx, GY - 112 + b * 0.6, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#12161c'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(sx - 20, GY - 86 + b, 8, 22, 3); ctx.fill();
      text(n.def.name, sx, GY - 138 + b * 0.6, '#ffe8b8', 13.5, 'center', 800);
      text(n.def.role, sx, GY - 123 + b * 0.6, 'rgba(200,214,226,0.86)', 10.5, 'center', 600);
      if (Math.abs(P.x - n.x) < 1.3) { ctx.strokeStyle = 'rgba(255,226,150,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, GY - 70 + b, 46 + Math.sin(gameT * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    for (const b of V34.baits) {
      const sx = b.x * PPM - camX; if (sx < -30 || sx > W + 30) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c85a3a'; rr(sx - 6, GY - 14, 12, 14, 3); ctx.fill();
      if (b.ring < 2) { ctx.strokeStyle = 'rgba(255,226,150,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, GY - 4, 10 + (1 - clamp(b.t / 0.55, 0, 1)) * 22, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
  }

  // ---------- 绘制：右上「地区生态」HUD 条（挂在任务追踪下方，窄条不挡视野） ----------
  function v34DrawDistrictHUD() {
    if (S.phase !== 'playing') return;
    const sc = SCENES[S.sceneId]; if (!sc) return;
    const rx = W - 16, qx = rx - 330, qw = 330;
    const activeQ = S.quests.filter(q => !q.claimed); const totalQ = activeQ.length + (S.npcQuest ? 1 : 0);
    const qy0 = sc.danger === 0 ? 86 : 98; const rows = V9.qCol ? 0 : Math.min(3, totalQ); const lineH = 23;
    const hh = 34 + (V9.qCol ? 0 : (rows ? rows * lineH + 8 : 26));
    let y = qy0 - 18 + hh + 6; if (V9.combo >= 2 && V9.comboT > 0) y += 28;
    const d = v34Ensure();
    if (S.sceneId === 'safehouse') {
      const parts = V34_IDS.map(k => `${V34_DIST[k].short} ${d.main[k] >= 3 ? '✔' : d.main[k] + 1 + '/3'} ${Math.round(d.rep[k] || 0)}`);
      const bh = 46; ctx.fillStyle = 'rgba(5,8,12,0.55)'; rr(qx, y, qw, bh, 10); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,140,0.16)'; ctx.lineWidth = 1; rr(qx, y, qw, bh, 10); ctx.stroke();
      text('地区生态（主线进度 · 地区声望）', rx - 10, y + 17, '#9fd8ff', 12.5, 'right', 800);
      text(parts.join('  '), rx - 10, y + 36, 'rgba(214,226,238,0.9)', 11.5, 'right', 600);
      return;
    }
    const cfg = V34_DIST[S.sceneId]; if (!cfg) return;
    const st = d.main[S.sceneId] || 0; const step = st < cfg.chain.length ? cfg.chain[st] : null;
    const lines = [];
    if (step) {
      const o = step.obj; let pl;
      if (o.kind === 'extract') pl = `响动${V34.visit.loud}${o.loudMax != null ? '/' + o.loudMax : ''}${V34.visit.alarm ? '·警报' : ''}`;
      else pl = `${Math.min(d.mp[S.sceneId] || 0, o.n || 1)}/${o.n || 1}`;
      lines.push({ t: `◆ 主线 ${st + 1}/3·${step.title} ${pl}`, c: '#ffe08a', s: 13 });
      lines.push({ t: step.desc, c: 'rgba(186,202,218,0.86)', s: 11.5 });
    } else lines.push({ t: `◆ ${cfg.name} 主线已完成 ✔`, c: '#9df0b2', s: 13 });
    const dl = v34DailyActive();
    if (dl) lines.push({ t: `委托·${dl.def.title} ${Math.min(dl.state.prog || 0, dl.def.obj.n || 1)}/${dl.def.obj.n || 1}${dl.state.prog >= (dl.def.obj.n || 1) ? ' ✔' : ''}`, c: 'rgba(214,226,238,0.9)', s: 12 });
    if (d.bait > 0) lines.push({ t: `Z 投掷诱饵罐 ×${d.bait}`, c: 'rgba(255,190,120,0.9)', s: 11.5 });
    const bh = 26 + lines.length * 18;
    ctx.fillStyle = 'rgba(5,8,12,0.58)'; rr(qx, y, qw, bh, 10); ctx.fill(); ctx.strokeStyle = 'rgba(120,200,255,0.2)'; ctx.lineWidth = 1; rr(qx, y, qw, bh, 10); ctx.stroke();
    text(`地区生态 · 声望 ${v34F1(d.rep[S.sceneId])}/${V34_REP_MAX}${d.tools ? '' : ''}`, rx - 10, y + 16, '#9fd8ff', 12.5, 'right', 800);
    let ly = y + 34;
    for (const ln of lines) { text(ln.t, rx - 10, ly, ln.c, ln.s, 'right', 700); ly += 18; }
  }

  // ================================================================================
  //  Hook：所有包裹均 try/catch，任何异常不影响既有 v27/v28/v32/v33 系统
  // ================================================================================

  // 1) 提示 + 交互
  const v34PromptOrig = computePrompt;
  computePrompt = function () {
    const o = v34PromptOrig.apply(this, arguments);
    try {
      if (S.panel || LOCK || P.dead) return o;
      const near = v34NearestInteractable();
      if (near) {
        let od = 99;
        if (o && o.act && o.act !== 'none') {
          if (o.node && typeof o.node.x === 'number') od = Math.abs(o.node.x - P.x);
          else if (o.fixture && typeof o.fixture.x === 'number') od = Math.abs(o.fixture.x - P.x);
          else od = 0;                                  // 出口/门/收银台等固定交互：不抢
        }
        if (!o || !o.act || o.act === 'none' || near._d < od) return near;
      }
      return o;
    } catch (e) {}
    return o;
  };
  const v34InteractOrig = onInteract;
  onInteract = function () {
    const pr = promptInfo;
    if (pr && S.phase === 'playing' && !S.panel && !LOCK && !P.dead) {
      try {
        if (pr.act === 'v34npc') { v34OpenNpc(pr.npcId); return; }
        if (pr.act === 'v34dev') { v34UseDevice(pr.devId); return; }
      } catch (e) {}
    }
    return v34InteractOrig.apply(this, arguments);
  };

  // 2) 进入场景 / 撤离
  const v34EnterOrig = enterScene;
  enterScene = function (id) {
    const r = v34EnterOrig.apply(this, arguments);
    try { v34OnEnter(); } catch (e) {}
    return r;
  };
  const v34ExtractOrig = extract;
  extract = function () {
    try { if (S.sceneId !== 'safehouse') v34OnExtract(); } catch (e) {}
    return v34ExtractOrig.apply(this, arguments);
  };

  // 3) 噪音（潜行鞋 / 消音件 / 开锁静音 + 响动统计）
  const v34EmitOrig = emitNoise;
  emitNoise = function (x, radius, kind, thAdd) {
    try {
      if (V34_DIST[S.sceneId]) {
        if (kind === 'step' && V34.tools && v34Ensure().tools.stealthpad && P.crouch) radius *= 0.75;
        if (kind === 'gun' && v34Ensure().tools.silencer) radius *= 0.62;
        if (kind === 'lock' && v34Ensure().tools.breacher) radius *= 0.6;
        if (kind === 'gun' && v34Ensure().tools.silencer) thAdd = (thAdd || 0) * 0.8;
        if (typeof LOUD_KINDS !== 'undefined' && LOUD_KINDS[kind]) V34.visit.loud += 1;
      }
    } catch (e) {}
    return v34EmitOrig.call(this, x, radius, kind, thAdd);
  };

  // 4) 掉落 / 搜刮
  const v34LootOrig = grantLoot;
  grantLoot = function (k, n) {
    const r = v34LootOrig.apply(this, arguments);
    try { if (r && ITEMS && ITEMS[k] && V34_DIST[S.sceneId]) v34Progress({ kind: 'loot', k }, n || 1); } catch (e) {}
    return r;
  };
  const v34LootCOrig = (typeof lootContainer === 'function') ? lootContainer : null;
  if (v34LootCOrig) lootContainer = function (node, lb) {
    const r = v34LootCOrig.apply(this, arguments);
    try {
      if (node && V34_DIST[S.sceneId] && !V34.rewarding) {
        const d = v34Ensure();
        if (node.kind === 'cooler' && V34.visit.coolerOn) {
          const got = grantLoot(Math.random() < 0.5 ? 'bandage' : 'disinf', 1);
          if (got) showToast('冷柜恢复供电：额外搜出 ' + got, 2.2);
        } else if (d.tools.coldbox && ['medcab', 'locker', 'shelf', 'cooler'].includes(node.kind) && Math.random() < 0.45) {
          const got = grantLoot(Math.random() < 0.5 ? 'bandage' : 'herb', 1);
          if (got) showToast('样本冷箱：额外多搜出 ' + got, 2.2);
        }
      }
    } catch (e) {}
    return r;
  };

  // 5) 开锁（有效等级 +1 / 失败跳过 / 进度）
  const v34BestTool = bestLockTool;
  bestLockTool = function (lock) {
    const t = v34BestTool.apply(this, arguments);
    try { if (S.v34 && S.v34.tools && S.v34.tools.breacher && t) return Object.assign({}, t, { skillBonus: Math.min(5, (t.skillBonus || 0) + 1) }); } catch (e) {}
    return t;
  };
  const v34LockFailOrig = lockFail;
  lockFail = function (lk) {
    try {
      if (V34.visit.grinderCharge > 0) {
        V34.visit.grinderCharge -= 1; lk.flash = 0.2; lk.msg = '砂轮预切：本次失误被无视（不发声/不卡锁/不触发警铃）'; lk.ptr = 0; lk.dir = 1; newLockZone(lk);
        showToast('砂轮预切生效：开锁失误被无视', 1.8); return;
      }
    } catch (e) {}
    return v34LockFailOrig.apply(this, arguments);
  };
  const v34LockOkOrig = lockSucceed;
  lockSucceed = function (lk) {
    const r = v34LockOkOrig.apply(this, arguments);
    try { if (lk && lk.node) v34Progress({ kind: 'lock', lv: lk.node.lock || lk.L || 1 }, 1); } catch (e) {}
    return r;
  };

  // 6) 装置（电闸/警铃/路障/车辆警报 → 进度与警报统计）
  const v34FixtureOrig = interactFixture;
  interactFixture = function (f) {
    const r = v34FixtureOrig.apply(this, arguments);
    try {
      if (f && V34_DIST[S.sceneId]) {
        if (f.type === 'breaker' && f.off) v34Progress({ kind: 'breaker' }, 1);
        if (f.type === 'alarm' && f.state === 'off') v34Progress({ kind: 'alarm' }, 1);
        if (f.type === 'barricade' && f.state === 'blocking') v34Progress({ kind: 'barricade' }, 1);
        if (f.type === 'car' && f.alarmed) V34.visit.alarm = true;
      }
    } catch (e) {}
    return r;
  };
  const v34RiotOrig = alertRiot;
  alertRiot = function (sceneId, n) { try { if (sceneId === S.sceneId) V34.visit.alarm = true; } catch (e) {} return v34RiotOrig.apply(this, arguments); };

  // 7) 伤害/击杀（枪械修正 + 击杀进度 + 尸群锚点拆解）
  const v34DmgOrig = damageZombie;
  damageZombie = function (z, dmg, kind, crit) {
    try {
      const d = S.v34 ? v34Ensure() : null;
      if (d && kind === 'gun' && !V34.fromTurret) {
        if (d.tools.silencer) dmg *= 0.92;
        if (d.tools.apammo) dmg *= 1.10;
      }
    } catch (e) {}
    const was = z && z.dead; const ft = !!V34.fromTurret;
    const r = v34DmgOrig.apply(this, arguments);
    try { if (z && !was && z.dead) v34OnKill(z, ft ? 'turret' : kind); } catch (e) {}
    return r;
  };
  function v34OnKill(z, kind) {
    const dist = S.sceneId; if (!V34_DIST[dist] || V34.rewarding) return;
    // 炮塔击杀不计入「零响动」类评价
    const isTurret = kind === 'turret';
    V34.visit.kill += 1; V34.visit.ktype[z.type] = (V34.visit.ktype[z.type] || 0) + 1;
    const silent = V34.visit.loud === 0;
    if (silent && !isTurret) V34.visit.silentKill += 1;
    v34Progress({ kind: 'kill', type: z.type }, 1);
    if (silent && !isTurret) v34Progress({ kind: 'silentkill' }, 1);
    // 锚点拆解：嘶吼者 / 特殊感染者倒下 → 周围 6.5m 丧尸短暂失去目标
    if (z.type === 'screamer' || z.type === 'special') {
      let cnt = 0;
      if (typeof zombies !== 'undefined' && zombies) for (const zz of zombies) {
        if (zz.dead || zz === z || Math.abs(zz.x - z.x) > 6.5) continue;
        zz.alert = Math.min(zz.alert || 0, 0.25); zz.lostT = Math.max(zz.lostT || 0, 2.4); zz.lastSeen = 0; zz.state = 'investigate'; zz.targetX = zz.x; cnt++;
      }
      if (cnt > 0) showToast(`尸群锚点倒下！周围 ${cnt} 只丧尸短暂失去目标（约 2 秒绕后/潜行窗口）`, 2.8);
    }
  }

  // 8) 尸潮存活
  const v34EndHordeOrig = endHorde;
  endHorde = function (survived) {
    const r = v34EndHordeOrig.apply(this, arguments);
    try { if (survived && V34_DIST[S.sceneId]) { V34.visit.hordeSurvived = true; v34Progress({ kind: 'horde' }, 1); } } catch (e) {}
    return r;
  };

  // 9) 每帧 tick（包裹 v33 的 v19PostUpdate，链路保持 v33 → v34）
  const v34PostUpdateOrig = v19PostUpdate;
  v19PostUpdate = function (dt) {
    const r = v34PostUpdateOrig.apply(this, arguments);
    try { v34Tick(dt); } catch (e) {}
    return r;
  };

  // 10) 渲染：HUD 地区生态条 / 世界动态层 / NPC 菜单
  const v34HudOrig = drawHUD;
  drawHUD = function () {
    const r = v34HudOrig.apply(this, arguments);
    try { v34DrawDistrictHUD(); } catch (e) {}
    return r;
  };
  const v34WorldFXOrig = drawWorldFX;
  drawWorldFX = function () {
    const r = v34WorldFXOrig.apply(this, arguments);
    try { v34DrawWorld(); } catch (e) {}
    return r;
  };
  const v34PanelOrig = drawPanel;
  drawPanel = function () {
    if (S.panel === 'v34npc') return;                       // 地区 NPC 菜单：由 v34DrawMenu 独占绘制，不叠通用面板
    return v34PanelOrig.apply(this, arguments);
  };
  const v34PostRenderOrig = v5PostRender;
  v5PostRender = function () {
    const r = v34PostRenderOrig.apply(this, arguments);
    try {
      if (S.panel === 'v34npc') { if (V34.menu) v34DrawMenu(); else { S.panel = null; } }
    } catch (e) {}
    return r;
  };

  // ---------- 调试钩子 __UC.v34 ----------
  try {
    const UC = window.__UC;
    if (UC) {
      const bridge = {};
      for (const nm of ['enterScene', 'extract', 'damageZombie', 'endHorde', 'grantLoot', 'lootContainer', 'bestLockTool', 'lockSucceed', 'lockFail', 'interactFixture', 'alertRiot', 'emitNoise', 'drawHUD', 'onInteract', 'computePrompt', 'drawWorldFX', 'v5PostRender'])
        if (typeof UC[nm] !== 'undefined' || nm === 'enterScene' || nm === 'extract' || nm === 'damageZombie') bridge[nm] = eval(nm);
      Object.assign(UC, bridge);
      UC.v34 = {
        version: '34.0',
        state: () => v34Ensure(),
        dist: () => V34_DIST,
        tools: () => V34_TOOLS,
        npcs: () => V34.npcs.map(n => ({ id: n.id, name: n.def.name, role: n.def.role, x: n.x, talked: n.talked })),
        visit: () => V34.visit,
        menu: () => V34.menu,
        enter: (id) => { enterScene(id); return v34Ensure(); },
        openNpc: (i) => { const n = V34.npcs[i || 0]; if (n) v34OpenNpc(n.id); return !!n; },
        pick: (i) => { const m = V34.menu; if (!m) return 'no menu'; const o = m.opts[i || 0]; if (!o) return 'no opt'; if (!o.ok) return 'deny:' + (o.deny || ''); S.panel = null; V34.menu = null; o.fn(); return 'ok'; },
        dev: (id) => { const dv = V34_DIST[S.sceneId] && V34_DIST[S.sceneId].device; if (dv) v34UseDevice(id || dv.id); },
        interact: () => onInteract(),
        prompt: () => promptInfo,
        give: (k, n) => grantLoot(k, n),
        rep: (dist, n) => v34AddRep(dist || S.sceneId, n == null ? 10 : n, '调试'),
        setMain: (dist, v) => { v34Ensure().main[dist] = v; },
        eval: (dist) => v34Ensure().evals[dist || S.sceneId] || {},
        evalNow: () => { try { v34OnExtract(); } catch (e) {} },
        addBait: (n) => { v34Ensure().bait += (n == null ? 1 : n); },
        tick: (dt) => v34Tick(dt || 0.016),
        tickInfo: () => ({ loud: V34.visit.loud, alarm: V34.visit.alarm, kill: V34.visit.kill, silentKill: V34.visit.silentKill, t0: V34.visit.t0, npcCount: V34.npcs.length, def: v34Ensure() }),
      };
    }
  } catch (e) {}
})();