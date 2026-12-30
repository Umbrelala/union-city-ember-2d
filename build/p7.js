// ============================== 界面组件 ==============================
function uiButton(id, payload, x, y, w, h, label, opts) {
  opts = opts || {};
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h && !opts.disabled;
  hot.push({ id, payload, x, y, w, h, disabled: !!opts.disabled });
  ctx.save();
  ctx.fillStyle = opts.disabled ? 'rgba(50,58,64,0.5)' : (opts.active ? 'rgba(200,160,70,0.95)' : (opts.col || 'rgba(70,92,110,0.88)'));
  rr(x, y, w, h, 7); ctx.fill();
  if (hov) { ctx.strokeStyle = 'rgba(255,232,170,0.95)'; ctx.lineWidth = 2; rr(x, y, w, h, 7); ctx.stroke(); }
  else { ctx.strokeStyle = opts.disabled ? 'rgba(100,110,120,0.3)' : 'rgba(210,225,240,0.28)'; ctx.lineWidth = 1; rr(x, y, w, h, 7); ctx.stroke(); }
  ctx.restore();
  text(label, x + w / 2, y + h / 2 + 0.5, opts.disabled ? '#7a858e' : (opts.active ? '#1a1408' : '#f2f6f9'), opts.fs || 15, 'center', 700);
}
function handleClick(mx, my) {
  for (let i = hot.length - 1; i >= 0; i--) {
    const b = hot[i]; if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      if (b.disabled) { Sfx.deny(); return true; }
      Sfx.click(); onAction(b.id, b.payload); return true;
    }
  }
  return false;
}
function armorDurabilityPct() { let s = 0, m = 0; for (const sl of ARMOR_SLOTS) { const inst = S.gear[sl]; if (!inst) continue; s += clamp(inst.dur / durMaxOf(inst), 0, 1); m++; } return m ? s / m : 1; }
function anyCount(id) { return (S.bag[id] || 0) + (S.stash[id] || 0); }
function consumeAny(id, n) { const a = Math.min(n, S.bag[id] || 0); if (a > 0) takeItem(id, a); const b = n - a; if (b > 0) takeFromStash(id, Math.min(b, S.stash[id] || 0)); }

// ============================== 面板（安全屋标签页） ==============================
const SAFE_TABS = [
  { id: 'stash', name: '仓库' }, { id: 'fac', name: '设施' }, { id: 'craft', name: '制作' }, { id: 'repair', name: '维修' },
  { id: 'mod', name: '改装' }, { id: 'bed', name: '睡眠' }, { id: 'save', name: '存档' }, { id: 'board', name: '任务板' },
  { id: 'desk', name: '属性技能' }, { id: 'map', name: '街区地图' },
  { id: 'talent', name: '天赋' }, { id: 'help', name: '数值表' }   // v5：商人老陈移到街区；新增天赋树标签
];
const PANEL_TITLES = { stash: '安全屋 · 储物箱（仓库）', fac: '安全屋 · 设施升级', craft: '工作台 · 制作', repair: '工作台 · 维修', mod: '工作台 · 武器改装', bed: '床铺 · 睡眠', save: '存档', board: '任务板 / 无线电', desk: '书桌 · 属性 / 技能 / 读书', map: '街区地图 · 选择目的地', raid: '夜袭 · 安全屋防御结算', shop: '流浪商人老陈（以物易物 · 委托 · 情报 · 精修）', char: '人物 · 属性 / 装备 / 背包 / 天赋', talent: '天赋树 · 通用 + 职业', enc: '旅途 · 随机遭遇', help: '数值表 · 难度 · 操作速查' };
const WX_NAME = { ember: '余烬飘散', ash: '落灰', rain: '冷雨', fog: '毒雾', storm: '暴雨' };
function drawPanel() {
  const px = 110, py = 36, pw = 1060, ph = 648;
  ctx.fillStyle = 'rgba(2,5,8,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(14,20,26,0.97)'; rr(px, py, pw, ph, 14); ctx.fill(); ctx.strokeStyle = 'rgba(160,190,210,0.25)'; ctx.lineWidth = 2; rr(px, py, pw, ph, 14); ctx.stroke();
  text(PANEL_TITLES[S.panel] || '', px + 28, py + 26, '#ffe2b0', 21, 'left', 800);
  if (S.panel !== 'enc') { if (S.panel !== 'map' && S.panel !== 'raid') uiButton('panel_close', null, px + pw - 104, py + 10, 86, 32, '关闭 Esc', { fs: 13 });
  else uiButton('panel_close', null, px + pw - 104, py + 10, 86, 32, S.panel === 'raid' ? '继续' : '返回 Esc', { fs: 13 }); }
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(px + 24, py + 46, pw - 48, 1.5);
  let top = py + 56;
  if (S.panel !== 'map' && S.panel !== 'raid' && S.panel !== 'enc') {
    const tw = (pw - 48) / SAFE_TABS.length;
    for (let i = 0; i < SAFE_TABS.length; i++) { const t = SAFE_TABS[i]; uiButton('safetab', t.id, px + 24 + i * tw + 2, top, tw - 4, 34, t.name, { active: S.panel === t.id, fs: 14.5 }); }
    top += 44;
  }
  const bx = px + 24, by = top, bw = pw - 48, bh = py + ph - 12 - by;
  if (S.panel === 'stash') drawStashPanel(bx, by, bw, bh);
  else if (S.panel === 'fac') drawFacPanel(bx, by, bw, bh);
  else if (S.panel === 'craft') drawCraftPanel(bx, by, bw, bh);
  else if (S.panel === 'repair') drawRepairPanel(bx, by, bw, bh);
  else if (S.panel === 'mod') drawModPanel(bx, by, bw, bh);
  else if (S.panel === 'bed') drawBedPanel(bx, by, bw, bh);
  else if (S.panel === 'save') drawSavePanel(bx, by, bw, bh);
  else if (S.panel === 'desk') drawDeskPanel(bx, by, bw, bh);
  else if (S.panel === 'board') drawBoardPanel(bx, by, bw, bh);
  else if (S.panel === 'map') drawMapPanel(bx, by, bw, bh);
  else if (S.panel === 'raid') drawRaidPanel(bx, by, bw, bh);
  else if (S.panel === 'char') drawCharPanel(bx, by, bw, bh);
  else if (S.panel === 'talent') drawTalentPanel(bx, by, bw, bh);
  else if (S.panel === 'shop') drawShopPanel(bx, by, bw, bh);
  else if (S.panel === 'enc') drawEncPanel(bx, by, bw, bh);
  else if (S.panel === 'help') drawHelpPanel(bx, by, bw, bh);
}
function matLine(extra) {
  const ks = ['parts', 'wood', 'cloth', 'chip', 'suppkit'];
  return '材料：' + ks.map(k => `${ITEMS[k].name} ${S.bag[k] || 0}`).join(' · ') + (extra ? ' · ' + extra : '');
}

// ---------- 仓库 ----------
function drawStashPanel(bx, by, bw, bh) {
  // 分类标签
  let cx = bx + 4;
  for (const c of STASH_CATS) { const w = 92; uiButton('stashcat', c.id, cx, by, w, 30, c.name, { active: S.safeCat === c.id, fs: 13 }); cx += w + 4; }
  text(matLine(), bx + bw - 4, by + 15, '#8fa0ac', 12.5, 'right', 600);
  const cat = STASH_CATS.find(c => c.id === S.safeCat) || STASH_CATS[0];
  const y0 = by + 42; const cw = 490, rx = bx + 512, rw = bw - 512;
  // 左：储物箱
  text(`储物箱 ${stashUsed()} / ${stashCap()} 格（Lv.${facLv('storage')}）`, bx + 4, y0 + 6, '#ffe2b0', 16, 'left', 800);
  text('安全屋仓库里的物资不会因死亡丢失', bx + cw, y0 + 6, '#8fa0ac', 11.5, 'right', 600);
  let y = y0 + 26; let n = 0;
  const stashList = ITEM_ORDER.filter(k => (S.stash[k] || 0) > 0 && cat.match(k));
  for (const k of stashList) {
    if (n >= 12) break; const cnt = S.stash[k] || 0;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx + 2, y, cw, 34, 6); ctx.fill();
    ctx.fillStyle = ITEMS[k].color; rr(bx + 8, y + 5, 24, 24, 5); ctx.fill(); text(ITEMS[k].short, bx + 20, y + 17.5, '#10151a', ITEMS[k].short.length > 1 ? 10 : 13, 'center', 900);
    text(`${ITEMS[k].name} × ${cnt}`, bx + 40, y + 17.5, '#e8eef2', 14, 'left', 700);
    uiButton('withdraw', k + '|1', bx + cw - 196, y + 3, 58, 28, '取 1', { fs: 12.5 });
    uiButton('withdraw', k + '|half', bx + cw - 134, y + 3, 58, 28, '取半', { fs: 12.5 });
    uiButton('withdraw', k + '|all', bx + cw - 72, y + 3, 68, 28, '全取', { fs: 12.5, col: 'rgba(90,140,110,0.9)' });
    y += 36; n++;
  }
  if (!stashList.length) text('（该分类下储物箱是空的）', bx + 8, y + 22, '#8fa0ac', 14, 'left', 600);
  else if (stashList.length > 12) text(`…还有 ${stashList.length - 12} 种物品未显示`, bx + 8, y + 12, '#8fa0ac', 12, 'left', 600);
  // 右：背包
  text(`背包 ${bagUsed()} / ${bagCap()} 格 · ${bagWeight().toFixed(1)} kg / 负重 ${carryCap()} kg`, rx + 4, y0 + 6, '#ffd66a', 15.5, 'left', 800);
  text('出门后资源只出不进，带多少自己掂量', rx + rw - 4, y0 + 6, '#8fa0ac', 11.5, 'right', 600);
  let yy = y0 + 26; n = 0;
  const bagList = ITEM_ORDER.filter(k => (S.bag[k] || 0) > 0 && cat.match(k));
  for (const k of bagList) {
    if (n >= 12) break; const cnt = S.bag[k] || 0;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, yy, rw - 2, 34, 6); ctx.fill();
    ctx.fillStyle = ITEMS[k].color; rr(rx + 6, yy + 5, 24, 24, 5); ctx.fill(); text(ITEMS[k].short, rx + 18, yy + 17.5, '#10151a', ITEMS[k].short.length > 1 ? 10 : 13, 'center', 900);
    text(`${ITEMS[k].name} × ${cnt}`, rx + 38, yy + 17.5, '#e8eef2', 14, 'left', 700);
    uiButton('deposit', k + '|1', rx + rw - 202, yy + 3, 58, 28, '存 1', { fs: 12.5 });
    uiButton('deposit', k + '|half', rx + rw - 140, yy + 3, 58, 28, '存半', { fs: 12.5 });
    uiButton('deposit', k + '|all', rx + rw - 78, yy + 3, 72, 28, '全存', { fs: 12.5, col: 'rgba(90,140,110,0.9)' });
    yy += 36; n++;
  }
  if (!bagList.length) text('（该分类下背包是空的）', rx + 8, yy + 22, '#8fa0ac', 14, 'left', 600);
  else if (bagList.length > 12) text(`…还有 ${bagList.length - 12} 种物品未显示`, rx + 8, yy + 12, '#8fa0ac', 12, 'left', 600);
}

