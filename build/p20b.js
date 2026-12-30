// =====================================================================================
//  v16 增量层 B（p20b）：背包/整备 + 人物总览（属性技能页）—— 图标放大·不再重叠·武器护具核心属性前置
//   · 整备（inv）：默认按 武器 / 护具 / 道具·材料 分区；武器/护具 = 大卡（≥52 图标 + 名称/品质 + 伤害·DPS·攻速 / 护甲·防咬 + 评分徽章 + 耐久条 + 占格·重量 + 状态徽章）
//                  道具/材料 = 网格格（图标 52px，格内只留图标 + 右下角数量角标；名称只在悬停提示 / 右侧详情显示）
//   · 人物总览（char/desk）：中列只留「当前武器 + 可替换武器 + 已装备护具」；右列 = 装备槽摘要之外：背包网格缩略（60×72 格、图标 42、最多 2 行可滚、间距 7px、半透明数量角标）+ 选中详情（按钮加大分主次）
//   · 全程：文本超长省略（悬停/详情看全名），不裁切、不重叠；不改任何数值与存档
// =====================================================================================
const V16UI = { cardTip: null };

// 文本宽度测量（小工具）
function v16Tw(s, fs, wt) { ctx.save(); ctx.font = `${wt || 600} ${fs}px ${FONT}`; const w = ctx.measureText(String(s)).width; ctx.restore(); return w; }
// 小徽章（独立底，不与进度条重叠）
function v16Pill(txt, x, y, h, col, bg, fs, alignRight) {
  fs = fs || 11.5; const tw = v16Tw(txt, fs, 700) + 16; const bx = alignRight === false ? x : x - tw;
  ctx.fillStyle = bg || 'rgba(240,193,90,0.18)'; rr(bx, y, tw, h, h / 2); ctx.fill();
  ctx.strokeStyle = col || V14C.amber; ctx.lineWidth = 1; rr(bx + 0.5, y + 0.5, tw - 1, h - 1, h / 2); ctx.stroke();
  text(txt, bx + tw / 2, y + h / 2, col || V14C.amber, fs, 'center', 700);
  return tw;
}

