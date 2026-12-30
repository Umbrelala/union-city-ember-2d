// =====================================================================================
//  v14 增量层 B（p18b）：面板外框 / 属性·技能（降噪 + 双入口统一）/ 背包行与详情 / 装备详情
// =====================================================================================

// ---------------- 面板外框（覆盖 p11c drawPanel）：深蓝灰底、细边框、统一字级；'desk' 与 人物总览 统一为同一组件 ----------------
function drawPanel() {
  if (typeof v8PrePanel === 'function') v8PrePanel();
  const full = S.panel === 'map' || S.panel === 'raid' || S.panel === 'enc' || S.panel === 'shop';
  const { px, py, pw, ph } = v7PanelBox(full);
  ctx.fillStyle = V14C.bgDim; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = V14C.panel; rr(px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = V14C.panelEdge; ctx.lineWidth = 1; rr(px + 0.5, py + 0.5, pw - 1, ph - 1, 14); ctx.stroke();
  // 标题：18px 粗体亮白
  const title = S.panel === 'desk' ? '属性与技能' : (V7_PANEL_TITLES[S.panel] || '');
  text(title, px + 26, py + 27, V14C.hi, 18, 'left', 700);
  if (S.panel !== 'enc') uiButton('panel_close', null, px + pw - 98, py + 10, 78, 28, S.panel === 'map' ? '返回 Esc' : S.panel === 'raid' ? '继续' : '关闭 Esc', { fs: 12 });
  if (!full && S.panel !== 'help') uiButton('v7_help', null, px + pw - 138, py + 10, 32, 28, '⚙', { fs: 14, col: S.panel === 'help' ? 'rgba(196,152,62,0.9)' : 'rgba(40,52,66,0.7)' });
  let top = py + 54;
  const grp = v7GroupOf(S.panel);
  if (!full && S.panel !== 'help' && grp && S.panel !== 'char') { S.v7Tab = S.v7Tab || {}; S.v7Tab[grp] = S.panel; }
  if (!full && S.panel !== 'help') {
    const gw = 104, gh = 30;
    V7_GROUPS.forEach((g, i) => {
      const active = grp === g.id;
      uiButton('v7grp', g.id, px + 22 + i * (gw + 6), top, gw, gh, `${g.icon} ${g.name}`, { active, fs: 13.5 });
    });
    const gd = V7_GROUPS.find(g => g.id === grp);
    text(gd ? gd.sub : '', px + pw - 24, top + 18, V14C.muted, 11, 'right', 500);
    top += gh + 8;
    if (gd) {
      let tx = px + 22;
      for (const t of gd.tabs) {
        const tw = Math.max(84, 28 + t.name.length * 16);
        uiButton('safetab', t.id, tx, top, tw, 26, t.name, { active: S.panel === t.id, fs: 12.5 });
        tx += tw + 6;
      }
      const share = (typeof V15 !== 'undefined' && V15.poolOn) ? ' · 材料池共享' : '';
      const fshare = (S.sceneId === 'safehouse' && typeof v14FoodShared === 'function') ? ' · 食物共用' : '';
      text(`背包 ${bagUsed()}/${bagCap()} 格 · ${nf1(bagWeight())}/${nf1(carryCap())} kg · 储物 ${stashUsed()}/${stashCap()} 格${share}${fshare}`, px + pw - 24, top + 17, V14C.muted, 10.5, 'right', 500);
    }
    top += 34;
  }
  const bx = px + 22, by = top, bw = pw - 44, bh = py + ph - 12 - by;
  switch (S.panel) {
    case 'stash': drawV7StashPanel(bx, by, bw, bh); break;
    case 'inv': drawV7InvPanel(bx, by, bw, bh); break;
    case 'equip': drawV7EquipPanel(bx, by, bw, bh); break;
    case 'read': drawV7ReadPanel(bx, by, bw, bh); break;
    case 'radio': drawV7RadioPanel(bx, by, bw, bh); break;
    case 'desk': drawCharPanel(bx, by, bw, bh); break;   // v14：统一入口 —— 与 人物总览 同一组件
    case 'talent': drawTalentPanel(bx, by, bw, bh); break;
    case 'craft': drawCraftPanel(bx, by, bw, bh); break;
    case 'fac': drawFacPanel(bx, by, bw, bh); break;
    case 'repair': drawRepairPanel(bx, by, bw, bh); break;
    case 'mod': drawModPanel(bx, by, bw, bh); break;
    case 'bed': drawBedPanel(bx, by, bw, bh); break;
    case 'save': drawSavePanel(bx, by, bw, bh); break;
    case 'board': drawBoardPanel(bx, by, bw, bh); break;
    case 'map': drawMapPanel(bx, by, bw, bh); break;
    case 'raid': drawRaidPanel(bx, by, bw, bh); break;
    case 'char': drawCharPanel(bx, by, bw, bh); break;
    case 'shop': drawShopPanel(bx, by, bw, bh); break;
    case 'enc': drawEncPanel(bx, by, bw, bh); break;
    case 'help': drawHelpPanel(bx, by, bw, bh); break;
  }
  if (typeof v8PostPanel === 'function') v8PostPanel();
}
// 旧「角色 → 属性技能」入口：直接跳转统一后的角色面板（数据源完全一致）
function drawDeskPanel(bx, by, bw, bh) {
  if (V13 && (V13.attrTab !== 'attr' && V13.attrTab !== 'cbt' && V13.attrTab !== 'srv')) V13.attrTab = 'attr';
  drawCharPanel(bx, by, bw, bh);
}

// 属性一句话核心 + 每点完整公式（详细公式框与 V13_ATTR_DESC 同源）
const V14_ATTR_CORE = { str: '近战 · 负重 · 破门', con: '生命 · 体力 · 抗性', per: '暴击 · 命中 · 搜刮', int: '技能点 · 开锁 · 制作', luk: '稀有 · 暴击 · 卡壳' };
const V14_DERIVED_CORE = ['生命上限', '体力上限', '负重上限', '暴击率', '开锁修正', '搜刮发现', '装备评分', '背包 / 负重'];
function v14ShortVal(s) {
  s = String(s); ctx.save(); ctx.font = `700 9.4px ${FONT}`;
  let o = s; if (ctx.measureText(o).width > 78) { const i = o.indexOf(' · '); if (i > 0) o = o.slice(0, i); }
  if (ctx.measureText(o).width > 82) { while (o.length > 2 && ctx.measureText(o + '…').width > 82) o = o.slice(0, -1); o += '…'; }
  ctx.restore(); return o;
}

// ---------------- 人物总览左列（覆盖 v13DrawCharLeft）：属性·派生 / 战斗技能 / 生存技能 ----------------
function v13DrawCharLeft(bx, by, lw, bh, cls) {
  ctx.fillStyle = V14C.card; rr(bx, by, lw, bh, 12); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(bx + 0.5, by + 0.5, lw - 1, bh - 1, 12); ctx.stroke();
  const tabs = [['attr', '属性 · 派生'], ['cbt', '战斗技能'], ['srv', '生存技能']];
  let tx = bx + 8;
  for (const t of tabs) { const w = Math.floor((lw - 16 - 8) / 3); v5Btn('v13_charTab', t[0], tx, by + 7, w, 24, t[1], V13.attrTab === t[0] ? 'gold' : 'ghost', false, 11); tx += w + 4; }
  const top = by + 37;
  if (V13.attrTab === 'attr') {
    // ===== 属性区：每行 = 图标 / 名称 / 当前值 / 上限 / 核心一句 / +按钮；详细公式收进下方框 =====
    const ap = S.attrPoints || 0;
    text(`属性点 ${ap}`, bx + 12, top + 11, ap > 0 ? V14C.amber : V14C.hi, 15, 'left', 700);
    text(`已投入 ${v13SpentAttr()} 点`, bx + lw - 10, top + 11, V14C.muted, 10.2, 'right', 500);
    let y = top + 22; const rh = 38;
    for (const a of ATTRS) {
      const v = S.attrs[a.id] || 0; const d = V13_ATTR_DESC[a.id]; const selA = V14UI.attrSel === a.id;
      const hov = mouse.x >= bx + 6 && mouse.x <= bx + lw - 6 && mouse.y >= y && mouse.y <= y + rh - 4;
      ctx.fillStyle = selA ? V14C.amberDim : hov ? V14C.card2 : V14C.card; rr(bx + 6, y, lw - 12, rh - 4, 8); ctx.fill();
      if (selA) { ctx.strokeStyle = 'rgba(240,193,90,0.45)'; ctx.lineWidth = 1; rr(bx + 6.5, y + 0.5, lw - 13, rh - 5, 8); ctx.stroke(); }
      hot.push({ id: 'v14_attr_sel', payload: a.id, x: bx + 6, y, w: lw - 58, h: rh - 4, disabled: false });
      v12Badge(d.name.slice(0, 1), bx + 22, y + 17, 8.5, d.col || a.col || V14C.amber);
      text(d.name, bx + 37, y + 17, selA ? '#fdf3dc' : V14C.hi, 12.5, 'left', 700);
      text(String(v), bx + 76, y + 17, V14C.hi, 14, 'left', 700);
      text(`/ ${MAX_ATTR}`, bx + 76 + (v >= 10 ? 16 : 9) + 2, y + 18, V14C.muted, 9.8, 'left', 500);
      text(V14_ATTR_CORE[a.id] || '', bx + 128, y + 18, V14C.muted, 9.8, 'left', 500);
      v5Btn('v13_attradd', a.id, bx + lw - 46, y + 5, 32, rh - 14, '+', 'ok', ap <= 0 || v >= MAX_ATTR, 16);
      y += rh;
    }
    // —— 详细公式（选中属性；完整不截断，最多两行） ——
    const sd = V13_ATTR_DESC[V14UI.attrSel] || V13_ATTR_DESC.str;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(bx + 6, y + 2, lw - 12, 46, 8); ctx.fill();
    text(`${sd.name} · 详细公式（每点）`, bx + 12, y + 14, V14C.muted, 9.2, 'left', 500);
    const fl = v14Wrap(sd.per, lw - 40, 9.2, 500);
    text(v14Ellipsis(fl[0] || '', lw - 34, 9.2, 500), bx + 12, y + 27, V14C.body, 9.2, 'left', 500);
    if (fl[1]) text(v14Ellipsis(fl[1], lw - 34, 9.2, 500), bx + 12, y + 39, V14C.body, 9.2, 'left', 500);
    // ===== 派生属性：双列紧凑小卡片；默认 8 个核心项，其余「展开全部」 =====
    const dy = y + 52; const open = V13.derivedOpen;
    ctx.fillStyle = 'rgba(60,100,130,0.16)'; rr(bx + 6, dy, lw - 12, 23, 6); ctx.fill();
    hot.push({ id: 'v13_derived', payload: null, x: bx + 6, y: dy, w: lw - 12, h: 23, disabled: false });
    text((open ? '▾ ' : '▸ ') + '派生属性（实时）', bx + 13, dy + 12, V14C.blue, 10.8, 'left', 700);
    text(open ? (V14UI.derivedAll ? '全部 12 项' : '核心 8 项') : '点击展开', bx + lw - 13, dy + 12, V14C.muted, 9.4, 'right', 500);
    if (open) {
      const all = v13Derived();
      const list = V14UI.derivedAll ? all : all.filter(r => V14_DERIVED_CORE.includes(r[0])).concat(all.filter(r => !V14_DERIVED_CORE.includes(r[0])).slice(0, 0));
      const gx = bx + 6, gw = lw - 12, gap = 6, cw = (gw - gap) / 2, ch = 25, rh2 = 29;
      list.forEach((r, i) => { const cx = gx + (i % 2) * (cw + gap), cy = dy + 28 + Math.floor(i / 2) * rh2; ctx.fillStyle = V14C.card; rr(cx, cy, cw, ch, 6); ctx.fill(); text(r[0], cx + 8, cy + 13, V14C.muted, 9.2, 'left', 500); text(v14ShortVal(r[1]), cx + cw - 7, cy + 13, '#e9f0f6', 9.4, 'right', 700); });
      const rows = Math.ceil(list.length / 2); const ty = dy + 28 + rows * rh2;
      hot.push({ id: 'v14_derived_all', payload: null, x: bx + 6, y: ty, w: lw - 12, h: 20, disabled: false });
      text(V14UI.derivedAll ? '▴ 收起（仅看核心 8 项）' : '展开全部 12 项 ▾', bx + lw / 2, ty + 10, V14C.blue, 10, 'center', 600);
    }
  } else {
    // ===== 技能页：紧凑卡片（名称 + Lv + 进度 + 3 里程碑节点 + 1 行核心效果 + 升级按钮）；详情收进下方框 =====
    const ids = V13_SKILL_GROUP[V13.attrTab]; const sp = S.skillPoints || 0;
    text(`技能点 ${sp}`, bx + 12, top + 11, sp > 0 ? V14C.amber : V14C.hi, 15, 'left', 700);
    text(V13.attrTab === 'cbt' ? '战斗技能 · 6 项' : '生存技能 · 6 项', bx + lw - 10, top + 11, V14C.muted, 10.2, 'right', 500);
    const listTop = top + 22; const detailH = 122; const footH = 22;
    const dY = by + bh - footH - detailH - 2;
    const gap = 4; const chH = Math.min(52, Math.floor((dY - 6 - listTop - gap * 5) / 6));
    let y = listTop; let hovId = null, hovBtnCost = null, hovBtnOk = false;
    for (const id of ids) {
      const lv = skillLv(id); const cost = v13SkillCost(id); const canAfford = cost !== null && sp >= cost; const ms = V13_MS[id];
      const hov = mouse.x >= bx + 6 && mouse.x <= bx + lw - 6 && mouse.y >= y && mouse.y <= y + chH;
      const sel = (V14UI.skillHov || V14UI.skillSel) === id;
      ctx.fillStyle = hov ? V14C.card2 : V14C.card; rr(bx + 6, y, lw - 12, chH, 8); ctx.fill();
      if (sel) { ctx.strokeStyle = 'rgba(240,193,90,0.5)'; ctx.lineWidth = 1; rr(bx + 6.5, y + 0.5, lw - 13, chH - 1, 8); ctx.stroke(); }
      hot.push({ id: 'v14_skill_sel', payload: id, x: bx + 6, y, w: lw - 12, h: chH, disabled: false });
      text(v13SkillName(id), bx + 14, y + 14, lv > 0 ? V14C.hi : V14C.body, 12, 'left', 700);
      text(`Lv.${lv}/10`, bx + 146, y + 14, lv > 0 ? V14C.amber : V14C.muted, 10.2, 'left', 700);
      // 1 行当前核心效果（截断省略）
      const eff = lv > 0 ? v13SkillEff(id, lv) : '尚未学习';
      text(v14Ellipsis(eff, lw - 108, 9.6, 500), bx + 14, y + 27, lv > 0 ? V14C.body : V14C.faint, 9.6, 'left', 500);
      // 等级方块（10 格）+ 3 个里程碑小圆点（3 / 6 / 10）
      for (let k = 0; k < 10; k++) { ctx.fillStyle = k < lv ? 'rgba(240,193,90,0.85)' : 'rgba(255,255,255,0.10)'; rr(bx + 14 + k * 6.4, y + chH - 13, 4.6, 6, 1.5); ctx.fill(); }
      let mx = bx + 96; for (const th of [3, 6, 10]) { const on = lv >= th; const r = th === 10 ? 7.6 : 6.8;
        ctx.beginPath(); ctx.arc(mx, y + chH - 10, r, 0, Math.PI * 2); ctx.fillStyle = on ? 'rgba(240,193,90,0.22)' : 'rgba(255,255,255,0.04)'; ctx.fill();
        ctx.strokeStyle = on ? V14C.amber : 'rgba(160,176,192,0.32)'; ctx.lineWidth = 1; ctx.stroke();
        text(String(th), mx, y + chH - 9.5, on ? V14C.amber : V14C.faint, 7.4, 'center', 700); mx += 19; }
      // 升级按钮
      const bwS = 78, bhS = 26, bxS = bx + lw - bwS - 12, byS = y + 5;
      const dis = cost === null || !canAfford;
      const bhv = mouse.x >= bxS && mouse.x <= bxS + bwS && mouse.y >= byS && mouse.y <= byS + bhS;
      if (bhv) { hovBtnCost = cost; hovBtnOk = canAfford; }
      ctx.fillStyle = cost === null ? 'rgba(38,46,56,0.6)' : dis ? 'rgba(38,46,56,0.75)' : 'rgba(52,110,90,0.94)'; rr(bxS, byS, bwS, bhS, 7); ctx.fill();
      ctx.strokeStyle = dis ? 'rgba(140,160,180,0.12)' : bhv ? 'rgba(255,236,196,0.85)' : 'rgba(95,211,155,0.45)'; ctx.lineWidth = bhv && !dis ? 1.3 : 1; rr(bxS, byS, bwS, bhS, 7); ctx.stroke();
      hot.push({ id: 'v13_learnskill', payload: id, x: bxS, y: byS, w: bwS, h: bhS, disabled: dis });
      text(cost === null ? '已满级' : `升级（需${cost}点）`, bxS + bwS / 2, byS + 13.5, cost === null ? V14C.muted : dis ? 'rgba(160,178,192,0.42)' : '#eafaf3', 9.8, 'center', 700);
      if (hov) hovId = id;
      y += chH + gap;
    }
    // —— 详情框：悬停 / 点选 → 当前 → 下一级 变化 + 里程碑完整说明 ——
    ctx.fillStyle = 'rgba(0,0,0,0.24)'; rr(bx + 6, dY, lw - 12, detailH, 8); ctx.fill();
    const target = hovId || V14UI.skillSel || null;
    if (!target) {
      text('悬停或点选技能卡', bx + lw / 2, dY + 44, V14C.muted, 10.5, 'center', 500);
      text('这里显示：当前 → 下一级 变化 · Lv.3 / 6 / 10 里程碑说明', bx + lw / 2, dY + 64, V14C.faint, 9.4, 'center', 500);
    } else {
      const lv = skillLv(target); const cost = v13SkillCost(target); const ms = V13_MS[target];
      text(v13SkillName(target), bx + 14, dY + 14, V14C.hi, 11.8, 'left', 700);
      text(`Lv.${lv} → ${cost === null ? 'MAX' : 'Lv.' + (lv + 1)}`, bx + lw - 14, dY + 14, V14C.amber, 10, 'right', 700);
      let yy = dY + 30;
      const curTxt = '当前：' + (lv > 0 ? v13SkillEff(target, lv) : '尚未学习');
      const nxtTxt = '下一级：' + (cost === null ? '已满级' : v13SkillEff(target, lv + 1));
      for (const ln of v14Wrap(curTxt, lw - 32, 9.2, 500).slice(0, 2)) { text(v14Ellipsis(ln, lw - 28, 9.2, 500), bx + 14, yy, lv > 0 ? V14C.body : V14C.muted, 9.2, 'left', 500); yy += 11.5; }
      for (const ln of v14Wrap(nxtTxt, lw - 32, 9.2, 500).slice(0, 2)) { text(v14Ellipsis(ln, lw - 28, 9.2, 500), bx + 14, yy, cost === null ? V14C.muted : V14C.blue, 9.2, 'left', 500); yy += 11.5; }
      yy += 2;
      for (const th of [3, 6, 10]) { const on = lv >= th; const label = `${th === 3 ? '③' : th === 6 ? '⑥' : '⑩'} Lv.${th} ${ms[th][0]}：${ms[th][1]}`;
        text(v14Ellipsis(label, lw - 30, 9.0, on ? 600 : 500), bx + 14, yy, on ? V14C.amber : V14C.faint, 9.0, 'left', on ? 600 : 500); yy += 12.5; }
    }
    // —— 页尾：洗点（次要）+ 一句短提示 ——
    const fy = by + bh - footH + 2; const arm = V13.respecArm && V13.respecArm > gameT;
    v5Btn('v13_respec_ask', null, bx + 8, fy, arm ? 82 : 52, 20, arm ? '再点确认洗点' : '洗点', arm ? 'red' : 'ghost', false, 9.8);
    text('首次免费 · 之后 笔记×1 / 零件×3', bx + lw - 10, fy + 10, V14C.faint, 9.0, 'right', 500);
    // 升级按钮悬停提示（点数不足差多少）
    if (hovBtnCost !== null && !hovBtnOk && hovBtnCost > sp) {
      ctx.fillStyle = 'rgba(60,24,20,0.94)'; rr(bx + lw - 152, dY - 20, 142, 17, 5); ctx.fill();
      text(`技能点不足，还差 ${hovBtnCost - sp} 点`, bx + lw - 12, dY - 11, V14C.red, 9.2, 'right', 600);
    }
  }
}

// ---------------- 人物总览右列（覆盖 v13DrawCharBag）：带名称的背包缩略格 + 精简详情条 ----------------
function v13DrawCharBag(rx, by, rw, bh) {
  const entries = v12BagEntries('all');
  const entriesWithKey = entries.map(e => ({ e, key: v13CharKeyOf(e) }));
  // 头部：占格 / 负重
  text(`背包 ${bagUsed()}/${bagCap()} 格`, rx + 10, by + 13, V14C.hi, 12.5, 'left', 700);
  text(`负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg`, rx + rw - 8, by + 13, V14C.muted, 10, 'right', 500);
  const wr = bagWeight() / Math.max(1, carryCap());
  bar(rx + 10, by + 23, rw - 20, 4, wr, wr > 0.85 ? V14C.red : 'rgba(95,211,155,0.75)', 'rgba(255,255,255,0.06)');
  const detailH = 84; const byy = by + bh - 44 - detailH - 4;
  const cellW = 36, cellH = 42, gx0 = rx + 8, gy0 = by + 34; const cols = Math.max(4, Math.floor((rw - 14) / cellW));
  const maxRows = Math.max(1, Math.floor((byy - gy0 - 4) / cellH)); const cap = cols * maxRows;
  const ordered = entriesWithKey.slice().sort((a, b) => { const w = (x) => x.e.t === 'w' ? 0 : x.e.t === 'a' ? (x.e.eq ? 1 : 0) : 1; const d = (x) => x.e.t === 'item' ? ITEM_ORDER.indexOf(x.e.k) : 0; return w(a) - w(b) || d(a) - d(b); });
  const curSel = S.invSrc === 'bag' ? S.invSel : null;
  let bi = 0; let hovE = null;
  for (const it of ordered) {
    if (bi >= cap) break;
    const e = it.e; const cx = gx0 + (bi % cols) * cellW, cy = gy0 + Math.floor(bi / cols) * cellH; const cw = cellW - 4, chh = cellH - 4;
    const sel = curSel && curSel === it.key; const inUse = (e.t === 'w' && S.weaponId === e.id) || (e.t === 'a' && e.eq);
    const hov = mouse.x >= cx && mouse.x <= cx + cw && mouse.y >= cy && mouse.y <= cy + chh;
    ctx.fillStyle = sel ? 'rgba(240,193,90,0.26)' : hov ? V14C.card2 : inUse ? 'rgba(240,193,90,0.09)' : V14C.card; rr(cx, cy, cw, chh, 7); ctx.fill();
    ctx.strokeStyle = sel ? V14C.amber : inUse ? 'rgba(240,193,90,0.45)' : 'rgba(140,170,198,0.10)'; ctx.lineWidth = 1; rr(cx + 0.5, cy + 0.5, cw - 1, chh - 1, 7); ctx.stroke();
    hot.push({ id: 'v13_cell', payload: 'bag|' + it.key, x: cx, y: cy, w: cw, h: chh, disabled: false });
    let nm = '';
    if (e.t === 'item') { const n = S.bag[e.k] || 0; nm = ITEMS[e.k] ? ITEMS[e.k].name : e.k; drawItemIcon(e.k, cx + cw / 2, cy + 15, 24); if (n > 1) text('×' + n, cx + cw - 2, cy + 10, '#ffffff', 8.2, 'right', 700); }
    else if (e.t === 'w') { const st = S.weapons[e.id]; nm = WEAPONS[e.id].name; ctx.save(); ctx.translate(cx + cw / 2, cy + 15); ctx.scale(0.36, 0.36); drawWeaponIcon(e.id, 0, 0, 46); ctx.restore(); if (inUse) text('用', cx + cw - 3, cy + 10, V14C.amber, 8.2, 'right', 700); else if (st.dur <= 0.0001 && WEAPONS[e.id].kind === 'melee') text('损', cx + cw - 3, cy + 10, V14C.red, 8.2, 'right', 700); }
    else { nm = ARMOR_DEFS[e.inst.def].name; ctx.save(); ctx.translate(cx + cw / 2, cy + 15); ctx.scale(0.5, 0.5); drawGearIcon(e.inst.def, 0, 0, 32); ctx.restore(); if (inUse) text('用', cx + cw - 3, cy + 10, V14C.amber, 8.2, 'right', 700); }
    text(v14Ellipsis(nm, cw - 4, 8.2, 500), cx + cw / 2, cy + chh - 8, sel || hov ? V14C.body : V14C.muted, 8.2, 'center', 500);
    const locked = v13IsLocked(v13RefOfEntry(e)); if (locked) v13DrawLock(cx + 7, cy + 8, 4.2);
    if (hov) hovE = it.key;
    bi++;
  }
  if (!ordered.length) text('背包空空如也', rx + rw / 2, gy0 + 50, V14C.faint, 12, 'center', 500);
  if (ordered.length > cap) text(`… 还有 ${ordered.length - cap} 项（打开背包面板查看）`, rx + rw / 2, byy - 5, V14C.muted, 9.2, 'center', 500);
  // —— 精简详情条 ——
  ctx.fillStyle = 'rgba(0,0,0,0.26)'; rr(rx + 6, byy, rw - 12, detailH, 9); ctx.fill();
  const ref = curSel ? v13Ref(curSel) : (hovE ? v13Ref(hovE) : null);
  if (!ref) {
    text('左键选中 · 右键菜单（使用 / 装备 / 丢弃 / 分解 / 锁定）', rx + rw / 2, byy + 26, V14C.muted, 10, 'center', 500);
    text(`占格 ${bagUsed()}/${bagCap()} · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg · 评分 ${nf1(gearScore())}`, rx + rw / 2, byy + 46, V14C.faint, 9.6, 'center', 500);
    return;
  }
  const locked = v13IsLocked(ref); let nm = '', line1 = '', icon = null, state = null;
  if (ref.t === 'item') { const it = ITEMS[ref.k]; const n = S.bag[ref.k] || 0; nm = `${it.name} ×${n}`; line1 = `${v7ItemCat(ref.k)} · ${nf1((it.weight || 0) * n)} kg · ${Math.ceil(n / (STACK[ref.k] || 1))} 格`; state = ['可用', 'green']; icon = (cx, cy) => drawItemIcon(ref.k, cx, cy, 30); }
  else if (ref.t === 'w') { const wd = WEAPONS[ref.id]; const m = v12WeaponStatMap(ref.id); nm = `${wd.name} · ${QUAL[m.lv]}`; line1 = `伤害 ${nf1(m.dmg1)} · 攻速 ${nf1(m.rate)}/s · 耐久 ${nf1(m.dur)}/${nf1(m.durMax)}`; state = S.weaponId === ref.id ? ['使用中', 'amber'] : null; icon = (cx, cy) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(0.5, 0.5); drawWeaponIcon(ref.id, 0, 0, 52); ctx.restore(); }; }
  else { const inst = ref.eq ? S.gear[ref.slot] : ref.inst; const d = ARMOR_DEFS[inst.def]; nm = `${d.name} · ${d.rarity}`; line1 = `护甲 ${nf1(d.armor)} · 防咬 ${nf1(d.bite)}% · 耐久 ${nf1(inst.dur)}/${nf1(durMaxOf(inst))}`; state = ref.eq ? ['使用中', 'amber'] : null; icon = (cx, cy) => drawGearIcon(inst.def, cx, cy, 30); }
  icon(rx + 32, byy + 24);
  text(v14Ellipsis(nm, rw - 130, 12.5, 700), rx + 58, byy + 16, '#fdf3dc', 12.5, 'left', 700);
  if (state) { const tw = state[0].length * 10 + 14; ctx.fillStyle = state[1] === 'amber' ? V14C.amberDim : V14C.greenDim; rr(rx + rw - tw - 12, byy + 6, tw, 16, 8); ctx.fill(); text(state[0], rx + rw - 12 - tw / 2, byy + 14, state[1] === 'amber' ? V14C.amber : V14C.green, 9.2, 'center', 600); }
  text(v14Ellipsis(line1, rw - 176, 9.6, 500), rx + 58, byy + 32, V14C.body, 9.6, 'left', 500);
  text(v14Ellipsis(`${nf1(ref.t === 'item' ? (ITEMS[ref.k].weight || 0) * (S.bag[ref.k] || 0) : ref.t === 'w' ? WEAPONS[ref.id].weight : v12ArmorWeight(ref.eq ? S.gear[ref.slot] : ref.inst))} kg · ${ref.t === 'item' ? Math.ceil((S.bag[ref.k] || 0) / (STACK[ref.k] || 1)) : ref.t === 'w' ? v12WeaponGrids(ref.id) : v12ArmorGrids(ref.eq ? S.gear[ref.slot] : ref.inst)} 格` + (locked ? ' · 已锁定' : ''), rw - 80, 9.6, 500), rx + rw - 10, byy + 32, V14C.muted, 9.6, 'right', 500);
  // 操作区：主按钮（实心） / 次要（描边） / 弱化危险区
  const key = curSel || hovE; const acts = []; const itm = ref.t === 'item' ? ITEMS[ref.k] : null;
  if (itm && v7CanUse(ref.k)) acts.push(['use|' + key, itm.kind === 'food' ? '使用' : (ref.k === 'book' ? '阅读' : '使用'), 'ok']);
  if (ref.t === 'w') { if (S.weaponId === ref.id) acts.push(['unequip|' + key, '卸下', 'ghost']); else acts.push(['equip|' + key, '装备', 'ok']); }
  if (ref.t === 'a') { if (ref.eq) acts.push(['unequip|' + key, '卸下', 'ghost']); else acts.push(['equip|' + key, '换上', 'ok']); }
  const ask = S.dropAsk === 'x:' + v13RefKey(ref);
  acts.push(['drop|' + key, ask ? '确认丢弃？' : (ref.t === 'w' && S.weaponId === ref.id || ref.t === 'a' && ref.eq ? '卸下并丢弃' : '丢弃'), ask ? 'red' : 'danger']);
  if (v13CanSalvage(ref)) acts.push(['salv|' + key, '分解', 'danger']);
  acts.push(['lock|' + key, locked ? '解锁' : '锁定', locked ? 'gold' : 'ghost']);
  const n = acts.length, gap = 5, bwA = Math.min(88, (rw - 24 - gap * (n - 1)) / n), ax0 = rx + 12, ay = byy + detailH - 31;
  acts.forEach((a, i) => v5Btn('v13_act', a[0], ax0 + i * (bwA + gap), ay, bwA, 27, a[1], a[2], a[1] === '分解' && !v13CanDrop(ref, true), 10));
  if (!v13CanDrop(ref, true)) text(v13IsLocked(ref) ? '已锁定：解锁后可丢弃 / 分解' : '任务 / 钥匙 / 关键道具：不可丢弃、不可分解', rx + rw - 12, byy + 48, v13IsLocked(ref) ? V14C.amber : V14C.red, 9.0, 'right', 500);
}

