// =====================================================================================
//  v20 增量层（p24a）：
//   1) 搜刮弹窗信息修复：装备类战利品在“入容器时”就掷成具体装备（品级/词缀/耐久/数值），
//      弹窗直接显示具体武器/护具的名称与属性；补全数量列，杜绝 undefined；
//      「全部拾取」提示改为具体装备清单。
//   2) 储物箱支持存取 武器 / 护具（S.stashW / S.stashA，占储物箱格数）。
//   3) 任务道具（kind: quest/key/clue/relic/story）不占背包格。
// =====================================================================================

const V20 = { gearMode: false, lastLoot: [] };

// ---------- 1) 任务道具不占背包格 ----------
function v20NoGrid(k) {
  const it = ITEMS[k]; if (!it) return false;
  const kd = it.kind;
  return kd === 'quest' || kd === 'key' || kd === 'clue' || kd === 'relic' || kd === 'story';
}
(function () {
  bagUsed = function () {
    let u = 0;
    for (const k of ITEM_ORDER) {
      const n = S.bag[k] || 0;
      if (n > 0 && !v20NoGrid(k)) u += Math.ceil(n / STACK[k]);
    }
    u += v12WeaponGridsOwned() + v12ArmorGridsBag();     // 已装备护具不计格；任务道具不计格
    return u;
  };
})();

// ---------- 2) 储物箱：武器 / 护具存取 ----------
function v20EnsureStash() {
  if (!S.stashW || typeof S.stashW !== 'object' || Array.isArray(S.stashW)) S.stashW = {};
  if (!Array.isArray(S.stashA)) S.stashA = [];
  if (!Array.isArray(S.armorBag)) S.armorBag = [];
}
function v20StashWeaponIds() { v20EnsureStash(); return Object.keys(S.stashW).filter(id => WEAPONS[id] && S.stashW[id]); }
function v20StashWeaponGrids() { let u = 0; for (const id of v20StashWeaponIds()) u += v12WeaponGrids(id); return u; }
function v20StashArmorGrids() { v20EnsureStash(); let u = 0; for (const inst of S.stashA) if (inst && ARMOR_DEFS[inst.def]) u += v12ArmorGrids(inst); return u; }
function stashUsed() {
  let u = 0;
  for (const k of ITEM_ORDER) { const n = S.stash[k] || 0; if (n > 0) u += Math.ceil(n / STACK[k]); }
  u += v20StashWeaponGrids() + v20StashArmorGrids();
  return u;
}
function v20WTag(id, st) {
  const w = WEAPONS[id]; if (!w) return '';
  const lv = (st && st.lv) || 1; const af = st && st.affix && WEAPON_AFFIXES[st.affix] ? '·' + WEAPON_AFFIXES[st.affix].name : '';
  return `${w.name}·${QUAL[lv] || ''}${af}`;
}
function v20ATag(inst) {
  if (!inst || !ARMOR_DEFS[inst.def]) return '';
  const d = ARMOR_DEFS[inst.def]; const afKey = (typeof affixOf === 'function' ? affixOf(inst) : inst.affix) || null;
  const af = afKey && AFFIXES[afKey] && affixOf(inst) !== d.fixedAffix ? '[' + AFFIXES[afKey].name + ']' : '';
  return `${d.name}${af}`;
}
function v20StashWeaponIn(id) {
  v20EnsureStash();
  if (typeof v15AtStash === 'function' && !v15AtStash()) { Sfx.deny(); showToast('需回到安全屋储物箱才能存取（不能远程开箱）', 1.8); return false; }
  const st = S.weapons[id], w = WEAPONS[id]; if (!w || !st || !st.owned || id === 'fists') return false;
  const need = v12WeaponGrids(id);
  if (stashCap() - stashUsed() < need) { Sfx.deny(); showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）：${w.name} 需要 ${need} 格——升级储物箱可扩容`, 2.3); return false; }
  if (S.weaponId === id) { if (typeof equipWeapon === 'function') equipWeapon('fists'); S.weaponId = 'fists'; }
  S.stashW[id] = { lv: st.lv || 1, affix: st.affix || null, dur: st.dur || 0, mag: st.mag || 0, jammed: !!st.jammed, mods: Object.assign({ sight: false, stock: false, extmag: false, suppressor: false }, st.mods || {}) };
  st.owned = false;
  if (S.invSel && S.invSel === 'w:' + id) S.invSel = null;
  if (V12 && V12.eqSel === 'w:' + id) V12.eqSel = null;
  Sfx.pickup && Sfx.pickup(); saveGame && saveGame();
  showToast(`已存入储物箱：${v20WTag(id, S.stashW[id])}（占 ${need} 格 · 储物箱 ${stashUsed()}/${stashCap()}）`, 2.2);
  return true;
}
function v20StashWeaponOut(id) {
  v20EnsureStash();
  if (typeof v15AtStash === 'function' && !v15AtStash()) { Sfx.deny(); showToast('需回到安全屋储物箱才能存取（不能远程开箱）', 1.8); return false; }
  const rec = S.stashW[id], w = WEAPONS[id], st = S.weapons[id]; if (!rec || !w || !st) return false;
  const need = v12WeaponGrids(id);
  if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：取出 ${w.name} 需要 ${need} 格`, 2.2); return false; }
  st.owned = true; st.lv = rec.lv || 1; st.affix = rec.affix && WEAPON_AFFIXES[rec.affix] ? rec.affix : null;
  st.dur = Number(rec.dur) > 0 ? Number(rec.dur) : Math.round(((w.kind === 'melee' ? w.durMax : 100) || 1) * (st.affix === 'tough' ? 1.25 : 1));
  st.mag = rec.mag || 0; st.jammed = !!rec.jammed;
  st.mods = Object.assign({ sight: false, stock: false, extmag: false, suppressor: false }, rec.mods || {});
  delete S.stashW[id];
  Sfx.pickup && Sfx.pickup(); saveGame && saveGame();
  showToast(`已从储物箱取出：${v20WTag(id, st)}（占 ${need} 格 · 背包 ${bagUsed()}/${bagCap()}）`, 2.0);
  return true;
}
function v20StashArmorIn(idx) {
  v20EnsureStash();
  if (typeof v15AtStash === 'function' && !v15AtStash()) { Sfx.deny(); showToast('需回到安全屋储物箱才能存取（不能远程开箱）', 1.8); return false; }
  const bag = v7ArmorBag(); const inst = bag[idx]; if (!inst || !ARMOR_DEFS[inst.def]) return false;
  const need = v12ArmorGrids(inst);
  if (stashCap() - stashUsed() < need) { Sfx.deny(); showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）：${ARMOR_DEFS[inst.def].name} 需要 ${need} 格——升级储物箱可扩容`, 2.3); return false; }
  bag.splice(idx, 1); S.stashA.push(inst);
  if (V12 && typeof V12.eqSel === 'string' && V12.eqSel.startsWith('a:')) V12.eqSel = null;
  if (S.invSel && String(S.invSel).startsWith('a:')) S.invSel = null;
  Sfx.pickup && Sfx.pickup(); saveGame && saveGame();
  showToast(`已存入储物箱：${v20ATag(inst)}（占 ${need} 格 · 储物箱 ${stashUsed()}/${stashCap()}）`, 2.2);
  return true;
}
function v20StashArmorOut(idx) {
  v20EnsureStash();
  if (typeof v15AtStash === 'function' && !v15AtStash()) { Sfx.deny(); showToast('需回到安全屋储物箱才能存取（不能远程开箱）', 1.8); return false; }
  const inst = S.stashA[idx]; if (!inst || !ARMOR_DEFS[inst.def]) return false;
  const d = ARMOR_DEFS[inst.def]; const need = v12ArmorGrids(inst);
  if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：取出 ${d.name} 需要 ${need} 格`, 2.2); return false; }
  S.stashA.splice(idx, 1); v7ArmorBag().push(inst);
  Sfx.pickup && Sfx.pickup(); saveGame && saveGame();
  showToast(`已从储物箱取出：${v20ATag(inst)}（占 ${need} 格 · 背包 ${bagUsed()}/${bagCap()}）`, 2.0);
  return true;
}
function v20OnAction(id, p) {
  switch (id) {
    case 'v20_stashmode': V20.gearMode = !V20.gearMode; Sfx.click && Sfx.click(); return true;
    case 'v20_sw_in': v20StashWeaponIn(String(p)); return true;
    case 'v20_sw_out': v20StashWeaponOut(String(p)); return true;
    case 'v20_sa_in': v20StashArmorIn(Number(p)); return true;
    case 'v20_sa_out': v20StashArmorOut(Number(p)); return true;
  }
  return false;
}
(function () {
  const prev = v18OnAction;
  v18OnAction = function (id, p) { if (v20OnAction(id, p)) return true; return prev(id, p); };
})();