// ---------------- 1) 整备面板：武器 / 护具大卡（核心信息前置） ----------------
function v16BigCard(e, x, y, w, h) {
  const isW = e.t === 'w';
  const sel = S.invSrc === 'bag' && S.invSel === (isW ? 'w:' + e.id : e.key);
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  const locked = v13IsLocked(v13RefOfEntry(e));
  let cur = false, name = '', qcol = V14C.hi, badge = null, badgeCol = V14C.amber, badgeBg = V14C.amberDim;
  let main = '', mainVal = '', rest = '', dur = 0, durMax = 1, grids = 0, weight = 0, score = 0, sub = '', icon = null, barPct = 0;
  if (isW) {
    const wd = WEAPONS[e.id], st = S.weapons[e.id] || {}; const m = v12WeaponStatMap(e.id);
    cur = S.weaponId === e.id; name = wd.name; qcol = QUAL_COL[m.lv] || V14C.hi;
    main = m.melee ? '伤害' : '伤害/发'; mainVal = nf1(m.dmg1) + (wd.pellets > 1 ? `×${wd.pellets}` : '');
    rest = `攻速 ${nf1(m.rate)}/s · ${m.melee ? '范围' : '射程'} ${nf1(m.range)}m`;   // DPS 放到评分旁的副行，避免被截断成 “DPS 5…”
    dur = m.dur; durMax = m.durMax; barPct = clamp(m.dur / Math.max(1, m.durMax), 0, 1);
    grids = m.grids; weight = m.weight; score = m.score; sub = `DPS ${nf1(m.dmg1 * m.rate * (wd.pellets > 1 ? wd.pellets : 1))} · ${QUAL[m.lv]} · Lv.${m.lv}` + (st.affix && WEAPON_AFFIXES[st.affix] ? ` · ${WEAPON_AFFIXES[st.affix].name}` : '');
    if (cur) { badge = '装备中'; badgeCol = V14C.amber; badgeBg = V14C.amberDim; }
    else if (m.dur <= 0.0001 && m.melee) { badge = '破损'; badgeCol = V14C.red; badgeBg = V14C.redDim; }
    icon = (cx, cy) => drawWeaponIcon(e.id, cx, cy, 60);
  } else {
    const inst = e.inst; const d = ARMOR_DEFS[inst.def];
    cur = !!(e.eq && S.gear[d.slot] === inst); name = d.name; qcol = RARITY_COL[d.rarity] || V14C.hi;
    main = '护甲'; mainVal = nf1(d.armor); rest = `防咬 ${nf1(d.bite)}%` + (d.cap ? ` · 背包 +${d.cap} 格` : '') + ` · ${SLOT_NAMES[d.slot]}`;
    dur = inst.dur; durMax = durMaxOf(inst); barPct = clamp(inst.dur / Math.max(1, durMax), 0, 1);
    grids = v12ArmorGrids(inst); weight = v12ArmorWeight(inst); score = d.score + (inst.affix && !d.fixedAffix ? 4 : 0);
    sub = `${d.rarity} · ${e.eq ? '已装备' : '背包备用'}`;
    if (cur) { badge = '护具中'; badgeCol = V14C.amber; badgeBg = V14C.amberDim; }
    icon = (cx, cy) => drawGearIcon(inst.def, cx, cy, 54);
  }
  // 卡片底：武器=琥珀描边 / 护具=蓝色描边（“全部”下也有清晰视觉区分）
  ctx.fillStyle = sel ? 'rgba(240,193,90,0.22)' : cur ? 'rgba(240,193,90,0.10)' : hov ? V14C.card2 : 'rgba(255,255,255,0.035)';
  rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = sel ? V14C.amber : cur ? 'rgba(240,193,90,0.62)' : isW ? 'rgba(240,193,90,0.30)' : 'rgba(127,179,224,0.36)';
  ctx.lineWidth = sel ? 1.8 : 1.1; rr(x + 0.5, y + 0.5, w - 1, h - 1, 10); ctx.stroke();
  // 类型色条
  ctx.fillStyle = isW ? 'rgba(240,193,90,0.85)' : 'rgba(127,179,224,0.85)'; rr(x + 1, y + 12, 3, h - 24, 2); ctx.fill();
  hot.push({ id: 'v7_sel', payload: 'bag|' + (isW ? 'w:' + e.id : e.key), x, y, w, h, disabled: false });
  if (hov) V16UI.cardTip = { txt: name + ' · 评分 ' + nf1(score) + ' · ' + grids + ' 格 · ' + nf1(weight) + ' kg', x: mouse.x + 14, y: mouse.y + 20 };
  // 图标盒（≥52px）
  ctx.fillStyle = 'rgba(0,0,0,0.26)'; rr(x + 10, y + 10, 66, h - 20, 9); ctx.fill();
  icon(x + 43, y + h / 2);
  const nx = x + 84, nr = x + w - 10;
  // 行1：名称 + 状态徽章（独立徽章）
  text(v14Ellipsis(name, nr - nx - (badge ? 62 : 0), 14.5, 800), nx, y + 20, qcol, 14.5, 'left', 800);
  if (badge) v16Pill(badge, nr, y + 7, 19, badgeCol, badgeBg, 11);
  else if (locked) v16Pill('已锁定', nr, y + 7, 19, V14C.muted, 'rgba(255,255,255,0.06)', 11);
  // 行2：核心数值（伤害 / 护甲 主色突出）+ 其余简写
  let px = nx;
  text(main, px, y + 42, V14C.muted, 12, 'left', 500); px += v16Tw(main, 12, 500) + 5;
  text(mainVal, px, y + 42, '#ffd66a', 15.5, 'left', 800); px += v16Tw(mainVal, 15.5, 800) + 8;
  v14Ellipsis && text(v14Ellipsis(rest, Math.max(40, nr - px), 12, 500), px, y + 42, V14C.body, 12, 'left', 500);
  // 行3：耐久条 + 数值；右侧 占格·重量
  const gw = `${grids} 格 · ${nf1(weight)} kg`; const gtw = v16Tw(gw, 12, 600);
  text(gw, nr, y + 62, V14C.muted, 12, 'right', 600);
  const bwid = Math.max(48, Math.min(96, nr - nx - gtw - 96));
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(nx, y + 56.5, bwid, 7, 3.5); ctx.fill();
  ctx.fillStyle = barPct > 0.35 ? 'rgba(95,211,155,0.85)' : V14C.red; rr(nx, y + 56.5, Math.max(4, bwid * barPct), 7, 3.5); ctx.fill();
  text(`${nf1(Math.min(dur, durMax))}/${nf1(durMax)}`, nx + bwid + 7, y + 62, barPct > 0.35 ? V14C.body : V14C.red, 12, 'left', 600);
  // 行4：评分徽章（醒目数字）+ 品质/等级
  const spw = v16Pill(`评分 ${nf1(score)}`, nx + 56, y + 74, 21, '#1b1408', 'rgba(240,193,90,0.92)', 12.5, false);
  text(v14Ellipsis(sub, nr - (nx + 56 + spw + 7), 12, 500), nx + 56 + spw + 7, y + 88.5, V14C.muted, 12, 'left', 500);
  if (locked) v13DrawLock(x + 20, y + 20, 5);
}

// ---------------- 2) 网格格：只留图标（52px）+ 右下角数量角标（独立半透明底），名称不进格 ----------------
function v16Cell(e, x, y, w, h) {
  const k = e.k, it = ITEMS[k]; if (!it) return;
  const sel = S.invSrc === 'bag' && S.invSel === k;
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  if (hov) V8_HOV = { src: 'bag', k, x, y, w, h };
  const locked = v13IsLocked(v13RefOfEntry(e));
  ctx.fillStyle = sel ? 'rgba(240,193,90,0.22)' : hov ? V14C.card2 : 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = sel ? V14C.amber : hov ? 'rgba(200,220,240,0.30)' : 'rgba(140,170,198,0.14)'; ctx.lineWidth = sel ? 1.8 : 1; rr(x + 0.5, y + 0.5, w - 1, h - 1, 10); ctx.stroke();
  hot.push({ id: 'v7_sel', payload: 'bag|' + k, x, y, w, h, disabled: false });
  drawItemIcon(k, x + w / 2, y + h / 2 - 2, 52);
  const n = S.bag[k] || 0;
  if (n > 1) {
    const t = '×' + n; const tw = Math.max(26, v16Tw(t, 12.5, 800) + 14);
    ctx.fillStyle = 'rgba(6,10,16,0.80)'; rr(x + w - tw - 4, y + h - 23, tw, 19, 6); ctx.fill();
    text(t, x + w - 4 - tw / 2, y + h - 9, '#ffffff', 12.5, 'center', 800);
  }
  if (v15IsProtected(k)) { ctx.fillStyle = V14C.blue; ctx.beginPath(); ctx.arc(x + 11, y + 12, 4, 0, Math.PI * 2); ctx.fill(); }
  if (locked) v13DrawLock(x + w - 14, y + 13, 5);
  if (hov) V16UI.cardTip = { txt: `${it.name}${n > 1 ? ' ×' + n : ''} · ${v7ItemCat(k)} · ${nf1((it.weight || 0) * n)} kg`, x: mouse.x + 14, y: mouse.y + 20 };
}

