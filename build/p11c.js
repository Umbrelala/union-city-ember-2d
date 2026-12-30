// =====================================================================================
//  v7 增量层（p11c）：UI 精简 —— 5 主分组（整备 / 角色 / 工坊 / 生存 / 情报）+ 子标签
//  「数值表」收进右上角 ⚙ 折叠入口；主面板宽度自适应；新增 背包 / 装备护具 / 阅读 / 无线电 面板
// =====================================================================================
const V7_GROUPS = [
  { id: 'gear', name: '整备', icon: '▣', sub: '仓库 · 背包 · 装备护具', tabs: [{ id: 'stash', name: '仓库' }, { id: 'inv', name: '背包' }, { id: 'equip', name: '装备护具' }] },
  { id: 'char', name: '角色', icon: '◆', sub: '属性技能 · 天赋 · 阅读', tabs: [{ id: 'desk', name: '属性技能' }, { id: 'talent', name: '天赋' }, { id: 'read', name: '阅读' }] },
  { id: 'work', name: '工坊', icon: '⚒', sub: '制作 · 维修 · 改装 · 设施', tabs: [{ id: 'craft', name: '制作' }, { id: 'repair', name: '维修' }, { id: 'mod', name: '改装' }, { id: 'fac', name: '设施' }] },
  { id: 'life', name: '生存', icon: '☾', sub: '睡眠 · 存档', tabs: [{ id: 'bed', name: '睡眠' }, { id: 'save', name: '存档' }] },
  { id: 'intel', name: '情报', icon: '✦', sub: '任务板 · 街区地图 · 无线电', tabs: [{ id: 'board', name: '任务板' }, { id: 'map', name: '街区地图' }, { id: 'radio', name: '无线电' }] }
];
const V7_PANEL_TITLES = {
  stash: '仓库 · 储物箱', inv: '背包', equip: '装备护具', desk: '属性与技能', talent: '天赋树', read: '阅读 · 幸存者笔记',
  craft: '制作台', repair: '维修台', mod: '武器改装', fac: '设施升级', bed: '睡觉 · 休整', save: '存档 / 读档',
  board: '任务板', map: '街区地图', radio: '无线电 · 档案回放', help: '数值表 · 调试', char: '人物总览', shop: '流动商人', enc: '遭遇', raid: '尸潮'
};
function v7GroupOf(panel) {
  for (const g of V7_GROUPS) if (g.tabs.some(t => t.id === panel)) return g.id;
  return panel === 'char' ? 'char' : panel === 'help' ? 'gear' : null;
}
function v7PanelBox(full) {
  if (full) return { px: 110, py: 36, pw: 1060, ph: 648 };
  const pw = clamp(W - 150, 900, 1120), ph = clamp(H - 44, 560, 670);
  return { px: Math.round((W - pw) / 2), py: Math.round((H - ph) / 2), pw, ph };
}
// 设置/数值表 折叠入口开关
function v7ToggleHelp() { S.panel = S.panel === 'help' ? 'inv' : 'help'; Sfx.click(); }

