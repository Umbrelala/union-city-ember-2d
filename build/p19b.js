// =====================================================================================
//  v15 增量层 B（p19b）：全局 UI 重排 —— 开始界面 / 制作·烹饪面板 / 安全屋·探索 HUD / 交互提示
//   · 字级：标题 18~24px、正文 13~14px、次要 ≥12px；图标 +20%；按钮加高；长文本自适应缩放而不是硬裁切
//   · 只改绘制，不改任何数值 / 存档 / 系统逻辑（所有按钮 id 与热区协议沿用旧版）
// =====================================================================================

// ---------------- 通用小部件 ----------------
function v19CardBg(x, y, w, h, r) { ctx.fillStyle = 'rgba(10,15,22,0.86)'; rr(x, y, w, h, r || 12); ctx.fill(); ctx.strokeStyle = 'rgba(140,170,198,0.22)'; ctx.lineWidth = 1.2; rr(x, y, w, h, r || 12); ctx.stroke(); }
function v19SectionTitle(x, y, w, title, right, rightCol) {
  text(title, x + 16, y + 26, '#ffe2b0', 19, 'left', 800);
  if (right) text(right, x + w - 16, y + 26, rightCol || 'rgba(176,192,208,0.85)', 13.5, 'right', 700);
}
// 材料小卡：图标 22 + 名称 + 有/需（够=绿✓，不够=红「缺N」）
function v19Chip(k, x, cy, need, have, w, h) {
  w = w || 112; h = h || 26; const ok = have >= need;
  ctx.fillStyle = ok ? 'rgba(95,211,155,0.12)' : 'rgba(238,125,109,0.14)'; rr(x, cy - h / 2, w, h, 6); ctx.fill();
  ctx.strokeStyle = ok ? 'rgba(95,211,155,0.42)' : 'rgba(238,125,109,0.62)'; ctx.lineWidth = 1.1; rr(x, cy - h / 2, w, h, 6); ctx.stroke();
  drawItemIcon(k, x + 15, cy, h - 8);
  const label = ok ? `${ITEMS[k].name} ${have}/${need}` : `${ITEMS[k].name} 缺${need - have}`;
  v19TextFit(label, x + 28, cy + 0.5, w - 32, ok ? '#a9e8c4' : '#ffb3a6', 12.5, 700, 'left', 10.5);
  return ok;
}
// 材料栏（大图标 + 名称 + 数量）：8 个横排
function v19MatBar(bx, y, bw, mats, label) {
  text(label, bx + 2, y, 'rgba(160,214,186,0.95)', 12.5, 'left', 700);
  const n = mats.length, gap = 5, cw = Math.floor((bw - gap * (n - 1)) / n), ch = 40, cy = y + 10 + ch / 2;
  for (let i = 0; i < n; i++) {
    const k = mats[i]; const x = bx + i * (cw + gap); const have = v19Avail(k); const sN = (v19AtSafe() && v19Pooled(k)) ? (S.stash[k] || 0) : 0;
    ctx.fillStyle = have > 0 ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.025)'; rr(x, cy - ch / 2, cw, ch, 8); ctx.fill();
    ctx.strokeStyle = have > 0 ? 'rgba(140,170,198,0.28)' : 'rgba(140,170,198,0.12)'; ctx.lineWidth = 1; rr(x, cy - ch / 2, cw, ch, 8); ctx.stroke();
    drawItemIcon(k, x + 22, cy, 30);
    v19TextFit(ITEMS[k].name, x + 42, cy - 8.5, cw - 46, 'rgba(196,210,224,0.92)', 12.5, 600, 'left', 10.5);
    const qt = '×' + have;
    v19TextFit(qt, x + 42, cy + 9, cw - 46, have > 0 ? '#eef4f9' : 'rgba(150,166,182,0.62)', 14, 800, 'left', 10.5);
  }
  return cy + ch / 2;
}

