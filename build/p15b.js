// =====================================================================================
//  v11 增量层（p15b）：面板 UI + 画面打磨（不影响 v10 性能：精灵缓存 / 整数偏移 / 低粒子数）
// =====================================================================================

// ------------------------------ 1) 职业徽章与丧尸变体配色 ------------------------------
function v11DrawClassBadge(c, x, y, r, col) {
  const cc = col || c.col || '#d9b24a';
  ctx.fillStyle = cc + '30'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = cc; ctx.lineWidth = Math.max(1.4, r * 0.12); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  text(c.badge || c.name.slice(0, 1), x, y + r * 0.36, '#fff2d8', r * 1.02, 'center', 900);
}
const V11_ZV_TAB = {};
(function v11ZVarInit() {
  if (typeof V6_ZSTYLE === 'undefined') return;
  const tune = [
    { scale: 1.00, wide: 1.00, thick: 1.00, skin: null, eye: null },                                 // 标准
    { scale: 1.06, wide: 1.10, thick: 1.06, skin: [0.92, 1.06, 0.92], eye: null },                    // 壮硕 · 偏绿灰
    { scale: 0.93, wide: 0.90, thick: 0.88, skin: [1.10, 0.96, 0.94], eye: null },                    // 枯瘦 · 偏灰褐
    { scale: 1.12, wide: 1.18, thick: 1.14, skin: [1.04, 0.88, 0.90], eye: [255, 150, 90] }           // 高大 · 偏暗红
  ];
  for (const type in V6_ZSTYLE) {
    const base = V6_ZSTYLE[type]; const arr = [];
    for (let v = 0; v < 4; v++) {
      const t = tune[v]; const o = Object.assign({}, base, { scale: base.scale * t.scale, wide: base.wide * t.wide, thick: base.thick * t.thick });
      if (t.skin) { for (const k of ['skin', 'skinD', 'top', 'topD']) { const c = base[k]; if (c && c[0] === '#' && c.length === 7) { const r = Math.min(255, Math.round(parseInt(c.slice(1, 3), 16) * t.skin[0])) + 12 * (v - 1), g = Math.min(255, Math.round(parseInt(c.slice(3, 5), 16) * t.skin[1])), b = Math.min(255, Math.round(parseInt(c.slice(5, 7), 16) * t.skin[2]) + 14 * (v === 3 ? 1 : 0)); o[k] = 'rgb(' + clamp(r, 0, 255) + ',' + clamp(g, 0, 255) + ',' + clamp(b, 0, 255) + ')'; } } }
      if (t.eye) o.eye = 'rgb(' + t.eye.join(',') + ')';
      arr.push(o);
    }
    V11_ZV_TAB[type] = arr;
  }
})();
function v11ZStyle(z) { const arr = V11_ZV_TAB[z.type]; if (!arr) return null; return arr[(z.variant || 0) % 4] || arr[0]; }

