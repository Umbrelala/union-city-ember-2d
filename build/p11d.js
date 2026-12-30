// =====================================================================================
//  v7 增量层（p11d）：背包/仓库物品交互逻辑（使用 / 装备 / 丢弃 / 拆分 / 地面拾回 / 护具备用）
//  全部在原背包(S.bag)·仓库(S.stash)·掉落实体(FX.drops)数据结构上操作，不新增存档结构（仅追加可缺省的 S.armorBag）。
// =====================================================================================
const V7_RARE = new Set(['chip', 'suppkit', 'ducttape', 'metal', 'powder', 'bp_kevlar', 'bp_riot', 'decoder', 'cutter', 'crowbar', 'medkit', 'anti', 'painkiller', 'vitamins', 'book', 'clue_p', 'clue_h', 'clue_c', 'relic_badge', 'relic_note', 'relic_ring']);
const V7_CATS = [
  { id: 'all', name: '全部', match: () => true },
  { id: 'weapon', name: '武器', match: k => ITEMS[k] && (ITEMS[k].kind === 'weapon' || /^w_|^wp_/.test(k)) },
  { id: 'food', name: '食物', match: k => ITEMS[k] && ITEMS[k].kind === 'food' },
  { id: 'med', name: '医疗', match: k => ITEMS[k] && ITEMS[k].kind === 'med' },
  { id: 'ammo', name: '弹药', match: k => /^ammo|^bolt$/.test(k) },
  { id: 'mat', name: '材料', match: k => ITEMS[k] && (ITEMS[k].kind === 'mat' || ITEMS[k].kind === 'bp') },
  { id: 'book', name: '书籍', match: k => ITEMS[k] && (k === 'book' || ITEMS[k].kind === 'note' || ITEMS[k].kind === 'book') },
  { id: 'armor', name: '护具', match: k => !!(typeof ARMOR_DEFS !== 'undefined' && ARMOR_DEFS[k]) },
  { id: 'tool', name: '开锁工具', match: k => ITEMS[k] && ITEMS[k].kind === 'tool' },
  { id: 'other', name: '其他', match: k => ITEMS[k] && (k === 'book' || ITEMS[k].kind === 'quest') }
];
function v7ItemCat(id) {
  if (!ITEMS[id]) return '';
  if (id === 'book') return '书籍笔记';
  if (/^ammo|^bolt$/.test(id)) return '弹药';
  const k = ITEMS[id].kind;
  if (k === 'food') return '食物/饮水'; if (k === 'med') return '医疗品'; if (k === 'mat') return '零件材料';
  if (k === 'tool') return '开锁工具'; if (k === 'bp') return '图纸'; if (k === 'quest') return '任务物品';
  return '材料';
}
function v7CanUse(id) { const k = ITEMS[id] && ITEMS[id].kind; return k === 'food' || k === 'med'; }
function v7ArmorBag() { if (!Array.isArray(S.armorBag)) S.armorBag = []; return S.armorBag; }

