// =====================================================================================
//  v17 增量层 C（p21c）：内容 / UI 层
//   1) 整条搜索街拉长：5 个街区长度 +10~16 米，并在延伸段追加容器 / 爆炸桶 / 路障 / 报警器（更多搜刮点与潜行掩体）
//   2) 上调初始制作弹药数量（9mm 6→10 / .357 4→6 / 12号 3→5 / 步枪弹 3→5 / 弩箭 4→6 / 弹药盒 14→20）
//   3) 更多工坊可制作装备道具：弹药盒（12号 / 弩箭束 / 9mm 大盒）· 护具（安全帽 / 工装裤 / 皮夹克 / 双肩书包 / 防暴头盔 / 防暴护腿）·
//      枪械（消音手枪 / 十字弩 / 左轮）· 医疗（维生素 / 抗生素 / 大卷绷带）· 胶带
//   4) 厨房新增 3 道热菜（煎蛋卷 / 蔬菜粥 / 战地火锅）+ 2 项基础加工（肉干 / 草药茶）
// =====================================================================================

// ------------------------------ 1) 搜索街拉长 + 延伸段内容 ------------------------------
(function () {
  const LEN = { market: 42, hardware: 48, police: 54, hospital: 60, checkpoint: 66 };
  for (const k in LEN) { if (SCENES[k]) { SCENES[k].length = LEN[k]; SCENES[k].v17Long = true; } }
  const ADD_NODES = {
    market: [
      { id: 'm-shelf-5', kind: 'shelf', x: 34.4 }, { id: 'm-cooler-3', kind: 'cooler', x: 36.4 }, { id: 'm-shelf-6', kind: 'shelf', x: 38.4 }
    ],
    hardware: [
      { id: 'h-shelf-6', kind: 'shelf', x: 38.2 }, { id: 'h-tool-3', kind: 'toolbox', x: 40.6 },
      { id: 'h-cab-2', kind: 'locker', name: '员工铁柜', x: 43.2, lock: 2, value: true }, { id: 'h-shelf-7', kind: 'shelf', x: 44.8 }
    ],
    police: [
      { id: 'p-locker-4', kind: 'locker', x: 42.2 }, { id: 'p-ammo-4', kind: 'ammo', x: 44.6 },
      { id: 'p-cab-2', kind: 'locker', name: '证物铁柜', x: 47.4, lock: 3, value: true }, { id: 'p-med-2', kind: 'medcab', x: 49.6 }
    ],
    hospital: [
      { id: 'h-cab-5', kind: 'medcab', x: 46.4 }, { id: 'h-shelf-2', kind: 'shelf', name: '物资架', x: 48.8 },
      { id: 'h-locker-2', kind: 'locker', name: '员工铁柜', x: 51.6, lock: 3, value: true }, { id: 'h-cab-6', kind: 'medcab', x: 54.2 }
    ],
    checkpoint: [
      { id: 'c-crate-5', kind: 'ammo', name: '军用补给箱', x: 50.6 }, { id: 'c-desk-2', kind: 'desk', name: '值班桌', x: 53.4 },
      { id: 'c-locker-2', kind: 'locker', name: '武器铁柜', x: 56.4, lock: 4, value: true }, { id: 'c-crate-6', kind: 'ammo', name: '军用补给箱', x: 59.2 }
    ]
  };
  for (const sid in ADD_NODES) {
    const arr = NODES[sid]; if (!arr) continue;
    for (const n of ADD_NODES[sid]) if (!arr.some(o => o.id === n.id)) arr.push(n);
  }
  const ADD_FX = {
    market:     { barrels: [31.6, 37.4], barricades: [33.2] },
    hardware:   { barrels: [37.4, 42.6], barricades: [39.6, 44.2] },
    police:     { barrels: [41.4, 46.8], barricades: [43.4, 49.2], alarms: [44.0] },
    hospital:   { barrels: [45.4, 52.8], barricades: [47.6, 50.8, 55.6], alarms: [49.6] },
    checkpoint: { barrels: [51.8, 57.6, 61.0], barricades: [54.8, 59.8], vending: [60.2] }
  };
  for (const sid in ADD_FX) {
    const fx = FIXTURES[sid]; if (!fx) continue;
    for (const key in ADD_FX[sid]) { if (!Array.isArray(fx[key])) fx[key] = []; for (const x of ADD_FX[sid][key]) if (!fx[key].includes(x)) fx[key].push(x); }
  }
})();