// ------------------------------ 2) 面板：天赋树（v11-C） ------------------------------
function v11StateOf(t) {
  const st = talentState(t.id); let tag = st.ok ? 'ok' : (st.rank >= t.max ? 'max' : (st.reason === '天赋点不足' ? 'nopoint' : 'lock'));
  return { st, tag, rank: st.rank, max: t.max };
}
function drawTalentCard(t, x, y, w, h) {
  const q = v11StateOf(t); const rank = q.rank; const full = rank >= q.max;
  ctx.fillStyle = q.tag === 'ok' ? 'rgba(80,140,110,0.14)' : full ? 'rgba(206,160,66,0.15)' : 'rgba(255,255,255,0.04)'; rr(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = q.tag === 'ok' ? 'rgba(120,220,160,0.55)' : full ? 'rgba(255,214,106,0.6)' : q.tag === 'nopoint' ? 'rgba(255,180,90,0.28)' : 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1.3; rr(x, y, w, h, 8); ctx.stroke();
  if (t.req) { ctx.fillStyle = q.tag === 'lock' ? '#8a96a2' : (full ? '#ffd66a' : '#7fd8a0'); rr(x + 4, y - 4, w - 8, 3, 1.5); ctx.fill(); }   // 前置连线色条
  text(t.name, x + 9, y + 16, rank > 0 ? '#ffe2a8' : q.tag === 'ok' ? '#e8eef2' : '#a8b4be', 12.5, 'left', 800);
  const pw = 8, gap = 2; for (let k = 0; k < t.max; k++) { ctx.fillStyle = k < rank ? '#ffd66a' : 'rgba(255,255,255,0.14)'; rr(x + w - 8 - (t.max - k) * (pw + gap), y + 7, pw, 9, 2); ctx.fill(); }
  let ty = y + 29; for (const ln of wrapLines(t.desc, w - 16, 9.5, 600).slice(0, 2)) { text(ln, x + 9, ty, '#9fb4c2', 9.5, 'left', 600); ty += 11; }
  if (t.req) { const rt = TALENT_BY_ID[t.req[0]]; text(`↑ 前置：${rt ? rt.name : t.req[0]} ${v5T(t.req[0])}/${t.req[1]}`, x + 9, y + h - 26, v11TalentUnlocked(t) ? '#7fd8a0' : '#ff9a7a', 9, 'left', 700); }
  const by = y + h - 23, bh2 = 19;
  if (q.tag === 'ok') uiButton('talent_buy', t.id, x + 6, by, w - 12, bh2, `学习 1 层（1 点）  ${rank}/${t.max}`, { fs: 10.5, col: 'rgba(170,128,44,0.95)', bold: 800 });
  else text(full ? `★ 已满 ${rank}/${t.max}` : `✘ ${q.st.reason}  ${rank}/${t.max}`, x + w / 2, by + 13, full ? '#ffd66a' : q.tag === 'nopoint' ? '#ffb46a' : '#8a96a2', 10, 'center', 700);
}
function drawTalentPanel(bx, by, bw, bh) {
  const cls = v11ClassDef(S.cls); const tp = S.talentPoints || 0;
  // —— 头部：天赋点 / 职业徽章与效果 ——
  ctx.fillStyle = 'rgba(255,214,106,0.06)'; rr(bx, by, bw, 40, 9); ctx.fill();
  text(`天赋点 ${tp}`, bx + 12, by + 26, tp > 0 ? '#ffd66a' : '#c8d2da', 20, 'left', 900);
  v11DrawClassBadge(cls, bx + 132, by + 20, 15, cls.col);
  text(`${cls.name}`, bx + 154, by + 17, cls.col, 14, 'left', 800);
  text(cls.perk, bx + 154, by + 33, '#9fb4c2', 10.5, 'left', 600);
  const rc = v11RespecCost(); const spent = v11SpentTalents();
  const rTxt = rc.free ? `洗点（首次免费 · 返还 ${spent} 点）` : `洗点（零件2 + 纸张3 · 返还 ${spent} 点）`;
  uiButton('v11_respec', null, bx + bw - 232, by + 7, 222, 26, rTxt, { disabled: spent <= 0, fs: 11.5, col: rc.free ? 'rgba(90,150,100,0.95)' : 'rgba(70,100,130,0.95)' });
  text(`升级天赋点：初始 1 · Lv.2 +1 · 每 2 级 +1 · 每 5 级 +2（Lv.4 至少 2 点）· 已点 ${spent} 层`, bx + 12, by + 52, '#8fa0ac', 10.5, 'left', 600);
  // —— 通用天赋（7 列 × 2 行）——
  text(`通用天赋（${TALENTS.filter(t => t.tree === 'gen').length} 个 · 上限 3 层 · 顶边色条=前置连线）`, bx + 6, by + 68, '#ffe2b0', 12.5, 'left', 800);
  const gen = TALENTS.filter(t => t.tree === 'gen'); const cols = 7, gap = 6; const gw = Math.floor((bw - 4 - gap * (cols - 1)) / cols), gh = 76;
  for (let i = 0; i < gen.length; i++) { const x = bx + (i % cols) * (gw + gap), y = by + 76 + Math.floor(i / cols) * (gh + 4); drawTalentCard(gen[i], x, y, gw, gh); }
  let y2 = by + 76 + 2 * (gh + 4) + 12;
  // —— 职业天赋：3 层（入门 / 进阶 / 精通），列间箭头 + 层内前置 ——
  const cts = TALENTS.filter(t => t.tree === 'cls' && t.cls === S.cls);
  text(`职业天赋 · ${cls.name}（${cts.length} 个专属 · 2~3 层带前置）`, bx + 6, y2 + 10, cls.col, 12.5, 'left', 800);
  text(`职业效果：${cls.tag}｜${cls.desc}`, bx + bw - 6, y2 + 10, '#8fa0ac', 10.5, 'right', 600);
  y2 += 18;
  const cg = 8; const colW = Math.floor((bw - 4 - cg * 2) / 3); const chH = Math.min(80, Math.floor((by + bh - y2 - 4) / 3));
  for (let tier = 0; tier < 3; tier++) {
    const cx = bx + tier * (colW + cg);
    ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(cx, y2, colW, 15, 4); ctx.fill();
    text(`第 ${tier + 1} 层 · ${V11_TIER_NAME[tier]}`, cx + 8, y2 + 11, tier === 0 ? '#bfe8cc' : tier === 1 ? '#ffe2a8' : '#ffb46a', 11, 'left', 800);
    if (tier < 2) text('▶▶', cx + colW + cg / 2, y2 + 11, 'rgba(255,214,106,0.55)', 10, 'center', 800);
    const list = cts.filter(t => (t.tier || 0) === tier);
    for (let i = 0; i < list.length; i++) drawTalentCard(list[i], cx, y2 + 19 + i * (chH + 3), colW, chH);
  }
  if (by + bh - 4 < y2 + 19 + 3 * (chH + 3)) { /* 自适应：极小窗口时允许紧贴底边 */ }
}

// ------------------------------ 3) 标题界面（6 职业紧凑卡片） ------------------------------
function drawTitle() {
  ctx.save(); ctx.shadowColor = 'rgba(255,120,40,0.55)'; ctx.shadowBlur = 22; text('逃出生天', 34, 60, '#f6ead2', 60, 'left', 900); ctx.restore();
  text('丧尸余烬', 322, 52, '#ff9a4a', 34, 'left', 900);
  text('2D 横版生存 RPG · 联合城 · v11 前期近战 / 书籍阅读 / 6 职业天赋树 / 画面打磨', 326, 86, '#c8d2da', 15, 'left', 700);
  text('收集与生存 · 6 大职业 30+ 天赋 · 破损武器可修 · 5 类书籍与抄录 · 破晓视差与车窗天气 · 三档难度', 36, 104, '#8fa0ac', 12.5, 'left', 600);

  // ---- A. 初始属性 ----
  const ax = 26, ay = 118, aw = 318, ah = 374;
  ctx.fillStyle = 'rgba(8,12,16,0.82)'; rr(ax, ay, aw, ah, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.28)'; ctx.lineWidth = 1.5; rr(ax, ay, aw, ah, 12); ctx.stroke();
  text('① 初始属性', ax + 14, ay + 22, '#ffe2b0', 17, 'left', 800);
  text(`剩余 ${S.attrLeft}/5`, ax + aw - 12, ay + 22, S.attrLeft > 0 ? (Math.floor(gameT * 2.5) % 2 ? '#ffd66a' : '#ffb04a') : '#7fd8a0', 14.5, 'right', 800);
  ATTRS.forEach((a, i) => {
    const y = ay + 38 + i * 66; const v = S.attrs[a.id];
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(ax + 8, y, aw - 16, 60, 8); ctx.fill();
    text(a.name, ax + 18, y + 18, '#e8eef2', 16, 'left', 800);
    text(String(v), ax + 62, y + 18, v > 0 ? '#ffd66a' : '#8fa0ac', 19, 'left', 800);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k < v ? '#e8c24a' : 'rgba(255,255,255,0.1)'; rr(ax + 88 + k * 13, y + 12, 9, 12, 3); ctx.fill(); }
    for (const ln of wrapLines(a.desc, aw - 92, 10.5, 600).slice(0, 2)) { text(ln, ax + 18, y + 36 + wrapLines(a.desc, aw - 92, 10.5, 600).indexOf(ln) * 13, '#8fa0ac', 10.5, 'left', 600); }
    v5Btn('attr_title', a.id, ax + aw - 46, y + 10, 34, 40, '+', 'ok', S.attrLeft <= 0 || v >= MAX_ATTR, 22);
  });

  // ---- B. 职业选择（6 个职业：2 列 × 3 行紧凑卡片 + 徽章） ----
  const cx0 = 352, cw = 440;
  ctx.fillStyle = 'rgba(8,12,16,0.82)'; rr(cx0, ay, cw, ah, 12); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.25)'; ctx.lineWidth = 1.5; rr(cx0, ay, cw, ah, 12); ctx.stroke();
  const cur = CLASSES.find(c => c.id === S.cls);
  text(`② 选择职业（${CLASSES.length} 个）`, cx0 + 14, ay + 22, '#ffe2b0', 17, 'left', 800);
  text(cur ? `已选：${cur.name}（Q 切换）` : '点选一个职业 · Q 切换', cx0 + cw - 12, ay + 22, cur ? cur.col : '#ffd66a', 13.5, 'right', 800);
  const cardH = 104, rowStep = 108;
  for (let i = 0; i < CLASSES.length; i++) {
    const c = CLASSES[i]; const col = i % 2, row = Math.floor(i / 2);
    const x = cx0 + 10 + col * 214, y = ay + 34 + row * rowStep, w = 206, h = cardH; const sel = S.cls === c.id; const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    hot.push({ id: 'cls_set', payload: c.id, x, y, w, h, disabled: false });
    ctx.fillStyle = sel ? c.col + '2a' : 'rgba(255,255,255,0.04)'; rr(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd66a' : hov ? c.col : 'rgba(255,255,255,0.10)'; ctx.lineWidth = sel ? 2.2 : 1.2; rr(x, y, w, h, 10); ctx.stroke();
    v11DrawClassBadge(c, x + 22, y + 21, 15, c.col);
    text(c.name, x + 43, y + 17, sel ? '#ffe2a8' : c.col, 13.5, 'left', 800);
    text(c.tag, x + 43, y + 32, '#8fa0ac', 10, 'left', 700);
    let ty = y + 47; for (const ln of wrapLines(c.perk, w - 16, 10, 700).slice(0, 2)) { text(ln, x + 8, ty, '#bfe8cc', 10, 'left', 700); ty += 12; }
    const aTxt = Object.keys(c.attrs).map(k => `${({ str: '力', con: '体', per: '感', int: '智', luk: '运' })[k]}+${c.attrs[k]}`).join(' ');
    text('属性 ' + aTxt + ' · 起始 ' + c.items.filter(it => ITEMS[it[0]] && it[1] > 0).slice(0, 3).map(it => ITEMS[it[0]].short + '×' + it[1]).join(' '), x + 8, y + h - 8, '#ffd66a', 9.5, 'left', 800);
  }

  // ---- C. 教程 ----
  const tx = 802, tw = 452;
  ctx.fillStyle = 'rgba(8,12,16,0.82)'; rr(tx, ay, tw, ah, 12); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.25)'; ctx.lineWidth = 1.5; rr(tx, ay, tw, ah, 12); ctx.stroke();
  text('③ 5 步上手', tx + 14, ay + 22, '#ffe2b0', 17, 'left', 800);
  let ty2 = ay + 40;
  for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
    const st = TUTORIAL_STEPS[i]; text(st.t, tx + 12, ty2, '#ffd66a', 12, 'left', 800); ty2 += 14;
    for (const ln of st.lines) for (const l of wrapLines(ln, tw - 28, 10, 600)) { if (ty2 > ay + ah - 12) break; text(l, tx + 16, ty2, '#a8b6c2', 10, 'left', 600); ty2 += 12; }
    ty2 += 3;
  }

  // ---- D. 难度 ----
  const dy = 500;
  ctx.fillStyle = 'rgba(8,12,16,0.82)'; rr(ax, dy, aw, 104, 12); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.22)'; ctx.lineWidth = 1.2; rr(ax, dy, aw, 104, 12); ctx.stroke();
  text(`④ 难度 · 当前「${diff().name}」`, ax + 12, dy + 18, diff().col, 14.5, 'left', 800);
  const dw = (aw - 24 - 10) / 3;
  for (let i = 0; i < DIFF_ORDER.length; i++) { const d = DIFFS[DIFF_ORDER[i]]; v5Btn('diff_set', d.id, ax + 12 + i * (dw + 5), dy + 30, dw, 28, d.name, S.difficulty === d.id ? (d.id === 'hard' ? 'red' : d.id === 'easy' ? 'ok' : 'gold') : 'dark', false, 13.5); }
  let dty = dy + 70; for (const l of wrapLines(diff().desc, aw - 28, 10.5, 600).slice(0, 2)) { text(l, ax + 12, dty, '#9fb0bc', 10.5, 'left', 600); dty += 13; }

  // ---- E. 开始 / 继续 / 重开 ----
  const cls = CLASSES.find(c => c.id === S.cls);
  const canStart = S.attrLeft === 0 && !!S.cls;
  v5Btn('start_new', null, 362, 620, 300, 54, canStart ? `开始新生存 · ${cls.name}` : (!S.cls ? '请先选择职业' : `请先分配属性（剩 ${S.attrLeft} 点）`), 'gold', !canStart, 19);
  const sv = hasSave();
  v5Btn('continue_save', null, 674, 620, 262, 54, sv ? '继续上次存档' : '继续（暂无存档）', 'blue', !sv, 17);
  v5Btn('restart_ask', null, 948, 620, 180, 54, '清空存档重开', 'red', !hasSave(), 15);
  text('Enter 开始/继续 · 数字键 1~5 加属性 · Q 切换职业 · 难度点按钮切换', 640, 686, '#8090a0', 11.5, 'center', 600);
  text('游戏内：C 人物/属性/装备/天赋/阅读 · Tab 背包 · Y 天赋树 · H 医疗 · E 搜刮/开锁 · F 进食 · G 用药 · Q 推击 · R 装弹 · 1~9 快捷栏', 640, 699, '#8fa0ac', 11.5, 'center', 600);
  text('v11：近战耐久 0.25~0.5/命中 + 破损 40% 可修 · 5 类书籍 + 保底 + 书桌抄录 · 6 职业 30+ 天赋 + 洗点 · 车窗天气 / 视差薄雾 / 丧尸 4 体型配色', 640, 712, '#667888', 11, 'center', 600);
}