// =====================================================================================
//  1) 开始界面：三栏留白 + 职业卡放大（图标 / 定位 / 2~3 条核心加成）+ 右侧详情 + 底部固定操作栏
// =====================================================================================
const V19_ATTR_SHORT = { str: '力量', con: '体质', per: '感知', int: '智力', luk: '幸运' };
function drawTitle() {
  ctx.save(); ctx.shadowColor = 'rgba(255,120,40,0.55)'; ctx.shadowBlur = 24; text('逃出生天', 34, 52, '#f6ead2', 58, 'left', 900); ctx.restore();
  text('丧尸余烬', 318, 44, '#ff9a4a', 34, 'left', 900);
  text('2D 横版生存 RPG · 联合城 · 搜刮 / 制作 / 尸潮防守 / 6 职业天赋树', 36, 92, 'rgba(206,218,228,0.92)', 16, 'left', 600);
  text('v15', 1250, 30, 'rgba(160,178,192,0.55)', 12.5, 'right', 600);

  const colY = 108, colH = 438;
  // ---------- A. 初始属性 ----------
  const ax = 26, aw = 330;
  v19CardBg(ax, colY, aw, colH);
  v19SectionTitle(ax, colY, aw, '① 初始属性', `剩余 ${S.attrLeft} / 5`, S.attrLeft > 0 ? '#f0c15a' : '#5fd39b');
  ATTRS.forEach((a, i) => {
    const y = colY + 48 + i * 77; const v = S.attrs[a.id];
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(ax + 12, y, aw - 24, 70, 9); ctx.fill();
    ctx.fillStyle = 'rgba(240,193,90,0.14)'; rr(ax + 18, y + 9, 40, 40, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(240,193,90,0.45)'; ctx.lineWidth = 1.2; rr(ax + 18, y + 9, 40, 40, 10); ctx.stroke();
    if (typeof v19AttrIcon === 'function') v19AttrIcon(a.id, ax + 38, y + 29, 28, '#ffd66a');
    text(String(v), ax + 68, y + 30, v > 0 ? '#f0c15a' : 'rgba(160,178,192,0.7)', 24, 'left', 800);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k < v ? '#e8c24a' : 'rgba(255,255,255,0.10)'; rr(ax + 100 + k * 14, y + 21, 10, 18, 3); ctx.fill(); }
    v19TextFit(a.desc, ax + 24, y + 60, aw - 100, 'rgba(176,190,204,0.85)', 12, 500, 'left', 10.5);
    v5Btn('attr_title', a.id, ax + aw - 64, y + 13, 44, 44, '+', 'ok', S.attrLeft <= 0 || v >= MAX_ATTR, 24);
  });

  // ---------- B. 职业选择（放大卡片：徽章 + 名称 + 定位 + 2~3 条核心加成） ----------
  const cx0 = 372, cw = 544;
  v19CardBg(cx0, colY, cw, colH);
  const cur = CLASSES.find(c => c.id === S.cls);
  v19SectionTitle(cx0, colY, cw, `② 选择职业（${CLASSES.length} 个）`, cur ? `已选：${cur.name} ✓` : '点选职业 · Q 切换', cur ? '#f0c15a' : 'rgba(176,192,208,0.85)');
  const cardW = 256, cardH = 124, gapX = 8, gapY = 6;
  let hovCls = null;
  for (let i = 0; i < CLASSES.length; i++) {
    const c = CLASSES[i]; const col = i % 2, row = Math.floor(i / 2);
    const x = cx0 + 12 + col * (cardW + gapX), y = colY + 46 + row * (cardH + gapY), h = cardH; const sel = S.cls === c.id; const hov = mouse.x >= x && mouse.x <= x + cardW && mouse.y >= y && mouse.y <= y + h;
    if (hov) hovCls = c;
    hot.push({ id: 'cls_set', payload: c.id, x, y, w: cardW, h, disabled: false });
    ctx.fillStyle = sel ? c.col + '2e' : hov ? 'rgba(255,255,255,0.075)' : 'rgba(255,255,255,0.04)'; rr(x, y, cardW, h, 11); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd66a' : hov ? c.col : 'rgba(255,255,255,0.10)'; ctx.lineWidth = sel ? 2.4 : 1.2; rr(x, y, cardW, h, 11); ctx.stroke();
    ctx.fillStyle = c.col + '1e'; circle(x + 38, y + 36, 27); ctx.fill();
    v11DrawClassBadge(c, x + 38, y + 36, 24, c.col);
    v19TextFit(c.name, x + 72, y + 25, cardW - 80, sel ? '#ffe2a8' : c.col, 18, 800, 'left', 13);
    v19TextFit(c.tag, x + 72, y + 46, cardW - 80, 'rgba(176,192,208,0.85)', 12.5, 600, 'left', 11);
    const perky = c.perk.split(/[·；;]/).map(s => s.trim()).filter(Boolean).slice(0, 3);
    let ty = y + 62; for (const ln of perky) { text('·', x + 13, ty, '#5fd39b', 13, 'left', 800); v19TextFit(ln, x + 24, ty, cardW - 34, '#b7e3c8', 12.5, 600, 'left', 11); ty += 16; }
    const aTxt = Object.keys(c.attrs).map(k => `${V19_ATTR_SHORT[k] || k}+${c.attrs[k]}`).join(' ');
    v19TextFit('加成 ' + aTxt, x + 13, y + h - 7, cardW - 26, 'rgba(240,193,90,0.92)', 12, 600, 'left', 10.5);
    if (sel) { ctx.fillStyle = '#ffd66a'; rr(x + cardW - 54, y + 8, 46, 20, 6); ctx.fill(); text('已选', x + cardW - 31, y + 19, '#1a1409', 12, 'center', 800); }
  }

  // ---------- C. 右侧：职业详情（悬停 / 已选） + 难度 ----------
  const rx0 = 930, rw = 324;
  v19CardBg(rx0, colY, rw, colH);
  const dc = hovCls || cur;
  v19SectionTitle(rx0, colY, rw, '③ 职业详情', hovCls ? '预览' : (cur ? '已选' : '未选'), hovCls ? '#7fb3e0' : (cur ? '#f0c15a' : 'rgba(176,192,208,0.85)'));
  if (!dc) {
    text('尚未选择职业', rx0 + 16, colY + 70, 'rgba(200,212,224,0.9)', 15, 'left', 700);
    text('点击左侧职业卡查看定位、加成与初始物品', rx0 + 16, colY + 96, 'rgba(160,178,192,0.8)', 12.5, 'left', 500);
  } else {
    let dy = colY + 52;
    v19TextFit(dc.name, rx0 + 16, dy, rw - 100, dc.col, 18, 800, 'left', 13);
    v19TextFit(dc.tag, rx0 + rw - 16, dy, 110, 'rgba(176,192,208,0.85)', 12.5, 600, 'right', 11);
    dy += 24;
    for (const ln of wrapLines(dc.perk, rw - 44, 12.5, 600).slice(0, 3)) { text(ln, rx0 + 16, dy, '#b7e3c8', 12.5, 'left', 600); dy += 18; }
    dy += 4;
    const aTxt = Object.keys(dc.attrs).map(k => `${V19_ATTR_SHORT[k] || k} +${dc.attrs[k]}`).join(' · ');
    for (const ln of wrapLines('属性加成：' + aTxt, rw - 44, 12.5, 600).slice(0, 2)) { text(ln, rx0 + 16, dy, '#f0c15a', 12.5, 'left', 600); dy += 18; }
    dy += 4;
    const its = dc.items.filter(it => ITEMS[it[0]] && it[1] > 0).map(it => `${ITEMS[it[0]].name}×${it[1]}`);
    text('初始物品：', rx0 + 16, dy, 'rgba(190,204,218,0.9)', 12.5, 'left', 700); dy += 18;
    for (const ln of wrapLines(its.join('、'), rw - 44, 12, 500).slice(0, 3)) { text(ln, rx0 + 16, dy, 'rgba(186,200,214,0.85)', 12, 'left', 500); dy += 17; }
  }
  // 难度
  const dy0 = colY + colH - 116;
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(rx0 + 10, dy0, rw - 20, 106, 10); ctx.fill();
  text(`④ 难度 · 当前「${diff().name}」`, rx0 + 20, dy0 + 20, diff().col, 15, 'left', 800);
  const dw = (rw - 20 - 16 - 12) / 3;
  for (let i = 0; i < DIFF_ORDER.length; i++) { const d = DIFFS[DIFF_ORDER[i]]; uiButton('diff_set', d.id, rx0 + 18 + i * (dw + 6), dy0 + 34, dw, 36, d.name, { active: S.difficulty === d.id, fs: 14 }); }
  let dty = dy0 + 86; for (const l of wrapLines(diff().desc, rw - 40, 12, 500).slice(0, 1)) { text(l, rx0 + 20, dty, 'rgba(160,178,192,0.82)', 12, 'left', 500); }

  // ---------- D. 底部固定操作栏（加大按钮，始终可见，不与说明重叠） ----------
  const barY = 556, barH = 88;
  ctx.fillStyle = 'rgba(8,12,18,0.92)'; rr(24, barY, W - 48, barH, 14); ctx.fill(); ctx.strokeStyle = 'rgba(140,170,198,0.22)'; ctx.lineWidth = 1.2; rr(24, barY, W - 48, barH, 14); ctx.stroke();
  uiButton('v19_help', null, 44, barY + 17, 176, 54, V19.titleHelp ? '操作说明 ▴' : '操作说明 ▾', { fs: 16, active: V19.titleHelp });
  const cls = cur;
  const canStart = S.attrLeft === 0 && !!S.cls;
  v5Btn('start_new', null, 236, barY + 15, 444, 58, canStart ? `开始新生存 · ${cls.name}` : (!S.cls ? '请先选择职业' : `请先分配属性（剩 ${S.attrLeft} 点）`), 'gold', !canStart, 21);
  const sv = hasSave();
  v5Btn('continue_save', null, 696, barY + 15, 262, 58, sv ? '继续上次存档' : '继续（暂无存档）', 'blue', !sv, 18);
  v5Btn('restart_ask', null, 974, barY + 15, 262, 58, '清空存档重开', 'red', !hasSave(), 17);
  // 底部：只保留一行核心键位
  text('Enter 开始 / 继续 · 数字键 1~5 加属性 · Q 切换职业 · 鼠标点选职业与难度', W / 2, 670, 'rgba(170,186,200,0.82)', 13.5, 'center', 600);

  // ---------- E. 操作说明浮层（可折叠，5 步上手 + 完整键位） ----------
  if (V19.titleHelp) {
    const hx = 300, hy = 96, hw = 680, hh = 448;
    hot.push({ id: 'v19_noop', payload: null, x: hx, y: hy, w: hw, h: hh, disabled: false });
    ctx.fillStyle = 'rgba(10,15,22,0.985)'; rr(hx, hy, hw, hh, 14); ctx.fill(); ctx.strokeStyle = 'rgba(240,193,90,0.5)'; ctx.lineWidth = 1.6; rr(hx, hy, hw, hh, 14); ctx.stroke();
    text('操作说明 · 5 步上手', hx + 22, hy + 30, '#ffe2b0', 20, 'left', 800);
    uiButton('v19_help', null, hx + hw - 116, hy + 12, 100, 34, '收起 ▴', { fs: 14 });
    let y = hy + 66;
    for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
      const st = TUTORIAL_STEPS[i];
      text(st.t, hx + 22, y, '#f0c15a', 15, 'left', 800); y += 21;
      for (const ln of st.lines) for (const l of wrapLines(ln, hw - 64, 13, 500)) { if (y > hy + hh - 46) break; text(l, hx + 34, y, 'rgba(200,212,224,0.9)', 13, 'left', 500); y += 18; }
      y += 7;
    }
    const kl2 = wrapLines('游戏内键位：A/D 移动 · W 跳跃 · S 蹲伏 · Shift 奔跑 · 左键攻击 · 右键/空格 推击 · Z 翻滚 · R 装弹 · E 交互/搜刮 · F 进食 · G 用药 · H 急救 · C 人物 · Tab 背包 · Y 天赋 · 1~9 快捷栏', hw - 44, 12, 500).slice(0, 2);
    for (let i = 0; i < kl2.length; i++) text(kl2[i], hx + 22, hy + hh - 34 + i * 17, 'rgba(160,178,192,0.85)', 12, 'left', 500);
  }
}

