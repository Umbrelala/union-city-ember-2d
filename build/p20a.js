// =====================================================================================
//  v16 增量层 A（p20a）：负重/占格判定根因修复
//   · 根因：v15PoolEnter 把安全屋储物箱的材料/食物“物理搬进”S.bag → 背包格子与重量被虚增
//           （34/36 格、65.4/46.0 kg），v19BagWhy 又用 bagWeight()+成品−carryCap 算出「超重 19.5 kg」
//   · 修复：材料池改为“虚拟共享”（只设标志，不搬物品）；v19Avail = 背包 + 储物箱(安全屋) 自然成立；
//           预计负重 = 当前背包重量 − 本次从背包消耗的材料重量 + 成品重量；预计占格 = 当前已用 − 被消耗清空的格 + 成品所需格
//   · 判定分层不变：场景/灶台/等级/材料/产出空间（超重 or 空格）各自独立、各自报真实原因
//   · 不改任何数值公式 / 存档结构 / 2D Canvas
// =====================================================================================

const V16 = { invScroll: 0, invMax: 0, cbagScroll: 0, hovTip: null };

// ---------------- 1) 材料池改为虚拟共享（禁用物理搬运） ----------------
function v15PoolEnter() { if (S.sceneId !== 'safehouse') return; V15.poolRec = null; V15.poolOn = true; }
function v15PoolExit() { V15.poolRec = null; V15.poolOn = false; }
function v15PoolTick() {
  const want = S.phase === 'playing' && S.sceneId === 'safehouse' && (V15_POOL_PANELS.includes(S.panel) || S.panel === 'craft' || S.panel === 'fac' || S.panel === 'mod' || S.panel === 'repair');
  if (want && !V15.poolOn) v15PoolEnter();
  else if (!want && V15.poolOn) v15PoolExit();
}

// ---------------- 2) 产出空间判定（纯“预计值”，不搬动物品） ----------------
// consume: 本次制作/烹饪会从共享池扣除的材料表（如 {wood:1, rawfood:2}）——只把“从背包扣掉的那部分”的重量/格子算回去
function v19BagWhy(id, n, consume) {
  const it = ITEMS[id]; if (!it) return { ok: true, kind: '', txt: '', needGrid: 0, overKg: 0, room: 0 };
  n = n || 1; consume = consume || {};
  // 1) 本次从背包消耗的材料：重量 & 腾出的格子
  let consumedW = 0, freedSlots = 0;
  for (const k in consume) {
    const need = consume[k] || 0; if (need <= 0) continue;
    const b = S.bag[k] || 0; if (b <= 0) continue;
    const fromBag = Math.min(b, need);
    const cap = STACK[k] || 1;
    consumedW += fromBag * ((ITEMS[k] && ITEMS[k].weight) || 0);
    freedSlots += Math.ceil(b / cap) - Math.ceil((b - fromBag) / cap);
    if (freedSlots < 0) freedSlots = 0;
  }
  // 2) 预计负重 = 当前背包重量 − 从背包消耗的材料重量 + 成品重量
  const outW = (it.weight || 0) * n;
  const predW = bagWeight() - consumedW + outW;
  let overKg = predW - carryCap(); if (overKg < 0.05) overKg = 0; overKg = Math.round(overKg * 10) / 10;
  // 3) 预计占格 = 当前已用 − 消耗清空的格 + 成品新增格
  const cap2 = STACK[id] || 1, cur = S.bag[id] || 0;
  const usedBy = cur > 0 ? Math.ceil(cur / cap2) : 0;
  const needSlots = cur > 0 ? Math.max(0, Math.ceil((cur + n) / cap2) - usedBy) : Math.ceil(n / cap2);
  const freeAfter = Math.max(0, bagCap() - bagUsed() + freedSlots);
  const needGrid = Math.max(0, needSlots - freeAfter);
  const room = Math.max(0, Math.min(v8SlotsCanTake(id, n), v8WeightCanTake(id, n)));
  if (overKg <= 0 && needGrid <= 0) return { ok: true, kind: '', txt: '', needGrid: 0, overKg: 0, room: n, predW: Math.round(predW * 10) / 10 };
  if (overKg > 0) {
    const txt = `背包超出上限 ${nf1(overKg)} kg` + (needGrid > 0 ? ` · 还差 ${needGrid} 格` : '');
    return { ok: false, kind: 'weight', txt, needGrid, overKg, room, predW: Math.round(predW * 10) / 10 };
  }
  return { ok: false, kind: 'grid', txt: `需要 ${needGrid} 格空闲`, needGrid, overKg: 0, room, predW: Math.round(predW * 10) / 10 };
}