// 覆盖旧 drawPanel：统一外框 + 5 主分组条 + 子标签条
function drawPanel() {
  if (typeof v8PrePanel === 'function') v8PrePanel();   // v8：重置悬停行
  const full = S.panel === 'map' || S.panel === 'raid' || S.panel === 'enc' || S.panel === 'shop';
  const { px, py, pw, ph } = v7PanelBox(full);
  ctx.fillStyle = 'rgba(2,5,8,0.64)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(13,19,25,0.975)'; rr(px, py, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,210,0.22)'; ctx.lineWidth = 2; rr(px, py, pw, ph, 16); ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,160,0.06)'; rr(px + 2, py + 2, pw - 4, 42, 14); ctx.fill();
  const title = V7_PANEL_TITLES[S.panel] || '';
  text(title, px + 26, py + 27, '#ffe2b0', 19, 'left', 800);
  if (S.panel !== 'enc') uiButton('panel_close', null, px + pw - 104, py + 9, 86, 28, S.panel === 'map' ? '返回 Esc' : S.panel === 'raid' ? '继续' : '关闭 Esc', { fs: 12, col: 'rgba(50,66,80,0.9)' });
  if (!full) uiButton('v7_help', null, px + pw - 178, py + 9, 68, 28, S.panel === 'help' ? '⚙ 返回' : '⚙ 数值', { fs: 12, col: S.panel === 'help' ? 'rgba(190,152,66,0.95)' : 'rgba(46,60,74,0.9)' });
  let top = py + 54;
  const grp = v7GroupOf(S.panel);
  if (!full && S.panel !== 'help' && grp && S.panel !== 'char') { S.v7Tab = S.v7Tab || {}; S.v7Tab[grp] = S.panel; }
  if (!full && S.panel !== 'help') {
    const gw = 108, gh = 32;
    V7_GROUPS.forEach((g, i) => {
      const active = grp === g.id;
      uiButton('v7grp', g.id, px + 22 + i * (gw + 6), top, gw, gh, `${g.icon} ${g.name}`, { active, fs: 14.5, col: active ? undefined : 'rgba(40,55,68,0.92)' });
    });
    const gd = V7_GROUPS.find(g => g.id === grp);
    text(gd ? gd.sub : '', px + pw - 24, top + 20, '#7f93a4', 12, 'right', 600);
    top += gh + 8;
    if (gd) {
      let tx = px + 22;
      for (const t of gd.tabs) {
        const tw = Math.max(86, 30 + t.name.length * 17);
        uiButton('safetab', t.id, tx, top, tw, 28, t.name, { active: S.panel === t.id, fs: 13.5, col: S.panel === t.id ? undefined : 'rgba(48,64,78,0.88)' });
        tx += tw + 6;
      }
      text(`背包 ${bagUsed()}/${bagCap()} 格 · ${nf1(bagWeight())}/${nf1(carryCap())} kg · 储物 ${stashUsed()}/${stashCap()} 格` + ((typeof V15 !== 'undefined' && V15.poolOn) ? ' · 材料池：背包+储物箱共享' : ''), px + pw - 24, top + 19, (typeof V15 !== 'undefined' && V15.poolOn) ? '#9fd8b0' : '#8fa0ac', 11.5, 'right', 600);
    }
    top += 36;
  }
  const bx = px + 22, by = top, bw = pw - 44, bh = py + ph - 12 - by;
  switch (S.panel) {
    case 'stash': drawV7StashPanel(bx, by, bw, bh); break;
    case 'inv': drawV7InvPanel(bx, by, bw, bh); break;
    case 'equip': drawV7EquipPanel(bx, by, bw, bh); break;
    case 'read': drawV7ReadPanel(bx, by, bw, bh); break;
    case 'radio': drawV7RadioPanel(bx, by, bw, bh); break;
    case 'desk': drawDeskPanel(bx, by, bw, bh); break;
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
  if (typeof v8PostPanel === 'function') v8PostPanel();   // v8：物品悬浮签 + 右键菜单
}

// ---------- 通用：物品行（图标 + 名称 + 数量 + 重量） ----------
function v7ItemRow(src, k, x, y, w, h) {
  const it = ITEMS[k]; if (!it) return;
  const n = src === 'stash' ? (S.stash[k] || 0) : (S.bag[k] || 0); if (n <= 0) return;
  const sel = S.invSel === k && S.invSrc === src;
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  if (hov) V8_HOV = { src, k, x, y, w, h };   // v8：记录悬停行 → 面板外层绘制「描述+功能」浮签
  ctx.fillStyle = sel ? 'rgba(210,164,70,0.22)' : hov ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)'; rr(x, y, w, h, 7); ctx.fill();
  if (sel) { ctx.strokeStyle = 'rgba(255,214,120,0.85)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 7); ctx.stroke(); }
  hot.push({ id: 'v7_sel', payload: src + '|' + k, x, y, w, h, disabled: false });
  drawItemIcon(k, x + 20, y + h / 2, 30);
  text(it.name, x + 42, y + h / 2 + 1, sel ? '#fff2d0' : '#e2eaf0', 13.5, 'left', 700);
  text(v7ItemCat(k), x + w - 96, y + h / 2 + 1, '#7f93a4', 10.5, 'right', 600);
  text(`×${n}`, x + w - 46, y + h / 2 + 1, n > 0 ? '#ffd66a' : '#7a868e', 13.5, 'right', 800);
  text(`${nf1((it.weight || 0) * n)}kg`, x + w - 8, y + h / 2 + 1, '#8fa0ac', 10.5, 'right', 600);
}

// ---------- 通用：物品详情 + 操作按钮栏（放在右侧固定宽度列） ----------
// opts: { src:'bag'|'stash', hasStash, x, y, w, h }
function v7ItemDetail(x, y, w, h, src, hasStash) {
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(x, y, w, h, 10); ctx.fill();
  const info = v7SelInfo();
  if (!info) {
    text('选中左侧物品查看详情', x + w / 2, y + 44, '#7f93a4', 13.5, 'center', 700);
    text('点击列表中的物品 → 查看图标 / 分类 / 重量 / 描述', x + w / 2, y + 68, '#62727f', 11.5, 'center', 600);
    return;
  }
  const { id, it, cat, have } = info;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 12, y + 12, w - 24, 74, 9); ctx.fill();
  drawItemIcon(id, x + 50, y + 49, 52);
  text(it.name, x + 92, y + 34, '#fff2d8', 17, 'left', 800);
  text(`${cat} · ${nf1(it.weight || 0)} kg / 个`, x + 92, y + 56, '#9fb4c2', 12, 'left', 600);
  text(`拥有 ×${have} · 总重 ${nf1((it.weight || 0) * have)} kg`, x + 92, y + 73, '#ffd66a', 12, 'left', 700);
  const lines = wrapLines(it.desc || '', w - 34, 12.5, 600);
  lines.slice(0, 4).forEach((ln, i) => text(ln, x + 16, y + 106 + i * 17, '#b8c4ce', 12.5, 'left', 600));
  // 状态说明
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
  // ---- 操作按钮 ----
  let by = y + h - 4;
  const bh = 34, gap = 6;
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
}

