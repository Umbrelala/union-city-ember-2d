// =====================================================================================
//  v17 增量层 A（p21a）：规则层
//   1) 工坊全共享池：改装 installMod / 设施升级 upgradeFac / facUpgradeInfo 都改为「背包 + 安全屋储物箱」共享池口径
//   2) 非临危医疗确认：v7UseSel 中医疗道具未到临危（生命 <45% / 流血且 <75% / 感染 ≥50）→ 弹确认框，点「确认使用」才用
//   3) 枪械优化：专属后缀（精准 / 空尖 / 扩容 / 速装 / 消焰）· 卡壳率大幅下调 · 散布收紧 · 瞄准软吸附 · 子弹命中宽容 ·
//      技能缩短装填（步枪 / 霰弹枪 / 冲锋枪 / 弩 Lv.3+ · 手枪 Lv.10）
// =====================================================================================
const V17 = { medAsk: null, medOk: null, cookPage: 0, lastCraftGun: null, aimAssist: 0 };

// ------------------------------ 1) 枪械专属后缀 ------------------------------
const V17_GUN_AFFIX_KEYS = ['precise', 'hollow', 'bigmag', 'quick', 'hush'];
Object.assign(WEAPON_AFFIXES, {
  precise: { name: '精准', desc: '枪械散布 −22%' },
  hollow:  { name: '空尖', desc: '枪械伤害 +14%' },
  bigmag:  { name: '扩容', desc: '弹匣容量 +35%' },
  quick:   { name: '速装', desc: '装填时间 −20% · 后坐力 −10%' },
  hush:    { name: '消焰', desc: '枪声噪音 −25%' }
});
function v17IsGun(id) { const w = WEAPONS[id]; return !!w && w.kind === 'gun'; }
function v17Affix(id) { const st = S.weapons[id]; return st ? st.affix : null; }

// ------------------------------ 2) 工坊全共享池：设施升级 / 改装 ------------------------------
// 设施升级：材料口径与制作一致（安全屋内 材料/食物 = 背包 + 储物箱共享池）
function facUpgradeInfo(key) {
  const lv = facLv(key); const cost = FAC_COST[key][lv]; const req = FAC_REQ[key][lv];
  const out = { lv, max: lv >= FAC_MAX, cost: cost || null, req: req || null, miss: {}, ok: true, reasons: [] };
  if (out.max) { out.ok = false; out.reasons.push('已满级'); return out; }
  for (const k in cost) { const need = cost[k] - (typeof v19Avail === 'function' ? v19Avail(k) : (S.bag[k] || 0)); if (need > 0) out.miss[k] = need; }
  if (req) for (const sk in req) { if (skillLv(sk) < req[sk]) { const sd = SKILLS.find(x => x.id === sk); out.reasons.push(`${sd ? sd.name : sk} 需 Lv.${req[sk]}（当前 Lv.${skillLv(sk)}）`); } }
  if (Object.keys(out.miss).length) out.reasons.push('材料不足（背包+储物箱共享）：' + Object.keys(out.miss).map(k => `${ITEMS[k].name}×${out.miss[k]}`).join('、'));
  out.ok = out.reasons.length === 0;
  return out;
}
function upgradeFac(key) {
  if (S.sceneId !== 'safehouse') { Sfx.deny(); showToast('设施升级只能在安全屋进行', 1.8); return; }
  const info = facUpgradeInfo(key); if (!info.ok) { Sfx.deny(); showToast('无法升级：' + info.reasons.join('；'), 2.4); return; }
  // 共享池扣除：背包优先，不足部分扣安全屋储物箱
  for (const k in info.cost) if (info.cost[k] > 0) { if (typeof v19Take === 'function') v19Take(k, info.cost[k]); else takeItem(k, info.cost[k]); }
  S.fac[key] = info.lv + 1; Sfx.craft(); saveGame();
  showToast(`设施升级：${FAC_DEFS[key].name} Lv.${info.lv} → Lv.${info.lv + 1} · ${facEffectText(key, info.lv + 1)}`, 3.0);
}
// 武器改装：零件 / 消音器零件 同样走共享池（背包优先，不足扣储物箱）
function installMod(wid, m) {
  const w = WEAPONS[wid], st = S.weapons[wid], md = MODS[m]; if (!w || !st || !st.owned || st.mods[m] || !(w.mods || []).includes(m) || !md) return;
  if (benchLv() < 2) { Sfx.deny(); showToast('改装需要 工作台 Lv.2（回安全屋升级工作台）', 1.8); return; }
  if (skillLv('craft') < md.craft) { Sfx.deny(); showToast(`需要 制作/维修 Lv.${md.craft}（当前 Lv.${skillLv('craft')}）`, 1.8); return; }
  const haveParts = (typeof v19Avail === 'function') ? v19Avail('parts') : (S.bag.parts || 0);
  if (haveParts < (md.parts || 0)) { Sfx.deny(); showToast(`零件不足（需要 ${md.parts}，背包+储物箱共 ${haveParts}）`, 1.8); return; }
  const haveNeed = md.need ? ((typeof v19Avail === 'function') ? v19Avail(md.need) : (S.bag[md.need] || 0)) : 1;
  if (md.need && haveNeed < 1) { Sfx.deny(); showToast(`缺少「${ITEMS[md.need].name}」×1（在工作台 Lv.3 制作）`, 2.0); return; }
  if (md.parts > 0) { if (typeof v19Take === 'function') v19Take('parts', md.parts); else takeItem('parts', md.parts); }
  if (md.need) { if (typeof v19Take === 'function') v19Take(md.need, 1); else takeItem(md.need, 1); }
  st.mods[m] = true; if (m === 'extmag') st.mag = Math.min(st.mag, magSize(wid)); Sfx.craft(); saveGame();
  showToast(`改装完成：${w.name} 装上「${md.name}」` + (typeof v19AtSafe === 'function' && v19AtSafe() ? '（材料取自 背包 + 储物箱 共享池）' : ''), 1.9);
}