// ------------------------------ 2) 弹药产量上调 + 新增工坊配方 ------------------------------
(function () {
  const bump = (id, cnt, name) => { const r = RECIPES.find(x => x.id === id); if (r) { r.cnt = cnt; if (name) r.name = name; } };
  bump('ammo9', 10, '9mm 弹药 ×10');
  bump('ammo357', 6, '.357 弹 ×6');
  bump('ammo12', 5, '12号霰弹 ×5');
  bump('ammo556', 5, '步枪弹 ×5');
  bump('bolt', 6, '弩箭 ×6');
  bump('ammo_box', 20, '弹药盒 · 9mm ×20');
  const add = [
    // —— 弹药盒 / 弩箭束 ——
    { id: 'ammo_box9b',  cat: 'ammo', name: '弹药盒 · 9mm ×30',    out: 'ammo9',   cnt: 30, cost: { parts: 8, powder: 1, wood: 1 },   wb: 3, craft: 2, desc: '大盒 9mm：零件 + 火药 + 木板，前期弹药自由' },
    { id: 'ammo_box12',  cat: 'ammo', name: '弹药盒 · 12号霰弹 ×10', out: 'ammo12',  cnt: 10, cost: { parts: 5, powder: 1, wood: 1 },   wb: 2, craft: 1, desc: '霰弹枪专用整盒弹药' },
    { id: 'bolt_bundle', cat: 'ammo', name: '弩箭束 ×10',          out: 'bolt',    cnt: 10, cost: { parts: 4, wood: 1 },               wb: 2, craft: 0, desc: '十字弩专用：零件 + 木板削制' },
    // —— 医疗 ——
    { id: 'bandage_big', cat: 'med',  name: '大卷绷带 ×3',         out: 'bandage', cnt: 3,  cost: { cloth: 4, ducttape: 1 },          wb: 1, craft: 0, desc: '止血 + 回复生命：一卷顶三片' },
    { id: 'vitamins',    cat: 'med',  name: '维生素 ×2',           out: 'vitamins', cnt: 2, cost: { herb: 2, cleanwater: 1 },        wb: 2, craft: 1, desc: '疲劳 −45、疼痛 −15（探索续航）' },
    { id: 'anti',        cat: 'med',  name: '抗生素 ×1',           out: 'anti',    cnt: 1,  cost: { herb: 2, chip: 1, cleanwater: 1 },  wb: 2, craft: 2, desc: '感染 −60（重度感染急救）' },
    // —— 材料 ——
    { id: 'ducttape',    cat: 'tool', name: '强力胶带 ×2',         out: 'ducttape', cnt: 2, cost: { cloth: 2, parts: 1 },            wb: 1, craft: 0, desc: '布料 + 零件压制的万能修补胶带' },
    // —— 护具 ——
    { id: 'hardhat',   cat: 'gear', name: '护具 · 工地安全帽',     out: 'armor:hardhat',   cnt: 1, cost: { parts: 4, metal: 1, ducttape: 1 },              wb: 2, craft: 1, desc: '头部：护甲 2 / 防咬 2 / 耐久 26' },
    { id: 'workpants', cat: 'gear', name: '护具 · 护膝工装裤',     out: 'armor:workpants', cnt: 1, cost: { cloth: 5, parts: 3, ducttape: 1 },              wb: 2, craft: 1, desc: '腿部：护甲 2 / 防咬 4 / 耐久 28' },
    { id: 'leather',   cat: 'gear', name: '护具 · 皮夹克',         out: 'armor:leather',   cnt: 1, cost: { cloth: 6, metal: 1, parts: 4, ducttape: 2 },     wb: 2, craft: 2, desc: '躯干：护甲 3 / 防咬 5 / 耐久 30' },
    { id: 'schoolbag', cat: 'gear', name: '背包升级 · 双肩书包',   out: 'armor:schoolbag', cnt: 1, cost: { cloth: 5, parts: 4, ducttape: 1 },              wb: 2, craft: 1, desc: '基础背包：容量 16 格，比帆布挎包多 4 格' },
    { id: 'riot_helm', cat: 'gear', name: '护具 · 防暴头盔',       out: 'armor:riot_helm', cnt: 1, cost: { metal: 3, cloth: 2, parts: 6, ducttape: 2 },     wb: 3, craft: 3, desc: '头部：护甲 4 / 防咬 4 / 耐久 42（稀有）' },
    { id: 'riot_legs', cat: 'gear', name: '护具 · 防暴护腿',       out: 'armor:riot_legs', cnt: 1, cost: { cloth: 4, metal: 4, parts: 6, ducttape: 2 },     wb: 3, craft: 3, desc: '腿部：护甲 4 / 防咬 5 / 耐久 46（稀有）' },
    // —— 枪械 ——
    { id: 'revolver_rc', cat: 'gear', name: '枪械 · 左轮手枪',     out: 'weapon:revolver', cnt: 1, cost: { metal: 4, parts: 10, ducttape: 1 },            wb: 3, craft: 2, desc: '单发 40 伤害的 .357 左轮（弹匣 6，可带枪械后缀）' },
    { id: 'silenced_rc', cat: 'gear', name: '枪械 · 消音手枪',     out: 'weapon:silenced', cnt: 1, cost: { metal: 3, parts: 10, suppkit: 1 },              wb: 3, craft: 3, desc: '消音手枪：低噪音，潜行首选（需消音器零件）' },
    { id: 'crossbow_rc', cat: 'gear', name: '枪械 · 十字弩',       out: 'weapon:crossbow', cnt: 1, cost: { wood: 3, parts: 10, ducttape: 2, metal: 1 },   wb: 3, craft: 2, desc: '单发 42 伤害，可穿透 1 只丧尸（弩箭专用）' }
  ];
  for (const r of add) if (!RECIPES.some(x => x.id === r.id)) RECIPES.push(r);
})();

