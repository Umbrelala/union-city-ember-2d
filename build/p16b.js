// =====================================================================================
//  v12 增量层（p16b）：UI + 渲染
//   · 全武器 Canvas 路径（含 v4/v11 新武器：砍刀 / 大锤 / 大口径手枪 / 卡宾枪 / 木棍 / 菜刀 / 简易斧）
//   · 统一背包格（道具 + 材料 + 武器 + 护具，按类型筛选，已装备高亮）
//   · 武器完整详情（伤害/攻速/范围/击退/暴击/噪音/耐久/重量/占格/评分/词缀/弹药/改装槽）+ 装备对比差值
//   · 装备护具页重排（快捷操作 + 槽位总览 + 详情对比；右侧耐久数字不再裁切）
//   · 仓库页「一键存入材料」（+弹药 / 全部非装备 开关）
//   · 天赋树三子页（通用天赋 | 职业天赋 | 专精晋升）+ 前置连线 + 右侧详情 + 洗点二次确认
//   · 专精晋升路线图（基础 → 两条一转 → 对应二转）+ 条件进度 + 晋升 / 重置
// =====================================================================================

// ------------------------------ 1) 全武器形状（持握 / 图标共用） ------------------------------
function drawWeaponShape(id, sw) {
  ctx.save(); ctx.rotate(sw || 0);
  const steel = '#b4bec8', steelD = '#7c8792', dark = '#3a4048', wood = '#8a5a32', woodD = '#57371c', hi = 'rgba(255,255,255,0.22)';
  if (id === 'fists') { ctx.fillStyle = '#d7b08a'; circle(30, 2, 9); ctx.fill(); }
  else if (id === 'stick') { ctx.fillStyle = wood; rr(6, -2.6, 54, 5.2, 2.5); ctx.fill(); ctx.fillStyle = woodD; rr(0, -4.2, 12, 8.4, 3); ctx.fill(); ctx.fillStyle = '#a8763e'; circle(54, -0.5, 4.2); ctx.fill(); ctx.fillStyle = hi; ctx.fillRect(14, -2.2, 36, 1.4); }
  else if (id === 'bat') { ctx.fillStyle = wood; ctx.beginPath(); ctx.moveTo(8, -3.4); ctx.lineTo(62, -6.6); ctx.lineTo(62, 6.6); ctx.lineTo(8, 3.4); ctx.closePath(); ctx.fill(); ctx.fillStyle = woodD; rr(0, -3.4, 12, 6.8, 3); ctx.fill(); ctx.fillStyle = hi; ctx.fillRect(20, -5, 36, 1.8); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(42, -1, 3, 6); ctx.fillRect(51, -1, 3, 6); }
  else if (id === 'axe') { ctx.fillStyle = wood; rr(2, -3.2, 60, 6.4, 2.5); ctx.fill(); ctx.fillStyle = steel; ctx.beginPath(); ctx.moveTo(46, -4); ctx.lineTo(68, -22); ctx.lineTo(76, 2); ctx.lineTo(66, 24); ctx.lineTo(46, 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = steelD; ctx.beginPath(); ctx.moveTo(60, -14); ctx.lineTo(68, -22); ctx.lineTo(76, 2); ctx.lineTo(66, 24); ctx.lineTo(60, 16); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c8562e'; ctx.fillRect(54, -4, 3, 8); }
  else if (id === 'hatchet') { ctx.fillStyle = wood; rr(4, -2.8, 46, 5.6, 2.2); ctx.fill(); ctx.fillStyle = woodD; ctx.fillRect(0, -3.4, 10, 6.8); ctx.fillStyle = steel; ctx.beginPath(); ctx.moveTo(38, -3); ctx.lineTo(54, -15); ctx.lineTo(60, 2); ctx.lineTo(52, 15); ctx.lineTo(38, 5); ctx.closePath(); ctx.fill(); ctx.fillStyle = steelD; ctx.beginPath(); ctx.moveTo(50, -10); ctx.lineTo(54, -15); ctx.lineTo(60, 2); ctx.lineTo(52, 15); ctx.lineTo(49, 9); ctx.closePath(); ctx.fill(); }
  else if (id === 'cleaver') { ctx.fillStyle = dark; rr(0, -3.2, 16, 6.4, 2.5); ctx.fill(); ctx.fillStyle = steel; ctx.beginPath(); ctx.moveTo(14, -9); ctx.lineTo(58, -10); ctx.lineTo(64, -6); ctx.lineTo(64, 8); ctx.lineTo(58, 11); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = steelD; ctx.fillRect(14, 6, 48, 4); ctx.fillStyle = '#22262c'; circle(48, -4, 2.6); ctx.fill(); ctx.fillStyle = hi; ctx.fillRect(18, -8, 36, 1.6); }
  else if (id === 'machete') { ctx.fillStyle = dark; rr(0, -3, 14, 6, 2.5); ctx.fill(); ctx.fillStyle = steel; ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(46, -9); ctx.quadraticCurveTo(64, -12, 70, -4); ctx.lineTo(66, 5); ctx.lineTo(20, 6); ctx.lineTo(12, 4); ctx.closePath(); ctx.fill(); ctx.fillStyle = steelD; ctx.beginPath(); ctx.moveTo(40, -8); ctx.lineTo(66, -6); ctx.lineTo(66, 5); ctx.lineTo(40, 5.4); ctx.closePath(); ctx.fill(); ctx.fillStyle = hi; ctx.fillRect(16, -5, 26, 1.6); }
  else if (id === 'pipe') { ctx.fillStyle = steel; rr(6, -4.5, 60, 9, 2); ctx.fill(); ctx.fillStyle = '#7a828c'; rr(58, -6.5, 11, 13, 3); ctx.fill(); ctx.fillStyle = woodD; ctx.fillRect(10, -5.5, 16, 11); ctx.fillStyle = '#cfd6de'; ctx.fillRect(64, -5, 2.5, 10); ctx.fillStyle = hi; ctx.fillRect(28, -3.4, 28, 1.6); }
  else if (id === 'sledge') { ctx.fillStyle = wood; rr(0, -3, 54, 6, 2.5); ctx.fill(); ctx.fillStyle = dark; rr(46, -15, 22, 30, 4); ctx.fill(); ctx.fillStyle = '#59636e'; ctx.fillRect(50, -14, 4, 28); ctx.fillStyle = '#22262c'; ctx.fillRect(64, -14, 4, 28); ctx.fillStyle = hi; ctx.fillRect(12, -2, 28, 1.4); }
  else if (id === 'pistol') { ctx.fillStyle = dark; rr(10, -8, 26, 10, 2); ctx.fill(); ctx.fillRect(12, 0, 9, 13); ctx.fillStyle = steel; ctx.fillRect(32, -6, 7, 4); ctx.fillStyle = hi; ctx.fillRect(12, -7, 22, 1.4); }
  else if (id === 'silenced') { ctx.fillStyle = dark; rr(10, -8, 22, 10, 2); ctx.fill(); ctx.fillRect(12, 0, 9, 13); ctx.fillStyle = '#20242a'; rr(28, -9, 28, 14, 3); ctx.fill(); ctx.fillStyle = hi; ctx.fillRect(31, -7, 22, 1.6); }
  else if (id === 'revolver') { ctx.fillStyle = '#8a929c'; rr(10, -7, 30, 9, 2); ctx.fill(); ctx.fillStyle = dark; ctx.fillRect(12, 1, 9, 13); ctx.fillStyle = '#5a626c'; circle(22, -2, 7); ctx.fill(); ctx.fillStyle = '#2a2e34'; circle(22, -2, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(38, -6, 9, 4); }
  else if (id === 'deagle') { ctx.fillStyle = '#c9d0d8'; rr(8, -10, 36, 12, 2.5); ctx.fill(); ctx.fillStyle = dark; ctx.fillRect(10, 1, 10, 15); ctx.fillStyle = '#2b3037'; ctx.fillRect(30, 2, 6, 6); ctx.fillStyle = steelD; ctx.fillRect(42, -8, 8, 5); ctx.fillStyle = hi; ctx.fillRect(11, -9, 30, 1.6); }
  else if (id === 'shotgun') { ctx.fillStyle = wood; rr(0, -4, 34, 9, 3); ctx.fill(); ctx.fillStyle = dark; rr(30, -6, 22, 9, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(50, -4, 32, 6); ctx.fillStyle = wood; rr(48, 2, 22, 6, 2.5); ctx.fill(); ctx.fillStyle = '#22262c'; ctx.fillRect(30, 3, 8, 12); }
  else if (id === 'smg') { ctx.fillStyle = dark; rr(8, -9, 30, 13, 2.5); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(34, -4, 12, 5); ctx.fillStyle = '#262b31'; ctx.fillRect(18, 4, 8, 18); ctx.fillRect(6, -3, 8, 8); ctx.fillStyle = hi; ctx.fillRect(11, -8, 24, 1.4); }
  else if (id === 'rifle') { ctx.fillStyle = wood; rr(0, -4, 28, 10, 3); ctx.fill(); ctx.fillStyle = dark; rr(24, -6, 22, 9, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(44, -3, 42, 4); ctx.fillStyle = '#1c2228'; ctx.fillRect(52, -9, 16, 4); ctx.fillStyle = '#262b31'; ctx.fillRect(26, 3, 6, 8); }
  else if (id === 'carbine') { ctx.fillStyle = dark; rr(4, -6, 26, 11, 3); ctx.fill(); ctx.fillStyle = '#2a3038'; rr(28, -7, 22, 10, 2); ctx.fill(); ctx.fillStyle = steel; ctx.fillRect(48, -3, 30, 4); ctx.fillStyle = '#262b31'; ctx.fillRect(24, 4, 7, 15); ctx.fillStyle = '#1c2228'; ctx.fillRect(42, -11, 14, 4); ctx.fillStyle = hi; ctx.fillRect(8, -5, 20, 1.4); }
  else if (id === 'crossbow') { ctx.strokeStyle = wood; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(60, 0); ctx.stroke(); ctx.strokeStyle = '#aab4be'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(42, 0, 26, -1.05, 1.05); ctx.stroke(); ctx.strokeStyle = 'rgba(230,238,246,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(42 + 26 * Math.cos(-1.05), 26 * Math.sin(-1.05)); ctx.lineTo(10, 0); ctx.lineTo(42 + 26 * Math.cos(1.05), 26 * Math.sin(1.05)); ctx.stroke(); ctx.fillStyle = steel; ctx.fillRect(56, -2, 14, 4); ctx.fillStyle = dark; ctx.fillRect(8, -10, 4, 20); }
  else { ctx.fillStyle = steel; ctx.fillRect(8, -3, 48, 6); }   // 兜底：通用金属条（不会空白）
  ctx.restore();
}
function v12Badge(ch, x, y, r, col) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,18,0.92)'; circle(x, y, r); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.6, r * 0.14); circle(x, y, r); ctx.stroke();
  ctx.fillStyle = col + '26'; circle(x, y, Math.max(1, r - r * 0.16)); ctx.fill();
  text(ch, x, y + r * 0.36, col, Math.round(r * 1.12), 'center', 900);
  ctx.restore();
}

// ------------------------------ 2) 武器 / 护具 资料与对比 ------------------------------
function v12WeaponScore(id) { const w = WEAPONS[id], st = S.weapons[id]; return w.score + (((st && st.lv) || 1) - 1) * 3 + (st && st.affix ? 4 : 0); }
function v12WeaponStatMap(id) {
  const w = WEAPONS[id], st = S.weapons[id] || {}; const dl = damageMul(id); const durM = wDurMax(id);
  const melee = w.kind === 'melee';
  const stun = melee ? clamp(0.35 + w.rate * 0.55 + (w.knock || 1) * 0.15, 0, 1.6) : clamp(0.24 + (w.recoil || 0.1) * 0.6, 0, 1);
  return {
    dmg: (w.dmg || 0) * dl * (w.pellets > 1 ? w.pellets : 1), dmg1: (w.dmg || 0) * dl, rate: 1 / w.rate, interval: w.rate,
    range: w.range || 0, knock: melee ? (w.knock || 1) : clamp((w.recoil || 0.1) * 10, 0.4, 3), stun,
    crit: CRIT_MUL, critC: clamp(critChance() + (typeof v12CritBonus === 'function' ? v12CritBonus() : 0), 0, 1), noise: w.noise || 0,
    dur: st.dur || 0, durMax: durM, weight: w.weight || 0, grids: v12WeaponGrids(id), score: v12WeaponScore(id),
    affix: st.affix && WEAPON_AFFIXES[st.affix] ? `${WEAPON_AFFIXES[st.affix].name}（${WEAPON_AFFIXES[st.affix].desc}）` : '无',
    lv: (st.lv || 1), owned: !!(st.owned), kind: w.kind, melee, w, st
  };
}
function v12Delta(cur, tgt, betterHigh) {
  const d = tgt - cur; if (Math.abs(d) < 0.05) return null;
  const good = betterHigh ? d > 0 : d < 0;
  return { txt: (d > 0 ? '↑' : '↓') + nf1(Math.abs(d)), col: good ? '#6fe098' : '#ff7a6a' };
}
function v12DrawWeaponDetail(x, y, w, h, id, opt) {
  opt = opt || {}; const sid = typeof id === 'string' && id.startsWith('w:') ? id.slice(2) : id;
  const wd = WEAPONS[sid]; if (!wd) return;
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  const m = v12WeaponStatMap(sid); const cur = S.weaponId === sid; const st = S.weapons[sid] || {};
  // 头部
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 10, y + 10, w - 20, 68, 9); ctx.fill();
  ctx.save(); ctx.translate(x + 48, y + 44); drawWeaponIcon(sid, 0, 0, 0.72); ctx.restore();
  const qcol = QUAL_COL[m.lv] || '#e8eef2';
  text(wd.name, x + 92, y + 30, qcol, 16, 'left', 800);
  text(`${QUAL[m.lv]} · ${m.melee ? '近战武器' : '远程武器'} · 评分 ${nf1(m.score)}`, x + 92, y + 49, '#9fb4c2', 11.5, 'left', 700);
  if (cur) text('已装备 / 使用中', x + 92, y + 68, '#ffd66a', 12.5, 'left', 900);
  else if (opt.src === 'bag' || opt.src === 'equip') text(`背包内 · 占 ${m.grids} 格 · ${nf1(m.weight)} kg`, x + 92, y + 68, '#8fa0ac', 11.5, 'left', 600);
  // 对比基准（选中背包/装备页武器时，与当前装备比较）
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
  let ry = y + 86; const rowH = 17.6;
  for (const rw of rows) {
    if (ry > y + h - (opt.actions ? 92 : 30)) break;
    text(rw[0], x + 14, ry, '#8fa0ac', 11.5, 'left', 600);
    const vx = rw[2] ? x + w - 62 : x + w - 12;
    const longTxt = String(rw[1]).length > 22;
    text(rw[1], vx, ry, rw[0] === '耐久 / 上限' && m.dur <= 0.0001 && m.melee ? '#ff8a7a' : '#e8eef2', longTxt ? 10 : 11.5, 'right', 700);
    if (rw[2]) text(rw[2].txt, x + w - 12, ry, rw[2].col, 11.5, 'right', 800);
    ry += rowH;
  }
  // 描述
  if (wd.desc && ry < y + h - (opt.actions ? 92 : 30)) { text(wd.desc.length > 22 ? wd.desc.slice(0, 21) + '…' : wd.desc, x + 14, ry + 2, '#7f93a4', 10.5, 'left', 600); }
  if (opt.actions) {
    const byy = y + h - 44; const bw2 = (w - 30) / 2;
    v5Btn('v7_equip_w', sid, x + 10, byy, bw2, 34, cur ? '已装备 / 使用中' : '装备', 'ok', cur, 12.5);
    v5Btn('v12_bind', sid, x + 20 + bw2, byy, bw2, 34, '绑定快捷栏', 'blue', false, 12);
  }
}
function v12DrawArmorDetail(x, y, w, h, key, opt) {
  opt = opt || {};
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  const bag = v7ArmorBag(); let inst = null, slot = null, eq = false, idx = -1;
  if (String(key).startsWith('a:eq:')) { slot = String(key).slice(5); inst = S.gear[slot]; eq = true; }
  else if (String(key).startsWith('a:')) { idx = Number(String(key).slice(2)); inst = bag[idx]; }
  if (!inst || !ARMOR_DEFS[inst.def]) { text('选中左侧护具查看详情', x + w / 2, y + 44, '#7f93a4', 13, 'center', 700); return; }
  const d = ARMOR_DEFS[inst.def]; const af = inst.affix && AFFIXES[inst.affix] ? AFFIXES[inst.affix].name + '（' + AFFIXES[inst.affix].desc + '）' : '无';
  const eqCur = S.gear[d.slot]; const mx = durMaxOf(inst);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 10, y + 10, w - 20, 68, 9); ctx.fill();
  drawGearIcon(inst.def, x + 46, y + 44, 52);
  text(d.name, x + 88, y + 30, RARITY_COL[d.rarity] || '#e8eef2', 15.5, 'left', 800);
  text(`${d.rarity} · ${SLOT_NAMES[d.slot]} · 评分 ${nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0))}`, x + 88, y + 49, '#9fb4c2', 11.5, 'left', 700);
  if (eq) text('已装备 / 使用中', x + 88, y + 68, '#ffd66a', 12.5, 'left', 900);
  else text(`背包备用格 · 占 ${v12ArmorGrids(inst)} 格 · ${nf1(v12ArmorWeight(inst))} kg`, x + 88, y + 68, '#8fa0ac', 11.5, 'left', 600);
  const cmp = eqCur && eqCur !== inst ? ARMOR_DEFS[eqCur.def] : null;
  const rows = [
    ['护甲', nf1(d.armor), cmp ? v12Delta(cmp.armor, d.armor, true) : null],
    ['防咬', `${nf1(d.bite)}%`, cmp ? v12Delta(cmp.bite, d.bite, true) : null],
    ['耐久 / 上限', `${nf1(inst.dur)} / ${nf1(mx)}`, cmp ? v12Delta(durMaxOf(eqCur), mx, true) : null],
    ['重量 / 占格', `${nf1(v12ArmorWeight(inst))} kg / ${v12ArmorGrids(inst)} 格`, cmp ? v12Delta(cmp.weight, d.weight, false) : null],
    ['评分', nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0)), cmp ? v12Delta(cmp.score, d.score, true) : null],
    ['评分等级', d.rarity, null],
    ['词缀', af, null]
  ];
  if (d.cap) rows.push(['背包容量', `+${d.cap} 格`, null]);
  let ry = y + 92; for (const rw of rows) { text(rw[0], x + 14, ry, '#8fa0ac', 11.5, 'left', 600); text(rw[1], rw[2] ? x + w - 62 : x + w - 12, ry, '#e8eef2', String(rw[1]).length > 16 ? 10 : 11.5, 'right', 700); if (rw[2]) text(rw[2].txt, x + w - 12, ry, rw[2].col, 11.5, 'right', 800); ry += 18.4; }
  if (cmp) text(`对比已装备：${cmp.name}`, x + w - 12, y + 22, '#7fa8c8', 10.5, 'right', 700);
  const byy = y + h - 44;
  if (eq) v5Btn('v7_unequip_a', d.slot, x + 10, byy, w - 20, 34, '卸下（回到背包备用格，仍占格计重）', '', false, 12);
  else {
    const bw2 = (w - 30) / 2;
    v5Btn('v7_equip_a', String(idx), x + 10, byy, bw2, 34, '换上', 'ok', false, 12.5);
    v5Btn('v12_salvage_a', String(idx), x + 20 + bw2, byy, bw2, 34, '拆解', 'blue', false, 12.5);
  }
}