// ------------------------------ 3) 非临危医疗道具：点击确认后才使用 ------------------------------
function v17MedUrgent(id) {
  const mh = maxHp();
  if (S.hp < mh * 0.45) return true;                      // 临危：直接使用
  if (S.bleed > 0 && S.hp < mh * 0.75) return true;       // 流血且生命偏低：直接使用
  if (S.infection >= 50) return true;                     // 感染偏高：直接使用
  return false;
}
// 真正执行「使用物品」（原 v7UseSel 的后半段抽取）
function v17UseNow(id, src) {
  const it = ITEMS[id];
  if (!it) return false;
  if (src === 'stash' && typeof v14UseFromStash === 'function' && it.kind === 'food' && S.sceneId === 'safehouse' && (S.stash[id] || 0) > 0) { v14UseFromStash(id); }
  else if (src === 'stash') {
    if (bagCanTake(id, 1) < 1) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格），先腾出空间`, 1.9); return false; }
    takeFromStash(id, 1); addItem(id, 1);
  }
  S.panel = null; mouse.down = false; S.dropAsk = null; V17.medAsk = null;
  const ok = startUse(id);
  if (!ok) { Sfx.deny(); showToast('无法使用该物品', 1.4); }
  return ok;
}
// 覆盖 v7UseSel：医疗道具（kind==='med'）不再「非临危直接拒绝」，改为弹出确认卡片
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
  // v17：医疗道具 + 未到临危 → 弹确认卡片（点「确认使用」后才真正使用；临危直接使用）
  if (kind === 'med' && !v17MedUrgent(id)) {
    V17.medAsk = { id, src, name: it.name, hp: Math.round(S.hp), mh: Math.round(mh) };
    if (Sfx.click) Sfx.click();
    return true;
  }
  return v17UseNow(id, src);
}
function v17PostRender() {
  if (!V17.medAsk) return;
  if (!S.panel || S.phase !== 'playing') { V17.medAsk = null; return; }
  const a = V17.medAsk; const w = 580, h = 176, x = W / 2 - w / 2, y = H / 2 - h / 2 - 26;
  hot.push({ id: 'v17_noop', payload: null, x: 0, y: 0, w: W, h: H, disabled: false });
  ctx.fillStyle = 'rgba(2,4,8,0.58)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(14,19,27,0.985)'; rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(240,193,90,0.72)'; ctx.lineWidth = 1.6; rr(x + 0.8, y + 0.8, w - 1.6, h - 1.6, 14); ctx.stroke();
  drawItemIcon(a.id, x + 46, y + 44, 46);
  text(`确认使用「${a.name}」？`, x + 82, y + 34, '#ffe2b0', 17.5, 'left', 800);
  v19TextFit(`当前生命 ${a.hp}/${a.mh} · 未到临危线（生命 < 45%）—— 需要你确认后才会开始使用`, x + 82, y + 57, w - 104, 'rgba(186,202,216,0.94)', 12.2, 500, 'left', 10.5);
  text(`生命 ${a.hp}/${a.mh} · 流血 ${Math.round(S.bleed || 0)} · 感染 ${Math.round(S.infection || 0)} · 疼痛 ${Math.round(S.pain || 0)}`, x + 24, y + 96, 'rgba(150,170,186,0.95)', 12.5, 'left', 500);
  const bw = 200, bh = 44, by = y + h - bh - 16;
  v5Btn('v17_med_ok', null, x + w - bw * 2 - 34, by, bw, bh, '确认使用', 'ok', false, 15.5);
  v5Btn('v17_med_cancel', null, x + w - bw - 18, by, bw, bh, '取消', 'ghost', false, 15);
}

// ------------------------------ 4) 武器数值：枪械后缀 + 技能缩短装填 + 卡壳下调 ------------------------------
function spreadOf(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return 0.05; const sks = v13WSkill(id); const sk = skillLv(sks);
  let sp = w.spread || 0.05; if (st.mods && st.mods.sight) sp *= 0.7; if (st.mods && st.mods.stock) sp *= 0.8; if (st.affix === 'steady') sp *= 0.82;
  if (st.affix === 'precise') sp *= 0.78;
  if (w.kind === 'gun') sp *= 0.88;                       // v17：枪械整体散布收紧 12%（更易命中）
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
  if (sks === 'pistol' && pl >= 3) t *= 0.80;                                   // 快速换弹 −20%
  if (sks === 'pistol' && pl >= 10) t *= 0.90;                                  // v17：快速连射 附带换弹 −10%
  if (sks === 'rifle' && pl >= 3) t *= 0.85;                                    // v17：步枪熟练 Lv.3 快速装填 −15%
  if (sks === 'shotgun' && pl >= 3) t *= 0.80;                                  // v17：霰弹枪熟练 Lv.3 速装填 −20%
  if (sks === 'smg' && pl >= 3) t *= 0.85;                                      // v17：冲锋枪 Lv.3 换弹 −15%
  if (sks === 'smg' && pl >= 10) t *= 0.80;                                     // v17：冲锋枪 Lv.10 再 −20%
  if (sks === 'heavy' && id === 'crossbow') { if (pl >= 3) t *= 0.85; if (pl >= 10) t *= 0.75; }   // v17：弩 Lv.3 −15% · Lv.10 再 −25%
  if (st.affix === 'quick') t *= 0.80;                                           // 枪械后缀「速装」−20%
  return Math.max(0.25, t);
}
function recoilOf(id) {
  const w = WEAPONS[id]; if (!w) return 0.1; const st = S.weapons[id];
  let r = (w.recoil || 0.1) * (st && st.mods && st.mods.stock ? 0.65 : 1); const sks = v13WSkill(id);
  if (sks === 'rifle' && skillLv('rifle') >= 3) r *= 0.75;
  if (st && st.affix === 'quick') r *= 0.90;
  r *= Math.max(0.6, 1 - 0.02 * ((S.attrs && S.attrs.str) || 0));
  return r;
}
function jamChanceOf(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return 0; const sks = v13WSkill(id);
  const wear = clamp(1 - st.dur / wDurMax(id), 0, 1);
  // v17：整体卡壳率下调约 68%，只有耐久很低时才明显上升（满耐久几乎不卡）
  let p = (w.jamBase || 0.02) * 0.32 * (1 + wear * wear * 2.4) * (1 - skillLv(sks) * 0.06);
  p *= Math.max(0.5, 1 - 0.015 * ((S.attrs && S.attrs.luk) || 0));
  if (sks === 'pistol' && skillLv('pistol') >= 6) p *= 0.25;
  if (sks === 'smg' && skillLv('smg') >= 10) p *= 0.35;
  return Math.max(0.0002, Math.min(0.02, p));
}
function fireRateOf(id) {
  const w = WEAPONS[id], st = S.weapons[id]; let r = (w ? w.rate : 0.5) * (st && st.affix === 'rapid' ? 0.88 : 1);
  if (v13WSkill(id) === 'pistol' && skillLv('pistol') >= 10 && w && !w.auto) r *= 0.86;
  return r;
}
function magSize(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w) return 0;
  return Math.round(w.mag * (st && st.mods && st.mods.extmag ? 1.4 : 1) * (st && st.affix === 'bigmag' ? 1.35 : 1)) + (typeof v5MagBonus === 'function' ? v5MagBonus() : 0);
}
function noiseOf(id) {
  const w = WEAPONS[id]; const st = S.weapons[id]; let n = w.noise;
  if (st && st.mods && st.mods.suppressor) n *= 0.45;
  if (st && st.affix === 'quiet') n *= 0.82;
  if (st && st.affix === 'hush') n *= 0.75;
  n *= (1 - gearStats().noise);
  if (S.sceneId !== 'safehouse') n *= 1 + 0.07 * (SCENES[S.sceneId].danger - 1);
  return Math.max(1.5, n);
}

// 武器获得：枪械改为从枪械专属后缀池抽取（大概率带后缀），其余沿用原逻辑
function grantWeapon(id, tierBonus) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!w || !st) return null;
  if (!st.owned) { const need = v12WeaponGrids(id); if (v12BagFree() < need) { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）：${w.name} 需要 ${need} 格，先腾出空间或丢弃物品`, 2.4); return null; } }
  const inst = rollWeaponInstance(tierBonus);
  if (w.kind === 'gun') {
    if (inst.affix) inst.affix = pick(V17_GUN_AFFIX_KEYS);
    else if (Math.random() < 0.45) inst.affix = pick(V17_GUN_AFFIX_KEYS);
  }
  const mx = Math.round((w.kind === 'melee' ? (w.durMax || 0) : 100) * (inst.affix === 'tough' ? 1.25 : 1));
  const newScore = w.score + (inst.lv - 1) * 3 + (inst.affix ? 4 : 0);
  const suf = inst.affix && WEAPON_AFFIXES[inst.affix] ? '·' + WEAPON_AFFIXES[inst.affix].name : '';
  if (!st.owned) {
    st.owned = true; st.lv = inst.lv; st.affix = inst.affix; st.dur = mx; st.mag = 0; st.jammed = false;
    return `新武器「${w.name}·${QUAL[inst.lv]}${suf}」（评分 ${newScore} · 占 ${v12WeaponGrids(id)} 格 · ${nf1(v12WeaponWeight(id))}kg）`;
  }
  const curScore = w.score + (st.lv - 1) * 3 + (st.affix ? 4 : 0);
  if (newScore > curScore) {
    const old = `${QUAL[st.lv]}${st.affix && WEAPON_AFFIXES[st.affix] ? '·' + WEAPON_AFFIXES[st.affix].name : ''}`;
    st.lv = inst.lv; st.affix = inst.affix; st.dur = mx; st.jammed = false;
    return `升级武器「${w.name}·${QUAL[inst.lv]}${suf}」（原${old}，评分 ${newScore}）`;
  }
  const p = randInt(2, 4); addItem('parts', p);
  return `${w.name}·${QUAL[inst.lv]} 不如手上的（评分 ${newScore}/${curScore}），拆解为 零件×${p}`;
}
function applyCraftOutput(r) {
  const out = r.out || r.id;
  if (out.startsWith('armor:')) { const def = out.slice(6); const d = ARMOR_DEFS[def]; if (!d) return ''; return equipArmorInst({ def, dur: d.durMax, affix: null }); }
  if (out.startsWith('weapon:')) { return grantWeapon(out.slice(7), 0.45) || ''; }
  if (out === 'PACK_EXT') { S.packExt = Math.min(r.maxCount || 3, (S.packExt || 0) + 1); return `背包扩容 +4 格（当前 ${bagCap()} 格）`; }
  const got = addItem(out, r.cnt || 1); return got > 0 ? `${ITEMS[out].name} ×${got}` : null;
}
// 制作判定包装：武器类成品也检查背包空格（避免扣了材料却因格子不足拿不到武器）
(function () {
  const base = craftInfo;
  craftInfo = function (r) {
    const out = base(r);
    try {
      if (r && typeof r.out === 'string' && r.out.startsWith('weapon:') && out.ok) {
        const wid = r.out.slice(7); const need = v12WeaponGrids(wid); const st = S.weapons[wid];
        const free = v12BagFree() + (st && st.owned ? v12WeaponGrids(wid) : 0);
        if (need > 0 && free < need) {
          out.ok = false; out.bagOk = false; out.block = 'bag';
          out.bagWhy = { ok: false, kind: 'grid', needGrid: need, txt: `需要 ${need} 格空闲（当前仅 ${v12BagFree()} 格）` };
          out.reasons.push('背包空间不足：' + out.bagWhy.txt);
        }
      }
    } catch (e) { }
    return out;
  };
})();