// 人物总览右列底部（p9b 改为调用本函数）：单行信息 + 可关闭提示
function v14CharFooter(rx, byy, rw) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(rx + 6, byy, rw - 12, 38, 8); ctx.fill();
  text(v14Ellipsis(`职业：${typeof v12PathText === 'function' ? v12PathText() : ''} · Lv.${S.level}（${S.xp}/${xpNext()}）· 天赋点 ${S.talentPoints || 0} · 已点 ${Object.values(S.talents || {}).reduce((a, b) => a + b, 0)} 层`, rw - 70, 9.8, 600), rx + 14, byy + 12, '#e6d3ad', 9.8, 'left', 600);
  if (!V14UI.hintOff) text('属性点 / 技能点可随时在此分配 · 按 Y 打开天赋树', rx + 14, byy + 27, V14C.faint, 9.2, 'left', 500);
  hot.push({ id: 'v14_hint', payload: null, x: rx + rw - 58, y: byy + 22, w: 46, h: 14, disabled: false });
  text(V14UI.hintOff ? '显示提示' : '收起提示', rx + rw - 12, byy + 29, V14C.blue, 9.0, 'right', 500);
}

// ---------------- 背包统一行（覆盖 v13）：小图标 / 名称 / 稀有度色点 / 核心状态 / 简短条 / 占格·重量 ----------------
function v12UnifiedRow(e, x, y, w, h) {
  const sel = S.invSrc === 'bag' && (e.t === 'item' ? S.invSel === e.k : e.t === 'w' ? S.invSel === 'w:' + e.id : S.invSel === e.key);
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  if (e.t === 'item' && ITEMS[e.k]) { if (hov) V8_HOV = { src: 'bag', k: e.k, x, y, w, h }; }
  const locked = v13IsLocked(v13RefOfEntry(e));
  ctx.fillStyle = sel ? 'rgba(240,193,90,0.18)' : hov ? V14C.card2 : V14C.card; rr(x, y, w, h, 8); ctx.fill();
  if (sel) { ctx.strokeStyle = 'rgba(240,193,90,0.55)'; ctx.lineWidth = 1; rr(x + 0.5, y + 0.5, w - 1, h - 1, 8); ctx.stroke(); }
  const cy = y + h / 2 + 0.5;
  const zx = x + w - 92, bx0 = x + w - 178;   // 右侧列锚点：占格重量 | 条 | 状态/色点
  let name = '', dotCol = V14C.muted, status = '', statusCol = V14C.muted, barPct = -1, barCol = V14C.green, rightTxt = '';
  if (e.t === 'item') {
    const it = ITEMS[e.k]; const n = S.bag[e.k] || 0; const st = STACK[e.k] || 1;
    hot.push({ id: 'v7_sel', payload: 'bag|' + e.k, x, y, w, h, disabled: false });
    drawItemIcon(e.k, x + 20, cy, 24); name = it.name;
    if (v15IsProtected(e.k)) { status = '任务'; statusCol = V14C.blue; dotCol = V14C.blue; }
    else { status = n > 1 ? '×' + n : v7ItemCat(e.k); statusCol = n > 1 ? V14C.body : V14C.muted; dotCol = it.kind === 'food' ? '#d8a35c' : it.kind === 'med' ? '#d87c7c' : it.kind === 'mat' ? '#8fa8b8' : it.kind === 'ammo' ? '#c9b06a' : V14C.muted; }
    barPct = n / st; barCol = 'rgba(240,193,90,0.75)'; rightTxt = `${Math.ceil(n / st)} 格 · ${nf1((it.weight || 0) * n)} kg`;
  } else if (e.t === 'w') {
    const wd = WEAPONS[e.id], st = S.weapons[e.id]; const cur = S.weaponId === e.id;
    hot.push({ id: 'v7_sel', payload: 'bag|w:' + e.id, x, y, w, h, disabled: false });
    ctx.save(); ctx.translate(x + 20, cy); ctx.scale(0.42, 0.42); drawWeaponIcon(e.id, 0, 0, 52); ctx.restore();
    name = wd.name; dotCol = QUAL_COL[st.lv] || V14C.amber;
    if (cur) { status = '使用中'; statusCol = V14C.amber; } else if (st.dur <= 0.0001 && wd.kind === 'melee') { status = '破损'; statusCol = V14C.red; }
    const mx = wd.kind === 'melee' ? wd.durMax : 100; barPct = clamp(st.dur / Math.max(1, mx), 0, 1); barCol = barPct > 0.35 ? 'rgba(95,211,155,0.7)' : V14C.red;
    rightTxt = `${v12WeaponGrids(e.id)} 格 · ${nf1(wd.weight)} kg`;
  } else {
    const inst = e.inst; const d = ARMOR_DEFS[inst.def]; const cur = e.eq && S.gear[d.slot] === inst;
    hot.push({ id: 'v7_sel', payload: 'bag|' + e.key, x, y, w, h, disabled: false });
    ctx.save(); ctx.translate(x + 20, cy); ctx.scale(0.62, 0.62); drawGearIcon(inst.def, 0, 0, 34); ctx.restore();
    name = d.name; dotCol = RARITY_COL[d.rarity] || V14C.amber;
    if (cur) { status = '使用中'; statusCol = V14C.amber; }
    barPct = clamp(inst.dur / Math.max(1, durMaxOf(inst)), 0, 1); barCol = barPct > 0.35 ? 'rgba(95,211,155,0.7)' : V14C.red;
    rightTxt = `${v12ArmorGrids(inst)} 格 · ${nf1(v12ArmorWeight(inst))} kg`;
  }
  text(v14Ellipsis(name, Math.max(60, bx0 - (x + 40) - 14), 12.5, 600), x + 40, cy, sel ? '#fff2d8' : V14C.hi, 12.5, 'left', 600);
  // 稀有度色点 + 核心状态
  ctx.beginPath(); ctx.arc(bx0 + 5, cy, 3, 0, Math.PI * 2); ctx.fillStyle = dotCol; ctx.fill();
  text(v14Ellipsis(status, 60, 10, 500), bx0 + 14, cy, statusCol, 10, 'left', 500);
  // 简短条（耐久 / 堆叠）
  if (barPct >= 0) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(zx - 68, cy - 2.5, 58, 5, 2.5); ctx.fill(); ctx.fillStyle = barCol; rr(zx - 68, cy - 2.5, Math.max(3, 58 * clamp(barPct, 0, 1)), 5, 2.5); ctx.fill(); }
  text(rightTxt, x + w - 8, cy, V14C.muted, 9.8, 'right', 500);
  if (locked) v13DrawLock(x + 9, y + 9, 5);
}