// ---------- 3) 搜刮战利品具体化：随机武器 / 护具 → 明确装备 ----------
function v20PoolOf(pool) { return ARMOR_POOL[pool] ? pool : (ARMOR_POOL[S.sceneId] ? S.sceneId : 'market'); }
function v20RollArmorInst(pool) {
  const sc = v20PoolOf(pool); const list = ARMOR_POOL[sc] || ARMOR_POOL.market;
  const row = weightedPick(list.map(r => ({ def: r[0], w: r[1] }))); const d = ARMOR_DEFS[row.def];
  let affix = d.fixedAffix || null;
  const ch = 0.14 + (S.attrs.luk || 0) * 0.02 + Math.max(0, (SCENES[sc].danger || 1) - 1) * 0.03 + (typeof v13LootFindBonus === 'function' ? v13LootFindBonus() : 0);
  if (!affix && Math.random() < ch) affix = pick(['bite', 'light', 'silent', 'mil']);
  return { def: row.def, dur: Math.round(d.durMax * (affix === 'mil' ? 1.3 : 1)), affix };
}
function v20RollWeaponInst(id, bonus) {
  const w = WEAPONS[id]; const inst = rollWeaponInstance(bonus || 0) || {};
  let affix = inst.affix && WEAPON_AFFIXES[inst.affix] ? inst.affix : null;
  if (w.kind === 'gun') {
    if (affix && V17_GUN_AFFIX_KEYS.indexOf(affix) < 0) affix = pick(V17_GUN_AFFIX_KEYS);
    else if (!affix && Math.random() < 0.45) affix = pick(V17_GUN_AFFIX_KEYS);
  }
  const lv = clamp(Math.round(inst.lv || 1), 1, 5);
  const mx = Math.round(((w.kind === 'melee' ? (w.durMax || 1) : 100)) * (affix === 'tough' ? 1.25 : 1));
  return { lv, affix, dur: mx };
}
function v20NormEntry(e, sc) {
  if (!e || typeof e !== 'object') return e;
  if (e.k === 'armor') e.k = '@armor';
  else if (e.k && !e.k.startsWith('@') && WEAPONS[e.k] && !ITEMS[e.k]) { e.id = e.k; e.k = '@weapon'; e.bonus = e.bonus || 0; }
  if (e.k === '@weapon') {
    if (!WEAPONS[e.id]) { e.k = 'parts'; e.n = 4; return e; }
    e.bonus = Number(e.bonus) || 0;
    if (!e.inst || typeof e.inst !== 'object' || !(Number(e.inst.lv) >= 1)) e.inst = v20RollWeaponInst(e.id, e.bonus);
    e.inst.lv = clamp(Math.round(Number(e.inst.lv) || 1), 1, 5);
    e.inst.affix = e.inst.affix && WEAPON_AFFIXES[e.inst.affix] ? e.inst.affix : null;
    if (!(Number(e.inst.dur) > 0)) { const w = WEAPONS[e.id]; e.inst.dur = Math.round(((w.kind === 'melee' ? (w.durMax || 1) : 100)) * (e.inst.affix === 'tough' ? 1.25 : 1)); }
  } else if (e.k === '@armor') {
    e.pool = v20PoolOf(e.pool || sc);
    if (!e.inst || !ARMOR_DEFS[e.inst.def] || typeof e.inst.def !== 'string') e.inst = v20RollArmorInst(e.pool);
    if (e.inst.affix && !AFFIXES[e.inst.affix]) e.inst.affix = null;
    if (!(Number(e.inst.dur) > 0)) e.inst.dur = Math.round(ARMOR_DEFS[e.inst.def].durMax * (e.inst.affix === 'mil' ? 1.3 : 1));
  } else if (e.k === '@xp') {
    let n = Number(e.n); if (!isFinite(n) || n <= 0) n = Number(e.amt || e.xp || e.v || 0);
    if (!isFinite(n) || n <= 0) n = 20;
    e.n = Math.round(n);
  }
  return e;
}
function v20NormPop(pop) { if (!pop || !Array.isArray(pop.items)) return pop; const sc = pop.scene || S.sceneId; for (const e of pop.items) v20NormEntry(e, sc); return pop; }

