// =====================================================================================
//  v15 增量层 A（p19a）：全局 UI 缩放令牌 + 共享材料池（背包 + 安全屋储物箱）+ 制作/烹饪统一判定
//   · 不改任何数值公式 / 存档结构 / 2D Canvas；只重排判定与文案，让「材料够但做不了」的矛盾消失
//   · 判定链：场景 → 灶台/工作台/技能/图纸/上限 → 材料（共享池）→ 产出空间（格/负重）—— 各自独立、各自报原因
// =====================================================================================
const V19 = {
  titleHelp: false,          // 开始界面「操作说明」折叠面板
  craftPick: null,           // 普通制作：背包满时的选择卡 {id}
  cookPick: null,            // 烹饪：背包满时的选择卡 {id}
  dodgeCd: 0, dodgeT: 0,     // 翻滚闪避冷却/残影计时
  keyHint: ''                // HUD 临时按键提示（如翻滚冷却）
};

// ---------------- 统一字级（v15：正文 ≥13、次要 ≥12、标题 18~24；长文本自适应缩放而不是裁切） ----------------
function v19Fit(str, maxW, size, weight, minSize) {
  str = String(str == null ? '' : str); size = size || 15; weight = weight || 700; minSize = minSize || 11;
  let fs = size; ctx.save();
  while (fs > minSize) { ctx.font = `${weight} ${fs}px ${FONT}`; if (ctx.measureText(str).width <= maxW) break; fs -= 0.5; }
  ctx.font = `${weight} ${fs}px ${FONT}`; const w = ctx.measureText(str).width; ctx.restore();
  if (w <= maxW) return { s: str, fs };
  let o = str; ctx.save(); ctx.font = `${weight} ${fs}px ${FONT}`;
  while (o.length > 1 && ctx.measureText(o + '…').width > maxW) o = o.slice(0, -1);
  ctx.restore(); return { s: o + '…', fs };
}
function v19TextFit(str, x, y, maxW, col, size, weight, align, minSize) {
  const f = v19Fit(str, maxW, size, weight, minSize); text(f.s, x, y, col, f.fs, align || 'left', weight); return f;
}

// ---------------- 共享材料池：背包 + 安全屋储物箱（与 v10 池化、v14 食物共用同一口径） ----------------
function v19AtSafe() { return S.sceneId === 'safehouse'; }
function v19Pooled(k) { const it = ITEMS[k]; return !!it && (it.kind === 'mat' || it.kind === 'food'); }
// 当前可用数量（口径唯一：安全屋内 材料/食物 = 背包 + 储物箱；面板池化期间储物箱已被并入背包，不会重复计）
function v19Avail(k) { let n = S.bag[k] || 0; if (v19AtSafe() && v19Pooled(k)) n += (S.stash[k] || 0); return n; }
// 从共享池扣除：先背包，再安全屋储物箱
function v19Take(k, n) {
  n = n || 0; if (n <= 0) return true;
  const b = S.bag[k] || 0, tb = Math.min(b, n);
  if (tb > 0) takeItem(k, tb); n -= tb;
  if (n > 0 && v19AtSafe() && v19Pooled(k)) { const s = S.stash[k] || 0, ts = Math.min(s, n); if (ts > 0) { if (s - ts <= 0) delete S.stash[k]; else S.stash[k] = s - ts; n -= ts; } }
  return n <= 0;
}
function v19StashCanTake(k, n) {
  if (!ITEMS[k]) return 0; const cap = STACK[k] || 1, cur = S.stash[k] || 0, stacked = cur > 0 ? Math.ceil(cur / cap) : 0;
  const room = stashCap() - (stashUsed() - stacked);
  return Math.min(n, Math.max(0, room * cap - cur));
}
function v19StashAdd(k, n) { const got = v19StashCanTake(k, n); if (got > 0) S.stash[k] = (S.stash[k] || 0) + got; return got; }
// 产出空间判定：区分「格子不够」和「负重不足」，给出差值（不再笼统写“背包满了/负重不足”）
function v19BagWhy(id, n) {
  const it = ITEMS[id]; if (!it) return { ok: true, kind: '', txt: '', needGrid: 0, overKg: 0, room: 0 };
  n = n || 1;
  const slotCap = v8SlotsCanTake(id, n), weightCap = v8WeightCanTake(id, n);
  if (Math.min(n, slotCap, weightCap) >= n) return { ok: true, kind: '', txt: '', needGrid: 0, overKg: 0, room: Math.min(slotCap, weightCap) };
  const cap = STACK[id] || 1, cur = S.bag[id] || 0; const usedBy = cur > 0 ? Math.ceil(cur / cap) : 0;
  const room = Math.max(0, bagCap() - (bagUsed() - usedBy));
  const needSlots = cur > 0 ? Math.max(0, Math.ceil((cur + n) / cap) - usedBy) : Math.ceil(n / cap);
  const needGrid = Math.max(0, needSlots - room);
  const overKg = Math.max(0, (bagWeight() + (it.weight || 0) * n) - carryCap());
  if (weightCap < slotCap || (needGrid <= 0 && weightCap < n)) return { ok: false, kind: 'weight', txt: `负重不足（超重 ${nf1(overKg)} kg）`, needGrid, overKg, room: Math.min(slotCap, weightCap) };
  return { ok: false, kind: 'grid', txt: needGrid > 0 ? `背包已满（差 ${needGrid} 格）` : '背包已满（没有空格）', needGrid, overKg, room: Math.min(slotCap, weightCap) };
}