// ---------- 设施 ----------
function drawFacPanel(bx, by, bw, bh) {
  text(matLine(), bx + 4, by + 12, '#b8c4ce', 13.5, 'left', 700);
  const risk = Math.round(S.raidRisk); const rp = Math.round(30 + clamp(S.raidRisk, 0, 100) * 0.7);
  text(`设施总分 ${facSum()}（装备评分 +${facSum() * 4}） · 夜袭风险 ${risk}% · 防御值 ${raidDefense()} / 夜袭强度 ${rp}`, bx + bw - 4, by + 12, raidDefense() >= rp ? '#7fd8a0' : '#ffb08a', 13, 'right', 700);
  const y0 = by + 32; const ch = 92;
  for (let i = 0; i < FAC_KEYS.length; i++) {
    const key = FAC_KEYS[i], def = FAC_DEFS[key], info = facUpgradeInfo(key); const y = y0 + i * (ch + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx, y, bw, ch, 10); ctx.fill();
    ctx.strokeStyle = info.ok ? 'rgba(120,220,160,0.35)' : 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; rr(bx, y, bw, ch, 10); ctx.stroke();
    // 图标 + 名称 + 等级
    ctx.fillStyle = def.col + '33'; rr(bx + 10, y + 10, 46, 46, 8); ctx.fill(); ctx.strokeStyle = def.col; ctx.lineWidth = 2; rr(bx + 10, y + 10, 46, 46, 8); ctx.stroke();
    text(def.icon, bx + 33, y + 34, def.col, 22, 'center', 900);
    text(def.name, bx + 66, y + 22, '#ffe2b0', 18, 'left', 800);
    for (let k = 0; k < FAC_MAX; k++) { ctx.fillStyle = k < info.lv ? '#e8c24a' : 'rgba(255,255,255,0.12)'; rr(bx + 66 + k * 26, y + 38, 20, 12, 3); ctx.fill(); }
    text(`Lv.${info.lv}/${FAC_MAX}`, bx + 204, y + 44, '#c8d2da', 13, 'left', 700);
    // 效果：当前 / 下一级
    const tx = bx + 278;
    if (info.ok || info.max) text(def.desc, tx, y + 16, '#8fa0ac', 12.5, 'left', 600);
    else text('✘ 缺少：' + info.reasons.join('；'), tx, y + 16, '#ff8a7a', 12.5, 'left', 700);
    text('当前：' + facEffectText(key, info.lv), tx, y + 38, '#8fd8a8', 13, 'left', 700);
    text(info.max ? '已达最高级' : '下一级：' + facEffectText(key, info.lv + 1), tx, y + 58, info.max ? '#7a868e' : '#ffe08a', 13, 'left', 700);
    // 消耗 + 门槛（材料现有数量见顶部材料栏；缺什么在上方红字逐条写明）
    let costTxt = '';
    if (!info.max) { costTxt = '消耗：' + Object.keys(info.cost).filter(k => info.cost[k] > 0).map(k => `${ITEMS[k].name}×${info.cost[k]}`).join(' · ');
      if (info.req) costTxt += ' · 门槛：' + Object.keys(info.req).map(sk => `${(SKILLS.find(x => x.id === sk) || { name: sk }).name}≥Lv.${info.req[sk]}（当前 Lv.${skillLv(sk)}）`).join('、'); }
    text(costTxt, tx, y + 78, info.max ? '#7a868e' : info.ok ? '#b8d8c0' : '#d8b0a8', 12, 'left', 600);
    uiButton('fac_up', key, bx + bw - 168, y + 22, 156, 44, info.max ? '已满级' : `升级 → Lv.${info.lv + 1}`, { disabled: info.max || !info.ok, fs: 15.5, col: 'rgba(90,140,160,0.92)' });
  }
  text('提示：升级需要工作台（制作/维修）或生存技能达标；设施也会提升装备评分（冲击高危险区门槛），并直接改善睡眠、仓库容量、制作层级、食物加工与夜袭防御。', bx + 4, by + bh - 8, '#6f8090', 12, 'left', 600);
}

// ---------- 制作 ----------
const RC_CATS = [{ cat: 'ammo', name: '弹药' }, { cat: 'med', name: '医疗' }, { cat: 'tool', name: '工具' }, { cat: 'gear', name: '装备' }, { cat: 'kitchen', name: '烹饪' }];
function craftBlockReason(r, info) { if (S.sceneId !== 'safehouse' && r.wb > 1) { info.ok = false; info.reasons.push(`需在安全屋使用 Lv.${r.wb} 工作台（这里只有临时工作台 Lv.1）`); } return info; }
function drawCraftPanel(bx, by, bw, bh) {
  const atSafe = S.sceneId === 'safehouse'; const lv = Math.max(0, Math.min(4, S.rcTab || 0));
  for (let i = 0; i < RC_CATS.length; i++) uiButton('rc_tab', i, bx + 4 + i * 126, by, 120, 32, RC_CATS[i].name, { active: lv === i, fs: 14.5 });
  const wbShow = atSafe ? facLv('workbench') : 1;
  text(`${atSafe ? '工作台' : '临时工作台'} Lv.${wbShow} · 制作技能 Lv.${skillLv('craft')} · 智力 ${S.attrs.int}`, bx + 4, by + 46, '#b8c4ce', 13, 'left', 700);
  text('成功率 = 80% + 技能/工作台溢出加成 + 智力×1.2%（上限 98%）· 失败会损耗材料', bx + bw - 4, by + 46, '#8fa0ac', 12, 'right', 600);
  const y0 = by + 64;
  if (lv < 4) {
    const list = RECIPES.filter(r => r.cat === RC_CATS[lv].cat); const rh = 52;
    for (let i = 0; i < list.length; i++) {
      const r = list[i]; const info = craftBlockReason(r, craftInfo(r)); const y = y0 + i * (rh + 4);
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx, y, bw, rh, 8); ctx.fill();
      ctx.strokeStyle = info.ok ? 'rgba(120,220,160,0.3)' : 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1; rr(bx, y, bw, rh, 8); ctx.stroke();
      text(r.name.length > 15 ? r.name.slice(0, 14) + '…' : r.name, bx + 14, y + 17, '#e8eef2', 14.5, 'left', 800);
      // 等级门槛徽章
      const b1ok = info.wbOk, b2ok = info.skOk;
      ctx.fillStyle = b1ok ? 'rgba(90,160,120,0.35)' : 'rgba(180,60,50,0.4)'; rr(bx + 14, y + 30, 82, 16, 4); ctx.fill(); text(`工作台 Lv${r.wb}`, bx + 55, y + 38, b1ok ? '#9fe8c0' : '#ff9a8a', 10.5, 'center', 800);
      ctx.fillStyle = b2ok ? 'rgba(90,160,120,0.35)' : 'rgba(180,60,50,0.4)'; rr(bx + 100, y + 30, 76, 16, 4); ctx.fill(); text(`制作 Lv${r.craft}`, bx + 138, y + 38, b2ok ? '#9fe8c0' : '#ff9a8a', 10.5, 'center', 800);
      // 消耗（逐项标出是否够）
      const cx0 = bx + 198; let ctx2 = '消耗：';
      const parts = Object.keys(r.cost).map(k => { const have = S.bag[k] || 0; return `${ITEMS[k].name}×${r.cost[k]}（有 ${have}）`; });
      text(ctx2 + parts.join(' · '), cx0, y + 17, Object.keys(info.miss).length ? '#ff9a8a' : '#b8d8c0', 12.5, 'left', 600);
      text(info.ok ? r.desc : '✘ 不可制作，缺少：' + info.reasons.join('；'), cx0, y + 37, info.ok ? '#8fa0ac' : '#ff8a7a', 12, 'left', 700);
      text(`成功率 ${Math.round(info.chance * 100)}%`, bx + bw - 238, y + 17, info.chance >= 0.99 ? '#9fe8b0' : '#ffe08a', 13, 'center', 800);
      uiButton('craft_rc', r.id, bx + bw - 118, y + 8, 108, 36, info.ok ? '制作' : '缺材料/门槛', { disabled: !info.ok, fs: info.ok ? 15 : 12, col: info.ok ? 'rgba(90,150,110,0.92)' : undefined });
    }
  } else {
    // 净水厨房：生食→熟食、脏水→净水
    text(`厨房 Lv.${facLv('kitchen')}（仅安全屋可用）· 每批产出 ${kitchenYield()} 份 · 熟食/净水恢复 ×${nf1(kitchenFoodMul())} · 需要 1 木板作燃料`, bx + 4, y0 + 6, '#9fe0b0', 13.5, 'left', 700);
    for (let i = 0; i < KITCHEN_RECIPES.length; i++) {
      const kr = KITCHEN_RECIPES[i]; const y = y0 + 26 + i * 78; const needAll = Object.assign({}, kr.in, kr.fuel);
      const miss = Object.keys(needAll).filter(k => (S.bag[k] || 0) < needAll[k]); const ok = !miss.length && atSafe;
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx, y, bw, 70, 8); ctx.fill();
      text(kr.name + `（实际 ${kitchenYield()} 份）`, bx + 14, y + 20, '#e8eef2', 15.5, 'left', 800);
      text('消耗：' + Object.keys(needAll).map(k => `${ITEMS[k].name}×${needAll[k]}（有 ${S.bag[k] || 0}）`).join(' · '), bx + 230, y + 20, miss.length ? '#ff9a8a' : '#b8d8c0', 12.5, 'left', 600);
      text(kr.desc, bx + 14, y + 45, '#8fa0ac', 12.5, 'left', 600);
      if (!ok) text(atSafe ? '✘ 缺少：' + miss.map(k => `${ITEMS[k].name}×${needAll[k] - (S.bag[k] || 0)}`).join('、') : '✘ 只能在安全屋加工', bx + bw - 144, y + 45, '#ff8a7a', 12.5, 'right', 700);
      uiButton('kcraft', kr.id, bx + bw - 130, y + 15, 118, 40, '加工', { disabled: !ok, fs: 15, col: ok ? 'rgba(90,150,110,0.92)' : undefined });
    }
    text('提示：生食/脏水直接吃（F 键）有 35%~40% 概率食物中毒（饱腹消耗×2、散布变大）；加工成熟食/净水后更安全、恢复更多，净水还能降低感染。', bx + 4, y0 + 26 + 2 * 78 + 14, '#6f8090', 12.5, 'left', 600);
  }
}

// ---------- 维修 ----------
function drawRepairPanel(bx, by, bw, bh) {
  const cap = Math.round(repairCapFrac() * 100);
  text(`工作台 Lv.${facLv('workbench')}（${S.sceneId === 'safehouse' ? '安全屋' : '临时 Lv.1'}）· 单次维修最多恢复 ${cap}% 耐久 · 零件消耗 ×${nf1(repairCostMul())}（制作技能每级 −5%）· ${matLine()}`, bx + 4, by + 12, '#b8c4ce', 13, 'left', 700);
  const y0 = by + 30;
  text('武器维修（消耗零件，修复故障并恢复耐久）', bx + 6, y0 + 6, '#c8d2da', 15, 'left', 700);
  let y = y0 + 24; let shown = 0;
  for (const id of SLOTS) {
    const w = WEAPONS[id], st = S.weapons[id]; if (!st.owned) continue; if (shown >= 10) break;
    const mx = w.kind === 'melee' ? w.durMax : 100; const miss = mx - st.dur; const cost = repairCostWeapon(id); const restore = Math.min(miss, Math.max(1, Math.ceil(mx * repairCapFrac())));
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx + 2, y, 500, 40, 8); ctx.fill();
    text(w.name, bx + 12, y + 20, '#e8eef2', 14.5, 'left', 800);
    bar(bx + 122, y + 14, 120, 12, st.dur / mx, st.dur / mx > 0.4 ? '#c9a24a' : '#d94a4a');
    text(`${Math.ceil(st.dur)}/${mx}`, bx + 250, y + 21, '#b8c4ce', 12.5, 'left', 700);
    text(miss <= 0 ? (st.jammed ? '故障' : '完好') : `+${nf1(restore)}`, bx + 318, y + 21, miss <= 0 ? '#7fd8a0' : '#8fd8ff', 12.5, 'left', 700);
    uiButton('repair_w', id, bx + 362, y + 4, 132, 32, miss <= 0 && !st.jammed ? '完好' : `维修 ${cost} 零件`, { disabled: (miss <= 0 && !st.jammed) || (S.bag.parts || 0) < cost, fs: 13 });
    y += 44; shown++;
  }
  const rx = bx + 524;
  text(`护具维修（单次最多恢复 ${cap}% 耐久，消耗零件）`, rx + 4, y0 + 6, '#c8d2da', 15, 'left', 700);
  let ay = y0 + 24;
  for (const slot of ARMOR_SLOTS) {
    const inst = S.gear[slot];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, ay, bw - 524, 62, 8); ctx.fill();
    if (!inst) { text(`${SLOT_NAMES[slot]}：空`, rx + 14, ay + 31, '#8fa0ac', 15, 'left', 600); ay += 68; continue; }
    const d = ARMOR_DEFS[inst.def]; const mx = durMaxOf(inst); const af = affixOf(inst); const cost = repairArmorCost(slot); const miss = mx - inst.dur;
    text(`${SLOT_NAMES[slot]} · ${d.name}` + (af ? ` [${AFFIXES[af].name}]` : ''), rx + 14, ay + 19, RARITY_COL[d.rarity], 15, 'left', 800);
    text(`护甲 ${d.armor} 防咬 ${d.bite} 评分 ${d.score}`, rx + 14, ay + 43, '#8fa0ac', 12, 'left', 600);
    bar(rx + 230, ay + 14, 100, 12, Math.ceil(inst.dur) / mx, inst.dur / mx > 0.4 ? '#5fb87a' : inst.dur > 0 ? '#e8b24a' : '#d94a4a');
    text(`${Math.ceil(inst.dur)}/${mx}`, rx + 230, ay + 43, '#b8c4ce', 12.5, 'left', 700);
    uiButton('repair_a', slot, rx + (bw - 524) - 118, ay + 11, 108, 40, miss <= 0 ? '完好' : `维修 ${cost} 零件`, { disabled: miss <= 0 || (S.bag.parts || 0) < cost, fs: 13 });
    ay += 68;
  }
  text('护具耐久归零会失去全部属性（背包归零容量降低）。提升工作台等级可一次修满，并减少零件消耗。', rx + 4, ay + 14, '#8fa0ac', 12.5, 'left', 600);
}