// ---------------- 物品详情头部「锁定」小按钮（次要描边） ----------------
function v13ItemExtra(x, y, w, h, src, id) {
  if (src !== 'bag' || !ITEMS[id]) return;
  const ref = { t: 'item', k: id }; const locked = v13IsLocked(ref);
  v5Btn('v13_act', 'lock|k:' + id, x + w - 80, y + 10, 68, 30, locked ? '解锁' : '锁定', locked ? 'gold' : 'ghost', false, 12.5);
}

// ---------------- 武器详情（覆盖 v13）：顶部名称 / 稀有度 / 评分；4~6 个核心数值；次要属性折叠；主次按钮 ----------------
function v14Diff(cmpVal, val, higherBetter) {
  if (cmpVal == null || !isFinite(cmpVal) || !isFinite(val)) return null;
  const d = val - cmpVal; if (Math.abs(d) < 0.049) return null;
  const better = higherBetter ? d > 0 : d < 0;
  return { txt: (d > 0 ? '↑' : '↓') + nf1(Math.abs(d)), col: better ? V14C.green : V14C.red };
}
function v14DetailRow(x, w, ry, label, val, diff, opt) {
  opt = opt || {};
  text(label, x + 14, ry, V14C.muted, 11.2, 'left', 500);
  let vx = x + w - 12;
  if (diff) { text(diff.txt, x + w - 12, ry, diff.col, 10.6, 'right', 600); vx = x + w - 12 - (String(diff.txt).length * 6.4 + 8); }
  text(val, vx, ry, opt.col || V14C.hi, opt.size || 13, 'right', 700);
}
function v14MoreToggle(x, w, ty, open, hotId, payload) {
  hot.push({ id: hotId, payload, x: x + 8, y: ty - 9, w: w - 16, h: 18, disabled: false });
  text(open ? '▴ 收起次要属性' : '▾ 更多属性（次要 · 词缀 · 弹药 · 改装）', x + 14, ty, V14C.blue, 9.8, 'left', 600);
}
function v12DrawWeaponDetail(x, y, w, h, id, opt) {
  opt = opt || {}; const sid = typeof id === 'string' && id.startsWith('w:') ? id.slice(2) : id;
  const wd = WEAPONS[sid]; if (!wd) return;
  ctx.fillStyle = V14C.card; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(x + 0.5, y + 0.5, w - 1, h - 1, 12); ctx.stroke();
  const m = v12WeaponStatMap(sid); const cur = S.weaponId === sid; const st = S.weapons[sid] || {};
  const ref = { t: 'w', id: sid }; const locked = v13IsLocked(ref); const more = !!V14UI.wMore[sid];
  const qcol = QUAL_COL[m.lv] || V14C.hi;
  // 头部
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(x + 8, y + 8, w - 16, 64, 9); ctx.fill();
  drawWeaponIcon(sid, x + 44, y + 40, 58);   // v17：修复枪械/近战详情图标只画 0.66px 看不见的问题（与物品/护具详情同尺寸）
  text(wd.name, x + 82, y + 26, qcol, 16, 'left', 700);
  if (locked) v13DrawLock(x + w - 20, y + 20, 6);
  text(`${QUAL[m.lv]} · ${m.melee ? '近战武器' : '远程武器'} · 评分 ${nf1(m.score)}`, x + 82, y + 45, V14C.muted, 10.4, 'left', 500);
  if (cur) { ctx.fillStyle = V14C.amberDim; rr(x + 82, y + 54, 82, 15, 7); ctx.fill(); text('已装备 · 使用中', x + 123, y + 62, V14C.amber, 9.2, 'center', 600); }
  else text(`背包内 · ${m.grids} 格 · ${nf1(m.weight)} kg` + (locked ? ' · 已锁定' : ''), x + 82, y + 62, V14C.muted, 9.6, 'left', 500);
  const cmpId = (!cur && S.weaponId !== 'fists' && WEAPONS[S.weaponId]) ? S.weaponId : null;
  const cm = cmpId ? v12WeaponStatMap(cmpId) : null;
  if (cm) text(`对比 ${WEAPONS[cmpId].name}`, x + w - 14, y + 24, V14C.blue, 9.6, 'right', 500);
  // 核心数值（6 项以内）：伤害 / 攻速 / 射程 / 击退 / 耐久 / 评分
  const bottomRes = opt.actions ? 124 : 26;
  let ry = y + 86; const rowH = 21;
  const rows = [
    ['伤害' + (m.melee ? '（单次）' : '（单发）'), nf1(m.dmg1) + (wd.pellets > 1 ? ` ×${wd.pellets}` : ''), cm ? v14Diff(cm.dmg1, m.dmg1, true) : null],
    ['攻击速度', `${nf1(m.rate)} 次/秒`, cm ? v14Diff(cm.rate, m.rate, true) : null],
    [m.melee ? '近战范围' : '射程', `${nf1(m.range)} m`, cm ? v14Diff(cm.range, m.range, true) : null],
    ['击退', nf1(m.knock), cm ? v14Diff(cm.knock, m.knock, true) : null],
    ['耐久 / 上限', `${nf1(Math.min(m.dur, m.durMax))} / ${nf1(m.durMax)}` + (m.dur <= 0.0001 && m.melee ? '（破损）' : ''), cm ? v14Diff(cm.durMax, m.durMax, true) : null, (m.dur <= 0.0001 && m.melee) ? V14C.red : null],
    ['评分', nf1(m.score), cm ? v14Diff(cm.score, m.score, true) : null]
  ];
  for (const rw of rows) { if (ry > y + h - bottomRes - 22) break; v14DetailRow(x, w, ry, rw[0], rw[1], rw[2], { col: rw[3] }); ry += rowH; }
  // 次要属性：默认折叠成一行摘要；「更多属性」展开
  ry += 2;
  const am = !m.melee ? (ITEMS[wd.ammo] ? ITEMS[wd.ammo].name : wd.ammo) : '';
  if (!more) {
    text(v14Ellipsis(`暴击 ×${nf1(m.crit)} · 噪音 ${nf1(m.noise)}m · 硬直 ${nf1(m.stun)}` + (!m.melee ? ` · ${am} ${st.mag || 0}/${magSize(sid)} · 词缀 ${m.affix}` : ` · 词缀 ${m.affix}`), w - 28, 9.4, 500), x + 14, ry, V14C.faint, 9.4, 'left', 500);
    ry += 15;
  } else {
    const sec = [['暴击倍率', `×${nf1(m.crit)}（${nf1(m.critC * 100)}%）`], ['硬直', nf1(m.stun)], ['噪音半径', `${nf1(m.noise)} m`], ['重量 / 占格', `${nf1(m.weight)} kg / ${m.grids} 格`], ['词缀', m.affix]];
    if (!m.melee) { sec.push(['弹药 / 弹匣', `${am} · ${st.mag || 0} / ${magSize(sid)} 发`]); sec.push(['改装槽', (wd.mods || []).map(mm => `${MODS[mm].name}${st.mods && st.mods[mm] ? '✓' : ''}`).join(' · ') || '无']); }
    const maxSec = Math.max(2, Math.floor((y + h - bottomRes - ry) / 15.2));
    sec.slice(0, maxSec).forEach(rr0 => { text(rr0[0], x + 14, ry, V14C.faint, 9.6, 'left', 500); text(v14Ellipsis(rr0[1], w - 110, 9.6, 500), x + w - 12, ry, V14C.body, 9.6, 'right', 500); ry += 15.2; });
  }
  const togY = Math.max(ry + 4, y + h - (opt.actions ? 172 : 44));
  v14MoreToggle(x, w, togY, more, 'v14_w_more', sid);
  if (opt.actions) {
    const byy = y + h - 118; const bw2 = (w - 30) / 2;
    v5Btn('v7_equip_w', sid, x + 10, byy, w - 20, 38, cur ? '已装备 · 使用中' : '装备', cur ? 'ghost' : 'ok', cur, 14.5);
    const ask = S.dropAsk === 'x:w:' + sid;
    v5Btn('v12_bind', sid, x + 10, byy + 45, bw2, 30, '绑定快捷栏', 'ghost', false, 12);
    v5Btn('v13_act', 'lock|w:' + sid, x + 20 + bw2, byy + 45, bw2, 30, locked ? '解锁' : '锁定', locked ? 'gold' : 'ghost', false, 12);
    v5Btn('v13_act', 'drop|w:' + sid, x + 10, byy + 81, bw2, 30, ask ? '确认丢弃？' : (cur ? '卸下并丢弃' : '丢弃'), ask ? 'red' : 'danger', false, 12);
    v5Btn('v13_act', 'salv|w:' + sid, x + 20 + bw2, byy + 81, bw2, 30, '分解', 'danger', !v13CanDrop(ref, true), 12);
  }
}
function v12DrawArmorDetail(x, y, w, h, key, opt) {
  opt = opt || {};
  ctx.fillStyle = V14C.card; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(x + 0.5, y + 0.5, w - 1, h - 1, 12); ctx.stroke();
  const bag = v7ArmorBag(); let inst = null, slot = null, eq = false, idx = -1;
  if (String(key).startsWith('a:eq:')) { slot = String(key).slice(5); inst = S.gear[slot]; eq = true; }
  else if (String(key).startsWith('a:')) { idx = Number(String(key).slice(2)); inst = bag[idx]; }
  if (!inst || !ARMOR_DEFS[inst.def]) { text('选中护具查看详情', x + w / 2, y + 44, V14C.muted, 12, 'center', 500); return; }
  const d = ARMOR_DEFS[inst.def]; const af = inst.affix && AFFIXES[inst.affix] ? AFFIXES[inst.affix].name + '（' + AFFIXES[inst.affix].desc + '）' : '无';
  const eqCur = S.gear[d.slot]; const mx = durMaxOf(inst); const rkey = eq ? 'a:eq:' + d.slot : 'a:' + idx;
  const ref = eq ? { t: 'a', eq: true, slot: d.slot, inst } : { t: 'a', idx, key: 'a:' + idx, inst }; const locked = v13IsLocked(ref); const more = !!V14UI.aMore[rkey];
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(x + 8, y + 8, w - 16, 64, 9); ctx.fill();
  drawGearIcon(inst.def, x + 42, y + 40, 46);
  text(d.name, x + 80, y + 26, RARITY_COL[d.rarity] || V14C.hi, 15.5, 'left', 700);
  if (locked) v13DrawLock(x + w - 20, y + 20, 6);
  text(`${d.rarity} · ${SLOT_NAMES[d.slot]} · 评分 ${nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0))}`, x + 80, y + 45, V14C.muted, 10.4, 'left', 500);
  if (eq) { ctx.fillStyle = V14C.amberDim; rr(x + 80, y + 54, 82, 15, 7); ctx.fill(); text('已装备 · 使用中', x + 121, y + 62, V14C.amber, 9.2, 'center', 600); }
  else text(`背包备用 · ${v12ArmorGrids(inst)} 格 · ${nf1(v12ArmorWeight(inst))} kg` + (locked ? ' · 已锁定' : ''), x + 80, y + 62, V14C.muted, 9.6, 'left', 500);
  const cmp = eqCur && eqCur !== inst ? ARMOR_DEFS[eqCur.def] : null;
  if (cmp) text(`对比 ${cmp.name}`, x + w - 14, y + 24, V14C.blue, 9.6, 'right', 500);
  const rows = [
    ['护甲', nf1(d.armor), cmp ? v14Diff(cmp.armor, d.armor, true) : null],
    ['防咬', `${nf1(d.bite)}%`, cmp ? v14Diff(cmp.bite, d.bite, true) : null],
    ['耐久 / 上限', `${nf1(Math.min(inst.dur, mx))} / ${nf1(mx)}`, cmp ? v14Diff(durMaxOf(eqCur), mx, true) : null],
    ['评分', nf1(d.score + (inst.affix && !d.fixedAffix ? 4 : 0)), cmp ? v14Diff(cmp.score, d.score, true) : null]
  ];
  if (d.cap) rows.push(['背包容量', `+${d.cap} 格`, cmp && cmp.cap ? v14Diff(cmp.cap, d.cap, true) : null]);
  const bottomRes = 124; let ry = y + 86; const rowH = 21;
  for (const rw of rows) { if (ry > y + h - bottomRes - 22) break; v14DetailRow(x, w, ry, rw[0], rw[1], rw[2], {}); ry += rowH; }
  ry += 2;
  if (!more) { text(v14Ellipsis(`重量 ${nf1(v12ArmorWeight(inst))} kg · ${v12ArmorGrids(inst)} 格 · 稀有度 ${d.rarity} · 词缀 ${af}`, w - 28, 9.4, 500), x + 14, ry, V14C.faint, 9.4, 'left', 500); ry += 15; }
  else { const sec = [['重量 / 占格', `${nf1(v12ArmorWeight(inst))} kg / ${v12ArmorGrids(inst)} 格`], ['稀有度', d.rarity], ['词缀', af]]; sec.forEach(rr0 => { text(rr0[0], x + 14, ry, V14C.faint, 9.6, 'left', 500); text(v14Ellipsis(rr0[1], w - 110, 9.6, 500), x + w - 12, ry, V14C.body, 9.6, 'right', 500); ry += 15.2; }); }
  v14MoreToggle(x, w, Math.max(ry + 4, y + h - 172), more, 'v14_a_more', rkey);
  const byy = y + h - 118; const bw2 = (w - 30) / 2;
  if (eq) v5Btn('v7_unequip_a', d.slot, x + 10, byy, w - 20, 38, '卸下（回到背包，仍占格计重）', 'ghost', false, 12.5);
  else v5Btn('v7_equip_a', String(idx), x + 10, byy, w - 20, 38, '换上', 'ok', false, 14.5);
  const ask = S.dropAsk === 'x:' + v13RefKey(ref);
  v5Btn('v13_act', 'lock|' + rkey, x + 10, byy + 45, bw2, 30, locked ? '解锁' : '锁定', locked ? 'gold' : 'ghost', false, 12);
  text(v14Ellipsis(`耐久 ${nf1(inst.dur)}/${nf1(mx)}`, bw2, 11.5, 600), x + 20 + bw2 + bw2 / 2, byy + 63, (inst.dur / mx) > 0.35 ? V14C.body : V14C.red, 11.5, 'center', 600);
  v5Btn('v13_act', 'drop|' + rkey, x + 10, byy + 81, bw2, 30, ask ? '确认丢弃？' : (eq ? '卸下并丢弃' : '丢弃'), ask ? 'red' : 'danger', false, 12);
  v5Btn('v13_act', 'salv|' + rkey, x + 20 + bw2, byy + 81, bw2, 30, '分解', 'danger', !v13CanDrop(ref, true), 12);
}