// ---------- 背包面板（整备 → 背包） ----------
function drawV7InvPanel(bx, by, bw, bh) {
  const dw = 300; const lw = bw - dw - 10;
  // 分类 chips
  const cat = S.invCat || 'all';
  let cx0 = bx; const cdef = V7_CATS.find(c => c.id === cat) || V7_CATS[0];
  for (const c of V7_CATS) {
    const cw = Math.max(58, 30 + c.name.length * 13);
    uiButton('v7cat', c.id, cx0, by, cw, 26, c.name, { active: cat === c.id, fs: 12, col: cat === c.id ? undefined : 'rgba(42,56,70,0.88)' });
    cx0 += cw + 5;
  }
  v5Btn('v7_tidy', 'bag', bx + lw - 84, by, 84, 26, '整理背包', 'blue', false, 12);
  // 列表
  const keys = Object.keys(S.bag).filter(k => (S.bag[k] || 0) > 0 && ITEMS[k] && cdef.match(k));
  keys.sort((a, b) => (ITEM_ORDER.indexOf(a) + 1 || 99) - (ITEM_ORDER.indexOf(b) + 1 || 99));
  const ly = by + 34; const rows = Math.floor((bh - 44) / 35); const show = keys.slice(0, rows);
  ctx.fillStyle = 'rgba(255,255,255,0.025)'; rr(bx, ly, lw, bh - 42, 10); ctx.fill();
  if (!keys.length) text('（这一类里没有物品）', bx + lw / 2, ly + 40, '#6f8090', 13.5, 'center', 600);
  show.forEach((k, i) => v7ItemRow('bag', k, bx + 8, ly + 6 + i * 35, lw - 16, 32));
  if (keys.length > rows) text(`… 还有 ${keys.length - rows} 种（按分类筛选查看）`, bx + lw / 2, ly + bh - 56, '#7f93a4', 12, 'center', 600);
  text(`负重 ${nf1(bagWeight())} / ${nf1(carryCap())} kg · 占格 ${bagUsed()} / ${bagCap()}`, bx + 8, by + bh - 2, '#8fa0ac', 11.5, 'left', 600);
  text('快捷键：F 使用 · G 丢弃 · ⇧ 拆分 · C 总览', bx + lw - 8, by + bh - 2, '#6f8090', 11.5, 'right', 600);
  bar(bx + 8, by + bh - 30, lw - 16, 7, bagWeight() / Math.max(1, carryCap()), bagWeight() / Math.max(1, carryCap()) > 0.85 ? '#ff9a5a' : '#7fc8a8');
  // 详情
  v7ItemDetail(bx + lw + 10, by, dw, bh, 'bag', S.sceneId === 'safehouse');
}