// ------------------------------ 4) 阅读面板（5 类书 · 背包+仓库 · 一键 / 连续 / 抄录） ------------------------------
function drawV7ReadPanel(bx, by, bw, bh) {
  if (!V11.sel || !V11_BOOKS[V11.sel]) V11.sel = 'book';
  const sel = V11.sel; const B = V11_BOOKS[sel];
  ctx.fillStyle = 'rgba(255,255,255,0.025)'; rr(bx, by, bw, bh, 10); ctx.fill();
  // 左：5 类书清单
  const lw = 286;
  text('书籍 / 笔记（5 类）', bx + 10, by + 18, '#ffe2b0', 13.5, 'left', 800);
  let ly = by + 28;
  for (const id of V11_BOOK_IDS) {
    const b = V11_BOOKS[id]; const nb = S.bag[id] || 0, ns = S.stash[id] || 0; const on = id === sel; const hov = mouse.x >= bx + 6 && mouse.x <= bx + lw && mouse.y >= ly && mouse.y <= ly + 62;
    ctx.fillStyle = on ? 'rgba(255,214,106,0.14)' : hov ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.035)'; rr(bx + 6, ly, lw - 6, 62, 8); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(255,214,106,0.7)' : 'rgba(255,255,255,0.08)'; ctx.lineWidth = on ? 1.6 : 1; rr(bx + 6, ly, lw - 6, 62, 8); ctx.stroke();
    hot.push({ id: 'v11_selbook', payload: id, x: bx + 6, y: ly, w: lw - 6, h: 62, disabled: false });
    drawItemIcon(id, bx + 34, ly + 30, 42);
    text(b.name, bx + 60, ly + 20, on ? '#ffe2a8' : b.color, 14, 'left', 800);
    text(b.role, bx + 60, ly + 35, '#9fb4c2', 10, 'left', 600);
    const read = S.v11 && S.v11.read && S.v11.read[id];
    text(`背包 ${nb} + 仓库 ${ns}`, bx + 60, ly + 52, (nb + ns) > 0 ? '#ffd66a' : '#8a96a2', 11, 'left', 800);
    text(read ? '已读 · 重复收益' : '未读 · 首次奖励', bx + lw - 8, ly + 52, read ? '#8fa0ac' : '#7fd8a0', 10, 'right', 700);
    if (id === 'bk_care') text(`保养 ${v11CareLv()}/3`, bx + lw - 8, ly + 20, '#9fd8ff', 10.5, 'right', 800);
    ly += 66;
  }
  // 左下：书桌抄录
  const tx = bx + 6, ty = by + bh - 74;
  ctx.fillStyle = 'rgba(120,150,190,0.08)'; rr(tx, ty, lw - 6, 70, 8); ctx.fill();
  text('安全屋书桌 · 整理笔记 / 抄录', tx + 10, ty + 17, '#9fd8ff', 12.5, 'left', 800);
  const last = (S.v11 && S.v11.transT) || -999; const cdLeft = last > 0 ? Math.max(0, 90 - (S.playTime - last)) : 0;
  text(`纸张 ${S.bag.paper || 0} 本 · 消耗 纸张×2 + 90 秒游戏时间 → 幸存者笔记×1` + (cdLeft > 0 ? ` · 冷却 ${Math.ceil(cdLeft)} 秒` : ' · 可抄录'), tx + 10, ty + 34, '#9fb4c2', 10.5, 'left', 600);
  uiButton('v11_transcribe', null, tx + 8, ty + 40, lw - 22, 24, cdLeft > 0 ? `抄录冷却中（${Math.ceil(cdLeft)} 秒）` : (S.bag.paper || 0) >= 2 ? '整理笔记 / 抄录 1 本' : '纸张不足（需要 2）', { disabled: cdLeft > 0 || (S.bag.paper || 0) < 2, fs: 11.5, col: 'rgba(70,110,150,0.95)' });

  // 右：选中书详情
  const rx = bx + lw + 14, rw = bw - lw - 14;
  drawItemIcon(sel, rx + 46, by + 56, 72);
  text(B.title, rx + 92, by + 38, '#ffe2b0', 22, 'left', 800);
  text(`${B.role} ｜ 来源：${B.src}`, rx + 92, by + 62, '#9fb4c2', 11, 'left', 600);
  text(`背包 ${S.bag[sel] || 0} 本 + 储物箱 ${S.stash[sel] || 0} 本 = 共 ${v11BookCount(sel)} 本`, rx + 92, by + 82, '#ffd66a', 13, 'left', 800);
  const read = !!(S.v11 && S.v11.read && S.v11.read[sel]);
  const intMul = 1 + S.attrs.int * 0.03; const readMul = 1 + v5T('gen_read') * 0.15;
  const firstXp = Math.round((B.xp + Math.round(({ book: 20, bk_manual: 0, bk_map: 0, bk_care: 0, bk_diary: 10 }[sel] || 0) + v5T('gen_read') * 6) * intMul * readMul));
  const repXp = Math.round(B.repeatXp * (1 + S.attrs.int * 0.015) * readMul);
  // 收益卡
  const cw3 = (rw - 24) / 3, cy = by + 104;
  const cards = [
    ['首次阅读收益（未读奖励）', read ? '✔ 已领取首次奖励' : `经验 +${firstXp} · 休息 +${B.rest + (sel === 'book' ? 2 : 0)}`, B.firstText, read ? '#7a8a96' : '#9fe8a0'],
    ['重复阅读收益', `经验 +${repXp}` + (B.repeatRest ? ` · 休息 +${B.repeatRest}` : '') + ` · 耗时 ${B.minutes || 2} 分钟`, '首次读完后每次重复阅读都给少量经验，避免完全无用', '#9fd8ff'],
    ['当前效果', sel === 'bk_care' ? `保养等级 ${v11CareLv()}/3（维修上限 +${v11CareLv() * 4}%）` : sel === 'book' ? `阅读 +${v11T('gen_read')} 层记忆加成` : sel === 'bk_manual' ? (S.v11 && S.v11.manual ? '制作成功率 +3% · 提示已解锁' : '未读：首次阅读解锁提示') : sel === 'bk_map' ? (S.v11 && S.v11.mapMark ? '高危街区已标记' : '未读：首次阅读标记线索') : (read ? '剧情线索已解锁' : '未读：首次阅读解锁剧情线索'), '天赋「读书记忆」：经验 +15%/层', '#ffd66a']
  ];
  cards.forEach((c, i) => {
    const x = rx + i * (cw3 + 12);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(x, cy, cw3, 92, 9); ctx.fill();
    text(c[0], x + 10, cy + 16, '#8fa0ac', 10.5, 'left', 700);
    text(c[1], x + 10, cy + 38, c[3], 15.5, 'left', 800);
    let yy = cy + 56; for (const ln of wrapLines(c[2], cw3 - 20, 10.5, 600).slice(0, 3)) { text(ln, x + 10, yy, '#a8b6c2', 10.5, 'left', 600); yy += 13; }
  });
  // 按钮：阅读 1 本 / 连续阅读到无书
  const total = V11_BOOK_IDS.reduce((n, id) => n + v11BookCount(id), 0);
  const by2 = by + 212;
  const can1 = v11BookCount(sel) > 0;
  uiButton('v11_read1', sel, rx + 10, by2, 300, 44, can1 ? `阅读 1 本《${B.name}》（经验 +${read ? repXp : firstXp}）` : `没有《${B.name}》可读`, { disabled: !can1, fs: 14, col: 'rgba(90,150,100,0.95)' });
  uiButton('v11_readall', null, rx + 322, by2, 250, 44, total > 0 ? `连续阅读到无书（共 ${total} 本）` : '没有书可读', { disabled: total <= 0, fs: 14, col: 'rgba(70,110,150,0.95)' });
  text(`阅读时会有短暂进度与翻书反馈（${nf1(B.minutes || 2)} 分钟游戏时间）；书也可以在背包里按 F / 右键直接读`, rx + 584, by2 + 27, '#6f8090', 11, 'left', 600);
  // 阅读进度 / 翻书反馈
  if (V11.readT > 0) {
    const p = clamp(V11.readPct, 0, 1);
    ctx.fillStyle = 'rgba(10,16,22,0.9)'; rr(rx + 10, by2 + 54, rw - 20, 38, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,106,0.5)'; ctx.lineWidth = 1.2; rr(rx + 10, by2 + 54, rw - 20, 38, 10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,106,0.55)'; rr(rx + 14, by2 + 58, Math.max(8, (rw - 28) * p), 30, 8); ctx.fill();
    // 翻书小图标：随进度左右摆动的小书页
    const flip = Math.sin(p * Math.PI * 3) * 0.5 + 0.5;
    ctx.save(); ctx.translate(rx + 40, by2 + 73); ctx.scale(Math.cos(p * Math.PI * 2) * 0.5 + 0.5, 1); drawItemIcon(V11.readId || 'book', 0, 0, 26); ctx.restore();
    text(clamp(V11.readMsg || '正在翻阅……', 0, 56), rx + 60, by2 + 77, '#fff2d0', 12, 'left', 800);
  }
  // 底部说明
  text('首次阅读特殊书籍（生存手册 / 地图残页 / 武器保养手册 / 日记残篇）有一次性奖励或线索；重复阅读给少量经验。', rx + 10, by + bh - 12, '#6f8090', 11, 'left', 600);
}
function v11T(id) { return v5T(id); }