// ---------------- 制作：统一判定（材料只看共享池数量；背包满单独归类） ----------------
function craftInfo(r) {
  const wb = facLv('workbench'), sk = skillLv('craft') + (skillLv('craft') >= 6 ? 1 : 0);   // v13：制作 Lv.6 里程碑视为 +1 级
  const out = { ok: true, reasons: [], chance: 0, wbOk: wb >= r.wb, skOk: sk >= r.craft, miss: {}, block: '', tag: {}, bagOk: true, bagWhy: null, altStash: false };
  const add = (kind, txt) => { out.reasons.push(txt); if (!out.block) out.block = kind; };
  if (r.maxCount && (S.packExt || 0) >= r.maxCount) add('cap', `已达上限（${r.maxCount} 次）`);
  if (r.needBp && !((S.bag[r.needBp] || 0) > 0 || (S.stash[r.needBp] || 0) > 0 || v19Avail(r.needBp) > 0)) add('bp', `需要图纸「${ITEMS[r.needBp].name}」`);
  if (!out.wbOk) add('wb', `工作台需 Lv.${r.wb}（当前 Lv.${wb}）`);
  if (!out.skOk) add('sk', `制作技能需 Lv.${r.craft}（当前 Lv.${sk}）`);
  for (const k in r.cost) { const need = r.cost[k] - v19Avail(k); if (need > 0) out.miss[k] = need; }
  if (Object.keys(out.miss).length) add('mat', '材料不足：' + Object.keys(out.miss).map(k => `${ITEMS[k].name}×${out.miss[k]}`).join('、'));
  const cnt = r.cnt || 1;
  if (r.out && ITEMS[r.out]) {
    const why = v19BagWhy(r.out, cnt);
    if (!why.ok) { out.bagOk = false; out.bagWhy = why; add('bag', '背包空间不足：' + (why.kind === 'weight' ? `超重 ${nf1(why.overKg)} kg` : `差 ${why.needGrid} 格`)); }
    out.altStash = (!why.ok && out.reasons.length === 1 && out.block === 'bag' && v19AtSafe() && v19StashCanTake(r.out, cnt) >= cnt);
  }
  out.ok = out.reasons.length === 0;
  const over = sk - r.craft;
  out.chance = clamp(0.80 + Math.max(0, over) * 0.06 + Math.max(0, wb - r.wb) * 0.04 + (S.attrs.int - 5) * 0.012 + (S.cls === 'scav' ? 0.05 : 0) + (S.cls === 'engineer' ? 0.05 : 0) + v5T('gen_craft') * 0.04 + v5T('scav_thrift') * 0.03 + v5T('eng_save') * 0.02 + ((S.v11 && S.v11.manual) ? 0.03 : 0) + (typeof v13CraftChanceBonus === 'function' ? v13CraftChanceBonus() : 0), 0.45, 0.98);
  return out;
}

