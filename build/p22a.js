// =====================================================================================
//  v18 增量层（p22a）：满包提醒一次不挡屏 / 设施·改造共享池与界面 / 材料负重下调 /
//  快捷栏图标与“拿在手上再使用” / 截图显示异常修复（HUD 经验行、左下胶囊、仓库底部）
// =====================================================================================

const V18 = { lastFull: -999, card: null, modW: null, medWorld: false, t0: 0 };

// ---------- 1) 材料负重下调（拾取不再动辄超重） ----------
try {
  for (const k in ITEMS) {
    const it = ITEMS[k]; if (!it || typeof it.weight !== 'number') continue;
    if (it.kind === 'mat') it.weight = Math.max(0.02, Math.round(it.weight * 0.42 * 100) / 100);
  }
  Object.assign(ITEMS.parts, { weight: 0.10 }); Object.assign(ITEMS.wood, { weight: 0.30 });
  Object.assign(ITEMS.metal, { weight: 0.15 }); Object.assign(ITEMS.cloth, { weight: 0.04 });
  Object.assign(ITEMS.ducttape, { weight: 0.04 }); if (ITEMS.powder) ITEMS.powder.weight = 0.06;
  Object.assign(ITEMS.chip, { weight: 0.02 }); Object.assign(ITEMS.suppkit, { weight: 0.15 });
  Object.assign(ITEMS.book, { weight: 0.15 }); if (ITEMS.herb) ITEMS.herb.weight = 0.05;
  if (ITEMS.paper) ITEMS.paper.weight = 0.02;
} catch (e) {}

// ---------- 2) 更多改造配件（制退器 / 激光指示器 / 加长枪管 / 快装弹匣 / 大弹鼓） ----------
MODS.compensator = { name: '制退器', parts: 5, craft: 2, desc: '后坐力 −30%（连射更稳）' };
MODS.laser = { name: '激光指示器', parts: 3, craft: 1, desc: '散布 −18%（腰射更准）' };
MODS.longbarrel = { name: '加长枪管', parts: 6, craft: 2, desc: '伤害 +12%，散布 −8%' };
MODS.fastloader = { name: '快装弹匣', parts: 4, craft: 1, desc: '装填时间 −25%' };
MODS.drum = { name: '大弹鼓', parts: 7, craft: 3, desc: '弹匣容量 +60%，装填 +15%' };
const V18_MOD_ORDER = ['sight', 'stock', 'extmag', 'suppressor', 'compensator', 'laser', 'longbarrel', 'fastloader', 'drum'];
try {
  const addMod = (id, arr) => { if (!WEAPONS[id]) return; const cur = WEAPONS[id].mods || []; for (const m of arr) if (!cur.includes(m)) cur.push(m); WEAPONS[id].mods = cur; };
  addMod('pistol', ['laser', 'fastloader']); addMod('silenced', ['laser', 'fastloader']);
  addMod('revolver', ['compensator']); addMod('deagle', ['compensator', 'laser']);
  addMod('shotgun', ['longbarrel', 'fastloader']); addMod('smg', ['compensator', 'drum']);
  addMod('rifle', ['longbarrel', 'compensator']); addMod('carbine', ['laser', 'drum']);
  addMod('crossbow', ['longbarrel']);
} catch (e) {}
(function () {
  if (typeof spreadOf === 'function') {
    const base = spreadOf;
    spreadOf = function (id) { let s = base(id); const st = S.weapons[id]; if (st && st.mods) { if (st.mods.laser) s *= 0.82; if (st.mods.longbarrel) s *= 0.92; } return s; };
  }
  if (typeof recoilOf === 'function') {
    const base = recoilOf;
    recoilOf = function (id) { let r = base(id); const st = S.weapons[id]; if (st && st.mods && st.mods.compensator) r *= 0.70; return r; };
  }
  if (typeof reloadTimeOf === 'function') {
    const base = reloadTimeOf;
    reloadTimeOf = function (id) { let t = base(id); const st = S.weapons[id]; if (st && st.mods) { if (st.mods.fastloader) t *= 0.75; if (st.mods.drum) t *= 1.15; } return t; };
  }
  if (typeof magSize === 'function') {
    const base = magSize;
    magSize = function (id) { let m = base(id); const w = WEAPONS[id], st = S.weapons[id]; if (w && w.kind === 'gun' && st && st.mods && st.mods.drum) m = Math.round(m * 1.6); return m; };
  }
  if (typeof damageMul === 'function') {
    const base = damageMul;
    damageMul = function (id) { let d = base(id); const st = S.weapons[id]; if (st && st.mods && st.mods.longbarrel) d *= 1.12; return d; };
  }
})();