// ------------------------------ 5) 维修面板（耐久 1 位小数 / 破损 / 低阶维修 / <30% 提示） ------------------------------
function drawRepairPanel(bx, by, bw, bh) {
  const capTxt = `工作台 Lv.${facLv('workbench')}${S.sceneId === 'safehouse' ? '' : '（临时 Lv.1）'}`;
  text(capTxt, bx + 4, by + 12, '#ffe2b0', 14, 'left', 800);
  text(`Lv.1 即可修基础近战 · 单次恢复 ${Math.round(repairCapFrac() * 100)}%+保养 ${v11CareLv() * 4}%（手册）· 零件消耗 ×${nf1(repairCostMul())}· 破损需 胶带/布料×1`, bx + 150, by + 12, '#9fb4c2', 11, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(bx + bw - 290, by, 290, 24, 6); ctx.fill();
  drawItemIcon('parts', bx + bw - 276, by + 12, 20); text(`零件 ${v11CountMat('parts')}`, bx + bw - 262, by + 12, v11CountMat('parts') > 0 ? '#f2f6f9' : '#ff9e8e', 12.5, 'left', 800);
  drawItemIcon('cloth', bx + bw - 190, by + 12, 20); text(`布料 ${v11CountMat('cloth')}`, bx + bw - 176, by + 12, '#f2f6f9', 12.5, 'left', 800);
  drawItemIcon('ducttape', bx + bw - 102, by + 12, 20); text(`胶带 ${v11CountMat('ducttape')}`, bx + bw - 88, by + 12, '#f2f6f9', 12.5, 'left', 800);
  const lw = 560, rx = bx + lw + 12, rw = bw - lw - 12;
  let y = by + 30;
  text('近战 / 枪械维修（按耐久缺口计零件：每命中 0.25~0.5 耐久）', bx + 4, y + 8, '#c8d2da', 13.5, 'left', 800);
  y += 20;
  const list = [];
  for (const id of V11_ALLW) { const st = S.weapons[id]; if (!st || !st.owned) continue; const w = WEAPONS[id]; const need = (st.dur >= (w.kind === 'melee' ? wDurMax(id) : 100) && !st.jammed); list.push({ id, need: need ? 0 : 1, pct: v11DurPct(id) }); }
  list.sort((a, b) => a.need - b.need ? b.need - a.need : a.pct - b.pct);
  let shown = 0; const maxRows = Math.max(4, Math.floor((bh - 96) / 46));
  for (const it of list) {
    if (shown >= maxRows) break;
    const id = it.id, w = WEAPONS[id], st = S.weapons[id];
    const mx = w.kind === 'melee' ? wDurMax(id) : 100; const need = it.need === 0; const c = w.kind === 'melee' ? v11RepairCost(id) : null; const cost = c ? c.parts : repairCostWeapon(id);
    const broken = v11IsBroken(id); const lowPct = st.dur / mx < 0.30;
    ctx.fillStyle = broken ? 'rgba(180,70,50,0.14)' : 'rgba(255,255,255,0.04)'; rr(bx, y, lw, 42, 8); ctx.fill();
    if (lowPct && !need) { ctx.strokeStyle = 'rgba(255,120,90,0.5)'; ctx.lineWidth = 1.2; rr(bx, y, lw, 42, 8); ctx.stroke(); }
    drawWeaponIcon(id, bx + 24, y + 21, 38);
    text(`${w.name}${w.kind === 'melee' ? (wtypeOf(id) === 'blade' ? ' · 利器' : ' · 钝器') : ' · 枪械'}${w.tier === 'basic' ? ' · 基础近战' : ''}`, bx + 48, y + 14, '#e8eef2', 13, 'left', 800);
    bar(bx + 48, y + 24, 104, 8, st.dur / mx, st.dur / mx > 0.4 ? '#c9a24a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    text(`${nf1(st.dur)}/${mx}`, bx + 158, y + 28, broken ? '#ff8a7a' : lowPct ? '#ffb46a' : '#b8c4ce', 11.5, 'left', 800);
    if (broken) text('破损 · 伤害 40%', bx + 226, y + 28, '#ff7a6a', 11, 'left', 800);
    else if (need) text(st.jammed ? '需排障' : '完好', bx + 226, y + 28, st.jammed ? '#ffb46a' : '#7fd8a0', 11.5, 'left', 800);
    else { text(`+${nf1(c ? c.restore : Math.min(mx - st.dur, v11RestoreAmt(id)))}·回工作台可修`, bx + 226, y + 28, '#8fd8ff', 10.5, 'left', 800); }
    let label = need ? (st.jammed ? '排障' : '完好') : `修 ${cost}件${c && c.tape ? '+胶1' : c && c.cloth ? '+布1' : ''}`;
    const can = !need && v11CountMat('parts') >= cost && (!c || ((!c.tape || v11CountMat('ducttape') >= c.tape) && (!c.cloth || v11CountMat('cloth') >= c.cloth)));
    v5Btn('repair_w', id, bx + lw - 132, y + 5, 126, 32, label, broken || lowPct ? 'red' : 'blue', !can, 12.5);
    y += 46; shown++;
  }
  let ay = by + 30;
  text('护具维修', rx + 4, ay + 8, '#c8d2da', 14, 'left', 800); ay += 20;
  for (const slot of ARMOR_SLOTS) {
    const inst = S.gear[slot];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, ay, rw, 56, 8); ctx.fill();
    if (!inst) { text(`${SLOT_NAMES[slot]}：空`, rx + 14, ay + 28, '#6f8090', 13, 'left', 600); ay += 60; continue; }
    const d = ARMOR_DEFS[inst.def]; const mx = durMaxOf(inst); const af = affixOf(inst); const cost = repairArmorCost(slot); const miss = mx - inst.dur;
    drawGearIcon(inst.def, rx + 26, ay + 28, 40);
    text(`${SLOT_NAMES[slot]} · ${d.name}${af ? ` [${AFFIXES[af].name}]` : ''}`, rx + 50, ay + 16, RARITY_COL[d.rarity], 12.5, 'left', 800);
    text(`护甲 ${d.armor} · 防咬 ${d.bite} · 耐久`, rx + 50, ay + 36, '#8fa0ac', 10.5, 'left', 600);
    bar(rx + 190, ay + 22, 78, 8, inst.dur / mx, inst.dur / mx > 0.4 ? '#5fb87a' : inst.dur > 0 ? '#e8b24a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    text(`${nf1(inst.dur)}/${mx}`, rx + 190, ay + 42, '#b8c4ce', 11, 'left', 800);
    v5Btn('repair_a', slot, rx + rw - 118, ay + 12, 112, 32, miss <= 0 ? (inst.dur <= 0 ? '完好' : '完好') : `修 ${cost} 件`, 'blue', miss <= 0 || v11CountMat('parts') < cost, 12.5);
    ay += 60;
  }
  text('近战耐久归零不会消失：进入「破损」→ 伤害 40%，仍可挥舞；回工作台用 零件 + 布料/胶带 低成本修复。', rx + 4, ay + 12, '#7f93a4', 11, 'left', 600);
  text('耐久低于 30% 会高亮「可回工作台维修」；五金店里也有临时工作台（Lv.1）。', rx + 4, ay + 28, '#7f93a4', 11, 'left', 600);
}

// ------------------------------ 6) 物品功能说明（书籍详情：可阅读收益 + 来源提示） ------------------------------
function v8ItemFuncLines(id) {
  const it = ITEMS[id]; if (!it) return [];
  const L = [];
  if (it.kind === 'note' && V11_BOOKS[id]) {
    const B = V11_BOOKS[id]; const read = !!(S.v11 && S.v11.read && S.v11.read[id]);
    L.push(`功能：阅读（F / 右键 / 角色→阅读页）· ${B.role}`);
    L.push(`首次收益：${B.firstText}`);
    L.push(`重复收益：经验 +${B.repeatXp}${B.repeatRest ? '、休息 +' + B.repeatRest : ''} · 耗时 ${B.minutes || 2} 分钟（${read ? '已读' : '未读'}）`);
    L.push(`来源：${B.src}`);
    L.push(`库存：背包 ${S.bag[id] || 0} + 仓库 ${S.stash[id] || 0}`);
    return L;
  }
  if (id === 'paper') { L.push('功能：安全屋书桌「整理笔记 / 抄录」消耗 纸张×2 + 90 秒游戏时间 → 幸存者笔记×1'); L.push('来源：书桌 / 书架 / 收银台 / 丧尸背包'); return L; }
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

// ------------------------------ 7) 画面打磨：精灵缓存（一次性烘焙，之后整数偏移 1:1 贴图） ------------------------------
function v11Spr(name, w, h, drawFn) {
  let s = V11.spr[name]; if (s) return s;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); drawFn(c, w, h); s = V11.spr[name] = cv; return cv;
}
function v11GlowSpr() {
  return v11Spr('glow', 160, 160, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,236,190,0.50)'); g.addColorStop(0.35, 'rgba(255,210,130,0.20)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
function v11ColdSpr() {
  return v11Spr('cold', 160, 160, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(170,210,255,0.46)'); g.addColorStop(0.4, 'rgba(130,170,230,0.16)'); g.addColorStop(1, 'rgba(110,150,220,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
function v11MistSpr() {
  return v11Spr('mist', 256, 64, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(190,205,215,0)'); g.addColorStop(0.45, 'rgba(190,205,215,0.20)'); g.addColorStop(1, 'rgba(190,205,215,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2); c.fill();
  });
}
function v11WarmSpr() {
  return v11Spr('warm', 160, 160, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,196,120,0.44)'); g.addColorStop(0.45, 'rgba(255,170,90,0.14)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
function v11DayPart() {
  if (typeof v8DayPhase === 'function') { try { const p = v8DayPhase(); if (p && typeof p.id === 'number') return p.id; if (p && p.id != null) return p.id; } catch (e) { } }
  return null;
}
function v11IsNight() { const id = v11DayPart(); return id === 3 || id === 'night' || id === 'dusk' || id === 'dawn' || id === 2; }

// 世界层后置叠加（在场景与震屏变换之后、HUD 之前；纯轻量叠加：缓存精灵 + 少量方块/线段）
function v11WorldOverlay() {
  if (!world || S.phase === 'title') return;
  const t = gameT;
  if (S.sceneId === 'safehouse') {
    // —— 安全屋：窗户昼夜/天气（雨丝 / 雾 / 冷暖色温）+ 台灯与顶灯更柔和的体积光（缓存径向精灵）——
    const wx = 1.55 * PPM - camX, wy = GY - 3.6 * PPM, ww = 1.5 * PPM, wh = 1.5 * PPM;
    if (wx > -260 && wx < W + 60) {
      const wt = typeof v8Weather === 'function' ? v8Weather() : 'clear';
      const night = v11IsNight();
      ctx.save(); ctx.beginPath(); ctx.rect(wx + 3, wy + 3, ww - 6, wh - 6); ctx.clip();
      // 色温：夜冷 / 昼暖
      ctx.fillStyle = night ? 'rgba(40,70,130,0.22)' : 'rgba(255,190,110,0.12)'; ctx.fillRect(wx, wy, ww, wh);
      if (wt === 'rain' || wt === 'storm') {
        ctx.strokeStyle = wt === 'storm' ? 'rgba(180,210,245,0.62)' : 'rgba(170,205,235,0.55)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
        const n = wt === 'storm' ? 20 : 13;
        for (let i = 0; i < n; i++) { const px = wx + ((i * 37 + t * (wt === 'storm' ? 190 : 140)) % (ww + 16)) - 8, py = wy + ((i * 53 + t * (wt === 'storm' ? 330 : 250)) % (wh + 18)) - 9; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py + 11); ctx.stroke(); }
        // 窗台溅起的小水花
        ctx.fillStyle = 'rgba(200,225,250,0.5)'; for (let i = 0; i < 4; i++) { const fx = wx + 10 + ((i * 41 + Math.floor(t * 3 + i) * 17) % (ww - 20)); ctx.fillRect(fx, wy + wh - 8 - (i % 3) * 3, 3, 2); }
      } else if (wt === 'fog') {
        ctx.drawImage(v11MistSpr(), Math.round(wx - 30 + Math.sin(t * 0.3) * 10), Math.round(wy + wh * 0.35), Math.round(ww + 60), Math.round(wh * 0.6));
        ctx.fillStyle = 'rgba(170,215,195,0.16)'; ctx.fillRect(wx, wy, ww, wh);
      } else if (wt === 'ash') {
        ctx.fillStyle = 'rgba(214,206,196,0.5)'; for (let i = 0; i < 7; i++) { const px = wx + ((i * 29 + t * 22) % (ww - 6)), py = wy + ((i * 47 + t * 30) % (wh - 6)); ctx.fillRect(px, py, 2, 2); }
      } else {
        // 晴 / 余烬：窗内飘尘
        ctx.fillStyle = 'rgba(255,232,170,0.42)'; for (let i = 0; i < 6; i++) { const px = wx + ((i * 33 + t * (5 + i)) % (ww - 6)), py = wy + ((i * 51 + Math.sin(t * 0.6 + i) * 8 + t * 4 + 400) % (wh - 6)); ctx.fillRect(px, py, 2, 2); }
      }
      ctx.restore();
      // 窗玻璃冷反光
      ctx.fillStyle = night ? 'rgba(180,210,255,0.06)' : 'rgba(255,240,210,0.05)'; ctx.beginPath(); ctx.moveTo(wx + ww * 0.12, wy + 4); ctx.lineTo(wx + ww * 0.42, wy + 4); ctx.lineTo(wx + ww * 0.2, wy + wh - 4); ctx.lineTo(wx - 0.08 * ww, wy + wh - 4); ctx.closePath(); ctx.fill();
      // 月光/雨雾更柔和的体积光（缓存精灵，替代硬边多边形）
      const glow = night ? v11ColdSpr() : v11GlowSpr();
      ctx.globalAlpha = 0.55 + 0.1 * Math.sin(t * 1.3);
      ctx.drawImage(glow, Math.round(wx + ww / 2 - 130), Math.round(wy - 60), 260, 260);
      ctx.globalAlpha = 1;
    }
    // 顶灯柔光（在灯罩位置叠加一层缓存暖光，缓动呼吸）
    const lx = 8.3 * PPM - camX;
    if (lx > -320 && lx < W + 320) { const g = v11WarmSpr(); ctx.globalAlpha = 0.34 + 0.06 * Math.sin(t * 1.7); ctx.drawImage(g, Math.round(lx - 120), Math.round(92), 240, 240); ctx.globalAlpha = 1; }
    // 书桌台灯（安全屋书桌在 6.9m 附近）：小范围暖光，靠近才明显
    const dx = 6.9 * PPM - camX; if (dx > -140 && dx < W + 140) { const g = v11WarmSpr(); ctx.globalAlpha = 0.22 + 0.04 * Math.sin(t * 2.1 + 1); ctx.drawImage(g, Math.round(dx - 64), Math.round(GY - 205), 128, 128); ctx.globalAlpha = 1; }
    return;
  }
  if (SCENES[S.sceneId] && SCENES[S.sceneId].danger > 0) {
    // —— 街区 / 室内：薄雾视差 + 路灯光晕（缓存精灵）+ 飘尘 + 地面水洼反光 / 碎玻璃微光 ——
    const indoor = !!SCENES[S.sceneId].interior;
    const wt = typeof v8Weather === 'function' ? v8Weather() : 'clear';
    const noMist = indoor;
    if (!noMist) {
      const mist = v11MistSpr();
      ctx.globalAlpha = wt === 'fog' ? 0.55 : wt === 'rain' || wt === 'storm' ? 0.34 : 0.20;
      for (let i = 0; i < 3; i++) { const mw = 420, mx = ((i * 470 - camX * 0.35 + t * (8 + i * 4)) % (W + 800) + (W + 800)) % (W + 800) - 400; ctx.drawImage(mist, Math.round(mx), Math.round(GY - 210 + i * 38), mw, 84); }
      ctx.globalAlpha = 1;
    }
    // 路灯：每 11m 一盏（确定性），夜间/雨天更亮；只绘屏幕内的灯
    const first = Math.floor((camX - 120) / (11 * PPM)); const lastN = first + Math.ceil((W + 240) / (11 * PPM)) + 1;
    const lampA = v11IsNight() ? 0.62 : wt === 'fog' ? 0.5 : wt === 'rain' || wt === 'storm' ? 0.42 : 0.26;
    const gs = v11GlowSpr();
    for (let k = first; k <= lastN; k++) {
      const wx = (k * 11 + 3.2) * PPM; const sx = Math.round(wx - camX); if (sx < -160 || sx > W + 160) continue;
      if (k % 7 === 0 && !indoor) continue;                     // 偶尔有坏灯，避免过于均匀
      ctx.globalAlpha = lampA + 0.05 * Math.sin(t * 2.3 + k);
      ctx.drawImage(gs, sx - 130, Math.round(GY - 330), 260, 260);
      if (!indoor) { ctx.globalAlpha = lampA * 0.42; ctx.fillStyle = 'rgba(255,224,170,0.5)'; ctx.beginPath(); ctx.moveTo(sx - 10, GY - 250); ctx.lineTo(sx + 10, GY - 250); ctx.lineTo(sx + 62, GY + 4); ctx.lineTo(sx - 62, GY + 4); ctx.closePath(); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // 飘尘 / 火星（批量小方块，最多 12 个）
    if (!indoor) {
      ctx.fillStyle = wt === 'rain' || wt === 'storm' ? 'rgba(190,215,240,0.38)' : 'rgba(255,232,180,0.36)';
      for (let i = 0; i < 12; i++) { const px = ((i * 211 - camX * 0.6 + t * (10 + i % 4) * 2) % (W + 30) + (W + 30)) % (W + 30) - 15, py = 150 + ((i * 83 + Math.sin(t * 0.7 + i) * 14 - t * (6 + i % 3)) % 420 + 420) % 420; ctx.fillRect(px | 0, py | 0, 2, 2); }
      // 水洼反光（按天气）：三段静态小高光，随时间轻微闪
      if (wt === 'rain' || wt === 'storm') { ctx.fillStyle = 'rgba(170,205,240,0.16)'; for (let i = 0; i < 5; i++) { const px = ((i * 389 - camX + (W * 3)) % (W + 200)) - 100; ctx.fillRect(px | 0, GY + 10 + (i % 2) * 6, 46 + (i % 3) * 14, 3); } }
      // 碎玻璃微光
      ctx.fillStyle = 'rgba(220,240,255,' + (0.25 + 0.2 * Math.abs(Math.sin(t * 1.9))).toFixed(2) + ')';
      for (let i = 0; i < 4; i++) { const px = ((i * 523 - camX * 1.0 + W * 2) % (W + 120)) - 60; ctx.fillRect(px | 0, GY + 16 + (i % 2) * 4, 3, 2); }
    }
    // 室内：窗外微光 -> 用轻雾替代（少量）
    if (indoor) { ctx.globalAlpha = 0.16; ctx.drawImage(v11MistSpr(), Math.round((W * 0.2 - camX * 0.3 + t * 6) % (W + 400)) - 200 | 0, Math.round(GY - 200), 420, 84); ctx.globalAlpha = 1; }
  }
}

// ------------------------------ 8) 后置 HUD：耐久提示 / 阅读进度 / 天赋点flash ------------------------------
function v11PostRender() {
  const now = gameT; const dt = clamp(now - (V11.lastT || now), 0, 0.05); V11.lastT = now;
  if (V11.readT > 0) { V11.readT = Math.max(0, V11.readT - dt); V11.readPct = clamp(1 - V11.readT / 1.15, 0, 1); }
  if (V11.ptsFlash > 0) V11.ptsFlash = Math.max(0, V11.ptsFlash - dt);
  if (V11.breakT > 0) V11.breakT = Math.max(0, V11.breakT - dt);
  if (S.phase !== 'playing') return;
  // 1) 阅读进度（非面板时：轻量顶部胶囊，短暂显示）
  if (V11.readT > 0 && !S.panel) {
    const p = clamp(V11.readPct, 0, 1); const w = 270, h = 26, x = W / 2 - w / 2, y = 14;
    ctx.fillStyle = 'rgba(10,16,22,0.82)'; rr(x, y, w, h, 13); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,106,0.55)'; rr(x + 3, y + 3, Math.max(10, (w - 6) * p), h - 6, 10); ctx.fill();
    text('翻阅中… ' + (V11.readMsg || '').slice(0, 30), W / 2, y + 17, '#fff2d0', 11.5, 'center', 800);
  }
  if (S.panel) return;
  // 2) 武器耐久提示：耐久 < 30% → 「可回工作台维修」；破损 → 伤害 40%
  const wid = S.weaponId; const w = WEAPONS[wid];
  if (w && w.kind === 'melee' && S.weapons[wid] && S.weapons[wid].owned && S.sceneId !== 'safehouse') {
    const mx = wDurMax(wid), dur = S.weapons[wid].dur, pct = dur / mx; const x = 14, y = H - 80;
    if (dur <= 0.0001) {
      const a = 0.72 + 0.28 * Math.abs(Math.sin(gameT * 5)); ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(80,14,10,0.9)'; rr(x, y - 24, 236, 20, 6); ctx.fill();
      text(`已破损 · 伤害 40% · 可回工作台维修`, x + 8, y - 10, '#ffd0c4', 11, 'left', 800); ctx.restore();
    } else if (pct < 0.30) {
      const a = 0.66 + 0.34 * Math.abs(Math.sin(gameT * 4)); ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(70,40,10,0.9)'; rr(x, y - 24, 236, 20, 6); ctx.fill();
      text(`耐久偏低 ${nf1(dur)}/${mx} · 可回工作台维修`, x + 8, y - 10, '#ffe0a8', 11, 'left', 800); ctx.restore();
    }
  } else if (w && w.kind === 'gun' && S.weapons[wid] && S.weapons[wid].owned && S.sceneId !== 'safehouse' && S.weapons[wid].dur / 100 < 0.30 && !S.weapons[wid].jammed) {
    const a = 0.66 + 0.34 * Math.abs(Math.sin(gameT * 4)); ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(70,40,10,0.9)'; rr(14, H - 104, 236, 20, 6); ctx.fill();
    text(`枪械耐久偏低 · 可回工作台维修`, 22, H - 90, '#ffe0a8', 11, 'left', 800); ctx.restore();
  }
  // 3) 天赋点变化提示
  if (V11.ptsFlash > 0) {
    const tp = S.talentPoints || 0; const txt = `天赋点 ${tp} · 按 Y 打开天赋树` + (tp > 0 ? '（可点新天赋）' : '');
    ctx.save(); ctx.globalAlpha = clamp(V11.ptsFlash, 0, 1); ctx.font = `800 13px ${FONT}`; const tw = ctx.measureText(txt).width;
    const w = tw + 30, h = 28, x = W / 2 - w / 2, y = 92;
    ctx.fillStyle = 'rgba(40,30,8,0.9)'; rr(x, y, w, h, 14); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.75)'; ctx.lineWidth = 1.4; rr(x, y, w, h, 14); ctx.stroke();
    text(txt, W / 2, y + 19, '#ffe9a8', 13, 'center', 800); ctx.restore();
  }
}