// ---------- 改装 ----------
function drawModPanel(bx, by, bw, bh) {
  const bl = benchLv();
  text(`枪械改装（需要工作台 Lv.2 且制作技能达标；当前工作台 Lv.${bl}${S.sceneId === 'safehouse' ? '' : '·临时'}）· ${matLine()}`, bx + 4, by + 12, '#c8d2da', 13, 'left', 700);
  let y = by + 34; let n = 0;
  for (const id of SLOTS) {
    const w = WEAPONS[id], st = S.weapons[id]; if (!st.owned || !w.mods || !w.mods.length) continue; if (n >= 8) break;
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx, y, bw, 54, 8); ctx.fill();
    text(w.name, bx + 14, y + 27, '#e8eef2', 16, 'left', 800);
    for (let i = 0; i < MOD_ORDER.length; i++) {
      const m = MOD_ORDER[i]; const cxx = bx + 136 + i * 216;
      if (!w.mods.includes(m)) { text('—', cxx + 100, y + 27, '#3a444c', 14, 'center', 600); continue; }
      const mdef = MODS[m]; const installed = st.mods[m];
      const needOk = !mdef.need || (S.bag[mdef.need] || 0) >= 1; const partsOk = (S.bag.parts || 0) >= (mdef.parts || 0);
      const can = !installed && bl >= 2 && skillLv('craft') >= mdef.craft && partsOk && needOk;
      const costTxt = mdef.need ? `${ITEMS[mdef.need].name}×1` : `${mdef.parts} 零件`;
      uiButton('install_mod', id + '|' + m, cxx, y + 7, 204, 40, installed ? `✓ ${mdef.name}（已装）` : `${mdef.name} · ${costTxt} · 制作Lv${mdef.craft}`, { disabled: !can, active: installed, fs: 12.5 });
      if (!installed && !can) { let why = ''; if (bl < 2) why = '工作台不足'; else if (skillLv('craft') < mdef.craft) why = '技能不足'; else if (!partsOk) why = '零件不足'; else if (!needOk) why = `缺${ITEMS[mdef.need].name}`; text('✘ ' + why, cxx + 102, y + 49, '#ff8a7a', 9.5, 'center', 700); }
    }
    y += 58; n++;
  }
  if (!n) text('还没有带改装槽的枪械', bx + 22, y + 24, '#8fa0ac', 14, 'left', 600);
  text('改装效果：瞄准镜 散布−30% · 枪托 散布−20%/后坐力−35% · 扩容弹匣 弹匣+40% · 消音器 噪音−55%（冲锋枪/步枪；需先在「制作→装备」做出「消音器零件」）', bx + 4, by + bh - 14, '#8fa0ac', 12.5, 'left', 600);
}

// ---------- 睡眠 ----------
function drawBedPanel(bx, by, bw, bh) {
  const colW = 470; const lv = facLv('bed');
  text(`床铺 Lv.${lv} · 休息消耗 ×${nf1(bedRestMul())} · 睡眠回复 ${Math.round(sleepHpFrac() * 100)}% 生命 · 饱腹消耗 ${sleepHungerCost()} · 感染 −22`, bx + 24, by + 14, '#9fd8b0', 13.5, 'left', 700);
  const rows = [['生命', `${Math.ceil(S.hp)} / ${maxHp()}`, `回复 ${Math.round(sleepHpFrac() * 100)}% 最大生命`, '#d94a44', S.hp / maxHp()], ['饱腹', `${Math.round(S.hunger)}%`, `睡眠消耗 −${sleepHungerCost()}`, '#d9903a', S.hunger / 100], ['休息', `${Math.round(S.rest)}%`, '睡醒回满 100%', '#4a9ad9', S.rest / 100], ['感染', `${Math.round(S.infection)}%`, '睡眠 −22（抗生素更快）', '#b06ad9', S.infection / 100], ['疲劳/流血', `${Math.round(S.fatigue)} / ${S.bleed}层`, '睡眠后疲劳清零、止血', '#8fa0ac', S.fatigue / 100]];
  let y = by + 52;
  rows.forEach(([k, v, d, c, p]) => { text(k, bx + 24, y - 8, '#c8d2da', 16, 'left', 800); text(v, bx + 100, y - 8, '#fff', 16, 'left', 800); text(d, bx + 230, y - 8, '#8fa0ac', 13, 'left', 600); bar(bx + 24, y + 8, colW - 24, 11, p, c); y += 44; });
  y += 6;
  // 夜袭信息
  const risk = Math.round(S.raidRisk); const rp = Math.round(30 + clamp(S.raidRisk, 0, 100) * 0.7); const def = raidDefense();
  const willRaid = S.raidRisk >= 40; const win = def >= rp;
  ctx.fillStyle = willRaid ? (win ? 'rgba(80,150,110,0.16)' : 'rgba(170,60,50,0.18)') : 'rgba(255,255,255,0.04)'; rr(bx + 18, y, colW + 12, 62, 8); ctx.fill();
  text(`夜袭风险 ${risk}% · 防御值 ${def} · 夜袭强度 ${rp}（防御工事 Lv.${facLv('defense')}）`, bx + 30, y + 18, willRaid ? (win ? '#9fe8b0' : '#ff9a8a') : '#8fa0ac', 13.5, 'left', 800);
  text(willRaid ? (win ? '⚠ 今晚大概率遭到夜袭——防御足够，击退可得经验，仓库无损。' : `⚠ 今晚可能失守：仓库约 ${Math.round(clamp(0.30 - 0.05 * facLv('defense'), 0.05, 0.3) * 100)}% 的物资会被抢走。考虑先升级防御工事。`) : '今晚估计能睡个安稳觉（风险 < 40% 不会触发夜袭；尸潮失败、死亡会推高风险）。', bx + 30, y + 42, willRaid ? (win ? '#8fd8a8' : '#ffb0a0') : '#a8b6c2', 12.5, 'left', 600);
  y += 72;
  const lines = ['· 休息度回满，生命恢复、疲劳清零、止血、感染下降', '· 街区刷新：容器 / 锁 / 设施重置（同一街区刷满 4 次后重置）', '· 任务板：已领取的任务换新，未完成的保留', '· 自动存档到浏览器本地（localStorage）', '· 死亡不删档：只丢一半随身物资；但夜袭风险会上升'];
  for (const ln of lines) { text(ln, bx + 24, y, '#a8b6c2', 13, 'left', 600); y += 21; }
  uiButton('sleep', null, bx + 24, by + bh - 66, 330, 54, '睡到天亮（回满休息 · 自动存档）', { col: 'rgba(74,130,200,0.92)', fs: 16.5 });
  uiButton('safetab', 'stash', bx + 366, by + bh - 66, 116, 54, '去仓库', { fs: 15 });
  uiButton('safetab', 'fac', bx + 490, by + bh - 66, 116, 54, '去设施', { fs: 15 });
  // 右侧：街区速览
  const rx = bx + 510, rw = bw - 510;
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, by, rw, bh, 10); ctx.fill();
  text('联合城 · 街区速览', rx + 18, by + 20, '#ffe2b0', 15.5, 'left', 800);
  let ry = by + 56;
  for (const id of DISTRICT_IDS) {
    const sc = SCENES[id]; const g = gateInfo(id); const ok = g.ok; const vis = S.visits[id] || 0;
    ctx.fillStyle = ok ? 'rgba(80,200,130,0.10)' : 'rgba(255,255,255,0.03)'; rr(rx + 12, ry - 14, rw - 24, 80, 8); ctx.fill();
    ctx.fillStyle = ok ? '#5fe08a' : '#6a7680'; circle(rx + 26, ry + 4, 5); ctx.fill();
    text(sc.name, rx + 38, ry + 2, ok ? '#e8f2ea' : '#8a949c', 14.5, 'left', 800);
    text(`危险 ${sc.danger}`, rx + 214, ry + 3, sc.danger >= 4 ? '#ff8a6a' : sc.danger >= 3 ? '#ffb24a' : '#c8d2da', 12.5, 'left', 700);
    text(`已探访 ${vis} 次 · 下次产出 ${Math.round(clamp(1 - 0.2 * Math.max(0, vis), 0.3, 1) * 100)}%`, rx + 38, ry + 25, '#8fa0ac', 12, 'left', 600);
    const reqTxt = ok ? '✔ 可进入' : '✘ ' + g.reqs.filter(r => !r.ok).map(r => r.text).join('；');
    text(reqTxt.length > 46 ? reqTxt.slice(0, 45) + '…' : reqTxt, rx + 38, ry + 47, ok ? '#7fd8a0' : '#d98a7a', 11.5, 'left', 600);
    ry += 86;
  }
}

// ---------- 存档 ----------
function drawSavePanel(bx, by, bw, bh) {
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
  const lw = 480;
  text('本地存档（浏览器 localStorage）', bx + 8, by + 16, '#ffe2b0', 17, 'left', 800);
  text(raw ? '✔ 存档存在' : '✘ 暂无存档（睡眠或撤离时会自动保存）', bx + 8, by + 44, raw ? '#7fd8a0' : '#ffb08a', 15, 'left', 800);
  if (raw) {
    let d = null; try { d = JSON.parse(raw); } catch (e) {}
    if (d) {
      const when = d.savedAt ? new Date(d.savedAt).toLocaleString() : '未知时间';
      text(`最近保存：${when} · 第 ${d.savedDay || d.day || '?'} 天 · Lv.${d.level} · 存档大小 ${(raw.length / 1024).toFixed(1)} KB`, bx + 8, by + 68, '#a8b6c2', 12.5, 'left', 600);
      let y = by + 100; let cnt = 0; for (const k of ITEM_ORDER) if ((d.stash || {})[k] > 0) cnt++;
      const rows = [['天数 / 等级', `第 ${S.day} 天 · Lv.${S.level}（经验 ${S.xp}/${xpNext()}）`], ['生命 / 饱腹 / 休息', `${Math.ceil(S.hp)}/${maxHp()} · ${Math.round(S.hunger)}% · ${Math.round(S.rest)}%`], ['装备评分', `${gearScore()}（武器 ${bestWeaponScore()} + 设施 ${facSum() * 4}）`], ['设施等级', FAC_KEYS.map(k => `${FAC_DEFS[k].name} Lv.${facLv(k)}`).join(' · ')], ['仓库', `${stashUsed()}/${stashCap()} 格 · ${cnt} 种物品`], ['剧情进度', `${S.stories.length} / ${STORIES.length} 段无线电`], ['战绩', `击杀 ${S.kills} · 开锁 ${S.locksPicked} · 尸潮 ${S.hordes} · 暗杀 ${S.stealthKills} · 背刺 ${S.backstabs} · 死亡 ${S.deaths}`], ['用时', fmtTime(S.playTime)]];
      for (const [k, v] of rows) { text(k, bx + 14, y, '#8fa0ac', 13, 'left', 600); text(v, bx + 150, y, '#e8eef2', 13, 'left', 700); y += 28; }
      y += 8;
      text('自动存档时机：睡眠后、撤离回安全屋、任务领取、制作/升级/改装、设施升级、维修后。', bx + 8, y, '#8fa0ac', 12.5, 'left', 600); y += 22;
      text('死亡不删档：只丢背包里一半未存物资，装备耐久 −25%，夜袭风险 +15。', bx + 8, y, '#8fa0ac', 12.5, 'left', 600);
    }
  }
  uiButton('save_now', null, bx + 8, by + bh - 60, 260, 50, '立即存档', { col: 'rgba(70,140,110,0.92)', fs: 16 });
  uiButton('restart_ask', null, bx + 282, by + bh - 60, 190, 50, '清空存档重新开始', { col: 'rgba(120,70,60,0.9)', fs: 13.5 });
  // 右侧说明
  const rx = bx + 512, rw = bw - 512;
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, by, rw, bh, 10); ctx.fill();
  text('存档与成长说明', rx + 18, by + 20, '#ffe2b0', 15.5, 'left', 800);
  const tips = ['· 单文件 HTML、Canvas 2D，无任何外部依赖，存档只保存在本机浏览器里。', '· 换浏览器 / 清缓存会丢失存档：重要进度可在「存档」页随时手动保存。', '· 安全屋是唯一的存档、睡眠、分配属性点、维修制作与升级设施的地点。', '· 成长闭环：搜刮/开锁/战斗/生存 → 经验 → 属性点与技能点 → 开锁/枪械/近战/生存/制作 → 更好装备 → 解锁更高危险街区 → 高级材料 → 升级设施 → 再出发。', '· 5 个街区危险等级 1~5：街角便利店 → 铁砧五金店 → 第9分局 → 圣玛丽医院 → 军事检查站；门槛 = 线索/剧情 + 装备评分 + 开锁 + 防咬 + 设施等级。', '· 死亡只丢一半未存物资，不删档；尸潮失败与死亡会推高夜袭风险（≥40% 睡眠时可能被夜袭）。'];
  let ty = by + 50; for (const tp of tips) { for (const ln of wrapLines(tp, rw - 40, 13, 600)) { text(ln, rx + 18, ty, '#b8c4ce', 13, 'left', 600); ty += 20; } ty += 8; }
}