// ---------------- 3) 制作：统一判定（材料只看共享池数量；超重/空格分别报真实原因） ----------------
function craftInfo(r) {
  const wb = facLv('workbench'), sk = skillLv('craft') + (skillLv('craft') >= 6 ? 1 : 0);   // v13：制作 Lv.6 里程碑视为 +1 级
  const out = { ok: true, reasons: [], chance: 0, wbOk: wb >= r.wb, skOk: sk >= r.craft, miss: {}, block: '', tag: {}, bagOk: true, bagWhy: null, altStash: false };
  const add = (kind, txt) => { out.reasons.push(txt); if (!out.block) out.block = kind; };
  if (r.maxCount && (S.packExt || 0) >= r.maxCount) add('cap', `已达上限（${r.maxCount} 次）`);
  if (r.needBp && !((S.bag[r.needBp] || 0) > 0 || (S.stash[r.needBp] || 0) > 0 || v19Avail(r.needBp) > 0)) add('bp', `需要图纸「${ITEMS[r.needBp].name}」`);
  if (!out.wbOk) add('wb', `工作台需 Lv.${r.wb}（当前 Lv.${wb}）`);
  if (!out.skOk) add('sk', `制作技能需 Lv.${r.craft}（当前 Lv.${sk}）`);
  for (const k in r.cost) { const need = r.cost[k] - v19Avail(k); if (need > 0) out.miss[k] = need; }
  if (Object.keys(out.miss).length) add('mat', '材料不足（共享池）：' + Object.keys(out.miss).map(k => `${ITEMS[k].name}×${out.miss[k]}`).join('、'));
  const cnt = r.cnt || 1;
  if (r.out && ITEMS[r.out]) {
    const why = v19BagWhy(r.out, cnt, r.cost);
    if (!why.ok) { out.bagOk = false; out.bagWhy = why; add('bag', '背包空间不足：' + why.txt); }
    out.altStash = (!why.ok && out.reasons.length === 1 && out.block === 'bag' && v19AtSafe() && v19StashCanTake(r.out, cnt) >= cnt);
  }
  out.ok = out.reasons.length === 0;
  const over = sk - r.craft;
  out.chance = clamp(0.80 + Math.max(0, over) * 0.06 + Math.max(0, wb - r.wb) * 0.04 + (S.attrs.int - 5) * 0.012 + (S.cls === 'scav' ? 0.05 : 0) + (S.cls === 'engineer' ? 0.05 : 0) + v5T('gen_craft') * 0.04 + v5T('scav_thrift') * 0.03 + v5T('eng_save') * 0.02 + ((S.v11 && S.v11.manual) ? 0.03 : 0) + (typeof v13CraftChanceBonus === 'function' ? v13CraftChanceBonus() : 0), 0.45, 0.98);
  return out;
}

// ---------------- 4) 烹饪：统一判定（等级/灶台/场景/材料/产出空间各自独立） ----------------
function v19CookEval(r) {
  const out = { ok: false, block: '', atSafe: v19AtSafe(), stoveOk: !!S.stove, lvOk: false, matOk: false, miss: {}, bagFull: false, bagWhy: null, kl: facLv('kitchen'), txt: '' };
  out.lvOk = out.kl >= r.kitchen;
  const need = v19CookNeed(r); for (const k in need) { const d = need[k] - v19Avail(k); if (d > 0) out.miss[k] = d; }
  out.matOk = !Object.keys(out.miss).length;
  out.bagWhy = v19BagWhy(r.out, 1, need); out.bagFull = !out.bagWhy.ok;
  if (!out.atSafe) out.block = 'scene'; else if (!out.stoveOk) out.block = 'stove'; else if (!out.lvOk) out.block = 'lv'; else if (!out.matOk) out.block = 'mat'; else if (out.bagFull) out.block = 'bag'; else out.block = '';
  out.ok = out.block === '';
  return out;
}

// ---------------- 5) 导出（供验收脚本） ----------------
try {
  if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, {
    V16, v19BagWhy, v16FillProbe: () => ({ bagW: bagWeight(), used: bagUsed(), cap: bagCap(), carry: carryCap(), wCap: v8WeightCanTake('ammo9', 2) })
  });
} catch (e) { }