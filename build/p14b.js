// =====================================================================================
//  v10 交互/规则层（p14b）：5 项修复
//   1. 野外 Tab / I 直接打开背包（世界暂停、面板事件优先，不误触攻击）
//   2. 储物箱仅安全屋可用；工坊（制作/维修/设施/改装）自动共享 背包+储物箱 材料池（先扣背包再扣储物箱）
//   3. 任务/关键道具绑定保护：死亡不掉落、不可丢弃/拆分/出售，死亡结算显示「任务道具已保留」
//   4. 生命垂危（<30% / 流血 / 感染告急）暗红脉冲 + H 一键使用最佳医疗品（可点击提示）
//   5. 轻提示 / 数值刷新沿用既有逻辑
// =====================================================================================
const V15 = { poolOn: false, medMsgT: 0, lastMed: '' };

// ---------------- 3) 任务 / 关键道具保护 ----------------
const V15_KEEP_RE = /^(clue_|relic_|key_|card_|_key|pass_|tape_|radio_|decoder|npc_|quest_|bp_kev|bp_riot)/;
function v15IsProtected(k) {
  const it = ITEMS[k]; if (!it) return false;
  const kd = it.kind;
  if (kd === 'quest' || kd === 'key' || kd === 'clue' || kd === 'story' || kd === 'relic') return true;
  if (V15_KEEP_RE.test(k)) return true;
  // 明确排除普通图纸以外的制作材料（材料可丢）
  return false;
}

// ---------------- 2) 储物箱：仅安全屋；工坊材料池 = 背包 + 储物箱 ----------------
function v15AtStash() { return S.sceneId === 'safehouse'; }
const V15_POOL_PANELS = ['craft', 'repair', 'fac', 'mod'];
function v15PoolEnter() {
  if (V15.poolOn || S.sceneId !== 'safehouse' || !S.stash) return;
  const rec = {};
  for (const k in S.stash) {
    if ((S.stash[k] || 0) > 0 && ITEMS[k] && (ITEMS[k].kind === 'mat' || (typeof v14FoodShared === 'function' && ITEMS[k].kind === 'food'))) { rec[k] = { b: S.bag[k] || 0, s: S.stash[k] }; S.bag[k] = rec[k].b + rec[k].s; S.stash[k] = 0; }
  }
  V15.poolRec = rec; V15.poolOn = true;
}
function v15PoolExit() {
  if (!V15.poolOn) return;
  const rec = V15.poolRec || {};
  for (const k in rec) {
    const rem = S.bag[k] || 0; const b = Math.min(rec[k].b, rem);
    if (b > 0) S.bag[k] = b; else delete S.bag[k];
    const s = rem - b; if (s > 0) S.stash[k] = s; else delete S.stash[k];
  }
  V15.poolRec = null; V15.poolOn = false;
}
// 每帧渲染开头调用：安全屋工坊面板打开 → 池化；离开面板/离开安全屋 → 还原
function v15PoolTick() {
  const want = S.phase === 'playing' && S.sceneId === 'safehouse' && V15_POOL_PANELS.includes(S.panel);
  if (want && !V15.poolOn) v15PoolEnter();
  else if (!want && V15.poolOn) v15PoolExit();
}
// 工坊面板里回填“背包 + 储物箱”的扣款归属（先背包后储物箱由 exit 自动完成）

// ---------------- 4) 生命垂危：最佳医疗品选择 + H 一键使用 ----------------
function v15MedInfo() {
  if (P.dead) return null;
  const hpLow = S.hp < maxHp() * 0.3;
  const crit = hpLow || S.bleed > 0 || S.infection >= 85;
  if (!crit) return null;
  const has = (id) => (typeof v14Avail === 'function' ? v14Avail(id) : (S.bag[id] || 0)) > 0;
  let id = null;
  if (S.hp < maxHp() * 0.72 && has('medkit')) id = 'medkit';
  else if (S.bleed > 0 && has('bandage')) id = 'bandage';
  else if (S.infection >= 70 && has('anti')) id = 'anti';
  else if (S.infection >= 70 && has('disinf')) id = 'disinf';
  else if (has('medkit')) id = 'medkit';
  else if (has('bandage')) id = 'bandage';
  else { for (const f of ['dish_feast', 'dish_stew', 'dish_soup', 'cooked', 'food', 'cleanwater']) if (has(f)) { id = f; break; } }
  return { id, name: id ? ITEMS[id].name : '', n: id ? (S.bag[id] || 0) : 0, hpLow, bleed: S.bleed > 0, inf: S.infection >= 85, crit };
}
function v15UseBestMed() {
  if (S.phase !== 'playing' || S.panel || LOCK || P.dead) return false;
  if (P.useT > 0) { showToast('正在使用物品……', 1.0); return false; }
  const m = v15MedInfo(); if (!m || !m.id) { showToast('无医疗品！撤离或寻找绷带 / 急救包', 1.8); Sfx.deny && Sfx.deny(); return false; }
  const ok = startUse(m.id); if (ok) { V15.medMsgT = 0.8; V15.lastMed = m.id; }
  return !!ok;
}
function v15OnAction(id, p) {
  if (id === 'v15_med') { v15UseBestMed(); return true; }
  return false;
}
function v15DrawMedPrompt() {
  const m = v15MedInfo(); if (!m) return;
  const pulse = 0.62 + 0.38 * Math.abs(Math.sin(gameT * 4.2));
  const txt = m.id ? `生命垂危！按 H 使用 ${m.name}（剩余 ${m.n}）` : '无医疗品！撤离或寻找绷带 / 急救包';
  ctx.save(); ctx.globalAlpha = 0.62 + 0.38 * pulse;
  ctx.font = `800 15px ${FONT}`; const tw = ctx.measureText(txt).width;
  const w = Math.max(260, tw + 74), h = 38, x = W / 2 - w / 2, y = (promptInfo ? H - 150 : H - 112);
  ctx.fillStyle = m.id ? 'rgba(60,8,8,0.86)' : 'rgba(46,10,10,0.86)'; rr(x, y, w, h, 19); ctx.fill();
  ctx.strokeStyle = m.id ? `rgba(255,86,72,${0.6 + 0.4 * pulse})` : 'rgba(255,120,100,0.6)'; ctx.lineWidth = 2; rr(x, y, w, h, 19); ctx.stroke();
  if (m.id) { ctx.fillStyle = 'rgba(255,86,72,0.95)'; rr(x + 10, y + 8, 24, 22, 6); ctx.fill(); text('H', x + 22, y + 24, '#fff', 14, 'center', 900); text(txt, x + 42, y + 25, '#ffe1da', 15, 'left', 800); }
  else text(txt, W / 2, y + 25, '#ffd6cc', 15, 'center', 800);
  ctx.restore();
  hot.push({ id: 'v15_med', payload: null, x, y, w, h, disabled: !m.id });
}

// ---------- v14 渲染后置：HUD 之后的低血提示（不阻塞操作） ----------
function v14PostRender() {
  if (S.phase !== 'playing' || S.panel || LOCK || DLG || LOOTPOP) return;
  v15DrawMedPrompt();
}
