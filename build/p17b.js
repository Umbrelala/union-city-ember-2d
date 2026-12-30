// =====================================================================================
//  v13 增量层 B（p17b）：UI + 渲染
//   · 武器 / 护具详情：使用 / 装备 / 卸下 / 丢弃(卸下并丢弃) / 分解 / 锁定 + 对比差值
//   · 统一背包行：锁定标记；一行操作按钮（一键整理）· 仓库回收区（安全屋丢弃物可取回）
//   · 人物总览左列：属性·派生 / 战斗技能 / 生存技能 三子页；右列：统一背包格 + 紧凑详情条
//   · 右键菜单（不越界 / 点击空白或 Esc 关闭 / 打开时屏蔽攻击输入）；世界内满格拾取紧凑选择 + 里程碑横幅
// =====================================================================================
function v13RefOfEntry(e) {
  if (e.t === 'item') return { t: 'item', k: e.k };
  if (e.t === 'w') return { t: 'w', id: e.id };
  const slot = ARMOR_DEFS[e.inst.def].slot;
  return e.eq ? { t: 'a', eq: true, slot, key: e.key, inst: e.inst } : { t: 'a', idx: Number(String(e.key).slice(2)), key: e.key, inst: e.inst };
}
function v13DrawLock(x, y, r) {   // 小锁标记
  ctx.save(); ctx.fillStyle = 'rgba(12,16,20,0.85)'; circle(x, y, r + 1.5); ctx.fill();
  ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 0.52, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#ffd66a'; rr(x - r * 0.78, y - r * 0.1, r * 1.56, r * 1.15, 1.5); ctx.fill(); ctx.restore();
}