// 技能描述：补上 v17 的「缩短装填」说明
(function () {
  const upd = (id, txt) => { const s = SKILLS.find(x => x.id === id); if (s && txt) s.desc = txt; };
  upd('pistol', '手枪/左轮/冲锋枪：伤害 +8%/级，散布/故障/装填时间下降；Lv.3 快速换弹 −20%，Lv.10 快速连射并再减装填 10%');
  upd('rifle', '步枪/弩：伤害 +10%/级，散布/故障率下降；Lv.3 后坐力 −25% 且装填 −15%');
  upd('shotgun', '霰弹枪：伤害 +10%/级，散布收拢；Lv.3 速装填 装填时间 −20%');
  if (typeof V13_MS !== 'undefined' && V13_MS) {
    const mset = (id, lv, name, desc) => { if (V13_MS[id] && V13_MS[id][lv]) { V13_MS[id][lv][0] = name; V13_MS[id][lv][1] = desc; } };
    mset('rifle', 3, '后坐力降低·速装', '后坐力 −25.0%，装填时间 −15.0%');
    mset('shotgun', 3, '近距击退·速装', '4.0m 内命中击退 +35.0%，装填时间 −20.0%');
    mset('smg', 3, '射速控制·换弹', '散布 −15.0%，装填时间 −15.0%');
    mset('smg', 10, '可靠供弹', '故障率 −65.0%，装填时间再 −20.0%');
    mset('heavy', 10, '蓄势待发', '大锤挥砍距离 +0.3m；弩装填再 −25.0%（Lv.3 起弩装填 −15%）');
    mset('pistol', 10, '快速连射', '半自动手枪射击间隔 −14.0%，装填时间再 −10.0%');
  }
})();
function v13SkillEff(id, lv) {
  lv = lv || 0; const p = (v) => nf1(v) + '%';
  switch (id) {
    case 'melee': return `近战伤害 +${p(lv * 12)} · 耐久消耗 −${p(Math.min(35, lv * 3.5))} · 击退 ${lv >= 3 ? '+15.0%' : '+0.0%'}`;
    case 'pistol': return `伤害 +${p(lv * 8)} · 散布 −${p(lv * 5)} · 换弹 −${p(Math.min(30, lv * 3) + (lv >= 3 ? 20 : 0) + (lv >= 10 ? 10 : 0))}`;
    case 'rifle': return `伤害 +${p(lv * 10)} · 散布 −${p(lv * 5)} · 换弹 −${p(Math.min(30, lv * 3) + (lv >= 3 ? 15 : 0))}`;
    case 'shotgun': return `伤害 +${p(lv * 10)} · 散布 −${p(lv * 4)} · 换弹 −${p(Math.min(30, lv * 3) + (lv >= 3 ? 20 : 0))} · 硬直 ${lv >= 10 ? '+0.35s' : '+0.0s'}`;
    case 'smg': return `伤害 +${p(lv * 7)} · 散布 −${p(lv * 5)} · 故障 −${p(lv * 6)} · 换弹 −${p(Math.min(30, lv * 3) + (lv >= 3 ? 15 : 0) + (lv >= 10 ? 20 : 0))}`;
    case 'heavy': return `大锤 / 弩 伤害 +${p(lv * 6 + (lv >= 3 ? 12 : 0))} · 弩装填 −${p(lv * 2.5 + (lv >= 3 ? 15 : 0) + (lv >= 10 ? 25 : 0))}`;
    case 'lockpick': return `开锁判定 +${Math.floor(lv / 2) + (lv >= 10 ? 1 : 0)} · 绿区 +${p(lv * 1.5)} · 卡锁 −${p(lv * 4 + (lv >= 6 ? 60 : 0))}`;
    case 'stealth': return `噪音 −${p(lv * 5 + (lv >= 6 ? 20 : 0))} · 背刺 +${p(lv * 6 + (lv >= 3 ? 25 : 0) + (lv >= 10 ? 60 : 0))} · 被发现 −${p(lv * 4)}`;
    case 'medical': return `读条 −${p(lv * 4 + (lv >= 3 ? 20 : 0))} · 治疗 +${p(lv * 3)} · 抗感染 +${p(lv * 3 + (lv >= 6 ? 15 : 0))}`;
    case 'craft': return `成功率 +${p(lv * 3)} · 维修省料 −${p(lv * 3 + (lv >= 3 ? 10 : 0) + (lv >= 10 ? 20 : 0))}`;
    case 'survival': return `饱腹 −${p(lv * 6 + (lv >= 6 ? 10 : 0))} · 搜刮发现 +${p(lv * 4 + (lv >= 3 ? 8 : 0))} · 威胁 −${p(lv * 3 + (lv >= 6 ? 6 : 0))}`;
    case 'trade': return `任务经验 +${p(lv * 4 + (lv >= 6 ? 10 : 0))} · 声望 +${lv >= 6 ? 1 : 0} · 折扣 −${p(lv * 2 + (lv >= 3 ? 6 : 0) + (lv >= 10 ? 10 : 0))}`;
  }
  return '';
}