// 护具获得：与旧逻辑一致（更优则换上），但旧护具 / 次优护具不再凭空消失，而是收进「备用护具」（在 整备→装备护具 里可换装）
function equipArmorInst(inst) {
  const d = ARMOR_DEFS[inst.def]; const cur = S.gear[d.slot];
  const newScore = d.score + (inst.affix && !d.fixedAffix ? 4 : 0);
  const curScore = cur ? ARMOR_DEFS[cur.def].score + (cur.affix && !ARMOR_DEFS[cur.def].fixedAffix ? 4 : 0) : -1;
  const afTxt = inst.affix ? `[${AFFIXES[inst.affix].name}]` : '';
  const bag = v7ArmorBag();
  if (newScore >= curScore) {
    S.gear[d.slot] = inst;
    if (cur) { bag.push(cur); if (bag.length > 24) bag.shift(); }
    return `换上 ${d.name}${afTxt}（${SLOT_NAMES[d.slot]}）` + (cur ? `，旧的${ARMOR_DEFS[cur.def].name}收进备用护具` : '');
  }
  bag.push(inst); if (bag.length > 24) bag.shift();
  return `发现 ${d.name}${afTxt}（不如身上的，已收进备用护具）`;
}
// 备用护具 ↔ 当前护具 换装
function v7EquipArmorFromBag(idx) {
  const bag = v7ArmorBag(); const inst = bag[idx]; if (!inst || !ARMOR_DEFS[inst.def]) return false;
  const slot = ARMOR_DEFS[inst.def].slot; const old = S.gear[slot];
  S.gear[slot] = inst; bag.splice(idx, 1); if (old) bag.push(old);
  Sfx.pickup(); showToast(`换上 ${ARMOR_DEFS[inst.def].name}（${SLOT_NAMES[slot]}）`, 1.6); saveGame(); return true;
}
function v7UnequipArmor(slot) {
  const cur = S.gear[slot]; if (!cur) return false; const bag = v7ArmorBag();
  if (bag.length >= 24) { Sfx.deny(); showToast('备用护具已满', 1.4); return false; }
  bag.push(cur); S.gear[slot] = null; Sfx.click(); showToast(`已卸下 ${ARMOR_DEFS[cur.def].name}（收入备用护具）`, 1.6); saveGame(); return true;
}

// 地面掉落（当前场景玩家脚边，可再次拾取；安全屋同样有效）
function v7GroundDrop(k, n) {
  if (!ITEMS[k]) return false;
  const len = (SCENES[S.sceneId] && SCENES[S.sceneId].length) || 20;
  const x = clamp(P.x + (Math.random() < 0.5 ? -1 : 1) * rand(0.9, 1.5), 2.0, len - 1.2);
  FX.drops.push({ k, n: n || 1, x, y: 0.9, vx: rand(-1.6, 1.6), vy: rand(2.2, 3.6), rot: rand(0, 6.28), spin: rand(-6, 6), t: 0, life: 120, taken: false, magnet: false });
  return true;
}
// 详情面板里选中物品
function v7Select(src, id) {
  if (!ITEMS[id]) return;
  const have = src === 'stash' ? (S.stash[id] || 0) : (S.bag[id] || 0);
  if (have <= 0) return;
  S.invSel = id; S.invSrc = src; if (S.dropAsk && S.dropAsk !== src + '|' + id) S.dropAsk = null;
  Sfx.click();
}
function v7SelInfo() {
  const id = S.invSel, src = S.invSrc || 'bag';
  if (!id || !ITEMS[id]) return null;
  const have = src === 'stash' ? (S.stash[id] || 0) : (S.bag[id] || 0);
  if (have <= 0) { S.invSel = null; return null; }
  return { id, src, have, it: ITEMS[id], cat: v7ItemCat(id) };
}