// =====================================================================================
//  2) 制作面板（弹药 / 医疗 / 工具 / 装备）：共享材料栏 + 大图标配方行 + 失败原因分区 + 背包满选择卡
// =====================================================================================
function v19CraftBlockLabel(info) {
  if (info.ok) return '制作';
  switch (info.block) {
    case 'bag': return (info.bagWhy && info.bagWhy.kind === 'weight') ? '超重 · 选方案' : '空格不足 · 选方案';
    case 'mat': return '材料不足';
    case 'wb': return '工作台不足';
    case 'sk': return '技能不足';
    case 'bp': return '缺图纸';
    case 'cap': return '已达上限';
    default: return '不可制作';
  }
}
function v19CraftReasonLine(r, info) {
  if (info.ok) return { txt: r.desc || '', col: 'rgba(176,194,208,0.88)' };
  const parts = [];
  if (!info.wbOk) parts.push(`工作台需 Lv.${r.wb}`);
  if (!info.skOk) parts.push(`制作技能需 Lv.${r.craft}`);
  if (Object.keys(info.miss).length) parts.push('缺 ' + Object.keys(info.miss).map(k => `${ITEMS[k].name}×${info.miss[k]}`).join(' '));
  if (!info.bagOk) parts.push(info.bagWhy.txt);
  if (!parts.length) parts.push(info.reasons[0] || '');
  return { txt: parts.join(' · '), col: info.block === 'bag' ? '#f0c15a' : '#ff9e8e' };
}
function v19DrawChoice() {
  const isCook = !!V19.cookPick; const id = V19.cookPick || V19.craftPick; if (!id) return;
  let title = '', sub = '', opts = [];
  if (isCook) {
    const r = V8_COOK_RECIPES.find(x => x.id === id); if (!r) { V19.cookPick = null; return; }
    const e = v19CookEval(r); if (e.ok || e.block !== 'bag') { V19.cookPick = null; return; }
    title = `材料与厨房都满足，但背包放不下「${r.name}」：${e.bagWhy.txt}`;
    sub = '烹饪类不锁按钮：可以做好立即吃掉（不占格、不增重，直接获得 Buff），或把成品放进安全屋储物箱。';
    opts = [
      { id: 'v19_ck_eat', label: '做好立即食用（不占格）', kind: 'ok', on: true, w: 250 },
      { id: 'v19_ck_stash', label: '放入储物箱', kind: 'blue', on: v19StashCanTake(r.out, 1) >= 1, w: 160 },
      { id: 'v19_cp_cancel', label: '取消', kind: 'ghost', on: true, w: 96 }
    ];
  } else {
    const r = RECIPES.find(x => x.id === id); if (!r) { V19.craftPick = null; return; }
    const info = craftBlockReason(r, craftInfo(r)); if (info.ok || info.block !== 'bag' || info.reasons.length > 1) { V19.craftPick = null; return; }
    title = `材料与门槛都满足，但成品「${r.name}」放不下：${info.bagWhy.txt}`;
    sub = info.altStash ? '可以选择存入安全屋储物箱、打开背包丢弃/分解一件腾格，或取消（不会扣除材料）。' : '可以打开背包丢弃/分解一件腾格，或取消（不会扣除材料）。';
    opts = [
      { id: 'v19_cp_stash', label: '制作并存入储物箱', kind: 'blue', on: info.altStash, w: 210 },
      { id: 'v19_cp_bag', label: '打开背包 · 腾出一格', kind: 'ghost', on: true, w: 210 },
      { id: 'v19_cp_cancel', label: '取消', kind: 'ghost', on: true, w: 96 }
    ];
  }
  const w = 760, h = 132, x = W / 2 - w / 2, y = 548;
  hot.push({ id: 'v19_noop', payload: null, x, y, w, h, disabled: false });
  ctx.fillStyle = 'rgba(8,12,18,0.985)'; rr(x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = 'rgba(240,193,90,0.62)'; ctx.lineWidth = 1.6; rr(x, y, w, h, 12); ctx.stroke();
  v19TextFit(title, x + 20, y + 26, w - 40, '#ffe2b0', 15.5, 800, 'left', 12);
  v19TextFit(sub, x + 20, y + 50, w - 40, 'rgba(176,194,208,0.9)', 12.5, 500, 'left', 11);
  const total = opts.reduce((n, o) => n + o.w, 0) + 10 * (opts.length - 1);
  let ox = x + (w - total) / 2;
  for (const o of opts) { v5Btn(o.id, null, ox, y + 72, o.w, 42, o.label, o.kind, !o.on, 14.5); ox += o.w + 10; }
}
function drawCraftPanel(bx, by, bw, bh) {
  if (((S.rcTab || 0) === 4) && typeof v8DrawCookPanel === 'function') return v8DrawCookPanel(bx, by, bw, bh);
  const atSafe = S.sceneId === 'safehouse'; const lv = Math.max(0, Math.min(4, S.rcTab || 0));
  // 分类页签（加大）
  const tw = 150, th = 36, tg = 6;
  for (let i = 0; i < RC_CATS.length; i++) uiButton('v19_tab', i, bx + i * (tw + tg), by, tw, th, RC_CATS[i].name + (i === 4 ? ' · 灶台' : ''), { active: lv === i, fs: 14.5 });
  const wbShow = atSafe ? facLv('workbench') : 1;
  const sy = by + 56;
  text(`${atSafe ? '工作台' : '临时工作台'} Lv.${wbShow}`, bx + 2, sy, '#f0c15a', 15.5, 'left', 800);
  text(`制作技能 Lv.${skillLv('craft')}`, bx + 152, sy, '#5fd39b', 14, 'left', 700);
  text(`智力 ${S.attrs.int}`, bx + 300, sy, '#7fb3e0', 14, 'left', 700);
  v19TextFit('成功率 = 80% + 技能溢出×6% + 工作台溢出×4% + 智力/职业/天赋（上限 98%，失败损耗材料）', bx + bw - 2, sy, 560, 'rgba(160,178,192,0.7)', 12, 500, 'right', 10.5);
  // 共享材料栏
  const mats = ['parts', 'wood', 'cloth', 'chip', 'ducttape', 'metal', 'powder', 'suppkit'];
  const matBottom = v19MatBar(bx, by + 78, bw, mats, '可用材料（背包 + 安全屋储物箱 共享）' + (atSafe ? '' : ' · 当前在街区：仅背包可用'));
  // 配方列表（每页 5 行 + 翻页，绝不裁切掉配方）
  const list = RECIPES.filter(r => r.cat === RC_CATS[lv].cat);
  const perPage = 5, pages = Math.max(1, Math.ceil(list.length / perPage));
  V19.craftPage = V19.craftPage || {}; let pg = Math.min(pages - 1, Math.max(0, V19.craftPage[lv] || 0));
  if (V19.craftPick && !list.some(r => r.id === V19.craftPick)) V19.craftPick = null;
  const pageList = list.slice(pg * perPage, pg * perPage + perPage);
  const y0 = matBottom + 10, rh = 62, gap = 6;
  const btnX = bx + bw - 130, btnW = 118, btnH = 40;
  for (let i = 0; i < pageList.length; i++) {
    const r = pageList[i]; const info = craftBlockReason(r, craftInfo(r)); const y = y0 + i * (rh + gap);
    const bagOnly = !info.ok && info.block === 'bag' && info.reasons.length === 1;
    const cardHL = info.ok || bagOnly;
    ctx.fillStyle = info.ok ? 'rgba(95,211,155,0.09)' : bagOnly ? 'rgba(240,193,90,0.08)' : 'rgba(255,255,255,0.035)'; rr(bx, y, bw, rh, 10); ctx.fill();
    ctx.strokeStyle = info.ok ? 'rgba(95,211,155,0.42)' : bagOnly ? 'rgba(240,193,90,0.45)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, y, bw, rh, 10); ctx.stroke();
    v5CraftOutIcon(r, bx + 36, y + rh / 2, 48);
    // 名称 + 门槛徽章
    const nf = v19TextFit(r.name, bx + 70, y + 20, 300, '#eef4f9', 15.5, 800, 'left', 12);
    ctx.save(); ctx.font = `800 ${nf.fs}px ${FONT}`; const nw = ctx.measureText(nf.s).width; ctx.restore();
    let bxp = bx + 70 + nw + 10;
    const badge = (txt, ok) => { ctx.fillStyle = ok ? 'rgba(95,211,155,0.18)' : 'rgba(238,125,109,0.22)'; rr(bxp, y + 9, 68, 22, 6); ctx.fill(); ctx.strokeStyle = ok ? 'rgba(95,211,155,0.5)' : 'rgba(238,125,109,0.55)'; ctx.lineWidth = 1; rr(bxp, y + 9, 68, 22, 6); ctx.stroke(); text(txt, bxp + 34, y + 20.5, ok ? '#8fe3b4' : '#ffa898', 12, 'center', 700); bxp += 72; };
    badge(`台 Lv${r.wb}`, info.wbOk); badge(`技 Lv${r.craft}`, info.skOk);
    // 说明 / 阻塞原因
    const rl = v19CraftReasonLine(r, info); v19TextFit(rl.txt, bxp + 2, y + 20, Math.max(80, btnX - 104 - bxp), rl.col, 12.5, 600, 'left', 10.5);
    // 材料小卡（横排）
    let cxp = bx + 70; const keys = Object.keys(r.cost);
    for (let j = 0; j < keys.length && j < 6; j++) { const k = keys[j]; v19Chip(k, cxp, y + 44, r.cost[k], v19Avail(k), 112, 24); cxp += 117; }
    // 成功率
    const ch = Math.round(info.chance * 100); const chCol = ch >= 98 ? '#5fd39b' : ch >= 85 ? '#f0c15a' : '#ee9d6d';
    text(`成功率 ${ch}%`, btnX - 10, y + 21, chCol, 13.5, 'right', 800);
    bar(btnX - 78, y + 33, 70, 5, info.chance, chCol, 'rgba(0,0,0,0.45)');
    // 主按钮
    const fs = info.ok || bagOnly ? 15 : 12.5;
    v5Btn('craft_rc', r.id, btnX, y + (rh - btnH) / 2, btnW, btnH, v19CraftBlockLabel(info), info.ok ? 'ok' : bagOnly ? 'gold' : 'ghost', !cardHL, fs);
  }
  if (!pageList.length) text('该分类暂无配方', bx + bw / 2, y0 + 40, 'rgba(160,178,192,0.75)', 14, 'center', 600);
  if (pages > 1) {
    const py = y0 + perPage * (rh + gap) + 4;
    uiButton('v19_cpage', lv + ':-1', bx + bw / 2 - 216, py, 92, 28, '◀ 上页', { disabled: pg <= 0, fs: 13 });
    text(`第 ${pg + 1} / ${pages} 页 · 共 ${list.length} 个配方`, bx + bw / 2, py + 15, 'rgba(176,192,208,0.85)', 13, 'center', 600);
    uiButton('v19_cpage', lv + ':1', bx + bw / 2 + 124, py, 92, 28, '下页 ▶', { disabled: pg >= pages - 1, fs: 13 });
  }
  v19DrawChoice();
}

// =====================================================================================
//  3) 烹饪面板（灶台 + 5 道菜 + 基础加工）：共享材料 / 失败分区 / 背包满可「做好即食 / 存箱」
// =====================================================================================
function v19CookBlockLabel(e, r) {
  if (e.ok) return '烹饪';
  if (e.block === 'bag') return '烹饪 · 选处理';
  if (e.block === 'mat') return '缺材料';
  if (e.block === 'lv') return `需厨房 Lv.${r.kitchen}`;
  if (e.block === 'stove') return '先搭灶台';
  return '回安全屋';
}
function v8DrawCookPanel(bx, by, bw, bh) {
  const lvT = 4, tw = 150, th = 36, tg = 6;
  for (let i = 0; i < RC_CATS.length; i++) uiButton('v19_tab', i, bx + i * (tw + tg), by, tw, th, RC_CATS[i].name + (i === 4 ? ' · 灶台' : ''), { active: lvT === i, fs: 14.5 });
  const atSafe = v19AtSafe(), kl = facLv('kitchen'), infoS = v8StoveInfo();
  const sy = by + 50;
  text(`净水厨房 Lv.${kl}`, bx + 2, sy, '#f0c15a', 15.5, 'left', 800);
  text(`灶台：${infoS.built ? '已搭好' : '未搭建'}`, bx + 158, sy, infoS.built ? '#5fd39b' : '#ee7d6d', 14, 'left', 700);
  if (!atSafe) text('（街区不可用，需回安全屋）', bx + 300, sy, '#ee7d6d', 13.5, 'left', 700);
  v19TextFit(`每道菜附带 Buff · 厨房等级越高持续越久（当前 +${Math.round(12 * (kl - 1))}%）· 每道菜耗木板作燃料`, bx + bw - 2, sy, 560, 'rgba(160,178,192,0.72)', 12, 500, 'right', 10.5);
  const mats = ['wood', 'noodle', 'meat', 'egg', 'veg', 'food', 'rawfood', 'dirtywater'];
  const matBottom = v19MatBar(bx, by + 72, bw, mats, '可用材料（背包 + 安全屋储物箱 共享）' + (atSafe ? '' : ' · 当前在街区：仅背包可用'));
  // ---- 灶台卡片 ----
  const cy0 = matBottom + 7, ch0 = 70;
  ctx.fillStyle = infoS.built ? 'rgba(95,211,155,0.10)' : 'rgba(240,193,90,0.08)'; rr(bx, cy0, bw, ch0, 10); ctx.fill();
  ctx.strokeStyle = infoS.built ? 'rgba(95,211,155,0.42)' : 'rgba(240,193,90,0.45)'; ctx.lineWidth = 1.2; rr(bx, cy0, bw, ch0, 10); ctx.stroke();
  drawItemIcon('wood', bx + 30, cy0 + ch0 / 2, 32);
  if (infoS.built) {
    text(`简易灶台已搭好 · 净水厨房 Lv.${kl}`, bx + 58, cy0 + 35, '#8fe3b4', 14.5, 'left', 800);
    v19TextFit(`热菜 5 道/页（共 ${V8_COOK_RECIPES.length} 道 · 翻页查看）+ ${KITCHEN_RECIPES.length} 项基础加工：材料够用显示绿✓，不足显示红「缺 N」`, bx + 380, cy0 + 36, Math.max(120, bw - 380 - 214), 'rgba(180,200,214,0.85)', 12.5, 'left', 500, 11);
    { const cpT = Math.max(1, Math.ceil(V8_COOK_RECIPES.length / 5)); const pg = (typeof V17 !== 'undefined') ? Math.max(0, Math.min(cpT - 1, V17.cookPage || 0)) : 0; if (cpT > 1) { const nx = bx + bw - 166; v5Btn('v17_cpage', -1, nx, cy0 + 20, 42, 30, '◀', 'dark', pg <= 0, 15); text(`第 ${pg + 1}/${cpT} 页`, nx + 97, cy0 + 40, '#e8eef4', 12.5, 'center', 700); v5Btn('v17_cpage', 1, nx + 152, cy0 + 7, 42, 30, '▶', 'dark', pg >= cpT - 1, 15); } }
  } else {
    v19TextFit(infoS.atSafe ? (infoS.wbOk ? '打造简易灶台：工坊里先有灶，才能炒菜炖汤（菜肴带 Buff）' : '打造简易灶台需要安全屋工作台 Lv.1') : '回到安全屋厨房才能打造灶台', bx + 58, cy0 + 22, bw - 460, '#ffe2b0', 14.5, 800, 'left', 12);
    let cx = bx + 58;
    for (const k of ['parts', 'wood', 'cloth']) { v19Chip(k, cx, cy0 + 49, V8_STOVE_COST[k], v19Avail(k), 112, 26); cx += 118; }
    v5Btn('v8_build_stove', null, bx + bw - 140, cy0 + 17, 128, 36, '打造灶台', 'ok', !infoS.ok, 14.5);
  }
  // ---- 5 道菜 ----
  const y0 = cy0 + ch0 + 4, gap = 4, rh = Math.max(42, Math.min(50, Math.floor((by + bh - y0 - 62 - 4 * gap) / 5))), btnX = bx + bw - 132, btnW = 120, btnH = Math.min(38, rh - 6);
  if (V19.cookPick && !V8_COOK_RECIPES.some(r => r.id === V19.cookPick)) V19.cookPick = null;
  const cpPer = 5, cpTot = Math.max(1, Math.ceil(V8_COOK_RECIPES.length / cpPer));
  if (typeof V17 !== 'undefined') V17.cookPage = Math.max(0, Math.min(cpTot - 1, V17.cookPage || 0));
  const cpPg = (typeof V17 !== 'undefined') ? V17.cookPage : 0;
  const cpList = V8_COOK_RECIPES.slice(cpPg * cpPer, cpPg * cpPer + cpPer);
  for (let i = 0; i < cpList.length; i++) {
    const r = cpList[i]; const db = V8_DISH_BUFF[r.out]; const it = ITEMS[r.out]; const e = v19CookEval(r); const y = y0 + i * (rh + gap);
    ctx.fillStyle = e.ok ? 'rgba(95,211,155,0.09)' : e.block === 'bag' ? 'rgba(240,193,90,0.08)' : 'rgba(255,255,255,0.035)'; rr(bx, y, bw, rh, 10); ctx.fill();
    ctx.strokeStyle = e.ok ? 'rgba(95,211,155,0.42)' : e.block === 'bag' ? 'rgba(240,193,90,0.45)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, y, bw, rh, 10); ctx.stroke();
    drawItemIcon(r.out, bx + 32, y + rh / 2, 40);
    const nf = v19TextFit(r.name, bx + 60, y + 16, 160, it.color || '#eef4f9', 15.5, 800, 'left', 12);
    ctx.save(); ctx.font = `800 ${nf.fs}px ${FONT}`; const nw = ctx.measureText(nf.s).width; ctx.restore();
    let bxp = bx + 60 + nw + 10;
    const lvOk = kl >= r.kitchen;
    ctx.fillStyle = lvOk ? 'rgba(95,211,155,0.18)' : 'rgba(238,125,109,0.22)'; rr(bxp, y + 7, 84, 21, 6); ctx.fill(); ctx.strokeStyle = lvOk ? 'rgba(95,211,155,0.5)' : 'rgba(238,125,109,0.55)'; ctx.lineWidth = 1; rr(bxp, y + 7, 84, 21, 6); ctx.stroke();
    text(`厨房 Lv${r.kitchen}`, bxp + 42, y + 18, lvOk ? '#8fe3b4' : '#ffa898', 12, 'center', 700); bxp += 92;
    // 说明：可做 → Buff 全称；不可做 → 精确原因（分区：场景/灶台/等级/材料/背包）
    let line = '', col = 'rgba(196,212,226,0.92)';
    if (e.ok || e.block === 'bag') { line = db ? db.txt : r.desc; col = e.block === 'bag' ? '#f0c15a' : 'rgba(196,212,226,0.92)'; if (e.block === 'bag') line = (db ? db.txt + ' · ' : '') + `背包放不下（${e.bagWhy.txt}）→ 可做好即食/存箱`; }
    else if (e.block === 'lv') { line = `净水厨房需 Lv.${r.kitchen}（当前 Lv.${kl}）`; col = '#ff9e8e'; }
    else if (e.block === 'stove') { line = '还没灶台——先在上方打造简易灶台'; col = '#ff9e8e'; }
    else if (e.block === 'scene') { line = '只能在安全屋厨房做菜'; col = '#ff9e8e'; }
    else if (e.block === 'mat') { line = v19CookMissTxt(e); col = '#ff9e8e'; }
    v19TextFit(line, bxp + 2, y + 16, Math.max(80, btnX - 10 - bxp), col, 12.5, 600, 'left', 10.5);
    // 材料标签（含燃料木板）：够=绿✓ 不足=红「缺N」
    let cxp = bx + 60; const need = v19CookNeed(r);
    for (const k of Object.keys(need)) { if (cxp + 104 > btnX - 8) break; v19Chip(k, cxp, y + 37, need[k], v19Avail(k), 100, 22); cxp += 105; }
    const lab = v19CookBlockLabel(e, r); const hl = e.ok || e.block === 'bag';
    v5Btn('v8_cook', r.id, btnX, y + (rh - btnH) / 2, btnW, btnH, lab, e.ok ? 'ok' : e.block === 'bag' ? 'gold' : 'ghost', !hl, hl ? 14.5 : 12.5);
  }
  // ---- 底部：基础加工（熟食 / 净水） ----
  // ---- 底部：基础加工（4 列紧凑一行：熟食 / 净水 / 肉干 / 草药茶） ----
  const byy = y0 + 5 * (rh + gap) + 4, bh2 = Math.max(46, Math.min(60, by + bh - byy - 2));
  if (bh2 >= 40) {
    const kn = Math.max(1, KITCHEN_RECIPES.length), kGap = 8, kw = Math.floor((bw - kGap * (kn - 1)) / kn);
    KITCHEN_RECIPES.forEach((kr0, i) => {
      const cx = bx + i * (kw + kGap); const need = Object.assign({}, kr0.in, kr0.fuel);
      const miss = Object.keys(need).filter(k => v19Avail(k) < need[k]);
      const outSpace = Math.min(kitchenYield(), bagCanTake(kr0.out, kitchenYield())) + v19StashCanTake(kr0.out, kitchenYield());
      const okb = atSafe && !miss.length && outSpace > 0;
      ctx.fillStyle = okb ? 'rgba(95,211,155,0.08)' : 'rgba(255,255,255,0.035)'; rr(cx, byy, kw, bh2, 10); ctx.fill();
      ctx.strokeStyle = okb ? 'rgba(95,211,155,0.36)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.1; rr(cx, byy, kw, bh2, 10); ctx.stroke();
      drawItemIcon(kr0.out, cx + 24, byy + bh2 / 2, 32);
      const nm = `${ITEMS[kr0.out].name} ×${kitchenYield()}`;
      v19TextFit(nm, cx + 44, byy + 16, Math.max(40, kw - 44 - 78), '#e8eef4', 13.5, 700, 'left', 11);
      const cost = Object.keys(need).map(k => `${ITEMS[k].short || ITEMS[k].name}×${need[k]}`).join(' ');
      v19TextFit(cost, cx + 44, byy + bh2 - 14, Math.max(40, kw - 44 - 78), miss.length ? '#ff9e8e' : 'rgba(160,214,186,0.92)', 11, 600, 'left', 9.5);
      v5Btn('kcraft', kr0.id, cx + kw - 74, byy + (bh2 - 28) / 2, 68, 28, okb ? '加工' : (!atSafe ? '回屋' : miss.length ? '缺料' : '放不下'), okb ? 'ok' : 'ghost', !okb, okb ? 13 : 11.5);
    });
  }
  v19DrawChoice();
}

// =====================================================================================
//  4) 安全屋 / 探索 HUD（放大状态条与数值、左下武器栏不截断、快捷栏放大、交互提示不重叠）
// =====================================================================================
function drawHUD() {
  if (S.phase !== 'playing') return;
  const sc = SCENES[S.sceneId]; if (!sc) return;
  const w = WEAPONS[S.weaponId]; const st = S.weaponId === 'fists' ? null : S.weapons[S.weaponId];
  const inDistrict = sc.danger > 0 && S.sceneId !== 'safehouse';
  const clsDef = (typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === S.cls)) || null;

  // ================= 左上：状态条（图标 + 标签 + 数值全部放大） =================
  {
    const x = 14, y = 12, w0 = 308;
    const icons = [];
    if (S.bleed > 0) icons.push({ k: '流血', col: '#ee7d6d', txt: '×' + S.bleed, blink: true });
    if (painEff() > 5) icons.push({ k: '疼痛', col: '#ff9a4a', txt: Math.round(painEff()), blink: false });
    if (S.fatigue > 8) icons.push({ k: '疲劳', col: '#8fb4d0', txt: Math.round(S.fatigue), blink: S.fatigue > 60 });
    if (S.painkiller > 0) icons.push({ k: '镇痛', col: '#5fd39b', txt: Math.ceil(S.painkiller) + 's', blink: false });
    if (S.nausea > 0) icons.push({ k: '中毒', col: '#9fd85a', txt: Math.ceil(S.nausea) + 's', blink: false });
    const hpR = S.hp / maxHp(), lowHp = hpR < 0.3, lowH = S.hunger < LOW_HUNGER, lowR = S.rest < LOW_REST;
    const sm = stamMax(), sr = stamRatio(), lowS = S.stamina <= 0, lowS2 = sr < 0.25;
    const hgt = 178 + (icons.length ? 28 : 0);
    ctx.fillStyle = 'rgba(8,11,15,0.68)'; rr(x, y, w0, hgt, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,190,0.20)'; ctx.lineWidth = 1; rr(x, y, w0, hgt, 12); ctx.stroke();
    // 标题行：Lv · 职业 · 第 N 天 / 待分配点（分开排布，不挤成一团）
    text(`Lv.${S.level}`, x + 14, y + 22, '#f0c15a', 21, 'left', 800);
    text(clsDef ? clsDef.name : '幸存者', x + 78, y + 23, '#dbe4ec', 14, 'left', 700);
    if (S.attrPoints > 0 || S.skillPoints > 0) {
      ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(gameT * 4));
      const pt = `● 属性 ${S.attrPoints} · 技能 ${S.skillPoints}  (C)`;
      ctx.fillStyle = 'rgba(240,193,90,0.16)'; rr(x + w0 - 164, y + 9, 156, 24, 7); ctx.fill();
      text(pt, x + w0 - 86, y + 22.5, '#ffc65a', 12.5, 'center', 800); ctx.restore();
    } else text(`第 ${S.day} 天`, x + w0 - 12, y + 22, 'rgba(176,192,208,0.85)', 12.5, 'right', 600);
    if (V9.dot > 0) {
      const pul = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 5.5));
      ctx.save(); ctx.globalAlpha = pul; ctx.fillStyle = '#ff3b30'; circle(x + w0 - 3, y + 2, 10); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; circle(x + w0 - 3, y + 2, 10); ctx.stroke(); ctx.restore();
      text('!', x + w0 - 3, y + 6, '#fff', 13, 'center', 900);
      hot.push({ id: 'v9_lvdot', payload: null, x: x + w0 - 22, y: y - 8, w: 38, h: 26, disabled: false });
    }
    const bx = x + 12, bw = w0 - 24; let by = y + 42;
    const row = (lab, frac, col, valTxt, flash, ch) => {
      ctx.save(); if (flash) ctx.globalAlpha = 0.42 + 0.58 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = hexA(col, 0.92); rr(bx, by - 1, 24, 18, 5); ctx.fill();
      if (typeof v19StatusIcon === 'function') v19StatusIcon(ch, bx + 12, by + 8, col); else text(ch, bx + 12, by + 12, '#0b1014', 11.5, 'center', 900);
      text(lab, bx + 30, by + 11.5, flash ? col : '#c0cedb', 12.5, 'left', 700);
      const barX = bx + 64, barW = bw - 64 - 76;
      ctx.fillStyle = 'rgba(255,255,255,0.11)'; rr(barX, by + 3, barW, 9, 4.5); ctx.fill();
      const ww = clamp(frac, 0, 1) * (barW - 4); if (ww > 1) { ctx.fillStyle = col; rr(barX + 2, by + 5, ww, 5, 2.5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(barX + 2, by + 5, ww, 1.6, 0.8); ctx.fill(); }
      text(valTxt, bx + bw, by + 12, flash ? col : '#e2eaf1', 13, 'right', 700);
      ctx.restore(); by += 20;
    };
    row('生命', hpR, lowHp ? '#ff4a44' : '#e0564e', `${Math.ceil(S.hp)}/${maxHp()}`, lowHp, '命');
    row('体力', sr, lowS ? '#ff5a3a' : lowS2 ? '#ffb24a' : '#7fd86a', `${Math.round(S.stamina)}/${sm}`, lowS, '力');
    row('饱腹', S.hunger / 100, lowH ? '#ff6a3a' : '#d9903a', nf1(S.hunger) + '%', lowH, '饱');
    row('休息', S.rest / 100, lowR ? '#ff8a3a' : '#4a9ad9', nf1(S.rest) + '%', lowR, '休');
    row('感染', clamp(S.infection, 0, 100) / 100, S.infection >= 100 ? '#e03a8a' : S.infection >= 60 ? '#d0745a' : S.infection > 0.5 ? '#a070c8' : '#5f6e7a', nf1(S.infection) + '%', S.infection >= 60, '染');
    // 经验条 + 数值
    const yb = y + 166, xw = bw, xr = clamp(V9.xpShow, 0, 1), fl = clamp(V9.xpFlash, 0, 1);
    text(`经验 ${Math.round(S.xp)} / ${xpNext()}`, bx, yb - 6, 'rgba(226,200,128,0.9)', 12, 'left', 600);
    if (V9.gainT > 0 && V9.gain > 0) { ctx.save(); ctx.globalAlpha = clamp(V9.gainT / 0.6, 0, 1); text(`+${Math.round(V9.gain)} EXP`, bx + xw, yb - 6, '#ffe58a', 12.5, 'right', 800); ctx.restore(); }
    ctx.fillStyle = 'rgba(255,214,106,0.16)'; rr(bx, yb, xw, 6, 3); ctx.fill();
    if (fl > 0.02) { ctx.save(); ctx.globalAlpha = fl * 0.65; ctx.fillStyle = '#fff2b0'; rr(bx - 2, yb - 2, xw * xr + 4, 10, 5); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = fl > 0.05 ? '#fff0a8' : '#e8c24a'; rr(bx, yb, Math.max(2, xw * xr), 6, 3); ctx.fill();
    if (V9.gainT <= 0) V9.gain = 0;
    // 异常小标签（更大、字更清晰）
    if (icons.length) {
      let ix = x + 12, iy = y + 178;
      for (let i = 0; i < Math.min(3, icons.length); i++) { const ic = icons[i]; const lab = ic.k + ' ' + ic.txt; ctx.save(); ctx.font = `800 12.5px ${FONT}`; const tw = ctx.measureText(lab).width; ctx.restore();
        const wd = tw + 18; if (ix + wd > x + w0 - 6) break;
        ctx.save(); if (ic.blink) ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(gameT * 6));
        ctx.fillStyle = hexA(ic.col, 0.2); rr(ix, iy, wd, 22, 6); ctx.fill(); ctx.strokeStyle = hexA(ic.col, 0.9); ctx.lineWidth = 1.2; rr(ix, iy, wd, 22, 6); ctx.stroke();
        text(lab, ix + wd / 2, iy + 12, ic.col, 12.5, 'center', 800); ctx.restore(); ix += wd + 5; }
    }
  }

  // ================= 右上：区域 · 危险 · 威胁条 · 任务追踪（可折叠） =================
  {
    const rx = W - 16;
    if (sc.danger === 0) {
      text('安全屋 · 休整区', rx, 30, '#9fd8b0', 19, 'right', 800);
      text(`难度「${diff().name}」 · 击杀 ${S.kills} · 尸潮 ${S.hordes} · 用时 ${fmtTime(S.playTime)}`, rx, 55, 'rgba(176,192,208,0.82)', 12.5, 'right', 600);
    } else {
      const dcol = DANGER_COL[sc.danger] || '#ffd66a';
      const nm = sc.name.replace(/\s*·?\s*(街区|区域)?$/, '');
      text(nm, rx - 92, 31, '#ffe2b0', 19, 'right', 800);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i < sc.danger ? dcol : 'rgba(255,255,255,0.14)'; rr(rx - 84 + i * 16, 19, 12, 15, 3); ctx.fill(); }
      const hAt = hordeAt(); const warnAt = Math.max(40, hAt - 32); const tv = TH.v;
      const tcol = TH.horde ? '#ff4a3a' : tv >= warnAt ? '#ff9a3a' : tv >= hAt * 0.4 ? '#e8c24a' : '#6fa8d8';
      const warnBlink = TH.horde || tv >= warnAt || TH.warn;
      const bw = 224, bx = rx - bw, byy = 46;
      ctx.save(); if (warnBlink) ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = 'rgba(6,9,13,0.6)'; rr(bx - 4, byy - 5, bw + 8, 16, 8); ctx.fill();
      ctx.fillStyle = hexA(tcol, 0.92); rr(bx, byy - 1.5, Math.max(3, clamp(tv / hAt, 0, 1) * bw), 7, 3.5); ctx.fill();
      text(TH.horde ? `尸潮 ${TH.wave}/${TH.waves} 波` : (tv >= warnAt ? `⚠ 威胁 ${Math.round(tv)}/${hAt}` : `威胁 ${Math.round(tv)}/${hAt}`), bx - 10, byy + 3, tv >= warnAt ? '#ffb89a' : 'rgba(206,220,232,0.9)', 13, 'right', 800);
      ctx.restore();
      if (TH.cooldown > 0) text(`威胁冷却 ${Math.ceil(TH.cooldown)}s`, rx, byy + 26, 'rgba(176,192,208,0.8)', 12, 'right', 600);
      else if (inDistrict) text(`产出 ${Math.round(lootMult() * 100)}% · 第${S.visits[sc.id] || 1}次探索`, rx, byy + 26, 'rgba(176,192,208,0.8)', 12, 'right', 600);
    }
    // 任务追踪：标题可点击折叠；字号放大，超过 3 行折叠并显示「还有 N 条」
    const activeQ = S.quests.filter(q => !q.claimed);
    const totalQ = activeQ.length + (S.npcQuest ? 1 : 0);
    const qy0 = sc.danger === 0 ? 82 : 96; const qx = rx - 300, qw = 300;
    const rows = V9.qCol ? 0 : Math.min(3, totalQ), lineH = 21;
    const hh = 32 + (V9.qCol ? 0 : (rows ? rows * lineH + 6 : 24));
    ctx.fillStyle = 'rgba(6,9,13,0.42)'; rr(qx, qy0 - 17, qw, hh, 10); ctx.fill();
    hot.push({ id: 'v9_qfold', payload: null, x: qx, y: qy0 - 17, w: qw, h: 28, disabled: false });
    text(`任务追踪 · ${totalQ}${V9.qCol ? ' ▸' : ' ▾'}`, rx - 10, qy0, 'rgba(255,214,140,0.95)', 13.5, 'right', 800);
    if (!V9.qCol && rows > 0) {
      let qy = qy0 + 23, qn = 0;
      if (S.npcQuest && qn < 3) { const q = S.npcQuest; const dn = q.prog >= q.need; v19TextFit(`◆ 老陈·${q.title.replace('老陈的委托 · ', '')} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 10, qy, qw - 20, dn ? '#8fe3a4' : '#ffd66a', 13, 700, 'right', 11); qy += lineH; qn++; }
      for (const q of activeQ) { if (qn >= 3) break; const dn = q.prog >= q.need; v19TextFit(`· ${q.title} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 10, qy, qw - 20, dn ? '#8fe3a4' : 'rgba(214,224,234,0.9)', 13, 600, 'right', 11); qy += lineH; qn++; }
      if (totalQ > rows) text(`… 还有 ${totalQ - rows} 条（点击展开）`, rx - 10, qy, 'rgba(160,178,192,0.8)', 12, 'right', 600);
    } else if (!V9.qCol && !rows) text('回安全屋任务板接任务（E 任务板）', rx - 10, qy0 + 24, 'rgba(160,178,192,0.8)', 12.5, 'right', 600);
    // 连杀 / 尸潮加成
    if (V9.combo >= 2 && V9.comboT > 0) {
      const cw = 148, cx0 = rx - cw, cy0 = qy0 + hh + 4;
      ctx.fillStyle = 'rgba(30,16,6,0.78)'; rr(cx0, cy0, cw, 24, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,70,0.75)'; ctx.lineWidth = 1.2; rr(cx0, cy0, cw, 24, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,170,70,0.85)'; rr(cx0 + 2, cy0 + 21, (cw - 4) * clamp(V9.comboT / 6.5, 0, 1), 2, 1); ctx.fill();
      text(TH.horde ? `尸潮连杀 ×${V9.combo}` : `连杀 ×${V9.combo}`, cx0 + cw / 2, cy0 + 12.5, '#ffcf7a', 13, 'center', 800);
    }
  }

  // ================= 顶部中间：尸潮预警 / Boss / 尸潮横幅 =================
  let bannerY = 96;
  if (V19H.warnT > 0 && TH.horde) {
    // 预警：屏幕边缘红色脉冲 + 远景剪影提示（不仅弹文字）
    const pul = 0.5 + 0.5 * Math.abs(Math.sin(gameT * 7.5));
    ctx.save();
    const gr = ctx.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, `rgba(255,50,40,${0.32 * pul})`); gr.addColorStop(0.16, 'rgba(255,50,40,0)'); gr.addColorStop(0.84, 'rgba(255,50,40,0)'); gr.addColorStop(1, `rgba(255,50,40,${0.32 * pul})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const gv = ctx.createLinearGradient(0, H - 120, 0, H); gv.addColorStop(0, 'rgba(255,50,40,0)'); gv.addColorStop(1, `rgba(255,50,40,${0.26 * pul})`);
    ctx.fillStyle = gv; ctx.fillRect(0, H - 120, W, 120);
    ctx.restore();
  }
  if (inDistrict && bossRef && !bossRef.dead) {
    const bw = 430, bx = W / 2 - bw / 2, by = bannerY;
    ctx.fillStyle = 'rgba(20,8,14,0.82)'; rr(bx, by, bw, 40, 9); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,150,0.62)'; ctx.lineWidth = 1.6; rr(bx, by, bw, 40, 9); ctx.stroke();
    text(`☠ ${ZOMBIE_NAME[bossRef.type] || '特殊感染者'}  Lv.${bossRef.danger || sc.danger}`, bx + 14, by + 15, '#ff8ac0', 14, 'left', 800);
    text(`${Math.ceil(bossRef.hp)} / ${bossRef.maxHp}`, bx + bw - 14, by + 15, '#ffd0e0', 13, 'right', 700);
    bar(bx + 14, by + 24, bw - 28, 9, bossRef.hp / bossRef.maxHp, '#e03a8a', 'rgba(0,0,0,0.5)');
    bannerY += 46;
  }
  if (inDistrict && TH.horde && TH.waves > 0) {
    const cap = v19MaxActive(); let alive = 0; for (const z of zombies) if (!z.dead) alive++;
    const pulse = 0.62 + 0.38 * Math.abs(Math.sin(gameT * 6.5)); const bw = 560, bx = W / 2 - bw / 2, by = bannerY;
    ctx.fillStyle = `rgba(128,14,10,${0.78 * pulse})`; rr(bx, by, bw, 38, 9); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,100,${0.85 * pulse})`; ctx.lineWidth = 1.6; rr(bx, by, bw, 38, 9); ctx.stroke();
    const txt = V19H.warnT > 0 ? `⚠ 尸潮即将到来 · ${TH.waves} 波 · 约 ${Math.ceil(V19H.warnT)} 秒后涌入`
      : `☠ 尸潮来袭 · 第 ${TH.wave}/${TH.waves} 波 · 场上 ${alive}/${cap}${TH.pending > 0 ? ` · 排队 ${TH.pending}` : ''} · 击杀 ${V19H.killed || 0}`;
    text(txt, W / 2, by + 20.5, '#ffe6dc', 15, 'center', 800);
  } else if (inDistrict && TH.v >= Math.max(40, hordeAt() - 32)) {
    const pulse = 0.5 + 0.5 * Math.sin(gameT * 7); const bw = 400, bx = W / 2 - bw / 2, by = bannerY;
    ctx.fillStyle = `rgba(120,60,10,${0.66 * pulse})`; rr(bx, by, bw, 32, 8); ctx.fill();
    text(`⚠ 威胁过高：丧尸正在聚集（${Math.round(TH.v)}/${hordeAt()}）`, W / 2, by + 17, '#ffe8c8', 14, 'center', 800);
  }
  // 入场预警：街区尽头箭头 + 提示（尸潮期间 / 波次间隙）
  if (inDistrict && TH.horde && V19H.entryT > 0 && V19H.entrySide) {
    const a = clamp(V19H.entryT / 1.6, 0, 1); const side = V19H.entrySide; const pul = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 9));
    ctx.save(); ctx.globalAlpha = Math.min(1, a + 0.2);
    const ex = side > 0 ? W - 34 : 34, ey = H / 2;
    ctx.fillStyle = `rgba(255,120,90,${0.5 * pul})`; rr(side > 0 ? W - 128 : 12, ey - 18, 116, 36, 10); ctx.fill();
    ctx.strokeStyle = `rgba(255,170,140,${pul})`; ctx.lineWidth = 1.6; rr(side > 0 ? W - 128 : 12, ey - 18, 116, 36, 10); ctx.stroke();
    text(side > 0 ? '丧尸 ▶▶' : '◀◀ 丧尸', side > 0 ? W - 70 : 70, ey + 0.5, '#ffe2d6', 14, 'center', 800);
    ctx.restore();
  }

  // ================= 左下：当前武器（完整显示名称 / 等级 / 耐久·弹药） =================
  {
    const x = 14, w0 = 312, h0 = 84, y = H - 14 - h0;
    ctx.fillStyle = 'rgba(8,11,15,0.68)'; rr(x, y, w0, h0, 12); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.20)'; ctx.lineWidth = 1; rr(x, y, w0, h0, 12); ctx.stroke();
    const qlv = st ? (st.lv || 1) : 1; const qcol = st ? (QUAL_COL[qlv] || '#c8d2da') : '#9fb0bc';
    ctx.save(); ctx.beginPath(); rr(x + 8, y + 10, 84, 42, 7); ctx.clip(); drawWeaponIcon(S.weaponId, x + 50, y + 31, 72); ctx.restore();
    const tx = x + 100, tr = x + w0 - 12;
    const rawN = wDisplayName(S.weaponId);
    v19TextFit(rawN, tx, y + 19, tr - tx, qcol, 15.5, 800, 'left', 11.5);
    if (st) { text(`Lv.${qlv}`, tr, y + 19, qcol, 12.5, 'right', 700); }
    if (w.kind === 'gun') {
      const mag = st.mag, ms = magSize(S.weaponId), res = S.bag[w.ammo] || 0;
      text(`${mag}`, tx, y + 43, mag === 0 ? '#ff8a7a' : '#ffffff', 20, 'left', 800);
      ctx.save(); ctx.font = `800 20px ${FONT}`; const mw = ctx.measureText(`${mag}`).width; ctx.restore();
      text(`/ ${ms}`, tx + mw + 5, y + 44, '#c8d2da', 14, 'left', 700);
      text(`备弹 ${res}`, tr, y + 43, res <= 0 ? '#ff8a7a' : '#dbe4ec', 13.5, 'right', 700);
      const dr = clamp(st.dur / wDurMax(S.weaponId), 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(tx, y + 54, 150, 5, 2.5); ctx.fill(); ctx.fillStyle = dr < 0.3 ? '#ee7d6d' : '#8fa0ac'; rr(tx, y + 54, Math.max(2, dr * 150), 5, 2.5); ctx.fill();
      if (st.jammed) text('卡壳 · 按 R', tr, y + 31, Math.floor(gameT * 5) % 2 ? '#ff6a5a' : '#f0c15a', 12, 'right', 800);
      else if (P.reloading) text(P.reloadKind === 'unjam' ? '排障中…' : '装填中…', tr, y + 31, '#7fb3e0', 12, 'right', 700);
      else if (st.mods && st.mods.suppressor) text('消音', tr, y + 31, '#5fd39b', 12, 'right', 700);
    } else if (S.weaponId === 'fists') {
      text('徒手 · 不耗耐久', tx, y + 43, '#c8d2da', 13.5, 'left', 700);
    } else {
      const mx = wDurMax(S.weaponId), dr = clamp(st.dur / mx, 0, 1);
      text(`耐久 ${nf1(Math.min(st.dur, mx))} / ${nf1(mx)}`, tx, y + 40, dr < 0.25 ? '#ff9a8a' : '#dbe4ec', 13.5, 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(tx, y + 51, 150, 5, 2.5); ctx.fill(); ctx.fillStyle = dr < 0.25 ? '#ee7d6d' : '#e8c24a'; rr(tx, y + 51, Math.max(2, dr * 150), 5, 2.5); ctx.fill();
      if (st.dur <= 0) text('已损毁 40%', tr, y + 31, '#ee7d6d', 12, 'right', 800);
    }
    // 护具 4 格（加宽加字）
    for (let i = 0; i < 4; i++) { const inst = S.gear[ARMOR_SLOTS[i]]; const pct = inst ? clamp(inst.dur / durMaxOf(inst), 0, 1) : 0; const bx2 = tx + i * 27, by2 = y + 65;
      ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(bx2, by2, 25, 15, 4); ctx.fill();
      if (inst) { ctx.fillStyle = pct > 0.5 ? '#5fd39b' : pct > 0.2 ? '#e8b24a' : '#ee7d6d'; rr(bx2, by2, Math.max(5, pct * 25), 15, 4); ctx.fill(); }
      text(['头', '躯', '腿', '包'][i], bx2 + 12.5, by2 + 8.5, inst ? '#0b1014' : '#6a7682', 10.5, 'center', 900); }
    const nr = inDistrict ? P.noiseR : 0;
    const nCol = nr < 2 ? '#7fb3e0' : nr < 4 ? '#e8c24a' : nr < 6.5 ? '#ff9a3a' : '#ee7d6d';
    const stance = !inDistrict ? '安全' : P.crouch ? '潜行' : nr >= 4.5 ? '奔跑' : nr >= 4 ? '脚步' : nr >= 2 ? '安静' : '静谧';
    text(`噪音 ${nf1(nr)} · ${stance}`, tr, y + 73, P.crouch ? '#8fe3a4' : nCol, 11.5, 'right', 700);
  }

  // ================= 右下：1—9 快捷栏（格子 / 数字键 / 图标放大） =================
  {
    v9QuickEnsure();
    const rw = 344, rh = 84, x0 = W - 14, rx0 = x0 - rw, ry = H - 14 - rh;
    ctx.fillStyle = 'rgba(8,11,15,0.62)'; rr(rx0, ry, rw, rh, 12); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.18)'; ctx.lineWidth = 1; rr(rx0, ry, rw, rh, 12); ctx.stroke();
    const sw = 33, gap = 2.6, sy = ry + 8, sh = 48;
    const totalW = 9 * sw + 8 * gap; const sx0 = rx0 + (rw - totalW) / 2;
    let hoverI = -1;
    for (let i = 0; i < 9; i++) {
      const cx = sx0 + i * (sw + gap), sl = v9QuickSlot(i);
      const hov = mouse.x >= cx && mouse.x <= cx + sw && mouse.y >= sy && mouse.y <= sy + sh;
      if (hov) hoverI = i;
      const selW = sl && sl.kind === 'w' && S.weaponId === sl.id;
      const useNow = sl && sl.kind === 'i' && P.useT > 0 && P.useItem === sl.id;
      ctx.fillStyle = selW ? 'rgba(240,193,90,0.95)' : useNow ? 'rgba(110,200,255,0.45)' : hov ? 'rgba(120,150,180,0.5)' : 'rgba(84,104,124,0.4)';
      rr(cx, sy, sw, sh, 6); ctx.fill();
      if (selW) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; rr(cx, sy, sw, sh, 6); ctx.stroke(); }
      text(String(i + 1), cx + 4.5, sy + 11, selW ? '#3a2a08' : 'rgba(204,216,228,0.9)', 11, 'left', 800);
      if (sl) {
        if (sl.kind === 'w') {
          const ws = S.weapons[sl.id]; const qc = QUAL_COL[(ws && ws.lv) || 1] || '#c8d2da';
          ctx.save(); ctx.translate(cx + sw / 2, sy + 25); drawWeaponIcon(sl.id, 0, 0, 30); ctx.restore();
          if (ws && ws.dur <= 0) { ctx.fillStyle = 'rgba(200,50,40,0.68)'; rr(cx, sy, sw, sh, 6); ctx.fill(); text('损', cx + sw / 2, sy + 32, '#ffe0d8', 13, 'center', 900); }
        } else {
          ctx.save(); ctx.translate(cx + sw / 2, sy + 23); drawItemIcon(sl.id, 0, 0, 28); ctx.restore();
          const n = S.bag[sl.id] || 0;
          text('×' + n, cx + sw - 2.5, sy + sh - 7, n > 0 ? '#ffe2a0' : '#ff8a7a', 11.5, 'right', 800);
          if (useNow && P.useTotal > 0) { const pr = clamp(1 - P.useT / P.useTotal, 0, 1); ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(cx + 1, sy + sh - 7.5, sw - 2, 5.5, 2); ctx.fill(); ctx.fillStyle = '#7fb3e0'; rr(cx + 1.5, sy + sh - 7, (sw - 3) * pr, 4.5, 2); ctx.fill(); }
        }
      }
      if (V9.qPick > 0 && V9.qPickI === i) { ctx.strokeStyle = `rgba(255,240,180,${V9.qPick / 0.35})`; ctx.lineWidth = 2; rr(cx - 1, sy - 1, sw + 2, sh + 2, 7); ctx.stroke(); }
      hot.push({ id: 'v9_quick', payload: i, x: cx, y: sy, w: sw, h: sh, disabled: false });
    }
    if (hoverI >= 0) { const sl = v9QuickSlot(hoverI); const nm = sl ? (sl.kind === 'w' ? WEAPONS[sl.id].name : ITEMS[sl.id].name + ' ×' + (S.bag[sl.id] || 0)) : '空槽（在背包里点「绑定快捷栏」）';
      ctx.save(); ctx.font = `700 13px ${FONT}`; const tw = Math.max(110, ctx.measureText(nm).width + 24); ctx.restore();
      ctx.fillStyle = 'rgba(10,14,18,0.94)'; rr(rx0 + rw - tw, sy - 32, tw, 26, 7); ctx.fill(); ctx.strokeStyle = 'rgba(240,193,90,0.6)'; ctx.lineWidth = 1; rr(rx0 + rw - tw, sy - 32, tw, 26, 7); ctx.stroke(); text(nm, rx0 + rw - tw / 2, sy - 18, '#ffe9c0', 13, 'center', 700); }
    const dcMax = (S.hp < maxHp() * 0.3) ? 1.25 : 2.2; const dodgeTxt = V19.dodgeCd > 0 ? `翻滚 ${nf1(V19.dodgeCd)}s` : '翻滚就绪';
    text(`1~9 快捷栏 · Tab 背包 · C 人物 · Z ${dodgeTxt}`, sx0 + totalW / 2, ry + 72, V19.dodgeCd > 0 ? 'rgba(150,170,190,0.75)' : 'rgba(176,200,222,0.9)', 11.5, 'center', 600);
    const tw2 = totalWeight(), cc = carryCap(), over = tw2 > cc;
    text(`背包 ${bagUsed()}/${bagCap()} 格 · ${nf1(tw2)}/${nf1(cc)} kg` + (over ? ' 超重' : ''), x0 - 2, ry - 8, over ? '#ff9a6a' : 'rgba(214,224,234,0.92)', 13, 'right', 700);
    text(`护具 ${Math.round(armorDurabilityPct() * 100)}% · 评分 ${gearScore()} · 声望 ${S.rep}`, x0 - 2, ry - 28, 'rgba(176,192,208,0.82)', 12, 'right', 600);
  }
  // 低血医疗提醒（H 一键急救）：v14 的 v14PostRender 被空壳覆盖后这里补回；位置在武器栏/快捷栏之上，不与其重叠
  if (typeof v15DrawMedPrompt === 'function' && S.phase === 'playing' && !LOCK && !DLG) v15DrawMedPrompt();
}