// ---------- 属性 / 技能 / 读书 ----------
function attrNowText(id) {
  if (id === 'str') return `近战 ×${nf1(1 + S.attrs.str * 0.12 + skillLv('melee') * 0.12)} · 负重上限 ${carryCap()}kg`;
  if (id === 'con') return `生命上限 ${maxHp()} · 防咬 ${biteTotal()}（体质 +${S.attrs.con * 2}） · 饱腹消耗 ${nf1(hungerRate())}/秒`;
  if (id === 'per') return `暴击 ${(critChance() * 100).toFixed(1)}% · 搜刮额外发现 +${Math.round((0.06 + S.attrs.per * 0.03 + skillLv('survival') * 0.04) * 100)}% · 尸潮预警更早`;
  if (id === 'int') return `每级技能点 ${Math.floor(10 * (1 + S.attrs.int * 0.1))} · 开锁绿区 +${(S.attrs.int * 1.2).toFixed(1)}% · 制作成功率 +${(S.attrs.int * 1.5).toFixed(1)}%`;
  return `稀有物资 +${S.attrs.luk * 2}% · 防卡锁 +${S.attrs.luk}% · 锁内好物概率↑`;
}
function drawDeskPanel(bx, by, bw, bh) {
  const lw = 478;
  text(`属性点：${S.attrPoints}`, bx + 20, by + 20, S.attrPoints > 0 ? '#ffd66a' : '#c8d2da', 19, 'left', 800);
  text('每升 1 级 +1 点', bx + lw - 14, by + 22, '#8fa0ac', 12.5, 'right', 600);
  let y = by + 58;
  ATTRS.forEach((a) => {
    const v = S.attrs[a.id];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx + 10, y - 14, lw - 16, 60, 8); ctx.fill();
    text(a.name, bx + 22, y - 1, '#e8eef2', 17, 'left', 800); text(String(v), bx + 112, y - 2, '#ffd66a', 22, 'left', 800);
    text(a.desc, bx + 160, y - 1, '#8fa0ac', 12.5, 'left', 600);
    text('当前效果：' + attrNowText(a.id), bx + 22, y + 20, '#7fd8b0', 12, 'left', 600);
    uiButton('attr', a.id, bx + lw - 72, y - 10, 44, 46, '+', { disabled: S.attrPoints <= 0 || v >= MAX_ATTR, fs: 24, col: 'rgba(90,150,90,0.95)' });
    y += 68;
  });
  y -= 10;
  const lines = [`生命 ${Math.ceil(S.hp)}/${maxHp()} · 近战倍率 ×${nf1(1 + S.attrs.str * 0.12 + skillLv('melee') * 0.12)} · 暴击 ${(critChance() * 100).toFixed(1)}% · 搜刮额外发现 ${Math.round((0.06 + S.attrs.per * 0.03 + skillLv('survival') * 0.04) * 100)}%`,
    `负重上限 ${carryCap()}kg · 防咬 ${biteTotal()}（护具 ${gearStats().bite} + 体质 ${S.attrs.con * 2}）· 饱腹消耗 ${nf1(hungerRate())}/秒`,
    `装备评分 ${gearScore()}（武器 ${bestWeaponScore()} + 护具/背包 + 设施 ${facSum() * 4}）· 智力让每级技能点 = ${Math.floor(10 * (1 + S.attrs.int * 0.1))}`];
  for (const ln of lines) { text(ln, bx + 22, y + 4, '#a8b6c2', 12.5, 'left', 600); y += 22; }
  uiButton('readbook', null, bx + 16, by + bh - 54, 372, 46, `阅读幸存者笔记（${S.bag.book || 0} 本）· 经验 +${30 + S.attrs.int * 3}`, { disabled: (S.bag.book || 0) <= 0, fs: 14.5 });
  // 右：技能
  const rx = bx + 506, rw = bw - 506;
  text(`技能点：${S.skillPoints}`, rx + 8, by + 20, S.skillPoints > 0 ? '#ffd66a' : '#c8d2da', 19, 'left', 800);
  let sy = by + 46;
  SKILLS.forEach((sk) => {
    const cur = skillLv(sk.id); const cost = cur >= MAX_SKILL ? null : SKILL_COSTS[cur];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, sy, rw - 8, 60, 8); ctx.fill();
    text(sk.name, rx + 12, sy + 13, '#e8eef2', 16, 'left', 800);
    for (let k = 0; k < MAX_SKILL; k++) { ctx.fillStyle = k < cur ? '#e8c24a' : 'rgba(255,255,255,0.12)'; rr(rx + 106 + k * 13, sy + 7, 10, 12, 2); ctx.fill(); }
    text(`Lv.${cur}`, rx + 242, sy + 13, '#ffd66a', 14, 'left', 800);
    text(sk.desc, rx + 12, sy + 42, '#8fa0ac', 12.5, 'left', 600);
    uiButton('skill', sk.id, rx + rw - 126, sy + 8, 102, 42, cost === null ? '已满级' : `学习 ${cost}点`, { disabled: cost === null || S.skillPoints < cost, fs: 13.5 });
    sy += 66;
  });
}

// ---------- 任务板 / 无线电 ----------
function claimCheck(q) {
  if (q.claimed) return { ok: false, reason: '已领取' };
  if (q.prog < q.need) return { ok: false, reason: '进行中' };
  if (q.type === 'collect' && q.item) { if (anyCount(q.item) < q.need) return { ok: false, reason: `需持有 ${ITEMS[q.item].name}×${q.need}（现有 ${anyCount(q.item)}）` }; }
  if (q.type === 'relic' && q.item) { if (anyCount(q.item) < 1) return { ok: false, reason: `需持有 ${ITEMS[q.item].name}` }; }
  if (q.type === 'radio') { const miss = Object.keys(q.cost || {}).filter(k => anyCount(k) < q.cost[k]); if (miss.length) return { ok: false, reason: '材料不足：' + miss.map(k => `${ITEMS[k].name}×${q.cost[k] - anyCount(k)}`).join('、') }; }
  return { ok: true, reason: '' };
}
const STORY_UNLOCK_HINT = { start: '开局自带', police: '解锁街区：第 9 分局', armory: '打开警局军械柜', vault: '打开医院药品保险库', final: '接通检查站指挥所电台' };
function drawBoardPanel(bx, by, bw, bh) {
  const lw = 588;
  text('悬赏任务（每次刷新 3 个 · 目标与搜刮/开锁/战斗/尸潮真实挂钩）', bx + 8, by + 10, '#ffe2b0', 15.5, 'left', 800);
  let y = by + 26;
  S.quests.forEach((q, i) => {
    const chk = claimCheck(q); const done = q.prog >= q.need; const claimed = q.claimed; const qh = 118;
    ctx.fillStyle = claimed ? 'rgba(255,255,255,0.03)' : done ? 'rgba(90,180,120,0.12)' : 'rgba(255,255,255,0.05)'; rr(bx + 2, y, lw, qh, 10); ctx.fill();
    const dcol = q.danger >= 4 ? '#ff8a6a' : q.danger >= 3 ? '#ffb24a' : '#c8d2da';
    text(q.title, bx + 16, y + 19, claimed ? '#7a868e' : '#e8eef2', 15.5, 'left', 800);
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k < q.danger ? '#d9553a' : 'rgba(255,255,255,0.1)'; rr(bx + lw - 98 + k * 12, y + 13, 9, 9, 2); ctx.fill(); }
    text(`危险${q.danger}`, bx + lw - 132, y + 19, dcol, 12, 'left', 800);
    const tl = wrapLines(q.text, lw - 200, 12.5, 600).slice(0, 2);
    tl.forEach((ln, k2) => text(ln, bx + 16, y + 40 + k2 * 16, '#a8b6c2', 12.5, 'left', 600));
    const rew = `奖励：经验 +${q.xp} · ` + q.items.map(([k, n]) => `${ITEMS[k].name}×${n}`).join(' + ') + (q.cost ? ' · 需消耗 ' + Object.keys(q.cost).map(k => `${ITEMS[k].name}×${q.cost[k]}`).join('+') : '');
    text(rew, bx + 16, y + 80, '#c8b890', 11.5, 'left', 600);
    // 进度
    bar(bx + 16, y + 94, 290, 13, q.prog / q.need, claimed ? '#5a7a6a' : done ? '#5fe08a' : '#6fa8d8');
    text(`${q.prog} / ${q.need}`, bx + 316, y + 101, '#dfe8ee', 12.5, 'left', 700);
    if (claimed) text('已领取 —— 睡一觉后换成新任务', bx + 392, y + 101, '#7a868e', 12, 'left', 700);
    else if (!done) text('进行中', bx + 392, y + 101, '#8fa0ac', 12.5, 'left', 700);
    else if (!chk.ok) text('✘ ' + chk.reason, bx + 392, y + 101, '#ff9a7a', 11.5, 'left', 700);
    else text('✔ 目标已达成', bx + 392, y + 101, '#7fd8a0', 12.5, 'left', 700);
    if (!claimed) uiButton('quest_claim', i, bx + lw - 140, y + 64, 130, 42, done && chk.ok ? '领取奖励' : (done ? '条件不足' : '进行中'), { disabled: !(done && chk.ok), fs: 14, col: 'rgba(90,150,100,0.95)' });
    y += qh + 6;
  });
  text('提示：搜刮物资类任务领取时从背包/仓库扣除；「修复无线电」会消耗材料并解锁下一段剧情。', bx + 8, by + bh - 8, '#6f8090', 12, 'left', 600);
  // 右：无线电 / 剧情档案
  const rx = bx + 604, rw = bw - 604;
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, by, rw, bh, 10); ctx.fill();
  text(`无线电 · 档案 ${S.stories.length}/${STORIES.length}`, rx + 16, by + 20, '#9fd8ff', 16, 'left', 800);
  text(S.flags.radioFixed ? '📻 已修复 · 加密频道在线' : '📻 未修复', rx + rw - 16, by + 20, S.flags.radioFixed ? '#7fd8a0' : '#ffb08a', 12, 'right', 700);
  // 线索/钥匙汇总（简短版，避免溢出右栏）
  const clueShort = [['clue_p', '报案记录'], ['clue_h', '隔离区通行证'], ['clue_c', '频段密钥']].map(([k, n]) => `${n}${hasClue(k) ? '✔' : '✘'}`).join(' · ');
  text(`线索：${clueShort} · 电台${S.flags.radioFixed ? '✔' : '✘'} · 遗物${['relic_badge', 'relic_note', 'relic_ring'].map(k => (anyCount(k) > 0 ? '✔' : '✘')).join('')}`, rx + 16, by + 38, '#8fa0ac', 11.5, 'left', 600);
  let sy = by + 48;
  STORIES.forEach((st) => {
    const un = hasStory(st.id); const sh = 50;
    ctx.fillStyle = un ? 'rgba(90,150,200,0.14)' : 'rgba(255,255,255,0.03)'; rr(rx + 8, sy, rw - 16, sh - 4, 7); ctx.fill();
    if (un) {
      text(`《${st.title}》`, rx + 18, sy + 14, '#e8eef2', 14, 'left', 800);
      text(`${st.speaker} · ${st.freq}`, rx + 18, sy + 33, '#8fb0c8', 11.5, 'left', 600);
      uiButton('play_story', st.id, rx + rw - 86, sy + 8, 66, 30, '重播', { fs: 12.5, col: 'rgba(70,120,160,0.92)' });
    } else {
      text(`《？？？》未解锁 · 条件：${STORY_UNLOCK_HINT[st.unlock] || st.unlock}`, rx + 18, sy + 23, '#6f8090', 12, 'left', 600);
    }
    sy += sh;
  });
  sy += 4;
  // 当前频道简报
  const brief = radioBriefing(); const bl = wrapLines(brief, rw - 32, 12.5, 600);
  const maxL = Math.max(0, Math.floor((by + bh - 56 - sy) / 17)); bl.slice(0, maxL).forEach((ln, k) => text(ln, rx + 16, sy + 10 + k * 17, '#b8c4ce', 12.5, 'left', 600));
  uiButton('radio', null, rx + 16, by + bh - 44, 200, 36, S.radioUsed ? '今日已收听' : '收听频道简报（经验 +15）', { disabled: S.radioUsed, fs: 12.5, col: 'rgba(70,120,160,0.92)' });
}