// ------------------------------ 5) 射击体验：瞄准软吸附 + 命中宽容 ------------------------------
function aimAngle() {
  const px = P.x * PPM - camX, py = GY - 1.15 * PPM;
  let ang = Math.atan2(mouse.y - py, mouse.x - px);
  try {
    const wid = S.weaponId; const w = WEAPONS[wid];
    if (world && S.sceneId !== 'safehouse' && w && w.kind === 'gun' && !S.panel && !P.dead) {
      let best = null, bestD = 1e9, bestH = 1.6;
      for (const z of zombies) {
        if (z.dead) continue;
        const zd = ZOMBIES[z.type]; const zx = z.x * PPM - camX, zy = GY - zd.h * 0.58 * PPM;
        if (zx < -60 || zx > W + 60) continue;
        const dxm = mouse.x - zx, dym = mouse.y - zy;
        if (Math.abs(dxm) > 64 || Math.abs(dym) > 96) continue;
        const dd = dxm * dxm + dym * dym;
        if (dd < bestD) { bestD = dd; best = z; bestH = zd.h; }
      }
      if (best) {
        const a2 = Math.atan2(GY - bestH * 0.55 * PPM - py, best.x * PPM - camX - px);
        let dA = a2 - ang; while (dA > Math.PI) dA -= Math.PI * 2; while (dA < -Math.PI) dA += Math.PI * 2;
        if (Math.abs(dA) < 0.26) { ang += dA * 0.88; V17.aimAssist = 1; } else V17.aimAssist = Math.max(0, V17.aimAssist - 0.1);
      } else V17.aimAssist = Math.max(0, V17.aimAssist - 0.1);
    }
  } catch (e) { }
  return ang;
}
// 覆盖 gunAttack：命中宽容 ×1.30、步长 0.12、爆头/躯干判定范围放宽、空尖 +14%、耐久磨损 0.35→0.18
function gunAttack() {
  const id = S.weaponId, w = WEAPONS[id], st = S.weapons[id];
  P.attackAnim = 0.14;
  V7_HIT = 'gun';
  if (Math.random() < jamChanceOf(id)) { st.jammed = true; P.attackCd = 0.3; Sfx.jam(); showToast('枪械卡壳！按 R 排除故障', 2.2); shake = Math.max(shake, 3); return; }
  P.attackCd = fireRateOf(id) * (stamSlow() > 1 ? 1.12 : 1); if (!(typeof v13SaveAmmo === 'function' && v13SaveAmmo(id))) st.mag -= 1;
  spendStamina(w.auto ? 0.9 : 1.6);
  const ang = P.aim; const side = playerFacing();
  const mx = P.x + Math.cos(ang) * 0.9, myUp = 1.18 - Math.sin(ang) * 0.5;
  const sp = spreadOf(id); const baseDmg = w.dmg * damageMul(id) * (st.affix === 'hollow' ? 1.14 : 1);
  const nr = noiseOf(id); const silentShot = nr <= 4.5;
  const hitKind = silentShot ? 'silent' : 'gun';
  const pellets = w.pellets || 1;
  const HIT_TOL = 1.30, STEP = 0.12;
  for (let i = 0; i < pellets; i++) {
    const a = ang + (Math.random() - 0.5) * 2 * sp * (pellets > 1 ? 2.2 : 1);
    const dx = Math.cos(a), dy = -Math.sin(a);
    const range = w.range * 1.1; let px = mx, py = myUp; const hitSet = new Set(); let pierce = (w.pierce || 1) + (typeof v13PierceBonus === 'function' ? (v13PierceBonus(id) || 0) : 0);
    for (let t = 0.25; t <= range; t += STEP) {
      px = mx + dx * t; py = myUp + dy * t;
      if (px < 1.6 || px > world.len - 0.3 || py < 0) break;
      let hitBarrel = false;
      for (const f of world.fixtures) { if (f.type === 'barrel' && !f.gone && Math.abs(px - f.x) < 0.5 && py < 1.5) { explodeBarrel(f); hitBarrel = true; break; } }
      if (hitBarrel) { t = range + 1; break; }
      for (const z of zombies) {
        if (z.dead || hitSet.has(z)) continue;
        const zd = ZOMBIES[z.type]; const x2 = px - z.x;
        if (Math.abs(x2) > zd.radius * HIT_TOL) continue;
        if (py < 0.02 || py > zd.h * 1.06) continue;
        hitSet.add(z);
        let dmg = baseDmg * rand(0.9, 1.1);
        const isHead = py >= zd.h * 0.80;
        const hc = isHead ? v5HeadCritChance(id) : critChance() * 0.40;
        const crit = Math.random() < hc;
        if (isHead) { dmg *= crit ? 2.15 * (typeof v13HeadMul === 'function' ? v13HeadMul(id) : 1) : 1.16; if (crit) { S.headshots = (S.headshots || 0) + 1; } }
        else if (crit) dmg *= CRIT_MUL;
        if (z.armor > 0 && !crit) dmg *= (1 - z.armor);
        damageZombie(z, dmg, isHead && crit ? 'head' : hitKind, crit);
        if (typeof v13PostGunHit === 'function') v13PostGunHit(z, id, dmg);
        z.kbv += dx * (zd.boss ? 0.9 : z.type === 'brute' ? 1.6 : 3.2) * (1 + (w.recoil || 0.1) * 2) * (typeof v13GunKnockMul === 'function' ? v13GunKnockMul(id, z.type === 'brute' || z.boss ? 99 : 1) : 1);
        FX.parts.push({ x: px, y: py, vx: dx * rand(0.5, 2), vy: rand(0.5, 2.5), col: '#7a2020', t: 0.4, life: 0.4, size: rand(2, 3.5), grav: 8 });
        pierce--; if (pierce <= 0) { t = range + 1; break; }
      }
    }
    px = clamp(px, 1.7, world.len - 0.3);
    FX.tracers.push({ x1: mx, y1: myUp, x2: px, y2: Math.max(0, py), t: 0.09, life: 0.09, col: silentShot ? '#d8e8b0' : '#ffe2a0' });
    if (hitSet.size === 0) { if (!FX.wallHoles) FX.wallHoles = []; FX.wallHoles.push({ x: px, y: py, t: 14, r: Math.random(), seed: Math.random() }); if (FX.wallHoles.length > 60) FX.wallHoles.shift(); }
  }
  FX.slashes.push({ type: 'muzzle', x: mx, yUp: myUp, t: 0.07, life: 0.07, r: (w.recoil || 0.1) * 2.2 + 0.22, side });
  shake = Math.max(shake, Math.min(10, recoilOf(id) * 32));
  if (typeof v6OnShot === 'function') v6OnShot(id);
  if (w.ammo === 'ammo12') Sfx.shootShotgun();
  else if (w.ammo === 'ammo556') Sfx.shootRifle();
  else if (w.auto) Sfx.shootSmg();
  else if (silentShot) Sfx.shootSilenced();
  else if (w.ammo === 'ammo357') Sfx.shootHeavy();
  else Sfx.shootPistol();
  for (let i = 0; i < Math.min(3, pellets); i++) FX.parts.push({ x: P.x + Math.cos(ang) * 0.5, y: 1.2, vx: -side * rand(1.4, 3.0), vy: rand(1.8, 3.4), col: '#e0b85a', t: 1.1, life: 1.1, size: 2.6, grav: 14, spin: rand(8, 18), rot: 0, shell: true });
  FX.parts.push({ x: mx, y: myUp, vx: Math.cos(ang) * 0.6, vy: 0.8, col: 'rgba(200,200,200,0.5)', t: 0.35, life: 0.35, size: 5, grav: -1.5, smoke: true });
  hitStop = Math.max(hitStop, 0.012);
  emitNoise(P.x, nr, 'gun', silentShot ? 0.8 + nr * 0.25 : 2 + nr * 0.42);
  P.noiseR = Math.max(P.noiseR, nr * 0.55); P.noiseHold = 0.45;
  st.dur = Math.max(0, st.dur - 0.18);     // v17：每次开火磨损 0.35 → 0.18（更耐用、更少因低耐久卡壳）
  S.noiseCount += 1;
}