// 使用 / 进食（带原因提示；0.5~2.8 秒引导，受击打断不消耗——沿用 startUse/finishUse）
function v7UseSel() {
  if (LOCK || S.phase !== 'playing') return false;
  const info = v7SelInfo(); if (!info) { Sfx.deny(); showToast('先在左侧选中一件物品', 1.4); return false; }
  const { id, src, it } = info;
  const kind = it.kind;
  if (id === 'book') { S.panel = null; mouse.down = false; return readBook(); }
  if (!v7CanUse(id)) {
    const msg = /^ammo|^bolt$/.test(id) ? '弹药不可直接使用——按 R 装填，或在工坊制作弹药盒'
      : kind === 'tool' ? '开锁工具在开锁时自动选用，不可直接使用'
      : kind === 'bp' ? '图纸：在工坊制作对应护具时自动解锁，不会消耗'
      : kind === 'quest' ? '任务物品，无法直接使用'
      : '材料不可直接使用，可用于制作 / 维修 / 设施升级 / 交易';
    Sfx.deny(); showToast(msg, 1.9); return false;
  }
  const mh = maxHp();
  if (kind === 'food') { if (S.hunger >= 98) { Sfx.deny(); showToast('饱腹已满，不需要进食', 1.5); return false; } }
  else {
    if (id === 'bandage' && S.bleed <= 0 && S.hp >= mh) { Sfx.deny(); showToast('没有流血，生命也充足——不需要绷带', 1.7); return false; }
    if ((id === 'disinf' || id === 'anti' || id === 'herb') && S.infection <= 0) { Sfx.deny(); showToast(`未感染，不需要使用${it.name}`, 1.7); return false; }
    if (id === 'painkiller' && S.pain <= 0 && S.painkiller > 0) { Sfx.deny(); showToast('疼痛已缓解，无需再用止痛药', 1.6); return false; }
    if (id === 'vitamins' && S.fatigue < 5 && S.pain <= 0) { Sfx.deny(); showToast('精神尚可，不需要维生素', 1.6); return false; }
    if (id === 'medkit' && S.hp >= mh && S.infection <= 0 && S.bleed <= 0) { Sfx.deny(); showToast('状态良好，不需要急救包', 1.6); return false; }
  }
  if (src === 'stash' && typeof v14UseFromStash === 'function' && it.kind === 'food' && S.sceneId === 'safehouse' && (S.stash[id] || 0) > 0) { v14UseFromStash(id); }
  else if (src === 'stash') {
    if (bagCanTake(id, 1) < 1) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格），先腾出空间`, 1.9); return false; }
    takeFromStash(id, 1); addItem(id, 1);
  }
  S.panel = null; mouse.down = false; S.dropAsk = null;
  const ok = startUse(id);
  if (!ok) { Sfx.deny(); showToast('无法使用该物品', 1.4); }
  return ok;
}
// 装备 / 替换（E/R）：背包物品不是装备 → 清晰提示；真正换装走 整备→装备护具 页
function v7EquipSel() {
  Sfx.deny(); showToast('该物品不是装备——武器/护具请到「整备 → 装备护具」页切换', 1.9); return false;
}
// 丢弃（G）：稀有物品二次确认；任务物品不可丢；丢到玩家脚边可再拾回
function v7DropSel() {
  const info = v7SelInfo(); if (!info) { Sfx.deny(); showToast('先选中一件物品', 1.3); return false; }
  const { id, src, it, have } = info;
  if (it.kind === 'quest' || (typeof v15IsProtected === 'function' && v15IsProtected(id))) { Sfx.deny(); showToast('任务 / 关键道具不可丢弃（死亡也会保留）', 1.8); return false; }
  const key = src + '|' + id;
  if (V7_RARE.has(id) && S.dropAsk !== key) { S.dropAsk = key; Sfx.deny(); showToast(`稀有物品「${it.name}」：再按一次丢弃确认`, 2.0); return false; }
  S.dropAsk = null;
  const n = 1;
  if (src === 'stash') { if (!takeFromStash(id, n)) return false; } else if (!takeItem(id, n)) return false;
  v7GroundDrop(id, n);
  Sfx.click(); showToast(`已丢弃 ${it.name} ×${n}（落在脚边，可再拾回）`, 1.8);
  return true;
}
// 拆分（Shift）：仓库里→转移一半到另一侧；背包里→把一半丢到地面（可拾回）
function v7SplitSel() {
  const info = v7SelInfo(); if (!info) { Sfx.deny(); showToast('先选中一件物品', 1.3); return false; }
  const { id, src, it, have } = info;
  if (it.kind === 'quest' || (typeof v15IsProtected === 'function' && v15IsProtected(id))) { Sfx.deny(); showToast('任务 / 关键道具不能拆分或丢弃', 1.6); return false; }
  if (have < 2) { Sfx.deny(); showToast('只有 1 个，无法拆分', 1.4); return false; }
  const q = Math.ceil(have / 2);
  if (src === 'stash') {
    const can = addItem(id, q);
    if (can <= 0) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格），无法取出`, 1.8); return false; }
    takeFromStash(id, can); Sfx.pickup(); saveGame(); showToast(`取出 ${it.name} ×${can}`, 1.5); return true;
  }
  if (S.sceneId === 'safehouse') {
    const can = addToStash(id, q);
    if (can <= 0) { Sfx.deny(); showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）`, 1.8); return false; }
    takeItem(id, can); Sfx.pickup(); saveGame(); showToast(`存入 ${it.name} ×${can}`, 1.5); return true;
  }
  takeItem(id, q); v7GroundDrop(id, q); Sfx.click(); showToast(`拆出 ${it.name} ×${q} 丢在脚边（可拾回）`, 1.8); return true;
}
// 转移（仓库 ↔ 背包）：payload = `${id}|${mode}` mode: 1 / half / all
function v7Transfer(id, mode, dir) {
  if (!ITEMS[id]) return;
  if (typeof v15AtStash === 'function' && !v15AtStash()) { Sfx.deny(); showToast('需回到安全屋储物箱才能存取（不能远程开箱）', 1.8); return; }   // v10：储物箱仅安全屋可用
  if (dir === 'in') {   // 背包 → 仓库
    const n = S.bag[id] || 0; if (n <= 0) return; const q = mode === '1' ? 1 : mode === 'half' ? Math.ceil(n / 2) : n;
    const can = addToStash(id, q);
    if (can > 0) { takeItem(id, can); Sfx.pickup(); saveGame(); } else { Sfx.deny(); showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）——升级储物箱可扩容`, 2.0); }
  } else {              // 仓库 → 背包
    const n = S.stash[id] || 0; if (n <= 0) return; const q = mode === '1' ? 1 : mode === 'half' ? Math.ceil(n / 2) : n;
    const can = addItem(id, q);
    if (can > 0) { takeFromStash(id, can); Sfx.pickup(); saveGame(); } else { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）——先存走一些或升级背包`, 2.0); }
  }
}
// 整理：清理无效键，同类物品保持堆叠（背包/仓库本就是计数堆叠）
function v7Tidy(src) {
  const obj = src === 'stash' ? S.stash : S.bag; let cleaned = 0;
  for (const k of Object.keys(obj)) { if (!(obj[k] > 0)) { delete obj[k]; cleaned++; continue; } const st = STACK[k] || 1; if (obj[k] > st * Math.ceil(obj[k] / st)) obj[k] = st * Math.ceil(obj[k] / st); }
  Sfx.click(); showToast(`已整理${src === 'stash' ? '储物箱' : '背包'}：同类物品自动合并堆叠`, 1.6);
  if (src === 'stash' && S.sceneId === 'safehouse') saveGame();
  return true;
}
// 阅读幸存者笔记：消耗 1 本 + 2 分钟 + 获得经验与少量休息（可在背包或仓库里读）
function readBook() {
  let src = (S.bag.book || 0) > 0 ? 'bag' : (S.stash.book || 0) > 0 ? 'stash' : null;
  if (!src) { Sfx.deny(); showToast('没有幸存者笔记（书）可读——搜刮书桌/书架', 1.8); return false; }
  if (src === 'bag') takeItem('book', 1); else takeFromStash('book', 1);
  const xp = 30 + S.attrs.int * 3; addXP(xp); S.rest = clamp(S.rest + 6, 0, 100); S.playTime += 120;
  Sfx.tick(); setTimeout(() => { try { Sfx.tick(); Sfx.good && Sfx.good(); } catch (e) { } }, 150);
  if (S.sceneId === 'safehouse') saveGame();
  showToast(`翻完幸存者笔记：经验 +${xp}，休息 +6（耗时 2 分钟）`, 2.2);
  return true;
}