// ---------- 地图 ----------
function drawMapPanel(bx, by, bw, bh) {
  const cw = 184, gap = 14; const total = DISTRICT_IDS.length * cw + (DISTRICT_IDS.length - 1) * gap; const x0 = bx + (bw - total) / 2;
  text(`你的状态：装备评分 ${gearScore()} · 防咬 ${biteTotal()} · 开锁 Lv.${skillLv('lockpick')} · 最佳武器分 ${bestWeaponScore()} · 设施 ${FAC_KEYS.map(k => FAC_DEFS[k].icon + facLv(k)).join(' ')}（总分 ${facSum()}）`, W / 2, by + 12, '#c8d2da', 14, 'center', 700);
  DISTRICT_IDS.forEach((id, i) => {
    const sc = SCENES[id]; const g = gateInfo(id); const cx = x0 + i * (cw + gap), cy = by + 30, ch = bh - 34;
    const pal = SKY_COL[id];
    const cg = ctx.createLinearGradient(0, cy, 0, cy + ch); cg.addColorStop(0, pal[0]); cg.addColorStop(0.5, pal[2]); cg.addColorStop(0.62, '#111820'); cg.addColorStop(1, '#0c1116');
    ctx.fillStyle = cg; rr(cx, cy, cw, ch, 12); ctx.fill(); ctx.strokeStyle = g.ok ? 'rgba(120,220,160,0.7)' : 'rgba(150,160,170,0.3)'; ctx.lineWidth = 2; rr(cx, cy, cw, ch, 12); ctx.stroke();
    // 小剪影
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 0; k < 5; k++) { const bh2 = 22 + ((i * 7 + k * 13) % 32); ctx.fillRect(cx + 8 + k * 34, cy + 146 - bh2, 28, bh2); }
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(cx + 2, cy + 146, cw - 4, 3);
    // 天气小图标
    const wxs = WX_NAME[sc.weather] || ''; text('天气：' + wxs, cx + cw - 12, cy + 20, 'rgba(220,230,240,0.7)', 11, 'right', 600);
    const nm = wrapLines(sc.name, cw - 20, 18, 800); nm.forEach((ln, k) => text(ln, cx + 12, cy + 26 + k * 22, '#fff2dc', 18, 'left', 800));
    let py2 = cy + 164; for (let k = 0; k < 5; k++) { ctx.fillStyle = k < sc.danger ? '#ff6a4a' : 'rgba(255,255,255,0.14)'; rr(cx + 12 + k * 19, py2, 14, 14, 3); ctx.fill(); }
    text(`危险 ${sc.danger}`, cx + 114, py2 + 7, '#ffb09a', 13.5, 'left', 800);
    let ty = py2 + 24; for (const ln of wrapLines(sc.desc, cw - 22, 12, 600)) { text(ln, cx + 12, ty, '#a8b6c2', 12, 'left', 600); ty += 15.5; }
    ty += 4; ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(cx + 12, ty, cw - 24, 1); ty += 12;
    text('进入门槛', cx + 12, ty, '#ffd66a', 13, 'left', 800); ty += 17;
    for (const r of g.reqs) { const lines = wrapLines((r.ok ? '✔ ' : '✘ ') + r.text, cw - 26, 11.5, 700); lines.forEach((ln, k) => { text(ln, cx + 12 + (k ? 11 : 0), ty, r.ok ? '#7fd8a0' : '#ff8a7a', 11.5, 'left', 700); ty += 14.5; }); ty += 2; }
    const vis = S.visits[id] || 0; const nextPct = Math.round(clamp(1 - 0.2 * Math.max(0, vis), 0.3, 1) * 100);
    text(`已探访 ${vis} 次 · 下次产出 ${nextPct}%` + (vis >= 4 ? ' · 下次重置' : ''), cx + 12, cy + ch - 72, '#8fa0ac', 11, 'left', 600);
    text(`尸潮预留 ${sc.reserve} 只 · 威胁倍率 ×${sc.threatMul}`, cx + 12, cy + ch - 56, '#8fa0ac', 11, 'left', 600);
    uiButton('travel', id, cx + 12, cy + ch - 44, cw - 24, 34, g.ok ? '出发 →' : '门槛未达成', { disabled: !g.ok, fs: 14.5, col: g.ok ? 'rgba(70,140,100,0.95)' : undefined });
  });
}

// ---------- 夜袭结算 ----------
function drawRaidPanel(bx, by, bw, bh) {
  const r = S.lastRaid; if (!r) return;
  const cx = W / 2;
  ctx.fillStyle = r.win ? 'rgba(70,140,110,0.16)' : 'rgba(170,60,50,0.18)'; rr(bx + 70, by + 10, bw - 140, bh - 20, 12); ctx.fill();
  text(r.win ? '🛡 夜袭被击退了！' : '💀 安全屋遭到夜袭——失守了', cx, by + 56, r.win ? '#8fe8b0' : '#ff8a7a', 32, 'center', 900);
  text(`第 ${r.day} 天夜晚 · 防御值 ${r.def} 对抗 夜袭强度 ${r.raidPower}（${r.win ? '防御成功' : '防线被突破'}）`, cx, by + 96, '#c8d2da', 15.5, 'center', 700);
  const aw = 520; bar(cx - aw / 2, by + 120, aw, 20, clamp(r.def / Math.max(1, Math.max(r.def, r.raidPower) * 1.1), 0, 1), '#5fb87a');
  bar(cx - aw / 2, by + 146, aw, 20, clamp(r.raidPower / Math.max(1, Math.max(r.def, r.raidPower) * 1.1), 0, 1), '#d94a4a');
  text(`防御值 ${r.def}（防御工事 Lv.${facLv('defense')}×14 + 储物箱 Lv.${facLv('storage')}×2 + 装备评分×0.04 + 背包木板×2）`, cx, by + 186, '#8fa0ac', 13, 'center', 600);
  if (r.win) {
    text(`你们打退了来袭的尸群，仓库完好无损。`, cx, by + 232, '#e8eef2', 17, 'center', 700);
    text(`奖励：经验 +${r.xp} · 夜袭风险清零（每次成功防御 +10 经验/防御工事等级）`, cx, by + 264, '#ffe08a', 15.5, 'center', 700);
  } else {
    text(`防守失败——仓库里 ${Math.round(clamp(0.30 - 0.05 * facLv('defense'), 0.05, 0.3) * 100)}% 的物资被抢走（防御工事等级越高损失越少）：`, cx, by + 228, '#e8eef2', 15.5, 'center', 700);
    const lost = (r.logged || []); if (!lost.length) text('仓库本来就是空的，只丢了些灰尘。', cx, by + 262, '#8fa0ac', 14.5, 'center', 600);
    else { let line = lost.map(([k, n]) => `${ITEMS[k].name}×${n}`).join(' · '); const ll = wrapLines('丢失：' + line, bw - 220, 14, 700); ll.slice(0, 4).forEach((ln, k2) => text(ln, cx, by + 260 + k2 * 22, '#ffb0a0', 14, 'center', 700)); }
    text(`夜袭风险回落至 20%，并降低威胁积累。升级「防御工事」可提高防御值、减少损失。`, cx, by + 372, '#8fa0ac', 13.5, 'center', 600);
  }
  text(`当前：夜袭风险 ${Math.round(S.raidRisk)}% · 防御值 ${raidDefense()} · 累计夜袭 ${S.raids} 次`, cx, by + 416, '#a8b6c2', 14, 'center', 700);
  uiButton('raid_ok', null, cx - 130, by + bh - 70, 260, 52, '天亮了，继续生存', { col: 'rgba(90,140,110,0.95)', fs: 17 });
}