// ------------------------------ 3) 厨房新菜 / 新加工 + 新食材道具 ------------------------------
const V17_NEW_ITEMS = {
  dish_omelet:   { name: '煎蛋卷',   short: '蛋卷', color: '#ffd98a', stack: 2, weight: 0.35, kind: 'food', desc: '饱腹 +50、体力 +30；【精力】90 秒：移速 +8%、近战伤害 +10%' },
  dish_porridge: { name: '蔬菜粥',   short: '菜粥', color: '#cfe6a0', stack: 2, weight: 0.45, kind: 'food', desc: '饱腹 +55、生命 +8；【愈合】60 秒：每 2 秒回复 3 生命' },
  dish_hotpot:   { name: '战地火锅', short: '火锅', color: '#ff9a5a', stack: 1, weight: 0.65, kind: 'food', desc: '饱腹 +85、生命 +15、体力 +40；【铁壁 + 暖身】2 分钟' },
  jerky:         { name: '肉干',     short: '肉干', color: '#c97a4a', stack: 3, weight: 0.25, kind: 'food', desc: '饱腹 +38、体力 +15（净水厨房风干，轻便耐带）' },
  herbtea:       { name: '草药茶',   short: '草茶', color: '#8fd88a', stack: 2, weight: 0.30, kind: 'food', desc: '饱腹 +12、感染 −12、生命 +6；【愈合】60 秒' }
};
Object.assign(V8_NEW_ITEMS, V17_NEW_ITEMS);
for (const k in V17_NEW_ITEMS) {
  if (!ITEMS[k]) { ITEMS[k] = V17_NEW_ITEMS[k]; ITEM_ORDER.push(k); STACK[k] = 15; }
}
Object.assign(USE_TIME, { dish_omelet: 1.0, dish_porridge: 1.0, dish_hotpot: 1.2, jerky: 0.7, herbtea: 0.9 });
Object.assign(V8_DISH_BUFF, {
  dish_omelet:   { txt: '【精力】移速 +8%、近战伤害 +10%', buffs: [['vigor', 90]] },
  dish_porridge: { txt: '【愈合】每 2 秒回复 3 生命', buffs: [['regen', 60]] },
  dish_hotpot:   { txt: '【铁壁 + 暖身】双 Buff 2 分钟', buffs: [['fortify', 120], ['warm', 120]] },
  herbtea:       { txt: '【愈合】每 2 秒回复 3 生命（60 秒）', buffs: [['regen', 60]] }
});
// 新热菜追加在末尾（保留原 5 道菜的下标与顺序；最后一道仍是 Lv.4 的「战地火锅」，配方只用 noodle/meat/egg/veg/wood）
(function () {
  const add = [
    { id: 'c_omelet',   out: 'dish_omelet',   in: { egg: 2 },                     fuel: { wood: 1 }, kitchen: 2, name: '煎蛋卷',   desc: '饱腹 +50 · 体力 +30 · 【精力】90 秒' },
    { id: 'c_porridge', out: 'dish_porridge', in: { noodle: 1, veg: 1 },          fuel: { wood: 1 }, kitchen: 2, name: '蔬菜粥',   desc: '饱腹 +55 · 生命 +8 · 【愈合】60 秒' },
    { id: 'c_hotpot',   out: 'dish_hotpot',   in: { meat: 1, veg: 1, noodle: 1, egg: 1 }, fuel: { wood: 2 }, kitchen: 4, name: '战地火锅', desc: '饱腹 +85 · 生命 +15 · 体力 +40 · 【铁壁+暖身】2 分钟' }
  ];
  for (const r of add) if (!V8_COOK_RECIPES.some(x => x.id === r.id)) V8_COOK_RECIPES.push(r);
  const addK = [
    { id: 'k_jerky',   name: '肉干 ×N',   out: 'jerky',   in: { meat: 2 },                 fuel: { wood: 1 }, desc: '2 生肉 + 1 木板 → 风干肉干（饱腹 +38、体力 +15，轻便耐带）' },
    { id: 'k_herbtea', name: '草药茶 ×N', out: 'herbtea', in: { herb: 1, cleanwater: 1 },  fuel: { wood: 1 }, desc: '草药 + 净水 + 木板 → 草药茶（感染 −12、生命 +6，附带愈合 Buff）' }
  ];
  for (const r of addK) if (!KITCHEN_RECIPES.some(x => x.id === r.id)) KITCHEN_RECIPES.push(r);
})();
// 新菜 / 新加工品的食用效果（其余 id 交回原 v8ApplyDish）
(function () {
  const old = v8ApplyDish;
  v8ApplyDish = function (id, consume) {
    const fx = []; const mh = maxHp();
    if (id === 'dish_omelet') { S.hunger = clamp(S.hunger + 50, 0, 100); S.stamina = Math.min(stamMax(), S.stamina + 30); fx.push('饱腹 +50', '体力 +30'); }
    else if (id === 'dish_porridge') { S.hunger = clamp(S.hunger + 55, 0, 100); S.hp = Math.min(mh, S.hp + 8); fx.push('饱腹 +55', '生命 +8'); }
    else if (id === 'dish_hotpot') { S.hunger = clamp(S.hunger + 85, 0, 100); S.hp = Math.min(mh, S.hp + 15); S.stamina = Math.min(stamMax(), S.stamina + 40); fx.push('饱腹 +85', '生命 +15', '体力 +40'); }
    else if (id === 'jerky') { S.hunger = clamp(S.hunger + 38, 0, 100); S.stamina = Math.min(stamMax(), S.stamina + 15); fx.push('饱腹 +38', '体力 +15'); }
    else if (id === 'herbtea') { S.hunger = clamp(S.hunger + 12, 0, 100); S.infection = Math.max(0, S.infection - 12); S.hp = Math.min(mh, S.hp + 6); fx.push('饱腹 +12', '感染 −12', '生命 +6'); }
    else return old(id, consume);
    const db = V8_DISH_BUFF[id];
    if (db) for (const row of db.buffs) { const sec = v8BuffDur(row[1]); v8AddBuff(row[0], sec); fx.push(`【${V8_BUFFS[row[0]].name}】${sec}s`); }
    if (id !== 'jerky') { try { Sfx.eat(); } catch (e) { } }
    if (consume) takeItem(id, 1);
    if (fx.length) {
      showToast(`${ITEMS[id].name}：${fx.join('，')}`, 2.6);
      FX.floaters.push({ x: P.x, y: 1.95, text: fx[0], col: '#9fe8a0', t: 1.0, life: 1.0, size: 16 });
      FX.rings.push({ x: P.x, max: 1.6, t: 0.35, life: 0.35, kind: 'heal' });
    }
    return fx;
  };
})();

try {
  if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, {
    V17_NEW_ITEMS, V17_SCENES_LEN: () => SCENES.market.length, RECIPES, V8_COOK_RECIPES, KITCHEN_RECIPES
  });
} catch (e) { }

// v17：草药（herb）虽然归类为 med，但它是采集材料（草药茶 / 维生素 / 抗生素）——同样纳入「背包 + 储物箱」共享池
function v19Pooled(k) { const it = ITEMS[k]; return !!it && (it.kind === 'mat' || it.kind === 'food' || k === 'herb'); }
try {
} catch (e) { }