// 发放：按弹窗里已掷好的实例原样发放（所见即所得）
function v20GrantWeaponInst(id, inst) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return null;
  const lv = clamp(Math.round(Number(inst && inst.lv) || 1), 1, 5);
  const affix = inst && inst.affix && WEAPON_AFFIXES[inst.affix] ? inst.affix : null;
  const mx = Math.round(((w.kind === 'melee' ? (w.durMax || 0) : 100)) * (affix === 'tough' ? 1.25 : 1));
  const dur = clamp(Number(inst && inst.dur) > 0 ? Number(inst.dur) : mx, 1, Math.max(mx, 1));
  const suf = affix ? '·' + WEAPON_AFFIXES[affix].name : '';
  const newScore = w.score + (lv - 1) * 3 + (affix ? 4 : 0);
  if (!st.owned) {
    const need = v12WeaponGrids(id);
    if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${w.name} 需要 ${need} 格，先腾出空间或丢弃物品`, 2.4); return null; }
    st.owned = true; st.lv = lv; st.affix = affix; st.dur = dur; st.mag = 0; st.jammed = false;
    if (!st.mods || typeof st.mods !== 'object') st.mods = { sight: false, stock: false, extmag: false, suppressor: false };
    return `新武器「${w.name}·${QUAL[lv]}${suf}」（评分 ${newScore} · 占 ${need} 格 · ${nf1(v12WeaponWeight(id))}kg）`;
  }
  const curScore = w.score + ((st.lv || 1) - 1) * 3 + (st.affix ? 4 : 0);
  if (newScore > curScore) {
    const old = `${QUAL[st.lv || 1]}${st.affix && WEAPON_AFFIXES[st.affix] ? '·' + WEAPON_AFFIXES[st.affix].name : ''}`;
    st.lv = lv; st.affix = affix; st.dur = Math.max(dur, 0); st.jammed = false;
    return `升级武器「${w.name}·${QUAL[lv]}${suf}」（原${old}，评分 ${newScore}）`;
  }
  const p2 = randInt(2, 4); addItem('parts', p2);
  return `${w.name}·${QUAL[lv]}${suf} 不如手上的（评分 ${newScore}/${curScore}），拆解为 零件×${p2}`;
}

(function () {
  lootTake = function (i) {
    const pop = LOOTPOP; if (!pop) return false; v20NormPop(pop);
    const e = pop.items[i]; if (!e) return false;
    let done = false, msg = '';
    if (e.k === '@weapon') {
      const g = v20GrantWeaponInst(e.id, e.inst);
      if (g) { msg = g; done = true; }
      else { pop.flash = 0.5; pop.msg = { text: `背包已满，装不下 ${WEAPONS[e.id].name}（需要 ${v12WeaponGrids(e.id)} 格）`, t: 1.8, bad: true }; return false; }
    } else if (e.k === '@armor') {
      const g = equipArmorInst(e.inst);
      if (g) { msg = g; done = true; }
      else { pop.flash = 0.5; pop.msg = { text: `背包已满，装不下 ${ARMOR_DEFS[e.inst.def].name}（需要 ${v12ArmorGrids(e.inst)} 格）`, t: 1.8, bad: true }; return false; }
    } else if (e.k === '@xp') {
      if (typeof v9SetSrc === 'function') v9SetSrc('loot');
      addXP(e.n); msg = `经验 +${e.n}`; done = true;
    } else {
      const it = ITEMS[e.k]; if (!it) { done = true; msg = ''; }
      else {
        const got = addItem(e.k, e.n);
        if (got <= 0) { Sfx.deny(); pop.flash = 0.5; pop.msg = { text: `背包已满，装不下 ${it.name}`, t: 1.6, bad: true }; return false; }
        e.n -= got; msg = `${it.name} ×${got}`; if (e.n <= 0) done = true;
        if (it.kind !== 'mat' && Sfx.pickup) Sfx.pickup();
      }
    }
    if (done) { const idx = pop.items.indexOf(e); if (idx >= 0) pop.items.splice(idx, 1); }
    if (msg) pop.msg = { text: '拾取：' + msg, t: 2.2 };
    syncPop(pop);
    if (!pop.items.length) { closePop(false, true); }
    return true;
  };
})();

(function () {
  lootTakeAll = function () {
    const pop = LOOTPOP; if (!pop) return;
    v20NormPop(pop);
    const bag0 = Object.assign({}, S.bag);
    const w0 = {}; for (const id in WEAPONS) { if (id === 'fists') continue; const st = S.weapons[id]; w0[id] = st && st.owned ? `${st.lv || 1}|${st.affix || ''}` : ''; }
    const gear0 = JSON.stringify(S.gear || {}); const ab0 = v7ArmorBag().length; const xp0 = S.xp || 0; const lv0 = S.level || 1;
    let guard = 0;
    while (LOOTPOP && LOOTPOP.items && LOOTPOP.items.length && guard++ < 80) { if (!lootTake(0)) break; }
    const gearGot = [], itemGot = [];
    for (const k of ITEM_ORDER) { const d0 = (S.bag[k] || 0) - (bag0[k] || 0); if (d0 > 0 && ITEMS[k]) itemGot.push(`${ITEMS[k].name}×${d0}`); }
    const gear1 = (() => { try { return JSON.parse(gear0); } catch (e) { return {}; } })();
    for (const id in WEAPONS) {
      if (id === 'fists') continue; const st = S.weapons[id]; if (!st || !st.owned) continue;
      const cur = `${st.lv || 1}|${st.affix || ''}`; if (cur !== w0[id]) gearGot.push(`${v20WTag(id, st)}${w0[id] ? '（升级）' : '（新）'}`);
    }
    for (const sl of (typeof ARMOR_SLOTS !== 'undefined' ? ARMOR_SLOTS : ['head', 'torso', 'legs', 'backpack'])) {
      const cur = S.gear && S.gear[sl]; const was = gear1[sl] || null;
      if (cur && JSON.stringify(cur) !== JSON.stringify(was)) gearGot.push(`${v20ATag(cur)}${was ? '（替换旧护具）' : '（已装备）'}`);
    }
    const ab1 = v7ArmorBag(); const abN = Math.max(0, ab1.length - ab0);
    for (let k = 0; k < abN; k++) { const inst = ab1[ab1.length - abN + k]; if (inst && ARMOR_DEFS[inst.def]) gearGot.push(`${v20ATag(inst)}（备用护具）`); }
    const xpD = Math.round((S.xp || 0) - xp0); if (xpD > 0) itemGot.push(`经验+${xpD}`);
    const got = gearGot.concat(itemGot);
    if (got.length) {
      const left = LOOTPOP && LOOTPOP.items ? LOOTPOP.items.length : 0;
      V20.lastLoot = got.slice();
      const shown = got.length > 3 ? got.slice(0, 3).join('、') + ` 等 ${got.length} 件` : got.join('、');
      showToast('已拾取：' + shown + (left ? `（背包已满，容器里还剩 ${left} 件）` : ''), 3.0);
    }
  };
})();

// ---------- 4) 搜刮弹窗：具体装备信息 + 自适应布局 ----------
function v8PopEntryInfo(e) {
  const sc = (typeof LOOTPOP !== 'undefined' && LOOTPOP && LOOTPOP.scene) || S.sceneId;
  v20NormEntry(e, sc);
  if (e.k === '@weapon') {
    const w = WEAPONS[e.id]; const inst = e.inst || {}; const lv = clamp(Math.round(inst.lv || 1), 1, 5);
    const af = inst.affix && WEAPON_AFFIXES[inst.affix] ? WEAPON_AFFIXES[inst.affix] : null;
    const score = w.score + (lv - 1) * 3 + (af ? 4 : 0); const grids = v12WeaponGrids(e.id);
    return {
      icon: e.id, weapon: true, noCount: true, col: QUAL_COL[lv] || '#ffd66a',
      name: `${w.name} · ${QUAL[lv] || '普通'}${af ? '[' + af.name + ']' : ''}`,
      sub: af ? `词缀：${af.name}（${af.desc}）` : '词缀：无',
      fn: `${w.kind === 'gun' ? '远程武器' : '近战武器'} · 评分 ${score} · 占 ${grids} 格 · ${nf1(w.weight || 0)}kg`
    };
  }
  if (e.k === '@armor') {
    const inst = e.inst || v20RollArmorInst(e.pool); const d = ARMOR_DEFS[inst.def];
    const afKey = inst.affix || d.fixedAffix || null; const af = afKey && AFFIXES[afKey] ? AFFIXES[afKey] : null;
    const mx = durMaxOf(inst); const dur = Math.max(0, Math.round(Number(inst.dur) || 0));
    const score = d.score + (inst.affix && !d.fixedAffix ? 4 : 0);
    return {
      icon: null, gear: true, noCount: true, col: RARITY_COL[d.rarity] || '#9fc8e8',
      name: `${d.name}${af ? '[' + af.name + ']' : ''}`,
      sub: `${SLOT_NAMES[d.slot]} · ${d.rarity}${af ? ' · ' + af.name + '：' + af.desc : ''}`,
      fn: `护甲 ${d.armor} · 防咬 ${d.bite}% · 耐久 ${dur}/${mx} · 评分 ${score} · 占 ${v12ArmorGrids(inst)} 格`
    };
  }
  if (e.k === '@xp') {
    return { icon: null, xp: true, noCount: true, col: '#e8c24a', name: `经验 +${e.n}`, sub: '直接结算给幸存者', fn: '高价值容器的额外收获' };
  }
  const it = ITEMS[e.k] || { name: String(e.k || '未知物品'), color: '#9fb0bc' };
  return { icon: e.k, name: it.name, n: e.n || 1, fn: (typeof v8ItemFuncShort === 'function' ? v8ItemFuncShort(e.k) : (it.desc || '')), col: it.color };
}
// 旧版弹窗的 hover 信息函数同样补全（防止其他入口调用到旧实现）
function entryInfo(e) { return v8PopEntryInfo(e); }

function drawLootPop() {
  const pop = LOOTPOP; if (!pop) return;
  if (!Array.isArray(pop.items) || !pop.items.length) return;
  v20NormPop(pop);
  if (pop.flash > 0) pop.flash -= 1 / 60;
  const show = pop.items.slice(0, 10);
  const cols = Math.min(5, Math.max(1, show.length)), rows = Math.ceil(show.length / 5);
  const node = (world && world.nodes ? world.nodes.find(q => q.id === pop.nodeId) : null) || {};
  const cellW = 196, cellH = 104, padX = 12;
  const w = Math.min(W - 16, cols * cellW + padX * 2 + 2);
  const h = 44 + rows * cellH + 52;
  const scx = clamp(pop.sx != null ? pop.sx : (W / 2), w / 2 + 8, W - w / 2 - 8);
  const topY = pop.topY != null ? pop.topY : GY - PPM;
  const x = clamp(scx - w / 2, 8, W - w - 8);
  const y = clamp(topY - h - 14, 136, GY - h - 64);
  ctx.save();
  // 连接尖角
  ctx.fillStyle = 'rgba(10,14,19,0.94)'; ctx.beginPath(); ctx.moveTo(clamp(scx - 9, x + 12, x + w - 30), y + h - 1); ctx.lineTo(clamp(scx, x + 12, x + w - 22), y + h + 10); ctx.lineTo(clamp(scx + 9, x + 12, x + w - 12), y + h - 1); ctx.closePath(); ctx.fill();
  // 底板
  ctx.fillStyle = 'rgba(10,14,19,0.95)'; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = pop.flash > 0 ? 'rgba(255,110,90,0.9)' : 'rgba(255,214,120,0.5)'; ctx.lineWidth = pop.flash > 0 ? 2.2 : 1.6; rr(x, y, w, h, 12); ctx.stroke();
  // 标题行
  text(`搜刮 · ${node.name || '容器'}`, x + 14, y + 26, '#ffe2b0', 15, 'left', 800);
  text(`共 ${pop.items.length} 件`, x + w - 42, y + 25, '#9fb4c2', 12, 'right', 700);
  uiButton('loot_close', null, x + w - 34, y + 7, 26, 24, '×', { fs: 15, col: 'rgba(70,60,64,0.9)' });
  hot.push({ id: 'loot_close', payload: null, x: x + w - 40, y: y + 3, w: 36, h: 32 });
  const gx = x + padX, gy = y + 44;
  for (let i = 0; i < show.length; i++) {
    const e = show[i]; const inf = v8PopEntryInfo(e);
    const c = i % 5, r = Math.floor(i / 5);
    const cx = gx + c * cellW, cy = gy + r * cellH;
    const hov = mouse.x >= cx + 2 && mouse.x <= cx + cellW - 2 && mouse.y >= cy + 2 && mouse.y <= cy + cellH - 2;
    ctx.fillStyle = hov ? 'rgba(255,214,120,0.14)' : 'rgba(255,255,255,0.045)'; rr(cx + 2, cy + 2, cellW - 6, cellH - 5, 9); ctx.fill();
    ctx.strokeStyle = hov ? 'rgba(255,214,120,0.85)' : 'rgba(150,170,190,0.18)'; ctx.lineWidth = hov ? 1.6 : 1; rr(cx + 2, cy + 2, cellW - 6, cellH - 5, 9); ctx.stroke();
    // 图标
    if (inf.weapon) drawWeaponIcon(e.id, cx + 30, cy + 31, 44);
    else if (inf.gear) drawGearIcon(e.inst.def, cx + 9, cy + 10, 42);
    else if (inf.xp) { ctx.fillStyle = 'rgba(232,194,74,0.2)'; rr(cx + 10, cy + 12, 40, 36, 6); ctx.fill(); text('经验', cx + 30, cy + 35, '#e8c24a', 13, 'center', 800); }
    else drawItemIcon(e.k, cx + 30, cy + 30, 40);
    // 名称（完整显示，过长自动缩放）
    const nameW = cellW - (inf.noCount ? 76 : 84);
    v19TextFit(inf.name, cx + 58, cy + 24, nameW, inf.col || '#ffe2b0', 13.5, 800, 'left', 9.2);
    if (!inf.noCount) text(`×${inf.n}`, cx + cellW - 10, cy + 24, '#ffd66a', 12.5, 'right', 800);
    // 副标题（品级/词缀/部位/稀有度）
    if (inf.sub) v19TextFit(inf.sub, cx + 58, cy + 41, cellW - 68, 'rgba(160,180,198,0.95)', 10.2, 600, 'left', 8);
    // 功能 / 属性（1~2 行）
    const fl = v8Wrap(inf.fn || '', cellW - 22, 10.5, 600).slice(0, 2);
    for (let k = 0; k < fl.length; k++) text(fl[k], cx + 10, cy + 62 + k * 15, k === 0 ? 'rgba(186,204,220,0.96)' : 'rgba(158,176,192,0.9)', 10.5, 'left', 600);
    hot.push({ id: 'loot_take', payload: String(i), x: cx, y: cy, w: cellW, h: cellH });
  }
  // 底部提示 + 一键拾取
  const msg = pop.msg && pop.msg.t > 0 ? pop.msg : null;
  if (msg) msg.t -= 1 / 60;
  const hint = msg ? msg.text : '点击图标逐件拾取 · 按 F 一键拾取全部（装备已在容器里掷好：所见即所得）';
  v19TextFit(hint, x + 14, y + h - 21, w - 168, msg ? (msg.bad ? '#ffb09a' : '#ffe2a8') : 'rgba(150,168,182,0.85)', 12, 600, 'left', 9);
  uiButton('loot_all', null, x + w - 152, y + h - 40, 138, 28, '全部拾取 [F]', { fs: 13, col: 'rgba(90,150,110,0.94)' });
  ctx.restore();
}

// ---------- 5) 仓库（储物箱）面板：装备存取模式 ----------
function v20GearStashDraw(lx, ly, cw, lh, bk) {
  // 左：储物箱内装备
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(lx, ly, cw, lh, 10); ctx.fill();
  text(`储物箱 · 装备  ${v20StashWeaponIds().length + S.stashA.length} 件（占 ${v20StashWeaponGrids() + v20StashArmorGrids()} 格）`, lx + 10, ly + 18, '#ffe2b0', 12.5, 'left', 800);
  const rows = Math.max(3, Math.floor((lh - 40) / 34));
  const sw = v20StashWeaponIds(); const sa = S.stashA.filter(i => i && ARMOR_DEFS[i.def]);
  let ri = 0;
  if (!sw.length && !sa.length) text('储物箱里没有武器或护具 —— 从右侧「背包·装备」点「存入」', lx + cw / 2, ly + 56, '#6f8090', 12, 'center', 600);
  for (const id of sw) {
    if (ri >= rows) break; const y = ly + 32 + ri * 34; const rec = S.stashW[id]; const w = WEAPONS[id]; if (!w || !rec) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(lx + 6, y, cw - 12, 30, 7); ctx.fill();
    ctx.save(); ctx.translate(lx + 22, y + 15); ctx.scale(0.42, 0.42); drawWeaponIcon(id, 0, 0, 60); ctx.restore();
    const lv = rec.lv || 1; const af = rec.affix && WEAPON_AFFIXES[rec.affix] ? '·' + WEAPON_AFFIXES[rec.affix].name : '';
    v19TextFit(`${w.name} · ${QUAL[lv] || ''}${af}`, lx + 42, y + 13, cw - 112, QUAL_COL[lv] || '#e8eef2', 11.8, 800, 'left', 9.2);
    v19TextFit(`${w.kind === 'gun' ? '远程' : '近战'} · 耐久 ${nf1(rec.dur || 0)} · ${v12WeaponGrids(id)} 格`, lx + 42, y + 25, cw - 112, '#9fb4c2', 9.6, 600, 'left', 8.2);
    v5Btn('v20_sw_out', id, lx + cw - 66, y + 3, 56, 24, '取出', 'ok', false, 11);
    ri++;
  }
  for (let i = 0; i < sa.length && ri < rows; i++) {
    const idx = S.stashA.indexOf(sa[i]); const inst = sa[i]; const d = ARMOR_DEFS[inst.def]; const y = ly + 32 + ri * 34;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(lx + 6, y, cw - 12, 30, 7); ctx.fill();
    ctx.save(); ctx.translate(lx + 22, y + 15); ctx.scale(0.44, 0.44); drawGearIcon(inst.def, 0, 0, 36); ctx.restore();
    const afKey = affixOf(inst); const af = afKey && AFFIXES[afKey] && affixOf(inst) !== d.fixedAffix ? '[' + AFFIXES[afKey].name + ']' : '';
    v19TextFit(`${d.name}${af}`, lx + 42, y + 13, cw - 112, RARITY_COL[d.rarity] || '#e8eef2', 11.8, 800, 'left', 9.2);
    v19TextFit(`${SLOT_NAMES[d.slot]} · 护甲 ${d.armor} · 防咬 ${d.bite}% · 耐久 ${nf1(inst.dur || 0)}/${nf1(durMaxOf(inst))}`, lx + 42, y + 25, cw - 112, '#9fb4c2', 9.6, 600, 'left', 8.2);
    v5Btn('v20_sa_out', String(idx), lx + cw - 66, y + 3, 56, 24, '取出', 'ok', false, 11);
    ri++;
  }
  if (ri >= rows && sw.length + sa.length > rows) text(`… 还有 ${sw.length + sa.length - rows} 件未显示`, lx + cw / 2, ly + lh - 6, '#8fa3b4', 10.5, 'center', 600);
  // 中：背包（随身）装备
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bk, ly, cw, lh, 10); ctx.fill();
  const owned = v12Carried();
  text(`背包 · 装备  武器 ${owned.length} 把 · 备用护具 ${v7ArmorBag().length} 件`, bk + 10, ly + 18, '#ffe2b0', 12.5, 'left', 800);
  let r2 = 0;
  if (!owned.length && !v7ArmorBag().length) text('背包里没有可存入的装备', bk + cw / 2, ly + 56, '#6f8090', 12, 'center', 600);
  for (const id of owned) {
    if (r2 >= rows) break; const y = ly + 32 + r2 * 34; const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) continue;
    const cur = S.weaponId === id;
    ctx.fillStyle = cur ? 'rgba(210,164,70,0.16)' : 'rgba(255,255,255,0.04)'; rr(bk + 6, y, cw - 12, 30, 7); ctx.fill();
    ctx.save(); ctx.translate(bk + 22, y + 15); ctx.scale(0.42, 0.42); drawWeaponIcon(id, 0, 0, 60); ctx.restore();
    const lv = st.lv || 1; const af = st.affix && WEAPON_AFFIXES[st.affix] ? '·' + WEAPON_AFFIXES[st.affix].name : '';
    v19TextFit(`${w.name} · ${QUAL[lv] || ''}${af}${cur ? '（使用中）' : ''}`, bk + 42, y + 13, cw - 112, cur ? '#ffd66a' : (QUAL_COL[lv] || '#e8eef2'), 11.8, 800, 'left', 9.2);
    v19TextFit(`${w.kind === 'gun' ? '远程' : '近战'} · 耐久 ${nf1(st.dur || 0)}/${nf1(wDurMax(id))} · ${v12WeaponGrids(id)} 格`, bk + 42, y + 25, cw - 112, '#9fb4c2', 9.6, 600, 'left', 8.2);
    v5Btn('v20_sw_in', id, bk + cw - 66, y + 3, 56, 24, '存入', 'blue', false, 11);
    r2++;
  }
  const ab = v7ArmorBag();
  for (let i = 0; i < ab.length && r2 < rows; i++) {
    const inst = ab[i]; const d = ARMOR_DEFS[inst.def]; if (!d) continue; const y = ly + 32 + r2 * 34;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bk + 6, y, cw - 12, 30, 7); ctx.fill();
    ctx.save(); ctx.translate(bk + 22, y + 15); ctx.scale(0.44, 0.44); drawGearIcon(inst.def, 0, 0, 36); ctx.restore();
    const afKey = affixOf(inst); const af = afKey && AFFIXES[afKey] && affixOf(inst) !== d.fixedAffix ? '[' + AFFIXES[afKey].name + ']' : '';
    v19TextFit(`${d.name}${af}`, bk + 42, y + 13, cw - 112, RARITY_COL[d.rarity] || '#e8eef2', 11.8, 800, 'left', 9.2);
    v19TextFit(`${SLOT_NAMES[d.slot]} · 护甲 ${d.armor} · 防咬 ${d.bite}% · 耐久 ${nf1(inst.dur || 0)}/${nf1(durMaxOf(inst))}`, bk + 42, y + 25, cw - 112, '#9fb4c2', 9.6, 600, 'left', 8.2);
    v5Btn('v20_sa_in', String(i), bk + cw - 66, y + 3, 56, 24, '存入', 'blue', false, 11);
    r2++;
  }
  if (r2 >= rows && owned.length + ab.length > rows) text(`… 还有 ${owned.length + ab.length - rows} 件未显示`, bk + cw / 2, ly + lh - 6, '#8fa3b4', 10.5, 'center', 600);
}
function drawV7StashPanel(bx, by, bw, bh) {
  const dw = 286; const colGap = 10; const cw = Math.floor((bw - dw - colGap * 2) / 2);
  const lx = bx, mxx = bx + cw + colGap, dx = bx + bw - dw;
  const cat = S.safeCat || 'all'; const cdef = V7_CATS.find(c => c.id === cat) || V7_CATS[0];
  let cx0 = bx;
  for (const c of V7_CATS) { const w2 = Math.max(52, 24 + c.name.length * 11); uiButton('v7cat', c.id, cx0, by, w2, 26, c.name, { active: !V20.gearMode && cat === c.id, fs: 11, col: (!V20.gearMode && cat === c.id) ? undefined : 'rgba(42,56,70,0.88)' }); cx0 += w2 + 4; }
  v5Btn('v7_tidy', 'stash', dx - 180, by, 82, 26, '整理储物箱', 'blue', false, 11.5);
  v5Btn('v20_stashmode', null, dx - 92, by, 88, 26, V20.gearMode ? '返回物品存取' : '装备存取', V20.gearMode ? 'gold' : 'blue', false, 11);
  const ly = by + 34, lh = bh - 60;
  if (V20.gearMode) {
    v20GearStashDraw(lx, ly, cw, lh, mxx);
    bar(lx, by + bh - 22, cw, 6, stashUsed() / Math.max(1, stashCap()), '#d0a850');
    bar(mxx, by + bh - 22, cw, 6, bagWeight() / Math.max(1, carryCap()), bagWeight() / Math.max(1, carryCap()) > 0.85 ? '#ff9a5a' : '#7fc8a8');
    v19TextFit('装备存取：武器/护具存入储物箱同样占箱格；取出需背包有足够空格；使用中的武器存入后自动切回徒手；已穿戴护具请先在整备页卸下再存', bx + 2, by + bh - 5, bw - dw - 8, '#6f8090', 10.2, 600, 'left', 8.6);
  } else {
    // 左：储物箱
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(lx, ly, cw, lh, 10); ctx.fill();
    text(`储物箱 ${stashUsed()}/${stashCap()}`, lx + 10, ly + 18, '#ffe2b0', 12.5, 'left', 800);
    v5Btn('v12_deposit', 'mat', lx + 92, ly + 5, 100, 23, '一键存入材料', 'blue', false, 10.2);
    uiButton('v12_dep_ammo', null, lx + 196, ly + 5, 56, 23, '+弹药', { active: V12.depAmmo, fs: 10.2 });
    uiButton('v12_dep_all', null, lx + 256, ly + 5, 60, 23, '全非装备', { active: V12.depAll, fs: 9.8 });
    const sk = Object.keys(S.stash).filter(k => (S.stash[k] || 0) > 0 && ITEMS[k] && cdef.match(k));
    sk.sort((a, b) => (ITEM_ORDER.indexOf(a) + 1 || 99) - (ITEM_ORDER.indexOf(b) + 1 || 99));
    const rows = Math.floor((lh - 34 - 30) / 35); const sshow = sk.slice(0, rows);
    if (!sk.length) text((v20StashWeaponGrids() + v20StashArmorGrids()) > 0 ? '储物箱里存着装备（文字物品为空）—— 点右上「装备存取」查看' : '储物箱空着 —— 把暂时用不上的物资存进来', lx + cw / 2, ly + 60, '#6f8090', 12, 'center', 600);
    sshow.forEach((k, i) => v7ItemRow('stash', k, lx + 6, ly + 30 + i * 35, cw - 12, 32));
    if (sk.length > rows) text(`… 还有 ${sk.length - rows} 种`, lx + cw / 2, ly + lh - 6, '#8fa3b4', 11, 'center', 600);
    // 中：背包
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(mxx, ly, cw, lh, 10); ctx.fill();
    text(`背包  ${bagUsed()}/${bagCap()} 格 · ${nf1(bagWeight())}/${nf1(carryCap())} kg`, mxx + 10, ly + 18, '#ffe2b0', 13, 'left', 800);
    text(`武器 ${v12Carried().length} 把 / 护具 ${v12AllArmorInsts().length} 件也占格`, mxx + cw - 8, ly + 18, '#7f93a4', 10, 'right', 600);
    const bk = Object.keys(S.bag).filter(k => (S.bag[k] || 0) > 0 && ITEMS[k] && cdef.match(k));
    bk.sort((a, b) => (ITEM_ORDER.indexOf(a) + 1 || 99) - (ITEM_ORDER.indexOf(b) + 1 || 99));
    const bshow = bk.slice(0, rows);
    if (!bk.length) text('背包里没有可操作的物品', mxx + cw / 2, ly + 60, '#6f8090', 12.5, 'center', 600);
    bshow.forEach((k, i) => v7ItemRow('bag', k, mxx + 6, ly + 30 + i * 35, cw - 12, 32));
    if (bk.length > rows) text(`… 还有 ${bk.length - rows} 种`, mxx + cw / 2, ly + lh - 6, '#8fa3b4', 11, 'center', 600);
    bar(lx, by + bh - 22, cw, 6, stashUsed() / Math.max(1, stashCap()), '#d0a850');
    bar(mxx, by + bh - 22, cw, 6, bagWeight() / Math.max(1, carryCap()), bagWeight() / Math.max(1, carryCap()) > 0.85 ? '#ff9a5a' : '#7fc8a8');
    v19TextFit('一键存入材料 → 储物箱（任务道具/书籍纸张/医疗食物/工具/图纸与当前装备默认保留）· 武器/护具请点右上「装备存取」 · 任务道具不占背包格', bx + 2, by + bh - 5, bw - dw - 8, '#6f8090', 10.2, 600, 'left', 8.6);
  }
  v7ItemDetail(dx, by, dw, bh, (S.invSrc === 'stash' ? 'stash' : 'bag'), true);
}

// ---------- 6) 导出 ----------
try {
  Object.assign(window.__UC, {
    V20, v8PopEntryInfo, entryInfo, drawLootPop, lootTake, lootTakeAll, bagUsed, stashUsed, drawV7StashPanel, v18OnAction,
    v20StashWeaponIn, v20StashWeaponOut, v20StashArmorIn, v20StashArmorOut, v20OnAction, v20NormEntry, v20NormPop, v20RollArmorInst, v20RollWeaponInst, v20NoGrid
  });
} catch (e) {}