// ------------------------------ 3) 统一背包（道具 + 材料 + 武器 + 护具） ------------------------------
function v12CatHit(cat, entry) {
  if (cat === 'all') return true;
  if (entry.t === 'w') return cat === 'weapon';
  if (entry.t === 'a') return cat === 'armor';
  const c = V7_CATS.find(x => x.id === cat); return c ? c.match(entry.k) : true;
}
function v12BagEntries(cat) {
  const out = [];
  for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) if (S.weapons[id] && S.weapons[id].owned) out.push({ t: 'w', id });
  const bag = v7ArmorBag(); for (let i = 0; i < bag.length; i++) if (bag[i] && ARMOR_DEFS[bag[i].def]) out.push({ t: 'a', key: 'a:' + i, inst: bag[i] });
  for (const slot of ARMOR_SLOTS) if (S.gear[slot]) out.push({ t: 'a', key: 'a:eq:' + slot, inst: S.gear[slot], eq: true });
  for (const k of ITEM_ORDER) if ((S.bag[k] || 0) > 0 && ITEMS[k]) out.push({ t: 'item', k });
  return out.filter(e => v12CatHit(cat, e));
}
function v12UnifiedRow(e, x, y, w, h) {
  const sel = S.invSrc === 'bag' && (e.t === 'item' ? S.invSel === e.k : e.t === 'w' ? S.invSel === 'w:' + e.id : S.invSel === e.key);
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  if (e.t === 'item' && ITEMS[e.k]) { if (hov) V8_HOV = { src: 'bag', k: e.k, x, y, w, h }; }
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
}
function drawV7InvPanel(bx, by, bw, bh) {
  const dw = 306; const lw = bw - dw - 10;
  const cat = S.invCat || 'all';
  let cx0 = bx;
  for (const c of V7_CATS) {
    const cw = Math.max(52, 22 + c.name.length * 12.2);
    uiButton('v7cat', c.id, cx0, by, cw, 26, c.name, { active: cat === c.id, fs: 11.5, col: cat === c.id ? undefined : 'rgba(42,56,70,0.88)' });
    cx0 += cw + 4;
  }
  const entries = v12BagEntries(cat);
  const ly = by + 32; const rows = Math.floor((bh - 58) / 33);
  text(`背包格（道具 + 武器 + 护具统一占格）· 占格 ${bagUsed()}/${bagCap()} · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg`, bx + 2, ly + 9, '#c8d4de', 11.5, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.025)'; rr(bx, ly + 14, lw, bh - 44, 10); ctx.fill();
  const show = entries.slice(0, rows);
  if (!entries.length) text('（这一类里没有物品）', bx + lw / 2, ly + 52, '#6f8090', 13.5, 'center', 600);
  show.forEach((e, i) => v12UnifiedRow(e, bx + 6, ly + 19 + i * 33, lw - 12, 30));
  if (entries.length > rows) text(`… 还有 ${entries.length - rows} 项（按分类筛选查看；武器 ${v12Carried().length} 把 · 护具 ${v12AllArmorInsts().length} 件）`, bx + lw / 2, ly + bh - 58, '#7f93a4', 11.5, 'center', 600);
  const wRatio = bagWeight() / Math.max(1, carryCap());
  bar(bx + 8, by + bh - 22, lw - 16, 7, wRatio, wRatio > 0.85 ? '#ff9a5a' : '#7fc8a8');
  text(`占格 ${bagUsed()}/${bagCap()}（道具 ${Object.keys(S.bag).reduce((n, k) => n + ((S.bag[k] || 0) > 0 && ITEMS[k] ? Math.ceil(S.bag[k] / STACK[k]) : 0), 0)} · 武器 ${v12WeaponGridsOwned()} · 护具 ${v12ArmorGridsBag() + v12ArmorGridsEquipped()}）· 徒手 0 格 0 重`, bx + 4, by + bh + 12, '#6f8090', 11, 'left', 600);
  v7ItemDetail(bx + lw + 10, by, dw, bh, 'bag', S.sceneId === 'safehouse');
}
// 覆盖 v7ItemDetail：支持武器（w:）与护具（a:）选中，其余逻辑与原版一致
function v7ItemDetail(x, y, w, h, src, hasStash) {
  const sid = S.invSel;
  if (typeof sid === 'string' && sid.startsWith('w:')) { v12DrawWeaponDetail(x, y, w, h, sid, { src: 'bag', actions: true }); return; }
  if (typeof sid === 'string' && sid.startsWith('a:')) { v12DrawArmorDetail(x, y, w, h, sid); return; }
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  const info = v7SelInfo();
  if (!info) {
    text('选中左侧物品查看详情', x + w / 2, y + 44, '#7f93a4', 13.5, 'center', 700);
    text('武器 / 护具同样占用背包格并计入负重', x + w / 2, y + 68, '#62727f', 11.5, 'center', 600);
    return;
  }
  const { id, it, cat, have } = info;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 12, y + 12, w - 24, 74, 9); ctx.fill();
  drawItemIcon(id, x + 50, y + 49, 52);
  text(it.name, x + 92, y + 34, '#fff2d8', 17, 'left', 800);
  text(`${cat} · ${nf1(it.weight || 0)} kg / 个 · ${Math.ceil(have / (STACK[id] || 1))} 格`, x + 92, y + 56, '#9fb4c2', 12, 'left', 600);
  text(`拥有 ×${have} · 总重 ${nf1((it.weight || 0) * have)} kg`, x + 92, y + 73, '#ffd66a', 12, 'left', 700);
  const lines = wrapLines(it.desc || '', w - 34, 12.5, 600);
  lines.slice(0, 4).forEach((ln, i) => text(ln, x + 16, y + 106 + i * 17, '#b8c4ce', 12.5, 'left', 600));
  const kind = it.kind; let tip = '';
  if (kind === 'food') tip = `可食用：恢复饱腹（当前 ${Math.floor(S.hunger)}%）`;
  else if (kind === 'med') tip = '可使用：需要短时引导，受击会打断且不消耗';
  else if (id === 'book') tip = `可阅读：经验 +${30 + S.attrs.int * 3} · 休息 +6 · 耗时 2 分钟`;
  else if (/^ammo|^bolt$/.test(id)) tip = '不可直接使用 · 可用于装填 / 制作弹药盒';
  else if (kind === 'mat') tip = '不可直接使用 · 可用于制作 / 维修 / 设施升级';
  else if (kind === 'tool') tip = '不可直接使用 · 开锁时自动选用';
  else if (kind === 'bp') tip = '不可直接使用 · 制作对应护具时自动解锁';
  else if (kind === 'quest') tip = '任务物品 · 不可丢弃';
  text(tip, x + 16, y + 106 + Math.min(4, lines.length) * 17 + 6, '#8fd0a8', 11.5, 'left', 600);
  let by = y + h - 4; const bh = 34, gap = 6;
  const ask = S.dropAsk === (src + '|' + id);
  by -= bh; v5Btn('v7_drop', null, x + 14, by, (w - 34) / 2, bh, ask ? '确认丢弃？[G]' : '丢弃 [G]', ask ? 'red' : '', false, 13);
  v5Btn('v7_split', null, x + 14 + (w - 28) / 2 + 2, by, (w - 34) / 2, bh, hasStash ? (src === 'stash' ? '取出/存入一半 [⇧]' : '存一半 [⇧]') : '拆分丢一半 [⇧]', '', have < 2, 12.5);
  by -= bh + gap;
  const _atStash = (typeof v15AtStash === 'function') ? v15AtStash() : S.sceneId === 'safehouse';
  if (hasStash && !_atStash && src === 'bag') { text('需回到安全屋储物箱才能存入（不能远程存取）', x + w / 2, by + 21, '#93a3b0', 11.5, 'center', 600); by -= bh + gap; }
  if (hasStash && (src === 'stash' || _atStash)) {
    const bw3 = (w - 40) / 3;
    if (src === 'stash') {
      v5Btn('v7_tr', id + '|1|out', x + 14, by, bw3, bh, '取出 1', 'blue', false, 12.5);
      v5Btn('v7_tr', id + '|all|out', x + 14 + bw3 + 6, by, bw3, bh, '全部取出', 'blue', false, 12.5);
    } else {
      v5Btn('v7_tr', id + '|1|in', x + 14, by, bw3, bh, '存入 1', 'blue', false, 12.5);
      v5Btn('v7_tr', id + '|all|in', x + 14 + bw3 + 6, by, bw3, bh, '全部存入', 'blue', false, 12.5);
    }
    by -= bh + gap;
  }
  v5Btn('v7_use', null, x + 14, by, w - 28, bh, kind === 'food' ? '进食 / 使用 [F]' : kind === 'med' ? '使用 [F]' : id === 'book' ? '阅读 [F]' : '不可直接使用 [F]', 'ok', false, 13.5);
  by -= bh + gap;
  const _bw1 = (w - 34) * 0.56, _bw2 = (w - 34) - _bw1 - 4;
  v5Btn('v7_equip', null, x + 14, by, _bw1, 28, '装备/替换 [E]', '', true, 11);
  v5Btn('v9_bind', null, x + 14 + _bw1 + 4, by, _bw2, 28, '绑定快捷栏', 'blue', false, 11);
  if (typeof v13ItemExtra === 'function') v13ItemExtra(x, y, w, h, src, id);
}