// ============================== 渲染：标题 / 结算 / 提示 ==============================
function drawTitleBg() {
  const g = ctx.createLinearGradient(0, 0, 0, GY + 20); g.addColorStop(0, '#05080d'); g.addColorStop(0.5, '#0e1822'); g.addColorStop(0.85, '#1c2626'); g.addColorStop(1, '#a8682c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const mg = ctx.createRadialGradient(1000, 110, 10, 1000, 110, 150); mg.addColorStop(0, 'rgba(200,220,255,0.25)'); mg.addColorStop(1, 'rgba(200,220,255,0)'); ctx.fillStyle = mg; ctx.fillRect(840, -50, 320, 320);
  ctx.fillStyle = '#cfd9e6'; circle(1000, 110, 40); ctx.fill(); ctx.fillStyle = 'rgba(14,24,34,0.6)'; circle(984, 100, 35); ctx.fill();
  const t = gameT * 8;
  for (let i = 0; i < 26; i++) {
    const rng = mulberry32(hashStr('title' + i)); const w = 60 + rng() * 90, h = 120 + rng() * 230;
    const x = ((i * 78 - t) % (W + 200) + W + 200) % (W + 200) - 100;
    ctx.fillStyle = 'rgba(8,12,18,0.92)'; ctx.fillRect(x, GY - h + 20, w, h + 140);
    for (let k = 0; k < 5; k++) if (rng() < 0.35) { ctx.fillStyle = rng() < 0.5 ? 'rgba(255,190,110,0.3)' : 'rgba(130,170,220,0.2)'; ctx.fillRect(x + 8 + rng() * (w - 20), GY - h + 30 + rng() * (h - 60), 7, 10); }
  }
  ctx.fillStyle = '#0c1014'; ctx.fillRect(0, GY, W, H - GY); ctx.fillStyle = '#1e262c'; ctx.fillRect(0, GY, W, 4);
  for (const lx of [180, 640, 1100]) {
    ctx.fillStyle = '#1a2026'; ctx.fillRect(lx, GY - 380, 9, 380); ctx.fillRect(lx, GY - 380, 76, 8); ctx.fillStyle = '#9fc8ff'; rr(lx + 50, GY - 372, 30, 8, 3); ctx.fill();
    const lg = ctx.createLinearGradient(0, GY - 368, 0, GY); lg.addColorStop(0, 'rgba(130,190,255,0.14)'); lg.addColorStop(1, 'rgba(130,190,255,0.01)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(lx + 54, GY - 366); ctx.lineTo(lx + 84, GY - 366); ctx.lineTo(lx + 280, GY + 6); ctx.lineTo(lx - 110, GY + 6); ctx.closePath(); ctx.fill();
  }
  // 丧尸剪影（氛围装饰：步行 / 奔跑 / 厚皮 / 特殊感染者）
  for (const [zx, zs, zf, kd] of [[330, 1.15, 1, 0], [905, 0.9, -1, 1], [1180, 1.25, -1, 3], [520, 1.5, 1, 2]]) {
    ctx.save(); ctx.translate(zx + Math.sin(gameT * 0.7 + zx) * 8, GY); ctx.scale(zf * zs, zs); ctx.fillStyle = kd === 3 ? '#080305' : '#04070a';
    ctx.fillRect(-10, -44, 9, 44); ctx.fillRect(3, -44, 9, 44); rr(-15, -88, 30, 46, 6); ctx.fill(); circle(5, -99, 12); ctx.fill();
    if (kd === 2) { ctx.fillStyle = 'rgba(120,140,160,0.35)'; ctx.fillRect(-16, -84, 32, 10); ctx.fillRect(-16, -66, 32, 10); }
    if (kd === 3) { ctx.fillStyle = '#080305'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-10, -82 + k * 10); ctx.lineTo(-34, -88 + k * 11); ctx.lineTo(-10, -71 + k * 10); ctx.closePath(); ctx.fill(); } ctx.fillStyle = 'rgba(255,60,60,0.8)'; circle(9, -101, 2.5); ctx.fill(); }
    ctx.strokeStyle = kd === 3 ? '#080305' : '#04070a'; ctx.lineWidth = kd === 2 ? 10 : 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, -82); ctx.lineTo(38, -76 + Math.sin(gameT * 1.5 + zx) * 4); ctx.stroke(); ctx.restore();
  }
  for (let i = 0; i < 40; i++) { const x = ((i * 211 + 30 - gameT * (16 + (i % 5) * 9)) % (W + 80) + W + 80) % (W + 80) - 40; const y = ((i * 83 + gameT * (14 + (i % 3) * 8) + Math.sin(gameT + i) * 24) % (GY - 40) + GY - 40) % (GY - 40) + 10; ctx.fillStyle = i % 3 === 0 ? 'rgba(255,150,70,0.55)' : 'rgba(170,180,190,0.22)'; ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function drawTitle() {
  ctx.save(); ctx.shadowColor = 'rgba(255,120,40,0.55)'; ctx.shadowBlur = 24; text('逃出生天', 70, 100, '#f6ead2', 76, 'left', 900); ctx.restore();
  text('丧尸余烬', 450, 92, '#ff9a4a', 40, 'left', 900); text('2D 横版生存 RPG · 联合城垂直切片 · v4 完整版', 450, 130, '#c8d2da', 17, 'left', 700);
  text('潜行 · 搜刮弹窗 · 物理战斗 · 体力 · 武器品级词缀 · 设施升级/制作维修 · 任务与无线电 · 地图旅行遭遇 · 商人 · 三档难度', 72, 164, '#8fa0ac', 13.5, 'left', 600);
  const ax = 64, ay = 182, aw = 610, ah = 404;
  ctx.fillStyle = 'rgba(8,12,16,0.80)'; rr(ax, ay, aw, ah, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.28)'; ctx.lineWidth = 1.5; rr(ax, ay, aw, ah, 12); ctx.stroke();
  text('初始属性分配', ax + 20, ay + 28, '#ffe2b0', 20, 'left', 800);
  text(`剩余点数：${S.attrLeft} / 5`, ax + aw - 20, ay + 28, S.attrLeft > 0 ? (Math.floor(gameT * 2.5) % 2 ? '#ffd66a' : '#ffb04a') : '#7fd8a0', 17, 'right', 800);
  ATTRS.forEach((a, i) => {
    const y = ay + 52 + i * 66; const v = S.attrs[a.id];
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(ax + 14, y, aw - 28, 58, 8); ctx.fill();
    text(a.name, ax + 28, y + 19, '#e8eef2', 18, 'left', 800); text(String(v), ax + 106, y + 18, v > 0 ? '#ffd66a' : '#8fa0ac', 22, 'left', 800);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k < v ? '#e8c24a' : 'rgba(255,255,255,0.1)'; rr(ax + 150 + k * 15, y + 13, 11, 13, 3); ctx.fill(); }
    text(a.desc, ax + 28, y + 43, '#8fa0ac', 12.5, 'left', 600);
    uiButton('attr_title', a.id, ax + aw - 70, y + 9, 44, 40, '+', { disabled: S.attrLeft <= 0, fs: 24, col: 'rgba(90,150,90,0.95)' });
  });
  const bxx = 690, bw2 = 526, bh2 = 404;
  ctx.fillStyle = 'rgba(8,12,16,0.82)'; rr(bxx, ay, bw2, bh2, 12); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,180,0.2)'; ctx.lineWidth = 1.5; rr(bxx, ay, bw2, bh2, 12); ctx.stroke();
  text('5 步上手 · 生存须知', bxx + 20, ay + 26, '#ffe2b0', 19, 'left', 800);
  let ty = ay + 50;
  for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
    const st = TUTORIAL_STEPS[i]; text(st.t, bxx + 16, ty, '#ffd66a', 13, 'left', 800); ty += 16;
    for (const ln of st.lines) { for (const l of wrapLines(ln, bw2 - 34, 11, 600)) { text(l, bxx + 22, ty, '#b8c4ce', 11, 'left', 600); ty += 14; } }
    ty += 4;
  }
  // v4：难度选择（三档：生存 / 标准 / 硬核）
  const dy = ay + 296;
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(bxx + 12, dy - 16, bw2 - 24, 1);
  text(`难度选择 · 当前「${diff().name}」`, bxx + 16, dy, diff().col, 14, 'left', 800);
  const dw = (bw2 - 32 - 16) / 3;
  for (let i = 0; i < DIFF_ORDER.length; i++) { const d = DIFFS[DIFF_ORDER[i]]; uiButton('diff_set', d.id, bxx + 16 + i * (dw + 8), dy + 10, dw, 32, d.name, { active: S.difficulty === d.id, fs: 15, col: d.id === 'hard' ? 'rgba(150,70,60,0.9)' : d.id === 'easy' ? 'rgba(70,130,90,0.9)' : 'rgba(150,120,60,0.9)' }); }
  let dty = dy + 58; for (const l of wrapLines(diff().desc, bw2 - 36, 11.5, 600)) { text(l, bxx + 18, dty, '#9fb0bc', 11.5, 'left', 600); dty += 15; }
  const canStart = S.attrLeft === 0;
  uiButton('start_new', null, 64, 608, 320, 62, canStart ? '开始新生存' : `请先分配属性（剩 ${S.attrLeft} 点）`, { disabled: !canStart, fs: 21, col: 'rgba(200,120,50,0.95)' });
  const sv = hasSave();
  uiButton('continue_save', null, 404, 608, 300, 62, sv ? '继续上次存档' : '继续（暂无存档）', { disabled: !sv, fs: 19, col: 'rgba(70,120,150,0.92)' });
  text(`继续存档沿用存档内难度；新游戏使用上方选择的难度。存档保存在浏览器 localStorage`, 720, 620, '#6f8090', 12, 'left', 600);
  text('Enter：开始新生存（需分完属性）· 数字键 1~5：快速分配属性 · 点击按钮切换难度', 720, 642, '#6f8090', 12, 'left', 600);
  text('v4 新增：体力 · 武器品级词缀 · 搜刮弹窗 · 物理战斗 · 14 格武器栏 · 旅行遭遇 · 商人老陈 · 三档难度', 720, 664, '#5f7080', 11.5, 'left', 600);
}
function drawResult() {
  const r = S.result; if (!r) return;
  ctx.fillStyle = r.kind === 'death' ? 'rgba(30,4,4,0.7)' : 'rgba(4,10,14,0.7)'; ctx.fillRect(0, 0, W, H);
  const px = 290, py = 96, pw = 700, ph = 520;
  ctx.fillStyle = 'rgba(16,20,26,0.97)'; rr(px, py, pw, ph, 16); ctx.fill(); ctx.strokeStyle = r.kind === 'death' ? 'rgba(220,70,60,0.6)' : 'rgba(255,214,106,0.6)'; ctx.lineWidth = 3; rr(px, py, pw, ph, 16); ctx.stroke();
  text(r.title, px + pw / 2, py + 46, r.kind === 'death' ? '#ff8a7a' : '#ffe2a0', 34, 'center', 900);
  let ry = py + 84;
  for (const ln of wrapLines(r.sub, pw - 80, 15, 600)) { text(ln, px + 40, ry, '#b8c4ce', 15, 'left', 600); ry += 22; }
  ry += 8;
  for (const [k, v] of r.rows) {
    const big = String(v).length > 26;
    if (big) { text(k, px + 44, ry, '#8fa0ac', 14, 'left', 600); ry += 20; for (const ln of wrapLines(String(v), pw - 100, 14.5, 700)) { text(ln, px + 56, ry, '#f2f6f9', 14.5, 'left', 700); ry += 20; } ry += 6; }
    else { text(k, px + 44, ry, '#8fa0ac', 15, 'left', 600); text(String(v), px + pw - 44, ry, '#f2f6f9', 15, 'right', 700); ry += 29; }
  }
  uiButton('result_ok', null, px + pw / 2 - 254, py + ph - 76, 244, 52, r.btn, { col: 'rgba(90,140,90,0.95)', fs: 18 });
  uiButton('restart', null, px + pw / 2 + 10, py + ph - 76, 244, 52, '重新开始（清空存档）', { col: 'rgba(120,70,60,0.9)', fs: 17 });
}
function drawToast() {
  if (TOAST.t <= 0 || !TOAST.text) return;
  ctx.globalAlpha = clamp(TOAST.t / 0.35, 0, 1);
  const lines = wrapLines(TOAST.text, 980, 16, 700); ctx.font = `700 16px ${FONT}`;
  let mw = 0; for (const l of lines) mw = Math.max(mw, ctx.measureText(l).width);
  const w = Math.min(1040, mw + 48), h = lines.length * 24 + 16, x = W / 2 - w / 2, y = (S.panel || LOCK || S.phase === 'dead' || S.phase === 'victory') ? Math.max(8, H - h - 12) : 212;   // 非面板时放到预警横幅下方，避免遮挡 Boss 血条/尸潮横幅
  ctx.fillStyle = 'rgba(6,10,14,0.9)'; rr(x, y, w, h, 9); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.45)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 9); ctx.stroke();
  lines.forEach((ln, i) => text(ln, W / 2, y + 21 + i * 24, '#ffe9c0', 16, 'center', 700));
  ctx.globalAlpha = 1;
}
function render() {
  hot = [];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (S.phase === 'title') { drawTitleBg(); drawTitle(); drawToast(); return; }
  ctx.save();
  if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake * 0.5, shake * 0.5));
  if (S.sceneId === 'safehouse' || !world) drawSafehouse(); else drawDistrict();
  ctx.restore();
  // v4：拾取小弹窗画在震屏变换之外（坐标与鼠标/热区严格一致，不会随震屏抖动点不中）
  if (!S.panel && !LOCK && LOOTPOP && world && S.sceneId !== 'safehouse') drawLootPop();
  if (S.sceneId === 'safehouse' || !world) drawHurtVignette();
  if (S.phase === 'playing' || S.phase === 'victory') drawHUD();
  if (S.phase === 'playing') {
    if (LOCK) drawLockGame();
    else if (S.panel) drawPanel();
    if (DLG && !S.panel && !LOCK) drawStoryDialog();
  }
  else if (S.phase === 'dead') { ctx.fillStyle = 'rgba(20,4,4,0.4)'; ctx.fillRect(0, 0, W, H); }
  if (S.phase === 'dead' || S.phase === 'victory') drawResult();
  drawToast();
}