// ---------------- 制作：结算（mode: 'normal' 进背包 | 'stash' 存入安全屋储物箱） ----------------
function craftRecipe(id) { return v19CraftNow(id, 'normal'); }
function v19CraftNow(id, mode) {
  const r = RECIPES.find(x => x.id === id); if (!r) return false;
  const info = craftBlockReason(r, craftInfo(r));
  const cnt = r.cnt || 1, costTxt = Object.keys(r.cost).map(k => `${ITEMS[k].name}×${r.cost[k]}`).join(' ') || '无';
  if (mode === 'stash') {
    const rest = info.reasons.filter(x => !x.startsWith('背包空间不足'));
    if (rest.length) { Sfx.deny(); showToast('无法制作：' + rest.join('；'), 2.4); return false; }
    if (!v19AtSafe() || !r.out || !ITEMS[r.out] || v19StashCanTake(r.out, cnt) < cnt) { Sfx.deny(); showToast('储物箱空间不足，成品放不下——先腾出储物箱格子', 2.2); return false; }
  } else if (!info.ok) { Sfx.deny(); showToast('无法制作：' + info.reasons.join('；'), 2.4); return false; }
  for (const k in r.cost) v19Take(k, r.cost[k]);
  if (Math.random() > info.chance) { Sfx.craftFail(); showToast(`制作失败（成功率 ${Math.round(info.chance * 100)}%）· 消耗 ${costTxt} —— 提升制作技能 / 工作台 / 智力可提高成功率`, 3.0); if (v19AtSafe()) saveGame(); return false; }
  let gain = '';
  if (mode === 'stash') { const got = v19StashAdd(r.out, cnt); gain = got > 0 ? `${ITEMS[r.out].name} ×${got} → 储物箱` : ''; }
  else gain = applyCraftOutput(r) || '';
  Sfx.craft(); showToast(`制作成功：${r.name} · 消耗 ${costTxt} → ${gain || r.name}`, 2.4); if (v19AtSafe()) saveGame(); return true;
}

// ---------------- 烹饪：统一判定（口味/燃料走共享池；厨房等级、灶台、场景各自独立） ----------------
function v19CookNeed(r) { return Object.assign({}, r.in, r.fuel); }
function v19CookEval(r) {
  const out = { ok: false, block: '', atSafe: v19AtSafe(), stoveOk: !!S.stove, lvOk: false, matOk: false, miss: {}, bagFull: false, bagWhy: null, kl: facLv('kitchen'), txt: '' };
  out.lvOk = out.kl >= r.kitchen;
  const need = v19CookNeed(r); for (const k in need) { const d = need[k] - v19Avail(k); if (d > 0) out.miss[k] = d; }
  out.matOk = !Object.keys(out.miss).length;
  out.bagWhy = v19BagWhy(r.out, 1); out.bagFull = !out.bagWhy.ok;
  if (!out.atSafe) out.block = 'scene'; else if (!out.stoveOk) out.block = 'stove'; else if (!out.lvOk) out.block = 'lv'; else if (!out.matOk) out.block = 'mat'; else if (out.bagFull) out.block = 'bag'; else out.block = '';
  out.ok = out.block === '';
  return out;
}
function v19CookMissTxt(e) { return Object.keys(e.miss).map(k => `缺 ${ITEMS[k].name}×${e.miss[k]}`).join(' · '); }
function v8CookReason(r) {
  const e = v19CookEval(r); if (e.ok || e.block === 'bag') return '';
  if (e.block === 'scene') return '只能在安全屋厨房做菜';
  if (e.block === 'stove') return '还没灶台（先打造简易灶台）';
  if (e.block === 'lv') return `净水厨房需 Lv.${r.kitchen}（当前 Lv.${e.kl}）`;
  if (e.block === 'mat') return '缺 ' + Object.keys(e.miss).map(k => `${ITEMS[k].name}×${e.miss[k]}`).join(' ');
  return '';
}
function v8Cook(id) { return v19CookNow(id, 'normal'); }
// mode: 'normal' 进背包 | 'eat' 做好立即食用（不占格不增重，直接获得 Buff）| 'stash' 放入安全屋储物箱
function v19CookNow(id, mode) {
  const r = V8_COOK_RECIPES.find(x => x.id === id); if (!r) return false;
  const e = v19CookEval(r);
  const hard = e.block === 'scene' || e.block === 'stove' || e.block === 'lv' || e.block === 'mat';
  if (hard || (e.block === 'bag' && mode === 'normal')) {
    Sfx.deny();
    showToast('无法做菜：' + (hard ? v8CookReason(r) : `材料齐备，但${e.bagWhy.txt}——选择「做好即食」或「存入储物箱」`) , 2.6);
    return false;
  }
  if (mode === 'stash' && v19StashCanTake(r.out, 1) < 1) { Sfx.deny(); showToast('储物箱已满，成品放不下——先腾出储物箱格子，或选择「做好即食」', 2.4); return false; }
  const need = v19CookNeed(r); const costTxt = Object.keys(need).map(k => `${ITEMS[k].name}×${need[k]}`).join(' ');
  for (const k in need) v19Take(k, need[k]);
  Sfx.craft();
  const db = V8_DISH_BUFF[r.out]; const durTxt = db ? db.buffs.map(b => `${V8_BUFFS[b[0]].name} ${v8BuffDur(b[1])}s`).join(' + ') : '';
  const buffTxt = db ? ` · ${db.txt}` + (durTxt ? ` · Buff ${durTxt}` : '') : '';
  if (mode === 'eat') {
    applyItem(r.out, false);
    showToast(`出锅即食：${r.name}（消耗 ${costTxt}）${buffTxt}`, 3.2);
  } else if (mode === 'stash') {
    const got = v19StashAdd(r.out, 1);
    showToast(`出锅：${ITEMS[r.out].name} ×${got} → 储物箱（消耗 ${costTxt}）${buffTxt}`, 3.2);
  } else {
    const got = addItem(r.out, 1);
    showToast(`出锅：${ITEMS[r.out].name} ×${got}（消耗 ${costTxt}）${buffTxt}`, 3.0);
  }
  if (v19AtSafe()) saveGame();
  return true;
}