// ------------------------------ 4) 装备护具页（快捷操作 / 槽位总览 + 详情对比） ------------------------------
function drawV7EquipPanel(bx, by, bw, bh) {
  const dw = 330; const lw = bw - dw - 10; const rx = bx + lw + 10;
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bx, by, lw, bh, 10); ctx.fill();
  // —— 武器列表 ——
  text(`武器（装备后仍占背包格与负重 · 装备栏只是引用当前装备）`, bx + 10, by + 16, '#ffe2b0', 12.5, 'left', 800);
  const owned = (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS).filter(id => S.weapons[id] && S.weapons[id].owned);
  const armorBlockH = 178;   // 护具槽 + 备用护具区
  const listTop = by + 24; const listH = Math.max(70, bh - 24 - armorBlockH - 6);
  const rowH = 33; const maxRows = Math.floor((listH - 6) / rowH);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; rr(bx + 6, listTop, lw - 12, listH, 8); ctx.fill();
  // 徒手行
  {
    const cur = S.weaponId === 'fists'; const y = listTop + 3; const x = bx + 10, w0 = lw - 20;
    ctx.fillStyle = cur ? 'rgba(210,164,70,0.20)' : 'rgba(255,255,255,0.04)'; rr(x, y, w0, rowH - 3, 7); ctx.fill();
    if (cur) { ctx.strokeStyle = 'rgba(255,214,120,0.8)'; ctx.lineWidth = 1.5; rr(x, y, w0, rowH - 3, 7); ctx.stroke(); }
    ctx.save(); ctx.translate(x + 24, y + 15); ctx.scale(0.42, 0.42); drawWeaponIcon('fists', 0, 0, 60); ctx.restore();
    text('徒手 · 赤手空拳', x + 48, y + 19, '#e8d2b0', 12.5, 'left', 800);
    text('0 格 · 0 kg · 不耗耐久', x + 150, y + 19, '#9fb4c2', 10.5, 'left', 600);
    if (cur) text('已装备 / 使用中', x + w0 - 8, y + 19, '#ffd66a', 11.5, 'right', 900);
    else v5Btn('v8_equip_fists', null, x + w0 - 70, y + 4, 62, 24, '收拳', 'ok', false, 11.5);
    hot.push({ id: 'v12_eqsel', payload: 'w:fists', x: x + 2, y, w: w0 - 78, h: rowH - 3, disabled: false });
  }
  const off = owned.length > maxRows - 1 ? 0 : 0; const visN = Math.min(owned.length, maxRows - 1);
  // 选中的武器自动可见（超出可视行时优先保证可见）
  let selW = V12.eqSel;
  let start = 0; if (typeof selW === 'string' && selW.startsWith('w:')) { const si = owned.indexOf(selW.slice(2)); if (si >= visN) start = si - visN + 1; }
  for (let i = 0; i < visN; i++) {
    const id = owned[start + i]; const w = WEAPONS[id], st = S.weapons[id]; const cur = id === S.weaponId;
    const y = listTop + 3 + (i + 1) * rowH; const x = bx + 10, w0 = lw - 20;
    const selHere = selW === 'w:' + id;
    ctx.fillStyle = cur ? 'rgba(210,164,70,0.20)' : selHere ? 'rgba(110,170,220,0.16)' : 'rgba(255,255,255,0.04)'; rr(x, y, w0, rowH - 4, 7); ctx.fill();
    if (cur) { ctx.strokeStyle = 'rgba(255,214,120,0.8)'; ctx.lineWidth = 1.5; rr(x, y, w0, rowH - 4, 7); ctx.stroke(); }
    else if (selHere) { ctx.strokeStyle = 'rgba(130,200,255,0.7)'; ctx.lineWidth = 1.3; rr(x, y, w0, rowH - 4, 7); ctx.stroke(); }
    ctx.save(); ctx.translate(x + 24, y + 15); ctx.scale(0.44, 0.44); drawWeaponIcon(id, 0, 0, 60); ctx.restore();
    const durM = wDurMax(id); const dr = clamp(st.dur / Math.max(0.1, durM), 0, 1);
    text(w.name, x + 48, y + 19, cur ? '#ffd66a' : (QUAL_COL[st.lv] || '#e8eef2'), 12.5, 'left', 800);
    text(`${QUAL[st.lv]} · 评分 ${nf1(v12WeaponScore(id))} · ${v12WeaponGrids(id)} 格 · ${nf1(w.weight)}kg`, x + 132, y + 19, '#9fb4c2', 10, 'left', 600);
    // 右侧：耐久条 + 耐久数字（右对齐，留足按钮宽度，修复裁切）
    const btnW = 62, btnX = x + w0 - btnW - 6;
    const bxT = btnX - 116; bar(bxT, y + 16, 46, 6, dr, dr < 0.25 || st.dur <= 0.0001 ? '#ff7a5a' : '#7fd8a8');
    text(`${nf1(st.dur)}/${nf1(durM)}`, btnX - 6, y + 20, (dr < 0.3 ? '#ff9a7a' : '#9fb4c2'), 10, 'right', 700);
    if (cur) { ctx.fillStyle = 'rgba(255,214,106,0.16)'; rr(btnX, y + 4, btnW, 24, 6); ctx.fill(); text('使用中', btnX + btnW / 2, y + 20, '#ffd66a', 10.5, 'center', 900); }
    else v5Btn('v7_equip_w', id, btnX, y + 4, btnW, 24, (w.kind === 'melee' && st.dur <= 0.0001) ? '破损/装备' : '装备', 'ok', false, 10.5);
    hot.push({ id: 'v12_eqsel', payload: 'w:' + id, x: x + 2, y, w: w0 - btnW - 14, h: rowH - 4, disabled: false });
  }
  if (!owned.length) text('没有武器（可赤手空拳，按 V 切换）', bx + 16, listTop + 46, '#6f8090', 12, 'left', 600);
  if (owned.length > visN) text(`… 共 ${owned.length} 把（按 Q / X / 滚轮循环切换；列表随选中自动滚动）`, bx + 14, listTop + listH - 5, '#7f93a4', 10, 'left', 600);
  // —— 护具槽（2×2 总览） ——
  let ay2 = by + bh - armorBlockH + 2;
  text(`护具槽位总览（与背包格实时同步 · 装备后仍占格计重）· 护甲 ${nf1(gearStats().armor)} · 防咬 ${nf1(biteTotal())} · 评分 ${nf1(gearScore())}`, bx + 10, ay2 + 12, '#ffe2b0', 11.5, 'left', 800);
  const cw2 = Math.floor((lw - 24) / 2), ch2 = 34; ay2 += 20;
  for (let i = 0; i < ARMOR_SLOTS.length; i++) {
    const slot = ARMOR_SLOTS[i]; const inst = S.gear[slot]; const x = bx + 8 + (i % 2) * (cw2 + 8), y = ay2 + Math.floor(i / 2) * (ch2 + 4);
    const key = 'a:eq:' + slot; const selHere = V12.eqSel === key;
    ctx.fillStyle = selHere ? 'rgba(110,170,220,0.16)' : 'rgba(255,255,255,0.045)'; rr(x, y, cw2, ch2, 7); ctx.fill();
    if (selHere) { ctx.strokeStyle = 'rgba(130,200,255,0.7)'; ctx.lineWidth = 1.2; rr(x, y, cw2, ch2, 7); ctx.stroke(); }
    text(SLOT_NAMES[slot], x + 8, y + 13, '#8fa0ac', 10.5, 'left', 700);
    if (!inst) text('空（未装备）', x + 8, y + 28, '#6f8090', 12, 'left', 700);
    else {
      const d = ARMOR_DEFS[inst.def]; const mx = durMaxOf(inst); const pr = clamp(inst.dur / Math.max(0.1, mx), 0, 1);
      ctx.save(); ctx.translate(x + 58, y + 17); ctx.scale(0.6, 0.6); drawGearIcon(inst.def, 0, 0, 36); ctx.restore();
      text(d.name, x + 78, y + 14, RARITY_COL[d.rarity] || '#e8eef2', 11.5, 'left', 800);
      text(`已装备/使用中 · ${nf1(inst.dur)}/${nf1(mx)} · ${v12ArmorGrids(inst)} 格`, x + 78, y + 27, '#9fb4c2', 9.8, 'left', 600);
      bar(x + cw2 - 62, y + 22, 34, 5, pr, pr < 0.25 ? '#ff7a5a' : '#7fd8a8');
      v5Btn('v7_unequip_a', slot, x + cw2 - 26, y + 5, 22, 24, '卸', '', false, 10.5);
      hot.push({ id: 'v12_eqsel', payload: key, x: x + 2, y, w: cw2 - 30, h: ch2, disabled: false });
    }
  }
  // —— 备用护具（背包内，占用背包格） ——
  let ry = ay2 + 2 * (ch2 + 4) + 4;
  const bag = v7ArmorBag();
  text(`备用护具（在背包格中占格计重）${bag.length} 件 · 点击查看详情`, bx + 10, ry + 10, '#ffe2b0', 11, 'left', 800);
  ry += 16; const maxA = Math.max(1, Math.floor((by + bh - ry - 4) / 26));
  const aStart = Math.max(0, bag.length - maxA);
  if (!bag.length) text('（空）换下 / 次优的护具会进入背包备用格，可随时换上或拆解（拆解返还零件 / 布料 / 废铁 / 胶带）', bx + 14, ry + 12, '#6f8090', 10.5, 'left', 600);
  for (let i = aStart; i < bag.length; i++) {
    const inst = bag[i]; const d = ARMOR_DEFS[inst.def]; if (!d) continue; const y = ry + (i - aStart) * 26; const key = 'a:' + i; const selHere = V12.eqSel === key;
    ctx.fillStyle = selHere ? 'rgba(110,170,220,0.16)' : 'rgba(255,255,255,0.04)'; rr(bx + 8, y, lw - 16, 24, 6); ctx.fill();
    ctx.save(); ctx.translate(bx + 22, y + 12); ctx.scale(0.46, 0.46); drawGearIcon(inst.def, 0, 0, 36); ctx.restore();
    text(`${d.name} · ${SLOT_NAMES[d.slot]} · ${nf1(inst.dur)}/${nf1(durMaxOf(inst))} · ${v12ArmorGrids(inst)}格 ${nf1(v12ArmorWeight(inst))}kg`, bx + 36, y + 16, RARITY_COL[d.rarity] || '#d8e2ea', 10.5, 'left', 700);
    v5Btn('v8_salvage_a', String(i), bx + lw - 116, y + 1, 50, 22, '拆解', '', false, 10.5);
    v5Btn('v7_equip_a', i, bx + lw - 62, y + 1, 50, 22, '换上', 'ok', false, 10.5);
    hot.push({ id: 'v12_eqsel', payload: key, x: bx + 8, y, w: lw - 128, h: 24, disabled: false });
  }
  // —— 右侧详情（默认显示当前武器） ——
  const sel = V12.eqSel || ('w:' + S.weaponId);
  if (String(sel).startsWith('a:')) v12DrawArmorDetail(rx, by, dw, bh, sel);
  else v12DrawWeaponDetail(rx, by, dw, bh, sel, { src: 'equip', actions: true });
}