// ---------- 仓库面板（整备 → 仓库）：左储物箱 / 中背包 / 右详情 ----------
function drawV7StashPanel(bx, by, bw, bh) {
  const dw = 286; const colGap = 10; const cw = Math.floor((bw - dw - colGap * 2) / 2);
  const lx = bx, mxx = bx + cw + colGap, dx = bx + bw - dw;
  // 分类 chips（同时过滤两侧）
  const cat = S.safeCat || 'all'; const cdef = V7_CATS.find(c => c.id === cat) || V7_CATS[0];
  let cx0 = bx;
  for (const c of V7_CATS) { const w2 = Math.max(56, 28 + c.name.length * 12); uiButton('v7cat', c.id, cx0, by, w2, 26, c.name, { active: cat === c.id, fs: 11.5, col: cat === c.id ? undefined : 'rgba(42,56,70,0.88)' }); cx0 += w2 + 4; }
  v5Btn('v7_tidy', 'stash', dx - 4, by, 82, 26, '整理储物箱', 'blue', false, 11.5);
  const ly = by + 34, lh = bh - 60;
  // 左：储物箱
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(lx, ly, cw, lh, 10); ctx.fill();
  text(`储物箱  ${stashUsed()}/${stashCap()} 格`, lx + 12, ly + 18, '#ffe2b0', 14, 'left', 800);
  text('点击选中 · 右侧取出', lx + cw - 10, ly + 18, '#6f8090', 11, 'right', 600);
  const sk = Object.keys(S.stash).filter(k => (S.stash[k] || 0) > 0 && ITEMS[k] && cdef.match(k));
  sk.sort((a, b) => (ITEM_ORDER.indexOf(a) + 1 || 99) - (ITEM_ORDER.indexOf(b) + 1 || 99));
  const rows = Math.floor((lh - 34) / 35); const sshow = sk.slice(0, rows);
  if (!sk.length) text('储物箱空着 —— 把暂时用不上的物资存进来', lx + cw / 2, ly + 60, '#6f8090', 12.5, 'center', 600);
  sshow.forEach((k, i) => v7ItemRow('stash', k, lx + 6, ly + 30 + i * 35, cw - 12, 32));
  if (sk.length > rows) text(`… 还有 ${sk.length - rows} 种`, lx + cw / 2, ly + lh - 8, '#7f93a4', 11.5, 'center', 600);
  // 中：背包
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(mxx, ly, cw, lh, 10); ctx.fill();
  text(`背包  ${bagUsed()}/${bagCap()} 格 · ${nf1(bagWeight())}/${nf1(carryCap())} kg`, mxx + 12, ly + 18, '#ffe2b0', 14, 'left', 800);
  text('点击选中 · 右侧存入', mxx + cw - 10, ly + 18, '#6f8090', 11, 'right', 600);
  const bk = Object.keys(S.bag).filter(k => (S.bag[k] || 0) > 0 && ITEMS[k] && cdef.match(k));
  bk.sort((a, b) => (ITEM_ORDER.indexOf(a) + 1 || 99) - (ITEM_ORDER.indexOf(b) + 1 || 99));
  const bshow = bk.slice(0, rows);
  if (!bk.length) text('背包里没有可操作的物品', mxx + cw / 2, ly + 60, '#6f8090', 12.5, 'center', 600);
  bshow.forEach((k, i) => v7ItemRow('bag', k, mxx + 6, ly + 30 + i * 35, cw - 12, 32));
  if (bk.length > rows) text(`… 还有 ${bk.length - rows} 种`, mxx + cw / 2, ly + lh - 8, '#7f93a4', 11.5, 'center', 600);
  // 底：重量条 + 提示
  bar(lx, by + bh - 18, cw, 7, stashUsed() / Math.max(1, stashCap()), '#d0a850');
  bar(mxx, by + bh - 18, cw, 7, bagWeight() / Math.max(1, carryCap()), bagWeight() / Math.max(1, carryCap()) > 0.85 ? '#ff9a5a' : '#7fc8a8');
  text('仓库里也能直接使用食物/医疗品（F）· 装备替换请到「装备护具」页', bx + 4, by + bh + 14, '#6f8090', 11.5, 'left', 600);
  // 右：详情
  v7ItemDetail(dx, by, dw, bh, (S.invSrc === 'stash' ? 'stash' : 'bag'), true);
}