// —— 覆盖：武器详情（新增 丢弃 / 卸下并丢弃 / 分解 / 锁定；保留对比与 1 位小数） ——
function v12DrawWeaponDetail(x, y, w, h, id, opt) {
  opt = opt || {}; const sid = typeof id === 'string' && id.startsWith('w:') ? id.slice(2) : id;
  const wd = WEAPONS[sid]; if (!wd) return;
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  const m = v12WeaponStatMap(sid); const cur = S.weaponId === sid; const st = S.weapons[sid] || {};
  const ref = { t: 'w', id: sid }; const locked = v13IsLocked(ref);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 10, y + 10, w - 20, 68, 9); ctx.fill();
  ctx.save(); ctx.translate(x + 48, y + 44); drawWeaponIcon(sid, 0, 0, 0.72); ctx.restore();
  const qcol = QUAL_COL[m.lv] || '#e8eef2';
  text(wd.name, x + 92, y + 30, qcol, 16, 'left', 800);
  if (locked) v13DrawLock(x + w - 20, y + 22, 6.5);
  text(`${QUAL[m.lv]} · ${m.melee ? '近战武器' : '远程武器'} · 评分 ${nf1(m.score)}`, x + 92, y + 49, '#9fb4c2', 11.5, 'left', 700);
  if (cur) text('已装备 / 使用中', x + 92, y + 68, '#ffd66a', 12.5, 'left', 900);
  else text(`背包内 · 占 ${m.grids} 格 · ${nf1(m.weight)} kg` + (locked ? ' · 已锁定' : ''), x + 92, y + 68, '#8fa0ac', 11.5, 'left', 600);
  const cmpId = (!cur && S.weaponId !== 'fists' && WEAPONS[S.weaponId]) ? S.weaponId : null;
  const cm = cmpId ? v12WeaponStatMap(cmpId) : null;
  if (cm) text(`对比当前：${WEAPONS[cmpId].name}`, x + w - 12, y + 22, '#7fa8c8', 10.5, 'right', 700);
  const rows = [];
  rows.push(['伤害' + (m.melee ? '（单次）' : '（单发）'), nf1(m.dmg1) + (wd.pellets > 1 ? ` ×${wd.pellets} 弹丸（合计 ${nf1(m.dmg)}）` : ''), cm ? v12Delta(v12WeaponStatMap(cmpId).dmg1, m.dmg1, true) : null]);
  rows.push(['攻击速度', `${nf1(m.rate)} 次/秒（间隔 ${nf1(m.interval)}s）`, cm ? v12Delta(cm.rate, m.rate, true) : null]);
  rows.push([m.melee ? '近战范围' : '射程', `${nf1(m.range)} m`, cm ? v12Delta(cm.range, m.range, true) : null]);
  rows.push(['击退 / 硬直', `${nf1(m.knock)} / ${nf1(m.stun)}`, cm ? v12Delta(cm.stun, m.stun, true) : null]);
  rows.push(['暴击倍率', `×${nf1(m.crit)}（暴击率 ${nf1(m.critC * 100)}%）`, null]);
  rows.push(['噪音半径', `${nf1(m.noise)} m`, cm ? v12Delta(cm.noise, m.noise, false) : null]);
  rows.push(['耐久 / 上限', `${nf1(m.dur)} / ${nf1(m.durMax)}` + (m.dur <= 0.0001 && m.melee ? '（破损）' : ''), cm ? v12Delta(cm.durMax, m.durMax, true) : null]);
  rows.push(['重量 / 占格', `${nf1(m.weight)} kg / ${m.grids} 格`, cm ? v12Delta(cm.weight, m.weight, false) : null]);
  rows.push(['评分', nf1(m.score), cm ? v12Delta(cm.score, m.score, true) : null]);
  rows.push(['词缀', m.affix, null]);
  if (!m.melee) {
    const am = ITEMS[wd.ammo] ? ITEMS[wd.ammo].name : wd.ammo;
    rows.push(['弹药 / 弹匣', `${am} · ${st.mag || 0} / ${magSize(sid)} 发`, null]);
    rows.push(['改装槽', (wd.mods || []).map(mm => `${MODS[mm].name}${st.mods && st.mods[mm] ? '✓' : ''}`).join(' · ') || '无', null]);
  }
  const bottomRes = opt.actions ? 122 : 30;
  let ry = y + 86; const rowH = 17.4;
  for (const rw of rows) {
    if (ry > y + h - bottomRes) break;
    text(rw[0], x + 14, ry, '#8fa0ac', 11.5, 'left', 600);
    const vx = rw[2] ? x + w - 62 : x + w - 12;
    const longTxt = String(rw[1]).length > 22;
    text(rw[1], vx, ry, rw[0] === '耐久 / 上限' && m.dur <= 0.0001 && m.melee ? '#ff8a7a' : '#e8eef2', longTxt ? 10 : 11.5, 'right', 700);
    if (rw[2]) text(rw[2].txt, x + w - 12, ry, rw[2].col, 11.5, 'right', 800);
    ry += rowH;
  }
  if (wd.desc && ry < y + h - bottomRes) text(wd.desc.length > 22 ? wd.desc.slice(0, 21) + '…' : wd.desc, x + 14, ry + 2, '#7f93a4', 10.5, 'left', 600);
  if (opt.actions) {
    const byy = y + h - 86; const bw2 = (w - 30) / 2;
    v5Btn('v7_equip_w', sid, x + 10, byy, bw2, 32, cur ? '已装备 / 使用中' : '装备', 'ok', cur, 12.5);
    v5Btn('v12_bind', sid, x + 20 + bw2, byy, bw2, 32, '绑定快捷栏', 'blue', false, 12);
    const by3 = y + h - 48; const bw3 = (w - 20 - 12) / 3;
    const ask = S.dropAsk === 'x:w:' + sid;
    v5Btn('v13_act', 'drop|w:' + sid, x + 10, by3, bw3, 32, ask ? '确认丢弃？' : (cur ? '卸下并丢弃' : '丢弃'), ask ? 'red' : '', false, 11);
    v5Btn('v13_act', 'salv|w:' + sid, x + 16 + bw3, by3, bw3, 32, '分解', '', !v13CanDrop(ref, true), 11);
    v5Btn('v13_act', 'lock|w:' + sid, x + 22 + bw3 * 2, by3, bw3, 32, locked ? '解锁' : '锁定', locked ? 'gold' : '', false, 11);
  }
}
// —— 覆盖：护具详情（卸下 / 卸下并丢弃 / 丢弃 / 分解 / 锁定） ——
function v12DrawArmorDetail(x, y, w, h, key, opt) {
  opt = opt || {};
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  const bag = v7ArmorBag(); let inst = null, slot = null, eq = false, idx = -1;
  if (String(key).startsWith('a:eq:')) { slot = String(key).slice(5); inst = S.gear[slot]; eq = true; }
  else if (String(key).startsWith('a:')) { idx = Number(String(key).slice(2)); inst = bag[idx]; }
  if (!inst || !ARMOR_DEFS[inst.def]) { text('选中左侧护具查看详情', x + w / 2, y + 44, '#7f93a4', 13, 'center', 700); return; }
  const d = ARMOR_DEFS[inst.def]; const af = inst.affix && AFFIXES[inst.affix] ? AFFIXES[inst.affix].name + '（' + AFFIXES[inst.affix].desc + '）' : '无';
  const eqCur = S.gear[d.slot]; const mx = durMaxOf(inst);
  const rkey = eq ? 'a:eq:' + d.slot : 'a:' + idx;
  const ref = eq ? { t: 'a', eq: true, slot: d.slot, inst } : { t: 'a', idx, key: 'a:' + idx, inst }; const locked = v13IsLocked(ref);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 10, y + 10, w - 20, 68, 9); ctx.fill();
  drawGearIcon(inst.def, x + 46, y + 44, 52);
  text(d.name, x + 88, y + 30, RARITY_COL[d.rarity] || '#e8eef2', 15.5, 'left', 800);
  if (locked) v13DrawLock(x + w - 20, y + 22, 6.5);
  text(`${d.rarity} · ${SLOT_NAMES[d.slot]} · 评分 ${nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0))}`, x + 88, y + 49, '#9fb4c2', 11.5, 'left', 700);
  if (eq) text('已装备 / 使用中', x + 88, y + 68, '#ffd66a', 12.5, 'left', 900);
  else text(`背包备用格 · 占 ${v12ArmorGrids(inst)} 格 · ${nf1(v12ArmorWeight(inst))} kg` + (locked ? ' · 已锁定' : ''), x + 88, y + 68, '#8fa0ac', 11.5, 'left', 600);
  const cmp = eqCur && eqCur !== inst ? ARMOR_DEFS[eqCur.def] : null;
  const rows = [
    ['护甲', nf1(d.armor), cmp ? v12Delta(cmp.armor, d.armor, true) : null],
    ['防咬', `${nf1(d.bite)}%`, cmp ? v12Delta(cmp.bite, d.bite, true) : null],
    ['耐久 / 上限', `${nf1(inst.dur)} / ${nf1(mx)}`, cmp ? v12Delta(durMaxOf(eqCur), mx, true) : null],
    ['重量 / 占格', `${nf1(v12ArmorWeight(inst))} kg / ${v12ArmorGrids(inst)} 格`, cmp ? v12Delta(cmp.weight, d.weight, false) : null],
    ['评分', nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0)), cmp ? v12Delta(cmp.score, d.score, true) : null],
    ['稀有度', d.rarity, null], ['词缀', af, null]
  ];
  if (d.cap) rows.push(['背包容量', `+${d.cap} 格`, null]);
  let ry = y + 92; const rowH = 17.6;
  for (const rw of rows) { if (ry > y + h - 122) break; text(rw[0], x + 14, ry, '#8fa0ac', 11.5, 'left', 600); text(rw[1], rw[2] ? x + w - 62 : x + w - 12, ry, '#e8eef2', String(rw[1]).length > 16 ? 10 : 11.5, 'right', 700); if (rw[2]) text(rw[2].txt, x + w - 12, ry, rw[2].col, 11.5, 'right', 800); ry += rowH; }
  if (cmp) text(`对比已装备：${cmp.name}`, x + w - 12, y + 22, '#7fa8c8', 10.5, 'right', 700);
  const byy = y + h - 86;
  if (eq) v5Btn('v7_unequip_a', d.slot, x + 10, byy, w - 20, 32, '卸下（回到背包备用格，仍占格计重）', '', false, 11.5);
  else v5Btn('v7_equip_a', String(idx), x + 10, byy, w - 20, 32, '换上（与当前护具比较评分）', 'ok', false, 12);
  const by3 = y + h - 48; const bw3 = (w - 20 - 12) / 3; const ask = S.dropAsk === 'x:' + v13RefKey(ref);
  v5Btn('v13_act', 'drop|' + rkey, x + 10, by3, bw3, 32, ask ? '确认丢弃？' : (eq ? '卸下并丢弃' : '丢弃'), ask ? 'red' : '', false, 10.5);
  v5Btn('v13_act', 'salv|' + rkey, x + 16 + bw3, by3, bw3, 32, '分解', '', !v13CanDrop(ref, true), 11);
  v5Btn('v13_act', 'lock|' + rkey, x + 22 + bw3 * 2, by3, bw3, 32, locked ? '解锁' : '锁定', locked ? 'gold' : '', false, 11);
}
// —— 覆盖：统一背包行（+ 锁定标记） ——
function v12UnifiedRow(e, x, y, w, h) {
  const sel = S.invSrc === 'bag' && (e.t === 'item' ? S.invSel === e.k : e.t === 'w' ? S.invSel === 'w:' + e.id : S.invSel === e.key);
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  if (e.t === 'item' && ITEMS[e.k]) { if (hov) V8_HOV = { src: 'bag', k: e.k, x, y, w, h }; }
  const locked = v13IsLocked(v13RefOfEntry(e));
  ctx.fillStyle = sel ? 'rgba(210,164,70,0.22)' : e.t === 'w' && S.weaponId === e.id ? 'rgba(255,214,106,0.10)' : hov ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)'; rr(x, y, w, h, 7); ctx.fill();
  if (sel) { ctx.strokeStyle = 'rgba(255,214,120,0.85)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 7); ctx.stroke(); }
  if (e.t === 'item') {
    const it = ITEMS[e.k]; const n = S.bag[e.k] || 0;
    hot.push({ id: 'v7_sel', payload: 'bag|' + e.k, x, y, w, h, disabled: false });
    drawItemIcon(e.k, x + 20, y + h / 2, 28);
    text(it.name, x + 42, y + h / 2 + 1, sel ? '#fff2d0' : '#e2eaf0', 12.5, 'left', 700);
    text(v7ItemCat(e.k), x + w - 128, y + h / 2 + 1, '#7f93a4', 10, 'right', 600);
    text(`×${n} · ${Math.ceil(n / (STACK[e.k] || 1))} 格`, x + w - 76, y + h / 2 + 1, '#ffd66a', 11, 'right', 800);
    text(`${nf1((it.weight || 0) * n)}kg`, x + w - 8, y + h / 2 + 1, '#8fa0ac', 10, 'right', 600);
  } else if (e.t === 'w') {
    const wd = WEAPONS[e.id], st = S.weapons[e.id]; const cur = S.weaponId === e.id;
    hot.push({ id: 'v7_sel', payload: 'bag|w:' + e.id, x, y, w, h, disabled: false });
    ctx.save(); ctx.translate(x + 22, y + h / 2); ctx.scale(0.5, 0.5); drawWeaponIcon(e.id, 0, 0, 56); ctx.restore();
    text(wd.name, x + 44, y + h / 2 + 1, cur ? '#ffd66a' : (QUAL_COL[st.lv] || '#e2eaf0'), 12.5, 'left', 800);
    if (cur) text('已装备/使用中', x + 44 + 78, y + h / 2 + 1, '#ffd66a', 10, 'left', 900);
    else if (st.dur <= 0.0001 && wd.kind === 'melee') text('破损', x + 44 + 78, y + h / 2 + 1, '#ff7a6a', 10, 'left', 800);
    text(`武器 · ${QUAL[st.lv]} · 评分 ${nf1(v12WeaponScore(e.id))}`, x + w - 128, y + h / 2 + 1, '#7f93a4', 10, 'right', 600);
    text(`${v12WeaponGrids(e.id)} 格 · ${nf1(wd.weight)}kg`, x + w - 8, y + h / 2 + 1, '#8fa0ac', 10, 'right', 600);
  } else {
    const inst = e.inst; const d = ARMOR_DEFS[inst.def]; const cur = e.eq && S.gear[d.slot] === inst;
    hot.push({ id: 'v7_sel', payload: 'bag|' + e.key, x, y, w, h, disabled: false });
    ctx.save(); ctx.translate(x + 22, y + h / 2); ctx.scale(0.72, 0.72); drawGearIcon(inst.def, 0, 0, 36); ctx.restore();
    text(d.name, x + 44, y + h / 2 + 1, cur ? '#ffd66a' : (RARITY_COL[d.rarity] || '#e2eaf0'), 12.5, 'left', 800);
    if (cur) text('已装备/使用中', x + 44 + 78, y + h / 2 + 1, '#ffd66a', 10, 'left', 900);
    text(`护具 · ${SLOT_NAMES[d.slot]} · ${nf1(inst.dur)}/${nf1(durMaxOf(inst))}`, x + w - 128, y + h / 2 + 1, '#7f93a4', 10, 'right', 600);
    text(`${v12ArmorGrids(inst)} 格 · ${nf1(v12ArmorWeight(inst))}kg`, x + w - 8, y + h / 2 + 1, '#8fa0ac', 10, 'right', 600);
  }
  if (locked) v13DrawLock(x + 10, y + 10, 5.5);
}
// 物品详情头部追加「锁定」小按钮（p16b v7ItemDetail 末尾调用）
function v13ItemExtra(x, y, w, h, src, id) {
  if (src !== 'bag' || !ITEMS[id]) return;
  const ref = { t: 'item', k: id }; const locked = v13IsLocked(ref);
  v5Btn('v13_act', 'lock|k:' + id, x + w - 62, y + 12, 50, 22, locked ? '已锁' : '锁定', locked ? 'gold' : '', false, 10.5);
}
// G 快捷键丢弃：支持武器 / 护具 / 全部物品；锁定 / 任务道具给出原因
function v13DropOne(k) { const n = S.bag[k] || 0; if (n <= 0) return false; if (n <= 1) return !!v13DropRef({ t: 'item', k }); S.bag[k] = n - 1; if (S.bag[k] <= 0) delete S.bag[k]; const r = v13PushDrop('item', { k, n: 1 }, v13EnsureState(S)); if (S.invSel === k && !(S.bag[k] > 0)) S.invSel = null; Sfx.drop && Sfx.drop(); return !!r; }
function v7DropSel() {
  const sid = S.invSel; if (!sid) { Sfx.deny(); return; }
  if (String(sid).startsWith('w:') || String(sid).startsWith('a:')) { v13ActDrop(sid, false); return; }
  if (S.invSrc === 'stash') { Sfx.deny(); showToast('储物箱里的物品请先取回背包再丢弃（或右键取出）', 1.8); return; }
  const k = sid, n = S.bag[k] || 0; if (n <= 0) return;
  const ref = { t: 'item', k }; if (!v13CanDrop(ref)) return;
  const key = 'bag|' + k;
  if (typeof V7_RARE !== 'undefined' && V7_RARE.has(k) && S.dropAsk !== key) { S.dropAsk = key; Sfx.deny(); showToast(`稀有物品「${ITEMS[k].name}」：再按一次丢弃确认`, 2.0); return; }
  S.dropAsk = null;
  if (n <= 1) { v13DropRef(ref); return; }
  S.bag[k] = n - 1; if (S.bag[k] <= 0) delete S.bag[k];
  v13PushDrop('item', { k, n: 1 }, v13EnsureState(S)); Sfx.drop && Sfx.drop(); saveGame();
}
// —— 覆盖：点击仓库 / 背包的「整理」按钮 → v13Tidy ——
// （p12b 的 v8OnAction 先于 v7OnAction；v13OnAction 在最前拦截）