// ============================== 游戏逻辑：面板动作 ==============================
function benchLv() { return S.sceneId === 'safehouse' ? facLv('workbench') : 1; }
function radioBriefing() {
  if (S.flags.finalOpened) return '无线电里传来车队长的声音：“干得漂亮，幸存者。我们在东桥设有接应点——带上物资，活着走出来。”';
  if (S.flags.vaultOpened || hasClue('clue_c')) return '无线电：“军事检查站的指挥所里有一台加密电台。打开指挥所保险柜（Lv.5 电子锁，最好带电子解码器），门槛：开锁 Lv.6、装备评分 175、防咬 18、防御工事 Lv.3。”';
  if (S.flags.armoryOpened || hasClue('clue_h')) return '无线电：“圣玛丽医院药品保险库里有一份军用频段密钥。尸潮比警局凶得多——装备评分 120、防咬 12、净水厨房 Lv.2，记得带上隔离区通行证。”';
  if (S.unlocked.police) return '无线电：“第 9 分局的军械柜（Lv.4 锁）里有隔离区通行证和硬货。开锁 Lv.2、工作台 Lv.2、装备评分 75 才进得去——注意警铃。”';
  if (S.unlocked.hardware) return '无线电：“五金店的保险柜里有把消防斧，上锁的铁皮柜里常有好东西。回安全屋把任意设施升一级（设施总分≥6）就能进城中心。”';
  return '无线电沙沙作响：“这里是联合城幸存者频道。先去街角便利店搜点吃的和药，带物资撤回安全屋；攒够装备评分 36 再解锁五金店。”';
}
// 夜袭结算（防御工事系统的核心收益）：风险 ≥40% 时触发
function doNightRaid() {
  const def = raidDefense(); const raidPower = Math.round(30 + clamp(S.raidRisk, 0, 100) * 0.7);
  const win = def >= raidPower; const logged = []; let xp = 0;
  if (win) { S.raidRisk = 0; xp = 40 + facLv('defense') * 10; }
  else {
    const lossPct = clamp(0.30 - 0.05 * facLv('defense'), 0.05, 0.3);
    for (const k of ITEM_ORDER) { const n = S.stash[k] || 0; if (n <= 0) continue; const l = Math.min(n, Math.max(1, Math.ceil(n * lossPct))); S.stash[k] = n - l; if (S.stash[k] <= 0) delete S.stash[k]; logged.push([k, l]); }
    S.raidRisk = 20;
  }
  S.raids = (S.raids || 0) + 1;
  S.lastRaid = { win, def, raidPower, logged, xp, day: S.day };
  if (win) addXP(xp);
  Sfx.horde(); shake = Math.max(shake, 6);
  return win;
}
function doSleep() { const before = { day: S.day, scene: S.sceneId }; doSleepInner(); if (typeof v8AfterSleep === 'function' && S.day !== before.day) v8AfterSleep(before); }   // v8：睡醒后重置时钟/天气/Buff
function doSleepInner() {
  if (S.sceneId !== 'safehouse') return;
  const lv = facLv('bed');
  S.day += 1; S.rest = 100; S.hp = Math.min(maxHp(), Math.ceil(S.hp + maxHp() * sleepHpFrac())); S.hunger = clamp(S.hunger - sleepHungerCost(), 8, 100);
  S.infection = Math.max(0, S.infection - 22); S.bleed = 0; S.bleedT = 0; S.nausea = 0; S.fatigue = 0; S.pain = Math.max(0, S.pain - 35); S.painkiller = 0;
  v5ResetWorldForNewDay();   // v5：睡醒后全部街区 + 室内子场景的容器/锁/设施/配给重新刷新
  refreshQuests(false);
  S.radioUsed = false; S.lastRaid = null;
  let raided = false;
  if (S.raidRisk >= 40) { raided = true; doNightRaid(); }
  const ok = saveGame(); Sfx.sleep(); S.panel = raided ? 'raid' : null; P.x = 5.6; P.holdE = 0; mouse.down = false;
  if (!raided) showToast(`第 ${S.day} 天 · 天亮了。床铺 Lv.${lv}：生命 +${Math.round(maxHp() * sleepHpFrac())}、饱腹 −${sleepHungerCost()}、感染 −22` + (ok ? ' · 已自动存档' : ' · 存档失败（浏览器禁用了本地存储）') + ' · 街区物资已重新补给', 3.4);
}
function spendAttr(id) { if (typeof v13SpendAttr === 'function') return v13SpendAttr(id); if (S.attrPoints <= 0 || S.attrs[id] >= MAX_ATTR) { Sfx.deny(); return; } S.attrs[id] += 1; S.attrPoints -= 1; if (id === 'con') S.hp = Math.min(maxHp(), S.hp + 10); Sfx.good(); saveGame(); showToast(`属性提升：${ATTRS.find(a => a.id === id).name} → ${S.attrs[id]}`, 1.4); }
function learnSkill(id) { if (typeof v13LearnSkill === 'function') return v13LearnSkill(id); const cur = skillLv(id); if (cur >= MAX_SKILL) return; const cost = SKILL_COSTS[cur]; if (S.skillPoints < cost) { Sfx.deny(); showToast('技能点不足', 1.4); return; } S.skillPoints -= cost; S.skills[id] = cur + 1; Sfx.good(); saveGame(); showToast(`技能提升：${SKILLS.find(s => s.id === id).name} → Lv.${cur + 1}`, 1.6); }
function readBook() { if ((S.bag.book || 0) <= 0) { Sfx.deny(); return; } takeItem('book', 1); const xp = 30 + S.attrs.int * 3; addXP(xp); Sfx.good(); saveGame(); showToast(`读书：经验 +${xp}`, 1.6); }
function applyCraftOutput(r) {
  const out = r.out || r.id;
  if (out.startsWith('armor:')) { const def = out.slice(6); const d = ARMOR_DEFS[def]; return equipArmorInst({ def, dur: d.durMax, affix: null }); }
  if (out.startsWith('weapon:')) { return grantLoot(out.slice(7), 1) || ''; }
  if (out === 'PACK_EXT') { S.packExt = Math.min(r.maxCount || 3, (S.packExt || 0) + 1); return `背包扩容 +4 格（当前 ${bagCap()} 格）`; }
  const got = addItem(out, r.cnt || 1); return got > 0 ? `${ITEMS[out].name} ×${got}` : null;
}
// 制作：工作台等级 + 制作技能 + 材料 三重门槛；按成功率结算（失败损耗材料）
function craftRecipe(id) {
  const r = RECIPES.find(x => x.id === id); if (!r) return false;
  const info = craftBlockReason(r, craftInfo(r));
  if (!info.ok) { Sfx.deny(); showToast('无法制作：' + info.reasons.join('；'), 2.4); return false; }
  for (const k in r.cost) takeItem(k, r.cost[k]);
  if (Math.random() > info.chance) { Sfx.craftFail(); showToast(`制作失败！（成功率 ${Math.round(info.chance * 100)}%）材料已损耗——提升制作技能、工作台等级与智力可提高成功率`, 2.8); if (S.sceneId === 'safehouse') saveGame(); return false; }
  const txt = applyCraftOutput(r);
  Sfx.craft(); showToast(`制作成功：${r.name}` + (txt ? ' · ' + txt : ''), 2.0); if (S.sceneId === 'safehouse') saveGame(); return true;
}
function kitchenCraft(id) {
  const kr = KITCHEN_RECIPES.find(x => x.id === id); if (!kr) return false;
  if (S.sceneId !== 'safehouse') { Sfx.deny(); showToast('净水厨房只能在安全屋使用', 1.8); return false; }
  const needAll = Object.assign({}, kr.in, kr.fuel); const miss = Object.keys(needAll).filter(k => (S.bag[k] || 0) < needAll[k]);
  if (miss.length) { Sfx.deny(); showToast('无法加工，缺少：' + miss.map(k => `${ITEMS[k].name}×${needAll[k] - (S.bag[k] || 0)}`).join('、'), 2.2); return false; }
  const n = kitchenYield(); if (bagCanTake(kr.out, n) <= 0) { Sfx.deny(); showToast(`背包已满，放不下 ${ITEMS[kr.out].name}——先腾出格子或存入仓库`, 2.2); return false; }
  for (const k in needAll) takeItem(k, needAll[k]);
  const got = addItem(kr.out, n);
  Sfx.craft(); saveGame(); showToast(`加工完成：${ITEMS[kr.out].name} ×${got}` + (got < n ? '（背包已满，放不下更多）' : '') + ` · 厨房 Lv.${facLv('kitchen')}`, 2.2); return true;
}
// 维修：单次最多恢复 工作台对应比例（REPAIR_CAP）
function repairCostWeapon(id) {
  const w = WEAPONS[id], st = S.weapons[id]; const mx = w.kind === 'melee' ? w.durMax : 100; const miss = mx - st.dur; if (miss <= 0) return 0;
  const restore = Math.min(miss, Math.max(1, Math.ceil(mx * repairCapFrac())));
  return Math.max(1, Math.ceil(restore * 0.12 * (1 + (1 - st.dur / mx) * 0.5) * (1 - Math.min(0.3, skillLv('craft') * 0.05)) * repairCostMul()));
}
function repairArmorCost(slot) { const inst = S.gear[slot]; if (!inst) return 0; const mx = durMaxOf(inst); const miss = mx - inst.dur; if (miss <= 0) return 0; const restore = Math.min(miss, Math.max(1, Math.ceil(mx * repairCapFrac()))); return Math.max(1, Math.ceil(restore * 0.15 * (1 - Math.min(0.3, skillLv('craft') * 0.05)) * repairCostMul())); }
function doRepairWeapon(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!st || !st.owned) return;
  const mx = w.kind === 'melee' ? w.durMax : 100; if (st.dur >= mx && !st.jammed) return;
  const cost = repairCostWeapon(id); if ((S.bag.parts || 0) < cost) { Sfx.deny(); showToast(`零件不足（需要 ${cost}，有 ${S.bag.parts || 0}）`, 1.8); return; }
  takeItem('parts', cost); const before = st.dur; st.dur = Math.min(mx, st.dur + Math.max(1, Math.ceil(mx * repairCapFrac()))); st.jammed = false;
  Sfx.craft(); if (S.sceneId === 'safehouse') saveGame(); showToast(`维修完成：${w.name} 耐久 +${Math.round(st.dur - before)} → ${Math.ceil(st.dur)}/${mx}（单次上限 ${Math.round(repairCapFrac() * 100)}%，升级工作台可一次修满）`, 2.4);
}
function doRepairArmor(slot) {
  const inst = S.gear[slot]; if (!inst) return; const mx = durMaxOf(inst); if (inst.dur >= mx) return;
  const cost = repairArmorCost(slot); if ((S.bag.parts || 0) < cost) { Sfx.deny(); showToast(`零件不足（需要 ${cost}，有 ${S.bag.parts || 0}）`, 1.8); return; }
  takeItem('parts', cost); const before = inst.dur; inst.dur = Math.min(mx, inst.dur + Math.max(1, Math.ceil(mx * repairCapFrac())));
  Sfx.craft(); if (S.sceneId === 'safehouse') saveGame(); showToast(`维修完成：${ARMOR_DEFS[inst.def].name} 耐久 +${Math.round(inst.dur - before)} → ${Math.ceil(inst.dur)}/${mx}（单次上限 ${Math.round(repairCapFrac() * 100)}%）`, 2.2);
}
function installMod(wid, m) {
  const w = WEAPONS[wid], st = S.weapons[wid], md = MODS[m]; if (!st || !st.owned || st.mods[m] || !(w.mods || []).includes(m)) return;
  if (benchLv() < 2) { Sfx.deny(); showToast('改装需要 工作台 Lv.2（回安全屋升级工作台）', 1.8); return; }
  if (skillLv('craft') < md.craft) { Sfx.deny(); showToast(`需要 制作/维修 Lv.${md.craft}（当前 Lv.${skillLv('craft')}）`, 1.8); return; }
  if ((S.bag.parts || 0) < (md.parts || 0)) { Sfx.deny(); showToast(`零件不足（需要 ${md.parts}，有 ${S.bag.parts || 0}）`, 1.6); return; }
  if (md.need && (S.bag[md.need] || 0) < 1) { Sfx.deny(); showToast(`缺少「${ITEMS[md.need].name}」×1（在工作台 Lv.3 制作）`, 2.0); return; }
  if (md.parts > 0) takeItem('parts', md.parts); if (md.need) takeItem(md.need, 1);
  st.mods[m] = true; if (m === 'extmag') st.mag = Math.min(st.mag, magSize(wid)); Sfx.craft(); saveGame(); showToast(`改装完成：${w.name} 装上「${md.name}」`, 1.8);
}
function upgradeFac(key) {
  if (S.sceneId !== 'safehouse') { Sfx.deny(); showToast('设施升级只能在安全屋进行', 1.8); return; }
  const info = facUpgradeInfo(key); if (!info.ok) { Sfx.deny(); showToast('无法升级：' + info.reasons.join('；'), 2.4); return; }
  for (const k in info.cost) if (info.cost[k] > 0) takeItem(k, info.cost[k]);
  S.fac[key] = info.lv + 1; Sfx.craft(); saveGame();
  showToast(`设施升级：${FAC_DEFS[key].name} Lv.${info.lv} → Lv.${info.lv + 1} · ${facEffectText(key, info.lv + 1)}`, 3.0);
}
function claimQuest(i) {
  const q = S.quests[i]; if (!q) return; const chk = claimCheck(q); if (!chk.ok) { Sfx.deny(); showToast('还不能领取：' + chk.reason, 2.2); return; }
  if (q.type === 'collect' && q.item) consumeAny(q.item, q.need);
  if (q.type === 'radio') { for (const k in q.cost) consumeAny(k, q.cost[k]); S.flags.radioFixed = true; }
  if (q.type === 'relic' && q.item) { const fl = { relic_note: 'relicNote', relic_ring: 'relicRing', relic_badge: 'relicBadge' }[q.item]; if (fl) S.flags[fl] = true; }
  q.claimed = true; if (typeof v9SetSrc === 'function') v9SetSrc('quest'); addXP(typeof v13QuestXp === 'function' ? v13QuestXp(q.xp) : q.xp);
  const got = q.items.map(([k, n]) => grantLoot(k, n)).filter(Boolean);
  if (typeof v13TradeReward === 'function') v13TradeReward(q, got);
  if (q.type === 'radio') { const next = STORIES.find(st => !hasStory(st.id)); if (next) unlockStory(next.id); }
  checkStories();
  Sfx.levelup(); refreshQuests(false); saveGame();
  showToast(`任务完成：${q.title} · 经验 +${q.xp}` + (got.length ? ' · ' + got.join('、') : '') + (q.type === 'radio' ? ' · 无线电已修复，新频道已解锁' : ''), 2.8);
}
function useRadio() { if (S.radioUsed) return; S.radioUsed = true; addXP(15); Sfx.radio(); saveGame(); showToast('收听频道简报：经验 +15', 1.6); }
function victory() {
  S.phase = 'victory';
  S.result = { title: '逃出生天！', sub: '指挥所的保险柜里，加密电台还在工作——你接通了城外的幸存者车队。林夏一直在那台电台前等你。联合城的故事暂告一段落，但你还可以继续搜刮。', kind: 'victory',
    rows: [['通关等级', 'Lv.' + S.level], ['累计击杀', S.kills + ' 只（潜行击杀 ' + S.stealthKills + ' · 背刺 ' + S.backstabs + '）'], ['开锁成功', S.locksPicked + ' 次'], ['撑过尸潮', S.hordes + ' 次'], ['夜袭', (S.raids || 0) + ' 次'], ['存活天数', '第 ' + S.day + ' 天'], ['死亡次数', S.deaths + ' 次'], ['总用时', fmtTime(S.playTime)]], btn: '继续探索' };
  saveGame(); Sfx.levelup(); mouse.down = false;
}
function resultOk() {
  const r = S.result; S.result = null; mouse.down = false;
  if (r && r.kind === 'victory') { S.phase = 'playing'; enterScene('safehouse'); saveGame(); showToast('你带着通关的余韵回到安全屋，可以继续探索', 2.4); }
  else { P.dead = false; S.hp = Math.max(S.hp, Math.round(maxHp() * 0.45)); S.bleed = 0; S.bleedT = 0; S.phase = 'playing'; enterScene('safehouse'); saveGame(); showToast(`你在安全屋的床上醒来……丢了 ${Math.round(diff().deathLoss * 100)}% 随身物资（难度「${diff().name}」），整装再出发`, 3); }
}
function startNewRun() {
  if (S.attrLeft > 0) { Sfx.deny(); showToast('请先把 5 点属性分配完', 1.6); return; }
  v5ApplyClassForRun();
  S.hp = maxHp(); S.hunger = 100; S.rest = 100; S.stamina = stamMax(); P.stamDelay = 0; S.phase = 'playing'; S.panel = null; refreshQuests(true);
  S.stories = []; checkStories();       // 解锁开场剧情「余烬未熄」（静默入档，可在任务板重播）
  enterScene('safehouse'); saveGame(); Sfx.good();
  showToast('欢迎回到联合城。走到安全屋大门（街区地图）出发搜刮吧；任务板上有 3 个悬赏和无线电档案', 3.4);
}
function continueRun() {
  if (!loadGame()) { Sfx.deny(); showToast('没有找到可用的存档', 1.6); return; }
  if (!S.quests || !S.quests.length) refreshQuests(true);
  P.dead = false; S.phase = 'playing'; S.panel = null; S.result = null; DLG = null; dialogQueue = [];
  enterScene('safehouse'); Sfx.good();
  showToast(`继续上次存档：第 ${S.day} 天 · Lv.${S.level} · 装备评分 ${gearScore()} · 设施 ${FAC_KEYS.map(k => facLv(k)).join('/')}`, 3.0);
}
function restartGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  S = baseState(); TH.v = 0; TH.horde = false; TH.wave = 0; TH.cooldown = 0; TH.warn = false; TH.alarmPulse = 0; TH.power = true; zombies = []; world = null; LOCK = null; DLG = null; dialogQueue = []; bossRef = null;
  P.dead = false; P.x = 13.6; P.y = 0; P.vy = 0; P.onGround = true; P.reloading = false; P.holdE = 0; P.speedX = 0; P.crouch = false; P.sprint = false; P.useT = 0; P.useItem = null; P.noiseR = 0.4; P.noiseHold = 0; P.attackAnim = 0; P.pushAnim = 0; P.landT = 0;
  hurtFlash = 0; shake = 0;
  FX.floaters = []; FX.rings = []; FX.tracers = []; FX.slashes = []; FX.parts = []; FX.booms = []; FX.decals = []; camX = 0; TOAST.t = 0; mouse.down = false;
  Sfx.click();
}
function onAction(id, p) {
  if (typeof v9OnAction === 'function' && v9OnAction(id, p)) return;
  if (typeof v8OnAction === 'function' && v8OnAction(id, p)) return;   // v8 新面板动作优先分发（右键菜单 / 拆解 / 灶台 / 烹饪 / 确认卡片）
  if (typeof v7OnAction === 'function' && v7OnAction(id, p)) return;   // v7 新面板动作优先分发
  switch (id) {
    case 'v5_equip': if (!LOCK && weaponUsable(p)) { equipWeapon(p); Sfx.click(); } break;
    case 'v5_tab': S.charTab = p; mouse.down = false; break;
    case 'panel_close': if (S.panel === 'enc') break; if (S.panel === 'raid') S.lastRaid = null; S.panel = null; mouse.down = false; break;
    // —— v4 新增动作 ——
    case 'diff_set': if (DIFFS[p]) { S.difficulty = p; Sfx.click(); } break;
    // —— v5 新增动作 ——
    case 'cls_set': if (S.phase === 'title' && typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === p)) { S.cls = p; Sfx.click(); } break;
    case 'talent_buy': talentBuy(p); break;
    case 'open_char': if (!LOCK) { S.panel = S.panel === 'char' ? null : 'char'; mouse.down = false; Sfx.click(); } break;
    case 'open_talent': if (!LOCK) { S.panel = S.panel === 'talent' ? null : 'talent'; mouse.down = false; Sfx.click(); } break;
    case 'loot_take': lootTake(parseInt(p, 10)); break;
    case 'loot_all': lootTakeAll(); break;
    case 'loot_close': closePop(); break;
    case 'enc_opt': encChoose(parseInt(p, 10)); break;
    case 'enc_go': if (S.enc && S.enc.result) finishTravel(); break;
    case 'shop_buy': shopBuy(p); break;
    case 'npc_accept': npcAccept(); break;
    case 'npc_claim': npcClaim(); break;
    case 'npc_service': npcService(); break;
    case 'safetab': S.panel = p; S.lastTab = p; mouse.down = false; break;
    case 'stashcat': S.safeCat = p; break;
    case 'rc_tab': S.rcTab = p; break;
    case 'attr_title': if (S.phase === 'title' && S.attrLeft > 0 && S.attrs[p] < MAX_ATTR) { S.attrs[p] += 1; S.attrLeft -= 1; Sfx.good(); if (S.attrLeft === 0) showToast('属性分配完成，点击「开始新生存」', 1.8); } break;
    case 'start_new': startNewRun(); break;
    case 'continue_save': continueRun(); break;
    case 'sleep': doSleep(); break;
    case 'attr': spendAttr(p); break;
    case 'skill': learnSkill(p); break;
    case 'readbook': readBook(); break;
    case 'craft_rc': craftRecipe(p); break;
    case 'kcraft': kitchenCraft(p); break;
    case 'repair_w': doRepairWeapon(p); break;
    case 'repair_a': doRepairArmor(p); break;
    case 'install_mod': { const parts = p.split('|'); installMod(parts[0], parts[1]); break; }
    case 'fac_up': upgradeFac(p); break;
    case 'deposit': { const parts = p.split('|'); const k = parts[0], mode = parts[1]; const n = S.bag[k] || 0; const q = mode === '1' ? 1 : mode === 'half' ? Math.ceil(n / 2) : n; const can = addToStash(k, q); if (can > 0) { takeItem(k, can); Sfx.pickup(); saveGame(); } else { Sfx.deny(); showToast(`储物箱已满（${stashUsed()}/${stashCap()} 格）——升级储物箱可扩容`, 2.0); } break; }
    case 'withdraw': { const parts = p.split('|'); const k = parts[0], mode = parts[1]; const n = S.stash[k] || 0; const q = mode === '1' ? 1 : mode === 'half' ? Math.ceil(n / 2) : n; const can = addItem(k, q); if (can > 0) { takeFromStash(k, can); Sfx.pickup(); saveGame(); } else { Sfx.deny(); showToast(`背包已满（${bagUsed()}/${bagCap()} 格）——制作「背包扩容」或存回仓库`, 2.0); } break; }
    case 'quest_claim': claimQuest(p); break;
    case 'radio': useRadio(); break;
    case 'play_story': { const st = STORIES.find(x => x.id === p); if (st && hasStory(p)) { S.panel = null; mouse.down = false; Sfx.tick(); if (DLG) { DLG = null; } dialogQueue = [st.id]; startDialogNow(); } break; }
    case 'travel': travelTo(p); break;
    case 'save_now': { const ok = saveGame(); if (ok) { Sfx.save(); showToast('已保存到浏览器本地（localStorage）', 1.8); } else { Sfx.deny(); showToast('存档失败：浏览器禁用了本地存储', 2.0); } break; }
    case 'raid_ok': S.panel = null; S.lastRaid = null; mouse.down = false; break;
    case 'restart_ask': restartGame(); showToast('已清空存档，重新分配属性开始吧', 2.4); break;
    case 'result_ok': resultOk(); break;
    case 'restart': restartGame(); break;
  }
}

