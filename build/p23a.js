// =====================================================================================
//  v19 增量层（p23a）：满包提醒彻底改为非遮挡小卡（含掉落物）/ 已装备护具不占格 /
//  武器护具掉率下调 / 搜刮列表完整道具名+拾取清单 / 工坊设施与制作面板文字排版 /
//  开局属性与职业图标化、HUD 状态图案化
// =====================================================================================

const V19B = { cardT0: 0, lastDropFull: -999 };
(function () { const b = showToast; showToast = function (t, d) { V19B.lastToast = String(t); return b(t, d); }; })();

// ---------- 1) 图标绘制：属性图案 + 职业/状态图案 ----------
function v19AttrIcon(id, cx, cy, s, col) {
  const c = col || '#ffd66a'; ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'str') {            // 哑铃
    const w = s * 0.9, h = s * 0.28;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillRect(-w / 2 - s * 0.14, -s * 0.34, s * 0.16, s * 0.68);
    ctx.fillRect(w / 2 - s * 0.02, -s * 0.34, s * 0.16, s * 0.68);
    ctx.fillRect(-w / 2 - s * 0.24, -s * 0.22, s * 0.10, s * 0.44);
    ctx.fillRect(w / 2 + s * 0.14, -s * 0.22, s * 0.10, s * 0.44);
  } else if (id === 'con') {      // 盾牌 + 十字
    ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.42, -s * 0.3); ctx.lineTo(s * 0.36, s * 0.12); ctx.lineTo(0, s * 0.5); ctx.lineTo(-s * 0.36, s * 0.12); ctx.lineTo(-s * 0.42, -s * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,26,32,0.92)'; ctx.fillRect(-s * 0.07, -s * 0.26, s * 0.14, s * 0.5); ctx.fillRect(-s * 0.22, -s * 0.1, s * 0.44, s * 0.14);
  } else if (id === 'per') {      // 眼睛
    ctx.beginPath(); ctx.ellipse ? ctx.ellipse(0, 0, s * 0.5, s * 0.3, 0, 0, Math.PI * 2) : ctx.arc(0, 0, s * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(20,26,32,0.95)'; ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s * 0.07, -s * 0.06, s * 0.06, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'int') {      // 灯泡
    ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-s * 0.16, s * 0.2, s * 0.32, s * 0.12); ctx.fillRect(-s * 0.12, s * 0.36, s * 0.24, s * 0.1);
    ctx.lineWidth = Math.max(1.4, s * 0.07); ctx.beginPath(); ctx.moveTo(0, -s * 0.52); ctx.lineTo(0, -s * 0.42); ctx.moveTo(-s * 0.42, -s * 0.1); ctx.lineTo(-s * 0.52, -s * 0.1); ctx.moveTo(s * 0.42, -s * 0.1); ctx.lineTo(s * 0.52, -s * 0.1); ctx.stroke();
  } else {                        // 幸运四叶草/星
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.2 : s * 0.5, a = -Math.PI / 2 + i * Math.PI / 5; const px = Math.cos(a) * r, py = Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function v19StatusIcon(ch, cx, cy, col) {   // 画在已填色的状态小方块上（深色图案）
  const dk = '#0e141a'; ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = dk;
  if (ch === '命') {            // 心形
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.bezierCurveTo(-8, -2, -5, -7, 0, -3); ctx.bezierCurveTo(5, -7, 8, -2, 0, 5); ctx.closePath(); ctx.fill();
  } else if (ch === '力') {     // 闪电
    ctx.beginPath(); ctx.moveTo(1.5, -7); ctx.lineTo(-3.5, 0.5); ctx.lineTo(-0.2, 0.5); ctx.lineTo(-1.5, 7); ctx.lineTo(3.8, -0.6); ctx.lineTo(0.4, -0.6); ctx.closePath(); ctx.fill();
  } else if (ch === '饱') {     // 餐叉/肉
    ctx.beginPath(); ctx.ellipse(-1.5, -1.5, 4.2, 3.6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(1.4, 0.4, 5.2, 1.9); ctx.beginPath(); ctx.arc(5.6, 0.6, 1.3, 0, Math.PI * 2); ctx.arc(5.6, 2.1, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (ch === '休') {     // 月牙
    ctx.beginPath(); ctx.arc(0, 0, 5.6, 0.6, Math.PI * 2 - 0.6, false); ctx.arc(2.6, -1.2, 4.4, Math.PI * 2 - 0.9, 0.9, true); ctx.closePath(); ctx.fill();
  } else {                      // 感染：病毒球 + 刺
    ctx.beginPath(); ctx.arc(0, 0, 3.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dk; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 3.4, Math.sin(a) * 3.4); ctx.lineTo(Math.cos(a) * 5.6, Math.sin(a) * 5.6); ctx.stroke(); }
  }
  ctx.restore();
}

// ---------- 2) 已装备的防具不再占背包格 ----------
(function () {
  const base = bagUsed;
  bagUsed = function () {
    let u = 0;
    for (const k of ITEM_ORDER) { const n = S.bag[k] || 0; if (n > 0) u += Math.ceil(n / STACK[k]); }
    u += v12WeaponGridsOwned() + v12ArmorGridsBag();     // v19：已装备护具（S.gear 各槽）不再计入占格
    return u;
  };
})();

// ---------- 3) 武器 / 护具掉率下调（LOOT / LOOT_LOCKED 及室内表统一 ×0.62） ----------
(function () {
  const isGear = (k) => k === 'armor' || (typeof WEAPONS !== 'undefined' && !!WEAPONS[k]);
  const tables = [];
  for (const k in LOOT) if (Array.isArray(LOOT[k])) tables.push(LOOT[k]);
  for (const k in LOOT_LOCKED) if (Array.isArray(LOOT_LOCKED[k])) tables.push(LOOT_LOCKED[k]);
  for (const t of tables) for (const row of t) if (row && isGear(row.k)) row.w = Math.max(1, Math.round(row.w * 0.62));
})();

// ---------- 4) 满背包掉落物拾取：不再弹全屏 V13.prompt，改底部小卡（只提醒一次） ----------
function v13PromptBagFull(d) {
  if (d) d.life = Math.max(d.life || 0, 45);
  if (gameT - V18.lastFull < 30) return;                  // 30 秒内只提醒一次
  V18.lastFull = gameT; V18.t0 = gameT;
  V18.card = { d, name: (typeof v13DropText === 'function') ? v13DropText(d) : '物品', t0: gameT };
  Sfx.deny();
}
function v18PostRender() {
  if (S.phase !== 'playing') return;
  // 手持物品提示：快捷栏正上方小胶囊
  if (S.holdUse && !S.panel && !LOCK && !P.dead) {
    const id = S.holdUse, it = ITEMS[id];
    if (it) {
      const avail = (typeof v14Avail === 'function') ? v14Avail(id) : (S.bag[id] || 0);
      const txt = `手持：${it.name} ×${avail} · 左键点击使用 / 再按数字键收回`;
      ctx.save(); ctx.font = `800 13px ${FONT}`; const tw = Math.ceil(ctx.measureText(txt).width) + 30; ctx.restore();
      const px2 = W / 2 - tw / 2, py2 = H - 122;
      ctx.fillStyle = 'rgba(12,18,24,0.9)'; rr(px2, py2, tw, 28, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(240,193,90,0.7)'; ctx.lineWidth = 1.2; rr(px2, py2, tw, 28, 8); ctx.stroke();
      text(txt, px2 + tw / 2, py2 + 19, '#ffe2a8', 13, 'center', 800);
    } else S.holdUse = null;
  }
  // 满背包提醒小卡（不暗屏 / 不拦截全屏点击）
  if (V18.card && !S.panel && S.phase === 'playing') {
    const c = V18.card; const t0 = c.t0 || V18.t0;
    if (gameT - t0 > 8) { V18.card = null; return; }
    const isDrop = !!c.d;
    const w = 560, h = isDrop ? 124 : 112, x = W / 2 - w / 2, y = H - 14 - 84 - 14 - h - 14;
    ctx.fillStyle = 'rgba(14,19,27,0.95)'; rr(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(240,160,90,0.75)'; ctx.lineWidth = 1.4; rr(x + 0.7, y + 0.7, w - 1.4, h - 1.4, 12); ctx.stroke();
    if (isDrop) {
      const d = c.d;
      if (d.wid) drawWeaponIcon(d.wid, x + 34, y + 34, 34);
      else if (d.arm) drawGearIcon('jacket', x + 34, y + 34, 32);
      else if (d.k && ITEMS[d.k]) drawItemIcon(d.k, x + 34, y + 34, 32);
      text(`背包已满 —— 「${c.name}」放不下`, x + 58, y + 28, '#ffdca8', 14.5, 'left', 800);
      text(`背包 ${bagUsed()}/${bagCap()} 格 · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg · 小提示只提醒一次，不会挡住屏幕`, x + 58, y + 47, '#9fb4c2', 11.2, 'left', 600);
      text('可在下方直接处理，或回安全屋存入储物箱 / 丢弃杂物腾格', x + 58, y + 64, 'rgba(150,170,186,0.9)', 11.2, 'left', 600);
      const bw2 = 160, bh2 = 32, by2 = y + h - bh2 - 10;
      const need = (typeof v13DropNeedGrids === 'function') ? (v13DropNeedGrids(d) || 1) : 1;
      const junk = (typeof v13FindJunk === 'function') ? v13FindJunk(need) : null;
      if (junk && junk.length) v5Btn('v19_lf_swapdrop', null, x + w - bw2 * 2 - 26, by2, bw2, bh2, '丢弃杂物并拾取', 'gold', false, 12.5);
      v5Btn('v18_lf_close', null, x + w - bw2 - 12, by2, bw2, bh2, '知道了', 'ghost', false, 12.5);
    } else {
      drawItemIcon(c.k, x + 32, y + 32, 30);
      text(`背包已满 —— 「${c.name}」还剩 ×${c.n} 带不走`, x + 54, y + 26, '#ffdca8', 14.5, 'left', 800);
      text(`背包 ${bagUsed()}/${bagCap()} 格 · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg（本次仅提醒一次）`, x + 54, y + 45, '#9fb4c2', 11.5, 'left', 600);
      const bw2 = 150, bh2 = 30, by2 = y + h - bh2 - 10;
      const junk = (typeof v13FindJunk === 'function') ? v13FindJunk(1) : null;
      if (junk) v5Btn('v18_lf_swap', null, x + w - bw2 * 2 - 24, by2, bw2, bh2, '丢弃杂物并拾取', 'gold', false, 12);
      v5Btn('v18_lf_close', null, x + w - bw2 - 12, by2, bw2, bh2, '知道了', 'ghost', false, 12);
    }
  }
}
function v18OnAction(id, p) {
  switch (id) {
    case 'v18_modw': if (p && WEAPONS[p]) { V18.modW = p; if (Sfx.click) Sfx.click(); } return true;
    case 'v18_lf_close': V18.card = null; if (Sfx.click) Sfx.click(); return true;
    case 'v18_lf_swap': {
      const c = V18.card; V18.card = null; if (!c) return true;
      let picked = null; try { picked = (typeof v13FindJunk === 'function') ? v13FindJunk(1) : null; } catch (e) { picked = null; }
      if (picked && picked.length) for (const jk of picked) { const n0 = S.bag[jk] || 0; if (n0 > 0) { delete S.bag[jk]; showToast(`丢弃「${ITEMS[jk].name}」×${n0}`, 1.4); } }
      if (picked && picked.length) Sfx.craft();
      const g = (typeof grantLootBase === 'function') ? grantLootBase(c.k, c.n) : null;
      if (g) showToast(`拾取「${c.name}」×${g}`, 1.4); else { Sfx.deny(); showToast('仍然放不下「' + c.name + '」', 1.4); }
      if (typeof saveGame === 'function') saveGame();
      return true;
    }
    case 'v19_lf_swapdrop': {
      const c = V18.card; V18.card = null; if (!c || !c.d) return true;
      const d = c.d; const need = (typeof v13DropNeedGrids === 'function') ? (v13DropNeedGrids(d) || 1) : 1;
      let picked = null; try { picked = (typeof v13FindJunk === 'function') ? v13FindJunk(need) : null; } catch (e) { picked = null; }
      if (picked && picked.length) {
        for (const jk of picked) { const n0 = S.bag[jk] || 0; if (n0 > 0) { delete S.bag[jk]; showToast(`丢弃「${ITEMS[jk].name}」×${n0}`, 1.4); } }
        Sfx.craft(); d.cool = 0;
        const r = v13PickDrop(d);
        if (r !== 'taken') { Sfx.deny(); showToast('腾出的格子仍不够，已放弃拾取', 1.6); }
        else if (typeof saveGame === 'function') saveGame();
      } else { Sfx.deny(); showToast('没有可丢弃的低价值物品，请先整理背包', 1.6); }
      return true;
    }
    case 'v18_fac_noop': return true;
  }
  return false;
}

// ---------- 5) 搜刮：全部拾取后弹出明确道具清单 ----------
(function () {
  const base = lootTakeAll;
  lootTakeAll = function () {
    const pop = LOOTPOP; if (!pop) return;
    const bag0 = Object.assign({}, S.bag); const owned0 = {}; for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) if (S.weapons[id] && S.weapons[id].owned) owned0[id] = true;
    const armN0 = (typeof v7ArmorBag === 'function' ? v7ArmorBag().length : 0); const xp0 = S.xp || 0;
    base();
    const got = [];
    for (const k of ITEM_ORDER) { const d0 = S.bag[k] || 0; if (d0 > (bag0[k] || 0)) got.push(`${ITEMS[k].name}×${d0 - (bag0[k] || 0)}`); }
    for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) if (S.weapons[id] && S.weapons[id].owned && !owned0[id]) got.push(`${WEAPONS[id].name}（新）`);
    const armN1 = (typeof v7ArmorBag === 'function' ? v7ArmorBag().length : 0); if (armN1 > armN0) got.push(`护具×${armN1 - armN0}`);
    const xpD = Math.round((S.xp || 0) - xp0); if (xpD > 0) got.push(`经验+${xpD}`);
    if (got.length) {
      const left = LOOTPOP ? (LOOTPOP.items ? LOOTPOP.items.length : 0) : 0;
      showToast(`已拾取：${got.join('、')}` + (left ? `（背包已满，容器里还剩 ${left} 件）` : ''), 2.8);
    }
  };
})();

// ---------- 6) 设施面板（覆盖 p22）：顶部材料条最多 4 个，不再压住右侧说明文字 ----------
function drawFacPanel(bx, by, bw, bh) {
  const mats = ['parts', 'wood', 'cloth', 'chip', 'ducttape', 'metal'];
  const shownM = mats.filter(k => (typeof v19Avail === 'function' ? v19Avail(k) : (S.bag[k] || 0)) > 0 || ['parts', 'wood', 'cloth', 'chip'].includes(k)).slice(0, 4);
  let mx = bx + 2;
  for (const k of shownM) {
    const av = (typeof v19Avail === 'function' ? v19Avail(k) : (S.bag[k] || 0));
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(mx, by - 2, 98, 24, 6); ctx.fill();
    drawItemIcon(k, mx + 15, by + 10, 20);
    v19TextFit(`${ITEMS[k].name} ×${av}`, mx + 28, by + 10, 68, av > 0 ? '#e8eef2' : '#6f7c88', 11.2, 700, 'left', 9);
    mx += 102;
  }
  v19TextFit(`设施总等级 ${facSum()} / 25 · 每升 1 级立刻生效 · 材料来自背包+储物箱共享池`, bx + bw - 2, by + 10, Math.max(200, bw - (mx - bx) - 16), '#8fa0ac', 11.2, 600, 'right', 9.5);
  const footH = 26;
  const y0 = by + 34, gap = 5;
  const avail = bh - 34 - footH;
  const rh = Math.max(72, Math.min(94, Math.floor((avail - (FAC_KEYS.length - 1) * gap) / FAC_KEYS.length)));
  const cx0 = bx + Math.round(bw * 0.45);
  const chipW = 92, chipStep = 95;
  const btnX = bx + bw - 132;
  for (let i = 0; i < FAC_KEYS.length; i++) {
    const key = FAC_KEYS[i]; const def = FAC_DEFS[key]; const info = facUpgradeInfo(key); const lv = info.lv;
    const y = y0 + i * (rh + gap);
    ctx.fillStyle = info.ok ? 'rgba(80,140,110,0.10)' : 'rgba(255,255,255,0.035)'; rr(bx, y, bw, rh, 10); ctx.fill();
    ctx.strokeStyle = info.ok ? 'rgba(120,220,160,0.45)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2; rr(bx, y, bw, rh, 10); ctx.stroke();
    ctx.fillStyle = def.col + '22'; rr(bx, y, 6, rh, 3); ctx.fill();
    drawFacilityIcon(key, bx + 44, y + rh / 2, Math.min(58, rh - 22), lv);
    text(def.name, bx + 84, y + 20, '#f2f6f9', 16, 'left', 800);
    for (let k = 0; k < FAC_MAX; k++) { ctx.fillStyle = k < lv ? def.col : 'rgba(255,255,255,0.10)'; rr(bx + 84 + k * 15, y + 28, 11, 9, 3); ctx.fill(); }
    text(`Lv.${lv}${lv >= FAC_MAX ? '（满级）' : ''}`, bx + 84 + FAC_MAX * 15 + 4, y + 35, def.col, 12.5, 'left', 800);
    const leftW = cx0 - (bx + 84) - 10;
    v19TextFit('当前：' + facEffectText(key, lv), bx + 84, y + rh - 24, leftW, '#9fb4c2', 11.8, 600, 'left', 9.5);
    if (!info.max) v19TextFit('升级后：' + facEffectText(key, lv + 1), bx + 84, y + rh - 7, leftW, '#9fe8b0', 11.8, 700, 'left', 9.5);
    if (info.max) { text('★ 已达到最高等级', cx0, y + rh / 2 + 2, '#ffe2a8', 15, 'left', 800); }
    else {
      let cx = cx0; let n = 0;
      for (const k in info.cost) { if (n >= 3) break; v5Chip(k, cx, y + rh * 0.20, info.cost[k], (typeof v19Avail === 'function' ? v19Avail(k) : (S.bag[k] || 0)), chipW); cx += chipStep; n++; }
      let reqOk = true;
      const reqTxt = info.req ? Object.keys(info.req).map(sk => { const ok = skillLv(sk) >= info.req[sk]; if (!ok) reqOk = false; const nm = (SKILLS.find(x => x.id === sk) || { name: sk }).name; return `${ok ? '✓' : '✘'} ${nm} Lv.${info.req[sk]}`; }).join(' · ') : '';
      const txtW = btnX - cx0 - 8;
      v19TextFit(reqTxt ? '技能门槛：' + reqTxt : '技能门槛：无', cx0, y + rh * 0.62, txtW, reqOk ? '#9fb4c2' : '#ff9e8e', 11.5, 700, 'left', 9);
      if (!info.ok) v19TextFit('✘ ' + info.reasons.join('；'), cx0, y + rh * 0.84, txtW, '#ff9e8e', 11.2, 800, 'left', 8.8);
      else v19TextFit('✔ 材料与技能均已满足（背包+储物箱共享），可以升级', cx0, y + rh * 0.84, txtW, '#9fe8a0', 11.2, 700, 'left', 8.8);
    }
    v5Btn('fac_up', key, btnX, y + rh / 2 - 21, 122, 42, info.max ? '已满级' : `升级 Lv.${lv + 1}`, 'gold', info.max || !info.ok, 15);
  }
  v19TextFit('攀爬链：高危险区（警察局/医院/检查站）掉落的 电子元件·火药·废铁·胶带 是 3~5 级设施与高级配方的必需品。', bx + 4, by + bh - 8, bw - 8, '#6f8090', 11.8, 600, 'left', 9.5);
}

try {
  Object.assign(window.__UC, {
    V19B, v13PromptBagFull, v18PostRender, v18OnAction, bagUsed, drawFacPanel,
    v19AttrIcon, v19StatusIcon, lootTakeAll
  });
} catch (e) {}