// ---------------- 3) 整备面板（覆盖 p16b / p18b） ----------------
function drawV7InvPanel(bx, by, bw, bh) {
  const dw = 316, lw = bw - dw - 12;
  const cat = S.invCat || 'all';
  V16UI.cardTip = null;
  // —— 分类筛选（加大 30 高，带数量） ——
  const all = v12BagEntries('all');
  let fx = bx;
  for (const c of V7_CATS) {
    const cnt = c.id === 'all' ? all.length : all.filter(e => v12CatHit(c.id, e)).length;
    const label = c.name + (cnt > 0 ? ' ' + cnt : '');
    const bwC = Math.max(52, Math.ceil(v16Tw(label, 12.5, 600)) + 20);
    uiButton('v7cat', c.id, fx, by, bwC, 30, label, { active: cat === c.id, fs: 12.5, col: cat === c.id ? undefined : 'rgba(42,56,70,0.88)' });
    fx += bwC + 5;
  }
  // —— 头部：占格 / 负重（主数值加粗；超重红色） ——
  const wRatio = bagWeight() / Math.max(0.1, carryCap());
  const overW = bagWeight() > carryCap() + 0.05;
  const hy = by + 51;
  let hx = bx + 2;
  text('背包', hx, hy, V14C.muted, 13, 'left', 500); hx += v16Tw('背包', 13, 500) + 5;
  text(`${bagUsed()}/${bagCap()} 格`, hx, hy, V14C.hi, 15.5, 'left', 800); hx += v16Tw(`${bagUsed()}/${bagCap()} 格`, 15.5, 800) + 14;
  text('负重', hx, hy, V14C.muted, 13, 'left', 500); hx += v16Tw('负重', 13, 500) + 5;
  text(`${nf1(bagWeight())}/${nf1(carryCap())} kg`, hx, hy, overW ? V14C.red : V14C.hi, 15.5, 'left', 800); hx += v16Tw(`${nf1(bagWeight())}/${nf1(carryCap())} kg`, 15.5, 800) + 12;
  bar(hx, hy - 7, Math.min(120, bx + lw - hx - 168), 7, wRatio, overW ? V14C.red : 'rgba(95,211,155,0.8)', 'rgba(255,255,255,0.07)');
  // 翻页按钮（内容超出可滚动：滚轮 / ▲▼）
  V16.invMax = V16.invMax || 0;
  if (V16.invMax > 0) {
    uiButton('v16_scroll', '-1', bx + lw - 76, hy - 15, 34, 24, '▲', { fs: 13, disabled: V16.invScroll <= 0 });
    uiButton('v16_scroll', '1', bx + lw - 38, hy - 15, 34, 24, '▼', { fs: 13, disabled: V16.invScroll >= V16.invMax });
  }
  // —— 内容区（虚拟滚动） ——
  const vy0 = by + 64, vh = bh - 64 - 40, vy1 = vy0 + vh;
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; rr(bx, vy0, lw, vh, 10); ctx.fill();
  const W = all.filter(e => e.t === 'w'), A = all.filter(e => e.t === 'a'), I = all.filter(e => e.t === 'item');
  const showW = (cat === 'all' || cat === 'weapon') && W.length, showA = (cat === 'all' || cat === 'armor') && A.length;
  const showI = (cat !== 'weapon' && cat !== 'armor') && I.length;
  const items = []; let cy = 2;
  const cardW = Math.floor((lw - 12 - 10 - 8) / 2), cardH = 100, cGap = 8;
  const cellW = 86, cellH = 100, gGap = 6, cols = Math.max(1, Math.floor((lw - 12 + gGap) / (cellW + gGap)));
  const addSec = (s, col) => { items.push({ t: 'sec', s, col, y: cy }); cy += 28; };
  if (showW) {
    addSec(`武器 · ${W.length} 把　（大卡：伤害 · 攻速 · 评分 · 耐久条 · 占格/重量）`, V14C.amber);
    for (let i = 0; i < W.length; i += 2) { for (let j = 0; j < 2 && i + j < W.length; j++) items.push({ t: 'card', e: W[i + j], x: 6 + j * (cardW + cGap), y: cy, w: cardW, h: cardH }); cy += cardH + cGap; }
    cy += 4;
  }
  if (showA) {
    addSec(`护具 · ${A.length} 件　（大卡：护甲 · 防咬 · 评分 · 耐久条 · 占格/重量）`, V14C.blue);
    for (let i = 0; i < A.length; i += 2) { for (let j = 0; j < 2 && i + j < A.length; j++) items.push({ t: 'card', e: A[i + j], x: 6 + j * (cardW + cGap), y: cy, w: cardW, h: cardH }); cy += cardH + cGap; }
    cy += 4;
  }
  if (showI) {
    addSec(`道具 · 材料 · 弹药 · ${I.length} 种　（图标网格：格子只显示图标 + 数量角标；名称悬停 / 选中后在右侧详情查看）`, '#9fb4c2');
    for (let i = 0; i < I.length; i++) items.push({ t: 'cell', e: I[i], x: 6 + (i % cols) * (cellW + gGap), y: cy + Math.floor(i / cols) * (cellH + gGap), w: cellW, h: cellH });
    cy += Math.ceil(I.length / cols) * (cellH + gGap) + 4;
  }
  V16.invMax = Math.max(0, Math.ceil(cy - vh + 4));
  V16.invScroll = clamp(V16.invScroll || 0, 0, V16.invMax);
  const sc = V16.invScroll;
  ctx.save(); ctx.beginPath(); ctx.rect(bx, vy0, lw, vh); ctx.clip();
  if (!items.length) text('（这一类里没有物品）', bx + lw / 2, vy0 + 60, V14C.muted, 14, 'center', 600);
  for (const it of items) {
    if (it.t === 'sec') {
      const sy = vy0 + it.y - sc; if (sy < vy0 - 24 || sy > vy1 + 24) continue;
      text(it.s, bx + 8, sy + 18, it.col, 13, 'left', 700);
      continue;
    }
    const sy = vy0 + it.y - sc; if (sy < vy0 - 1 || sy + it.h > vy1 + 1) continue;   // 只绘制/注册完整可见的卡与格：半截不显示、热区不压到头部滚动按钮
    if (it.t === 'card') v16BigCard(it.e, bx + it.x, sy, it.w, it.h);
    else v16Cell(it.e, bx + it.x, sy, it.w, it.h);
  }
  ctx.restore();
  // 滚动条
  if (V16.invMax > 0) {
    const th = Math.max(28, vh * vh / (vh + V16.invMax));
    const ty = vy0 + (vh - th) * (sc / V16.invMax);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(bx + lw - 7, vy0 + 4, 4, vh - 8, 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,193,90,0.55)'; rr(bx + lw - 7, ty, 4, th, 2); ctx.fill();
  }
  // —— 底部：负重条 + 汇总（在面板内，不再画到面板外） ——
  const sbY = by + bh - 24;
  bar(bx + 8, sbY, lw - 16, 8, wRatio, overW ? V14C.red : wRatio > 0.85 ? '#e8b45a' : '#7fc8a8', 'rgba(255,255,255,0.07)');
  text(v14Ellipsis(`占格 ${bagUsed()}/${bagCap()} · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg（${Math.round(wRatio * 100)}%）· 武器 ${v12WeaponGridsOwned()} 格 · 护具 ${v12ArmorGridsBag() + v12ArmorGridsEquipped()} 格 · 储物箱不计入玩家负重`, lw - 16, 12, 600), bx + 6, by + bh - 5, overW ? V14C.red : V14C.muted, 12, 'left', 600);
  // —— 右侧：选中详情 ——
  v7ItemDetail(bx + lw + 12, by, dw, bh, 'bag', S.sceneId === 'safehouse');
  // 悬停全名提示（不裁切）
  if (V16UI.cardTip) {
    const t = V16UI.cardTip; const tw = v16Tw(t.txt, 12.5, 600) + 18;
    const tx = Math.min(W - tw - 8, Math.max(8, t.x)), ty = Math.min(H - 30, t.y);
    ctx.fillStyle = 'rgba(8,13,20,0.96)'; rr(tx, ty, tw, 24, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(240,193,90,0.45)'; ctx.lineWidth = 1; rr(tx + 0.5, ty + 0.5, tw - 1, 23, 7); ctx.stroke();
    text(t.txt, tx + 9, ty + 16, '#fdf3dc', 12.5, 'left', 600);
  }
}

// ---------------- 4) 人物总览右列：背包网格缩略（放大 60×72，最多 2 行可滚动，间距 7） + 选中详情（按钮加大） ----------------
function v16CharKey(e) { return e.t === 'item' ? e.k : e.t === 'w' ? 'w:' + e.id : e.key; }
function v13DrawCharBag(rx, by, rw, bh) {
  const entries = v12BagEntries('all').map(e => ({ e, key: v16CharKey(e) }));
  const ordered = entries.slice().sort((a, b) => { const w = (x) => x.e.t === 'w' ? 0 : x.e.t === 'a' ? (x.e.eq ? 1 : 0) : 1; const d = (x) => x.e.t === 'item' ? ITEM_ORDER.indexOf(x.e.k) : 0; return w(a) - w(b) || d(a) - d(b); });
  // 头部：占格 / 负重 + 条
  const wRatio = bagWeight() / Math.max(0.1, carryCap()); const overW = bagWeight() > carryCap() + 0.05;
  text(`背包 ${bagUsed()}/${bagCap()} 格`, rx + 10, by + 17, V14C.hi, 15, 'left', 800);
  text(`负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg`, rx + 196, by + 17, overW ? V14C.red : V14C.hi, 15, 'left', 800);
  if (ordered.length > 0) {
    // 翻行按钮（2 行视口）
    uiButton('v16_cbag', '-1', rx + rw - 78, by + 3, 32, 24, '▲', { fs: 12.5, disabled: V16.cbagScroll <= 0 });
    uiButton('v16_cbag', '1', rx + rw - 42, by + 3, 32, 24, '▼', { fs: 12.5, disabled: false });
  }
  bar(rx + 10, by + 26, rw - 20, 6, wRatio, overW ? V14C.red : 'rgba(95,211,155,0.8)', 'rgba(255,255,255,0.07)');
  // 网格视口：2 行可滚
  const cellW = 60, cellH = 72, gap = 7, gx0 = rx + 8, gy0 = by + 40;
  const cols = Math.max(4, Math.floor((rw - 16 + gap) / (cellW + gap)));
  const visRows = 2, visH = visRows * cellH + (visRows - 1) * gap;
  const totalRows = Math.max(1, Math.ceil(ordered.length / cols));
  const maxRow = Math.max(0, totalRows - visRows);
  V16.cbagScroll = clamp(V16.cbagScroll || 0, 0, maxRow);
  const r0 = V16.cbagScroll;
  const curSel = S.invSrc === 'bag' ? S.invSel : null;
  let hovKey = null;
  ctx.save(); ctx.beginPath(); ctx.rect(rx, gy0 - 2, rw, visH + 4); ctx.clip();
  for (let i = 0; i < ordered.length; i++) {
    const row = Math.floor(i / cols), colI = i % cols; if (row < r0 || row >= r0 + visRows) continue;
    const it = ordered[i]; const e = it.e; const cx = gx0 + colI * (cellW + gap), cy = gy0 + (row - r0) * (cellH + gap);
    const sel = curSel && (curSel === it.key || (e.t === 'item' && curSel === e.k));
    const inUse = (e.t === 'w' && S.weaponId === e.id) || (e.t === 'a' && e.eq);
    const hov = mouse.x >= cx && mouse.x <= cx + cellW && mouse.y >= cy && mouse.y <= cy + cellH;
    ctx.fillStyle = sel ? 'rgba(240,193,90,0.26)' : hov ? V14C.card2 : inUse ? 'rgba(240,193,90,0.10)' : 'rgba(255,255,255,0.045)'; rr(cx, cy, cellW, cellH, 9); ctx.fill();
    ctx.strokeStyle = sel ? V14C.amber : inUse ? 'rgba(240,193,90,0.55)' : 'rgba(140,170,198,0.16)'; ctx.lineWidth = sel ? 1.8 : 1; rr(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1, 9); ctx.stroke();
    hot.push({ id: 'v13_cell', payload: 'bag|' + it.key, x: cx, y: cy, w: cellW, h: cellH, disabled: false });
    // 图标（≥40px），不再塞名称
    if (e.t === 'item') {
      const n = S.bag[e.k] || 0; drawItemIcon(e.k, cx + cellW / 2, cy + cellH / 2 - 1, 42);
      if (n > 1) { const t = '×' + n; const tw = Math.max(24, v16Tw(t, 11.5, 800) + 12); ctx.fillStyle = 'rgba(6,10,16,0.80)'; rr(cx + cellW - tw - 3, cy + cellH - 20, tw, 17, 5); ctx.fill(); text(t, cx + cellW - 3 - tw / 2, cy + cellH - 8, '#ffffff', 11.5, 'center', 800); }
      if (hov) V8_HOV = { src: 'bag', k: e.k, x: cx, y: cy, w: cellW, h: cellH };
    } else if (e.t === 'w') {
      const st = S.weapons[e.id];
      drawWeaponIcon(e.id, cx + cellW / 2, cy + cellH / 2 - 1, 46);
      if (inUse) { ctx.fillStyle = 'rgba(240,193,90,0.92)'; rr(cx + 3, cy + 3, 30, 16, 5); ctx.fill(); text('装备', cx + 18, cy + 14.5, '#1b1408', 10.5, 'center', 800); }
      else if (st.dur <= 0.0001 && WEAPONS[e.id].kind === 'melee') { ctx.fillStyle = 'rgba(238,125,109,0.9)'; rr(cx + 3, cy + 3, 30, 16, 5); ctx.fill(); text('破损', cx + 18, cy + 14.5, '#2a0b08', 10.5, 'center', 800); }
    } else {
      drawGearIcon(e.inst.def, cx + cellW / 2, cy + cellH / 2 - 1, 42);
      if (inUse) { ctx.fillStyle = 'rgba(240,193,90,0.92)'; rr(cx + 3, cy + 3, 30, 16, 5); ctx.fill(); text('装备', cx + 18, cy + 14.5, '#1b1408', 10.5, 'center', 800); }
    }
    if (v13IsLocked(v13RefOfEntry(e))) v13DrawLock(cx + cellW - 12, cy + 12, 4.6);
    if (hov) hovKey = it.key;
  }
  ctx.restore();
  if (!ordered.length) text('背包空空如也', rx + rw / 2, gy0 + 40, V14C.faint, 13, 'center', 500);
  // 行数提示（独立一行，不再压住其它文字）
  const infoY = gy0 + visH + 14;
  const rest = Math.max(0, ordered.length - (r0 + visRows) * cols);
  text(`共 ${ordered.length} 项 · 第 ${r0 + 1}–${Math.min(totalRows, r0 + visRows)} / ${totalRows} 行` + (rest > 0 ? ` · 下方还有 ${rest} 项（▲▼ 或滚轮翻看）` : ''), rx + rw / 2, infoY, V14C.muted, 12, 'center', 500);
  // —— 选中 / 悬停详情区（上下分区，不挤压网格） ——
  const footH = 44, detailH = Math.max(156, by + bh - footH - 6 - (infoY + 8));
  const dy0 = infoY + 8;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(rx + 4, dy0, rw - 8, detailH, 10); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(rx + 4.5, dy0 + 0.5, rw - 9, detailH - 1, 10); ctx.stroke();
  const key = curSel && (ordered.some(o => o.key === curSel || (o.e.t === 'item' && o.e.k === curSel))) ? curSel : (hovKey || curSel);
  const ref = key ? v13Ref(key) : null;
  if (!ref) {
    text('左键选中背包格 · 查看详情与操作', rx + rw / 2, dy0 + detailH / 2 - 10, V14C.muted, 13, 'center', 500);
    text(`占格 ${bagUsed()}/${bagCap()} · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg · 评分 ${nf1(gearScore())}`, rx + rw / 2, dy0 + detailH / 2 + 12, V14C.faint, 12, 'center', 500);
    return;
  }
  const locked = v13IsLocked(ref); let nm = '', qcol = '#fdf3dc', sub = '', stat1 = '', stat1Col = '#ffd66a', icon = null, badge = null, badgeCol = V14C.amber, badgeBg = V14C.amberDim;
  let barPct = -1, durTxt = '', extra = '';
  if (ref.t === 'item') {
    const it = ITEMS[ref.k]; const n = S.bag[ref.k] || 0; nm = it.name; sub = `${v7ItemCat(ref.k)} · 数量 ×${n}`;
    stat1 = `${nf1(it.weight || 0)} kg/个`; extra = `共 ${nf1((it.weight || 0) * n)} kg · ${Math.ceil(n / (STACK[ref.k] || 1))} 格`;
    icon = (cx, cy) => drawItemIcon(ref.k, cx, cy, 50);
  } else if (ref.t === 'w') {
    const wd = WEAPONS[ref.id]; const m = v12WeaponStatMap(ref.id); nm = wd.name; qcol = QUAL_COL[m.lv] || V14C.hi;
    stat1 = `${m.melee ? '伤害' : '伤害/发'} ${nf1(m.dmg1)}`; sub = `${QUAL[m.lv]} · 评分 ${nf1(m.score)} · 攻速 ${nf1(m.rate)}/s`;
    extra = `${m.grids} 格 · ${nf1(m.weight)} kg · 射程/范围 ${nf1(m.range)}m · DPS ${nf1(m.dmg1 * m.rate * (wd.pellets > 1 ? wd.pellets : 1))}`;
    barPct = clamp(m.dur / Math.max(1, m.durMax), 0, 1); durTxt = `耐久 ${nf1(m.dur)}/${nf1(m.durMax)}`;
    badge = S.weaponId === ref.id ? '装备中' : (m.dur <= 0.0001 && m.melee ? '破损' : null); if (badge === '破损') { badgeCol = V14C.red; badgeBg = V14C.redDim; }
    icon = (cx, cy) => drawWeaponIcon(ref.id, cx, cy, 52);
  } else {
    const inst = ref.eq ? S.gear[ref.slot] : ref.inst; const d = ARMOR_DEFS[inst.def]; const mxd = durMaxOf(inst);
    nm = d.name; qcol = RARITY_COL[d.rarity] || '#fdf3dc';
    stat1 = `护甲 ${nf1(d.armor)}`; sub = `${d.rarity} · ${SLOT_NAMES[d.slot]} · 评分 ${nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0))}`;
    extra = `防咬 ${nf1(d.bite)}% · ${v12ArmorGrids(inst)} 格 · ${nf1(v12ArmorWeight(inst))} kg` + (d.cap ? ` · 容量 +${d.cap}` : '');
    barPct = clamp(inst.dur / Math.max(1, mxd), 0, 1); durTxt = `耐久 ${nf1(inst.dur)}/${nf1(mxd)}`;
    badge = ref.eq ? '装备中' : null;
    icon = (cx, cy) => drawGearIcon(inst.def, cx, cy, 50);
  }
  // 头部：大图标 + 名称 + 状态徽章（独立，不与进度条重叠）
  icon(rx + 38, dy0 + 36);
  let nx = rx + 70;
  text(v14Ellipsis(nm, rw - 70 - (badge ? 80 : 16) - 8, 15.5, 800), nx, dy0 + 26, qcol, 15.5, 'left', 800);
  if (badge) v16Pill(badge, rx + rw - 14, dy0 + 13, 20, badgeCol, badgeBg, 11.5);
  else if (locked) v16Pill('已锁定', rx + rw - 14, dy0 + 13, 20, V14C.muted, 'rgba(255,255,255,0.06)', 11.5);
  // 核心数值行（主色突出）+ 副行
  text(stat1, nx, dy0 + 50, stat1Col, 15, 'left', 800);
  const s1w = v16Tw(stat1, 15, 800);
  text(v14Ellipsis(sub, rx + rw - 16 - (nx + s1w + 10), 12.5, 600), nx + s1w + 10, dy0 + 50, V14C.body, 12.5, 'left', 600);
  text(v14Ellipsis(extra, rw - 88, 12, 500), nx, dy0 + 68, V14C.muted, 12, 'left', 500);
  if (barPct >= 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(nx, dy0 + 76, 110, 7, 3.5); ctx.fill();
    ctx.fillStyle = barPct > 0.35 ? 'rgba(95,211,155,0.85)' : V14C.red; rr(nx, dy0 + 76, Math.max(4, 110 * barPct), 7, 3.5); ctx.fill();
    text(durTxt, nx + 118, dy0 + 83, barPct > 0.35 ? V14C.body : V14C.red, 12, 'left', 600);
  }
  // 操作区：按钮加大、分主次（主操作 38 高实心；次操作 30 高；危险操作弱化）
  const acts = [];
  if (ref.t === 'item') { const itm = ITEMS[ref.k]; if (itm && v7CanUse(ref.k)) acts.push(['use|' + key, ref.k === 'book' ? '阅读' : '使用', 'ok']); }
  if (ref.t === 'w') { if (S.weaponId === ref.id) acts.push(['unequip|' + key, '卸下', 'ghost']); else acts.push(['equip|' + key, '装备', 'ok']); }
  if (ref.t === 'a') { if (ref.eq) acts.push(['unequip|' + key, '卸下', 'ghost']); else acts.push(['equip|' + key, '换上', 'ok']); }
  const ask = S.dropAsk === 'x:' + v13RefKey(ref);
  const ax = rx + 12, aw = rw - 24;
  // 底行：锁定 / 丢弃（各半）；其上：分解（如有）/ 主操作全宽
  let byy = dy0 + detailH - 12;
  const dropLabel = ask ? '确认丢弃？' : (ref.t === 'w' && S.weaponId === ref.id || ref.t === 'a' && ref.eq ? '卸下并丢弃' : '丢弃');
  const canSalv = v13CanSalvage(ref);
  if (canSalv) {
    byy -= 30;
    v5Btn('v13_act', 'lock|' + key, ax, byy, Math.floor((aw - 6) / 2), 30, locked ? '解锁' : '锁定', locked ? 'gold' : 'ghost', false, 12.5);
    v5Btn('v13_act', 'drop|' + key, ax + Math.floor((aw - 6) / 2) + 6, byy, Math.ceil((aw - 6) / 2), 30, dropLabel, ask ? 'red' : 'danger', false, 12.5);
    byy -= 34;
    v5Btn('v13_act', 'salv|' + key, ax, byy, aw, 28, '分解为材料', 'danger', !v13CanDrop(ref, true), 12);
  } else {
    byy -= 30;
    const bwS = Math.floor((aw - 6) / 2);
    v5Btn('v13_act', 'lock|' + key, ax, byy, bwS, 30, locked ? '解锁' : '锁定', locked ? 'gold' : 'ghost', false, 12.5);
    v5Btn('v13_act', 'drop|' + key, ax + bwS + 6, byy, aw - bwS - 6, 30, dropLabel, ask ? 'red' : 'danger', false, 12.5);
  }
  byy -= 40;
  if (acts.length) v5Btn('v13_act', acts[0][0], ax, byy, aw, 36, acts[0][1] + (ref.t === 'item' && ITEMS[ref.k] && ITEMS[ref.k].kind === 'food' ? '（立即食用）' : ''), acts[0][2], false, 14.5);
  else v5Btn('v13_act', 'noop|' + key, ax, byy, aw, 36, ref.t === 'item' ? '材料 · 不可直接使用' : '无可用操作', 'ghost', true, 13);
  if (!v13CanDrop(ref, true)) text(v13IsLocked(ref) ? '已锁定：解锁后可丢弃 / 分解' : '任务 / 钥匙 / 关键道具：不可丢弃、不可分解', rx + rw - 14, dy0 + detailH - 108, v13IsLocked(ref) ? V14C.amber : V14C.red, 11.5, 'right', 500);
}

// ---------------- 5) 人物面板（覆盖 p9b drawCharPanel）：左=属性技能 / 中=当前武器+可替换武器+已装备护具 / 右=背包网格缩略+详情 ----------------
function drawCharPanel(bx, by, bw, bh) {
  const cls = CLASSES.find(c => c.id === S.cls) || CLASSES[0];
  const lw = 300, mw = 322;
  if (typeof v13DrawCharLeft === 'function') v13DrawCharLeft(bx, by, lw, bh, cls);
  // ---------- 中列 ----------
  const mx = bx + lw + 10;
  ctx.fillStyle = V14C.card; rr(mx, by, mw, bh, 12); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(mx + 0.5, by + 0.5, mw - 1, bh - 1, 12); ctx.stroke();
  // —— 当前武器（突出伤害 / 评分） ——
  text('当前武器', mx + 12, by + 20, V14C.amber, 14.5, 'left', 800);
  const cwBoxY = by + 28, cwBoxH = 92;
  ctx.fillStyle = 'rgba(240,193,90,0.10)'; rr(mx + 8, cwBoxY, mw - 16, cwBoxH, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(240,193,90,0.45)'; ctx.lineWidth = 1.2; rr(mx + 8.5, cwBoxY + 0.5, mw - 17, cwBoxH - 1, 10); ctx.stroke();
  const cwId = WEAPONS[S.weaponId] ? S.weaponId : 'fists';
  const cm = v12WeaponStatMap(cwId), cwd = WEAPONS[cwId];
  drawWeaponIcon(cwId, mx + 48, cwBoxY + cwBoxH / 2, 58);
  text(v14Ellipsis(wDisplayName(cwId), mw - 100 - 84, 14.5, 800), mx + 94, cwBoxY + 24, QUAL_COL[cm.lv] || V14C.hi, 14.5, 'left', 800);
  v16Pill(`评分 ${nf1(cm.score)}`, mx + mw - 14, cwBoxY + 10, 22, '#1b1408', 'rgba(240,193,90,0.92)', 12.5);
  text(`${cm.melee ? '伤害' : '伤害/发'} ${nf1(cm.dmg1)}${cwd && cwd.pellets > 1 ? '×' + cwd.pellets : ''}`, mx + 94, cwBoxY + 46, '#ffd66a', 17, 'left', 800);
  text(`攻速 ${nf1(cm.rate)}/s · DPS ${nf1(cm.dmg1 * cm.rate * (cwd && cwd.pellets > 1 ? cwd.pellets : 1))}`, mx + 94 + v16Tw(`${cm.melee ? '伤害' : '伤害/发'} ${nf1(cm.dmg1)}${cwd && cwd.pellets > 1 ? '×' + cwd.pellets : ''}`, 17, 800) + 10, cwBoxY + 46, V14C.body, 12, 'left', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(mx + 94, cwBoxY + 57, Math.min(110, mw - 94 - 70), 7, 3.5); ctx.fill();
  const cDurP = clamp(cm.dur / Math.max(1, cm.durMax), 0, 1);
  ctx.fillStyle = cDurP > 0.35 ? 'rgba(95,211,155,0.85)' : V14C.red; rr(mx + 94, cwBoxY + 57, Math.max(4, Math.min(110, mw - 94 - 70) * cDurP), 7, 3.5); ctx.fill();
  text(`耐久 ${nf1(Math.min(cm.dur, cm.durMax))}/${nf1(cm.durMax)}`, mx + 94 + Math.min(110, mw - 94 - 70) + 8, cwBoxY + 64, cDurP > 0.35 ? V14C.body : V14C.red, 12, 'left', 600);
  text(v14Ellipsis(`范围 ${nf1(cm.range)}m · 击退 ${nf1(cm.knock)} · ${cm.melee ? '近战' : '远程'}`, mw - 110, 12, 500), mx + 94, cwBoxY + 82, V14C.muted, 12, 'left', 500);
  // —— 可替换武器（只列已拥有、非当前；每行 50 高，大图标 + 核心数值 + 装备按钮） ——
  const aHeadY = by + bh - 4 - 4 * 48 - 34;
  const wHeadY = cwBoxY + cwBoxH + 22;
  text('可替换武器', mx + 12, wHeadY, '#e8d9b8', 14, 'left', 800);
  const others = (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS).filter(id => S.weapons[id] && S.weapons[id].owned && id !== S.weaponId);
  text(`共 ${others.length} 把 · 整备面板查看全部`, mx + mw - 10, wHeadY, V14C.faint, 12, 'right', 500);
  const wListTop = wHeadY + 8, rowsMax = Math.max(1, Math.floor((aHeadY - 8 - wListTop) / 50));
  if (!others.length) text('没有其它武器（去搜刮或制作）', mx + mw / 2, wListTop + 24, V14C.faint, 12.5, 'center', 500);
  others.slice(0, rowsMax).forEach((id, i) => {
    const wd = WEAPONS[id]; const m = v12WeaponStatMap(id); const y = wListTop + i * 50; const usable = weaponUsable(id);
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(mx + 8, y, mw - 16, 46, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(140,170,198,0.14)'; ctx.lineWidth = 1; rr(mx + 8.5, y + 0.5, mw - 17, 45, 9); ctx.stroke();
    drawWeaponIcon(id, mx + 42, y + 23, 46);
    text(v14Ellipsis(wDisplayName(id), mw - 64 - 76, 13.5, 800), mx + 72, y + 18, usable ? (QUAL_COL[m.lv] || V14C.hi) : V14C.muted, 13.5, 'left', 800);
    text(`伤害 ${nf1(m.dmg1)} · 评分 ${nf1(m.score)}`, mx + 72, y + 35, '#ffd66a', 12, 'left', 700);
    const btnDis = !usable || id === S.weaponId;
    v5Btn('v5_equip', id, mx + mw - 70, y + 8, 58, 30, '装备', 'blue', btnDis, 12.5);
  });
  if (others.length > rowsMax) text(`… 还有 ${others.length - rowsMax} 把（整备面板查看）`, mx + mw / 2, aHeadY - 16, V14C.faint, 12, 'center', 500);
  // —— 已装备护具（4 槽 × 48 高；大图标 + 名称 + 甲/咬 + 耐久条） ——
  text('已装备护具', mx + 12, aHeadY + 14, V14C.amber, 14.5, 'left', 800);
  text(`护甲 ${gearStats().armor} · 防咬 ${biteTotal()}% · 评分 ${nf1(gearScore())}`, mx + mw - 10, aHeadY + 14, V14C.body, 12, 'right', 600);
  for (let i = 0; i < ARMOR_SLOTS.length; i++) {
    const slot = ARMOR_SLOTS[i]; const inst = S.gear[slot]; const y = aHeadY + 24 + i * 48;
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(mx + 8, y, mw - 16, 44, 9); ctx.fill();
    if (!inst) { text(`${SLOT_NAMES[slot]}：空`, mx + 20, y + 27, V14C.faint, 13, 'left', 600); continue; }
    const d = ARMOR_DEFS[inst.def]; const mxd = durMaxOf(inst); const af = affixOf(inst);
    drawGearIcon(inst.def, mx + 30, y + 22, 36);
    text(v14Ellipsis(`${d.name}${af ? ` [${AFFIXES[af].name}]` : ''}`, mw - 62 - 118, 13.5, 800), mx + 54, y + 17, RARITY_COL[d.rarity] || V14C.hi, 13.5, 'left', 800);
    text(`${SLOT_NAMES[slot]} · 甲${nf1(d.armor)} 咬${nf1(d.bite)}%${d.cap ? ' 容量+' + d.cap : ''}`, mx + 54, y + 34, V14C.muted, 12, 'left', 600);
    bar(mx + mw - 116, y + 15, 76, 7, inst.dur / mxd, inst.dur / mxd > 0.4 ? '#5fb87a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    text(`${nf1(inst.dur)}/${nf1(mxd)}`, mx + mw - 12, y + 36, V14C.body, 11.5, 'right', 700);
  }
  // ---------- 右列 ----------
  const rx = mx + mw + 10, rw = bx + bw - rx;
  ctx.fillStyle = V14C.card; rr(rx, by, rw, bh, 12); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(rx + 0.5, by + 0.5, rw - 1, bh - 1, 12); ctx.stroke();
  if (typeof v13DrawCharBag === 'function') v13DrawCharBag(rx, by, rw, bh);
  if (typeof v14CharFooter === 'function') v14CharFooter(rx, by + bh - 42, rw);
}

// ---------------- 6) 滚动交互：滚轮 + ▲▼ 按钮 ----------------
function v16OnAction(id, p) {
  if (id === 'v16_scroll') { V16.invScroll = clamp((V16.invScroll || 0) + (+p) * 120, 0, V16.invMax || 0); Sfx.click && Sfx.click(); return true; }
  if (id === 'v16_cbag') {
    const tot = Math.max(1, Math.ceil(v12BagEntries('all').length / Math.max(4, Math.floor((384 - 16 + 7) / 67))));
    V16.cbagScroll = clamp((V16.cbagScroll || 0) + (+p), 0, Math.max(0, tot - 2)); Sfx.click && Sfx.click(); return true;
  }
  return false;
}
try {
  window.addEventListener('wheel', (e) => {
    try {
      if (S.phase !== 'playing' || !S.panel) return;
      if (S.panel === 'inv') { V16.invScroll = clamp((V16.invScroll || 0) + (e.deltaY > 0 ? 80 : -80), 0, V16.invMax || 0); e.preventDefault(); }
      else if (S.panel === 'char' || S.panel === 'desk') { V16.cbagScroll = Math.max(0, (V16.cbagScroll || 0) + (e.deltaY > 0 ? 1 : -1)); e.preventDefault(); }
    } catch (err) { }
  }, { passive: false });
} catch (e) { }