// =====================================================================================
//  5) 交互提示（E 胶囊 + 低血医疗提示）：整体上移到快捷栏/武器栏之上，避免重叠
// =====================================================================================
function drawPrompt() {
  const pr = promptInfo; if (!pr || LOCK || S.panel || DLG || S.phase !== 'playing') return;
  const txt = pr.text || ''; ctx.font = `700 16px ${FONT}`; const tw = Math.min(ctx.measureText(txt).width, 540);
  const w = Math.min(W - 720, Math.max(280, tw + 84)), x = W / 2 - w / 2, y = H - 134, h = 40;
  const isNone = pr.act === 'none', isLock = pr.hold === 'lock';
  const pulse = 0.72 + 0.28 * Math.sin(gameT * 5);
  ctx.fillStyle = 'rgba(6,10,14,0.88)'; rr(x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = isNone ? 'rgba(140,156,170,0.4)' : isLock ? `rgba(255,214,106,${pulse})` : `rgba(120,220,160,${pulse * 0.85})`; ctx.lineWidth = 1.8; rr(x, y, w, h, 20); ctx.stroke();
  if (!isNone) {
    ctx.fillStyle = isLock ? '#ffd66a' : '#8fe0a8'; rr(x + 9, y + 8, 30, 24, 7); ctx.fill();
    ctx.fillStyle = '#14200f'; text(isLock ? '长按' : 'E', x + 24, y + 25, '#14200f', isLock ? 10 : 15, 'center', 900);
    v19TextFit(txt, x + 48, y + 24.5, w - 60, isLock ? '#ffe8b8' : '#e2f6e8', 16, 700, 'left', 12.5);
  } else v19TextFit(txt, x + 22, y + 24.5, w - 44, '#c8d4de', 15.5, 600, 'left', 12.5);
  if (isLock && keys['KeyE']) { bar(x + 16, y + h - 8, w - 32, 4, P.holdE / 0.45, '#ffd66a'); }
}
function v15DrawMedPrompt() {
  const m = v15MedInfo(); if (!m) return;
  const pulse = 0.62 + 0.38 * Math.abs(Math.sin(gameT * 4.2));
  const txt = m.id ? `生命垂危！按 H 使用 ${m.name}（剩余 ${m.n}）` : '无医疗品！撤离或寻找绷带 / 急救包';
  ctx.save(); ctx.globalAlpha = 0.62 + 0.38 * pulse;
  ctx.font = `800 15.5px ${FONT}`; const tw = ctx.measureText(txt).width;
  const w = Math.max(300, tw + 78), h = 40, x = W / 2 - w / 2, y = promptInfo ? (H - 180) : (H - 134);
  ctx.fillStyle = m.id ? 'rgba(60,8,8,0.9)' : 'rgba(46,10,10,0.9)'; rr(x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = m.id ? `rgba(255,86,72,${0.6 + 0.4 * pulse})` : 'rgba(255,120,100,0.6)'; ctx.lineWidth = 2; rr(x, y, w, h, 20); ctx.stroke();
  if (m.id) { ctx.fillStyle = 'rgba(255,86,72,0.95)'; rr(x + 10, y + 8, 26, 24, 6); ctx.fill(); text('H', x + 23, y + 25, '#fff', 15, 'center', 900); text(txt, x + 44, y + 25, '#ffe1da', 15.5, 'left', 800); }
  else text(txt, W / 2, y + 25, '#ffd6cc', 15.5, 'center', 800);
  ctx.restore();
  hot.push({ id: 'v15_med', payload: null, x, y, w, h, disabled: !m.id });
}