// ------------------------------ 人物总览 · 左列（属性·派生 / 战斗技能 / 生存技能） ------------------------------
function v13DrawCharLeft(bx, by, lw, bh, cls) {
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(bx, by, lw, bh, 10); ctx.fill();
  const tabs = [['attr', '属性 · 派生'], ['cbt', '战斗技能'], ['srv', '生存技能']];
  let tx = bx + 8;
  for (const t of tabs) { const w = Math.min(104, 20 + t[1].length * 14); v5Btn('v13_charTab', t[0], tx, by + 6, w, 24, t[1], V13.attrTab === t[0] ? 'gold' : 'blue', false, 11); tx += w + 4; }
  const top = by + 36;
  if (V13.attrTab === 'attr') {
    // —— 5 主属性：每点效果 + 当前总效果 ——
    const ap = S.attrPoints || 0;
    text(`属性点：${ap}`, bx + 10, top + 10, ap > 0 ? '#ffd66a' : '#c8d2da', 13, 'left', 800);
    text(`剩余可用：${v13SpentAttr()} 点已投入（洗点可返还）`, bx + lw - 8, top + 10, '#7f93a4', 9.8, 'right', 600);
    let y = top + 18; const rh = 49;
    ctx.save(); ctx.font = `600 9.1px ${FONT}`;
    for (const a of ATTRS) {
      const v = S.attrs[a.id] || 0; const d = V13_ATTR_DESC[a.id];
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx + 6, y, lw - 12, rh - 4, 7); ctx.fill();
      v12Badge(d.name.slice(0, 1), bx + 22, y + 13, 9, d.col || a.col || '#ffd66a');
      text(`${d.name} ${v}`, bx + 38, y + 16, '#ffe2b0', 12.5, 'left', 800);
      text(`/ ${MAX_ATTR} 上限`, bx + 92, y + 16, '#7f93a4', 9.5, 'left', 600);
      // 每点效果：按「 · 」自动换行（两行内完整显示，不截断）
      const parts = d.per.split(' · '); const lines = ['']; const maxW = lw - 30;
      for (const pt of parts) { const cur = lines[lines.length - 1]; const tryS = cur ? cur + ' · ' + pt : pt; if (ctx.measureText(tryS).width > maxW && cur) lines.push(pt); else lines[lines.length - 1] = tryS; }
      text(lines[0] || '', bx + 12, y + 31, '#9fb4c2', 9.1, 'left', 600);
      if (lines[1]) text(lines[1], bx + 12, y + 43, '#9fb4c2', 9.1, 'left', 600);
      v5Btn('v13_attradd', a.id, bx + lw - 46, y + 6, 34, 32, '+', 'ok', ap <= 0 || v >= MAX_ATTR, 19);
      y += rh;
    }
    ctx.restore();
    // —— 派生属性（折叠区，12 项全量显示） ——
    const dy = y + 2; const open = V13.derivedOpen;
    ctx.fillStyle = 'rgba(30,60,80,0.35)'; rr(bx + 6, dy, lw - 12, 24, 6); ctx.fill();
    hot.push({ id: 'v13_derived', payload: null, x: bx + 6, y: dy, w: lw - 12, h: 24, disabled: false });
    text((open ? '▾ ' : '▸ ') + '派生属性（实时）· 点击' + (open ? '折叠' : '展开'), bx + 14, dy + 16, '#9fd8ff', 11.2, 'left', 800);
    if (open) {
      const list = v13Derived(); let yy = dy + 31; const rowH = 16.5;
      const avail = by + bh - 6 - yy; const maxRows = Math.max(1, Math.floor(avail / rowH) + 1);
      const shown = list.slice(0, maxRows);
      shown.forEach((r, i) => {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.05)'; rr(bx + 6, yy - 11, lw - 12, rowH - 2, 4); ctx.fill();
        text(r[0], bx + 12, yy, '#8fa0ac', 9.3, 'left', 700);
        text(r[1], bx + lw - 10, yy, '#ffe2a8', 9.7, 'right', 800);
        yy += rowH;
      });
      if (list.length > shown.length) text(`… 还有 ${list.length - shown.length} 项（洗点 / 升级后自动刷新）`, bx + lw / 2, by + bh - 4, '#7f93a4', 9.2, 'center', 600);
    }
  } else {
    // —— 技能页：战斗 / 生存 两组，每项 0~10 级 + Lv.3/6/10 里程碑 + 当前 / 下一级效果 + 升到 Lv.X（需 Y 点） ——
    const ids = V13_SKILL_GROUP[V13.attrTab]; const sp = S.skillPoints || 0;
    text(`技能点：${sp}`, bx + 10, top + 10, sp > 0 ? '#ffd66a' : '#c8d2da', 13, 'left', 800);
    text(V13.attrTab === 'cbt' ? '战斗技能 · 0~10 级' : '生存技能 · 0~10 级', bx + lw - 8, top + 10, '#7f93a4', 10, 'right', 600);
    const listH = bh - 46; const chH = Math.min(72, Math.floor((listH - 4) / 6) - 3); let y = top + 18;
    for (const id of ids) {
      const lv = skillLv(id); const cost = v13SkillCost(id); const canAfford = cost !== null && sp >= cost; const ms = V13_MS[id];
      ctx.fillStyle = lv > 0 ? 'rgba(60,110,130,0.16)' : 'rgba(255,255,255,0.035)'; rr(bx + 6, y, lw - 12, chH, 7); ctx.fill();
      ctx.strokeStyle = lv >= 10 ? 'rgba(255,214,106,0.55)' : canAfford ? 'rgba(110,220,230,0.45)' : 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1.1; rr(bx + 6, y, lw - 12, chH, 7); ctx.stroke();
      text(v13SkillName(id), bx + 12, y + 15, lv >= 10 ? '#ffd66a' : lv > 0 ? '#e8f2f6' : '#c0ccd6', 12, 'left', 800);
      text(`Lv.${lv}/${MAX_SKILL}`, bx + 104, y + 15, lv >= 10 ? '#ffd66a' : '#7fd0e0', 11, 'left', 800);
      // 里程碑节点：Lv3 / Lv6 / Lv10
      let mx = bx + 160; for (const th of [3, 6, 10]) { const on = lv >= th; const label = `${th === 3 ? '③' : th === 6 ? '⑥' : '⑩'}${ms[th][0]}`;
        ctx.fillStyle = on ? 'rgba(255,214,106,0.18)' : 'rgba(255,255,255,0.05)'; rr(mx, y + 4, 44, 16, 4); ctx.fill();
        text(label.length > 4 ? label.slice(0, 4) : label, mx + 22, y + 15, on ? '#ffe2a8' : '#7d8a94', 8.4, 'center', 700); mx += 46; }
      // 当前效果 / 下一级效果
      const curTxt = lv > 0 ? v13SkillEff(id, lv) : '尚未学习（0/10）';
      const nextTxt = cost === null ? '已满级' : v13SkillEff(id, lv + 1);
      let curS = curTxt, nxtS = nextTxt; ctx.save(); ctx.font = `600 9.3px ${FONT}`;
      while (curS.length > 4 && ctx.measureText('当前：' + curS).width > lw - 100) curS = curS.slice(0, -2);
      let nx = nextTxt; while (nx.length > 4 && ctx.measureText('下一级：' + nx).width > lw - 100) nx = nx.slice(0, -2); ctx.restore();
      text('当前：' + curS, bx + 12, y + 32, lv > 0 ? '#a8d8c8' : '#6f8090', 9.3, 'left', 600);
      text(cost === null ? '已满级' : '下一级：' + nx, bx + 12, y + 46, cost === null ? '#ffd66a' : '#9fb4c2', 9.3, 'left', 600);
      // 升到按钮
      const label = cost === null ? '已满级' : `升到Lv.${lv + 1}\n需 ${cost} 点`;
      const bwS = 82, bhS = 38, bxS = bx + lw - bwS - 10, byS = y + (chH - bhS) / 2;
      const dis = cost === null || !canAfford;
      ctx.fillStyle = dis ? 'rgba(50,62,72,0.8)' : 'rgba(60,140,150,0.92)'; rr(bxS, byS, bwS, bhS, 6); ctx.fill();
      if (!dis) { ctx.strokeStyle = 'rgba(140,230,240,0.6)'; ctx.lineWidth = 1; rr(bxS, byS, bwS, bhS, 6); ctx.stroke(); }
      hot.push({ id: 'v13_learnskill', payload: id, x: bxS, y: byS, w: bwS, h: bhS, disabled: dis });
      if (cost === null) text('已满级', bxS + bwS / 2, byS + 23, '#ffd66a', 11, 'center', 800);
      else { text(`升到 Lv.${lv + 1}`, bxS + bwS / 2, byS + 15, dis ? '#7d8a94' : '#eafaff', 10.5, 'center', 800); text(canAfford ? `需 ${cost} 点` : `需 ${cost} 点（差 ${cost - sp}）`, bxS + bwS / 2, byS + 29, canAfford ? '#bfe8d8' : '#c08878', 8.8, 'center', 700); }
      if (chH >= 68) { const tip = ms[10] ? `⑩ ${ms[10][0]}` : ''; if (tip) text(tip, bx + 12, y + chH - 4, lv >= 10 ? '#ffd66a' : '#6f8090', 8.6, 'left', 600); }
      y += chH + 3;
    }
    // 底部：洗点按钮（首次免费；之后 笔记×1 或 零件×3；二次确认）
    const armed = V13.respecArm && gameT <= V13.respecArm;
    v5Btn('v13_respec_ask', null, bx + 8, by + bh - 36, lw - 16, 28, armed ? '再点一次：确认洗点（返还全部属性 / 技能点）' : `洗点重置 属性 + 技能（${S.flags.v13AttrRespecUsed ? '笔记×1 或 零件×3' : '首次免费'}）`, armed ? 'red' : '', v13SpentAttr() + v13SpentSkill() <= 0, 10.5);
  }
}
// ------------------------------ 人物总览 · 第三列（统一背包格 + 锁定 + 紧凑详情条） ------------------------------
function v13CharBagRefOf(e) { return v13RefOfEntry(e); }
function v13CharKeyOf(e) { return e.t === 'item' ? e.k : e.t === 'w' ? 'w:' + e.id : e.key; }
function v13DrawCharBag(rx, by, rw, bh) {
  const entries = v12BagEntries('all');
  const entriesWithKey = entries.map(e => ({ e, key: v13CharKeyOf(e) }));
  const detailH = 86; const byy = by + bh - detailH - 2;
  let bi = 0; const cols = 10, cell = 40, gx0 = rx + 10, gy0 = by + 48;
  const maxRows = Math.max(1, Math.floor((byy - gy0 - 2) / cell)); const cap = cols * maxRows;
  // 先道具（按 ITEM_ORDER）再武器、护具？统一按 v12BagEntries 顺序（武器→备用护具→已装备→道具）
  const ordered = entriesWithKey.slice().sort((a, b) => { const w = (x) => x.e.t === 'w' ? 0 : x.e.t === 'a' ? (x.e.eq ? 1 : 0) : 1; const d = (x) => x.e.t === 'item' ? ITEM_ORDER.indexOf(x.e.k) : 0; return w(a) - w(b) || d(a) - d(b); });
  const curSel = S.invSrc === 'bag' ? S.invSel : null;
  for (const it of ordered) {
    if (bi >= cap) break;
    const e = it.e; const cx = gx0 + (bi % cols) * cell, cy = gy0 + Math.floor(bi / cols) * cell; const cw = cell - 3, chh = cell - 3;
    const sel = curSel && curSel === it.key;
    const hov = mouse.x >= cx && mouse.x <= cx + cw && mouse.y >= cy && mouse.y <= cy + chh;
    ctx.fillStyle = sel ? 'rgba(210,164,70,0.28)' : hov ? 'rgba(255,255,255,0.11)' : (e.t === 'w' && S.weaponId === e.id) || e.eq ? 'rgba(255,214,106,0.10)' : 'rgba(255,255,255,0.05)'; rr(cx, cy, cw, chh, 6); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd66a' : (e.t === 'w' && S.weaponId === e.id) || e.eq ? 'rgba(255,214,106,0.55)' : 'rgba(255,255,255,0.09)'; ctx.lineWidth = sel ? 1.6 : 1; rr(cx, cy, cw, chh, 6); ctx.stroke();
    hot.push({ id: 'v13_cell', payload: 'bag|' + it.key, x: cx, y: cy, w: cw, h: chh, disabled: false });
    if (e.t === 'item') { const n = S.bag[e.k] || 0; drawItemIcon(e.k, cx + cw / 2, cy + chh / 2, 30); text((n > 1 ? '×' + n : ''), cx + cw - 2, cy + chh - 3, '#ffffff', 9, 'right', 800); }
    else if (e.t === 'w') { const st = S.weapons[e.id]; ctx.save(); ctx.translate(cx + cw / 2, cy + chh / 2); ctx.scale(0.42, 0.42); drawWeaponIcon(e.id, 0, 0, 46); ctx.restore(); if (S.weaponId === e.id) text('用', cx + cw - 2, cy + 10, '#ffd66a', 8.5, 'right', 900); else if (st.dur <= 0.0001 && WEAPONS[e.id].kind === 'melee') text('损', cx + cw - 2, cy + 10, '#ff7a6a', 8.5, 'right', 900); }
    else { ctx.save(); ctx.translate(cx + cw / 2, cy + chh / 2); ctx.scale(0.6, 0.6); drawGearIcon(e.inst.def, 0, 0, 32); ctx.restore(); if (e.eq) text('用', cx + cw - 2, cy + 10, '#ffd66a', 8.5, 'right', 900); }
    const locked = v13IsLocked(v13RefOfEntry(e)); if (locked) v13DrawLock(cx + 8, cy + 8, 4.5);
    bi++;
  }
  if (!ordered.length) text('背包空空如也', rx + rw / 2, gy0 + 50, '#6f8090', 13, 'center', 600);
  if (ordered.length > cap) text(`… 还有 ${ordered.length - cap} 项（打开背包面板可按分类查看 / 一键整理）`, rx + rw / 2, byy - 6, '#7f93a4', 9.5, 'center', 600);
  // —— 紧凑详情条（左键选中后显示） ——
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; rr(rx + 6, byy, rw - 12, detailH, 8); ctx.fill();
  const ref = curSel ? v13Ref(curSel) : null;
  if (!ref) {
    text('左键选中背包格里的物品查看详情；右键打开快捷菜单（使用 / 装备 / 卸下 / 丢弃 / 分解 / 拆分 / 锁定 / 存仓）', rx + rw / 2, byy + 26, '#7f93a4', 10.5, 'center', 600);
    text('武器 / 护具同样占格计重 · 已装备高亮「用」· 左上小锁 = 已锁定', rx + rw / 2, byy + 46, '#62727f', 10, 'center', 600);
    text(`占格 ${bagUsed()}/${bagCap()} · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg · 评分 ${nf1(gearScore())}`, rx + rw / 2, byy + 68, '#8fa0ac', 10, 'center', 600);
    return;
  }
  const locked = v13IsLocked(ref); let nm = '', sub = '', icon = null;
  if (ref.t === 'item') { const it = ITEMS[ref.k]; const n = S.bag[ref.k] || 0; nm = `${it.name} ×${n}`; sub = `${v7ItemCat(ref.k)} · 稀有度 ${it.kind === 'quest' ? '任务' : '普通'} · 重量 ${nf1((it.weight || 0) * n)} kg · 占 ${Math.ceil(n / (STACK[ref.k] || 1))} 格 · 评分 1.0`; icon = (cx, cy) => drawItemIcon(ref.k, cx, cy, 34); }
  else if (ref.t === 'w') { const wd = WEAPONS[ref.id], st = S.weapons[ref.id]; const m = v12WeaponStatMap(ref.id); nm = `${wd.name} · ${QUAL[m.lv]}${S.weaponId === ref.id ? '（使用中）' : ''}`; sub = `伤害 ${nf1(m.dmg1)} · 攻速 ${nf1(m.rate)}/s · 耐久 ${nf1(m.dur)}/${nf1(m.durMax)} · ${nf1(m.weight)} kg · ${m.grids} 格 · 评分 ${nf1(m.score)} · 词缀 ${m.affix === '无' ? '无' : m.affix.slice(0, 6)}`; icon = (cx, cy) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(0.55, 0.55); drawWeaponIcon(ref.id, 0, 0, 52); ctx.restore(); }; }
  else { const inst = ref.eq ? S.gear[ref.slot] : ref.inst; const d = ARMOR_DEFS[inst.def]; nm = `${d.name} · ${d.rarity}${ref.eq ? '（使用中）' : ''}`; sub = `护甲 ${nf1(d.armor)} · 防咬 ${nf1(d.bite)}% · 耐久 ${nf1(inst.dur)}/${nf1(durMaxOf(inst))} · ${nf1(v12ArmorWeight(inst))} kg · ${v12ArmorGrids(inst)} 格 · 评分 ${nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0))}${d.cap ? ' · 容量 +' + d.cap + ' 格' : ''}`; icon = (cx, cy) => drawGearIcon(inst.def, cx, cy, 34); }
  icon(rx + 36, byy + 32);
  text(nm + (locked ? ' · 已锁定' : ''), rx + 64, byy + 22, '#fff2d0', 12.5, 'left', 800);
  text(sub.length > 62 ? sub.slice(0, 61) + '…' : sub, rx + 64, byy + 39, '#9fb4c2', 9.8, 'left', 600);
  // 操作按钮条：使用 / 装备|卸下 / 丢弃 / 分解 / 锁定
  const key = curSel; const acts = []; const itm = ref.t === 'item' ? ITEMS[ref.k] : null;
  if (itm && v7CanUse(ref.k)) acts.push(['use|' + key, itm.kind === 'food' ? '使用' : (ref.k === 'book' ? '阅读' : '使用'), 'ok', false]);
  if (ref.t === 'w') { if (S.weaponId === ref.id) acts.push(['unequip|' + key, '卸下', '', false]); else acts.push(['equip|' + key, '装备', 'ok', false]); }
  if (ref.t === 'a') { if (ref.eq) acts.push(['unequip|' + key, '卸下', '', false]); else acts.push(['equip|' + key, '换上', 'ok', false]); }
  const ask = S.dropAsk === 'x:' + v13RefKey(ref);
  acts.push(['drop|' + key, ask ? '确认丢弃？' : (ref.t === 'w' && S.weaponId === ref.id || ref.t === 'a' && ref.eq ? '卸下并丢弃' : '丢弃'), ask ? 'red' : '', !v13CanDrop(ref, true)]);
  if (v13CanSalvage(ref)) acts.push(['salv|' + key, '分解', '', !v13CanDrop(ref, true)]);
  acts.push(['lock|' + key, locked ? '解锁' : '锁定', locked ? 'gold' : '', false]);
  const n = acts.length, gap = 5, bwA = Math.min(86, (rw - 24 - gap * (n - 1)) / n), ax0 = rx + 12, ay = byy + detailH - 32;
  acts.forEach((a, i) => v5Btn('v13_act', a[0], ax0 + i * (bwA + gap), ay, bwA, 26, a[1], a[2], a[3], 10));
  if (!v13CanDrop(ref, true)) text(v13IsLocked(ref) ? '已锁定：解锁后可丢弃 / 分解' : '任务 / 钥匙 / 关键道具：不可丢弃、不可分解', rx + rw - 12, byy + 39, v13IsLocked(ref) ? '#ffd66a' : '#ff9a8a', 9.5, 'right', 700);
}