// ------------------------------ 5) 仓库页（+ 一键存入材料） ------------------------------
function drawV7StashPanel(bx, by, bw, bh) {
  const dw = 286; const colGap = 10; const cw = Math.floor((bw - dw - colGap * 2) / 2);
  const lx = bx, mxx = bx + cw + colGap, dx = bx + bw - dw;
  const cat = S.safeCat || 'all'; const cdef = V7_CATS.find(c => c.id === cat) || V7_CATS[0];
  let cx0 = bx;
  for (const c of V7_CATS) { const w2 = Math.max(52, 24 + c.name.length * 11); uiButton('v7cat', c.id, cx0, by, w2, 26, c.name, { active: cat === c.id, fs: 11, col: cat === c.id ? undefined : 'rgba(42,56,70,0.88)' }); cx0 += w2 + 4; }
  v5Btn('v7_tidy', 'stash', dx - 4, by, 82, 26, '整理储物箱', 'blue', false, 11.5);
  const ly = by + 34, lh = bh - 60;
  // 左：储物箱
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(lx, ly, cw, lh, 10); ctx.fill();
  text(`储物箱 ${stashUsed()}/${stashCap()}`, lx + 10, ly + 18, '#ffe2b0', 12.5, 'left', 800);
  // v12：一键存入材料（材料 / +弹药 / 全部非装备 开关）
  v5Btn('v12_deposit', 'mat', lx + 92, ly + 5, 100, 23, '一键存入材料', 'blue', false, 10.2);
  uiButton('v12_dep_ammo', null, lx + 196, ly + 5, 56, 23, '+弹药', { active: V12.depAmmo, fs: 10.2 });
  uiButton('v12_dep_all', null, lx + 256, ly + 5, 60, 23, '全非装备', { active: V12.depAll, fs: 9.8 });
  const sk = Object.keys(S.stash).filter(k => (S.stash[k] || 0) > 0 && ITEMS[k] && cdef.match(k));
  sk.sort((a, b) => (ITEM_ORDER.indexOf(a) + 1 || 99) - (ITEM_ORDER.indexOf(b) + 1 || 99));
  const rows = Math.floor((lh - 34 - 30) / 35); const sshow = sk.slice(0, rows);
  if (!sk.length) text('储物箱空着 —— 把暂时用不上的物资存进来', lx + cw / 2, ly + 60, '#6f8090', 12.5, 'center', 600);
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
  v19TextFit('一键存入：零件/布料/废铁/胶带/木材/电子元件/化学品 → 储物箱；任务道具、钥匙、书籍纸张、医疗/食物、工具、图纸与当前装备默认保留', bx + 2, by + bh - 5, bw - 4, '#6f8090', 10.2, 600, 'left', 8.6);
  v7ItemDetail(dx, by, dw, bh, (S.invSrc === 'stash' ? 'stash' : 'bag'), true);
}

