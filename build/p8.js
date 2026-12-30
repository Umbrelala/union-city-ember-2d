// ============================================================================
//  v4 扩写：图标 / 搜刮弹窗 / 物理掉落 / 地图旅行与遭遇 / 商人 NPC / 帮助面板
// ============================================================================

// ============================== 道具 / 武器 矢量图标 ==============================
// drawItemIcon(id, cx, cy, s)：以 (cx,cy) 为中心、s 为边长画一个图标（矢量图形，无图片依赖）
function drawItemIcon(id, cx, cy, s) {
  if (typeof v8DrawNewItemIcon === 'function' && typeof V8_NEW_ITEMS !== 'undefined' && V8_NEW_ITEMS[id]) return v8DrawNewItemIcon(id, cx, cy, s);   // v8：新食材/菜肴图标
  const it = ITEMS[id]; if (!it) return;
  const x = cx - s / 2, y = cy - s / 2, sc = s / 40;   // 以 40px 设计稿缩放
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  // 底板
  ctx.fillStyle = it.color + '2e'; rr(0, 0, 40, 40, 8); ctx.fill();
  ctx.strokeStyle = it.color + '99'; ctx.lineWidth = 1.6; rr(0, 0, 40, 40, 8); ctx.stroke();
  const D = '#1a2026', Wt = '#f2f6f9';
  const r = (a, b, w, h, c, rad) => { ctx.fillStyle = c; if (rad) { rr(a, b, w, h, rad); ctx.fill(); } else ctx.fillRect(a, b, w, h); };
  switch (id) {
    case 'food': r(11, 9, 18, 24, '#c8742a', 3); r(11, 13, 18, 5, '#e8a04a'); r(10, 7, 20, 4, '#9aa4ac', 1); r(14, 21, 12, 8, '#f0d8a8', 2); break;
    case 'cooked': ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(20, 23, 12, 0, Math.PI); ctx.fill(); r(8, 21, 24, 4, '#b8b2a2', 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; for (const k of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(20 + k, 17); ctx.quadraticCurveTo(23 + k, 13, 20 + k, 9); ctx.stroke(); } break;
    case 'cleanwater': case 'dirtywater': r(15, 5, 10, 5, id === 'cleanwater' ? '#3a8ac0' : '#55664a', 1); r(12, 10, 16, 24, id === 'cleanwater' ? '#7fc8f0' : '#7a8a6a', 3); r(12, 18, 16, 8, id === 'cleanwater' ? '#d6f0ff' : '#96a682'); r(14, 12, 3, 18, 'rgba(255,255,255,0.45)', 1); break;
    case 'rawfood': ctx.fillStyle = '#b87a5a'; ctx.beginPath(); ctx.ellipse(21, 22, 11, 8, -0.6, 0, Math.PI * 2); ctx.fill(); r(28, 8, 5, 12, '#e8e2d2', 2); ctx.fillStyle = '#d8b89a'; ctx.beginPath(); ctx.arc(31, 9, 4, 0, Math.PI * 2); ctx.fill(); break;
    case 'energybar': r(8, 15, 24, 11, '#e8c05a', 3); r(8, 15, 24, 4, '#f5e2a0', 2); r(12, 20, 16, 3, '#8a6a2a'); r(3, 17, 6, 7, '#c9a24a', 2); break;
    case 'medkit': r(7, 12, 26, 19, '#e8e4da', 3); r(16, 9, 8, 5, '#b8b4aa', 2); r(18, 16, 4, 11, '#d9534f'); r(14.5, 19.5, 11, 4, '#d9534f'); break;
    case 'bandage': ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(20, 18, 8, 0, Math.PI * 1.6); ctx.stroke(); ctx.strokeStyle = '#d9534f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(17, 11); ctx.lineTo(23, 11); ctx.stroke(); r(10, 22, 22, 10, '#d8d2c0', 4); r(20, 26, 2, 2, '#a8a292'); break;
    case 'disinf': r(16, 6, 8, 6, '#5ab8b0', 1); r(13, 12, 14, 22, '#7fe0d8', 3); r(15, 20, 10, 9, '#e8fbf8', 1); r(19, 22, 2, 5, '#3a9a92'); r(17, 23.5, 6, 2, '#3a9a92'); break;
    case 'anti': ctx.save(); ctx.translate(20, 20); ctx.rotate(-0.7); r(-12, -5, 24, 10, '#7fd4e8', 5); r(-12, -5, 12, 10, '#e8eef2', 5); ctx.restore(); break;
    case 'painkiller': r(9, 13, 22, 14, '#f0a8c0', 5); r(19, 13, 2, 14, '#c87a96'); r(12, 17, 6, 3, 'rgba(255,255,255,0.6)', 1); break;
    case 'herb': ctx.fillStyle = '#7fc86a'; ctx.beginPath(); ctx.ellipse(20, 20, 7, 13, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5aa84a'; ctx.beginPath(); ctx.ellipse(25, 17, 5, 9, -0.7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3a7a32'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(12, 33); ctx.lineTo(22, 22); ctx.stroke(); break;
    case 'vitamins': r(14, 8, 12, 5, '#c87a9a', 1); r(11, 13, 18, 21, '#ffb0d0', 3); r(14, 19, 12, 10, '#fff0f6', 2); r(19, 20, 2, 8, '#d9534f'); r(16, 23, 8, 2, '#d9534f'); break;
    case 'ammo9': case 'ammo357': case 'ammo12': case 'ammo556': { const n = id === 'ammo12' ? 3 : 4; for (let i = 0; i < n; i++) { const bx = 8 + i * (24 / n); r(bx, 14, 24 / n - 2, 16, it.color, 2); ctx.fillStyle = id === 'ammo12' ? '#c93a2a' : '#9a8a6a'; ctx.beginPath(); ctx.moveTo(bx, 14); ctx.lineTo(bx + (24 / n - 2) / 2, 7); ctx.lineTo(bx + 24 / n - 2, 14); ctx.closePath(); ctx.fill(); } break; }
    case 'bolt': ctx.strokeStyle = '#9ad8c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, 32); ctx.lineTo(32, 8); ctx.stroke(); ctx.fillStyle = '#c8e8e0'; ctx.beginPath(); ctx.moveTo(32, 8); ctx.lineTo(24, 9); ctx.lineTo(31, 16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(9, 25); ctx.lineTo(15, 31); ctx.stroke(); break;
    case 'parts': ctx.fillStyle = '#aab2bc'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.save(); ctx.translate(20, 20); ctx.rotate(a); ctx.fillRect(-3.5, -15, 7, 8); ctx.restore(); } ctx.beginPath(); ctx.arc(20, 20, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4a525a'; ctx.beginPath(); ctx.arc(20, 20, 4.5, 0, Math.PI * 2); ctx.fill(); break;
    case 'wood': ctx.save(); ctx.translate(20, 20); ctx.rotate(-0.45); r(-17, -11, 34, 8, '#b58a52', 2); r(-17, 0, 34, 8, '#a47a46', 2); r(-15, -9, 3, 3, '#7a5a32'); r(10, 3, 3, 3, '#7a5a32'); ctx.restore(); break;
    case 'cloth': r(8, 14, 24, 5, '#c8b89a', 2); r(9, 19, 23, 5, '#b8a888', 2); r(8, 24, 22, 5, '#d8c8aa', 2); r(26, 15, 5, 13, '#8a7a62', 1); break;
    case 'chip': r(11, 11, 18, 18, '#3a7a4a', 2); r(15, 15, 10, 10, '#7fd86a', 1); ctx.strokeStyle = '#7fd86a'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(14 + i * 4, 11); ctx.lineTo(14 + i * 4, 5); ctx.moveTo(14 + i * 4, 29); ctx.lineTo(14 + i * 4, 35); ctx.moveTo(11, 14 + i * 4); ctx.lineTo(5, 14 + i * 4); ctx.moveTo(29, 14 + i * 4); ctx.lineTo(35, 14 + i * 4); ctx.stroke(); } break;
    case 'suppkit': r(8, 17, 24, 9, '#2a3038', 4); r(8, 20, 24, 3, '#4a5560'); for (let i = 0; i < 5; i++) r(13 + i * 4, 18, 2, 7, '#9ad8c8'); break;
    case 'ducttape': ctx.fillStyle = '#c0c4c8'; ctx.beginPath(); ctx.arc(20, 20, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e8ecf0'; ctx.beginPath(); ctx.arc(20, 20, 6, 0, Math.PI * 2); ctx.fill(); r(30, 18, 8, 5, '#a8acb0', 1); break;
    case 'metal': ctx.fillStyle = '#8a9098'; ctx.beginPath(); ctx.moveTo(6, 28); ctx.lineTo(14, 10); ctx.lineTo(34, 12); ctx.lineTo(30, 30); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#a8b0b8'; ctx.beginPath(); ctx.moveTo(6, 28); ctx.lineTo(14, 10); ctx.lineTo(18, 13); ctx.lineTo(11, 29); ctx.closePath(); ctx.fill(); r(17, 18, 3, 3, '#5a626a'); break;
    case 'powder': r(11, 16, 18, 17, '#3c3a48', 3); r(14, 12, 12, 6, '#6a6876', 2); r(15, 22, 10, 5, '#e8c05a', 1); r(26, 10, 2, 8, '#c8c0a0'); ctx.fillStyle = '#e8c05a'; ctx.beginPath(); ctx.arc(29, 9, 2, 0, Math.PI * 2); ctx.fill(); break;
    case 'book': r(9, 9, 24, 23, '#3a6a9a', 2); r(9, 9, 5, 23, '#284a70'); r(16, 14, 13, 3, '#c8d8e8'); r(16, 20, 10, 3, '#c8d8e8'); break;
    case 'bp_kevlar': case 'bp_riot': r(8, 8, 24, 25, id === 'bp_kevlar' ? '#2a4a6a' : '#3a2a5a', 2); ctx.strokeStyle = id === 'bp_kevlar' ? '#6fb6ff' : '#c98cff'; ctx.lineWidth = 1.6; ctx.strokeRect(11, 11, 18, 19); ctx.beginPath(); ctx.moveTo(14, 25); ctx.lineTo(20, 15); ctx.lineTo(24, 21); ctx.lineTo(27, 17); ctx.stroke(); r(18, 30, 5, 6, '#d9534f', 1); break;
    case 'pick': ctx.strokeStyle = '#d9d2c0'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(9, 31); ctx.lineTo(29, 12); ctx.lineTo(29, 22); ctx.stroke(); ctx.beginPath(); ctx.moveTo(29, 12); ctx.lineTo(21, 11); ctx.stroke(); break;
    case 'crowbar': ctx.strokeStyle = '#c0504a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(9, 32); ctx.lineTo(30, 11); ctx.quadraticCurveTo(36, 8, 32, 16); ctx.stroke(); break;
    case 'cutter': ctx.strokeStyle = '#b8c0c8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(8, 30); ctx.lineTo(30, 10); ctx.moveTo(10, 12); ctx.lineTo(30, 30); ctx.stroke(); ctx.fillStyle = '#d9534f'; ctx.fillRect(12, 26, 6, 4); break;
    case 'decoder': r(8, 13, 24, 17, '#2a3a3a', 3); r(11, 16, 18, 7, '#6fd8a6', 1); ctx.fillStyle = '#1a2a2a'; for (let i = 0; i < 4; i++) ctx.fillRect(12 + i * 5, 25, 3, 3); r(31, 8, 2, 10, '#8fa0ac'); ctx.fillStyle = '#6fd8a6'; ctx.beginPath(); ctx.arc(32, 8, 2.5, 0, Math.PI * 2); ctx.fill(); break;
    case 'clue_p': case 'clue_h': case 'clue_c': r(9, 8, 22, 26, '#e8dcc0', 2); ctx.fillStyle = '#8a7a5a'; for (let i = 0; i < 4; i++) ctx.fillRect(13, 14 + i * 5, 14, 2); ctx.fillStyle = '#d9534f'; ctx.beginPath(); ctx.arc(26, 29, 4, 0, Math.PI * 2); ctx.fill(); r(11, 6, 18, 4, it.color, 1); break;
    case 'relic_badge': r(10, 12, 20, 20, '#ffd66a', 2); r(15, 9, 10, 5, '#c9a24a', 1); r(14, 17, 12, 3, '#7a5a2a'); r(14, 22, 8, 3, '#7a5a2a'); break;
    case 'relic_note': r(10, 9, 20, 24, '#e8d8b0', 1); ctx.fillStyle = '#8a7a5a'; for (let i = 0; i < 5; i++) ctx.fillRect(13, 13 + i * 4, i === 4 ? 8 : 14, 2); r(10, 9, 20, 3, '#c8b890'); break;
    case 'relic_ring': ctx.strokeStyle = '#f0d878'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(20, 24, 9, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#8fe0ff'; ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(26, 13); ctx.lineTo(20, 17); ctx.lineTo(14, 13); ctx.closePath(); ctx.fill(); break;
    default: // 其他物品：短字标记
      text(it.short, 20, 21, it.color, 17, 'center', 900);
  }
  ctx.restore();
}
// 武器图标（复用 drawWeaponShape 造型）
function drawWeaponIcon(id, cx, cy, s) {
  const w = WEAPONS[id]; if (!w) return;
  ctx.save(); ctx.translate(cx, cy); const k = s / 86; ctx.scale(k, k); ctx.translate(-42, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; rr(-4, -22, 90, 44, 8); ctx.fill();
  if (id === 'fists') text('拳', 40, 6, '#d7b08a', 26, 'center', 900); else drawWeaponShape(id, 0);
  ctx.restore();
}
// 武器实例的品级/词缀说明（HUD、面板、掉落提示通用）
function wQualLine(id) {
  const w = WEAPONS[id], st = S.weapons[id]; if (!st) return '';
  const lv = st.lv || 1, af = st.affix ? `${WEAPON_AFFIXES[st.affix].name}（${WEAPON_AFFIXES[st.affix].desc}）` : '无';
  return `品级 ${lv}/5 · ${QUAL[lv]}｜词缀：${af}｜伤害 ×${nf1(damageMul(id))}｜评分 ${w.score + wQualBonus(st)}`;
}

// ============================== 搜刮：容器上方拾取小弹窗 ==============================
function popList(sc, nodeId) { const p = S.pending[sc] || (S.pending[sc] = {}); return p[nodeId] || null; }
function popCount(sc, nodeId) { const l = popList(sc, nodeId); return l ? l.reduce((n, e) => n + (e.k === '@armor' || e.k === '@weapon' ? 1 : (e.n || 1)), 0) : 0; }
function pushEntry(entries, e) {
  if (e.k[0] !== '@') { const ex = entries.find(q => q.k === e.k); if (ex) { ex.n += e.n; return; } }
  entries.push(e);
}
function rollFromPop(table, entries, keys) {
  const rareP = 0.05 + S.attrs.luk * 0.02 + skillLv('craft') * 0.01;
  const rarePool = table.filter(r => r.k === 'armor' || WEAPONS[r.k] || /^(book|medkit|decoder|cutter|chip|painkiller|disinf|ducttape|metal|powder|bp_kevlar|bp_riot|vitamins|herb)$/.test(r.k));
  let entry; if (Math.random() < rareP && rarePool.length) entry = weightedPick(rarePool); else entry = weightedPick(table);
  const k = entry.k;
  if (keys.has(k) && (k === 'armor' || WEAPONS[k])) return;      // 同一容器不重复出同类装备
  if (ITEMS[k]) { const q = Math.max(1, Math.round(randInt(entry.min || 1, entry.max || 1) * Math.max(0.4, lootMult()))); pushEntry(entries, { k, n: q }); keys.add(k); }
  else if (WEAPONS[k]) { pushEntry(entries, { k: '@weapon', id: k, bonus: Math.floor((SCENES[S.sceneId].danger - 1) / 2) }); keys.add(k); }
  else if (k === 'armor') { pushEntry(entries, { k: '@armor', pool: S.sceneId }); keys.add(k); }
}
// 特殊容器：线索/遗物/剧情等关键物品直接入包（避免弹窗没拾完导致卡关），其余进弹窗
function applySpecialPop(n, instant, entries, keys) {
  const I = (k) => { const g = grantLoot(k, 1); if (g) instant.push(g); };
  const E = (k, q) => pushEntry(entries, { k, n: q });
  const W = (id) => { if (!S.weapons[id].owned) pushEntry(entries, { k: '@weapon', id, bonus: 0 }); };
  switch (n.special) {
    case 'safe': if (!S.weapons.axe.owned) pushEntry(entries, { k: '@weapon', id: 'axe', bonus: 0 }); else E('parts', 4); E('ammo12', 4); E('cloth', 3); break;
    case 'rifle': if (!S.weapons.rifle.owned) pushEntry(entries, { k: '@weapon', id: 'rifle', bonus: 0 }); else E('ammo556', 6); break;
    case 'armory':
      S.flags.armoryOpened = true; I('clue_h'); E('ammo556', 8); E('ammo12', 6); pushEntry(entries, { k: '@armor', pool: 'police' }); E('chip', 2); W('shotgun');
      if (!hasClue('relic_note')) I('relic_note');
      showToast('军械柜打开了！找到「隔离区通行证」——圣玛丽医院的门槛线索', 3.4); checkStories(); break;
    case 'pharmacy': E('medkit', 2); E('anti', 2); E('disinf', 2); E('painkiller', 2); E('cooked', 2); E('vitamins', 1); break;
    case 'vault':
      S.flags.vaultOpened = true; I('clue_c'); E('medkit', 2); E('anti', 2); pushEntry(entries, { k: '@armor', pool: 'hospital' }); E('chip', 3);
      if ((S.bag.decoder || 0) <= 0) E('decoder', 1);
      if (!hasClue('relic_note')) I('relic_note');
      showToast('药品保险库打开了！找到「军用频段密钥」——军事检查站的门槛线索', 3.4); checkStories(); break;
    case 'carmory': E('ammo556', 10); E('ammo12', 8); E('ammo357', 6); pushEntry(entries, { k: '@armor', pool: 'checkpoint' }); E('chip', 3); E('metal', 3); E('powder', 2); W('rifle'); break;
    case 'final': E('ammo556', 12); E('medkit', 2); E('bp_riot', 1); victory(); break;
  }
}
// 搜刮入口（替代 v3 的 lootContainer）：只掷掉落并弹窗，真正入包在玩家点击拾取时
function lootContainer(n, lockedBonus) {
  const sc = S.sceneId; const mul = lockedBonus ? 1 : lootMult();
  const draws = (CONTAINER_DRAWS[n.kind] || 1) + (lockedBonus ? 1 : 0);
  const base = n.lock > 0 ? (LOOT_LOCKED[sc] || LOOT[sc]) : LOOT[sc];
  const entries = []; const keys = new Set(); const instant = [];
  Sfx.open();
  applySpecialPop(n, instant, entries, keys);
  // 遗物：高价值容器（★）有概率发现本街区任务遗物（每种遗物只出一次）
  const relicId = RELIC_BY_DIST[sc];
  if (relicId && (n.value || n.special) && !(S.bag[relicId] > 0) && !(S.stash[relicId] > 0)) {
    const rp = (n.lock > 0 ? 0.28 : 0.18) + S.attrs.luk * 0.025;
    if (n.special || Math.random() < rp) { const g = grantLoot(relicId, 1); if (g) instant.push('★ ' + g); }
  }
  for (let i = 0; i < draws; i++) { if (Math.random() > mul) continue; rollFromPop(base, entries, keys); }
  const extraP = 0.06 + S.attrs.per * 0.03 + skillLv('survival') * 0.04;
  if (Math.random() < extraP) rollFromPop(base, entries, keys);
  if (!entries.length && !instant.length && mul > 0.5) rollFromPop([{ k: 'cloth', w: 40, min: 1, max: 1 }, { k: 'parts', w: 40, min: 1, max: 1 }, { k: 'rawfood', w: 20, min: 1, max: 1 }, { k: 'ammo9', w: 20, min: 2, max: 3 }], entries, keys);
  if (typeof v11LootGuarantee === 'function') v11LootGuarantee(n, entries, keys, instant, lockedBonus);   // v11：书籍/笔记容器保底 + 纸张 + 弹药收集
  if (n.value) {
    const xp = Math.round((10 + SCENES[sc].danger * 6) * diff().xp);
    if (!lockedBonus) addThreat((S.visits[sc] === 1 && S.visitLoot === 0 && n.lock === 0 ? 4 : 9) * threatMul() * diff().threat);   // v25：开锁成功的奖励不再加威胁，避免成功瞬间被推过尸潮阈值
    if (entries.length) pushEntry(entries, { k: '@xp', n: xp }); else instant.push(`经验+${xp}`);
  }
  S.visitLoot += entries.length;
  if (entries.length) {
    const p = S.pending[sc] || (S.pending[sc] = {}); p[n.id] = entries;
    openPop(n); Sfx.pickup();
    if (instant.length) showToast(`搜刮「${n.name}」：${instant.join('、')} · 另有 ${entries.length} 件物资待拾取`, 3.0);
  } else showToast(`搜刮「${n.name}」：` + (instant.length ? instant.join('、') : '空空如也（重复刷收益递减）'), 3.0);
}
function openPop(n) {
  const list = popList(S.sceneId, n.id); if (!list || !list.length) return;
  // 弹窗屏幕位置在打开瞬间冻结（不随镜头缓动/震屏漂移，点击图标时热区稳定）
  const sz = KIND_SIZE[n.kind] || [1.1, 1.2];
  LOOTPOP = { scene: S.sceneId, nodeId: n.id, items: list, flash: 0, msg: null, born: gameT, sx: n.x * PPM - camX, topY: GY - sz[1] * PPM };
  mouse.down = false; P.crouch = false;
}
function openPendingPop(n) { openPop(n); Sfx.pickup(); }
function syncPop(pop) {
  const p = S.pending[pop.scene] || (S.pending[pop.scene] = {});
  if (pop.items.length) p[pop.nodeId] = pop.items; else delete p[pop.nodeId];
}
function closePop(silent, complete) {
  if (!LOOTPOP) return; syncPop(LOOTPOP); LOOTPOP = null;
  if (!silent) { if (complete) showToast('战利品已全部拾取', 1.4); Sfx.click(); }
}
// 逐件拾取（背包满时提示并保留剩余）
function lootTake(i) {
  const pop = LOOTPOP; if (!pop) return false; const e = pop.items[i]; if (!e) return false;
  let done = false, msg = '';
  if (e.k === '@weapon') { const g = grantWeapon(e.id, e.bonus || 0); if (g) { msg = g; done = true; } }
  else if (e.k === '@armor') { const g = grantArmor(ARMOR_POOL[e.pool] ? e.pool : undefined); if (g) { msg = g; done = true; } }
  else if (e.k === '@xp') { if (typeof v9SetSrc === 'function') v9SetSrc('loot'); addXP(e.n); msg = `经验 +${e.n}`; done = true; }
  else {
    const got = addItem(e.k, e.n);
    if (got <= 0) { Sfx.deny(); pop.flash = 0.5; pop.msg = { text: `背包已满，装不下 ${ITEMS[e.k].name}`, t: 1.6, bad: true }; return false; }
    e.n -= got; msg = `${ITEMS[e.k].name} ×${got}`; if (e.n <= 0) done = true;
    if (ITEMS[e.k].kind !== 'mat' && Sfx.pickup) Sfx.pickup();
  }
  if (done) pop.items.splice(pop.items.indexOf(e), 1);
  if (msg) pop.msg = { text: '拾取：' + msg, t: 1.7 };
  syncPop(pop);
  if (!pop.items.length) { closePop(false, true); }
  return true;
}
function lootTakeAll() {
  const pop = LOOTPOP; if (!pop) return;
  let i = 0, n = 0;
  while (i < pop.items.length) { const cnt = pop.items.length; const k = LOOTPOP; if (!k) break; if (lootTake(i)) n++; else break; if (LOOTPOP === k && pop.items.length === cnt) i++; }
  if (LOOTPOP && LOOTPOP.items.length) showToast(`已拾取 ${n} 件，背包已满，剩余 ${LOOTPOP.items.length} 件仍留在容器里`, 2.2);
}
// 取某条目的显示信息（图标 / 名称 / 副标题）
function entryInfo(e) {
  if (e.k === '@weapon') { const w = WEAPONS[e.id]; return { icon: e.id, name: w.name, sub: '武器 · 随机品级', col: '#ffd66a' }; }
  if (e.k === '@armor') return { icon: null, name: '护具', sub: '随机护具（自动比较）', col: '#9fc8e8' };
  if (e.k === '@xp') return { icon: null, name: `经验 +${e.n}`, sub: '高价值容器', col: '#e8c24a' };
  const it = ITEMS[e.k]; return { icon: e.k, name: it.name, sub: '×' + e.n, col: it.color };
}
function drawLootPop() {
  const pop = LOOTPOP; if (!pop || !world) return;
  const n = world.nodes.find(q => q.id === pop.nodeId); if (!n || pop.scene !== S.sceneId) return;
  const items = pop.items; if (!items.length) { LOOTPOP = null; return; }
  const sx = pop.sx !== undefined ? pop.sx : n.x * PPM - camX, topY = pop.topY !== undefined ? pop.topY : GY - (KIND_SIZE[n.kind] || [1.1, 1.2])[1] * PPM;
  const show = items.slice(0, 12); const cols = Math.min(show.length, 6); const rows = Math.ceil(show.length / 6);
  const cell = 58, padX = 14; const w = Math.max(280, cols * cell + padX * 2 + 2); const h = 34 + rows * 64 + 74;  // 信息行 + 底部按钮各占一行，避免 1 行物品时互相叠字
  const x = clamp(sx - w / 2, 10, W - w - 10); const y = clamp(topY - h - 16, 204, GY - h - 62);
  // 指向容器的小三角
  ctx.fillStyle = 'rgba(12,18,24,0.95)'; ctx.beginPath(); ctx.moveTo(clamp(sx, x + 18, x + w - 18) - 9, y + h - 1); ctx.lineTo(clamp(sx, x + 18, x + w - 18) + 9, y + h - 1); ctx.lineTo(clamp(sx, x + 18, x + w - 18), y + h + 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,15,20,0.96)'; rr(x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = pop.flash > 0 ? 'rgba(255,90,80,0.95)' : 'rgba(255,214,106,0.72)'; ctx.lineWidth = pop.flash > 0 ? 3 : 2; rr(x, y, w, h, 11); ctx.stroke();
  if (pop.flash > 0) pop.flash -= 0.016;
  text(`搜刮 · ${n.name}`, x + 14, y + 22, '#ffe2b0', 15, 'left', 800);
  text(`${items.length} 件`, x + w - 44, y + 22, '#9fb4c4', 12, 'right', 600);
  // 关闭按钮 ×
  hot.push({ id: 'loot_close', payload: null, x: x + w - 38, y: y + 6, w: 30, h: 24 });
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(x + w - 38, y + 6, 30, 24, 5); ctx.fill(); text('×', x + w - 23, y + 18.5, '#ffb0a0', 17, 'center', 900);
  let hovIdx = -1;
  for (let i = 0; i < show.length; i++) {
    const e = show[i]; const inf = entryInfo(e); const c = i % 6, r = Math.floor(i / 6);
    const bx = x + padX + c * cell, by = y + 34 + r * 64;
    const hov = mouse.x >= bx && mouse.x <= bx + 52 && mouse.y >= by && mouse.y <= by + 52;
    if (hov) hovIdx = i;
    ctx.fillStyle = hov ? 'rgba(255,214,106,0.20)' : 'rgba(255,255,255,0.05)'; rr(bx, by, 52, 52, 8); ctx.fill();
    if (hov) { ctx.strokeStyle = 'rgba(255,232,170,0.95)'; ctx.lineWidth = 2; rr(bx, by, 52, 52, 8); ctx.stroke(); }
    if (e.k === '@weapon') drawWeaponIcon(e.id, bx + 26, by + 26, 44);
    else if (e.k === '@armor') { ctx.fillStyle = '#9fc8e8'; ctx.beginPath(); ctx.moveTo(bx + 26, by + 8); ctx.lineTo(bx + 42, by + 15); ctx.lineTo(bx + 40, by + 34); ctx.lineTo(bx + 26, by + 45); ctx.lineTo(bx + 12, by + 34); ctx.lineTo(bx + 10, by + 15); ctx.closePath(); ctx.fill(); text('甲', bx + 26, by + 30, '#10202c', 15, 'center', 900); }
    else if (e.k === '@xp') { text('经验', bx + 26, by + 30, '#e8c24a', 14, 'center', 900); }
    else drawItemIcon(e.k, bx + 26, by + 26, 46);
    if (e.k !== '@xp' && e.k !== '@armor') text(e.k === '@weapon' ? '新' : String(e.n), bx + 48, by + 49, '#fff', 10.5, 'right', 800);
    hot.push({ id: 'loot_take', payload: String(i), x: bx, y: by, w: 52, h: 52 });
  }
  // 悬停/拾取信息行
  let infoY = y + 34 + rows * 64 + 16;
  if (pop.msg && pop.msg.t > 0) { pop.msg.t -= 0.016; text(pop.msg.text, x + 14, infoY, pop.msg.bad ? '#ff8a7a' : '#9fe8a0', 12.5, 'left', 700); }
  else if (hovIdx >= 0) { const inf = entryInfo(show[hovIdx]); text(`${inf.name}  ${inf.sub}`, x + 14, infoY, inf.col || '#dfe8ee', 12.5, 'left', 700); }
  else if (items.length > 12) text(`…还有 ${items.length - 12} 件（先拾取前面的）`, x + 14, infoY, '#8fa0ac', 12, 'left', 600);
  else text('点图标逐件拾取 · 背包满先去仓库', x + 14, infoY, '#8fa0ac', 12, 'left', 600);
  uiButton('loot_all', null, x + w - 128, y + h - 34, 114, 28, '全部拾取', { fs: 13, col: 'rgba(90,150,110,0.92)' });
}

// ============================== 街区地图旅行 + 随机遭遇 ==============================
function startTravel(id) {
  const dest = SCENES[id];
  const cost = { minutes: 25 + dest.danger * 10, hunger: Math.round(3 + dest.danger * 1.5), rest: Math.round(4 + dest.danger * 2) };
  S.travel = { dest: id, cost };
  // 遭遇概率：危险越高越容易遇到；幸运略降；连续 2 次没遇到则第 3 次必遇（保底）
  const pEnc = clamp(0.55 + dest.danger * 0.05 - S.attrs.luk * 0.015, 0.35, 0.92);
  const firstVisit = !(S.visits[id] > 0);   // 首次前往某个街区一路平安（教学友好、不打断开荒）
  if (!firstVisit && (Math.random() < pEnc || (S.encDry || 0) >= 2)) {
    S.encDry = 0;
    const tbl = ENC_BY_DANGER[dest.danger] || ENC_BY_DANGER[1];
    const type = pickWeightedMap(tbl);
    S.enc = makeEnc(type, id); S.panel = 'enc'; Sfx.open && Sfx.open();
  } else { if (!firstVisit) S.encDry = (S.encDry || 0) + 1; finishTravel(); }
}
function makeEnc(type, destId) {
  const def = ENC_DEFS[type];
  return { type, dest: destId, title: def.name, col: def.col, desc: def.desc, opts: def.opts.map(o => ({ id: o.id, label: o.label, desc: o.desc, key: o.key })), result: null };
}
// 结束遭遇 / 无遭遇：结算路程消耗（时间、饱腹、休息）并进入目的地
function finishTravel() { const t0 = S.travel; const mins0 = t0 && t0.cost ? t0.cost.minutes : 0; finishTravelInner(); if (mins0 && typeof v8AddClock === 'function') v8AddClock(mins0); if (typeof V8_CONFIRM !== 'undefined') V8_CONFIRM = null; }   // v8：旅行推进时钟
function finishTravelInner() {
  const t = S.travel; S.travel = null; S.enc = null; S.panel = null;
  if (!t) return;
  const c = t.cost; S.playTime += c.minutes * 60;
  S.hunger = clamp(S.hunger - c.hunger, 0, 100); S.rest = clamp(S.rest - c.rest, 0, 100);
  enterScene(t.dest);
}
function encThreat(n) { S.startThreat = clamp((S.startThreat || 0) + n, 0, 45); }
// 短战斗：带奖励进入目的地，并立即在附近刷出一小群「已警觉」丧尸；全清后发奖励（见 checkEncFight）
function startEncFight(count, xp, rep, drops, label) {
  const t = S.travel; const dest = t ? t.dest : null; if (!dest) return;
  const dg = SCENES[dest].danger;
  finishTravel();
  S.encFight = { count, xp, rep, drops: drops || [], label: label || '遭遇战' };
  let spawned = 0; const types = SCENES[dest].weights;
  for (let i = 0; i < count; i++) {
    const dir = Math.random() < 0.5 ? -1 : 1; let x = clamp(P.x + dir * (3.2 + i * 1.1), 2.6, world.len - 1.6);
    if (Math.abs(x - P.x) < 2.2) x = clamp(P.x - dir * (3.2 + i * 1.1), 2.6, world.len - 1.6);
    const z = makeZombie(pickWeightedMap(types), x); z.state = 'chase'; z.alerted = true; z.alert = 1; z.encFight = true; z.facing = sign(P.x - x || 1); zombies.push(z); spawned++;
  }
  S.encFight.need = spawned; addThreat(10 * threatMul());
  showToast(`遭遇战·${S.encFight.label}：${spawned} 只丧尸冲了过来！清光它们有奖励（或者撤离）`, 3.0);
}
function checkEncFight() {
  const ef = S.encFight; if (!ef || ef.done) return;
  if (zombies.some(z => z.encFight && !z.dead)) return;
  ef.done = true;
  const xp = Math.round(ef.xp * diff().xp); addXP(xp); addRep(ef.rep, '遭遇战胜利');
  const got = []; for (const d of ef.drops) { const g = grantLoot(d[0], d[1] || 0); if (g) got.push(g); }
  S.encFight = null; saveGame();
  showToast(`遭遇战胜利！经验 +${xp}` + (got.length ? ` · 获得：${got.join('、')}` : ''), 3.2); Sfx.levelup();
}
function encChoose(i) {
  const enc = S.enc; if (!enc || enc.result) return;
  const o = enc.opts[i]; if (!o) return; const dg = Math.max(1, SCENES[enc.dest].danger); const has = k => (S.bag[k] || 0) > 0;
  const R = (text, kind) => { enc.result = { text, kind: kind || 'info' }; S.encDone = (S.encDone || 0) + 1; if (kind === 'bad') Sfx.deny(); else if (kind === 'good') Sfx.craft(); else Sfx.click(); };
  const rndDrop = (tbl, n) => { const got = []; for (let j = 0; j < n; j++) { const r = weightedPick(tbl); const g = grantLoot(r[0], r[1] || 0); if (g) got.push(g); } return got; };
  const lootT1 = [['parts', 2], ['cloth', 2], ['ammo9', 8], ['cooked', 1], ['ducttape', 1], ['bandage', 1]];
  const lootT2 = [['metal', 2], ['powder', 2], ['chip', 1], ['medkit', 1], ['ducttape', 2], ['ammo556', 5], ['energybar', 1]];
  const lootT3 = [['metal', 3], ['powder', 2], ['chip', 2], ['ducttape', 2]];
  switch (o.key) {
    case 'block_climb':
      if (S.stamina < 25) { encThreat(0); S.rest = clamp(S.rest - 8, 0, 100); S.hunger = clamp(S.hunger - 4, 0, 100); R('体力不够（需 25），你只能狼狈地绕过去：休息 −8、饱腹 −4，还多花了 15 分钟。', 'bad'); }
      else { S.stamina -= 25; P.stamDelay = 0; let hurt = ''; if (Math.random() < 0.22) { S.hp = Math.max(1, S.hp - 4); S.pain = clamp(S.pain + 6, 0, 100); hurt = '，手掌被钢筋划伤（生命 −4、疼痛 +6）'; } R('你手脚并用翻过倒下的货车，落地一个翻滚——体力 −25' + hurt + '。', 'good'); }
      break;
    case 'block_clear':
      if (has('wood')) { takeItem('wood', 1); encThreat(-8); addXP(8); R('你用木板撬开了路障，顺带清出一条道：木板 −1，威胁 −8，经验 +8。', 'good'); }
      else { S.stamina = Math.max(0, S.stamina - 20); P.stamDelay = 0.75; R('没有木板可用（需要 木板×1）——只能徒手翻过去：体力 −20。', 'bad'); }
      break;
    case 'block_detour':
      if (S.travel) { S.travel.cost.minutes += 20; S.travel.cost.rest += 10; S.travel.cost.hunger += 5; }
      R('你决定绕远路：多花 20 分钟，休息 −10、饱腹 −5，但一路平安。', 'info'); break;
    case 'horde_sneak': {
      const p = clamp(0.45 + S.attrs.per * 0.05 + skillLv('survival') * 0.06 + S.attrs.luk * 0.02, 0.2, 0.92);
      if (Math.random() < p) { addXP(10 + dg * 4); R('你压低身形贴着墙根，屏住呼吸从尸群眼皮底下溜了过去——经验 +' + (10 + dg * 4) + '。', 'good'); }
      else R('踩到一块碎玻璃——尸群发现了你！进入短战斗。', 'bad'), startEncFight(2 + Math.floor(dg / 2), 24 + dg * 10, 3, lootT1, '游荡尸群');
      break; }
    case 'horde_fight': R('你决定先手突袭！短战斗开始。', 'info'), startEncFight(3 + Math.floor(dg / 2), 30 + dg * 12, 4, dg >= 3 ? lootT2 : lootT1, '游荡尸群'); break;
    case 'horde_bait':
      if (has('food')) { takeItem('food', 1); encThreat(-6); R('你把罐头丢向巷子深处——腐臭味把它引开了：罐头 −1，威胁 −6。', 'good'); }
      else { const p = clamp(0.45 + S.attrs.per * 0.05 + skillLv('survival') * 0.06, 0.2, 0.92); if (Math.random() < p) R('没有罐头可扔，你只好蹲伏硬闯——万幸没被发现。', 'info'); else { R('没有罐头可扔，蹲伏硬闯失败——被发现了！', 'bad'); startEncFight(2 + Math.floor(dg / 2), 24 + dg * 10, 3, lootT1, '游荡尸群'); } }
      break;
    case 'surv_rescue': R('你冲了上去！“别怕，躲到我身后！”短战斗开始。', 'info'), startEncFight(2 + Math.floor((dg + 1) / 2), 40 + dg * 12, 8 + dg * 2, [['ducttape', 1], ['medkit', 1], ['ammo9', 10]], '解救幸存者'); break;
    case 'surv_give':
      if (has('food')) { takeItem('food', 1); addRep(4, '救助幸存者'); addXP(15 * diff().xp); R('你丢了一罐罐头过去。他连声道谢，说他叫阿彪，在五金店后巷藏了点东西。罐头 −1，声望 +4，经验 +15。', 'good'); }
      else R('你身上没有多余的食物，只能抱歉地摇摇头离开。', 'info');
      break;
    case 'surv_leave': R('你压低帽檐快步走开。联合城里，每个人都有自己的命。', 'info'); break;
    case 'caravan_trade':
      if ((S.bag.cloth || 0) >= 2) { takeItem('cloth', 2); const r = pick([['ammo9', 8], ['ammo12', 4], ['ammo556', 5], ['medkit', 1], ['bandage', 2], ['powder', 2], ['ducttape', 2]]); const g = grantLoot(r[0], r[1]); addRep(2, '车队交易'); R('车队老板掂了掂布料，丢给你一样东西：布料 −2 → ' + (g || '……什么也没给？') + '。声望 +2。', 'good'); }
      else R('你摸遍口袋也没凑够布料（需要 布料×2），老板摆摆手让你走路。', 'info');
      break;
    case 'caravan_talk': { const xp = Math.round((12 + dg * 3) * diff().xp); addXP(xp); encThreat(-4); const tip = NPC_TIPS.find(t => t.ok()); R('车队的人喝了口酒：“' + (tip ? tip.text.replace(/[“”]/g, '') : '路上小心。') + '” 经验 +' + xp + '，威胁 −4。', 'info'); break; }
    case 'caravan_go': R('你朝车队点点头，继续赶路。', 'info'); break;
    case 'drop_grab': { const got = rndDrop(dg >= 3 ? lootT2 : lootT1, 2); encThreat(6); R('你冲上去三下五除二撬开箱子：' + (got.join('、') || '只有些破烂') + '。动静不小——威胁 +6。', 'good'); break; }
    case 'drop_slow':
      if (skillLv('craft') >= 1) { const got = rndDrop(dg >= 3 ? lootT2 : lootT1, 3); encThreat(2); R('你小心拆开箱扣，连夹层都没放过：' + got.join('、') + '。威胁 +2。', 'good'); }
      else { const got = rndDrop(lootT1, 1); R('你不懂门道，手忙脚乱只抓出一样：' + (got.join('、') || '空手') + '（制作 Lv.1 可从容拆解多得一份）。', 'info'); }
      break;
    case 'drop_pick': { S.stamina = Math.max(0, S.stamina - 15); const r = pick(dg >= 3 ? [['metal', 2], ['powder', 2], ['medkit', 1], ['chip', 1]] : [['ducttape', 2], ['medkit', 1], ['ammo9', 8], ['parts', 3]]); const g = grantLoot(r[0], r[1]); R('你只拿最值钱的塞进兜里就走：体力 −15 → ' + (g || '空手') + '。没有惊动任何东西。', 'info'); break; }
    case 'alarm_stop': {
      if (S.stamina >= 20) { S.stamina -= 20; P.stamDelay = 0.75; if (Math.random() < 0.55 + S.attrs.luk * 0.05) { encThreat(-5); R('一个箭步冲上去按住车门——警报没响！体力 −20，威胁 −5。', 'good'); } else { encThreat(12); R('手滑没拉住，刺耳的警报响彻街区！体力 −20，威胁 +12。', 'bad'); } }
      else { encThreat(12); R('体力不够冲不过去——警报响了！威胁 +12。', 'bad'); }
      break; }
    case 'alarm_battery':
      if ((S.bag.parts || 0) >= 2) { takeItem('parts', 2); grantLoot('parts', 3); addXP(10 * diff().xp); R('你摸出两枚零件卡住卡扣、拆下电瓶——警报彻底哑火，还顺手把电瓶里的零件收了：零件净 +1，经验 +10，威胁不增加。', 'good'); }
      else { encThreat(10); R('没有零件可拆电瓶（需要 零件×2）——警报还是响了，威胁 +10。', 'bad'); }
      break;
    case 'alarm_run': encThreat(10); R('你捂紧耳朵快步离开，身后的警报声响了一路：威胁 +10。', 'bad'); break;
    default: R('……什么也没发生。', 'info');
  }
}
function drawEncPanel(bx, by, bw, bh) {
  const enc = S.enc; if (!enc) return;
  const dg = SCENES[enc.dest].danger; const dest = SCENES[enc.dest];
  text(`${enc.title}`, bx + 4, by + 14, enc.col, 24, 'left', 900);
  text(`前往「${dest.name}」（危险 ${dg}）途中 · 路程消耗：时间 ${S.travel ? S.travel.cost.minutes : 0} 分钟 · 饱腹 −${S.travel ? S.travel.cost.hunger : 0} · 休息 −${S.travel ? S.travel.cost.rest : 0}`, bx + 4, by + 40, '#b8c4ce', 14, 'left', 700);
  // 场景插画（简易几何）
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx, by + 58, bw, 168, 12); ctx.fill();
  ctx.strokeStyle = enc.col + '55'; ctx.lineWidth = 1.5; rr(bx, by + 58, bw, 168, 12); ctx.stroke();
  drawEncArt(enc.type, bx + bw / 2, by + 176, dg);
  text(enc.desc, bx + bw / 2, by + 254, '#e8eef2', 18, 'center', 700);
  if (!enc.result) {
    for (let i = 0; i < enc.opts.length; i++) {
      const o = enc.opts[i]; const y = by + 278 + i * 76;
      uiButton('enc_opt', String(i), bx + 60, y, bw - 120, 44, `${'ABC'[i]} · ${o.label}`, { fs: 17, col: 'rgba(70,100,124,0.92)' });
      text(o.desc, bx + bw / 2, y + 62, '#9fb0bc', 13, 'center', 600);
    }
    text('遭遇处理完才会进入街区——看清风险再选。', bx + 4, by + bh - 10, '#6f8090', 12.5, 'left', 600);
  } else {
    const col = enc.result.kind === 'bad' ? '#ff8a7a' : enc.result.kind === 'good' ? '#9fe8a0' : '#dfe8ee';
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(bx + 40, by + 262, bw - 80, 150, 10); ctx.fill();
    let ly = by + 296; for (const ln of wrapLines(enc.result.text, bw - 130, 17, 700)) { text(ln, bx + 70, ly, col, 17, 'left', 700); ly += 28; }
    const goFight = enc.result.kind === 'bad' && /短战斗/.test(enc.result.text) && S.panel === 'enc';
    uiButton('enc_go', null, bx + bw / 2 - 160, by + bh - 110, 320, 52, dest.danger > 0 ? `继续赶路 → ${dest.name}` : '继续', { fs: 19, col: 'rgba(200,120,50,0.95)' });
    text('提示：抵达后若触发遭遇战，清光战斗丧尸可领取额外奖励。', bx + 4, by + bh - 10, '#6f8090', 12.5, 'left', 600);
  }
}
function drawEncArt(type, cx, cy, dg) {
  ctx.save(); ctx.translate(cx, cy);
  if (type === 'roadblock') { ctx.fillStyle = '#3a4650'; rr(-220, -54, 110, 54, 6); ctx.fill(); ctx.fillStyle = '#5a6a74'; rr(-200, -76, 80, 26, 5); ctx.fill(); ctx.fillStyle = '#2a343c'; circle(-180, -8, 14); ctx.fill(); circle(-80, -8, 14); ctx.fill(); ctx.fillStyle = '#8a6a4a'; for (let i = 0; i < 8; i++) ctx.fillRect(-100 + i * 18, -22 + (i % 3) * 5, 20, 12); }
  else if (type === 'horde') { for (let i = 0; i < 6; i++) drawEncZombie(-190 + i * 70, 0, 0.8 + (i % 3) * 0.12, i % 2 ? 1 : -1); }
  else if (type === 'survivor') { ctx.fillStyle = '#3a4a5a'; rr(-210, -70, 420, 10, 4); ctx.fill(); ctx.fillStyle = '#5a6a7a'; ctx.fillRect(-190, -60, 8, 60); ctx.fillRect(182, -60, 8, 60); drawEncHuman(-20, 0, 1.1, '#7fd8a0'); for (let i = 0; i < 3; i++) drawEncZombie(60 + i * 54, 0, 0.85, -1); }
  else if (type === 'merchant') { ctx.fillStyle = '#4a5a3a'; rr(-180, -70, 180, 70, 8); ctx.fill(); ctx.fillStyle = '#6a7a54'; rr(-176, -100, 90, 40, 6); ctx.fill(); ctx.fillStyle = '#2a343c'; circle(-140, -6, 16); ctx.fill(); circle(-40, -6, 16); ctx.fill(); ctx.fillStyle = '#ffd66a'; circle(-186, -86, 9); ctx.fill(); const gg = ctx.createRadialGradient(-186, -86, 2, -186, -86, 46); gg.addColorStop(0, 'rgba(255,214,106,0.5)'); gg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = gg; ctx.fillRect(-234, -134, 96, 96); drawEncHuman(60, 0, 1.05, '#ffd66a'); ctx.fillStyle = '#6a5a40'; rr(100, -34, 56, 34, 4); ctx.fill(); rr(120, -52, 60, 22, 4); ctx.fill(); }
  else if (type === 'airdrop') { ctx.translate(0, 24); ctx.strokeStyle = '#8a94a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -100); ctx.lineTo(0, -56); ctx.stroke(); ctx.fillStyle = '#d8d2c0'; ctx.beginPath(); ctx.moveTo(-110, -78); ctx.quadraticCurveTo(0, -130, 110, -78); ctx.quadraticCurveTo(40, -62, 0, -100); ctx.quadraticCurveTo(-40, -62, -110, -78); ctx.fill(); ctx.fillStyle = '#5a6a3a'; rr(-46, -56, 92, 52, 5); ctx.fill(); ctx.fillStyle = '#3f4a2a'; ctx.fillRect(-46, -40, 92, 8); ctx.fillStyle = '#6fb6ff'; rr(-12, -30, 24, 14, 3); ctx.fill(); }
  else if (type === 'alarm') { ctx.translate(0, 26); ctx.fillStyle = '#3a5a6a'; rr(-150, -58, 230, 44, 10); ctx.fill(); ctx.fillStyle = '#5a8aa0'; rr(-120, -92, 150, 36, 8); ctx.fill(); ctx.fillStyle = '#1c2228'; circle(-104, -10, 18); ctx.fill(); circle(44, -10, 18); ctx.fill(); for (let k = 0; k < 3; k++) { const rr3 = 16 + k * 10 + (Math.floor(gameT * 6) % 3) * 3; ctx.strokeStyle = `rgba(255,154,58,${0.7 - k * 0.2})`; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(-20, -80, rr3, -2.4, -0.7); ctx.stroke(); } ctx.fillStyle = '#ff9a3a'; circle(-20, -80, 7); ctx.fill(); }
  ctx.restore();
  text(`危险 ${dg}`, cx + 260, cy + 6, DANGER_COL[dg], 15, 'center', 800);
}
function drawEncZombie(x, y, s, f) { ctx.save(); ctx.translate(x, y); ctx.scale(f * s, s); ctx.fillStyle = '#1a2420'; ctx.fillRect(-9, -42, 8, 42); ctx.fillRect(3, -42, 8, 42); rr(-14, -84, 28, 44, 6); ctx.fill(); circle(4, -96, 12); ctx.fill(); ctx.strokeStyle = '#1a2420'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, -78); ctx.lineTo(34, -70 + Math.sin(gameT * 4 + x) * 4); ctx.stroke(); ctx.fillStyle = '#ff6a5a'; circle(9, -98, 2.2); ctx.fill(); ctx.restore(); }
function drawEncHuman(x, y, s, col) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#2a3440'; ctx.fillRect(-9, -42, 8, 42); ctx.fillRect(3, -42, 8, 42); ctx.fillStyle = col; rr(-13, -84, 26, 44, 6); ctx.fill(); ctx.fillStyle = '#d7b08a'; circle(0, -97, 11); ctx.fill(); ctx.restore(); }

// ============================== 商人 / NPC（老陈） ==============================
function shopOfferState(o) {
  const tOk = repTier() >= o.t - 1, wbOk = facLv('workbench') >= o.wb; const miss = [];
  for (const [k, n] of o.give) { const have = (S.bag[k] || 0) + (S.stash[k] || 0); if (have < n) miss.push(`${ITEMS[k].name}×${n - have}`); }
  const g = o.get; let spaceOk = true;
  if (ITEMS[g[0]] && bagCanTake(g[0], g[1]) < g[1]) spaceOk = false;
  const reasons = [];
  if (!tOk) reasons.push(`声望需达「${REP_TIERS[o.t - 1].name}」（${REP_TIERS[o.t - 1].min}，当前 ${S.rep}）`);
  if (!wbOk) reasons.push(`工作台需 Lv.${o.wb}（当前 Lv.${facLv('workbench')}）`);
  if (miss.length) reasons.push('缺少：' + miss.join('、'));
  if (!spaceOk) reasons.push('背包空间不足');
  return { ok: reasons.length === 0, reasons, tOk, wbOk, miss };
}
function shopBuy(id) {
  const o = SHOP_OFFERS.find(x => x.id === id); if (!o) return false;
  const st = shopOfferState(o); if (!st.ok) { Sfx.deny(); showToast('无法兑换：' + st.reasons.join('；'), 2.6); return false; }
  for (const [k, n] of o.give) consumeAny(k, n);
  let msg = '';
  const g = o.get;
  if (g[0] === 'weapon') msg = grantWeapon(g[1], 0.35) || '';
  else if (g[0] === 'armor_high') msg = grantArmor(repTier() >= 4 ? 'checkpoint' : 'police') || '';
  else { const got = addItem(g[0], g[1]); msg = got > 0 ? `${ITEMS[g[0]].name} ×${got}` : ''; }
  S.shopTrades = (S.shopTrades || 0) + 1; Sfx.craft(); addRep(1, '与老陈交易'); saveGame();
  showToast(`以物易物：「${o.label}」完成 · ${msg}`, 2.6);
  return true;
}
function npcCurrentOffer() {
  const t = NPC_QUESTS[(S.npcQDone || 0) % NPC_QUESTS.length];
  const need = t.min ? randInt(t.min, t.max) : (t.need || 1);
  return { t, need };
}
function npcAccept() {
  if (S.npcQuest) { Sfx.deny(); showToast('老陈的委托还没完成呢', 1.6); return; }
  const { t, need } = npcCurrentOffer();
  const push = t.type === 'collect' ? 'collect:' + t.item : t.type === 'clear' ? 'clear:' + t.district : t.type;
  const title = { collect: '老陈的委托 · 搜刮', lock: '老陈的委托 · 开锁', clear: '老陈的委托 · 清场', horde: '老陈的委托 · 尸潮' }[t.type] || '老陈的委托';
  S.npcQuest = { id: t.id, type: t.type, push, need, prog: 0, lockLv: t.lockLv || 0, xp: t.xp, rep: t.rep, items: t.items.map(r => r.slice()), item: t.item || null, district: t.district || null, title, text: t.text.replace('N', need), claimed: false };
  if (t.type === 'collect') S.npcQuest.prog = Math.min(need, S.bag[t.item] || 0);
  Sfx.good(); saveGame(); showToast(`接下委托：${S.npcQuest.text}`, 2.8);
}
function npcClaim() {
  const q = S.npcQuest; if (!q) return;
  if (q.prog < q.need) { Sfx.deny(); showToast(`委托还没完成（${q.prog}/${q.need}）`, 1.6); return; }
  if (q.type === 'collect' && q.item) consumeAny(q.item, q.need);
  S.npcQuest = null; S.npcQDone = (S.npcQDone || 0) + 1;
  addXP(q.xp); const got = q.items.map(([k, n]) => grantLoot(k, n)).filter(Boolean);
  addRep(q.rep, '完成老陈的委托'); Sfx.levelup(); saveGame();
  showToast(`老陈的委托完成：经验 +${q.xp}` + (got.length ? ' · ' + got.join('、') : '') + ` · 声望 +${q.rep}`, 3.0);
}
// 老陈的精修：恢复全部武器/护具耐久并排除卡壳（需 声望「熟客」+ 工作台 Lv.2）
const NPC_SERVICE = { rep: 50, wb: 2, parts: 8, tape: 1 };
function npcServiceInfo() {
  const okRep = S.rep >= NPC_SERVICE.rep, okWb = facLv('workbench') >= NPC_SERVICE.wb, okP = (S.bag.parts || 0) >= NPC_SERVICE.parts, okT = (S.bag.ducttape || 0) >= NPC_SERVICE.tape;
  let need = false;
  for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) { const st = S.weapons[id]; if (st && st.owned && (st.dur < wDurMax(id) || st.jammed)) need = true; }
  for (const sl of ARMOR_SLOTS) { const inst = S.gear[sl]; if (inst && inst.dur < durMaxOf(inst)) need = true; }
  const reasons = []; if (!okRep) reasons.push(`声望需 ≥${NPC_SERVICE.rep}（当前 ${S.rep}）`); if (!okWb) reasons.push(`工作台需 Lv.${NPC_SERVICE.wb}`); if (!okP) reasons.push(`零件×${NPC_SERVICE.parts}（有 ${S.bag.parts || 0}）`); if (!okT) reasons.push(`胶带×${NPC_SERVICE.tape}（有 ${S.bag.ducttape || 0}）`);
  if (!need) reasons.push('所有装备都是满耐久');
  return { ok: reasons.length === 0, reasons };
}
function npcService() {
  const info = npcServiceInfo(); if (!info.ok) { Sfx.deny(); showToast('老陈摆摆手：' + info.reasons.join('；'), 2.4); return false; }
  takeItem('parts', NPC_SERVICE.parts); takeItem('ducttape', NPC_SERVICE.tape);
  for (const id of (typeof V11_ALLW !== 'undefined' ? V11_ALLW : SLOTS)) { const st = S.weapons[id]; if (st && st.owned) { st.dur = wDurMax(id); st.jammed = false; } }
  for (const sl of ARMOR_SLOTS) { const inst = S.gear[sl]; if (inst) inst.dur = durMaxOf(inst); }
  Sfx.craft(); saveGame(); showToast('老陈戴上老花镜忙活了半小时：全部武器与护具已精修至满耐久', 2.8); return true;
}
function drawShopPanel(bx, by, bw, bh) {
  const tier = repTier(); const tn = REP_TIERS[tier].name;
  // 头部：NPC 名片 + 声望（进度条移到右侧声望文字下方，不再与标题相撞）
  ctx.fillStyle = 'rgba(255,214,106,0.07)'; rr(bx, by, bw, 62, 10); ctx.fill();
  text(`${NPC.name} · ${NPC.title}`, bx + 14, by + 24, '#ffe2b0', 19, 'left', 800);
  text('“乱世里钱不如罐头好使。拿东西换，童叟无欺。”', bx + 14, by + 46, '#9fb0bc', 13, 'left', 600);
  text(`声望 ${S.rep} · 「${tn}」`, bx + bw - 14, by + 24, '#ffd66a', 17, 'right', 800);
  const nx = REP_TIERS[Math.min(tier + 1, REP_TIERS.length - 1)];
  text(tier >= REP_TIERS.length - 1 ? '已达最高声望等级' : `下一档「${nx.name}」还需 ${nx.min - S.rep} 声望`, bx + bw - 14, by + 46, '#8fa0ac', 12.5, 'right', 600);
  bar(bx + bw - 262, by + 53, 248, 6, clamp(S.rep / 140, 0, 1), '#ffd66a');
  // 左栏：货单（2 列 × 7 行）；右栏：委托 / 精修 / 情报
  const lw = 632, rx = bx + lw + 12, rw = bw - lw - 12;
  let y = by + 74;
  text(`以物易物货单（当前声望「${tn}」；工作台 Lv.${facLv('workbench')}）`, bx + 4, y, '#c8d2da', 14.5, 'left', 800);
  const avail = SHOP_OFFERS.filter(o => o.t <= tier + 1); const perCol = 7, cellH = 62, cw = lw / 2, cy0 = by + 80;
  const shown = avail.slice(0, perCol * 2);
  for (let i = 0; i < shown.length; i++) {
    const o = shown[i]; const st = shopOfferState(o); const col = Math.floor(i / perCol), row = i % perCol;
    const x = bx + col * cw, cy = cy0 + row * cellH, ch = cellH - 4;
    ctx.fillStyle = st.ok ? 'rgba(120,220,160,0.07)' : 'rgba(255,255,255,0.035)'; rr(x + 2, cy, cw - 8, ch, 8); ctx.fill();
    ctx.strokeStyle = st.ok ? 'rgba(120,220,160,0.32)' : 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1; rr(x + 2, cy, cw - 8, ch, 8); ctx.stroke();
    // 图标：所得物品
    const g = o.get; let icon = null, gname = o.label;
    if (g[0] === 'weapon') { icon = g[1]; gname = WEAPONS[g[1]].name; } else if (g[0] === 'armor_high') { gname = '高级护具（随机）'; } else { icon = g[0]; gname = `${ITEMS[g[0]].name}×${g[1]}`; }
    if (icon === null) { ctx.fillStyle = '#9fc8e8'; ctx.beginPath(); ctx.moveTo(x + 26, cy + 11); ctx.lineTo(x + 42, cy + 18); ctx.lineTo(x + 40, cy + 38); ctx.lineTo(x + 26, cy + 49); ctx.lineTo(x + 12, cy + 38); ctx.lineTo(x + 10, cy + 18); ctx.closePath(); ctx.fill(); text('甲', x + 26, cy + 34, '#10202c', 14, 'center', 900); }
    else if (WEAPONS[icon]) drawWeaponIcon(icon, x + 26, cy + 29, 40);
    else drawItemIcon(icon, x + 26, cy + 29, 40);
    const tx = x + 48;
    text(gname, tx, cy + 16, '#e8eef2', 13.5, 'left', 800);
    // 付出（缺料时整行标红并写明各材料持有量）
    const giveStr = o.give.map(([k, n]) => `${ITEMS[k].name}×${n}(${(S.bag[k] || 0) + (S.stash[k] || 0)})`).join('+');
    text((st.miss.length ? '缺：' : '付出：') + giveStr, tx, cy + 31, st.miss.length ? '#ff9a8a' : '#b8d8c0', 10.5, 'left', 600);
    // 门槛行：声望 + 工作台（任一项不足标红）+ 背包满提示
    const thOk = st.tOk && st.wbOk;
    text(`声望「${REP_TIERS[o.t - 1].name}」· 工作台Lv.${o.wb}` + (!st.ok && !st.miss.length && thOk ? ' · 背包满' : ''), tx, cy + 45, thOk ? (st.ok ? '#9fe8c0' : '#c8d8c8') : '#ff9a8a', 10.5, 'left', 700);
    uiButton('shop_buy', o.id, x + cw - 78, cy + 4, 70, 23, st.ok ? '兑换' : '未达成', { disabled: !st.ok, fs: st.ok ? 12.5 : 9.5, col: st.ok ? 'rgba(90,150,110,0.92)' : undefined });
  }
  const rest = SHOP_OFFERS.length - shown.length;
  if (rest > 0) text(`还有 ${rest} 件商品未列出——提升声望（悬赏 / 撑过尸潮 / 救助）并升级工作台后解锁`, bx + 4, by + bh - 10, '#6f8090', 11, 'left', 600);
  // ---- 右栏 ----
  let ry = by + 74;
  // 1) 委托
  text('委托（NPC 任务）', rx, ry, '#c8d2da', 14.5, 'left', 800); ry += 10;
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, ry, rw, 112, 8); ctx.fill();
  const q = S.npcQuest;
  if (q) {
    const done = q.prog >= q.need;
    text(q.title.length > 17 ? q.title.slice(0, 16) + '…' : q.title, rx + 10, ry + 20, '#ffe2b0', 13.5, 'left', 800);
    let ly = ry + 40; for (const ln of wrapLines(q.text, rw - 24, 12, 600)) { text(ln, rx + 10, ly, '#c8d2da', 12, 'left', 600); ly += 17; }
    bar(rx + 10, ry + 74, rw - 20, 9, q.prog / q.need, done ? '#7fd8a0' : '#e8c24a');
    const rwStr = `进度 ${q.prog}/${q.need} · 奖励：经验+${q.xp} 声望+${q.rep} · ${q.items.map(([k, n]) => `${ITEMS[k] ? ITEMS[k].name : k}×${n}`).join('、')}`;
    text(rwStr, rx + 10, ry + 100, done ? '#9fe8a0' : '#9fb0bc', 10.5, 'left', 700);
    uiButton('npc_claim', null, rx + rw - 86, ry + 10, 76, 26, done ? '领取' : '进行中', { disabled: !done, fs: 12.5, col: 'rgba(90,150,110,0.92)' });
  } else {
    const { t, need } = npcCurrentOffer(); const txt = t.text.replace('N', need);
    text('老陈的委托（可接取）', rx + 10, ry + 20, '#ffe2b0', 13.5, 'left', 800);
    uiButton('npc_accept', null, rx + rw - 86, ry + 10, 76, 26, '接取', { fs: 12.5, col: 'rgba(200,150,70,0.9)' });
    let ly = ry + 40; for (const ln of wrapLines(txt, rw - 20, 12, 600)) { text(ln, rx + 10, ly, '#c8d2da', 12, 'left', 600); ly += 17; }
    text(`奖励：经验+${t.xp} 声望+${t.rep} · ${t.items.map(([k, n]) => `${ITEMS[k] ? ITEMS[k].name : k}×${n}`).join('、')}`, rx + 10, ry + 100, '#9fb0bc', 10.5, 'left', 700);
  }
  ry += 122;
  // 2) 精修服务
  const srv = npcServiceInfo();
  text('精修服务（高级装备维修）', rx, ry, '#c8d2da', 14.5, 'left', 800); ry += 10;
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, ry, rw, 76, 8); ctx.fill();
  text('全部武器 + 护具恢复满耐久、排除卡壳', rx + 10, ry + 20, '#e8eef2', 12.5, 'left', 700);
  text(`耗 零件×${NPC_SERVICE.parts}+胶带×${NPC_SERVICE.tape} · 声望≥${NPC_SERVICE.rep} · 工作台Lv.${NPC_SERVICE.wb}`, rx + 10, ry + 38, '#9fb0bc', 10.5, 'left', 600);
  if (!srv.ok) { const rs = srv.reasons.slice(0, 2).map(r => r.replace(/（[^）]*）/g, '')).join('；') + (srv.reasons.length > 2 ? ` 等 ${srv.reasons.length} 项` : ''); text('✘ ' + rs, rx + 10, ry + 58, '#ff8a7a', 11.5, 'left', 700); }
  else text('✔ 可以精修', rx + 10, ry + 58, '#9fe8a0', 12, 'left', 700);
  uiButton('npc_service', null, rx + rw - 86, ry + 22, 76, 30, '精修', { disabled: !srv.ok, fs: 13, col: 'rgba(90,150,110,0.92)' });
  ry += 88;
  // 3) 情报
  text('街区情报', rx, ry, '#c8d2da', 14.5, 'left', 800); ry += 10;
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(rx, ry, rw, 122, 8); ctx.fill();
  const tip = NPC_TIPS.find(t => t.ok()); let ty = ry + 22;
  for (const ln of wrapLines(tip ? tip.text : '', rw - 20, 12.5, 600)) { text(ln, rx + 10, ty, '#cfe0d6', 12.5, 'left', 600); ty += 18; }
  text(`已解锁街区 ${['market', 'hardware', 'police', 'hospital', 'checkpoint'].filter(id => id === 'market' || gateInfo(id).ok).length}/5 · 最高危险 ${curMaxDanger()} → 下一目标：${NPC_TIPS.findIndex(t => t.ok()) + 1}`, rx + 10, ry + 110, '#8fa0ac', 10.5, 'left', 600);
}
function drawNpcStation(st) {
  const sx = st.x * PPM - camX; if (sx < -140 || sx > W + 140) return;
  const near = promptInfo && promptInfo.act === 'npc';
  if (near) { const gg = ctx.createRadialGradient(sx, GY - 50, 10, sx, GY - 50, 150); gg.addColorStop(0, 'rgba(255,214,106,0.2)'); gg.addColorStop(1, 'rgba(255,214,106,0)'); ctx.fillStyle = gg; ctx.fillRect(sx - 160, GY - 210, 320, 250); }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(sx, GY + 8, 70, 8, 0, 0, Math.PI * 2); ctx.fill();
  // 老陈（披军大衣的瘦高男人）
  const bob = Math.sin(gameT * 1.6) * 1.5;
  ctx.fillStyle = '#2a3038'; ctx.fillRect(sx - 12, GY - 44, 9, 44); ctx.fillRect(sx + 3, GY - 44, 9, 44);
  ctx.fillStyle = '#5a6a4a'; rr(sx - 16, GY - 92 + bob, 32, 50, 7); ctx.fill();
  ctx.fillStyle = '#3a4636'; rr(sx - 16, GY - 92 + bob, 10, 50, 4); ctx.fill();
  ctx.fillStyle = '#d7b08a'; circle(sx, GY - 104 + bob, 11); ctx.fill();
  ctx.fillStyle = '#3a3f46'; rr(sx - 12, GY - 116 + bob, 24, 8, 3); ctx.fill(); rr(sx - 14, GY - 108 + bob, 28, 4, 2); ctx.fill();
  // 手推货车
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(sx + 46, GY - 40, 22, 40);
  ctx.fillStyle = '#2a2a2a'; circle(sx + 57, GY - 6, 8); ctx.fill();
  ctx.fillStyle = '#c9a24a'; for (let i = 0; i < 3; i++) { rr(sx + 60 + (i % 2) * 6, GY - 40 - i * 16, 18, 14, 3); ctx.fill(); }
  // 煤油灯
  ctx.fillStyle = '#3a3024'; ctx.fillRect(sx - 54, GY - 108, 3, 108);
  const lg = ctx.createRadialGradient(sx - 52, GY - 112, 2, sx - 52, GY - 112, 70); lg.addColorStop(0, 'rgba(255,200,110,0.5)'); lg.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = lg; ctx.fillRect(sx - 122, GY - 182, 140, 140);
  ctx.fillStyle = '#ffd66a'; circle(sx - 52, GY - 112, 4.5); ctx.fill();
  text(`${NPC.name} · 商人`, sx, GY - 134 + bob, near ? '#ffe2a8' : 'rgba(220,210,190,0.65)', 16, 'center', 700);
  if (!S.npcQuest && !S.flags._npcHint) { /* 轻量提示 */ }
  if (S.npcQuest && S.npcQuest.prog >= S.npcQuest.need) { ctx.fillStyle = Math.floor(gameT * 2.5) % 2 ? '#ffd66a' : '#ff9a3a'; circle(sx + 20, GY - 124, 6); ctx.fill(); text('!', sx + 20, GY - 123.5, '#2a1a04', 11, 'center', 900); }
}