// ---------- 装备护具面板（整备 → 装备护具） ----------
function drawV7EquipPanel(bx, by, bw, bh) {
  const colW = Math.floor((bw - 20) / 2); const lx = bx, rx = bx + colW + 20;
  // 左：武器
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(lx, by, colW, bh, 10); ctx.fill();
  text('武器（等级 · 词缀 · 评分 · 耐久）', lx + 12, by + 20, '#ffe2b0', 15, 'left', 800);
  const owned = (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS).filter(id => S.weapons[id] && S.weapons[id].owned);
  const curId = S.weaponId;
  let y = by + 32; const rowH = 46;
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
    else v5Btn('v7_equip_w', id, lx + colW - 92, y + 8, 76, 26, '装备', 'ok', st.dur <= 0, 12);
    y += rowH;
  });
  if (!owned.length) text('没有武器', lx + 16, y + 18, '#6f8090', 13, 'left', 600);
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
  // 备用护具
  ry += 6; text(`备用护具（换下的/次优的护具，不会消失）${v7ArmorBag().length}`, rx + 12, ry + 12, '#ffe2b0', 13.5, 'left', 800);
  ry += 22; const bag = v7ArmorBag(); const maxRows = Math.floor((by + bh - ry - 8) / 38);
  if (!bag.length) text('（空）换下来的护具会收进这里，可随时换回复用', rx + 14, ry + 16, '#6f8090', 12, 'left', 600);
  bag.slice(-maxRows).forEach((inst, i) => {
    const idx = bag.length - Math.min(maxRows, bag.length) + i; const d = ARMOR_DEFS[inst.def]; if (!d) return;
    const yy = ry + i * 38;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx + 8, yy, colW - 16, 34, 7); ctx.fill();
    drawGearIcon(inst.def, rx + 28, yy + 17, 28);
    const af = affixOf(inst);
    text(`${d.name}${af ? `[${AFFIXES[af].name}]` : ''} · ${SLOT_NAMES[d.slot]} · 耐久 ${nf1(inst.dur)}/${durMaxOf(inst)}`, rx + 50, yy + 18, '#d8e2ea', 11.5, 'left', 700);
    v5Btn('v7_equip_a', idx, rx + colW - 72, yy + 4, 58, 26, '换上', 'ok', false, 12);
  });
  text('提示：C 键 = 人物总览（属性/技能 + 装备 + 背包）', lx + 12, by + bh - 10, '#6f8090', 11.5, 'left', 600);
}