// ---------------- 普通物品详情（覆盖 p16b v7ItemDetail）：降噪 + 主次按钮 + 弱化危险区 ----------------
function v7ItemDetail(x, y, w, h, src, hasStash) {
  const sid = S.invSel;
  if (typeof sid === 'string' && sid.startsWith('w:')) { v12DrawWeaponDetail(x, y, w, h, sid, { src: 'bag', actions: true }); return; }
  if (typeof sid === 'string' && sid.startsWith('a:')) { v12DrawArmorDetail(x, y, w, h, sid); return; }
  ctx.fillStyle = V14C.card; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = V14C.line; ctx.lineWidth = 1; rr(x + 0.5, y + 0.5, w - 1, h - 1, 12); ctx.stroke();
  const info = v7SelInfo();
  if (!info) {
    text('选中左侧物品查看详情', x + w / 2, y + 42, V14C.muted, 12.5, 'center', 500);
    text('左键选中 · 右键快捷菜单 · 武器 / 护具同样占格计重', x + w / 2, y + 62, V14C.faint, 10, 'center', 500);
    return;
  }
  const { id, it, cat, have } = info;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(x + 8, y + 8, w - 16, 66, 9); ctx.fill();
  drawItemIcon(id, x + 44, y + 41, 44);
  text(v14Ellipsis(it.name, w - 162, 16, 700), x + 78, y + 27, V14C.hi, 16, 'left', 700);
  text(`${cat} · ${nf1(it.weight || 0)} kg / 个 · ${Math.ceil(have / (STACK[id] || 1))} 格`, x + 78, y + 46, V14C.muted, 10.2, 'left', 500);
  text(`拥有 ×${have}`, x + 78, y + 62, V14C.amber, 10.6, 'left', 600);
  const lines = wrapLines(it.desc || '', w - 34, 11.5, 500);
  let ty = y + 92; lines.slice(0, 3).forEach(ln => { text(v14Ellipsis(ln, w - 30, 11.5, 500), x + 16, ty, V14C.body, 11.5, 'left', 500); ty += 16; });
  const kind = it.kind; let tip = '', tipCol = V14C.muted;
  if (kind === 'food') { tip = `可食用：恢复饱腹（当前 ${Math.floor(S.hunger)}%）` + ((typeof v14FoodShared === 'function' && v14FoodShared() && src === 'bag' && (S.stash[id] || 0) > 0) ? ` · 储物箱另有 ×${S.stash[id]} 可共用` : ''); tipCol = V14C.green; }
  else if (kind === 'med') { tip = '可使用：短时引导，受击打断不消耗'; tipCol = V14C.green; }
  else if (id === 'book') { tip = `可阅读：经验 +${30 + S.attrs.int * 3} · 休息 +6`; tipCol = V14C.green; }
  else if (/^ammo|^bolt$/.test(id)) tip = '不可直接使用 · 用于装填 / 制作弹药盒';
  else if (kind === 'mat') tip = '不可直接使用 · 用于制作 / 维修 / 设施升级';
  else if (kind === 'tool') tip = '不可直接使用 · 开锁时自动选用';
  else if (kind === 'bp') tip = '不可直接使用 · 制作对应护具时自动解锁';
  else if (kind === 'quest') tip = '任务物品 · 不可丢弃';
  text(v14Ellipsis(tip, w - 30, 10.2, 500), x + 16, ty + 2, tipCol, 10.2, 'left', 500);
  // 底部按钮：主按钮实心 / 次要描边 / 弱化危险区
  let by = y + h - 6; const bh = 40, gap = 8, bh2 = 32;
  by -= bh;
  const usable = kind === 'food' || kind === 'med' || id === 'book';
  v5Btn('v7_use', null, x + 12, by, w - 24, bh, kind === 'food' ? '进食 / 使用 [F]' : kind === 'med' ? '使用 [F]' : id === 'book' ? '阅读 [F]' : '不可直接使用 [F]', usable ? 'ok' : 'ghost', !usable, 14);
  by -= bh2 + gap;
  const _atStash = (typeof v15AtStash === 'function') ? v15AtStash() : S.sceneId === 'safehouse';
  const ask = S.dropAsk === (src + '|' + id);
  if (hasStash && (src === 'stash' || _atStash)) {
    const bw3 = Math.floor((w - 24 - 6) / 2);
    if (src === 'stash') { v5Btn('v7_tr', id + '|1|out', x + 12, by, bw3, bh2, '取出 1', 'ghost', false, 12.5); v5Btn('v7_tr', id + '|all|out', x + 12 + bw3 + 6, by, bw3, bh2, '全部取出', 'ghost', false, 12.5); }
    else { v5Btn('v7_tr', id + '|1|in', x + 12, by, bw3, bh2, '存入 1', 'ghost', false, 12.5); v5Btn('v7_tr', id + '|all|in', x + 12 + bw3 + 6, by, bw3, bh2, '全部存入', 'ghost', false, 12.5); }
    by -= bh2 + gap;
  } else if (hasStash && !_atStash && src === 'bag') text('需回安全屋储物箱才能存入', x + w / 2, by + 12, V14C.faint, 9.6, 'center', 500);
  // 危险区：丢弃（弱化）/ 拆分 / 绑定
  const hasQueue = hasStash && (src === 'stash' || _atStash);
  const bwD = hasQueue ? Math.floor((w - 24 - 6 - 6) / 3) : Math.floor((w - 24 - 6) / 2);
  let qx = x + 12;
  v5Btn('v7_drop', null, qx, by, bwD, bh2, ask ? '确认丢弃？[G]' : '丢弃 [G]', ask ? 'red' : 'danger', false, 12.5); qx += bwD + 6;
  v5Btn('v7_split', null, qx, by, bwD, bh2, hasStash ? (src === 'stash' ? '存/取一半 [⇧]' : '存一半 [⇧]') : '拆分 [⇧]', 'ghost', have < 2, 12); qx += bwD + 6;
  if (hasQueue) v5Btn('v9_bind', null, qx, by, bwD, bh2, '快捷栏', 'ghost', false, 12);
  else v5Btn('v9_bind', null, x + 12 + bwD + 6, by, (w - 24 - 6) / 2, bh2, '绑定快捷栏', 'ghost', false, 12);
  if (typeof v13ItemExtra === 'function') v13ItemExtra(x, y, w, h, src, id);
}