// ------------------------------ 6) 天赋树（三子页 + 连线 + 右侧详情 + 晋升路线图） ------------------------------
function v12ScaleDesc(desc, r) {
  if (r <= 0) return String(desc).replace(/\/层/g, '');
  let s = String(desc).replace(/([+−\-])(\d+(?:\.\d+)?)(%?)(\/层)/g, (mm, sg, n, p) => sg + nf1(parseFloat(n) * r) + p);
  return s.replace(/\/层/g, '');
}
function v12Benefit(t, r) {
  if (r <= 0) return '尚未学习（0/' + t.max + ' 层）';
  if (t.id === 'gen_light') return `负重 +${nf1(3 * r)} kg · 移速 +${nf1(2 * r)}% · 背包 +${r} 格`;
  if (t.id === 'gen_tough') return `负重上限 +${nf1(2 * r)} kg · 背包 +${r} 格`;
  if (t.id === 'gen_read') return `阅读经验 +${nf1(15 * r)}% · 首次阅读额外奖励 +${nf1(10 * r)}%`;
  if (t.id === 'gen_repair') return `近战耐久损耗 −${nf1(10 * r)}% · 维修零件消耗 −${nf1(8 * r)}%`;
  if (t.id === 'gen_diet') return `饱腹消耗 −${nf1(8 * r)}%`;
  if (t.id === 'gen_scavenge') return `搜刮耗时 −${nf1(12 * r)}% · 书籍/笔记发现率 +${nf1(6 * r)}%`;
  if (t.id === 'gen_bandage') return `医疗读条 −${nf1(10 * r)}% · 低血急救额外 −${nf1(5 * r)}%`;
  if (t.id === 'gen_ammoget') return `搜刮弹药概率 +${nf1(10 * r)}%`;
  if (t.id === 'gen_night') return `夜间视野 +${nf1(12 * r)}% · 尸潮预警提前 +${nf1(8 * r)}s · 噪音 −${nf1(6 * r)}%`;
  return v12ScaleDesc(t.desc, r) + (t.max > 1 ? `（${r}/${t.max} 层）` : '');
}
function v12TIcon(t) { return (t.name || '?').slice(0, 1); }
function v12TalentCard(t, x, y, w, h, compact) {
  const st = talentState(t.id); const rank = st.rank; const maxed = rank >= t.max;
  const sel = V12.sel === t.id; const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  const learned = rank > 0;
  ctx.fillStyle = st.ok ? 'rgba(60,150,160,0.14)' : maxed ? 'rgba(206,160,66,0.16)' : learned ? 'rgba(206,160,66,0.10)' : hov ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = sel ? '#ffd66a' : st.ok ? 'rgba(110,220,230,0.65)' : maxed ? 'rgba(255,214,106,0.6)' : 'rgba(255,255,255,0.10)'; ctx.lineWidth = sel ? 1.9 : 1.2; rr(x, y, w, h, 8); ctx.stroke();
  // 图标
  const col = maxed ? '#ffd66a' : st.ok ? '#6fdce6' : learned ? '#c8a24a' : '#7a8a96';
  v12Badge(v12TIcon(t), x + 17, y + 17, 11, col);
  const nmCol = maxed ? '#ffe2a8' : learned ? '#ffe2a8' : st.ok ? '#e8f6f8' : '#9aa8b2';
  text(t.name, x + 33, y + 16, nmCol, 12.5, 'left', 800);
  text(`${rank}/${t.max}`, x + w - 8, y + 16, maxed ? '#ffd66a' : learned ? '#ffd66a' : '#8fa0ac', 11.5, 'right', 800);
  // 层数点
  for (let k = 0; k < t.max; k++) { ctx.fillStyle = k < rank ? '#ffd66a' : 'rgba(255,255,255,0.12)'; rr(x + 33 + k * 11, y + 21, 8, 4, 2); ctx.fill(); }
  // 1 行核心效果
  const eff = v12ScaleDesc(t.desc, Math.max(1, rank)).split('·')[0].trim();
  let effTxt = eff; ctx.save(); ctx.font = `600 10px ${FONT}`; while (effTxt.length > 2 && ctx.measureText(effTxt).width > w - 66) effTxt = effTxt.slice(0, -2); ctx.restore();
  text(effTxt, x + 8, y + 38, learned ? '#b8c8d2' : '#7c8c98', 10, 'left', 600);
  // 状态行
  let sTxt = '', sCol = '#8a96a2';
  if (maxed) { sTxt = '★ 已满'; sCol = '#ffd66a'; }
  else if (st.ok) { sTxt = '◆ 可学习'; sCol = '#6fdce6'; }
  else if (learned) { sTxt = '可继续提升'; sCol = '#c8b070'; }
  else { sTxt = st.reason === '天赋点不足' ? '点数不足' : (st.reason.length > 12 ? st.reason.slice(0, 12) + '…' : st.reason); sCol = '#8a96a2'; }
  if (!compact) text(sTxt, x + 8, y + h - 8, sCol, 9.8, 'left', 700);
  // 热区：先整卡选中，再叠「学习」小按钮（最后 push 的优先命中）
  hot.push({ id: 'v12_tsel', payload: t.id, x, y, w, h, disabled: false });
  if (!compact && st.ok && h >= 58) {
    const bw2 = 46, bh2 = 17, bx2 = x + w - bw2 - 5, by2 = y + h - bh2 - 4;
    ctx.fillStyle = 'rgba(110,220,230,0.22)'; rr(bx2, by2, bw2, bh2, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(110,220,230,0.7)'; ctx.lineWidth = 1; rr(bx2, by2, bw2, bh2, 5); ctx.stroke();
    text('+ 学习', bx2 + bw2 / 2, by2 + 12.5, '#c8f4f8', 9.8, 'center', 800);
    hot.push({ id: 'talent_buy', payload: t.id, x: bx2, y: by2, w: bw2, h: bh2, disabled: false });
  }
}
function v12TalentLink(r, t, col) {
  // 从 r 卡到 t 卡画折线 + 箭头（金色已学 / 青色可学 / 灰色锁定）
  const x1 = r.x + r.w / 2, y1 = r.y + r.h, x2 = t.x + t.w / 2, y2 = t.y - 2;
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.7; ctx.beginPath();
  if (Math.abs(x1 - x2) < 4) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
  else { const my = (y1 + y2) / 2; ctx.moveTo(x1, y1); ctx.lineTo(x1, my); ctx.lineTo(x2, my); ctx.lineTo(x2, y2); }
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2 + 4); ctx.lineTo(x2 - 4.5, y2 - 3); ctx.lineTo(x2 + 4.5, y2 - 3); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function v12LinkCol(t) { const st = talentState(t.id); const rank = v5T(t.id); return rank >= t.max ? 'rgba(255,214,106,0.9)' : rank > 0 ? 'rgba(255,200,90,0.8)' : st.ok ? 'rgba(110,220,230,0.75)' : 'rgba(110,125,140,0.4)'; }
function v12TalentDetail(x, y, w, h, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  if (!t) { text('点击天赋卡片查看详情', x + w / 2, y + 40, '#7f93a4', 12.5, 'center', 700); return; }
  const st = talentState(t.id); const rank = st.rank;
  ctx.fillStyle = 'rgba(0,0,0,0.26)'; rr(x + 10, y + 10, w - 20, 54, 9); ctx.fill();
  const col = st.ok ? '#6fdce6' : rank >= t.max ? '#ffd66a' : rank > 0 ? '#c8a24a' : '#7a8a96';
  v12Badge(v12TIcon(t), x + 34, y + 37, 17, col);
  text(t.name, x + 60, y + 30, '#ffe8c0', 16, 'left', 800);
  const kindTxt = t.tree === 'gen' ? '通用天赋' : t.tree === 'spec' ? `专精 · ${v12SpecName(t.spec)}` : t.tree === 'adv' ? `终极 · ${v12AdvName(t.adv)}` : `职业 · ${v11ClassDef(t.cls).name}`;
  text(`${kindTxt} · 第 ${(t.tier || 0) + 1} 层（${V11_TIER_NAME[t.tier || 0]}）· ${rank}/${t.max}`, x + 60, y + 47, '#9fb4c2', 10.5, 'left', 600);
  let ty = y + 82;
  text('完整效果', x + 14, ty, '#8fa0ac', 10.5, 'left', 700); ty += 16;
  for (const ln of wrapLines(t.desc, w - 30, 12, 600).slice(0, 3)) { text(ln, x + 14, ty, '#d8e2ea', 12, 'left', 600); ty += 16; }
  ty += 4;
  // 前置条件
  text('前置条件', x + 14, ty, '#8fa0ac', 10.5, 'left', 700); ty += 16;
  const reqs = t.reqs || (t.req ? [t.req] : []);
  if (t.tree === 'spec') { const ok = S.v12 && S.v12.spec === t.spec; text(`${ok ? '✓' : '✗'} 已一转晋升「${v12SpecName(t.spec)}」`, x + 14, ty, ok ? '#8fd0a8' : '#8a96a2', 11, 'left', 600); ty += 15; }
  if (t.tree === 'adv') { const ok = S.v12 && S.v12.adv === t.adv; text(`${ok ? '✓' : '✗'} 已二转晋升「${v12AdvName(t.adv)}」`, x + 14, ty, ok ? '#8fd0a8' : '#8a96a2', 11, 'left', 600); ty += 15; }
  if (t.tree === 'cls') { const ok = S.cls === t.cls; text(`${ok ? '✓' : '✗'} 职业为「${v11ClassDef(t.cls).name}」`, x + 14, ty, ok ? '#8fd0a8' : '#8a96a2', 11, 'left', 600); ty += 15; }
  if (!reqs.length) { text('✓ 无前置', x + 14, ty, '#8fd0a8', 11, 'left', 600); ty += 15; }
  for (const r of reqs) { const rt = TALENT_BY_ID[r[0]]; const have = v5T(r[0]); const ok = have >= r[1]; text(`${ok ? '✓' : '✗'} ${rt ? rt.name : r[0]} ${have}/${r[1]} 层`, x + 14, ty, ok ? '#8fd0a8' : '#ff9a8a', 11, 'left', 600); ty += 15; }
  ty += 4;
  // 当前 / 下一层收益
  text('当前层收益', x + 14, ty, '#8fa0ac', 10.5, 'left', 700); ty += 16;
  for (const ln of wrapLines(v12Benefit(t, rank), w - 30, 11.5, 700).slice(0, 2)) { text(ln, x + 14, ty, rank > 0 ? '#ffe2a8' : '#7c8c98', 11.5, 'left', 700); ty += 15; }
  ty += 4;
  if (rank < t.max) {
    text('下一层收益', x + 14, ty, '#8fa0ac', 10.5, 'left', 700); ty += 16;
    for (const ln of wrapLines(v12Benefit(t, rank + 1), w - 30, 11.5, 700).slice(0, 3)) { text(ln, x + 14, ty, '#9fe0e8', 11.5, 'left', 700); ty += 15; }
  }
  // 底部按钮 / 状态
  const byy = y + h - 44;
  if (st.ok) v5Btn('talent_buy', t.id, x + 12, byy, w - 24, 34, `学习（消耗 1 点）  ${rank}/${t.max}`, 'gold', false, 13);
  else { ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(x + 12, byy, w - 24, 34, 8); ctx.fill(); text(rank >= t.max ? `★ 已满 ${rank}/${t.max}` : `✘ ${st.reason}`, x + w / 2, byy + 22, rank >= t.max ? '#ffd66a' : '#9aa8b2', 12, 'center', 800); }
  text(`可用天赋点 ${S.talentPoints || 0} · 下一次获得等级 Lv.${v12NextPointLevel()}`, x + w / 2, byy - 8, '#8fa0ac', 10.5, 'center', 600);
}
function v12DrawPromoPage(bx, by, bw, bh) {
  const dw = 318; const lw = bw - dw - 10; const rx = bx + lw + 10;
  const cls = v11ClassDef(S.cls); const specs = V12_CLS_SPECS[S.cls] || [];
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bx, by, lw, bh, 10); ctx.fill();
  // 当前路径
  const sd = v12SpecDef(), ad = v12AdvDef();
  text(`当前路径：${cls.name}${sd ? ' → ' + sd.name : ' → （未一转）'}${ad ? ' → ' + ad.name : (sd ? ' → （未二转）' : '')}`, bx + 10, by + 16, '#ffe2b0', 12.5, 'left', 800);
  // 路线图：col1 基础职业 | col2 两条一转 | col3 四条二转
  const top = by + 26; const col1W = Math.min(140, Math.floor(lw * 0.2)); const col2W = Math.min(156, Math.floor(lw * 0.24)); const col3W = lw - col1W - col2W - 28;
  const x1 = bx + 8, x2 = x1 + col1W + 14, x3 = x2 + col2W + 14;
  text('基础职业 Lv.1~9', x1, top + 10, '#9fb4c2', 10, 'left', 700);
  text('一转专精 Lv.10（二选一）', x2, top + 10, '#9fd4e8', 10, 'left', 700);
  text('二转高阶 Lv.20+（每条一转二选一）', x3, top + 10, '#ffc88a', 10, 'left', 700);
  const gy = top + 18; const baseH = 76;
  // 基础职业节点
  {
    const key = 'base'; const selN = V12.node === key;
    ctx.fillStyle = 'rgba(255,214,106,0.10)'; rr(x1, gy + 26, col1W, baseH, 9); ctx.fill();
    ctx.strokeStyle = selN ? '#ffd66a' : cls.col; ctx.lineWidth = selN ? 2 : 1.4; rr(x1, gy + 26, col1W, baseH, 9); ctx.stroke();
    v11DrawClassBadge(cls, x1 + 22, gy + 46, 14, cls.col);
    text(cls.name, x1 + 42, gy + 44, cls.col, 12, 'left', 800);
    text('当前基础职业', x1 + 42, gy + 59, '#9fb4c2', 9.5, 'left', 600);
    for (const ln of wrapLines(cls.perk, col1W - 14, 9.5, 600).slice(0, 2)) text(ln, x1 + 8, gy + 74 + (ln === wrapLines(cls.perk, col1W - 14, 9.5, 600)[0] ? 0 : 11), '#8fa0ac', 9.5, 'left', 600);
  }
  // 两条一转
  const specH = 86; const specGap = 18; const specY = i => gy + 8 + i * (specH + specGap);
  const advH = 52; const advGap = 8;
  specs.forEach((sp, i) => {
    const y = specY(i); const done = S.v12 && S.v12.spec === sp.id; const chk = v12CanPromote(sp.id); const selN = V12.node === sp.id;
    const col = done ? '#ffd66a' : chk.ok ? '#6fdce6' : 'rgba(120,136,150,0.9)';
    // 连线：基础 → 一转
    ctx.save(); ctx.strokeStyle = done ? 'rgba(255,214,106,0.85)' : chk.ok ? 'rgba(110,220,230,0.7)' : 'rgba(110,125,140,0.4)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x1 + col1W, gy + 26 + baseH / 2); ctx.bezierCurveTo(x1 + col1W + 10, gy + 26 + baseH / 2, x2 - 10, y + specH / 2, x2, y + specH / 2); ctx.stroke(); ctx.restore();
    ctx.fillStyle = done ? 'rgba(206,160,66,0.16)' : chk.ok ? 'rgba(60,150,160,0.14)' : 'rgba(255,255,255,0.035)'; rr(x2, y, col2W, specH, 9); ctx.fill();
    ctx.strokeStyle = selN ? '#ffd66a' : col; ctx.lineWidth = selN ? 2 : 1.3; rr(x2, y, col2W, specH, 9); ctx.stroke();
    v12Badge(sp.badge, x2 + 20, y + 20, 12, col);
    text(sp.name, x2 + 38, y + 17, done ? '#ffe2a8' : chk.ok ? '#c8f4f8' : '#c8d2da', 12.5, 'left', 800);
    text(sp.role, x2 + 38, y + 31, '#8fa0ac', 9.2, 'left', 600);
    const pl = wrapLines(sp.passive, col2W - 14, 9.5, 600).slice(0, 2); pl.forEach((ln, k) => text(ln, x2 + 8, y + 48 + k * 12, '#b8c8d2', 9.5, 'left', 600));
    text(done ? '✓ 已晋升' : chk.ok ? '◆ 可晋升' : '🔒 未满足', x2 + col2W - 8, y + 17, done ? '#ffd66a' : chk.ok ? '#6fdce6' : '#7a8a96', 9.8, 'right', 800);
    hot.push({ id: 'v12_node', payload: sp.id, x: x2, y, w: col2W, h: specH, disabled: false });
    // 二转
    sp.advDefs.forEach((a, j) => {
      const ay = y + j * (advH + advGap); const aDone = S.v12 && S.v12.adv === a.id; const aSpecDone = done; const aChk = v12CanPromote(a.id); const aSel = V12.node === a.id;
      const acol = aDone ? '#ffd66a' : aChk.ok ? '#6fdce6' : aSpecDone ? 'rgba(200,180,120,0.85)' : 'rgba(115,130,145,0.75)';
      ctx.save(); ctx.strokeStyle = aDone ? 'rgba(255,214,106,0.85)' : aChk.ok ? 'rgba(110,220,230,0.7)' : 'rgba(110,125,140,0.4)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x2 + col2W, y + specH / 2); ctx.bezierCurveTo(x2 + col2W + 10, y + specH / 2, x3 - 8, ay + advH / 2, x3, ay + advH / 2); ctx.stroke(); ctx.restore();
      ctx.fillStyle = aDone ? 'rgba(206,160,66,0.16)' : aChk.ok ? 'rgba(60,150,160,0.14)' : 'rgba(255,255,255,0.03)'; rr(x3, ay, col3W, advH, 8); ctx.fill();
      ctx.strokeStyle = aSel ? '#ffd66a' : acol; ctx.lineWidth = aSel ? 2 : 1.2; rr(x3, ay, col3W, advH, 8); ctx.stroke();
      v12Badge(a.badge, x3 + 17, ay + 18, 10, acol);
      text(a.name, x3 + 33, ay + 16, aDone ? '#ffe2a8' : aChk.ok ? '#c8f4f8' : '#b8c4ce', 11.5, 'left', 800);
      text(aDone ? '✓ 已晋升' : aChk.ok ? '◆ 可晋升' : '未解锁', x3 + col3W - 7, ay + 16, aDone ? '#ffd66a' : aChk.ok ? '#6fdce6' : '#6f7f8c', 9.2, 'right', 800);
      const ul = wrapLines('终极：' + a.ult.name + ' — ' + a.passive, col3W - 38, 8.8, 600).slice(0, 2); ul.forEach((ln, k) => text(ln, x3 + 33, ay + 29 + k * 10.5, '#8fa0ac', 8.8, 'left', 600));
      hot.push({ id: 'v12_node', payload: a.id, x: x3, y: ay, w: col3W, h: advH, disabled: false });
    });
  });
  // 右：详情
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(rx, by, dw, bh, 10); ctx.fill();
  let node = V12.node; if (!node || node === 'base' || !(V12_SPEC_BY_ID[node] || V12_ADV_BY_ID[node])) node = (specs[0] && (v12CanPromote(specs[0].id).ok && !sd ? specs[0].id : specs.find(s => v12CanPromote(s.id).ok) || specs[0].id)) || null;
  text('专精晋升', rx + 12, by + 18, '#ffe2b0', 13.5, 'left', 800);
  if (!node) return;
  const isSpec = !!V12_SPEC_BY_ID[node];
  const def = isSpec ? V12_SPEC_BY_ID[node] : V12_ADV_BY_ID[node];
  let ty = by + 36;
  const col = '#ffd66a';
  v12Badge(def.badge, rx + 26, ty + 16, 16, col);
  text(def.name, rx + 50, ty + 10, col, 15, 'left', 800);
  text(`${isSpec ? '一转专精' : '二转高阶'} · ${def.role}`, rx + 50, ty + 27, '#9fb4c2', 10.5, 'left', 600);
  ty += 44;
  text('定位 / 被动加成', rx + 12, ty, '#8fa0ac', 10.5, 'left', 700); ty += 15;
  for (const ln of wrapLines(def.passive, dw - 26, 11.5, 700).slice(0, 3)) { text(ln, rx + 12, ty, '#d8e2ea', 11.5, 'left', 700); ty += 15; }
  ty += 4;
  // 专属天赋 / 终极技能
  text(isSpec ? '专属天赋（3~5 个，含前置）' : '专属终极天赋', rx + 12, ty, '#8fa0ac', 10.5, 'left', 700); ty += 15;
  const list = isSpec ? def.talents : [def.talent];
  for (const t of list) {
    if (ty > by + bh - 128) break;
    text(`· ${t.name}（${v5T(t.id)}/${t.max}）`, rx + 12, ty, '#ffe2a8', 11, 'left', 800); ty += 13.5;
    for (const ln of wrapLines(t.desc, dw - 34, 10.2, 600).slice(0, 2)) { text(ln, rx + 22, ty, '#9fb4c2', 10.2, 'left', 600); ty += 12.5; }
  }
  if (!isSpec) { ty += 2; text(`终极：${def.ult.name} — ${def.ult.desc}`, rx + 12, ty, '#9fe0e8', 10.5, 'left', 700); ty += 14; }
  ty += 4;
  // 条件清单
  const conds = isSpec ? v12SpecConds(def.id) : v12AdvConds(def.id);
  const condTop = Math.max(ty, by + bh - 126);
  text('晋升条件', rx + 12, condTop, '#8fa0ac', 10.5, 'left', 700);
  conds.slice(0, 3).forEach((c, i) => {
    const yy = condTop + 16 + i * 14.5;
    const prog = c.show != null ? c.show : `${c.cur}/${c.need}`;
    const shortTxt = c.txt.length > 17 ? c.txt.slice(0, 16) + '…' : c.txt;
    text(`${c.ok ? '✓' : '✗'} ${shortTxt}  ${prog}`, rx + 12, yy, c.ok ? '#8fd0a8' : '#ff9a8a', 10.6, 'left', 700);
  });
  const chk = v12CanPromote(def.id);
  const byy = by + bh - 44;
  if (chk.ok) v5Btn('v12_promote', def.id, rx + 12, byy, dw - 24, 36, `确认晋升：${def.name}（+1 天赋点）`, 'gold', false, 12.5);
  else { ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(rx + 12, byy, dw - 24, 36, 8); ctx.fill(); text(chk.why.length > 26 ? chk.why.slice(0, 25) + '…' : chk.why, rx + dw / 2, byy + 23, '#9aa8b2', 11, 'center', 700); }
  const rc = v12ResetClassCost(); const hasPath = S.v12 && (S.v12.spec || S.v12.adv);
  v5Btn('v12_reset_cls', null, rx + 12, byy - 32, dw - 24, 26, rc.free ? '重置职业（首次免费 · 返还专精天赋点）' : `重置职业（${rc.pay.book ? '笔记×1' : '零件×3'} · 返还专精天赋点）`, 'blue', !hasPath, 11);
}
function drawTalentPanel(bx, by, bw, bh) {
  const cls = v11ClassDef(S.cls); const tp = S.talentPoints || 0; const spent = v11SpentTalents();
  v12EnsureState(S);
  // —— 页头：可用点数 / 职业徽章与路径 / 洗点（二次确认，右侧） ——
  ctx.fillStyle = 'rgba(255,214,106,0.06)'; rr(bx, by, bw, 42, 9); ctx.fill();
  text(`可用天赋点 ${tp}`, bx + 12, by + 27, tp > 0 ? '#ffd66a' : '#c8d2da', 19, 'left', 900);
  v11DrawClassBadge(cls, bx + 152, by + 21, 14, cls.col);
  const sd = v12SpecDef(), ad = v12AdvDef();
  text(`${cls.name}${sd ? ' → ' + sd.name : ''}${ad ? ' → ' + ad.name : ''}`, bx + 172, by + 18, sd ? '#ffe2a8' : cls.col, 13, 'left', 800);
  text(`${cls.perk}${sd ? ' ｜ ' + sd.passive : ''}${ad ? ' ｜ ' + ad.passive : ''}`, bx + 172, by + 34, '#9fb4c2', 9.8, 'left', 600);
  const rc = v11RespecCost(); const armed = V12.respecArm && gameT <= V12.respecArm;
  const rTxt = armed ? `再点一次确认洗点（返还 ${spent} 点）` : rc.free ? `洗点（首次免费 · 返还 ${spent} 点）` : `洗点（零件2+纸张3 · 返还 ${spent} 点）`;
  uiButton('v12_respec', null, bx + bw - 232, by + 8, 224, 27, rTxt, { disabled: spent <= 0, fs: 11.5, col: armed ? 'rgba(200,80,70,0.95)' : rc.free ? 'rgba(90,150,100,0.95)' : 'rgba(70,100,130,0.95)' });
  // —— 子页签 ——
  const tabs = [['gen', `通用天赋（${TALENTS.filter(t => t.tree === 'gen').length}）`], ['cls', `职业天赋（${cls.name}）`], ['promo', '专精晋升']];
  let tx = bx;
  for (const tb of tabs) { const tw = tb[0] === 'gen' ? 138 : tb[0] === 'cls' ? 156 : 112; uiButton('v12_tab', tb[0], tx, by + 47, tw, 25, tb[1], { active: V12.tab === tb[0], fs: 12, col: V12.tab === tb[0] ? undefined : 'rgba(44,60,74,0.9)' }); tx += tw + 5; }
  text(`当前可用点数 ${tp} / 下一次获得等级 Lv.${v12NextPointLevel()}（还需 ${Math.max(0, v12NextPointLevel() - (S.level || 1))} 级）· 已点 ${spent} 层 · 累计获得 ${(typeof v12EarnedTP === 'function' ? v12EarnedTP() : 1)} 点`, bx + bw - 2, by + 64, '#8fa0ac', 10.5, 'right', 600);
  const cy = by + 78, ch = bh - 78 - 16;
  if (V12.tab === 'promo') { v12DrawPromoPage(bx, cy, bw, ch); }
  else {
    const dw = 300; const lw = bw - dw - 10; const rx = bx + lw + 10;
    if (V12.tab === 'gen') {
      const gen = TALENTS.filter(t => t.tree === 'gen'); const cols = 4, gap = 6; const cw = Math.floor((lw - gap * (cols - 1)) / 4);
      const rowsN = Math.ceil(gen.length / cols); const chh = Math.min(74, Math.floor((ch - 4 * (rowsN - 1)) / rowsN));
      const rects = {};
      for (let i = 0; i < gen.length; i++) { const x = bx + (i % cols) * (cw + gap), y = cy + Math.floor(i / cols) * (chh + 4); rects[gen[i].id] = { x, y, w: cw, h: chh }; }
      // 先画连线
      for (const t of gen) if (t.req && rects[t.req[0]] && rects[t.id]) v12TalentLink(rects[t.req[0]], rects[t.id], v12LinkCol(t));
      for (const t of gen) v12TalentCard(t, rects[t.id].x, rects[t.id].y, cw, chh, false);
      // 分组说明（一行）
      const tips = [['生存', '强健体魄 / 轻装上阵 / 节食耐渴 / 翻箱倒柜'], ['战斗', '近战专精 / 鹰眼 / 沉胆 / 弹药收集'], ['成长', '读书记忆 / 基础维修 / 快速包扎 / 夜行者 · 警觉']];
      let gx = bx; const gy2 = cy + rowsN * (chh + 4) + 2;
      if (gy2 < by + bh - 8) for (const tp2 of tips) { text(`${tp2[0]}：${tp2[1]}`, gx, gy2 + 10, '#6f8494', 9.8, 'left', 600); gx += Math.floor(lw / 3); }
      let sel = V12.sel; if (!sel || !TALENT_BY_ID[sel] || TALENT_BY_ID[sel].tree !== 'gen') sel = gen[0].id;
      v12TalentDetail(rx, cy, dw, ch, TALENT_BY_ID[sel]);
    } else {
      // ---- 职业天赋：基础职业 3 列（入门/进阶/精通）+ 专精天赋条 + 终极 ----
      const cts = TALENTS.filter(t => t.tree === 'cls' && t.cls === S.cls);
      const gap = 8; const colW = Math.floor((lw - gap * 2) / 3);
      const specT = sd ? sd.talents : [];
      const advT = ad ? [ad.talent] : [];
      const hasSpecBlock = specT.length > 0;
      const specBlockH = hasSpecBlock ? (advT.length ? 148 : 96) : 34;
      const baseH = ch - specBlockH;
      const colHead = 16; const chh = Math.min(84, Math.floor((baseH - colHead - 8) / 3));
      const rects = {};
      for (let tier = 0; tier < 3; tier++) {
        const cx = bx + tier * (colW + gap); const list = cts.filter(t => (t.tier || 0) === tier);
        ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(cx, cy, colW, colHead, 4); ctx.fill();
        text(`第 ${tier + 1} 层 · ${V11_TIER_NAME[tier]}`, cx + 8, cy + 12, tier === 0 ? '#bfe8cc' : tier === 1 ? '#ffe2a8' : '#ffb46a', 10.8, 'left', 800);
        if (tier < 2) text('▶', cx + colW + gap / 2, cy + 12, 'rgba(255,214,106,0.6)', 10, 'center', 800);
        for (let i = 0; i < list.length; i++) { const y = cy + colHead + 4 + i * (chh + 4); rects[list[i].id] = { x: cx, y, w: colW, h: chh }; }
      }
      for (const t of cts) { if (!t.req) continue; const r = rects[t.req[0]], c = rects[t.id]; if (r && c) v12TalentLink(r, c, v12LinkCol(t)); }
      for (const t of cts) { const r = rects[t.id]; if (r) v12TalentCard(t, r.x, r.y, r.w, r.h, false); }
      // 专精块
      const sy = cy + baseH + 2;
      ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bx, sy, lw, specBlockH - 4, 8); ctx.fill();
      const selList = [];
      if (hasSpecBlock) {
        const headTxt = `专精 · ${sd.name}（${sd.role}）— 被动：${sd.passive}`;
        text(headTxt.length > 58 ? headTxt.slice(0, 57) + '…' : headTxt, bx + 8, sy + 14, '#ffe2a8', 10.5, 'left', 800);
        const sw = Math.floor((lw - 12 - 18) / 4); const shh = 64;
        const srect = {};
        specT.forEach((t, i) => { srect[t.id] = { x: bx + 6 + i * (sw + 6), y: sy + 20, w: sw, h: shh }; });
        for (const t of specT) {
          const reqs = t.reqs || (t.req ? [t.req] : []);
          for (const rq of reqs) { const r = srect[rq[0]], c = srect[t.id]; if (r && c) v12TalentLink(r, c, v12LinkCol(t)); }
        }
        for (const t of specT) { const r = srect[t.id]; v12TalentCard(t, r.x, r.y, r.w, r.h, false); selList.push(t); }
        if (advT.length) {
          const ay3 = sy + 20 + shh + 8; const t = advT[0];
          text(`二转终极 · ${ad.name}`, bx + 8, ay3 + 14, '#ffd66a', 10.2, 'left', 800);
          const r = { x: bx + 8 + 150, y: ay3, w: sw, h: 42 };
          // 精简版：直接用卡片（compact 不画学习按钮），另配右侧学习
          v12TalentCard(t, r.x, r.y, r.w, r.h, true);
          const stA = talentState(t.id);
          if (stA.ok) v5Btn('talent_buy', t.id, r.x + r.w + 12, ay3 + 5, 96, 28, '学习（1点）', 'gold', false, 11.5);
          else text(stA.reason || '已满', r.x + r.w + 14, ay3 + 24, '#9aa8b2', 11, 'left', 700);
          t._rect = r; selList.push(t);
        }
      } else text('尚未一转：完成晋升后在此解锁「专精专属天赋树」（见「专精晋升」页 · 条件：Lv.10 + 本职业天赋 3 层 + 尸潮存活）', bx + 8, sy + 18, '#7f93a4', 10.8, 'left', 700);
      let sel = V12.sel; if (!sel || !TALENT_BY_ID[sel] || !(TALENT_BY_ID[sel].tree === 'cls' && TALENT_BY_ID[sel].cls === S.cls) && !(selList.some(x => x.id === sel))) sel = cts[0] ? cts[0].id : (selList[0] ? selList[0].id : null);
      v12TalentDetail(rx, cy, dw, ch, sel ? TALENT_BY_ID[sel] : null);
    }
  }
  text('操作提示：点击卡片在右侧查看详情 · 点「学习 / + 学习」消耗 1 点 · 顶部子页签切换 通用 / 职业 / 专精晋升 · 洗点需二次确认 · Y 关闭', bx + 2, by + bh + 12, '#6f8090', 10.2, 'left', 600);
}