// ------------------------------ 面板上的 v13 叠层（一键整理 / 回收区 / 右键菜单） ------------------------------
function v13StashFooter(bx, by, bw, bh) {
  const v = v13EnsureState(S); const n = v.safeDrops.length;
  v5Btn('v13_tidy', null, bx + bw - 232, by + bh + 2, 78, 20, '一键整理', 'blue', false, 10);
  uiButton('v13_recycle', null, bx + bw - 148, by + bh + 2, 142, 20, n ? `回收区 ${n} 件（可拾回）` : '回收区（空）', { active: !!V13.showRecycle, fs: 10 });
}
function v13DrawRecycleOverlay() {
  const v = v13EnsureState(S); const w = 560, h = Math.min(420, 96 + Math.max(1, v.safeDrops.length) * 34);
  const x = Math.round((W - w) / 2), y = Math.round((H - h) / 2);
  ctx.fillStyle = 'rgba(2,5,8,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(16,24,32,0.98)'; rr(x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = 'rgba(160,200,220,0.4)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 12); ctx.stroke();
  text(`安全屋回收区（储物箱旁）${v.safeDrops.length} 件 · 丢弃物暂存于此，可随时取回`, x + 16, y + 26, '#ffe2b0', 13, 'left', 800);
  uiButton('v13_recycle', null, x + w - 78, y + 10, 62, 24, '关闭 Esc', { fs: 11 });
  if (!v.safeDrops.length) text('回收区空着。在安全屋丢弃的武器 / 护具 / 物品会出现在这里，不会消失。', x + w / 2, y + 84, '#6f8090', 12.5, 'center', 600);
  v.safeDrops.forEach((sd, i) => {
    const yy = y + 46 + i * 34; if (yy > y + h - 34) return;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)'; rr(x + 10, yy, w - 20, 30, 6); ctx.fill();
    if (sd.kind === 'item') drawItemIcon(sd.k, x + 30, yy + 15, 24); else if (sd.kind === 'w') { ctx.save(); ctx.translate(x + 30, yy + 15); ctx.scale(0.4, 0.4); drawWeaponIcon(sd.id, 0, 0, 50); ctx.restore(); } else drawGearIcon(sd.inst.def, x + 30, yy + 15, 24);
    const nm = sd.kind === 'item' ? `${ITEMS[sd.k] ? ITEMS[sd.k].name : sd.k} ×${sd.n}` : sd.kind === 'w' ? `${WEAPONS[sd.id].name} · ${QUAL[(sd.inst && sd.inst.lv) || 1]} · 耐久 ${nf1(sd.inst ? sd.inst.dur : 0)}` : `${ARMOR_DEFS[sd.inst.def].name} · ${nf1(sd.inst.dur)}/${nf1(durMaxOf(sd.inst))}`;
    text(nm, x + 50, yy + 19, '#e8eef2', 12, 'left', 700);
    text(sd.t ? `第 ${sd.t} 天丢弃` : '安全屋暂存', x + w - 110, yy + 19, '#7f93a4', 10, 'right', 600);
    v5Btn('v13_take', String(i), x + w - 100, yy + 2, 84, 26, '取回', 'ok', false, 11.5);
  });
  if (v.safeDrops.length > 9) text('…（最多保留 40 件，超出后最早丢弃的会被回收）', x + w / 2, y + h - 10, '#7f93a4', 10, 'center', 600);
}
function v13PostPanel() {
  // 背包面板：顶部右侧「一键整理」
  if (S.panel === 'inv') { const b = v7PanelBox(false); }
  if (S.panel === 'inv' || S.panel === 'stash') {
    const { px, py, pw, ph } = v7PanelBox(false); const bx = px + 22;
    if (S.panel === 'inv') { const dw = 306, lw = pw - 44 - dw - 10; v5Btn('v13_tidy', null, bx + lw - 92, py + 54, 92, 26, '一键整理', 'blue', false, 11.5); }
    else {
      // 回收区按钮：仓库面板顶部右侧（整理储物箱按钮已在 p16b 画出）
      const v = v13EnsureState(S); const n = v.safeDrops.length;
      uiButton('v13_recycle', null, px + pw - 300, py + 54, 150, 26, n ? `回收区 ${n} 件（可拾回）` : '回收区（空）', { active: !!V13.showRecycle, fs: 11, col: 'rgba(60,90,70,0.9)' });
    }
  }
  if (V13.showRecycle && S.panel === 'stash') v13DrawRecycleOverlay();
  if (V13.tidyT > 0) { ctx.save(); ctx.globalAlpha = clamp(V13.tidyT / 0.6, 0, 1); text('已整理 · 材料优先，同类合并', W / 2, 26, V14C.green, 12, 'center', 600); ctx.restore(); }
  // 右键菜单
  const m = V13.menu; if (!m) return;
  ctx.fillStyle = 'rgba(10,15,20,0.97)'; rr(m.x, m.y, m.w, m.h, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,0.7)'; ctx.lineWidth = 1.4; rr(m.x, m.y, m.w, m.h, 9); ctx.stroke();
  text(m.title.length > 12 ? m.title.slice(0, 11) + '…' : m.title, m.x + 10, m.y + 15, '#ffe2b0', 11.5, 'left', 800);
  text(m.sub, m.x + m.w - 8, m.y + 15, '#7f93a4', 9.5, 'right', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(m.x + 8, m.y + 23, m.w - 16, 1);
  m.items.forEach((it, i) => {
    const y = m.y + 28 + i * m.hh; it.x = m.x + 3; it.y = y; it.w = m.w - 6; it.h = m.hh - 1;
    const hov = mouse.x >= it.x && mouse.x <= it.x + it.w && mouse.y >= it.y && mouse.y <= it.y + it.h;
    if (hov && !it.disabled) { ctx.fillStyle = 'rgba(255,214,120,0.18)'; rr(it.x, it.y, it.w, it.h, 5); ctx.fill(); }
    text(it.label.length > 17 ? it.label.slice(0, 16) + '…' : it.label, it.x + 8, it.y + 16, it.disabled ? '#62707c' : hov ? '#fff2d0' : '#d8e2ea', 10.8, 'left', it.disabled ? 500 : 700);
    hot.push({ id: 'v13_mctx', payload: String(i), x: it.x, y: it.y, w: it.w, h: it.h, disabled: !!it.disabled });
  });
}
// ------------------------------ 世界层（不在面板时）：满格拾取紧凑选择 + 里程碑 / 分解横幅 ------------------------------
function v13PostRender() {
  if (V13.tidyT > 0) { V13.tidyT = Math.max(0, V13.tidyT - (S.panel ? 0.008 : 0.016)); }
  if (V13.flashT > 0) {
    V13.flashT -= 0.016; const a = clamp(V13.flashT / 0.5, 0, 1); ctx.save(); ctx.globalAlpha = a;
    const tw = Math.min(W - 120, 640), tx = (W - tw) / 2, ty = 118;
    ctx.fillStyle = 'rgba(16,24,30,0.88)'; rr(tx, ty, tw, 34, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.7)'; ctx.lineWidth = 1.3; rr(tx, ty, tw, 34, 8); ctx.stroke();
    let ft = V13.flashTxt; ctx.save(); ctx.font = `800 13px ${FONT}`; while (ft.length > 6 && ctx.measureText(ft).width > tw - 30) ft = ft.slice(0, -2); ctx.restore();
    text(ft, W / 2, ty + 22, '#ffe2b0', 13, 'center', 800); ctx.restore();
  }
  const pr = V13.prompt; if (!pr || S.panel) return;
  // 紧凑选择框
  const items = [];
  items.push(['swap', '丢弃一件并拾取', '自动丢弃背包里最低价值的非锁定堆叠来腾格']);
  items.push(['valuable', '只拿材料 / 高价值', pr.d ? (v13DropIsValuable(pr.d) ? '该物品属于材料 / 高价值：同样腾格后拾取' : '该物品不算材料 / 高价值：将放弃拾取') : '材料 / 医疗 / 弹药 / 书籍可拾取']);
  if (S.sceneId === 'safehouse' && pr.k && stashUsed() < stashCap()) items.push(['stash', '直接送入储物箱', `储物箱 ${stashUsed()}/${stashCap()} 格有空间`]);
  items.push(['give', '放弃拾取', pr.d ? '物品留在脚下（稍后可再拾取）' : '不拾取该物品']);
  const w = 420, h = 66 + items.length * 38; const x = Math.round((W - w) / 2), y = Math.round(H / 2 - h / 2 - 20);
  ctx.fillStyle = 'rgba(2,5,8,0.66)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(18,26,34,0.98)'; rr(x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,90,0.75)'; ctx.lineWidth = 1.6; rr(x, y, w, h, 12); ctx.stroke();
  text(`背包已满（${bagUsed()}/${bagCap()} 格 · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg）`, x + 16, y + 24, '#ffb08a', 14, 'left', 800);
  text(`放不下「${pr.name}」—— 请选择：`, x + 16, y + 44, '#e8eef2', 12, 'left', 700);
  items.forEach((it, i) => {
    const iy = y + 56 + i * 38;
    const dis = it[0] === 'stash' && !(S.sceneId === 'safehouse');
    v5Btn('v13_popt', it[0], x + 14, iy, w - 28, 33, `${it[1]} —— ${it[2]}`, it[0] === 'give' ? 'blue' : it[0] === 'swap' ? 'red' : 'ok', dis, 11);
  });
  text('Esc = 放弃拾取 · 满格 / 超重时不会静默失败', W / 2, y + h + 18, '#8fa0ac', 10.5, 'center', 600);
}
// 包装 v8PostPanel：原面板绘制 + v13 叠层（一键整理 / 回收区 / 右键菜单）
function v8PostPanel() { v8PostPanelBase(); if (typeof v13PostPanel === 'function') v13PostPanel(); }