// ---------------- 净水厨房基础加工（熟食 / 净水）：共享池 + 满格时余量进储物箱 ----------------
function kitchenCraft(id) {
  const kr = KITCHEN_RECIPES.find(x => x.id === id); if (!kr) return false;
  if (!v19AtSafe()) { Sfx.deny(); showToast('净水厨房只能在安全屋使用', 1.8); return false; }
  const needAll = Object.assign({}, kr.in, kr.fuel); const miss = Object.keys(needAll).filter(k => v19Avail(k) < needAll[k]);
  if (miss.length) { Sfx.deny(); showToast('无法加工，' + miss.map(k => `缺 ${ITEMS[k].name}×${needAll[k] - v19Avail(k)}`).join('、'), 2.2); return false; }
  const n = kitchenYield(); const canBag = Math.min(n, bagCanTake(kr.out, n));
  const canStash = v19StashCanTake(kr.out, n - canBag);
  if (canBag + canStash <= 0) { Sfx.deny(); showToast(`成品放不下：背包${v19BagWhy(kr.out, 1).txt}，储物箱也满——先腾格子`, 2.4); return false; }
  const costTxt = Object.keys(needAll).map(k => `${ITEMS[k].name}×${needAll[k]}`).join(' ');
  for (const k in needAll) v19Take(k, needAll[k]);
  const gotBag = canBag > 0 ? addItem(kr.out, canBag) : 0; const gotStash = canStash > 0 ? v19StashAdd(kr.out, canStash) : 0;
  Sfx.craft(); saveGame();
  showToast(`加工完成：${ITEMS[kr.out].name} ×${gotBag + gotStash}（消耗 ${costTxt}）` + (gotBag > 0 ? ` · 背包 ×${gotBag}` : '') + (gotStash > 0 ? ` · 储物箱 ×${gotStash}` : '') + ` · 厨房 Lv.${facLv('kitchen')}`, 2.8);
  return true;
}

// ---------------- 简易灶台：成本同样走共享池 ----------------
function v8StoveInfo() {
  const atSafe = v19AtSafe();
  const miss = {}; for (const k in V8_STOVE_COST) { const d = V8_STOVE_COST[k] - v19Avail(k); if (d > 0) miss[k] = d; }
  const built = !!S.stove;
  return { cost: V8_STOVE_COST, atSafe, miss, built, ok: !built && atSafe && !Object.keys(miss).length, wbOk: atSafe && facLv('workbench') >= 1 };
}
function v8BuildStove() {
  const info = v8StoveInfo();
  if (info.built) return false;
  if (!info.atSafe) { Sfx.deny(); showToast('只能在安全屋厨房里搭灶台（现场工作台搭不了）', 2.0); return false; }
  if (!info.wbOk) { Sfx.deny(); showToast('需要安全屋工作台 Lv.1 才能搭灶台', 1.8); return false; }
  if (Object.keys(info.miss).length) { Sfx.deny(); showToast('材料不足：还缺 ' + Object.keys(info.miss).map(k => `${ITEMS[k].name}×${info.miss[k]}`).join('、'), 2.2); return false; }
  const costTxt = Object.keys(V8_STOVE_COST).map(k => `${ITEMS[k].name}×${V8_STOVE_COST[k]}`).join(' ');
  for (const k in V8_STOVE_COST) v19Take(k, V8_STOVE_COST[k]);
  S.stove = true; Sfx.craft(); saveGame();
  showToast(`简易灶台搭好了！（消耗 ${costTxt}）到「工坊 → 制作 → 烹饪」做菜，每道菜都带 Buff`, 3.0);
  return true;
}