// ---------- 阅读面板（角色 → 阅读） ----------
function drawV7ReadPanel(bx, by, bw, bh) {
  const notes = S.bag.book || 0, stNotes = S.stash.book || 0;
  const xp = 30 + S.attrs.int * 3;
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bx, by, bw, bh, 10); ctx.fill();
  drawItemIcon('book', bx + 74, by + 84, 84);
  text('幸存者笔记', bx + 140, by + 60, '#ffe2b0', 24, 'left', 800);
  text('泛黄的笔记里记着别人的求生经验：读一页，少走一段弯路。', bx + 140, by + 88, '#a8b6c2', 13.5, 'left', 600);
  text(`背包里有 ${notes} 本 · 储物箱还有 ${stNotes} 本`, bx + 140, by + 114, '#ffd66a', 13.5, 'left', 700);
  // 三条效果卡
  const cards = [
    ['经验', `+${xp}`, '每本（受智力加成）', '#9fe8a0'],
    ['休息', '+6', '静下心读一会儿，缓解疲劳', '#9fd8ff'],
    ['时间', '2 分钟', '消耗游戏内时间，尸群仍在游荡', '#ffd66a']
  ];
  cards.forEach((c, i) => {
    const cx = bx + 40 + i * ((bw - 80) / 3), cw = (bw - 80) / 3 - 14, cy = by + 148;
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(cx, cy, cw, 74, 10); ctx.fill();
    text(c[0], cx + 14, cy + 20, '#8fa0ac', 12.5, 'left', 700);
    text(c[1], cx + 14, cy + 46, c[3], 24, 'left', 800);
    text(c[2], cx + 14, cy + 64, '#8fa0ac', 11, 'left', 600);
  });
  v5Btn('readbook', null, bx + (bw - 320) / 2, by + 250, 320, 46, notes + stNotes > 0 ? `阅读一本幸存者笔记（经验 +${xp}）` : '没有可阅读的笔记', 'ok', notes + stNotes <= 0, 15);
  text('也可以在某件物品详情里按 F 直接阅读；阅读会消耗 1 本笔记', bx + bw / 2, by + 318, '#6f8090', 12, 'center', 600);
}

// ---------- 无线电台（情报 → 无线电） ----------
function drawV7RadioPanel(bx, by, bw, bh) {
  const lw = Math.floor(bw * 0.56); const rx = bx + lw + 12, rw = bw - lw - 12;
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(bx, by, lw, bh, 10); ctx.fill();
  text(`无线电 · 剧情档案 ${S.stories.length}/${STORIES.length}`, bx + 14, by + 20, '#9fd8ff', 15.5, 'left', 800);
  let sy = by + 32;
  STORIES.forEach((st) => {
    const un = hasStory(st.id); const sh = 52;
    ctx.fillStyle = un ? 'rgba(90,150,200,0.14)' : 'rgba(255,255,255,0.03)'; rr(bx + 8, sy, lw - 16, sh - 4, 8); ctx.fill();
    if (un) {
      text(`《${st.title}》`, bx + 18, sy + 15, '#e8eef2', 14.5, 'left', 800);
      text(`${st.speaker} · ${st.freq}`, bx + 18, sy + 35, '#8fb0c8', 11.5, 'left', 600);
      uiButton('play_story', st.id, bx + lw - 88, sy + 8, 68, 30, '重播', { fs: 12.5, col: 'rgba(70,120,160,0.92)' });
    } else {
      text(`《？？？》未解锁 · 条件：${(typeof STORY_UNLOCK_HINT !== 'undefined' && STORY_UNLOCK_HINT[st.unlock]) || st.unlock || '继续探索'}`, bx + 18, sy + 25, '#6f8090', 12, 'left', 600);
    }
    sy += sh;
  });
  ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(rx, by, rw, bh, 10); ctx.fill();
  text(`📻 ${S.flags.radioFixed ? '已修复 · 加密频道在线' : '未修复（在任务板用材料修复）'}`, rx + 14, by + 20, S.flags.radioFixed ? '#7fd8a0' : '#ffb08a', 14, 'left', 800);
  const brief = (typeof radioBriefing === 'function') ? radioBriefing() : '';
  const bl = wrapLines(brief, rw - 28, 12.5, 600);
  bl.slice(0, Math.floor((bh - 120) / 17)).forEach((ln, i) => text(ln, rx + 14, by + 48 + i * 17, '#b8c4ce', 12.5, 'left', 600));
  uiButton('radio', null, rx + 14, by + bh - 50, rw - 28, 38, S.radioUsed ? '今日已收听频道简报' : '收听频道简报（经验 +15）', { disabled: S.radioUsed, fs: 13, col: 'rgba(70,120,160,0.92)' });
}