// ---------- 3) 满背包拾取：只提醒一次，非全屏小卡不遮挡操作 ----------
function v13PromptLootFull(k, n) {
  const now = gameT;
  if (now - V18.lastFull < 40) return;       // 40 秒内只提醒一次
  V18.lastFull = now; V18.t0 = now;
  V18.card = { k, n: n || 1, name: ITEMS[k] ? ITEMS[k].name : k };
  Sfx.deny();
}
(function () {
  const base = grantLoot;
  grantLoot = function (k, n) {
    n = n || 1;
    if (ITEMS[k] && !(typeof V13_NODROP !== 'undefined' && V13_NODROP.includes(k))) {
      let can = 0; try { can = bagCanTake(k, n); } catch (e) { can = 0; }
      let got = 0;
      if (can > 0) { got = base(k, Math.min(can, n)) || 0; }
      if (got < n) {
        const left = n - got;
        if (gameT - V18.lastFull >= 40) {
          V18.lastFull = gameT; V18.t0 = gameT;
          V18.card = { k, n: left, name: ITEMS[k].name };
          Sfx.deny();
        }
        return got || null;
      }
      return got;
    }
    return base(k, n);
  };
})();

// ---------- 4) HUD 顶部面板高度与经验行位置在 p19b 中直接修订（见补丁） ----------