// ------------------------------ 6) 动作路由 + 导出 ------------------------------
function v17OnAction(id, p) {
  switch (id) {
    case 'v17_noop': return true;
    case 'v17_med_ok': { const a = V17.medAsk; V17.medAsk = null; if (a) v17UseNow(a.id, a.src); return true; }
    case 'v17_med_cancel': V17.medAsk = null; if (Sfx.click) Sfx.click(); return true;
    case 'v17_cpage': {
      const mxp = Math.max(0, Math.ceil((typeof V8_COOK_RECIPES !== 'undefined' ? V8_COOK_RECIPES.length : 5) / 5) - 1);
      V17.cookPage = clamp((V17.cookPage || 0) + (+p), 0, mxp); if (Sfx.click) Sfx.click(); return true;
    }
  }
  return false;
}
try {
  if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, {
    V17, v17OnAction, v17PostRender, v17MedUrgent, v17UseNow, V17_GUN_AFFIX_KEYS, v17IsGun,
    facUpgradeInfo, upgradeFac, installMod, v7UseSel, aimAngle, gunAttack, jamChanceOf, reloadTimeOf, spreadOf, recoilOf, fireRateOf, magSize, noiseOf, grantWeapon, applyCraftOutput, craftInfo, v13SkillEff
  });
} catch (e) { }