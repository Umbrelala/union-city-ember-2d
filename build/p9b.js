// ============================================================================
//  v5 扩写（二）：UI 重做（制作/设施/维修/人物/天赋/标题/结算）+ 室内场景 + 街区商人 + 爆头准星 + 按键/帧
// ============================================================================

// ---------- 护具 / 设施 / 职业 矢量图标 ----------
function drawGearIcon(def, cx, cy, s) {
  const d = ARMOR_DEFS[def]; if (!d) return;
  const col = (RARITY_COL[d.rarity] || '#c7cfd6');
  ctx.save(); ctx.translate(cx - s / 2, cy - s / 2); ctx.scale(s / 40, s / 40);
  ctx.fillStyle = col + '26'; rr(0, 0, 40, 40, 8); ctx.fill(); ctx.strokeStyle = col + '99'; ctx.lineWidth = 1.6; rr(0, 0, 40, 40, 8); ctx.stroke();
  const P = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); };
  if (d.slot === 'head') {
    if (def === 'cap') { ctx.fillStyle = '#3a5a7a'; ctx.beginPath(); ctx.arc(20, 22, 11, Math.PI, 0); ctx.fill(); ctx.fillRect(20, 20, 13, 4); ctx.fillStyle = '#2a4460'; ctx.fillRect(10, 21, 20, 3); }
    else if (def === 'hardhat') { ctx.fillStyle = '#d9a63a'; ctx.beginPath(); ctx.arc(20, 22, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(6, 21, 28, 4); ctx.fillStyle = '#f0c860'; ctx.fillRect(18, 9, 4, 12); }
    else { ctx.fillStyle = '#2a323b'; ctx.beginPath(); ctx.arc(20, 21, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); ctx.fillStyle = '#3a464f'; ctx.fillRect(8, 20, 24, 6); ctx.fillStyle = '#8fd8ff66'; rr(11, 21, 18, 4, 2); ctx.fill(); }
  } else if (d.slot === 'torso') {
    const c = { jacket: '#6b5a4a', leather: '#4a3226', scrapplate: '#7a7466', kevlar: '#33465a', riot_vest: '#22262c' }[def] || '#555';
    P([[13, 8], [27, 8], [35, 15], [31, 22], [28, 19], [28, 34], [12, 34], [12, 19], [9, 22], [5, 15]], c);
    if (def === 'leather') { ctx.fillStyle = '#2e1e16'; ctx.fillRect(19, 10, 2, 24); ctx.fillStyle = '#c9a24a'; ctx.fillRect(17, 26, 6, 3); }
    if (def === 'scrapplate') { ctx.fillStyle = '#5a5448'; for (let i = 0; i < 3; i++) ctx.fillRect(13, 14 + i * 7, 14, 4); ctx.fillStyle = '#c8c8c0'; ctx.fillRect(13, 24, 3, 3); ctx.fillRect(24, 24, 3, 3); }
    if (def === 'kevlar') { ctx.fillStyle = '#4a6684'; ctx.beginPath(); ctx.moveTo(15, 12); ctx.lineTo(25, 12); ctx.lineTo(20, 20); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#6f92b4'; ctx.lineWidth = 1.2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(13, 18 + i * 4); ctx.lineTo(27, 18 + i * 4); ctx.stroke(); } }
    if (def === 'riot_vest') { ctx.fillStyle = '#3c444e'; ctx.fillRect(12, 13, 16, 5); ctx.fillStyle = '#d9a63a'; ctx.fillRect(12, 20, 16, 2); ctx.fillStyle = '#e8eef2'; ctx.font = '700 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('POLICE', 20, 30); }
    if (def === 'jacket') { ctx.fillStyle = '#8a7660'; ctx.fillRect(19, 10, 2, 24); ctx.fillStyle = '#3a2e24'; ctx.fillRect(11, 30, 18, 4); }
  } else if (d.slot === 'legs') {
    const c = { jeans: '#3e5a7a', workpants: '#a8905a', riot_legs: '#262b32' }[def] || '#445';
    ctx.fillStyle = c; ctx.fillRect(12, 8, 16, 8); ctx.fillRect(12, 15, 7, 20); ctx.fillRect(21, 15, 7, 20);
    if (def === 'workpants') { ctx.fillStyle = '#5a6a70'; rr(12, 24, 7, 7, 2); ctx.fill(); rr(21, 24, 7, 7, 2); ctx.fill(); }
    if (def === 'riot_legs') { ctx.fillStyle = '#3c444e'; ctx.fillRect(12, 22, 7, 6); ctx.fillRect(21, 22, 7, 6); ctx.fillStyle = '#d9a63a'; ctx.fillRect(12, 10, 16, 2); }
    if (def === 'jeans') { ctx.fillStyle = '#2e4660'; ctx.fillRect(12, 33, 16, 3); }
  } else {
    const c = { satchel: '#6b5a3e', schoolbag: '#3e5a6b', hiking: '#7a4a3a', milpack: '#3a4434' }[def] || '#665';
    rr(10, 10, 20, 24, 5); ctx.fillStyle = c; ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(10, 20, 20, 3); rr(13, 24, 14, 8, 2); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(20, 11, 6, Math.PI, 0); ctx.stroke();
    if (def === 'milpack') { ctx.fillStyle = '#5a6a4a'; ctx.fillRect(13, 26, 5, 4); ctx.fillRect(22, 26, 5, 4); }
  }
  ctx.restore();
  if (d.rarity && d.rarity !== '普通') { ctx.fillStyle = col; circle(cx + s / 2 - 4, cy - s / 2 + 4, 2.4); ctx.fill(); }
}
function drawFacilityIcon(key, cx, cy, s, lv) {
  const d = FAC_DEFS[key]; const c = d.col;
  ctx.save(); ctx.translate(cx - s / 2, cy - s / 2); ctx.scale(s / 40, s / 40);
  const g = ctx.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, c + '55'); g.addColorStop(1, '#10161c'); ctx.fillStyle = g; rr(0, 0, 40, 40, 8); ctx.fill();
  ctx.strokeStyle = c + 'cc'; ctx.lineWidth = 1.6; rr(0, 0, 40, 40, 8); ctx.stroke();
  if (key === 'bed') { ctx.fillStyle = '#5a7ab0'; rr(7, 24, 26, 9, 2); ctx.fill(); ctx.fillStyle = '#e8e2d2'; rr(8, 19, 9, 6, 2); ctx.fill(); ctx.fillStyle = '#6a4a32'; ctx.fillRect(6, 14, 4, 19); ctx.fillRect(30, 20, 3, 13); }
  else if (key === 'storage') { ctx.fillStyle = '#c8a050'; rr(7, 14, 26, 19, 3); ctx.fill(); ctx.fillStyle = '#8a6a2a'; ctx.fillRect(7, 20, 26, 3); ctx.fillRect(18, 21, 4, 5); ctx.fillStyle = '#e8c878'; ctx.fillRect(9, 16, 22, 3); }
  else if (key === 'workbench') { ctx.fillStyle = '#d08040'; rr(6, 17, 28, 6, 2); ctx.fill(); ctx.fillStyle = '#7a4a22'; ctx.fillRect(8, 23, 4, 11); ctx.fillRect(28, 23, 4, 11); ctx.fillStyle = '#aab2bc'; ctx.fillRect(14, 10, 12, 4); ctx.fillStyle = '#7a4a22'; ctx.fillRect(24, 6, 3, 11); ctx.fillStyle = '#c9cdd2'; ctx.fillRect(21, 5, 9, 4); }
  else if (key === 'kitchen') { ctx.fillStyle = '#60b080'; rr(9, 15, 22, 17, 3); ctx.fill(); ctx.fillStyle = '#2a4a3a'; rr(12, 18, 16, 6, 2); ctx.fill(); ctx.fillStyle = '#7fc8f0'; ctx.beginPath(); ctx.moveTo(20, 5); ctx.quadraticCurveTo(25, 11, 20, 14); ctx.quadraticCurveTo(15, 11, 20, 5); ctx.fill(); }
  else { ctx.fillStyle = '#b05a4a'; for (let i = 0; i < 4; i++) { rr(6, 30 - i * 6, 28, 5, 1.5); ctx.fill(); } ctx.fillStyle = '#d9a63a'; ctx.fillRect(11, 8, 4, 10); ctx.fillRect(25, 8, 4, 10); ctx.fillStyle = '#3a2a22'; ctx.fillRect(9, 6, 8, 3); ctx.fillRect(23, 6, 8, 3); }
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(24, 24, 14, 13, 3); ctx.fill(); text('Lv' + lv, 31, 31, '#ffe2a8', 8.5, 'center', 800);
  ctx.restore();
}
function drawClassIcon(c, cx, cy, s) {
  ctx.save(); ctx.translate(cx - s / 2, cy - s / 2); ctx.scale(s / 40, s / 40);
  const g = ctx.createLinearGradient(0, 0, 40, 40); g.addColorStop(0, c.col + '66'); g.addColorStop(1, '#0e141a'); ctx.fillStyle = g; rr(0, 0, 40, 40, 9); ctx.fill();
  ctx.strokeStyle = c.col + 'cc'; ctx.lineWidth = 2; rr(0, 0, 40, 40, 9); ctx.stroke();
  const D = '#1a2026';
  if (c.id === 'scav') { ctx.strokeStyle = '#d9d2c0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(10, 30); ctx.lineTo(27, 13); ctx.lineTo(27, 22); ctx.stroke(); ctx.fillStyle = '#8a6a3a'; rr(14, 22, 14, 11, 3); ctx.fill(); ctx.fillStyle = '#c8a050'; ctx.fillRect(17, 19, 8, 4); ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(21, 19, 6, Math.PI, 0); ctx.stroke(); }
  else if (c.id === 'veteran') { ctx.fillStyle = '#4a5a3a'; rr(11, 12, 18, 19, 3); ctx.fill(); ctx.fillStyle = '#2a3224'; ctx.fillRect(11, 17, 18, 3); ctx.fillStyle = '#c9a24a'; ctx.fillRect(18, 23, 4, 4); ctx.fillStyle = '#3a3f46'; ctx.beginPath(); ctx.arc(20, 12, 9, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#1a2026'; ctx.fillRect(11, 11, 18, 2); }
  else if (c.id === 'worker') { ctx.fillStyle = '#d9a63a'; ctx.beginPath(); ctx.arc(20, 19, 11, Math.PI, 0); ctx.fill(); ctx.fillRect(7, 18, 26, 4); ctx.fillStyle = '#f0c860'; ctx.fillRect(18, 8, 4, 10); ctx.fillStyle = '#8a8f96'; ctx.save(); ctx.translate(28, 28); ctx.rotate(-0.7); ctx.fillRect(-10, -2, 20, 5); ctx.restore(); }
  else { ctx.fillStyle = '#e8eef2'; rr(12, 9, 16, 22, 3); ctx.fill(); ctx.fillStyle = '#d9534f'; ctx.fillRect(18, 13, 4, 12); ctx.fillRect(14, 17, 12, 4); ctx.strokeStyle = '#6fc0d8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(20, 20, 14, -0.6, 0.9); ctx.stroke(); }
  ctx.restore();
}

// ---------- 小部件 ----------
function v5Chip(k, x, y, need, have, w) {
  // 材料小卡：图标 + 名称 + 有/需；不足时描红。返回占用宽度
  w = w || 96; const ok = have >= need;
  ctx.fillStyle = ok ? 'rgba(120,220,160,0.10)' : 'rgba(220,80,64,0.16)'; rr(x, y - 11, w, 22, 5); ctx.fill();
  ctx.strokeStyle = ok ? 'rgba(120,220,160,0.35)' : 'rgba(255,110,90,0.55)'; ctx.lineWidth = 1; rr(x, y - 11, w, 22, 5); ctx.stroke();
  drawItemIcon(k, x + 14, y, 19);
  text(`${ITEMS[k].name} ${have}/${need}`, x + 27, y + 0.5, ok ? '#bfe8cc' : '#ffb0a2', 11, 'left', 700);
  return w;
}
function v5Btn(id, payload, x, y, w, h, label, kind, disabled, fs) {
  // kind: ok / warn / blue / gold / red ; 统一圆角高光按钮
  const col = kind === 'ok' ? 'rgba(78,150,104,0.95)' : kind === 'gold' ? 'rgba(206,160,66,0.97)' : kind === 'blue' ? 'rgba(70,120,158,0.95)' : kind === 'red' ? 'rgba(150,72,62,0.92)' : 'rgba(70,88,104,0.9)';
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h && !disabled;
  hot.push({ id, payload, x, y, w, h, disabled: !!disabled });
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, y + h); if (disabled) { g.addColorStop(0, 'rgba(52,60,66,0.55)'); g.addColorStop(1, 'rgba(38,44,50,0.55)'); } else { g.addColorStop(0, col); g.addColorStop(1, 'rgba(20,28,34,0.85)'); }
  ctx.fillStyle = g; rr(x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(100,110,120,0.28)' : hov ? '#ffe8aa' : 'rgba(255,235,200,0.42)'; ctx.lineWidth = hov ? 2 : 1.2; rr(x, y, w, h, 7); ctx.stroke();
  ctx.restore();
  text(label, x + w / 2, y + h / 2 + 0.5, disabled ? '#7d8890' : '#f6f9fb', fs || 14, 'center', 800);
}

// ============================== 制作面板（v5 重做：图标卡片 + 精简信息） ==============================
function v5CraftOutIcon(r, cx, cy, s) {
  const out = r.out || r.id;
  if (out.startsWith('armor:')) drawGearIcon(out.slice(6), cx, cy, s);
  else if (out.startsWith('weapon:')) drawWeaponIcon(out.slice(7), cx, cy, s);
  else if (out === 'PACK_EXT') drawItemIcon('cloth', cx, cy, s);
  else drawItemIcon(out, cx, cy, s);
}
function v5MissingText(r, info) {
  const parts = [];
  if (!info.wbOk) parts.push(`工作台需Lv.${r.wb}`);
  if (!info.skOk) parts.push(`制作技能需Lv.${r.craft}`);
  if (Object.keys(info.miss).length) parts.push('缺 ' + Object.keys(info.miss).map(k => `${ITEMS[k].name}×${info.miss[k]}`).join(' '));
  if (r.maxCount && (S.packExt || 0) >= r.maxCount) parts.push('已达上限');
  if (r.needBp && !info.wbOk && !parts.length) parts.push('缺图纸');
  if (info.reasons.some(x => x.includes('背包空间不足'))) parts.push('背包已满');
  if (info.reasons.some(x => x.includes('图纸'))) parts.push('缺图纸');
  if (S.sceneId !== 'safehouse' && r.wb > 1) parts.push('需回安全屋用高等级工作台');
  return parts.join(' · ');
}
function drawCraftPanel(bx, by, bw, bh) {
  if (((S.rcTab || 0) === 4) && typeof v8DrawCookPanel === 'function') return v8DrawCookPanel(bx, by, bw, bh);   // v8：「烹饪」页签重做（灶台 + 菜肴）
  const atSafe = S.sceneId === 'safehouse'; const lv = Math.max(0, Math.min(4, S.rcTab || 0));
  // 分类标签
  const tw = 118;
  for (let i = 0; i < RC_CATS.length; i++) v5Btn('rc_tab', i, bx + i * (tw + 6), by, tw, 30, RC_CATS[i].name, lv === i ? 'gold' : 'dark', false, 14);
  const wbShow = atSafe ? facLv('workbench') : 1;
  // 摘要条
  text(`${atSafe ? '工作台' : '临时工作台'} Lv.${wbShow}`, bx + 4, by + 46, '#ffe2b0', 13.5, 'left', 800);
  text(`制作技能 Lv.${skillLv('craft')}`, bx + 122, by + 46, '#bfe8cc', 13, 'left', 700);
  text(`智力 ${S.attrs.int}`, bx + 236, by + 46, '#9fd0f0', 13, 'left', 700);
  text('成功率 = 80% + 技能溢出×6% + 工作台溢出×4% + 智力 + 职业/天赋（上限 98%，失败损耗材料）', bx + bw - 2, by + 46, '#7e909e', 11.5, 'right', 600);
  // 材料条（8 个）
  const mats = ['parts', 'wood', 'cloth', 'chip', 'ducttape', 'metal', 'powder', 'suppkit'];
  const my = by + 74; let mx = bx + 2;
  for (const k of mats) { const w = 122; ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(mx, my - 13, w, 26, 6); ctx.fill(); drawItemIcon(k, mx + 16, my, 22); text(ITEMS[k].name, mx + 31, my - 4, '#9fb0bc', 10.5, 'left', 600); text('×' + (S.bag[k] || 0), mx + 31, my + 7, (S.bag[k] || 0) > 0 ? '#f2f6f9' : '#6f7c88', 12.5, 'left', 800); mx += w + 5; }
  const y0 = by + 96; const rh = 58, gap = 4;
  if (lv < 4) {
    const list = RECIPES.filter(r => r.cat === RC_CATS[lv].cat);
    for (let i = 0; i < list.length && i < 7; i++) {
      const r = list[i]; const info = craftBlockReason(r, craftInfo(r)); const y = y0 + i * (rh + gap);
      // 卡片底
      ctx.fillStyle = info.ok ? 'rgba(80,140,110,0.10)' : 'rgba(255,255,255,0.035)'; rr(bx, y, bw, rh, 9); ctx.fill();
      ctx.strokeStyle = info.ok ? 'rgba(120,220,160,0.45)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, y, bw, rh, 9); ctx.stroke();
      // 产出图标
      v5CraftOutIcon(r, bx + 30, y + rh / 2, 40);
      // 名称 + 门槛徽章
      text(r.name.length > 14 ? r.name.slice(0, 13) + '…' : r.name, bx + 58, y + 17, '#eef4f8', 14, 'left', 800);
      const b1 = info.wbOk, b2 = info.skOk;
      ctx.fillStyle = b1 ? 'rgba(80,160,120,0.35)' : 'rgba(190,70,56,0.5)'; rr(bx + 58, y + 33, 58, 17, 4); ctx.fill(); text(`台 Lv${r.wb}`, bx + 87, y + 42, b1 ? '#a8f0cc' : '#ffb0a2', 10.5, 'center', 800);
      ctx.fillStyle = b2 ? 'rgba(80,160,120,0.35)' : 'rgba(190,70,56,0.5)'; rr(bx + 120, y + 33, 58, 17, 4); ctx.fill(); text(`制 Lv${r.craft}`, bx + 149, y + 42, b2 ? '#a8f0cc' : '#ffb0a2', 10.5, 'center', 800);
      // 消耗材料小卡
      let cxp = bx + 196; const keysMat = Object.keys(r.cost);
      for (const k of keysMat) { v5Chip(k, cxp, y + 29, r.cost[k], S.bag[k] || 0, 104); cxp += 108; }
      // 说明 / 缺什么
      if (info.ok) text(r.desc, bx + 196, y + 12, '#9fb4c2', 11.5, 'left', 600);
      else text('✘ ' + v5MissingText(r, info), bx + 196, y + 12, '#ff9e8e', 12, 'left', 800);
      // 成功率
      const ch = Math.round(info.chance * 100);
      text(`成功率 ${ch}%`, bx + 742, y + rh / 2, ch >= 98 ? '#9fe8b0' : ch >= 85 ? '#ffe08a' : '#ffb06a', 14, 'center', 800);
      bar(bx + 700, y + rh - 12, 84, 5, info.chance, ch >= 98 ? '#7fd8a0' : '#e8b24a', 'rgba(0,0,0,0.5)');
      // 按钮
      v5Btn('craft_rc', r.id, bx + bw - 112, y + 11, 102, 36, info.ok ? '制作' : (info.wbOk && info.skOk ? '材料不足' : '门槛不足'), 'ok', !info.ok, info.ok ? 15 : 12);
    }
  } else {
    // 净水厨房
    text(`厨房 Lv.${facLv('kitchen')}（仅安全屋可用）· 每批产出 ${kitchenYield()} 份 · 熟食/净水恢复 ×${nf1(kitchenFoodMul())} · 每批耗 1 木板作燃料`, bx + 4, y0 + 6, '#9fe0b0', 13, 'left', 700);
    for (let i = 0; i < KITCHEN_RECIPES.length; i++) {
      const kr = KITCHEN_RECIPES[i]; const y = y0 + 22 + i * 104; const needAll = Object.assign({}, kr.in, kr.fuel);
      const miss = Object.keys(needAll).filter(k => (S.bag[k] || 0) < needAll[k]); const ok = !miss.length && atSafe;
      ctx.fillStyle = ok ? 'rgba(80,140,110,0.10)' : 'rgba(255,255,255,0.035)'; rr(bx, y, bw, 94, 9); ctx.fill();
      ctx.strokeStyle = ok ? 'rgba(120,220,160,0.45)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, y, bw, 94, 9); ctx.stroke();
      drawItemIcon(kr.out, bx + 36, y + 47, 50);
      text(kr.name.replace('×N', `（实际 ${kitchenYield()} 份）`), bx + 74, y + 26, '#eef4f8', 16, 'left', 800);
      text(kr.desc, bx + 74, y + 52, '#9fb4c2', 12.5, 'left', 600);
      let cxp = bx + 74; for (const k of Object.keys(needAll)) { v5Chip(k, cxp, y + 76, needAll[k], S.bag[k] || 0, 110); cxp += 114; }
      if (!ok) text(atSafe ? '✘ 缺少：' + miss.map(k => `${ITEMS[k].name}×${needAll[k] - (S.bag[k] || 0)}`).join('、') : '✘ 只能在安全屋加工', bx + bw - 126, y + 72, '#ff9e8e', 12.5, 'right', 800);
      v5Btn('kcraft', kr.id, bx + bw - 118, y + 28, 108, 38, '加工', 'ok', !ok, 15);
    }
    text('提示：生食/脏水直接吃（F 键）有 35%~40% 概率食物中毒；加工后更安全、恢复更多，净水还能降低感染。', bx + 4, y0 + 22 + 2 * 104 + 12, '#6f8090', 12.5, 'left', 600);
  }
}

// ============================== 设施面板（v5 重做） ==============================
function drawFacPanel(bx, by, bw, bh) {
  // 顶部汇总
  const mats = ['parts', 'wood', 'cloth', 'chip', 'ducttape', 'metal'];
  let mx = bx + 2; const shownM = mats.filter(k => (S.bag[k] || 0) > 0 || ['parts', 'wood', 'cloth', 'chip'].includes(k));
  for (const k of shownM) { ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(mx, by - 2, 108, 24, 6); ctx.fill(); drawItemIcon(k, mx + 15, by + 10, 20); text(`${ITEMS[k].name} ×${S.bag[k] || 0}`, mx + 28, by + 10, (S.bag[k] || 0) > 0 ? '#e8eef2' : '#6f7c88', 11.5, 'left', 700); mx += 112; }
  text(`设施总等级 ${facSum()} / 25 · 每升 1 级都会立刻生效（数值变化写在卡片上）`, bx + bw - 2, by + 10, '#8fa0ac', 12, 'right', 600);
  const y0 = by + 32; const rh = 94, gap = 6;
  for (let i = 0; i < FAC_KEYS.length; i++) {
    const key = FAC_KEYS[i]; const def = FAC_DEFS[key]; const info = facUpgradeInfo(key); const lv = info.lv; const y = y0 + i * (rh + gap);
    ctx.fillStyle = info.ok ? 'rgba(80,140,110,0.10)' : 'rgba(255,255,255,0.035)'; rr(bx, y, bw, rh, 10); ctx.fill();
    ctx.strokeStyle = info.ok ? 'rgba(120,220,160,0.45)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, y, bw, rh, 10); ctx.stroke();
    ctx.fillStyle = def.col + '22'; rr(bx, y, 6, rh, 3); ctx.fill();
    drawFacilityIcon(key, bx + 46, y + rh / 2, 62, lv);
    text(def.name, bx + 88, y + 20, '#f2f6f9', 16.5, 'left', 800);
    // 等级点
    for (let k = 0; k < FAC_MAX; k++) { ctx.fillStyle = k < lv ? def.col : 'rgba(255,255,255,0.10)'; rr(bx + 88 + k * 16, y + 32, 12, 10, 3); ctx.fill(); }
    text(`Lv.${lv}${lv >= FAC_MAX ? '（满级）' : ''}`, bx + 88 + FAC_MAX * 16 + 6, y + 37, def.col, 13, 'left', 800);
    // 当前 → 下一级效果
    text('当前：' + facEffectText(key, lv), bx + 88, y + 62, '#9fb4c2', 12, 'left', 600);
    if (!info.max) text('升级后：' + facEffectText(key, lv + 1), bx + 88, y + 80, '#9fe8b0', 12, 'left', 700);
    // 消耗 / 门槛
    const cx0 = bx + 610;
    if (info.max) { text('★ 已达到最高等级', cx0, y + 46, '#ffe2a8', 15, 'left', 800); }
    else {
      let cx = cx0; for (const k in info.cost) { v5Chip(k, cx, y + 26, info.cost[k], S.bag[k] || 0, 112); cx += 116; }
      let reqOk = true; const reqTxt = info.req ? Object.keys(info.req).map(sk => { const ok = skillLv(sk) >= info.req[sk]; if (!ok) reqOk = false; const nm = (SKILLS.find(x => x.id === sk) || { name: sk }).name; return `${ok ? '✓' : '✘'} ${nm} Lv.${info.req[sk]}`; }).join('  ') : '';
      text(reqTxt ? '技能门槛：' + reqTxt : '技能门槛：无', cx0, y + 58, reqOk ? '#9fb4c2' : '#ff9e8e', 12, 'left', 700);
      if (!info.ok) text('✘ ' + info.reasons.join('；'), cx0, y + 78, '#ff9e8e', 11.5, 'left', 800);
      else text('✔ 材料与技能均已满足，可以升级', cx0, y + 78, '#9fe8a0', 11.5, 'left', 700);
    }
    v5Btn('fac_up', key, bx + bw - 132, y + 26, 122, 42, info.max ? '已满级' : `升级 Lv.${lv + 1}`, 'gold', info.max || !info.ok, 15);
  }
  text('攀爬链：高危险区（警察局/医院/检查站）掉落的 电子元件·火药·废铁·胶带 是 3~5 级设施与高级配方的必需品。', bx + 4, by + bh - 6, '#6f8090', 12, 'left', 600);
}

// ============================== 维修面板（v5 重做：图标 + 耐久条） ==============================
function drawRepairPanel(bx, by, bw, bh) {
  const cap = Math.round(repairCapFrac() * 100);
  text(`工作台 Lv.${facLv('workbench')}${S.sceneId === 'safehouse' ? '' : '（临时 Lv.1）'}`, bx + 4, by + 12, '#ffe2b0', 14, 'left', 800);
  text(`单次最多恢复 ${cap}% · 零件消耗 ×${nf1(repairCostMul())} · 天赋「巧手」降耗材`, bx + 238, by + 12, '#9fb4c2', 12.5, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(bx + bw - 150, by, 150, 24, 6); ctx.fill(); drawItemIcon('parts', bx + bw - 136, by + 12, 20); text(`零件 ×${S.bag.parts || 0}`, bx + bw - 122, by + 12, (S.bag.parts || 0) > 0 ? '#f2f6f9' : '#ff9e8e', 13, 'left', 800);
  const lw = 508, rx = bx + lw + 14, rw = bw - lw - 14;
  let y = by + 30;
  text('武器维修', bx + 4, y + 8, '#c8d2da', 14.5, 'left', 800);
  y += 22; let shown = 0;
  for (const id of SLOTS) {
    const w = WEAPONS[id], st = S.weapons[id]; if (!st.owned) continue; if (shown >= 8) break;
    const mx = w.kind === 'melee' ? w.durMax : 100; const miss = mx - st.dur; const cost = repairCostWeapon(id); const restore = Math.min(miss, Math.max(1, Math.ceil(mx * repairCapFrac())));
    const need = miss <= 0 && !st.jammed;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx, y, lw, 44, 8); ctx.fill();
    drawWeaponIcon(id, bx + 24, y + 22, 38);
    text(`${w.name}${w.kind === 'melee' ? (wtypeOf(id) === 'blade' ? ' · 利器' : ' · 钝器') : ''}`, bx + 48, y + 14, '#e8eef2', 13.5, 'left', 800);
    bar(bx + 48, y + 25, 110, 8, st.dur / mx, st.dur / mx > 0.4 ? '#c9a24a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    text(`${Math.ceil(st.dur)}/${mx}`, bx + 164, y + 29, '#b8c4ce', 11.5, 'left', 700);
    text(need ? (st.jammed ? '需排障' : '完好') : `+${nf1(restore)}`, bx + 214, y + 29, need ? '#7fd8a0' : '#8fd8ff', 12, 'left', 800);
    v5Btn('repair_w', id, bx + lw - 136, y + 6, 128, 32, need ? '完好' : `修 ${cost} 件`, 'blue', need || (S.bag.parts || 0) < cost, 13);
    y += 48; shown++;
  }
  let ay = by + 30;
  text('护具维修', rx + 4, ay + 8, '#c8d2da', 14.5, 'left', 800); ay += 22;
  for (const slot of ARMOR_SLOTS) {
    const inst = S.gear[slot];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, ay, rw, 58, 8); ctx.fill();
    if (!inst) { text(`${SLOT_NAMES[slot]}：空`, rx + 14, ay + 29, '#6f8090', 13.5, 'left', 600); ay += 62; continue; }
    const d = ARMOR_DEFS[inst.def]; const mx = durMaxOf(inst); const af = affixOf(inst); const cost = repairArmorCost(slot); const miss = mx - inst.dur;
    drawGearIcon(inst.def, rx + 28, ay + 29, 42);
    text(`${SLOT_NAMES[slot]} · ${d.name}${af ? ` [${AFFIXES[af].name}]` : ''}`, rx + 54, ay + 17, RARITY_COL[d.rarity], 13.5, 'left', 800);
    text(`护甲 ${d.armor} · 防咬 ${d.bite} · 耐久`, rx + 54, ay + 38, '#8fa0ac', 11, 'left', 600);
    bar(rx + 196, ay + 28, 86, 8, inst.dur / mx, inst.dur / mx > 0.4 ? '#5fb87a' : inst.dur > 0 ? '#e8b24a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    text(`${Math.ceil(inst.dur)}/${mx}`, rx + 196, ay + 43, '#b8c4ce', 11, 'left', 700);
    v5Btn('repair_a', slot, rx + rw - 124, ay + 13, 116, 32, miss <= 0 ? '完好' : `修 ${cost} 件`, 'blue', miss <= 0 || (S.bag.parts || 0) < cost, 13);
    ay += 62;
  }
  text('护具耐久归零会失去全部属性；提升工作台等级可一次修满并降低零件消耗。', rx + 4, ay + 10, '#6f8090', 11.5, 'left', 600);
}

// ============================== 人物面板（C 键：属性 + 技能 + 装备 + 武器 + 背包） ==============================
function drawCharPanel(bx, by, bw, bh) {
  const cls = CLASSES.find(c => c.id === S.cls) || CLASSES[0];
  // ---------- 左列：属性·派生 / 战斗技能 / 生存技能（v13） ----------
  const lw = 318;
  if (typeof v13DrawCharLeft === 'function') v13DrawCharLeft(bx, by, lw, bh, cls);
  // ---------- 中列：装备 + 武器 ----------
  const mx = bx + lw + 10, mw = 336;
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(mx, by, mw, bh, 10); ctx.fill();
  text('装备护具', mx + 12, by + 18, '#ffe2b0', 15, 'left', 800);
  text(`护甲 ${gearStats().armor} · 防咬 ${biteTotal()} · 评分 ${gearScore()}`, mx + mw - 10, by + 18, '#9fb4c2', 12, 'right', 700);
  for (let i = 0; i < ARMOR_SLOTS.length; i++) {
    const slot = ARMOR_SLOTS[i]; const inst = S.gear[slot]; const y = by + 32 + i * 50;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(mx + 6, y, mw - 12, 46, 7); ctx.fill();
    if (!inst) { text(`${SLOT_NAMES[slot]}：空`, mx + 16, y + 23, '#6f8090', 13, 'left', 600); continue; }
    const d = ARMOR_DEFS[inst.def]; const mxd = durMaxOf(inst); const af = affixOf(inst);
    drawGearIcon(inst.def, mx + 30, y + 23, 40);
    text(`${d.name}${af ? ` [${AFFIXES[af].name}]` : ''}`, mx + 56, y + 15, RARITY_COL[d.rarity], 13, 'left', 800);
    text(`${SLOT_NAMES[slot]} · 甲${d.armor} 咬${d.bite}${d.cap ? ' 容量' + d.cap : ''}`, mx + 56, y + 33, '#8fa0ac', 11, 'left', 600);
    bar(mx + mw - 118, y + 19, 76, 8, inst.dur / mxd, inst.dur / mxd > 0.4 ? '#5fb87a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    text(`${Math.ceil(inst.dur)}/${mxd}`, mx + mw - 82, y + 34, '#b8c4ce', 10.5, 'center', 700);
  }
  const wy = by + 32 + ARMOR_SLOTS.length * 50 + 6;
  text('武器（点击装备）', mx + 12, wy + 8, '#ffe2b0', 15, 'left', 800);
  text(`当前：${wDisplayName(S.weaponId)} · 评分 ${bestWeaponScore()}`, mx + mw - 10, wy + 8, '#9fe8b0', 12, 'right', 700);
  let wn = 0;
  for (const id of SLOTS) {
    const ws = S.weapons[id]; if (!ws.owned) continue; if (wn >= 9) break;
    const w = WEAPONS[id]; const y = wy + 22 + wn * 34; const sel = S.weaponId === id; const mxm = w.kind === 'melee' ? w.durMax : 100;
    const usable = weaponUsable(id);
    ctx.fillStyle = sel ? 'rgba(206,160,66,0.22)' : 'rgba(255,255,255,0.04)'; rr(mx + 6, y, mw - 12, 30, 7); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 1.5; rr(mx + 6, y, mw - 12, 30, 7); ctx.stroke(); }
    drawWeaponIcon(id, mx + 26, y + 15, 28);
    text(wDisplayName(id), mx + 46, y + 15, usable ? (sel ? '#fff2d0' : '#e8eef2') : '#7d8890', 12.5, 'left', 800);
    text(`${w.kind === 'melee' ? (wtypeOf(id) === 'blade' ? '利器' : '钝器') : (w.ammo && ITEMS[w.ammo] ? ITEMS[w.ammo].short : '')} · 分 ${weaponScoreOf(id)}`, mx + 150, y + 15, '#8fa0ac', 10, 'left', 600);
    bar(mx + 228, y + 10, 46, 6, ws.dur / mxm, ws.dur / mxm > 0.4 ? '#c9a24a' : '#d94a4a', 'rgba(0,0,0,0.5)');
    v5Btn('v5_equip', id, mx + mw - 56, y + 4, 44, 22, sel ? '使用中' : '装备', sel ? 'gold' : 'blue', sel || !usable, 10.5);
    wn++;
  }
  // ---------- 右列：统一背包格（道具 + 武器 + 护具）+ 紧凑详情条（v13） ----------
  const rx = mx + mw + 10, rw = bx + bw - rx;
  if (typeof v13DrawCharBag === 'function') v13DrawCharBag(rx, by, rw, bh);
  // 底部状态汇总（v14：单行 + 可收起提示）
  if (typeof v14CharFooter === 'function') v14CharFooter(rx, by + bh - 44, rw);
}

// ============================== 天赋树面板 ==============================
function drawTalentCard(t, x, y, w, h) {
  const st = talentState(t.id); const rank = st.rank;
  ctx.fillStyle = st.ok ? 'rgba(80,140,110,0.12)' : rank >= t.max ? 'rgba(206,160,66,0.14)' : 'rgba(255,255,255,0.04)'; rr(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = st.ok ? 'rgba(120,220,160,0.5)' : rank >= t.max ? 'rgba(255,214,106,0.55)' : 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1.3; rr(x, y, w, h, 9); ctx.stroke();
  text(t.name, x + 12, y + 18, rank > 0 ? '#ffe2a8' : st.ok ? '#e8eef2' : '#a8b4be', 15, 'left', 800);
  for (let k = 0; k < t.max; k++) { ctx.fillStyle = k < rank ? '#ffd66a' : 'rgba(255,255,255,0.12)'; rr(x + w - 14 - (t.max - k) * 15, y + 12, 11, 11, 3); ctx.fill(); }
  let ty = y + 42; for (const ln of wrapLines(t.desc, w - 24, 11.5, 600)) { text(ln, x + 12, ty, '#9fb4c2', 11.5, 'left', 600); ty += 15; }
  if (st.ok) v5Btn('talent_buy', t.id, x + 12, y + h - 36, w - 24, 28, `学习（1 点）  ${rank}/${t.max}`, 'gold', false, 12.5);
  else text(rank >= t.max ? `★ 已满  ${rank}/${t.max}` : `✘ ${st.reason}  ${rank}/${t.max}`, x + w / 2, y + h - 21, rank >= t.max ? '#ffd66a' : '#8a96a2', 12, 'center', 700);
}
function drawTalentPanel(bx, by, bw, bh) {
  const cls = CLASSES.find(c => c.id === S.cls) || CLASSES[0];
  const tp = S.talentPoints || 0;
  text(`天赋点：${tp}`, bx + 6, by + 12, tp > 0 ? '#ffd66a' : '#c8d2da', 17, 'left', 800);
  text('每升 5 级 +2 点（Lv.5 / 10 / 15…）· 1 点学 1 层 · 职业为「' + cls.name + '」', bx + 104, by + 13, '#8fa0ac', 12.5, 'left', 600);
  text(`通用天赋（上限 3 层）`, bx + 6, by + 38, '#ffe2b0', 14, 'left', 800);
  const gen = TALENTS.filter(t => t.tree === 'gen'); const gw = (bw - 16) / 3, gh = 128;
  for (let i = 0; i < gen.length; i++) { const x = bx + (i % 3) * (gw + 8), y = by + 48 + Math.floor(i / 3) * (gh + 6); drawTalentCard(gen[i], x, y, gw, gh); }
  const cty = by + 48 + 2 * (gh + 6) + 4;
  text(`职业天赋 · ${cls.name}（上限 2 层，部分有前置）`, bx + 6, cty + 8, cls.col, 14, 'left', 800);
  const cts = v5ClassTalents(); const cw = (bw - 24) / 4, ch = 124;
  for (let i = 0; i < cts.length; i++) drawTalentCard(cts[i], bx + i * (cw + 8), cty + 18, cw, ch);
}

// ============================== 标题界面（v5：职业选择 + 初始属性 + 教程 + 难度） ==============================
function drawTitle() {
  // 顶部标题
  ctx.save(); ctx.shadowColor = 'rgba(255,120,40,0.55)'; ctx.shadowBlur = 22; text('逃出生天', 34, 60, '#f6ead2', 60, 'left', 900); ctx.restore();
  text('丧尸余烬', 322, 52, '#ff9a4a', 34, 'left', 900);
  text('2D 横版生存 RPG · 联合城垂直切片 · v6 渲染重制版', 326, 86, '#c8d2da', 15, 'left', 700);
  text('职业与天赋树 · 等级解锁街区与室内子场景 · 爆头/利器钝器 · 分段人形骨架与四层视差场景 · HUD 瘦身 · 三档难度 · 通关评级结算', 36, 104, '#8fa0ac', 12.5, 'left', 600);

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

  // ---- B. 职业选择 ----
  const cx0 = 352, cw = 440;
  ctx.fillStyle = 'rgba(8,12,16,0.82)'; rr(cx0, ay, cw, ah, 12); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.25)'; ctx.lineWidth = 1.5; rr(cx0, ay, cw, ah, 12); ctx.stroke();
  const cur = CLASSES.find(c => c.id === S.cls);
  text('② 选择职业', cx0 + 14, ay + 22, '#ffe2b0', 17, 'left', 800);
  text(cur ? `已选：${cur.name}（Q 切换）` : '点选一个职业 · Q 切换', cx0 + cw - 12, ay + 22, cur ? cur.col : '#ffd66a', 13.5, 'right', 800);
  for (let i = 0; i < CLASSES.length; i++) {
    const c = CLASSES[i]; const col = i % 2, row = Math.floor(i / 2);
    const x = cx0 + 10 + col * 214, y = ay + 38 + row * 168, w = 206, h = 160; const sel = S.cls === c.id; const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    hot.push({ id: 'cls_set', payload: c.id, x, y, w, h, disabled: false });
    ctx.fillStyle = sel ? c.col + '2a' : 'rgba(255,255,255,0.04)'; rr(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd66a' : hov ? c.col : 'rgba(255,255,255,0.10)'; ctx.lineWidth = sel ? 2.2 : 1.2; rr(x, y, w, h, 10); ctx.stroke();
    drawClassIcon(c, x + 28, y + 26, 40);
    text(c.name, x + 54, y + 20, sel ? '#ffe2a8' : c.col, 16, 'left', 800);
    text(c.tag, x + 54, y + 37, '#8fa0ac', 11, 'left', 700);
    let ty = y + 56; for (const ln of wrapLines(c.desc, w - 20, 10.5, 600).slice(0, 2)) { text(ln, x + 10, ty, '#93a4b0', 10.5, 'left', 600); ty += 13; }
    ty += 3; for (const ln of wrapLines(c.perk, w - 20, 11, 700).slice(0, 3)) { text(ln, x + 10, ty, '#bfe8cc', 11, 'left', 700); ty += 14; }
    const aTxt = Object.keys(c.attrs).map(k => `${({ str: '力', con: '体', per: '感', int: '智', luk: '运' })[k]}+${c.attrs[k]}`).join(' ');
    text('属性加成 ' + aTxt, x + w - 8, y + h - 26, '#ffd66a', 11, 'right', 800);
    const itLines = wrapLines('起始物资：' + c.items.map(it => ITEMS[it[0]].short + (it[1] > 1 ? '×' + it[1] : '')).join(' '), w - 16, 9.5, 600);
    text((itLines[0] || '') + (itLines.length > 1 ? ' …' : ''), x + 8, y + h - 9, '#8fa0ac', 9.5, 'left', 600);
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
  text('游戏内：C 人物/属性/装备/背包（属性点随时可加）· Y 天赋树 · Tab 背包 · S 蹲伏潜行 · E 搜刮/开锁 · F 进食 · G 用药 · Q 推击 · R 装弹', 640, 699, '#8fa0ac', 11.5, 'center', 600);
  text('v6：分段人形骨架与程序化动画 · 相机平滑跟随 + 后坐力/震屏 · 四层视差街区与室内 · 枪口焰/曳光/血雾/弹孔 · 丧尸 5 类外观与头顶信息 · 开锁锁芯 UI · HUD 瘦身（场景交互按 E 弹面板）', 640, 712, '#667888', 11, 'center', 600);
}

// ============================== 结算界面（v5：评级徽章） ==============================
function drawResult() {
  const r = S.result; if (!r) return;
  ctx.fillStyle = r.kind === 'death' ? 'rgba(30,4,4,0.72)' : 'rgba(4,10,14,0.72)'; ctx.fillRect(0, 0, W, H);
  const px = 270, py = 84, pw = 740, ph = 552;
  ctx.fillStyle = 'rgba(16,20,26,0.97)'; rr(px, py, pw, ph, 16); ctx.fill(); ctx.strokeStyle = r.kind === 'death' ? 'rgba(220,70,60,0.6)' : 'rgba(255,214,106,0.6)'; ctx.lineWidth = 3; rr(px, py, pw, ph, 16); ctx.stroke();
  text(r.title, px + 36, py + 46, r.kind === 'death' ? '#ff8a7a' : '#ffe2a0', 34, 'left', 900);
  if (r.grade) {
    const gc = r.gradeCol || '#ffd66a';
    ctx.save(); ctx.shadowColor = gc; ctx.shadowBlur = 22; ctx.fillStyle = 'rgba(0,0,0,0.5)'; circle(px + pw - 78, py + 62, 40); ctx.fill(); ctx.strokeStyle = gc; ctx.lineWidth = 4; circle(px + pw - 78, py + 62, 40); ctx.stroke(); ctx.restore();
    text(r.grade, px + pw - 78, py + 64, gc, 46, 'center', 900);
    text('通关评级', px + pw - 78, py + 112, '#9fb0bc', 12, 'center', 700);
  }
  let ry = py + 90;
  for (const ln of wrapLines(r.sub, pw - 190, 14.5, 600)) { text(ln, px + 36, ry, '#b8c4ce', 14.5, 'left', 600); ry += 21; }
  ry += 10;
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(px + 30, ry - 10, pw - 60, 1.5); ry += 6;
  for (const [k, v] of r.rows) {
    const big = String(v).length > 26;
    if (big) { text(k, px + 40, ry, '#8fa0ac', 13.5, 'left', 600); ry += 19; for (const ln of wrapLines(String(v), pw - 90, 14, 700)) { text(ln, px + 52, ry, '#f2f6f9', 14, 'left', 700); ry += 19; } ry += 5; }
    else { text(k, px + 40, ry, '#8fa0ac', 15, 'left', 600); text(String(v), px + pw - 40, ry, k === '通关评级' ? (r.gradeCol || '#ffe2a0') : '#f2f6f9', 15.5, 'right', 800); ry += 29; }
  }
  v5Btn('result_ok', null, px + pw / 2 - 256, py + ph - 72, 250, 50, r.btn, 'ok', false, 17);
  v5Btn('restart', null, px + pw / 2 + 8, py + ph - 72, 250, 50, '重新开始（清空存档）', 'red', false, 16);
}

// ============================== 街区：流浪商人 / 入口门 / 室内子场景 ==============================
function v5DrawMerchant(m) {
  if (!world) return;
  drawNpcStation({ x: m.x });
  const sx = m.x * PPM - camX; if (sx < -120 || sx > W + 120) return;
  // 头顶“流浪商人”木牌
  ctx.fillStyle = 'rgba(20,14,8,0.82)'; rr(sx - 46, GY - 164, 92, 20, 5); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.6)'; ctx.lineWidth = 1.2; rr(sx - 46, GY - 164, 92, 20, 5); ctx.stroke();
  text('流浪商人 · 老陈', sx, GY - 153.5, '#ffe2a8', 11.5, 'center', 800);
}
function v5DrawInteriorDoor() {
  if (!world) return;
  const sc = SCENES[S.sceneId]; let dx = null, label = '', col = '#ffd66a';
  if (V5_INTERIOR[S.sceneId]) { dx = 1.15; label = '后门 · 撤离'; col = '#9fe8a0'; }
  else if (!V5_PARENT[S.sceneId] && S.sceneId !== 'safehouse') { dx = sc.length - 1.05; label = '进屋深入 ▶'; col = '#ffd66a'; }
  if (dx === null) return;
  const sx = dx * PPM - camX; if (sx < -140 || sx > W + 140) return;
  const near = promptInfo && (promptInfo.act === 'inner' || (promptInfo.act === 'exit' && V5_INTERIOR[S.sceneId]));
  // 光晕
  const gg = ctx.createRadialGradient(sx, GY - 70, 8, sx, GY - 70, 130); gg.addColorStop(0, near ? 'rgba(255,214,106,0.30)' : 'rgba(255,214,106,0.14)'); gg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 140, GY - 200, 280, 220);
  // 门框 + 门洞
  ctx.fillStyle = '#2a2018'; ctx.fillRect(sx - 48, GY - 128, 96, 128);
  ctx.fillStyle = '#3a2c20'; ctx.fillRect(sx - 54, GY - 136, 108, 12);
  const dg = ctx.createLinearGradient(0, GY - 124, 0, GY); dg.addColorStop(0, '#1a1410'); dg.addColorStop(0.55, '#06080a'); dg.addColorStop(1, '#10161c'); ctx.fillStyle = dg; ctx.fillRect(sx - 40, GY - 122, 80, 122);
  // 门板（半开）
  ctx.fillStyle = '#5a4630'; ctx.beginPath(); ctx.moveTo(sx - 40, GY - 122); ctx.lineTo(sx - 8, GY - 112); ctx.lineTo(sx - 8, GY - 8); ctx.lineTo(sx - 40, GY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; for (let k = 0; k < 3; k++) ctx.fillRect(sx - 36, GY - 100 + k * 30, 24, 3);
  ctx.fillStyle = '#ffd66a'; circle(sx - 14, GY - 62, 3.5); ctx.fill();
  // 招牌
  ctx.fillStyle = 'rgba(14,10,8,0.88)'; rr(sx - 58, GY - 166, 116, 22, 5); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.4; rr(sx - 58, GY - 166, 116, 22, 5); ctx.stroke();
  text(label, sx, GY - 154.5, col, 12, 'center', 800);
  // 箭头闪烁
  if (!near) { ctx.fillStyle = col; const off = Math.floor(gameT * 3) % 2 ? 3 : -1; if (V5_INTERIOR[S.sceneId]) { ctx.beginPath(); ctx.moveTo(sx - 84 + off, GY - 60); ctx.lineTo(sx - 70 + off, GY - 68); ctx.lineTo(sx - 70 + off, GY - 52); ctx.closePath(); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(sx + 84 + off, GY - 60); ctx.lineTo(sx + 70 + off, GY - 68); ctx.lineTo(sx + 70 + off, GY - 52); ctx.closePath(); ctx.fill(); } }
}
// 室内子场景渲染（替代街景：墙面 / 地板 / 吸顶灯 / 货架阴影）
function v5DrawInteriorDistrict(sc) {
  if (!world) return false;
  const dcol = DANGER_COL[sc.danger] || '#ffd66a';
  // 墙面
  const wg = ctx.createLinearGradient(0, 0, 0, GY); wg.addColorStop(0, '#0b0d10'); wg.addColorStop(0.45, '#1a1a1c'); wg.addColorStop(1, '#242220'); ctx.fillStyle = wg; ctx.fillRect(0, 0, W, GY);
  // 墙裙 & 瓷砖缝
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(0, GY - 170, W, 2); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, GY - 168, W, 168);
  ctx.strokeStyle = 'rgba(255,255,255,0.03)'; ctx.lineWidth = 1; for (let i = -2; i < 40; i++) { const x = (i * 160 - (camX % 160) + 160) % 160 + Math.floor((camX) / 160) * 0 - 80; }
  // 远景货架 / 柜子剪影（视差）
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  for (let i = 0; i < 14; i++) { const bx0 = ((i * 230 + 60 - camX * 0.5) % (W + 240) + W + 240) % (W + 240) - 120; const bh2 = 120 + ((i * 53) % 60); ctx.fillRect(bx0, GY - bh2, 110, bh2); ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(bx0 + 8, GY - bh2 + 14, 94, 6); ctx.fillStyle = 'rgba(0,0,0,0.32)'; }
  // 吸顶灯（冷白灯管）
  for (let i = 0; i < 6; i++) { const lx = ((i * 330 + 150) - camX * 0.9); const mx2 = ((lx % 1980) + 1980) % 1980 - 300; if (mx2 < -200 || mx2 > W + 200) continue; const fl = Math.sin(gameT * 13 + i * 2.1) > 0.93 || (i === 3 && Math.sin(gameT * 0.9) > 0.6) ? 0.35 : 1;
    const lg = ctx.createRadialGradient(mx2, 26, 4, mx2, 26, 190); lg.addColorStop(0, `rgba(200,225,240,${0.24 * fl})`); lg.addColorStop(1, 'rgba(200,225,240,0)'); ctx.fillStyle = lg; ctx.fillRect(mx2 - 200, 0, 400, 230);
    ctx.fillStyle = `rgba(225,238,248,${0.85 * fl})`; rr(mx2 - 46, 16, 92, 7, 3); ctx.fill(); ctx.fillStyle = 'rgba(30,36,42,0.9)'; ctx.fillRect(mx2 - 52, 12, 104, 4); }
  // 地板
  const fg = ctx.createLinearGradient(0, GY, 0, H); fg.addColorStop(0, '#2e2a26'); fg.addColorStop(1, '#141210'); ctx.fillStyle = fg; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, GY, W, 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1; const off = ((-camX) % 64 + 64) % 64; for (let x = off; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, GY + 4); ctx.lineTo(x - 16, H); ctx.stroke(); }
  ctx.fillStyle = 'rgba(214,190,140,0.55)'; ctx.fillRect(0, GY + 18, W, 3);
  // 区域标签（左上）
  ctx.fillStyle = 'rgba(8,10,14,0.72)'; rr(14, 12, 300, 34, 8); ctx.fill(); ctx.strokeStyle = dcol + '88'; ctx.lineWidth = 1.2; rr(14, 12, 300, 34, 8); ctx.stroke();
  text(`室内 · ${sc.name}`, 26, 29, '#ffe2c0', 14, 'left', 800); ctx.fillStyle = dcol; circle(296, 29, 5); ctx.fill();
  // 场景物件
  for (const f of world.fixtures) if (f.type === 'barrel') drawFixture(f);
  for (const n of world.nodes) drawNode(n);
  for (const f of world.fixtures) if (f.type !== 'barrel') drawFixture(f);
  v5DrawInteriorDoor();
  for (const z of zombies) if (!z.dead || (z.deadT || 0) < 9) drawZombie(z);
  drawPlayer(); drawWorldFX(); drawHurtVignette(); drawPrompt();
  return true;
}

// ============================== 渲染后处理：爆头准星提示 ==============================
function v5PostRender() {
  if (S.phase !== 'playing' || S.panel || LOCK || !world || S.sceneId === 'safehouse' || P.dead) return;
  for (const z of zombies) {
    if (z.dead) continue; const d = ZOMBIES[z.type]; const s = d.h / 1.7;
    const sx = z.x * PPM - camX; if (sx < -40 || sx > W + 40) continue;
    const hy = GY - d.h * PPM - 44;   // 头顶上方（头部区间 ≈ 身高 80% 以上）
    const dx = mouse.x - sx, dy = mouse.y - hy;
    if (dx * dx + dy * dy < 30 * 30) {
      ctx.save(); ctx.strokeStyle = Math.floor(gameT * 6) % 2 ? '#ffd54a' : '#ff8a4a'; ctx.lineWidth = 2.2;
      circle(sx, hy, 14 + Math.sin(gameT * 8) * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx - 24, hy); ctx.lineTo(sx - 11, hy); ctx.moveTo(sx + 11, hy); ctx.lineTo(sx + 24, hy); ctx.moveTo(sx, hy - 24); ctx.lineTo(sx, hy - 11); ctx.stroke();
      if (WEAPONS[S.weaponId].kind === 'gun') text(`爆头 ${Math.round(v5HeadCritChance(S.weaponId) * 100)}%`, sx, hy - 24, '#ffd54a', 12, 'center', 800);
      ctx.restore();
    }
  }
}

// ============================== 全局按键（v5） ==============================
function handleGlobalKeys() {
  if (S.phase === 'title') {
    if (justPressed.has('Enter') && S.attrLeft === 0 && S.cls) startNewRun();
    for (let i = 1; i <= 5; i++) if (justPressed.has('Digit' + i) && S.attrLeft > 0) onAction('attr_title', ATTRS[i - 1].id);
    if (justPressed.has('KeyQ')) { const i = CLASSES.findIndex(c => c.id === S.cls); S.cls = CLASSES[(i + 1) % CLASSES.length].id; Sfx.click(); }
    if (justPressed.has('ArrowLeft') || justPressed.has('ArrowRight')) { const i = CLASSES.findIndex(c => c.id === S.cls); S.cls = CLASSES[(i + (justPressed.has('ArrowRight') ? 1 : CLASSES.length - 1)) % CLASSES.length].id; Sfx.click(); }
    return;
  }
  if (S.panel) {
    if (justPressed.has('Escape')) { if (S.panel === 'enc') return; if (S.panel === 'raid') S.lastRaid = null; S.panel = null; mouse.down = false; Sfx.click(); return; }
    if (justPressed.has('KeyT') && DLG) advanceDialog();
    if (S.panel === 'char') {
      if (justPressed.has('KeyC')) { S.panel = null; mouse.down = false; Sfx.click(); return; }
      if (justPressed.has('KeyB')) { S.panel = 'talent'; Sfx.click(); return; }
    } else if (S.panel === 'talent') {
      if (justPressed.has('KeyT')) { S.panel = null; mouse.down = false; Sfx.click(); return; }
      if (justPressed.has('KeyC')) { S.panel = 'char'; Sfx.click(); return; }
    }
    return;
  }
  if (S.phase === 'dead' || S.phase === 'victory') { if (justPressed.has('Enter')) resultOk(); return; }
  if (S.phase !== 'playing') return;
  // 游玩中：C 人物面板 · T 天赋树（对话/开锁/搜刮弹窗时不打开）
  if ((justPressed.has('KeyC') || justPressed.has('Tab')) && !LOCK && !LOOTPOP && !S.enc) { S.panel = 'char'; mouse.down = false; Sfx.click(); return; }
  if (justPressed.has('KeyY') && !LOCK && !LOOTPOP && !S.enc) { S.panel = 'talent'; mouse.down = false; Sfx.click(); return; }
}

// ============================== 主循环（v5） ==============================
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts / 1000; const dt = clamp(now - lastTime, 0, 0.05) || 0; lastTime = now; gameT += dt;
  if (TOAST.t > 0) TOAST.t -= dt;
  try { update(dt); v5Tick(dt); handleGlobalKeys(); render(); v5PostRender(); } catch (err) { console.error('[UC]', err); }
  justPressed.clear();
}

// ============================== 导出 v5 API ==============================
Object.assign(window.__UC, {
  CLASSES, TALENTS, TALENT_BY_ID, V5_UNLOCK_LV, V5_REC_SCORE, V5_INTERIOR, V5_PARENT, V5_EVENTS, talentState, talentBuy, v5T,
  v5HeadCritChance, wtypeOf, meleeReachOf, meleeArcOf, v5SpawnMerchant, v5TriggerFieldEvent, v5ResetWorldForNewDay, v5OnEnterDistrict, v5ApplyClassForRun,
  drawGearIcon, drawFacilityIcon, drawClassIcon, v5UseTimeMul, v5InfectionMul, v5MeleeStamMul, v5BleedMul, v5NoiseMul, v5ThreatMul, v5LockGreenBonus, v5ReloadMul, v5MagBonus, v5ArmorBonus, v5BiteBonus,
  v5CraftMissing: v5MissingText, victory, critChance
});