// ---------- 5) 设施面板（覆盖 p9b）：共享池显示 + 自适应行高不压底部说明 ----------
function drawFacPanel(bx, by, bw, bh) {
  const mats = ['parts', 'wood', 'cloth', 'chip', 'ducttape', 'metal'];
  let mx = bx + 2;
  const shownM = mats.filter(k => (typeof v19Avail === 'function' ? v19Avail(k) : (S.bag[k] || 0)) > 0 || ['parts', 'wood', 'cloth', 'chip'].includes(k));
  for (const k of shownM) {
    const av = (typeof v19Avail === 'function' ? v19Avail(k) : (S.bag[k] || 0));
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(mx, by - 2, 108, 24, 6); ctx.fill();
    drawItemIcon(k, mx + 15, by + 10, 20);
    text(`${ITEMS[k].name} ×${av}`, mx + 28, by + 10, av > 0 ? '#e8eef2' : '#6f7c88', 11.5, 'left', 700);
    mx += 114;
  }
  text(`设施总等级 ${facSum()} / 25 · 每升 1 级都会立刻生效（数值变化写在卡片上） · 材料来自背包+储物箱共享池`, bx + bw - 2, by + 10, '#8fa0ac', 11.5, 'right', 600);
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
    const sel = V18.facSel === key;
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

// ---------- 6) 武器改造面板（覆盖 p7）：按武器选择 + 更多配件 + 共享材料判定 ----------
function drawModPanel(bx, by, bw, bh) {
  const parts = (typeof v19Avail === 'function') ? v19Avail('parts') : (S.bag.parts || 0);
  const supp = (typeof v19Avail === 'function') ? v19Avail('suppkit') : (S.bag.suppkit || 0);
  const bl = benchLv();
  v19TextFit(`枪械改装 · 工作台 Lv.${bl}/4（需 Lv.2 开启）· 制作/维修 Lv.${skillLv('craft')} · 共享材料（背包+储物箱）：零件 ×${parts} · 消音器零件 ×${supp}`, bx + 2, by + 10, bw - 4, bl >= 2 ? '#c8d2da' : '#ffb08a', 13, 700, 'left', 10);
  // 可选武器
  const list = (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS).slice();
  const guns = [];
  for (const id of list) { const w = WEAPONS[id], st = S.weapons[id]; if (w && w.kind === 'gun' && st && st.owned && w.mods && w.mods.length && !guns.includes(id)) guns.push(id); }
  if (!V18.modW || !guns.includes(V18.modW)) V18.modW = guns[0] || null;
  let tx = bx + 2, ty = by + 22;
  if (!guns.length) { text('还没有可改装的枪械 —— 获取 手枪 / 冲锋枪 / 步枪 等带改装槽的枪械后解锁（材料来自 背包+储物箱 共享池）', bx + 2, ty + 28, '#8fa0ac', 13, 'left', 600); return; }
  for (const id of guns) {
    const w = WEAPONS[id], st = S.weapons[id]; const nInst = Object.keys(st.mods || {}).filter(m => st.mods[m]).length;
    const tw = Math.max(96, 34 + w.name.length * 15 + 26);
    if (tx + tw > bx + bw - 4) { tx = bx + 2; ty += 32; }
    uiButton('v18_modw', id, tx, ty, tw, 28, `${w.name} ${nInst}/${w.mods.length}`, { active: V18.modW === id, fs: 12 });
    tx += tw + 6;
  }
  ty += 36;
  const wid = V18.modW, w = WEAPONS[wid], st = S.weapons[wid];
  const wl = V18.modW;
  // 当前武器概况
  const cw = bw - 4; const cardH = 52;
  ctx.fillStyle = 'rgba(240,193,90,0.08)'; rr(bx, ty, cw, cardH, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(240,193,90,0.35)'; ctx.lineWidth = 1; rr(bx + 0.5, ty + 0.5, cw - 1, cardH - 1, 9); ctx.stroke();
  ctx.save(); ctx.translate(bx + 38, ty + cardH / 2); drawWeaponIcon(wid, 0, 0, 40); ctx.restore();
  text(`${w.name}`, bx + 74, ty + 20, '#ffe2b0', 16, 'left', 800);
  v19TextFit(`伤害 ${nf1(w.dmg * damageMul(wid))} · 弹匣 ${magSize(wid)} · 散布 ${nf1(spreadOf(wid))} · 后坐 ${nf1(recoilOf(wid))} · 装填 ${nf1(reloadTimeOf(wid))}s · 噪音 ${nf1(noiseOf(wid))}`, bx + 74, ty + 40, cw - 240, '#b8c8d4', 12, 600, 'left', 10);
  const nInst = w.mods.filter(m => st.mods && st.mods[m]).length;
  text(`已装 ${nInst}/${w.mods.length}`, bx + cw - 14, ty + 31, '#ffe2a8', 13, 'right', 800);
  ty += cardH + 10;
  // 配件卡片 2 列
  const footerH = 40;
  const areaH = (by + bh - footerH) - ty;
  const mods = w.mods.slice().sort((a, b) => V18_MOD_ORDER.indexOf(a) - V18_MOD_ORDER.indexOf(b));
  const cols = 2; const colGap = 10;
  const mw = Math.floor((cw - colGap) / cols);
  let rows = Math.ceil(mods.length / cols);
  let mh = Math.min(74, Math.floor((areaH - (rows - 1) * 8) / Math.max(1, rows))); mh = Math.max(54, mh);
  mods.forEach((m, i) => {
    const md = MODS[m]; if (!md) return;
    const cx = bx + (i % cols) * (mw + colGap), cy = ty + Math.floor(i / cols) * (mh + 8);
    const on = !!(st.mods && st.mods[m]);
    const pOk = parts >= (md.parts || 0), needOk = !md.need || ((typeof v19Avail === 'function' ? v19Avail(md.need) : (S.bag[md.need] || 0)) >= 1);
    const cOk = skillLv('craft') >= md.craft && bl >= 2;
    const canDo = !on && pOk && needOk && cOk;
    ctx.fillStyle = on ? 'rgba(90,150,115,0.13)' : canDo ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.025)'; rr(cx, cy, mw, mh, 8); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(120,220,160,0.45)' : canDo ? 'rgba(240,193,90,0.28)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1; rr(cx + 0.5, cy + 0.5, mw - 1, mh - 1, 8); ctx.stroke();
    text(md.name, cx + 12, cy + 19, on ? '#9fe8b0' : '#eef4f8', 14.5, 'left', 800);
    v19TextFit(md.desc, cx + 12, cy + 37, mw - 26, '#9fb4c2', 11.8, 600, 'left', 9.5);
    // 消耗 & 门槛
    const costTxt = `${ITEMS.parts.name} ${md.parts || 0}（${parts}）` + (md.need ? ` · ${ITEMS[md.need].name} ${supp >= 1 ? '✓' : '✗'}` : '') + ` · 需制作 Lv.${md.craft}`;
    v19TextFit(costTxt, cx + 12, cy + mh - 9, mw - 118, on ? '#7fb890' : (canDo ? '#9fe8a0' : '#ff9e8e'), 11.2, 700, 'left', 9);
    if (on) {
      ctx.fillStyle = 'rgba(110,190,140,0.28)'; rr(cx + mw - 96, cy + mh / 2 - 15, 84, 30, 7); ctx.fill();
      text('✔ 已安装', cx + mw - 54, cy + mh / 2 + 5, '#b8f0c8', 12.5, 'center', 800);
    } else {
      v5Btn('install_mod', wid + '|' + m, cx + mw - 96, cy + mh / 2 - 15, 84, 30, canDo ? '安装' : (bl < 2 ? '需工作台Lv.2' : '材料不足'), canDo ? 'gold' : 'ghost', !canDo, canDo ? 12.5 : 9.6);
    }
  });
  // 底部说明：拆两行，不重叠不截断
  const fy = by + bh - footerH + 10;
  v19TextFit('基础配件：瞄准镜 散布−30% · 枪托 散布−20%/后坐−35% · 扩容弹匣 弹匣+40% · 消音器 噪音−55%/伤害−8%', bx + 2, fy, bw - 4, '#7f93a4', 11.2, 600, 'left', 9.2);
  v19TextFit('新增配件：制退器 后坐−30% · 激光指示器 散布−18% · 加长枪管 伤害+12% · 快装弹匣 装填−25% · 大弹鼓 弹匣+60%', bx + 2, fy + 16, bw - 4, '#8fb0a0', 11.2, 700, 'left', 9.2);
}

// ---------- 7) 快捷栏：医疗/食物改为“拿在手上，左键使用” ----------
function v9QuickUse(i) {
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false;
  const sl = v9QuickSlot(i);
  if (!sl) { showToast('空槽 —— 在背包里点「绑定快捷栏」', 1.4); return false; }
  if (sl.kind === 'w') {
    if (S.weaponId === sl.id) return false;
    if (!weaponUsable(sl.id)) { Sfx.deny(); showToast(`${WEAPONS[sl.id].name} 已损坏，需要维修`, 1.4); return false; }
    equipWeapon(sl.id); return true;
  }
  const id = sl.id, it = ITEMS[id];
  if (!it) return false;
  if (it.kind !== 'food' && it.kind !== 'med' && it.kind !== 'book' && !(typeof V8_NEW_ITEMS !== 'undefined' && V8_NEW_ITEMS[id])) return false;
  if (P.useT > 0) return false;
  const avail = (typeof v14Avail === 'function') ? v14Avail(id) : (S.bag[id] || 0);
  if (avail <= 0) { Sfx.deny(); showToast(`「${it.name}」已用完`, 1.3); v9QuickEnsure(); return false; }
  if (S.holdUse === id) { S.holdUse = null; V9.qPick = 0.35; V9.qPickI = i; if (Sfx.click) Sfx.click(); showToast(`已收回「${it.name}」`, 1.2); return true; }
  S.holdUse = id; V9.qPick = 0.35; V9.qPickI = i;
  if (Sfx.click) Sfx.click();
  showToast(`已拿在手上：${it.name} ×${avail} —— 左键点击使用（再按 ${i + 1} 收回）`, 2.0);
  return true;
}
function v18UseHeld() {
  const id = S.holdUse; if (!id) return false;
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false;
  const it = ITEMS[id]; if (!it) { S.holdUse = null; return false; }
  if (P.useT > 0) { showToast('正在使用物品……', 0.9); return true; }
  const avail = (typeof v14Avail === 'function') ? v14Avail(id) : (S.bag[id] || 0);
  if (avail <= 0) { S.holdUse = null; Sfx.deny(); showToast(`「${it.name}」已用完`, 1.4); return true; }
  if (it.kind === 'food' && S.hunger >= 98) { S.holdUse = null; Sfx.deny(); showToast('饱腹已满，吃不下', 1.3); return true; }
  S.holdUse = null;
  const src = (S.bag[id] || 0) > 0 ? 'bag' : 'stash';
  if (it.kind === 'med' && typeof v17MedUrgent === 'function' && !v17MedUrgent(id)) {
    V18.medWorld = true; V17.medAsk = { id, src, name: it.name, hp: Math.round(S.hp), mh: Math.round(maxHp()) };
    if (Sfx.click) Sfx.click();
    return true;
  }
  if (typeof startUse === 'function') startUse(id);
  return true;
}
(function () {
  const base = tryAttack;
  tryAttack = function () { if (v18UseHeld()) return; return base(); };
})();

// ---------- 8) v17 医疗确认卡：支持“手持使用时在探索画面”也显示 ----------
function v17PostRender() {
  if (!V17.medAsk) { V18.medWorld = false; return; }
  if (S.phase !== 'playing' || (!S.panel && !V18.medWorld)) { V17.medAsk = null; V18.medWorld = false; return; }
  const a = V17.medAsk; const w = 580, h = 176, x = W / 2 - w / 2, y = H / 2 - h / 2 - 26;
  hot.push({ id: 'v17_noop', payload: null, x: 0, y: 0, w: W, h: H, disabled: false });
  ctx.fillStyle = 'rgba(2,4,8,0.58)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(14,19,27,0.985)'; rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(240,193,90,0.72)'; ctx.lineWidth = 1.6; rr(x + 0.8, y + 0.8, w - 1.6, h - 1.6, 14); ctx.stroke();
  drawItemIcon(a.id, x + 46, y + 44, 46);
  text(`确认使用「${a.name}」？`, x + 82, y + 34, '#ffe2b0', 17.5, 'left', 800);
  v19TextFit(`当前生命 ${a.hp}/${a.mh} · 未到临危线（生命 < 45%）—— 需要你确认后才会开始使用`, x + 82, y + 57, w - 104, 'rgba(186,202,216,0.94)', 12.2, 500, 'left', 10.5);
  text(`生命 ${a.hp}/${a.mh} · 流血 ${Math.round(S.bleed || 0)} · 感染 ${Math.round(S.infection || 0)} · 疼痛 ${Math.round(S.pain || 0)}`, x + 24, y + 96, 'rgba(150,170,186,0.95)', 12.5, 'left', 500);
  const bw2 = 200, bh2 = 44, by2 = y + h - bh2 - 16;
  v5Btn('v17_med_ok', null, x + w - bw2 * 2 - 34, by2, bw2, bh2, '确认使用', 'ok', false, 15.5);
  v5Btn('v17_med_cancel', null, x + w - bw2 - 18, by2, bw2, bh2, '取消', 'ghost', false, 15);
}

// ---------- 9) 后处理：满包小卡（不暗屏/不挡操作）+ 手持物品提示 ----------
function v18PostRender() {
  if (S.phase !== 'playing') { return; }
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
  // 满背包提醒小卡
  if (V18.card && !S.panel && S.phase === 'playing') {
    if (gameT - V18.t0 > 7) { V18.card = null; return; }
    const c = V18.card; const w = 540, h = 112, x = W / 2 - w / 2, y = H - 14 - 84 - 14 - h - 14;
    ctx.fillStyle = 'rgba(14,19,27,0.95)'; rr(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(240,160,90,0.75)'; ctx.lineWidth = 1.4; rr(x + 0.7, y + 0.7, w - 1.4, h - 1.4, 12); ctx.stroke();
    drawItemIcon(c.k, x + 32, y + 32, 30);
    text(`背包已满 —— 「${c.name}」还剩 ×${c.n} 带不走`, x + 54, y + 26, '#ffdca8', 14.5, 'left', 800);
    text(`背包 ${bagUsed()}/${bagCap()} 格 · 负重 ${nf1(bagWeight())}/${nf1(carryCap())} kg（本次仅提醒一次）`, x + 54, y + 45, '#9fb4c2', 11.5, 'left', 600);
    const bw2 = 150, bh2 = 30, by2 = y + h - bh2 - 10;
    const junk = (typeof v13FindJunk === 'function') ? v13FindJunk(1) : null;
    if (junk) v5Btn('v18_lf_swap', null, x + w - bw2 * 2 - 24, by2, bw2, bh2, '丢弃杂物并拾取', 'gold', false, 12);
    v5Btn('v18_lf_close', null, x + w - bw2 - 12, by2, bw2, bh2, '知道了', 'ghost', false, 12);
    hot.length; // 不 push 全屏遮挡热区：卡片只占自身按钮
  }
}
function v18OnAction(id, p) {
  switch (id) {
    case 'v18_modw': if (p && WEAPONS[p]) { V18.modW = p; if (Sfx.click) Sfx.click(); } return true;
    case 'v18_lf_close': V18.card = null; if (Sfx.click) Sfx.click(); return true;
    case 'v18_lf_swap': {
      const c = V18.card; V18.card = null; if (!c) return true;
      let picked = null; try { picked = (typeof v13FindJunk === 'function') ? v13FindJunk(1) : null; } catch (e) { picked = null; }
      if (picked && picked.length) {
        for (const jk of picked) { const n0 = S.bag[jk] || 0; if (n0 > 0) { delete S.bag[jk]; showToast(`丢弃「${ITEMS[jk].name}」×${n0}`, 1.4); } }
        Sfx.craft();
      }
      const g = (typeof grantLootBase === 'function') ? grantLootBase(c.k, c.n) : null;
      if (g) showToast(`拾取「${c.name}」×${g}`, 1.3); else { Sfx.deny(); showToast('仍然放不下「' + c.name + '」', 1.3); }
      if (typeof saveGame === 'function') saveGame();
      return true;
    }
    case 'v18_fac_noop': return true;
  }
  return false;
}

try {
  Object.assign(window.__UC, {
    V18, v18OnAction, v18PostRender, v18UseHeld, drawFacPanel, drawModPanel, v9QuickUse, v17PostRender,
    grantLoot, v13PromptLootFull, tryAttack, spreadOf, recoilOf, reloadTimeOf, magSize, damageMul, MODS, V18_MOD_ORDER
  });
  if (!Object.getOwnPropertyDescriptor(window.__UC, 'P')) Object.defineProperty(window.__UC, 'P', { get() { return P; } });
} catch (e) {}