// ---------- 覆盖全局按键：面板内 F/G/⇧/E 物品快捷键 + 分组内 C/T 切换 ----------
function handleGlobalKeys() {
  if (typeof v8PreKeys === 'function' && v8PreKeys()) return;   // v8：Esc 先关右键菜单 / 路障确认卡片
  if (S.phase === 'title') {
    if (justPressed.has('Enter') && S.attrLeft === 0 && S.cls) startNewRun();
    for (let i = 1; i <= 5; i++) if (justPressed.has('Digit' + i) && S.attrLeft > 0) onAction('attr_title', ATTRS[i - 1].id);
    if (justPressed.has('KeyQ')) { const i = CLASSES.findIndex(c => c.id === S.cls); S.cls = CLASSES[(i + 1) % CLASSES.length].id; Sfx.click(); }
    if (justPressed.has('ArrowLeft') || justPressed.has('ArrowRight')) { const i = CLASSES.findIndex(c => c.id === S.cls); S.cls = CLASSES[(i + (justPressed.has('ArrowRight') ? 1 : CLASSES.length - 1)) % CLASSES.length].id; Sfx.click(); }
    return;
  }
  if (S.panel) {
    if (justPressed.has('Escape')) { if (S.panel === 'enc') return; if (S.panel === 'raid') S.lastRaid = null; S.panel = null; mouse.down = false; S.dropAsk = null; Sfx.click(); return; }
    if (justPressed.has('KeyT') && DLG) advanceDialog();
    if (S.panel === 'inv' || S.panel === 'stash' || S.panel === 'char') {
      if (justPressed.has('KeyC') && S.panel === 'char') { S.panel = null; mouse.down = false; Sfx.click(); return; }
      if (justPressed.has('KeyF')) v7UseSel();
      if (justPressed.has('KeyG')) v7DropSel();
      if (justPressed.has('KeyE') || justPressed.has('KeyR')) v7EquipSel();
      if (justPressed.has('ShiftLeft') || justPressed.has('ShiftRight')) v7SplitSel();
      if (justPressed.has('KeyB')) { S.panel = 'talent'; Sfx.click(); return; }
    } else if (S.panel === 'talent') {
      if (justPressed.has('KeyT')) { S.panel = null; mouse.down = false; Sfx.click(); return; }
      if (justPressed.has('KeyC')) { S.panel = 'char'; Sfx.click(); return; }
    }
    if (justPressed.has('Tab') && S.panel !== 'enc' && S.panel !== 'raid' && S.panel !== 'map' && S.panel !== 'shop' && S.panel !== 'help') { S.panel = 'char'; mouse.down = false; S.dropAsk = null; Sfx.click(); return; }
    return;
  }
  if (S.phase === 'dead' || S.phase === 'victory') { if (justPressed.has('Enter')) resultOk(); return; }
  if (S.phase !== 'playing') return;
  // 游玩中：C / Tab 人物总览 · Y 天赋树（对话/开锁/搜刮弹窗时不打开）
  // v10：野外 Tab / I 直接打开背包（面板打开即暂停世界，点击只走面板逻辑不误触攻击）；C 打开人物
  if (justPressed.has('KeyC') && !LOCK && !LOOTPOP && !S.enc) { S.panel = 'char'; mouse.down = false; Sfx.click(); return; }
  if ((justPressed.has('Tab') || justPressed.has('KeyI')) && !LOCK && !LOOTPOP && !S.enc) { S.panel = 'inv'; S.invSel = null; mouse.down = false; Sfx.click(); return; }
  if (justPressed.has('KeyY') && !LOCK && !LOOTPOP && !S.enc) { S.panel = 'talent'; mouse.down = false; Sfx.click(); return; }
  if (justPressed.has('KeyH') && !LOCK && !LOOTPOP && !S.enc && typeof v15UseBestMed === 'function') { v15UseBestMed(); return; }
}