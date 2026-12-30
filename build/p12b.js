// =====================================================================================
//  v8 增量层（p12b）：渲染 / 面板 / 弹出层
//   · 新食材与菜肴的 Canvas 小图标
//   · 搜刮弹窗重做：常态显示 图标 + 名称 + 数量 + 功能，F 键 / 按钮 一键拾取
//   · 背包 / 仓库：鼠标悬停即出「描述 + 功能」浮签；右键弹出菜单（使用 / 丢弃 / 拆分 / 转移）
//   · 装备护具页：徒手（赤手空拳）一键装备 + 备用护具「拆解」按钮
//   · 制作 → 烹饪：打造简易灶台 + 5 道带 Buff 的菜肴
//   · 动态天气绘制（含晴天光柱）+ 昼夜时间染色
//   · HUD 附加：时钟 / 昼夜 / 天气 胶囊 + Buff 计时条
//   · 路障搭建确认卡片
// =====================================================================================

// ------------------------------ 1) 新物品图标 ------------------------------
function v8DrawNewItemIcon(id, cx, cy, s) {
  const it = ITEMS[id]; const x = cx - s / 2, y = cy - s / 2, sc = s / 40;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = it.color + '2e'; rr(0, 0, 40, 40, 8); ctx.fill();
  ctx.strokeStyle = it.color + '99'; ctx.lineWidth = 1.6; rr(0, 0, 40, 40, 8); ctx.stroke();
  const r = (a, b, w, h, c, rad) => { ctx.fillStyle = c; if (rad) { rr(a, b, w, h, rad); ctx.fill(); } else ctx.fillRect(a, b, w, h); };
  const steam = (col) => { ctx.strokeStyle = col || 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; for (const k of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(20 + k, 16); ctx.quadraticCurveTo(23 + k, 12, 20 + k, 7); ctx.stroke(); } };
  const bowl = (rim, body, soup) => { ctx.fillStyle = body; ctx.beginPath(); ctx.arc(20, 20, 13, 0, Math.PI); ctx.fill(); ctx.fillStyle = rim; rr(6, 19, 28, 4.5, 2.2); ctx.fill(); ctx.fillStyle = soup; ctx.beginPath(); ctx.ellipse(20, 19.6, 11, 2.2, 0, 0, Math.PI * 2); ctx.fill(); };
  switch (id) {
    case 'noodle': r(11, 8, 18, 25, '#d8c48a', 2); r(11, 8, 18, 5, '#b89a5a', 2); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1.4; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(14, 17 + i * 4.5); ctx.quadraticCurveTo(20, 15 + i * 4.5, 26, 17 + i * 4.5); ctx.stroke(); } r(15, 27, 10, 3, '#c0504a', 1); break;
    case 'meat': ctx.fillStyle = '#b8484a'; ctx.beginPath(); ctx.ellipse(20, 22, 12, 9, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e08a86'; ctx.beginPath(); ctx.ellipse(18, 20, 7, 4, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#f0e6d8'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(28, 14); ctx.lineTo(34, 8); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(35, 7, 3, 0, Math.PI * 2); ctx.fill(); break;
    case 'egg': r(10, 13, 20, 16, '#f2ead8', 8); ctx.strokeStyle = '#cfc0a0'; ctx.lineWidth = 1.2; rr(10, 13, 20, 16, 8); ctx.stroke(); ctx.fillStyle = '#f0b83a'; ctx.beginPath(); ctx.arc(20, 21, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(18.4, 19.4, 1.8, 0, Math.PI * 2); ctx.fill(); break;
    case 'veg': ctx.fillStyle = '#b8925a'; ctx.beginPath(); ctx.ellipse(19, 24, 11, 8, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d8b478'; ctx.beginPath(); ctx.ellipse(17, 22, 5, 3, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5aa84a'; ctx.beginPath(); ctx.ellipse(26, 13, 7, 3.4, -0.7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(31, 16, 5, 2.6, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3a7a32'; ctx.fillRect(24, 16, 2, 5); break;
    case 'dish_noodle': bowl('#e8e2d2', '#c8b89a', '#e8a84a'); ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 1.6; for (const k of [-6, -2, 2, 6]) { ctx.beginPath(); ctx.moveTo(20 + k, 19); ctx.quadraticCurveTo(22 + k, 16, 19 + k, 14); ctx.stroke(); } steam(); break;
    case 'dish_roast': ctx.fillStyle = '#8a4a2a'; ctx.beginPath(); ctx.ellipse(20, 24, 13, 8, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c8783a'; ctx.beginPath(); ctx.ellipse(20, 22, 11, 6, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#5a2a16'; ctx.lineWidth = 1.6; for (const k of [-6, -1, 4]) { ctx.beginPath(); ctx.moveTo(20 + k - 3, 18); ctx.lineTo(20 + k + 2, 26); ctx.stroke(); } steam('rgba(255,200,140,0.75)'); break;
    case 'dish_soup': bowl('#e8e2d2', '#8fbf6a', '#a8d878'); r(14, 17, 4, 3, '#e8a04a', 1); r(22, 18, 4, 3, '#d8694a', 1); r(19, 16, 3, 3, '#f0e0a0', 1); steam(); break;
    case 'dish_stew': r(9, 15, 22, 17, '#6a7480', 4); r(7, 12, 26, 5, '#8a96a4', 2.5); r(18, 8, 4, 5, '#8a96a4', 2); ctx.fillStyle = '#d8a04a'; rr(12, 20, 16, 8, 3); ctx.fill(); r(15, 22, 3, 3, '#c0503a', 1); r(21, 23, 3, 3, '#7fb85a', 1); steam(); break;
    case 'dish_feast': ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.ellipse(20, 27, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c8b89a'; ctx.beginPath(); ctx.ellipse(20, 26, 11, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c8783a'; ctx.beginPath(); ctx.ellipse(14, 21, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8fbf6a'; ctx.beginPath(); ctx.ellipse(25, 21, 6, 4.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffd66a'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ctx.lineTo(20 + Math.cos(a) * 4.2, 10 + Math.sin(a) * 4.2); const a2 = a + Math.PI / 5; ctx.lineTo(20 + Math.cos(a2) * 1.9, 10 + Math.sin(a2) * 1.9); } ctx.closePath(); ctx.fill(); break;
    default:
      // v17：新增菜肴 / 加工品图标（煎蛋卷 / 蔬菜粥 / 战地火锅 / 肉干 / 草药茶）
      if (id === 'herbtea') { r(13, 12, 14, 18, '#cfe6c0', 3); r(11, 10, 18, 4, '#8fd88a', 2.5); ctx.strokeStyle = 'rgba(220,255,220,0.8)'; ctx.lineWidth = 1.6; for (const k of [-4, 2]) { ctx.beginPath(); ctx.moveTo(20 + k, 10); ctx.quadraticCurveTo(22 + k, 5, 19 + k, 2); ctx.stroke(); } }
      else if (id === 'jerky') { r(9, 15, 22, 12, '#a85f3a', 3); r(11, 17, 18, 3, '#d08a5a', 1.5); for (const k of [0, 1, 2]) r(13 + k * 5, 22, 3, 3, '#7a3a20', 1); }
      else if (id === 'dish_hotpot') { r(8, 21, 24, 12, '#5a6470', 3); r(6, 18, 28, 4, '#8a96a4', 2); ctx.fillStyle = '#e8a04a'; rr(11, 23, 18, 6, 3); ctx.fill(); r(15, 25, 3, 2, '#c0503a', 1); r(21, 25, 3, 2, '#7fb85a', 1); steam('#ffd0a0'); }
      else { bowl('#e8e2d2', '#c8b89a', id === 'dish_omelet' ? '#f0c85a' : '#d8e0b0'); r(15, 16, 4, 3, '#e8a04a', 1); r(21, 17, 4, 3, '#7fb85a', 1); steam(); }
      break;
  }
  ctx.restore();
}

// ------------------------------ 2) 物品功能文案（悬浮签 / 右键菜单 / 搜刮弹窗 共用） ------------------------------
function v8ItemFuncShort(id) {
  const it = ITEMS[id]; if (!it) return '';
  if (id === 'book') return '阅读：经验 + 少量休息';
  if (/^ammo/.test(id) || id === 'bolt') return '弹药：装填枪械';
  if (V8_DISH_BUFF[id]) return '菜肴 · ' + V8_DISH_BUFF[id].txt.replace(/【|】/g, '').slice(0, 18);
  if (id === 'no' || it.kind === 'food') return '食物：恢复饱腹' + (id === 'meat' ? '（生肉可能中毒）' : '');
  if (it.kind === 'med') return '医疗品：短暂引导后生效';
  if (it.kind === 'mat') return '材料：制作 / 维修 / 升级 / 交易';
  if (it.kind === 'tool') return '开锁工具：开锁时自动选用';
  if (it.kind === 'bp') return '图纸：解锁对应护具配方';
  if (it.kind === 'quest') return '任务物品：不可丢弃';
  return it.desc || '';
}
function v8ItemFuncLines(id) {
  const it = ITEMS[id]; if (!it) return [];
  const L = [];
  if (id === 'book') { L.push('功能：按 F / 右键使用 → 阅读一本'); L.push('效果：经验 +' + (30 + S.attrs.int * 3) + '、休息 +6、耗时 2 分钟'); return L; }
  if (/^ammo/.test(id) || id === 'bolt') { L.push('功能：装填对应枪械（R 换弹自动消耗）；工坊可制作弹药盒'); return L; }
  if (V8_DISH_BUFF[id]) { L.push('功能：按 F / 右键食用（引导 ' + nf1(USE_TIME[id] || 1) + ' 秒）'); L.push('效果：' + it.desc); return L; }
  if (it.kind === 'food') { L.push('功能：按 F / 右键食用（引导 ' + nf1(USE_TIME[id] || 1) + ' 秒）；饱腹未满时可用'); L.push('效果：' + it.desc); return L; }
  if (it.kind === 'med') { L.push('功能：按 F / 右键使用（引导 ' + nf1(USE_TIME[id] || 1) + ' 秒，受击打断不消耗）'); L.push('效果：' + it.desc); return L; }
  if (it.kind === 'mat') { L.push('功能：制作 / 维修 / 设施升级 / 与商人以物易物；不可直接使用'); return L; }
  if (it.kind === 'tool') { L.push('功能：开锁时自动选用，不占用快捷操作'); return L; }
  if (it.kind === 'bp') { L.push('功能：在工坊「制作」中解锁对应护具配方'); return L; }
  if (it.kind === 'quest') { L.push('功能：任务 / 剧情关键物品，不可丢弃、不可直接使用'); return L; }
  return [it.desc || ''];
}
function v8Wrap(str, maxW, size, weight) {
  ctx.save(); ctx.font = `${weight || 600} ${size}px ${FONT}`;
  const out = []; let line = '';
  for (const ch of String(str)) {
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; } else line += ch;
  }
  if (line) out.push(line);
  ctx.restore(); return out;
}

// ------------------------------ 3) 搜刮弹窗（常态显示名称+功能，F 一键拾取） ------------------------------
function v8PopEntryInfo(e) {
  if (e.k === '@weapon') { const w = WEAPONS[e.id]; return { icon: e.id, weapon: true, name: `${w.name}${e.bonus ? ' +' + e.bonus + '级' : ''}`, fn: w.kind === 'gun' ? '远程武器 · 随机品级词缀' : '近战武器 · 随机品级词缀', col: '#ffd66a' }; }
  if (e.k === '@armor') return { icon: null, name: '随机护具', fn: '更好自动换上，多余进备用护具可拆解', col: '#9fc8e8' };
  if (e.k === '@xp') return { icon: null, name: `经验 +${e.n}`, fn: '高价值容器 · 直接结算给幸存者', col: '#e8c24a' };
  const it = ITEMS[e.k] || { name: e.k, color: '#9fb0bc' };
  return { icon: e.k, name: it.name, n: e.n || 1, fn: v8ItemFuncShort(e.k), col: it.color };
}
function drawLootPop() {
  const pop = LOOTPOP || LOOTPOP === null && null; if (!pop) return;
  const items = pop.items || []; if (!items.length) return;
  if (pop.flash > 0) pop.flash -= 1 / 60;
  const show = items.slice(0, 12);
  const cols = Math.min(6, Math.max(1, show.length)), rows = Math.ceil(show.length / 6);
  const node = (world && world.nodes ? world.nodes.find(q => q.id === pop.nodeId) : null) || {};
  const cellW = 158, cellH = 96, padX = 12;
  const w = cols * cellW + padX * 2 + 2;
  const h = 42 + rows * cellH + 50;
  const scx = clamp(pop.sx != null ? pop.sx : (W / 2), w / 2 + 8, W - w / 2 - 8);
  const topY = pop.topY != null ? pop.topY : GY - PPM;
  const x = clamp(scx - w / 2, 8, W - w - 8);
  const y = clamp(topY - h - 14, 136, GY - h - 64);
  ctx.save();
  // 连接尖角
  ctx.fillStyle = 'rgba(10,14,19,0.94)'; ctx.beginPath(); ctx.moveTo(clamp(scx - 9, x + 12, x + w - 30), y + h - 1); ctx.lineTo(clamp(scx, x + 12, x + w - 22), y + h + 10); ctx.lineTo(clamp(scx + 9, x + 12, x + w - 12), y + h - 1); ctx.closePath(); ctx.fill();
  // 底板
  ctx.fillStyle = 'rgba(10,14,19,0.94)'; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = pop.flash > 0 ? 'rgba(255,110,90,0.9)' : 'rgba(255,214,120,0.5)'; ctx.lineWidth = pop.flash > 0 ? 2.2 : 1.6; rr(x, y, w, h, 12); ctx.stroke();
  // 标题行
  text(`搜刮 · ${node.name || '容器'}`, x + 14, y + 26, '#ffe2b0', 15, 'left', 800);
  text(`共 ${items.length} 件`, x + w - 40, y + 25, '#9fb4c2', 12, 'right', 700);
  // 关闭按钮（×）
  uiButton('loot_close', null, x + w - 34, y + 7, 26, 24, '×', { fs: 15, col: 'rgba(70,60,64,0.9)' });
  hot.push({ id: 'loot_close', payload: null, x: x + w - 40, y: y + 3, w: 36, h: 32 });
  // 物品格子：常态显示 图标 + 名称 + ×数量 + 功能
  const gx = x + padX, gy = y + 42;
  for (let i = 0; i < show.length; i++) {
    const e = show[i]; const inf = v8PopEntryInfo(e);
    const c = i % 6, r = Math.floor(i / 6);
    const cx = gx + c * cellW, cy = gy + r * cellH;
    const hov = mouse.x >= cx + 2 && mouse.x <= cx + cellW - 2 && mouse.y >= cy + 2 && mouse.y <= cy + cellH - 2;
    ctx.fillStyle = hov ? 'rgba(255,214,120,0.14)' : 'rgba(255,255,255,0.045)'; rr(cx + 2, cy + 2, cellW - 6, cellH - 5, 9); ctx.fill();
    ctx.strokeStyle = hov ? 'rgba(255,214,120,0.85)' : 'rgba(150,170,190,0.18)'; ctx.lineWidth = hov ? 1.6 : 1; rr(cx + 2, cy + 2, cellW - 6, cellH - 5, 9); ctx.stroke();
    // 图标
    if (inf.weapon) drawWeaponIcon(e.id, cx + 30, cy + 28, 0.52);
    else if (e.k === '@armor') drawGearIcon('jacket', cx + 30, cy + 28, 36);
    else if (e.k === '@xp') { ctx.fillStyle = 'rgba(232,194,74,0.2)'; rr(cx + 10, cy + 10, 40, 36, 6); ctx.fill(); text('经验', cx + 30, cy + 33, '#e8c24a', 13, 'center', 800); }
    else drawItemIcon(e.k, cx + 30, cy + 28, 38);
    // 名称 + ×数量（v19：完整显示具体道具名，不截断；过长自动缩放）
    v19TextFit(inf.name, cx + 54, cy + 24, cellW - 68, inf.col || '#ffe2b0', 13.5, 800, 'left', 9.5);
    text(`×${inf.n}`, cx + cellW - 10, cy + 24, '#ffd66a', 12.5, 'right', 800);
    // 功能（1~2 行）
    const fl = v8Wrap(inf.fn, cellW - 22, 10.5, 600).slice(0, 2);
    for (let k = 0; k < fl.length; k++) text(fl[k], cx + 10, cy + 55 + k * 14, k === 0 ? 'rgba(176,196,212,0.95)' : 'rgba(150,170,186,0.85)', 10.5, 'left', 600);
    if (inf.sub) v19TextFit(inf.sub, cx + 54, cy + 39, cellW - 66, 'rgba(150,170,186,0.85)', 10, 500, 'left', 8.5);
    hot.push({ id: 'loot_take', payload: String(i), x: cx, y: cy, w: cellW, h: cellH });
  }
  // 底部提示 + 一键拾取
  const msg = pop.msg && pop.msg.t > 0 ? pop.msg : null;
  if (msg) msg.t -= 1 / 60;
  const hint = msg ? msg.text : '点击图标逐件拾取 · 按 F 一键拾取全部';
  text(hint, x + 14, y + h - 26 + 5, msg ? (msg.bad ? '#ffb09a' : '#ffe2a8') : 'rgba(150,168,182,0.85)', 12, 'left', 600);
  uiButton('loot_all', null, x + w - 150, y + h - 38, 136, 28, '全部拾取 [F]', { fs: 13, col: 'rgba(90,150,110,0.94)' });
  ctx.restore();
}

// ------------------------------ 4) 装备护具页（+ 徒手 / 备用护具拆解） ------------------------------
function drawV7EquipPanel(bx, by, bw, bh) {
  const colW = Math.floor((bw - 20) / 2); const lx = bx, rx = bx + colW + 20;
  // 左：武器
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(lx, by, colW, bh, 10); ctx.fill();
  text('武器（等级 · 词缀 · 评分 · 耐久）', lx + 12, by + 20, '#ffe2b0', 15, 'left', 800);
  const owned = (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS).filter(id => S.weapons[id] && S.weapons[id].owned);
  const curId = S.weaponId;
  let y = by + 32; const rowH = 46;
  // 徒手行（不占武器格、不耗耐久）
  {
    const cur = curId === 'fists';
    ctx.fillStyle = cur ? 'rgba(210,164,70,0.20)' : 'rgba(255,255,255,0.04)'; rr(lx + 8, y, colW - 16, rowH - 4, 8); ctx.fill();
    if (cur) { ctx.strokeStyle = 'rgba(255,214,120,0.8)'; ctx.lineWidth = 1.5; rr(lx + 8, y, colW - 16, rowH - 4, 8); ctx.stroke(); }
    ctx.save(); ctx.translate(lx + 46, y + 21); drawWeaponIcon('fists', 0, 0, 0.62); ctx.restore();
    text('徒手 · 赤手空拳', lx + 88, y + 14, '#e8d2b0', 13.5, 'left', 800);
    text('不耗耐久 · 体力消耗 2 · 伤害随力量 / 近战技能提升', lx + 88, y + 29, '#9fb4c2', 11, 'left', 600);
    if (cur) text('使用中（再按 V 换回武器）', lx + colW - 20, y + 24, '#ffd66a', 11.5, 'right', 800);
    else v5Btn('v8_equip_fists', null, lx + colW - 92, y + 8, 76, 26, '收拳', 'ok', false, 12);
    y += rowH;
  }
  owned.forEach((id) => {
    const w = WEAPONS[id], st = S.weapons[id]; const cur = id === curId;
    ctx.fillStyle = cur ? 'rgba(210,164,70,0.20)' : 'rgba(255,255,255,0.04)'; rr(lx + 8, y, colW - 16, rowH - 4, 8); ctx.fill();
    if (cur) { ctx.strokeStyle = 'rgba(255,214,120,0.8)'; ctx.lineWidth = 1.5; rr(lx + 8, y, colW - 16, rowH - 4, 8); ctx.stroke(); }
    ctx.save(); ctx.translate(lx + 46, y + 21); drawWeaponIcon(id, 0, 0, 0.62); ctx.restore();
    const score = w.score + (st.lv - 1) * 3 + (st.affix ? 4 : 0);
    const af = st.affix && WEAPON_AFFIXES[st.affix] ? ` · ${WEAPON_AFFIXES[st.affix].name}` : '';
    text(`${w.name}`, lx + 88, y + 14, QUAL_COL[st.lv] || '#e8eef2', 13.5, 'left', 800);
    text(`${QUAL[st.lv]}${af} · 评分 ${score}`, lx + 88, y + 29, '#9fb4c2', 11, 'left', 600);
    const durM = wDurMax(id); bar(lx + colW - 160, y + 31, 70, 6, st.dur / durM, st.dur / durM < 0.25 ? '#ff7a5a' : '#7fd8a8');
    text(`耐久 ${nf1(st.dur)}/${durM}`, lx + colW - 86, y + 36, st.dur / durM < 0.25 ? '#ff9a7a' : '#8fa0ac', 10, 'left', 600);
    if (cur) text('使用中', lx + colW - 20, y + 15, '#ffd66a', 12, 'right', 800);
    else v5Btn('v7_equip_w', id, lx + colW - 92, y + 8, 76, 26, (w.kind === 'melee' && st.dur <= 0) ? '破损/装备' : '装备', 'ok', st.dur <= 0 && !(w.kind === 'melee'), 12);   // v11：破损近战仍可装备（伤害 40%）
    y += rowH;
  });
  if (!owned.length) text('没有武器（可赤手空拳，按 V 切换）', lx + 16, y + 18, '#6f8090', 13, 'left', 600);
  text('提示：V 键 一键 徒手 ⇄ 武器 · Q / 滚轮 切枪 · C 键 人物总览', lx + 12, by + bh - 10, '#6f8090', 11.5, 'left', 600);
  // 右：护具
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(rx, by, colW, bh, 10); ctx.fill();
  text(`护具（护甲 ${gearStats().armor} · 防咬 ${biteTotal()} · 评分 ${gearScore()}）`, rx + 12, by + 20, '#ffe2b0', 15, 'left', 800);
  let ry = by + 34;
  for (const slot of ARMOR_SLOTS) {
    const inst = S.gear[slot];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx + 8, ry, colW - 16, 44, 8); ctx.fill();
    text(SLOT_NAMES[slot], rx + 16, ry + 15, '#8fa0ac', 11.5, 'left', 700);
    if (!inst) { text('空', rx + 16, ry + 33, '#6f8090', 14, 'left', 700); }
    else {
      const d = ARMOR_DEFS[inst.def]; const af = affixOf(inst);
      drawGearIcon(inst.def, rx + 52, ry + 22, 36);
      text(`${d.name}${af ? ` [${AFFIXES[af].name}]` : ''}`, rx + 76, ry + 17, RARITY_COL[d.rarity], 13, 'left', 800);
      const mxd = durMaxOf(inst); text(`耐久 ${nf1(inst.dur)}/${mxd} · 护甲 ${d.armor} · 防咬 ${d.bite}%`, rx + 76, ry + 33, '#9fb4c2', 11, 'left', 600);
      v5Btn('v7_unequip_a', slot, rx + colW - 76, ry + 9, 62, 26, '卸下', '', false, 12);
    }
    ry += 50;
  }
  // 备用护具（可换上 / 可拆解成材料）
  ry += 6; text(`备用护具（可换上，或拆解成零件 / 布料 / 废铁 / 胶带）${v7ArmorBag().length}`, rx + 12, ry + 12, '#ffe2b0', 12.5, 'left', 800);
  ry += 22; const bag = v7ArmorBag(); const maxRows = Math.floor((by + bh - ry - 8) / 38);
  if (!bag.length) text('（空）换下来的护具会收进这里，可随时换回复用或拆解', rx + 14, ry + 16, '#6f8090', 12, 'left', 600);
  bag.slice(-maxRows).forEach((inst, i) => {
    const idx = bag.length - Math.min(maxRows, bag.length) + i; const d = ARMOR_DEFS[inst.def]; if (!d) return;
    const yy = ry + i * 38;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx + 8, yy, colW - 16, 34, 7); ctx.fill();
    drawGearIcon(inst.def, rx + 28, yy + 17, 28);
    const af = affixOf(inst);
    const nm = `${d.name}${af ? `[${AFFIXES[af].name}]` : ''} · ${SLOT_NAMES[d.slot]} · 耐久 ${nf1(inst.dur)}/${durMaxOf(inst)}`;
    text(nm.length > 24 ? nm.slice(0, 23) + '…' : nm, rx + 50, yy + 18, '#d8e2ea', 11.5, 'left', 700);
    v5Btn('v8_salvage_a', String(idx), rx + colW - 130, yy + 4, 54, 26, '拆解', '', false, 12);
    v5Btn('v7_equip_a', idx, rx + colW - 72, yy + 4, 58, 26, '换上', 'ok', false, 12);
  });
}

// ------------------------------ 5) 制作面板（重写「烹饪」页签：灶台 + 菜肴） ------------------------------
function v8DrawCookPanel(bx, by, bw, bh) {
  const lvT = 4;
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bx, by, bw, bh, 10); ctx.fill();
  const atSafe = S.sceneId === 'safehouse';
  const tw = 118;
  for (let i = 0; i < RC_CATS.length; i++) v5Btn('rc_tab', i, bx + i * (tw + 6), by, tw, 30, RC_CATS[i].name, lvT === i ? 'gold' : 'dark', false, 14);
  const kl = facLv('kitchen'); const info = v8StoveInfo();
  text(`净水厨房 Lv.${kl}${atSafe ? '' : '（仅安全屋可用）'} · 灶台：${info.built ? '已搭好' : '未搭建'}`, bx + 4, by + 46, '#ffe2b0', 13.5, 'left', 800);
  text(`每道菜附带 Buff，厨房等级越高 Buff 持续越久（当前 +${Math.round(12 * (kl - 1))}%）· 一顿好饭顶半条命`, bx + 398, by + 46, '#bfe8cc', 12.5, 'left', 700);
  // 材料条（食材 + 燃料）
  const mats = ['wood', 'noodle', 'meat', 'egg', 'veg', 'food', 'parts', 'cloth']; const my = by + 74; let mx = bx + 2;
  for (const k of mats) { const w = 122; ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(mx, my - 13, w, 26, 6); ctx.fill(); drawItemIcon(k, mx + 16, my, 22); text(ITEMS[k].name, mx + 31, my - 4, '#9fb0bc', 10.5, 'left', 600); text('×' + (S.bag[k] || 0), mx + 31, my + 7, (S.bag[k] || 0) > 0 ? '#f2f6f9' : '#6f7c88', 12.5, 'left', 800); mx += w + 5; }
  const y0 = by + 96;
  // ---- 灶台卡片 ----
  {
    const cx = bx + 2, cy = y0, cw = bw - 4, ch = 52;
    ctx.fillStyle = info.built ? 'rgba(80,140,100,0.16)' : 'rgba(90,70,40,0.28)'; rr(cx, cy, cw, ch, 9); ctx.fill();
    ctx.strokeStyle = info.built ? 'rgba(120,210,150,0.45)' : 'rgba(255,190,90,0.45)'; ctx.lineWidth = 1.2; rr(cx, cy, cw, ch, 9); ctx.stroke();
    ctx.save(); ctx.translate(cx + 30, cy + ch / 2);
    ctx.fillStyle = '#5a6470'; rr(-16, -10, 32, 22, 4); ctx.fill(); ctx.fillStyle = '#8a96a4'; rr(-18, -14, 36, 6, 3); ctx.fill();
    if (info.built) { ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.ellipse(-7, 4, 5, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#7fd8ff'; ctx.beginPath(); ctx.ellipse(7, 4, 5, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-4, -6, -8, -11); ctx.stroke(); }
    ctx.restore();
    if (info.built) {
      text(`简易灶台已搭好 · 净水厨房 Lv.${kl}`, cx + 60, cy + 21, '#a8f0c0', 14, 'left', 800);
      text('每道菜消耗木板作燃料；Buff 效果：暖身 · 精力 · 愈合 · 铁壁（数值见下方每道菜右侧）', cx + 60, cy + 40, 'rgba(180,205,190,0.88)', 11.5, 'left', 600);
    } else {
      text('打造简易灶台 —— 工坊里先有灶，才能炒菜炖汤（菜肴带 Buff）', cx + 60, cy + 21, '#ffe2b0', 13.5, 'left', 800);
      text(`材料：零件 ${S.bag.parts || 0}/${V8_STOVE_COST.parts} · 木板 ${S.bag.wood || 0}/${V8_STOVE_COST.wood} · 布料 ${S.bag.cloth || 0}/${V8_STOVE_COST.cloth}${atSafe ? '' : ' · 需回安全屋'}`, cx + 60, cy + 40, (Object.keys(info.miss).length || !atSafe) ? '#ff9a8a' : '#a8e0b8', 11.5, 'left', 600);
      v5Btn('v8_build_stove', null, cx + cw - 118, cy + 10, 106, 32, '打造灶台', 'ok', !info.ok, 13);
    }
  }
  // ---- 菜肴列表（5 行） ----
  let yy = y0 + 58;
  const rowH = 58;
  for (const r of V8_COOK_RECIPES) {
    const db = V8_DISH_BUFF[r.out]; const why = v8CookReason(r); const ok = !why; const it = ITEMS[r.out];
    ctx.fillStyle = ok ? 'rgba(80,140,110,0.10)' : 'rgba(255,255,255,0.035)'; rr(bx, yy, bw, rowH - 5, 9); ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(120,220,160,0.42)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, yy, bw, rowH - 5, 9); ctx.stroke();
    drawItemIcon(r.out, bx + 30, yy + 26, 42);
    text(r.name, bx + 58, yy + 18, it.color, 14.5, 'left', 800);
    ctx.save(); ctx.font = `800 14.5px ${FONT}`; const nw = ctx.measureText(r.name).width; ctx.restore();
    ctx.fillStyle = kl >= r.kitchen ? 'rgba(80,160,120,0.35)' : 'rgba(190,70,56,0.5)'; rr(bx + 58 + nw + 8, yy + 5, 62, 17, 4); ctx.fill();
    text(`厨房 Lv${r.kitchen}`, bx + 58 + nw + 39, yy + 18, kl >= r.kitchen ? '#a8f0cc' : '#ffb0a2', 10.5, 'center', 800);
    text(db ? db.txt : r.desc, bx + 58 + nw + 80, yy + 18, 'rgba(205,220,232,0.92)', 11.5, 'left', 600);
    // 消耗材料小卡
    let chx = bx + 58; const needAll = []; for (const k in r.in) needAll.push([k, r.in[k]]); for (const k in r.fuel) needAll.push([k, r.fuel[k]]);
    for (const row of needAll) { if (chx > bx + bw - 290) break; v5Chip(row[0], chx, yy + 34, row[1], S.bag[row[0]] || 0, 124); chx += 128; }
    if (!ok) text(why, bx + bw - 122, yy + 20, '#ff9a8a', 11, 'right', 600);
    v5Btn('v8_cook', r.id, bx + bw - 112, yy + 9, 96, 34, ok ? '烹饪' : '缺料', 'ok', !ok, ok ? 14 : 12);
    yy += rowH;
  }
  // ---- 底部：基础加工（沿用旧 kcraft：熟食 / 净水） ----
  const byy = yy + 2;
  if (byy + 50 < by + bh - 4) {
    const half = Math.floor((bw - 8) / 2);
    KITCHEN_RECIPES.forEach((kr0, i) => {
      const cx = bx + i * half; const need = Object.assign({}, kr0.in, kr0.fuel);
      const miss = Object.keys(need).filter(k => (S.bag[k] || 0) < need[k]);
      const okb = atSafe && !miss.length;
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(cx, byy, half - 8, 46, 8); ctx.fill();
      text(`${kr0.out === 'cooked' ? '熟食' : '净水'}（每批 ×${kitchenYield()} · 恢复 ×${nf1(kitchenFoodMul())}）`, cx + 12, byy + 18, '#dfe8ee', 12.5, 'left', 700);
      text(!atSafe ? '回安全屋才能加工' : (miss.length ? '缺 ' + miss.map(k => `${ITEMS[k].name}×${need[k] - (S.bag[k] || 0)}`).join(' ') : '材料齐备 · 比生食/脏水更安全、恢复更多'), cx + 12, byy + 36, miss.length || !atSafe ? '#ff9a8a' : '#8fd8a8', 11, 'left', 600);
      v5Btn('kcraft', kr0.id, cx + half - 106, byy + 7, 90, 32, '加工', 'ok', !okb, 12.5);
    });
  }
}

// ------------------------------ 6) 动态天气 + 昼夜染色（覆盖 drawWeather） ------------------------------
function v8TimeTint(indoor) {
  const ph = v8DayPhase(); if (S.phase === 'title') return;
  // v10：整屏染色精灵缓存（1:1 整数贴图）；无染色档位返回 null 时走原逻辑
  if (typeof v14TintSprite === 'function' && !V14_BAKING) { const sp = v14TintSprite(indoor, ph.id); if (sp) { ctx.drawImage(sp, 0, 0); return; } }
  ctx.save();
  if (!indoor) {
    if (ph.id === 'day') {
      // 白天：暖色日光 + 顶部柔光
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,232,180,0.10)'); gr.addColorStop(0.55, 'rgba(255,228,180,0.045)'); gr.addColorStop(1, 'rgba(255,226,180,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    } else if (ph.id === 'dusk') {
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,120,60,0.16)'); gr.addColorStop(0.6, 'rgba(255,100,50,0.07)'); gr.addColorStop(1, 'rgba(120,50,40,0.06)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    } else if (ph.id === 'dawn') {
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,170,120,0.11)'); gr.addColorStop(0.6, 'rgba(180,120,110,0.05)'); gr.addColorStop(1, 'rgba(60,40,60,0.04)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    } else {
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(8,14,42,0.34)'); gr.addColorStop(0.55, 'rgba(6,10,30,0.22)'); gr.addColorStop(1, 'rgba(3,6,20,0.12)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
  } else if (ph.id === 'night') {
    ctx.fillStyle = 'rgba(8,12,30,0.16)'; ctx.fillRect(0, 0, W, H);
  } else if (ph.id === 'dusk') {
    ctx.fillStyle = 'rgba(255,110,60,0.05)'; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
function drawWeather() {
  const sc = SCENES[S.sceneId] || {};
  const wt = (S.phase === 'title') ? 'ember' : v8Weather();
  const indoor = !!sc.interior || S.sceneId === 'safehouse' || S.phase === 'title';
  const t = gameT; ctx.save();
  if (wt === 'clear') {
    // 晴天：斜向光柱 + 少量金色飘尘
    if (!indoor) {
      // v10：光柱整屏烘焙为 1:1 精灵（原每帧 4 次 createLinearGradient + lighter 多边形填充）
      if (typeof v14ShaftSprite === 'function') ctx.drawImage(v14ShaftSprite(), 0, 0);
      else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const bx = ((i * 0.29 + 0.08) % 1) * W; const gr = ctx.createLinearGradient(bx, 0, bx + 150, 430); gr.addColorStop(0, 'rgba(255,236,190,0.10)'); gr.addColorStop(0.7, 'rgba(255,230,180,0.03)'); gr.addColorStop(1, 'rgba(255,230,180,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 46, 0); ctx.lineTo(bx + 190, 430); ctx.lineTo(bx + 128, 430); ctx.closePath(); ctx.fill(); } ctx.restore(); }
      // v10：飘尘改为批量小方块（去掉 26 次 globalAlpha 切换 + arc 路径），形态与密度保持一致
      ctx.fillStyle = 'rgba(255,232,170,0.36)';
      for (let i = 0; i < 26; i++) {
        const sx = ((i * 137.5 + t * (8 + i % 5)) % (W + 40)) - 20, sy = ((i * 91.7 + Math.sin(t * 0.6 + i) * 22 + t * 5) % 470) + 110;
        const sz = 2 + (i % 3); ctx.fillRect(sx, sy, sz, sz);
      }
    }
  } else if (wt === 'ember') {
    // 原余烬：保留 5 个火星
    for (let i = 0; i < 5; i++) {
      const px = ((i * 173 + t * 9) % (W + 40)) - 20; const py = H - 200 - ((i * 97 + t * 13) % 330); const a = 0.55 + 0.45 * Math.sin(t * 2 + i);
      ctx.fillStyle = `rgba(255,150,90,${0.2 + 0.2 * a})`; ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,220,170,${0.55 + 0.3 * a})`; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (wt === 'ash') {
    for (let i = 0; i < 2; i++) { const px = ((t * (36 + i * 16) + i * W * 0.5) % (W + 60)) - 30, py = ((t * 22 + i * 120) % (H * 0.8)); ctx.fillStyle = 'rgba(214,206,196,0.10)'; ctx.beginPath(); ctx.ellipse(px, py, 88, 30, 0.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(211,204,194,0.6)';
    for (let i = 0; i < 46; i++) { const px = ((i * 131 + t * 46 + Math.sin(t + i) * 20) % (W + 40)) - 20, py = ((i * 67 + t * 52) % (H + 20)) - 10; ctx.globalAlpha = 0.32 + 0.3 * Math.abs(Math.sin(t + i * 1.3)); ctx.fillRect(px, py, 2 + (i % 2), 2 + (i % 2)); }
    ctx.globalAlpha = 1;
  } else if (wt === 'rain' && !indoor) {
    ctx.strokeStyle = 'rgba(170,205,235,0.55)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    for (let i = 0; i < 84; i++) { const px = ((i * 197 + t * 320) % (W + 60)) - 20, py = ((i * 71 + t * 560) % (H + 40)) - 20; ctx.globalAlpha = 0.38 + 0.3 * Math.abs(Math.sin(i)); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 6, py + 15); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(60,90,130,0.10)'; ctx.fillRect(0, 0, W, H);
  } else if (wt === 'fog') {
    for (let i = 0; i < 3; i++) { const px = ((t * (14 + i * 9) + i * W * 0.37) % (W + 400)) - 200, py = 280 + i * 86; const gr = ctx.createRadialGradient(px, py, 10, px, py, 250); gr.addColorStop(0, 'rgba(150,205,180,0.10)'); gr.addColorStop(1, 'rgba(150,205,180,0)'); ctx.fillStyle = gr; ctx.fillRect(px - 250, py - 250, 500, 500); }
    ctx.fillStyle = 'rgba(175,220,200,0.10)'; ctx.fillRect(0, 0, W, H);
  } else if (wt === 'storm' && !indoor) {
    ctx.strokeStyle = 'rgba(175,205,240,0.6)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    for (let i = 0; i < 120; i++) { const px = ((i * 211 + t * 460) % (W + 90)) - 30, py = ((i * 73 + t * 760) % (H + 60)) - 20; ctx.globalAlpha = 0.34 + 0.3 * Math.abs(Math.sin(i)); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 11, py + 21); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(30,50,86,0.16)'; ctx.fillRect(0, 0, W, H);
    const fl = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3) * Math.sin(t * 0.17) - 0.82) * 5;
    if (fl > 0) { ctx.fillStyle = `rgba(210,225,255,${Math.min(0.32, fl * 0.2)})`; ctx.fillRect(0, 0, W, H); }
  }
  v8TimeTint(indoor);
  ctx.restore();
}

// ------------------------------ 7) 面板外层：重置悬停 + 悬浮签 + 右键菜单 ------------------------------
function v8PrePanel() { V8_HOV = null; }
function v8PostPanelBase() {
  if (V8_MENU) { drawV8Menu(); }
  else if (V8_HOV && ITEMS[V8_HOV.k]) drawV8Tooltip(V8_HOV);
}
function drawV8Tooltip(h) {
  const k = h.k, it = ITEMS[k]; if (!it) return;
  const have = h.src === 'stash' ? (S.stash[k] || 0) : (S.bag[k] || 0);
  const w = 312, pad = 12;
  const catName = (typeof v7ItemCat === 'function' ? v7ItemCat(k) : '物品');
  const descL = v8Wrap(it.desc || '', w - pad * 2, 12, 600);
  const funcL = v8ItemFuncLines(k).map(s => v8Wrap(s, w - pad * 2, 11.5, 600)).flat();
  const hh = 14 + 20 + 16 + 6 + descL.length * 17 + 8 + funcL.length * 16 + 24;
  const nearR = mouse.x > W - w - 26;
  let x = nearR ? mouse.x - w - 16 : mouse.x + 18; let y = mouse.y + 16;
  x = clamp(x, 6, W - w - 6); if (y + hh > H - 6) y = Math.max(6, H - hh - 6);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
  ctx.fillStyle = 'rgba(8,12,17,0.97)'; rr(x, y, w, hh, 10); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,214,120,0.55)'; ctx.lineWidth = 1.3; rr(x, y, w, hh, 10); ctx.stroke();
  // 标题
  drawItemIcon(k, x + 22, y + 20, 26);
  text(`${it.name} ×${have}`, x + 40, y + 21, (it.color || '#ffe2b0'), 14.5, 'left', 800);
  // 分类 · 单个重量 · 总重
  const cat = v7ItemCat(k); const catCol = { '食物': '#ffd66a', '医疗': '#ff8a8a', '材料': '#9fc8e8', '弹药': '#e0c080', '工具': '#b0d0a0', '装备': '#c8b0ff', '任务': '#8fe8c0', '图纸': '#d0a0ff', '书籍': '#e8d8b0' };
  const ck = Object.keys(catCol).find(q => cat.indexOf(q) >= 0) || ''; 
  text(`${cat} · 单个 ${nf1(it.weight || 0)} kg · 共 ${nf1(have * (it.weight || 0))} kg`, x + pad, y + 46, 'rgba(160,180,196,0.92)', 11.5, 'left', 700);
  let ly = y + 66;
  for (const l of descL) { text(l, x + pad, ly, '#dfe8ee', 12, 'left', 600); ly += 17; }
  ly += 6;
  for (const l of funcL) { text(l, x + pad, ly, '#ffe2a8', 11.5, 'left', 700); ly += 16; }
  text('左键选中 · 右键：使用 / 丢弃 / 转移 · F 使用 · G 丢弃 · Shift 拆分', x + pad, y + hh - 10, 'rgba(140,158,172,0.9)', 10.5, 'left', 600);
  ctx.restore();
  // 悬浮签放在面板之上：如果面板里已经画过 hot 也无妨（不产生热区）
}
function v8MenuCfg(m) {
  const k = m.k, it = ITEMS[k]; const have = m.src === 'stash' ? (S.stash[k] || 0) : (S.bag[k] || 0);
  const useLabel = it.kind === 'food' ? '使用 / 进食  [F]' : (k === 'book' ? '阅读  [F]' : (v7CanUse(k) ? '使用  [F]' : '使用（不可直接使用）'));
  const ask = S.dropAsk === (m.src + '|' + k);
  const out = [
    { act: 'use', label: useLabel, col: 'rgba(66,120,86,0.95)' },
    { act: 'drop', label: (it.kind === 'quest' ? '丢弃（任务物品不可丢）' : (ask ? '确认丢弃？再点一次' : '丢弃  [G]')), col: ask ? 'rgba(170,60,50,0.98)' : 'rgba(130,66,58,0.92)' }
  ];
  if (have >= 2 && it.kind !== 'quest') out.push({ act: 'split', label: m.src === 'stash' ? '取出一半  [Shift]' : (S.sceneId === 'safehouse' ? '存入仓库一半  [Shift]' : '拆一半丢到地上  [Shift]'), col: 'rgba(58,76,92,0.95)' });
  if (S.sceneId === 'safehouse') out.push({ act: 'move', label: m.src === 'stash' ? '全部取出到背包  [T]' : '全部存入仓库  [T]', col: 'rgba(58,76,92,0.95)' });
  return out;
}
function drawV8Menu() {
  const m = V8_MENU; if (!m || !ITEMS[m.k]) { V8_MENU = null; return; }
  const have = m.src === 'stash' ? (S.stash[m.k] || 0) : (S.bag[m.k] || 0);
  if (have <= 0) { V8_MENU = null; return; }
  const it = ITEMS[m.k]; const cfg = v8MenuCfg(m);
  const w = 214, rowH = 31, h = 38 + cfg.length * rowH + 8;
  const x = clamp(m.x, 8, W - w - 8), y = clamp(m.y, 8, H - h - 8);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
  ctx.fillStyle = 'rgba(9,14,19,0.985)'; rr(x, y, w, h, 11); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,214,120,0.72)'; ctx.lineWidth = 1.6; rr(x, y, w, h, 11); ctx.stroke();
  drawItemIcon(m.k, x + 20, y + 19, 24);
  text(`${it.name} ×${have}`, x + 38, y + 24, it.color || '#ffe2b0', 14, 'left', 800);
  cfg.forEach((c, i) => {
    const by = y + 38 + i * rowH;
    uiButton('v8_ctx', c.act, x + 8, by, w - 16, rowH - 4, c.label, { fs: 12.5, col: c.col });
  });
  ctx.restore();
}
// 右键点击背包 / 仓库物品行 → 打开菜单（返回 true 表示已消费该次点击）
function v8RightClick(x, y) {
  if (typeof v13RightClick === 'function' && v13RightClick(x, y)) return true;
  if (S.panel === 'inv' || S.panel === 'stash') {
    for (let i = hot.length - 1; i >= 0; i--) {
      const b = hot[i];
      if (b.id === 'v7_sel' && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        const s = String(b.payload || ''); const cut = s.indexOf('|');
        const src = cut > 0 ? s.slice(0, cut) : 'bag', k = cut > 0 ? s.slice(cut + 1) : s;
        v7Select(src, k); V8_MENU = { src, k, x: Math.min(x, W - 230), y: y };
        S.dropAsk = null; Sfx.click(); return true;
      }
    }
    if (V8_MENU) { V8_MENU = null; return true; }
  }
  return false;
}
function v8PanelMissClick() { if (V8_MENU) V8_MENU = null; if (typeof V13 !== 'undefined' && V13 && V13.menu) V13.menu = null; }
function v8CtxAction(act) {
  const m = V8_MENU; if (!m) return true;
  S.invSel = m.k; S.invSrc = m.src; const prevAsk = S.dropAsk;
  // 丢弃二次确认：第一次点只把按钮变成「确认丢弃？」，第二次才真丢
  const it = ITEMS[m.k];
  if (act === 'drop' && it && it.kind !== 'quest' && (typeof V7_RARE !== 'undefined' && V7_RARE.has(m.k)) && prevAsk !== (m.src + '|' + m.k)) {
    S.dropAsk = m.src + '|' + m.k; V8_MENU = Object.assign({}, m); return true;
  }
  V8_MENU = null;
  if (act === 'use') v7UseSel();
  else if (act === 'drop') v7DropSel();
  else if (act === 'split') v7SplitSel();
  else if (act === 'move') { const dir = m.src === 'stash' ? 'out' : 'in'; v7Transfer(m.k, 'all', dir); V8_MENU = null; }
  return true;
}

// ------------------------------ 8) 全局按键 / 渲染器 钩子（由 p11c handleGlobalKeys 与 p10a render 末尾调用） ------------------------------
function v8PreKeys() {
  if (typeof v13PreKeys === 'function' && v13PreKeys()) return true;
  if (V8_MENU && justPressed.has('Escape')) { V8_MENU = null; Sfx.click(); return true; }
  if (V8_CONFIRM && justPressed.has('Escape')) { V8_CONFIRM = null; Sfx.click(); return true; }
  return false;
}
function v8PostRender() {
  if (S.phase !== 'playing' || S.panel || LOCK) return;
  drawV8HudExtra();
  if (V8_CONFIRM) drawV8Confirm();
}

// ------------------------------ 9) HUD 附加：时钟 / 昼夜 / 天气 胶囊 + Buff 条 ------------------------------
function drawV8HudExtra() {
  if (S.phase !== 'playing') return;
  const ph = v8DayPhase(), wx = v8Wx();
  const x = Math.round(W / 2 - 98), y = 12, w = 196, h = 30;   // v9：胶囊居中（避免与左上状态面板重叠）
  // 底板
  ctx.fillStyle = 'rgba(8,11,15,0.62)'; rr(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(150,170,190,0.18)'; ctx.lineWidth = 1; rr(x, y, w, h, 9); ctx.stroke();
  // 昼夜小图标
  const ix = x + 18, iy = y + 15;
  if (ph.id === 'night') {
    ctx.fillStyle = '#cfe0ff'; ctx.beginPath(); ctx.arc(ix, iy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,11,15,1)'; ctx.beginPath(); ctx.arc(ix + 3.5, iy - 2.5, 6, 0, Math.PI * 2); ctx.fill();
  } else if (ph.id === 'day') {
    ctx.fillStyle = '#ffd66a'; ctx.beginPath(); ctx.arc(ix, iy, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * 7.6, iy + Math.sin(a) * 7.6); ctx.lineTo(ix + Math.cos(a) * 10, iy + Math.sin(a) * 10); ctx.stroke(); }
  } else if (ph.id === 'dusk') {
    ctx.fillStyle = '#ff9a5a'; ctx.beginPath(); ctx.arc(ix, iy + 5, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,154,90,0.5)'; ctx.fillRect(ix - 12, iy + 5, 24, 2);
  } else {
    ctx.fillStyle = '#ffc08a'; ctx.beginPath(); ctx.arc(ix, iy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffc08a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ix - 10, iy + 7); ctx.lineTo(ix + 10, iy + 7); ctx.stroke();
  }
  // 时间 + 阶段
  const clk = v8ClockText();
  text(clk, x + 34, y + 20, ph.id === 'night' ? '#bcd0ff' : '#ffe2b0', 15, 'left', 800);
  text(`${ph.name} · ${S.day}日`, x + 78, y + 19, 'rgba(190,206,220,0.9)', 11, 'left', 700);
  // 天气小胶囊
  const wxp = x + w - 4, ww = 62, wy = y + 4;
  ctx.fillStyle = hexA(wx.col, 0.2); rr(wxp - ww, wy, ww, 22, 6); ctx.fill();
  ctx.strokeStyle = hexA(wx.col, 0.75); ctx.lineWidth = 1.1; rr(wxp - ww, wy, ww, 22, 6); ctx.stroke();
  text(`${wx.ch} ${wx.name}`, wxp - ww / 2, wy + 15, wx.col, 11.5, 'center', 800);
  // 夜晚提示（小字）
  if (ph.id === 'night') text('夜：丧尸更警觉，威胁 +12%', x + 2, y + h + 13, 'rgba(170,190,255,0.75)', 10, 'left', 600);
  else if (ph.id === 'day') text(`时钟 ${nf1(v8ClockRate())}× 流速 · 白天搜刮更安全`, x + 2, y + h + 13, 'rgba(200,212,222,0.6)', 10, 'left', 600);
  // Buff 条（时钟胶囊下方）
  const b = v8Buffs(); const ids = Object.keys(b).filter(i => b[i] > 0 && V8_BUFFS[i]);
  if (ids.length) {
    let bx = x; const by = y + h + (ph.id === 'night' || ph.id === 'day' ? 34 : 10);
    for (const id of ids) {
      const d = V8_BUFFS[id]; const sec = Math.ceil(b[id]); const bw = 104;
      const low = b[id] < 10; const a = low ? 0.55 + 0.45 * Math.abs(Math.sin(gameT * 7)) : 1;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(8,11,15,0.66)'; rr(bx, by, bw, 22, 6); ctx.fill();
      ctx.strokeStyle = hexA(d.col, 0.8); ctx.lineWidth = 1.2; rr(bx, by, bw, 22, 6); ctx.stroke();
      ctx.fillStyle = hexA(d.col, 0.9); rr(bx + 3, by + 3, 16, 16, 4); ctx.fill();
      text(d.ch, bx + 11, by + 15, '#0b1014', 10.5, 'center', 900);
      text(`${d.name} ${sec}s`, bx + 24, by + 15, d.col, 11.5, 'left', 800);
      // 进度条
      const full = Math.max(30, b[id] + 0.001); // 以当前剩余为基准的细条（视觉提示即将到期）
      ctx.fillStyle = hexA(d.col, 0.25); rr(bx + 24, by + 18, bw - 30, 2.2, 1); ctx.fill();
      ctx.fillStyle = d.col; rr(bx + 24, by + 18, (bw - 30) * clamp(sec / 120, 0, 1), 2.2, 1); ctx.fill();
      ctx.restore(); bx += bw + 5;
    }
  }
}

// ------------------------------ 10) 路障搭建确认卡片 ------------------------------
function drawV8Confirm() {
  const c = V8_CONFIRM; if (!c) return;
  const f = world && world.fixtures ? world.fixtures.find(q => q.key === c.key) : null;
  if (!f || f.state !== 'open' || Math.abs(f.x - P.x) > 2.6 || gameT - c.born > 12) { V8_CONFIRM = null; return; }
  const w = 452, h = 108, x = W / 2 - w / 2, y = H - 252;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.fillStyle = 'rgba(10,15,20,0.97)'; rr(x, y, w, h, 13); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,214,120,0.85)'; ctx.lineWidth = 1.8; rr(x, y, w, h, 13); ctx.stroke();
  // 警示条
  ctx.fillStyle = 'rgba(255,190,90,0.9)'; rr(x + 2, y + 2, 6, h - 4, 3); ctx.fill();
  text('确认在这里搭建路障？', x + 22, y + 28, '#ffe2b0', 17, 'left', 800);
  text(`消耗 木板 ×1（当前 ${S.bag.wood || 0}）· 搭建会发出噪音（约 3.5m）`, x + 22, y + 51, '#c8d4de', 12.5, 'left', 600);
  text('路障能挡住丧尸并遮挡视线，被撞击会逐渐破损·12 秒内不确认自动取消', x + 22, y + 70, 'rgba(150,168,182,0.9)', 11, 'left', 600);
  v5Btn('v8_confirm_build', null, x + w - 268, y + 72, 132, 30, '确认搭建 [E]', 'ok', false, 13.5);
  v5Btn('v8_confirm_cancel', null, x + w - 128, y + 72, 112, 30, '取消 [Esc]', '', false, 13);
  ctx.restore();
}