// ============================== 数值表 / 帮助面板（教程 + 系统清单） ==============================
function drawHelpPanel(bx, by, bw, bh) {
  // ---- 1) 危险等级数值表（整行 7 列；长说明另起脚注行，避免串列） ----
  text('危险等级数值表（1~5）', bx + 4, by + 14, '#ffe2b0', 17, 'left', 800);
  text('公式：丧尸血量 ×(1+0.15×(危险−1))×难度；伤害 ×(1+0.10×(危险−1))×难度；尸潮波数 = clamp(1+⌊(危险+⌊等级/2⌋)/3⌋+难度, 1, 4)', bx + 4, by + 34, '#8fa0ac', 11.5, 'left', 600);
  const cols = [{ t: '危险', w: 66 }, { t: '街区', w: 112 }, { t: '丧尸血量', w: 104 }, { t: '伤害', w: 76 }, { t: '锁等级', w: 100 }, { t: '资源层级（高区掉高级材料/图纸/武器）', w: 434 }, { t: '尸潮波数', w: 118 }];
  let x = bx + 2; const hy = by + 54;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(bx, hy - 8, bw, 25, 5); ctx.fill();
  for (const c of cols) { text(c.t, x + c.w / 2, hy + 8, '#c8d2da', 12, 'center', 800); x += c.w; }
  for (let i = 0; i < BALANCE_TABLE.length; i++) {
    const r = BALANCE_TABLE[i]; const y = hy + 24 + i * 28; x = bx + 2;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.05)'; rr(bx, y - 8, bw, 26, 4); ctx.fill();
    ctx.fillStyle = DANGER_COL[r.d]; rr(x + 4, y - 3, 6, 17, 2); ctx.fill();
    text('★'.repeat(r.d), x + 32, y + 8, DANGER_COL[r.d], 11.5, 'center', 800); x += cols[0].w;
    text(r.name, x + 4, y + 8, '#e8eef2', 12.5, 'left', 700); x += cols[1].w;
    text(r.hp.split('（')[0], x + 18, y + 8, '#c8d2da', 11.5, 'left', 600); x += cols[2].w;
    text(r.dmg.split('（')[0], x + 18, y + 8, '#ffb49a', 11.5, 'left', 600); x += cols[3].w;
    text(r.lock, x + 12, y + 8, '#ffd66a', 11.5, 'left', 700); x += cols[4].w;
    text(r.res, x + 4, y + 8, '#a8d8b8', 11, 'left', 600); x += cols[5].w;
    text(r.horde, x + 12, y + 8, '#ff9a8a', 11.5, 'left', 700);
  }
  let y = hy + 24 + 5 * 28 + 2;
  text('基础数值：步行 36HP · 奔跑 24 · 厚皮 105（高减伤）· 嘶吼 40 · 特殊感染者 260HP（Boss，掉稀有装备/钥匙）；基础伤害 9', bx + 6, y, '#7f909e', 11, 'left', 600);
  y += 22;
  // ---- 2) 进入门槛 ----
  text('进入门槛（评分 = 最佳武器 + 次佳武器一半 + 护具分 + 设施总分×4）', bx + 4, y, '#c8d2da', 13, 'left', 800); y += 6;
  for (const r of BALANCE_TABLE) { y += 18; text(`危险 ${r.d} · ${r.name}：${r.gate}`, bx + 12, y, DANGER_COL[r.d], 12, 'left', 600); }
  y += 22;
  text('当前难度：' + diff().name + ' —— ' + diff().desc, bx + 4, y, diff().col, 12.5, 'left', 700); y += 19;
  text('低区防无限刷：同一街区第 2/3/4/5+ 次进入，掉落与丧尸密度 ×0.8/0.6/0.4/0.3；睡一觉后重置一次递减。首次前往新街区不会触发遭遇。', bx + 4, y, '#8fa0ac', 11.5, 'left', 600); y += 18;
  text('攀爬链：高危险区掉落高级材料与图纸 → 回安全屋升级工作台/设施 → 制作更高层级装备 → 达到下一街区评分门槛。', bx + 4, y, '#8fa0ac', 11.5, 'left', 600);
  // ---- 3) 操作速查（底部两列） ----
  const ky0 = Math.max(y + 30, by + bh - 92);
  text('操作速查（开始界面有完整 5 步教程）', bx + 4, ky0, '#ffe2b0', 13.5, 'left', 800);
  const keys = [
    'A/D 移动 · 鼠标瞄准 · 左键 攻击 · R 装弹/排障',
    'W 跳跃（耗体 8）· Shift 奔跑（每秒耗 9）· Ctrl/C 蹲伏潜行',
    '右键/空格 推击（耗体 10：击退+硬直，可打断前摇）',
    '近战越重耗体越多；体力越低挥舞越慢（×1.22 / ×1.55）',
    'E 交互/搜刮（弹窗逐件或全部拾取）· 按住 E 开锁',
    'F 进食 · G 用药 · T 跳过对白 · Esc 关闭面板',
    '1~9、0、-、=、[、] 或滚轮：切换 14 格武器栏',
    '安全屋标签页：仓库/设施/制作/维修/睡眠/存档/任务板/书桌/地图/老陈/数值表'
  ];
  for (let i = 0; i < keys.length; i++) { const col = Math.floor(i / 4), row = i % 4; text('· ' + keys[i], bx + 6 + col * 506, ky0 + 20 + row * 17.5, '#b8c4ce', 11.5, 'left', 600); }
}
// ============================== v4：物理掉落物 / 丧尸尸体 ==============================
function spawnDrop(k, n, x) {
  if (!ITEMS[k] || !world) return;
  FX.drops.push({ k, n: n || 1, x: clamp(x, 2.2, world.len - 1), y: 0.9, vx: rand(-2.4, 2.4), vy: rand(2.6, 4.6), rot: rand(0, 6.28), spin: rand(-9, 9), t: 0, life: 28, taken: false, magnet: false });
}
function drawZombieCorpse(z, sx) {
  const d = ZOMBIES[z.type]; const s = d.h / 1.7; const dt = z.deadT || 0;
  const t = clamp(dt * 2.4, 0, 1); const ease = 1 - Math.pow(1 - t, 3);
  const fade = dt > 7.5 ? clamp((9 - dt) / 1.5, 0, 1) : 1;
  ctx.save(); ctx.globalAlpha = fade * 0.96;
  ctx.fillStyle = 'rgba(70,14,14,0.5)'; ctx.beginPath(); ctx.ellipse(sx, GY + 6, (26 + ease * 34) * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(sx, GY - (z.kbH || 0) * PPM * 0.8); ctx.scale((z.fallDir || 1) * s, s); ctx.rotate(-ease * 1.45);
  const c1 = z.type === 'brute' ? '#4a5a52' : z.type === 'special' ? '#3a1c2a' : z.type === 'screamer' ? '#5a4a6a' : '#3e4e44';
  ctx.fillStyle = c1; ctx.fillRect(-10, -44, 9, 44); ctx.fillRect(3, -44, 9, 44);
  ctx.fillStyle = z.type === 'special' ? '#2a1220' : '#2c3a32'; rr(-15, -88, 30, 46, 7); ctx.fill();
  ctx.fillStyle = z.type === 'special' ? '#6a3a4a' : '#7a8c7a'; circle(4, -99, 12); ctx.fill();
  ctx.strokeStyle = c1; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, -80); ctx.lineTo(36, -72); ctx.stroke();
  ctx.fillStyle = 'rgba(120,24,20,0.8)'; circle(6, -62, 5); circle(-4, -74, 4);
  ctx.restore();
}