// ============================== 输入 ==============================
const PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'];
window.addEventListener('keydown', (e) => {
  initAudio();
  if (PREVENT.includes(e.code)) e.preventDefault();
  if (!keys[e.code]) justPressed.add(e.code);
  keys[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
function canvasPos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
cv.addEventListener('mousemove', (e) => { const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; });
cv.addEventListener('mousedown', (e) => {
  initAudio(); const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
  if (e.button === 0) {
    const _hadV13Menu = (typeof V13 !== 'undefined' && V13 && !!V13.menu);
    if (handleClick(p.x, p.y)) { if (_hadV13Menu && typeof V13 !== 'undefined' && V13 && V13.menu) V13.menu = null; return; }
    if (_hadV13Menu) V13.menu = null;
    if (S.panel && typeof v8PanelMissClick === 'function') v8PanelMissClick();   // v8：点空白处关闭右键菜单
    mouse.down = !(typeof S !== 'undefined' && S && S.holdUse);
    if (S.phase === 'playing' && !S.panel && !LOCK && !(typeof v13BlockAttack === 'function' && v13BlockAttack())) tryAttack();
  } else if (e.button === 2) { if (typeof v13RightClick === 'function' && v13RightClick(p.x, p.y)) return; if (S.panel) return; if (S.phase === 'playing' && !LOCK && !(typeof v13BlockAttack === 'function' && v13BlockAttack())) tryPush(); }
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => {
  // 滚轮快速切枪
  if (S.phase !== 'playing' || S.panel || LOCK) return;
  e.preventDefault();
  if (typeof v12Wheel === 'function') { v12Wheel(e); return; }   // v12：滚轮在已携带远程武器间循环（无远程时循环 徒手/近战）
  const owned = SLOTS.filter(id => S.weapons[id] && S.weapons[id].owned);
  if (owned.length < 2) return;
  let i = owned.indexOf(S.weaponId); if (i < 0) i = 0;
  i = (i + (e.deltaY > 0 ? 1 : -1) + owned.length) % owned.length;
  equipWeapon(owned[i]);
}, { passive: false });

function handleGlobalKeys() {
  if (S.phase === 'title') {
    if (justPressed.has('Enter') && S.attrLeft === 0) startNewRun();
    for (let i = 1; i <= 5; i++) if (justPressed.has('Digit' + i) && S.attrLeft > 0) onAction('attr_title', ATTRS[i - 1].id);
    return;
  }
  if (S.panel) {
    if (justPressed.has('Escape')) { if (S.panel === 'enc') return; if (S.panel === 'raid') S.lastRaid = null; S.panel = null; mouse.down = false; Sfx.click(); return; }
    if (justPressed.has('KeyT') && DLG) advanceDialog();
    return;
  }
  if (S.phase === 'dead' || S.phase === 'victory') { if (justPressed.has('Enter')) resultOk(); return; }
}

// ============================== 主循环 ==============================
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts / 1000; const dt = clamp(now - lastTime, 0, 0.05) || 0; lastTime = now; gameT += dt;
  if (TOAST.t > 0) TOAST.t -= dt;
  try { update(dt); handleGlobalKeys(); render(); } catch (err) { console.error('[UC]', err); }
  justPressed.clear();
}

// 调试 / 自动化测试接口（只读状态 + 少量测试钩子）
window.__UC = {
  get state() { return S; }, get player() { return P; }, get zombies() { return zombies; }, get world() { return world; }, get lock() { return LOCK; }, get threat() { return TH; },
  get hot() { return hot; }, get prompt() { return promptInfo; }, get cam() { return camX; }, get reserve() { return reserveLeft; }, get fx() { return FX; }, get toast() { return TOAST; },
  get dlg() { return DLG; }, get boss() { return bossRef; }, get dlgQueue() { return dialogQueue; },
  W, H, PPM, GY, SCENES, WEAPONS, ITEMS, ARMOR_DEFS, AFFIXES, MODS, RECIPES, KITCHEN_RECIPES, NODES, FIXTURES, SLOTS, SKILLS, ATTRS, DISTRICT_IDS, LOOT,
  FAC_DEFS, FAC_KEYS, FAC_COST, FAC_REQ, STASH_CAP, REPAIR_CAP, STORIES, QUEST_POOL, STASH_CATS, ZOMBIES, ZOMBIE_NAME,
  enterScene, travelTo, extract, doSleep, doNightRaid, onAction, attack: tryAttack, push: tryPush, reload: startReload, interact: onInteract, openLock, lockFailNow: () => { if (LOCK) lockFail(LOCK); }, lockSucceedNow: () => { if (LOCK) lockSucceed(LOCK); },
  addXP, addThreat, startHorde, endHorde, damageZombie, hurtPlayer, equipWeapon, addItem, grantLoot, gateInfo, gearScore, biteTotal, saveGame, loadGame,
  startNewRun, continueRun, restartGame, refreshQuests, makeZombie, summonReserve, explodeBarrel,
  craft: craftRecipe, kitchen: kitchenCraft, repairW: doRepairWeapon, repairA: doRepairArmor, installMod, upgradeFac, claimQuest, claimCheck, facUpgradeInfo, craftInfo, facEffectText,
  facLv, facSum, facSet(key, lv) { S.fac[key] = clamp(lv, 1, FAC_MAX); }, repairCapFrac, repairCostMul, repairCostWeapon, repairArmorCost, raidDefense, stashCap, bagCap, maxHp, gearScoreOf: gearScore,
  tryEat, tryHeal, applyItem, startUse, cancelUse, finishUse, startDialogNow, advanceDialog, unlockStory, checkStories, hasStory, queueDialog,
  useRadio, doRepair: null, losBlocked, hurt: hurtPlayer, die, spawnZombieAt: null,
  give(id, n) { S.bag[id] = (S.bag[id] || 0) + (n || 1); }, grantArmor, bestLockTool, lockParams,
  setPos(x) { P.x = x; }, setMouse(mx, my) { mouse.x = mx; mouse.y = my; }, mouseDown(v) { mouse.down = !!v; if (v && S.phase === 'playing' && !S.panel && !LOCK) { try { tryAttack(); } catch (e) { } } },
  clearZombies() { zombies = []; }, spawnAt(type, x) { const z = makeZombie(type, x); if (z.boss) bossRef = z; zombies.push(z); return z; },
  barrel(i) { return world ? world.fixtures.filter(f => f.type === 'barrel')[i] : null; }, node(i) { return world ? world.nodes[i] : null; }, fix(type) { return world ? world.fixtures.filter(f => f.type === type)[0] : null; }
};