// ------------------------------ 7) 后处理：切换动作计时 / 晋升横幅 / HUD 下一把提示 ------------------------------
function v12PostRender() {
  V12.frame++;
  const now = gameT; let dt = now - V12.t0; if (!(dt > 0 && dt < 0.25)) dt = 1 / 60; V12.t0 = now;
  if (V12.sw > 0) V12.sw = Math.max(0, V12.sw - dt);
  if (V12.flash > 0) V12.flash = Math.max(0, V12.flash - dt);
  if (V12.respecArm && now > V12.respecArm) V12.respecArm = 0;
  if (S.phase !== 'playing') return;
  // HUD：当前武器块上方的「下一把可切换武器」提示
  if (!S.panel && !LOCK) {
    const h = v12NextWeaponHint();
    const nmM = h.nextM === 'fists' ? '徒手' : (h.nextM ? WEAPONS[h.nextM].name : '—');
    const nmR = h.nextR ? WEAPONS[h.nextR].name : '—';
    const txt = `Q 近战 → ${nmM}  ·  X 远程 → ${nmR}  ·  V 徒手/收起`;
    ctx.fillStyle = 'rgba(8,11,15,0.66)'; rr(14, H - 130, 336, 22, 6); ctx.fill(); ctx.strokeStyle = 'rgba(120,170,220,0.28)'; ctx.lineWidth = 1; rr(14, H - 130, 336, 22, 6); ctx.stroke();
    text(txt, 22, H - 118.5, '#9fd4ff', 11.5, 'left', 700);
  }
  // HUD：当前职业头衔与职业徽章（晋升后实时换徽章 / 头衔）
  if (!S.panel && !LOCK) {
    const clsD = (typeof v11ClassDef === 'function' ? v11ClassDef(S.cls) : null) || { name: '', col: '#ffd66a', badge: '职' };
    const sd = (S.v12 && S.v12.spec) ? (V12_SPEC_BY_ID[S.v12.spec] || null) : null; const ad = (S.v12 && S.v12.adv) ? (V12_ADV_BY_ID[S.v12.adv] || null) : null;
    const top = ad ? ad : sd; const col = top ? '#ffd66a' : (V12_BADGE_COL[S.cls] || clsD.col || '#ffd66a');
    const badge = top ? top.badge : (clsD.badge || (clsD.name || '职').slice(0, 1));
    const path = ad ? `${sd.name} → ${ad.name}` : sd ? `${sd.name}${sd.role ? ' · ' + sd.role : ''}` : `${clsD.name} · 基础职业`;
    const txtW = Math.ceil(ctx.measureText(path).width || 0);
    ctx.save(); ctx.font = `800 12.5px ${FONT}`; const fullTxt = `Lv.${S.level} · ${path}`; const tw = Math.min(336, Math.max(150, ctx.measureText(fullTxt).width * 1.1 + 46)); ctx.restore();
    ctx.fillStyle = 'rgba(8,11,15,0.66)'; rr(14, H - 156, tw, 22, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,106,0.35)'; ctx.lineWidth = 1; rr(14, H - 156, tw, 22, 6); ctx.stroke();
    v12Badge(badge, 14 + 15, H - 145, 9, col);
    let nm = fullTxt; ctx.save(); ctx.font = `800 12.5px ${FONT}`; while (nm.length > 4 && ctx.measureText(nm).width * 1.1 > tw - 40) nm = nm.slice(0, -2); ctx.restore();
    if (nm !== fullTxt) nm = nm.slice(0, -1) + '…';
    text(nm, 14 + 28, H - 144.5, '#ffe6b0', 11.5, 'left', 800);
  }
  // 晋升 / 重置 短横幅
  if (V12.flash > 0 && V12.flashTxt) {
    const p = 1 - V12.flash / 2.6; const a = clamp(Math.min(p / 0.12, V12.flash / 0.5), 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    const bw2 = Math.min(W - 60, 560), bx2 = (W - bw2) / 2, by2 = 108;
    ctx.fillStyle = 'rgba(10,16,22,0.92)'; rr(bx2, by2, bw2, 58, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,106,0.85)'; ctx.lineWidth = 2; rr(bx2, by2, bw2, 58, 12); ctx.stroke();
    text(V12.flashTxt, W / 2, by2 + 28, '#ffe2a8', 23, 'center', 900);
    text('专属被动与天赋树已解锁 · 天赋点 +1 · 存档已保存', W / 2, by2 + 47, '#9fd4e8', 11.5, 'center', 700);
    ctx.restore();
  }
}