// ============================== v4：调试 / 自动化测试接口扩展 ==============================
Object.defineProperties(window.__UC, {
  lootPop: { get() { return LOOTPOP; } }, enc: { get() { return S.enc; } }, travel: { get() { return S.travel; } }, hitStop: { get() { return hitStop; } }, drops: { get() { return FX.drops; } }
});
Object.assign(window.__UC, {
  DIFFS, DIFF_ORDER, BALANCE_TABLE, SHOP_OFFERS, ENC_DEFS, ENC_ORDER, ENC_BY_DANGER, TUTORIAL_STEPS, NPC_QUESTS, NPC, NPC_TIPS, WEAPON_AFFIXES, WEAPON_AFFIX_KEYS, QUAL, QUAL_COL, REP_TIERS, SLOT_KEYS, DANGER_COL,
  diff, hordeAt, stamMax, stamRatio, stamSlow, meleeStamCost, PUSH_STAM, JUMP_STAM, SPRINT_STAM, spendStamina, repTier, addRep, wDurMax, wQualBonus, wDisplayName, wQualLine, rollWeaponInstance, grantWeapon, fireRateOf,
  drawItemIcon, drawWeaponIcon, spawnDrop, startTravel, makeEnc, finishTravel, encChoose, startEncFight, checkEncFight, checkEncFightNow: checkEncFight,
  popList, popCount, openPop, openPendingPop, closePop, syncPop, lootTake, lootTakeAll, lootContainer: (n, lb) => lootContainer(n, lb), lootPopAt(i) { return lootTake(i); }, lootPopAll: lootTakeAll,
  shopBuy, shopOfferState, npcAccept, npcClaim, npcService, npcServiceInfo, npcCurrentOffer, howToClearEnc(i) { return S.enc ? S.enc.opts[i] : null; }, encForce(type, dest) { S.travel = S.travel || { dest: dest || 'hardware', cost: { minutes: 30, hunger: 5, rest: 6 } }; S.enc = makeEnc(type, dest || 'hardware'); S.panel = 'enc'; return S.enc; },
  forceTravelDest(id) { S.travel = S.travel || { dest: id, cost: { minutes: 30, hunger: 5, rest: 6 } }; }
});

