// =====================================================================================
//  v22 美术层 C（p26c）：HUD/UI 全量重排
//    · 左上状态框紧凑 + 低血/疼痛强警告 · 右上任务追踪字号对比提升
//    · 左下武器栏精简去重（无重复 Lv）· 右下 1~9 快捷栏彻底重做（类型色边/键位角标/堆叠/选中高亮）
//    · 护具/评分/声望/背包/负重整合为快捷栏上方一条细条 · E 胶囊上移居中不叠物件 · toast 改底部细条快淡出
//  纯绘制层：交互热区 id 与 payload 保持与旧版一致（v9_lvdot / v9_qfold / v9_quick / v15_med）。
// =====================================================================================
function v22ItemKind(it) { if (!it) return 'mat'; return it.kind || 'ammo'; }
const V22_KIND_COL = { gun: '#e8b24a', melee: '#e8b24a', ammo: '#d9a441', med: '#e0564e', food: '#7fd86a', tool: '#5fb0e0', mat: '#a89a80', quest: '#b58ae8', bp: '#59c8b4' };
function v22KindCol(kind) { return V22_KIND_COL[kind] || '#8a98a6'; }
// 槽位类型色：武器统一金色系（枪=暖金、近战=琥珀），物品按 ITEMS.kind
function v22SlotKind(sl) { if (!sl) return null; if (sl.kind === 'w') { const w = WEAPONS[sl.id]; return w && w.kind === 'gun' ? 'gun' : 'melee'; } const it = ITEMS[sl.id]; return it ? v22ItemKind(it) : 'mat'; }
function v22PlainWeaponName(id) { const raw = wDisplayName(id); const w = WEAPONS[id]; return raw.replace(/^Lv\.\d+\s*/, '') || (w ? w.name : id); }

function drawHUD() {
  if (S.phase !== 'playing') return;
  const sc = SCENES[S.sceneId]; if (!sc) return;
  const w = WEAPONS[S.weaponId]; const st = S.weaponId === 'fists' ? null : S.weapons[S.weaponId];
  const inDistrict = sc.danger > 0 && S.sceneId !== 'safehouse';
  const clsDef = (typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === S.cls)) || null;

  // ================= 左上：紧凑状态框（突出低血 / 疼痛 / 流血警告） =================
  {
    const x = 14, y = 12, w0 = 296;
    const icons = [];
    if (S.bleed > 0) icons.push({ k: '流血', col: '#f08a7a', txt: '×' + S.bleed, blink: true });
    if (painEff() > 5) icons.push({ k: '疼痛', col: '#ff9a4a', txt: Math.round(painEff()), blink: painEff() > 45 });
    if (S.fatigue > 8) icons.push({ k: '疲劳', col: '#8fb4d0', txt: Math.round(S.fatigue), blink: S.fatigue > 60 });
    if (S.painkiller > 0) icons.push({ k: '镇痛', col: '#5fd39b', txt: Math.ceil(S.painkiller) + 's', blink: false });
    if (S.nausea > 0) icons.push({ k: '中毒', col: '#9fd85a', txt: Math.ceil(S.nausea) + 's', blink: false });
    const hpR = S.hp / maxHp(), lowHp = hpR < 0.3, lowH = S.hunger < LOW_HUNGER, lowR = S.rest < LOW_REST;
    const sm = stamMax(), sr = stamRatio(), lowS = S.stamina <= 0, lowS2 = sr < 0.25;
    const hgt = 160 + (icons.length ? 26 : 0);
    const pul = 0.5 + 0.5 * Math.abs(Math.sin(gameT * 6.5));
    ctx.fillStyle = 'rgba(7,10,14,0.72)'; rr(x, y, w0, hgt, 11); ctx.fill();
    ctx.strokeStyle = lowHp ? `rgba(255,86,72,${0.45 + 0.5 * pul})` : 'rgba(150,170,190,0.22)'; ctx.lineWidth = lowHp ? 2.2 : 1; rr(x, y, w0, hgt, 11); ctx.stroke();
    // 标题行
    text(`Lv.${S.level}`, x + 12, y + 20, '#f0c15a', 20, 'left', 800);
    text(clsDef ? clsDef.name : '幸存者', x + 72, y + 21, '#dbe4ec', 13.5, 'left', 700);
    if (S.attrPoints > 0 || S.skillPoints > 0) {
      ctx.save(); ctx.globalAlpha = 0.62 + 0.38 * Math.abs(Math.sin(gameT * 4));
      ctx.fillStyle = 'rgba(240,193,90,0.18)'; rr(x + w0 - 152, y + 8, 144, 22, 6); ctx.fill();
      text(`● 属性 ${S.attrPoints} · 技能 ${S.skillPoints} (C)`, x + w0 - 80, y + 20, '#ffc65a', 12, 'center', 800); ctx.restore();
    } else text(`第 ${S.day} 天`, x + w0 - 12, y + 20, 'rgba(176,192,208,0.88)', 12, 'right', 600);
    if (V9.dot > 0) {
      ctx.save(); ctx.globalAlpha = pul; ctx.fillStyle = '#ff3b30'; circle(x + w0 - 2, y + 2, 10); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; circle(x + w0 - 2, y + 2, 10); ctx.stroke(); ctx.restore();
      text('!', x + w0 - 2, y + 6, '#fff', 13, 'center', 900);
      hot.push({ id: 'v9_lvdot', payload: null, x: x + w0 - 22, y: y - 8, w: 38, h: 26, disabled: false });
    }
    const bx = x + 11, bw = w0 - 22; let by = y + 38;
    const row = (lab, frac, col, valTxt, flash, ch, emph) => {
      ctx.save(); if (flash) ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = hexA(col, 0.95); rr(bx, by - 1, 22, 17, 5); ctx.fill();
      if (typeof v19StatusIcon === 'function') v19StatusIcon(ch, bx + 11, by + 7.5, col); else text(ch, bx + 11, by + 11.5, '#0b1014', 11, 'center', 900);
      text(lab, bx + 28, by + 11, flash ? col : '#c4d2de', 12.5, 'left', 700);
      const barX = bx + 58, barW = bw - 58 - 78;
      ctx.fillStyle = 'rgba(255,255,255,0.13)'; rr(barX, by + 3, barW, 9, 4.5); ctx.fill();
      const ww = clamp(frac, 0, 1) * (barW - 4);
      if (ww > 1) { ctx.fillStyle = col; rr(barX + 2, by + 5, ww, 5, 2.5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.28)'; rr(barX + 2, by + 5, ww, 1.6, 0.8); ctx.fill(); }
      if (emph) { ctx.strokeStyle = `rgba(255,86,72,${0.5 + 0.5 * pul})`; ctx.lineWidth = 1.6; rr(barX - 2, by + 1, barW + 4, 13, 5); ctx.stroke(); }
      text(valTxt, bx + bw, by + 11.5, flash ? col : '#e6edf3', emph ? 14.5 : 13, 'right', emph ? 800 : 700);
      ctx.restore(); by += 19;
    };
    row('生命', hpR, lowHp ? '#ff4a44' : '#e0564e', `${Math.ceil(S.hp)}/${maxHp()}`, lowHp, '命', lowHp);
    row('体力', sr, lowS ? '#ff5a3a' : lowS2 ? '#ffb24a' : '#7fd86a', `${Math.round(S.stamina)}/${sm}`, lowS, '力', false);
    row('饱腹', S.hunger / 100, lowH ? '#ff6a3a' : '#d9903a', nf1(S.hunger) + '%', lowH, '饱', false);
    row('休息', S.rest / 100, lowR ? '#ff8a3a' : '#4a9ad9', nf1(S.rest) + '%', lowR, '休', false);
    row('感染', clamp(S.infection, 0, 100) / 100, S.infection >= 100 ? '#e03a8a' : S.infection >= 60 ? '#d0745a' : S.infection > 0.5 ? '#a070c8' : '#5f6e7a', nf1(S.infection) + '%', S.infection >= 60, '染', false);
    // 经验
    const yb = y + 148, xw = bw, xr = clamp(V9.xpShow, 0, 1), fl = clamp(V9.xpFlash, 0, 1);
    text(`经验 ${Math.round(S.xp)} / ${xpNext()}`, bx, yb - 6, 'rgba(232,206,136,0.92)', 11.5, 'left', 600);
    if (V9.gainT > 0 && V9.gain > 0) { ctx.save(); ctx.globalAlpha = clamp(V9.gainT / 0.6, 0, 1); text(`+${Math.round(V9.gain)} EXP`, bx + xw, yb - 6, '#ffe58a', 12, 'right', 800); ctx.restore(); }
    ctx.fillStyle = 'rgba(255,214,106,0.18)'; rr(bx, yb, xw, 6, 3); ctx.fill();
    if (fl > 0.02) { ctx.save(); ctx.globalAlpha = fl * 0.65; ctx.fillStyle = '#fff2b0'; rr(bx - 2, yb - 2, xw * xr + 4, 10, 5); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = fl > 0.05 ? '#fff0a8' : '#e8c24a'; rr(bx, yb, Math.max(2, xw * xr), 6, 3); ctx.fill();
    if (V9.gainT <= 0) V9.gain = 0;
    // 异常小标签
    if (icons.length) {
      let ix = x + 10, iy = y + 162;
      for (let i = 0; i < Math.min(3, icons.length); i++) { const ic = icons[i]; const lab = ic.k + ' ' + ic.txt; ctx.save(); ctx.font = `800 12px ${FONT}`; const tw = ctx.measureText(lab).width; ctx.restore();
        const wd = tw + 16; if (ix + wd > x + w0 - 6) break;
        ctx.save(); if (ic.blink) ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(gameT * 6));
        ctx.fillStyle = hexA(ic.col, 0.22); rr(ix, iy, wd, 20, 6); ctx.fill(); ctx.strokeStyle = hexA(ic.col, 0.92); ctx.lineWidth = 1.2; rr(ix, iy, wd, 20, 6); ctx.stroke();
        text(lab, ix + wd / 2, iy + 10.5, ic.col, 12, 'center', 800); ctx.restore(); ix += wd + 4; }
    }
  }

  // ================= 右上：区域 · 危险 · 威胁条 · 任务追踪（大字号高对比） =================
  {
    const rx = W - 16;
    if (sc.danger === 0) {
      text('安全屋 · 休整区', rx, 28, '#a8e0b8', 20, 'right', 800);
      text(`难度「${diff().name}」 · 击杀 ${S.kills} · 尸潮 ${S.hordes} · 用时 ${fmtTime(S.playTime)}`, rx, 52, 'rgba(190,206,220,0.9)', 13, 'right', 600);
    } else {
      const dcol = DANGER_COL[sc.danger] || '#ffd66a';
      const nm = sc.name.replace(/\s*·?\s*(街区|区域)?$/, '');
      ctx.fillStyle = 'rgba(6,9,13,0.46)'; rr(rx - 250, 12, 254, 48, 10); ctx.fill();
      text(nm, rx - 92, 30, '#ffe6b8', 20, 'right', 800);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i < sc.danger ? dcol : 'rgba(255,255,255,0.16)'; rr(rx - 84 + i * 16, 18, 12, 15, 3); ctx.fill(); }
      const hAt = hordeAt(); const warnAt = Math.max(40, hAt - 32); const tv = TH.v;
      const tcol = TH.horde ? '#ff4a3a' : tv >= warnAt ? '#ff9a3a' : tv >= hAt * 0.4 ? '#e8c24a' : '#6fa8d8';
      const warnBlink = TH.horde || tv >= warnAt || TH.warn;
      const bw = 226, bx = rx - bw, byy = 44;
      ctx.save(); if (warnBlink) ctx.globalAlpha = 0.62 + 0.38 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = 'rgba(6,9,13,0.62)'; rr(bx - 4, byy - 5, bw + 8, 16, 8); ctx.fill();
      ctx.fillStyle = hexA(tcol, 0.94); rr(bx, byy - 1.5, Math.max(3, clamp(tv / hAt, 0, 1) * bw), 7, 3.5); ctx.fill();
      text(TH.horde ? `尸潮 ${TH.wave}/${TH.waves} 波` : (tv >= warnAt ? `⚠ 威胁 ${Math.round(tv)}/${hAt}` : `威胁 ${Math.round(tv)}/${hAt}`), bx - 10, byy + 3, tv >= warnAt ? '#ffb89a' : 'rgba(214,226,236,0.95)', 13, 'right', 800);
      ctx.restore();
      if (TH.cooldown > 0) text(`威胁冷却 ${Math.ceil(TH.cooldown)}s`, rx, byy + 24, 'rgba(190,206,220,0.85)', 12.5, 'right', 600);
      else if (inDistrict) text(`产出 ${Math.round(lootMult() * 100)}% · 第${S.visits[sc.id] || 1}次探索`, rx, byy + 24, 'rgba(190,206,220,0.85)', 12.5, 'right', 600);
    }
    // 任务追踪
    const activeQ = S.quests.filter(q => !q.claimed);
    const totalQ = activeQ.length + (S.npcQuest ? 1 : 0);
    const qy0 = sc.danger === 0 ? 86 : 98; const qx = rx - 330, qw = 330;
    const rows = V9.qCol ? 0 : Math.min(3, totalQ), lineH = 23;
    const hh = 34 + (V9.qCol ? 0 : (rows ? rows * lineH + 8 : 26));
    ctx.fillStyle = 'rgba(5,8,12,0.62)'; rr(qx, qy0 - 18, qw, hh, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,140,0.22)'; ctx.lineWidth = 1; rr(qx, qy0 - 18, qw, hh, 10); ctx.stroke();
    hot.push({ id: 'v9_qfold', payload: null, x: qx, y: qy0 - 18, w: qw, h: 30, disabled: false });
    text(`任务追踪 · ${totalQ}${V9.qCol ? ' ▸' : ' ▾'}`, rx - 10, qy0, '#ffd98a', 15.5, 'right', 800);
    if (!V9.qCol && rows > 0) {
      let qy = qy0 + 25, qn = 0;
      if (S.npcQuest && qn < 3) { const q = S.npcQuest; const dn = q.prog >= q.need; v19TextFit(`◆ 老陈·${q.title.replace('老陈的委托 · ', '')} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 10, qy, qw - 20, dn ? '#9df0b2' : '#ffe08a', 14.5, 700, 'right', 12); qy += lineH; qn++; }
      for (const q of activeQ) { if (qn >= 3) break; const dn = q.prog >= q.need; v19TextFit(`· ${q.title} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 10, qy, qw - 20, dn ? '#9df0b2' : '#e4ecf4', 14.5, 700, 'right', 12); qy += lineH; qn++; }
      if (totalQ > rows) text(`… 还有 ${totalQ - rows} 条（点击展开）`, rx - 10, qy, 'rgba(190,206,220,0.9)', 13, 'right', 600);
    } else if (!V9.qCol && !rows) text('回安全屋任务板接任务（E 任务板）', rx - 10, qy0 + 26, 'rgba(190,206,220,0.9)', 13.5, 'right', 600);
    // 连杀
    if (V9.combo >= 2 && V9.comboT > 0) {
      const cw = 152, cx0 = rx - cw, cy0 = qy0 + hh + 4;
      ctx.fillStyle = 'rgba(30,16,6,0.82)'; rr(cx0, cy0, cw, 24, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,70,0.78)'; ctx.lineWidth = 1.2; rr(cx0, cy0, cw, 24, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,170,70,0.85)'; rr(cx0 + 2, cy0 + 21, (cw - 4) * clamp(V9.comboT / 6.5, 0, 1), 2, 1); ctx.fill();
      text(TH.horde ? `尸潮连杀 ×${V9.combo}` : `连杀 ×${V9.combo}`, cx0 + cw / 2, cy0 + 12.5, '#ffcf7a', 13, 'center', 800);
    }
  }

  // ================= 顶部中间：尸潮预警 / Boss / 尸潮横幅 =================
  let bannerY = 96;
  if (V19H.warnT > 0 && TH.horde) {
    const p2 = 0.5 + 0.5 * Math.abs(Math.sin(gameT * 7.5));
    ctx.save();
    const gr = ctx.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, `rgba(255,50,40,${0.30 * p2})`); gr.addColorStop(0.16, 'rgba(255,50,40,0)'); gr.addColorStop(0.84, 'rgba(255,50,40,0)'); gr.addColorStop(1, `rgba(255,50,40,${0.30 * p2})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const gv = ctx.createLinearGradient(0, H - 120, 0, H); gv.addColorStop(0, 'rgba(255,50,40,0)'); gv.addColorStop(1, `rgba(255,50,40,${0.24 * p2})`);
    ctx.fillStyle = gv; ctx.fillRect(0, H - 120, W, 120);
    ctx.restore();
  }
  if (inDistrict && bossRef && !bossRef.dead) {
    const bw = 430, bx = W / 2 - bw / 2, by = bannerY;
    ctx.fillStyle = 'rgba(20,8,14,0.84)'; rr(bx, by, bw, 40, 9); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,150,0.65)'; ctx.lineWidth = 1.6; rr(bx, by, bw, 40, 9); ctx.stroke();
    text(`☠ ${ZOMBIE_NAME[bossRef.type] || '特殊感染者'}  Lv.${bossRef.danger || sc.danger}`, bx + 14, by + 15, '#ff8ac0', 14, 'left', 800);
    text(`${Math.ceil(bossRef.hp)} / ${bossRef.maxHp}`, bx + bw - 14, by + 15, '#ffd0e0', 13, 'right', 700);
    bar(bx + 14, by + 24, bw - 28, 9, bossRef.hp / bossRef.maxHp, '#e03a8a', 'rgba(0,0,0,0.5)');
    bannerY += 46;
  }
  if (inDistrict && TH.horde && TH.waves > 0) {
    const cap = v19MaxActive(); let alive = 0; for (const z of zombies) if (!z.dead) alive++;
    const pulse = 0.66 + 0.34 * Math.abs(Math.sin(gameT * 6.5)); const bw = 560, bx = W / 2 - bw / 2, by = bannerY;
    ctx.fillStyle = `rgba(128,14,10,${0.80 * pulse})`; rr(bx, by, bw, 38, 9); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,100,${0.85 * pulse})`; ctx.lineWidth = 1.6; rr(bx, by, bw, 38, 9); ctx.stroke();
    const txt = V19H.warnT > 0 ? `⚠ 尸潮即将到来 · ${TH.waves} 波 · 约 ${Math.ceil(V19H.warnT)} 秒后涌入`
      : `☠ 尸潮来袭 · 第 ${TH.wave}/${TH.waves} 波 · 场上 ${alive}/${cap}${TH.pending > 0 ? ` · 排队 ${TH.pending}` : ''} · 击杀 ${V19H.killed || 0}`;
    text(txt, W / 2, by + 20.5, '#ffe6dc', 15, 'center', 800);
  } else if (inDistrict && TH.v >= Math.max(40, hordeAt() - 32)) {
    const pulse = 0.5 + 0.5 * Math.sin(gameT * 7); const bw = 400, bx = W / 2 - bw / 2, by = bannerY;
    ctx.fillStyle = `rgba(120,60,10,${0.66 * pulse})`; rr(bx, by, bw, 32, 8); ctx.fill();
    text(`⚠ 威胁过高：丧尸正在聚集（${Math.round(TH.v)}/${hordeAt()}）`, W / 2, by + 17, '#ffe8c8', 14, 'center', 800);
  }
  if (inDistrict && TH.horde && V19H.entryT > 0 && V19H.entrySide) {
    const a = clamp(V19H.entryT / 1.6, 0, 1); const side = V19H.entrySide; const pul2 = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 9));
    ctx.save(); ctx.globalAlpha = Math.min(1, a + 0.2);
    const ex = side > 0 ? W - 34 : 34, ey = H / 2;
    ctx.fillStyle = `rgba(255,120,90,${0.5 * pul2})`; rr(side > 0 ? W - 128 : 12, ey - 18, 116, 36, 10); ctx.fill();
    ctx.strokeStyle = `rgba(255,170,140,${pul2})`; ctx.lineWidth = 1.6; rr(side > 0 ? W - 128 : 12, ey - 18, 116, 36, 10); ctx.stroke();
    text(side > 0 ? '丧尸 ▶▶' : '◀◀ 丧尸', side > 0 ? W - 70 : 70, ey + 0.5, '#ffe2d6', 14, 'center', 800);
    ctx.restore();
  }

  // ================= 左下：当前武器（去重 Lv / 大耐久条 / 护具 4 槽 / 噪音） =================
  {
    const x = 14, w0 = 336, h0 = 92, y = H - 12 - h0;
    ctx.fillStyle = 'rgba(7,10,14,0.72)'; rr(x, y, w0, h0, 12); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.22)'; ctx.lineWidth = 1; rr(x, y, w0, h0, 12); ctx.stroke();
    const qlv = st ? (st.lv || 1) : 1; const qcol = st ? (QUAL_COL[qlv] || '#c8d2da') : '#9fb0bc';
    // 图标格（带品级色边框）
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(x + 8, y + 8, 84, 48, 8); ctx.fill();
    ctx.strokeStyle = hexA(qcol, 0.55); ctx.lineWidth = 1.4; rr(x + 8, y + 8, 84, 48, 8); ctx.stroke();
    ctx.save(); ctx.beginPath(); rr(x + 9, y + 9, 82, 46, 7); ctx.clip(); drawWeaponIcon(S.weaponId, x + 50, y + 32, 80); ctx.restore();
    const tx = x + 98, tr = x + w0 - 10;
    const nm = v22PlainWeaponName(S.weaponId);
    v19TextFit(nm, tx, y + 19, tr - tx - 46, qcol, 16, 800, 'left', 12);
    // 单一行品级胶囊（不再在名称里重复 Lv）
    if (st) { ctx.fillStyle = hexA(qcol, 0.22); rr(tr - 40, y + 9, 40, 19, 5); ctx.fill(); ctx.strokeStyle = hexA(qcol, 0.8); ctx.lineWidth = 1; rr(tr - 40, y + 9, 40, 19, 5); ctx.stroke(); text(`Lv.${qlv}`, tr - 20, y + 19, qcol, 12, 'center', 800); }
    if (w.kind === 'gun') {
      const mag = st.mag, ms = magSize(S.weaponId), res = S.bag[w.ammo] || 0;
      text(`${mag}`, tx, y + 45, mag === 0 ? '#ff8a7a' : '#ffffff', 21, 'left', 800);
      ctx.save(); ctx.font = `800 21px ${FONT}`; const mw = ctx.measureText(`${mag}`).width; ctx.restore();
      text(`/ ${ms}`, tx + mw + 5, y + 46, '#c8d2da', 14, 'left', 700);
      text(`备弹 ${res}`, tr, y + 45, res <= 0 ? '#ff8a7a' : '#e2eaf1', 14, 'right', 700);
      const dr = clamp(st.dur / wDurMax(S.weaponId), 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(tx, y + 56, 160, 6, 3); ctx.fill(); ctx.fillStyle = dr < 0.3 ? '#ee7d6d' : '#9fb0bc'; rr(tx, y + 56, Math.max(2, dr * 160), 6, 3); ctx.fill();
      if (st.jammed) text('卡壳 · 按 R', tr, y + 31, Math.floor(gameT * 5) % 2 ? '#ff6a5a' : '#f0c15a', 12, 'right', 800);
      else if (P.reloading) text(P.reloadKind === 'unjam' ? '排障中…' : '装填中…', tr, y + 31, '#7fb3e0', 12, 'right', 700);
      else if (st.mods && st.mods.suppressor) text('消音', tr, y + 31, '#5fd39b', 12, 'right', 700);
    } else if (S.weaponId === 'fists') {
      text('徒手 · 不耗耐久', tx, y + 45, '#c8d2da', 13.5, 'left', 700);
    } else {
      const mx = wDurMax(S.weaponId), dr = clamp(st.dur / mx, 0, 1);
      text(`耐久 ${nf1(Math.min(st.dur, mx))} / ${nf1(mx)}`, tx, y + 42, dr < 0.25 ? '#ff9a8a' : '#e6edf3', 14, 'left', 700);
      text(`${Math.round(dr * 100)}%`, tr, y + 42, dr < 0.25 ? '#ff9a8a' : dr < 0.5 ? '#f0c15a' : '#8fe0a8', 13.5, 'right', 800);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(tx, y + 53, 210, 8, 4); ctx.fill();
      ctx.fillStyle = dr < 0.25 ? '#ee7d6d' : dr < 0.5 ? '#e8b24a' : '#e8c24a'; rr(tx, y + 53, Math.max(3, dr * 210), 8, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(tx, y + 53, Math.max(3, dr * 210), 2, 1); ctx.fill();
      if (st.dur <= 0) text('已损毁 40%', tr, y + 30, '#ee7d6d', 12, 'right', 800);
    }
    // 护具 4 槽（图标化：头/躯/腿/包，耐久色条 + 百分比）
    for (let i = 0; i < 4; i++) {
      const inst = S.gear[ARMOR_SLOTS[i]]; const pct = inst ? clamp(inst.dur / durMaxOf(inst), 0, 1) : 0; const bx2 = tx + i * 32, by2 = y + 66;
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; rr(bx2, by2, 28, 18, 5); ctx.fill();
      if (inst) { ctx.fillStyle = pct > 0.5 ? '#4fc48a' : pct > 0.2 ? '#e0a840' : '#e3645a'; rr(bx2, by2, Math.max(6, pct * 28), 18, 5); ctx.fill(); }
      ctx.strokeStyle = inst ? 'rgba(4,7,10,0.75)' : 'rgba(140,160,178,0.35)'; ctx.lineWidth = 1.2; rr(bx2, by2, 28, 18, 5); ctx.stroke();
      text(['头', '躯', '腿', '包'][i], bx2 + 14, by2 + 9.5, inst ? '#0b1014' : '#7c8a96', 11, 'center', 900);
    }
    const nr = inDistrict ? P.noiseR : 0;
    const nCol = nr < 2 ? '#7fb3e0' : nr < 4 ? '#e8c24a' : nr < 6.5 ? '#ff9a3a' : '#ee7d6d';
    const stance = !inDistrict ? '安全' : P.crouch ? '潜行' : nr >= 4.5 ? '奔跑' : nr >= 4 ? '脚步' : nr >= 2 ? '安静' : '静谧';
    text(`噪音 ${nf1(nr)} · ${stance}`, tr, y + 76, P.crouch ? '#8fe3a4' : nCol, 12, 'right', 800);
  }

  // ================= 右下：1—9 快捷栏（重做：可辨认图标 / 类型色边 / 键位角标 / 堆叠数量 / 选中高亮） =================
  {
    v9QuickEnsure();
    const rw = 384, rh = 96, x0 = W - 14, rx0 = x0 - rw, ry = H - 12 - rh;
    // —— 快捷栏上方：护具/评分/声望 + 背包格/负重 合并细条 ——
    {
      const sy0 = ry - 26, tw2 = totalWeight(), cc = carryCap(), over = tw2 > cc;
      ctx.fillStyle = 'rgba(7,10,14,0.66)'; rr(rx0, sy0, rw, 22, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(150,170,190,0.20)'; ctx.lineWidth = 1; rr(rx0, sy0, rw, 22, 7); ctx.stroke();
      const segs = [
        ['护具', Math.round(armorDurabilityPct() * 100) + '%', armorDurabilityPct() < 0.35 ? '#ff9a7a' : '#cfe2d6'],
        ['评分', String(gearScore()), '#dbe4ec'],
        ['声望', String(S.rep), '#cfe2d6'],
        ['背包', `${bagUsed()}/${bagCap()}格`, bagUsed() >= bagCap() ? '#ffb07a' : '#dbe4ec'],
        ['负重', `${nf1(tw2)}/${nf1(cc)}kg` + (over ? ' 超重' : ''), over ? '#ff8a6a' : '#dbe4ec']
      ];
      ctx.save(); ctx.font = `600 11.5px ${FONT}`;
      let tot = 0; const ws = segs.map(sg => { const a = ctx.measureText(sg[0]).width + 3 + ctx.measureText(sg[1]).width; tot += a; return a; });
      ctx.restore();
      const gaps = (rw - 16 - tot) / (segs.length - 1);
      let cx = rx0 + 8;
      for (let i = 0; i < segs.length; i++) {
        const sg = segs[i];
        text(sg[0], cx, sy0 + 11.5, 'rgba(160,178,194,0.92)', 11.5, 'left', 600);
        ctx.save(); ctx.font = `600 11.5px ${FONT}`; const aw = ctx.measureText(sg[0]).width; ctx.restore();
        text(sg[1], cx + aw + 3, sy0 + 11.5, sg[2], 11.5, 'left', 800);
        if (i < segs.length - 1) { ctx.fillStyle = 'rgba(160,178,194,0.28)'; ctx.fillRect(cx + ws[i] + gaps / 2 - 0.5, sy0 + 5, 1, 12); }
        cx += ws[i] + gaps;
      }
    }
    // —— 快捷栏底板 ——
    ctx.fillStyle = 'rgba(7,10,14,0.70)'; rr(rx0, ry, rw, rh, 12); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.22)'; ctx.lineWidth = 1; rr(rx0, ry, rw, rh, 12); ctx.stroke();
    const sw = 36, gap = 4.5, sh = 56, sy = ry + 8;
    const totalW = 9 * sw + 8 * gap; const sx0 = rx0 + (rw - totalW) / 2;
    let hoverI = -1;
    for (let i = 0; i < 9; i++) {
      const cx = sx0 + i * (sw + gap), sl = v9QuickSlot(i);
      const hov = mouse.x >= cx && mouse.x <= cx + sw && mouse.y >= sy && mouse.y <= sy + sh;
      if (hov) hoverI = i;
      const selW = sl && sl.kind === 'w' && S.weaponId === sl.id;
      const useNow = sl && sl.kind === 'i' && P.useT > 0 && P.useItem === sl.id;
      const kind = v22SlotKind(sl); const kc = kind ? v22KindCol(kind) : '#5a6a78';
      // 槽体
      ctx.fillStyle = selW ? 'rgba(46,38,18,0.95)' : hov ? 'rgba(86,108,130,0.85)' : 'rgba(38,50,64,0.88)';
      rr(cx, sy, sw, sh, 7); ctx.fill();
      // 类型色底边条
      if (sl) { ctx.fillStyle = hexA(kc, 0.92); rr(cx + 2, sy + sh - 4.5, sw - 4, 3.2, 1.6); ctx.fill(); }
      // 选中 / 悬停描边
      if (selW) {
        ctx.save(); ctx.shadowColor = 'rgba(255,206,110,0.85)'; ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ffd66a'; ctx.lineWidth = 2.2; rr(cx, sy, sw, sh, 7); ctx.stroke(); ctx.restore();
        ctx.fillStyle = 'rgba(255,214,106,0.14)'; rr(cx + 1, sy + 1, sw - 2, sh - 2, 6); ctx.fill();
      } else if (useNow) { ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 1.8; rr(cx, sy, sw, sh, 7); ctx.stroke(); }
      else if (hov) { ctx.strokeStyle = 'rgba(210,224,238,0.7)'; ctx.lineWidth = 1.4; rr(cx, sy, sw, sh, 7); ctx.stroke(); }
      // 键位角标
      ctx.fillStyle = selW ? 'rgba(255,214,106,0.95)' : 'rgba(8,12,16,0.78)'; rr(cx + 2.5, sy + 2.5, 13, 13, 3.5); ctx.fill();
      text(String(i + 1), cx + 9, sy + 9.5, selW ? '#2a1c04' : '#d6e2ee', 10.5, 'center', 900);
      // 图标
      if (sl) {
        if (sl.kind === 'w') {
          const ws = S.weapons[sl.id]; const qc = QUAL_COL[(ws && ws.lv) || 1] || '#c8d2da';
          ctx.save(); ctx.beginPath(); rr(cx + 1, sy + 15, sw - 2, 34, 4); ctx.clip(); drawWeaponIcon(sl.id, cx + sw / 2, sy + 32, 40); ctx.restore();
          // 品级小点（右下角 1~5 颗）
          if (ws) { const lv = ws.lv || 1; for (let k = 0; k < Math.min(5, lv); k++) { ctx.fillStyle = qc; ctx.beginPath(); ctx.arc(cx + sw - 5 - k * 4.4, sy + 12, 1.7, 0, Math.PI * 2); ctx.fill(); } }
          if (ws && ws.dur <= 0) { ctx.fillStyle = 'rgba(160,36,30,0.72)'; rr(cx + 1, sy + 1, sw - 2, sh - 2, 6); ctx.fill(); text('损', cx + sw / 2, sy + 32, '#ffe0d8', 14, 'center', 900); }
        } else {
          ctx.save(); ctx.beginPath(); rr(cx + 1, sy + 15, sw - 2, 34, 4); ctx.clip(); drawItemIcon(sl.id, cx + sw / 2, sy + 31, 30); ctx.restore();
          const n = S.bag[sl.id] || 0;
          ctx.fillStyle = 'rgba(8,12,16,0.72)'; const nw = String(n).length * 6 + 12; rr(cx + sw - nw - 1.5, sy + sh - 18, nw, 13, 3.5); ctx.fill();
          text('×' + n, cx + sw - 3, sy + sh - 11, n > 0 ? '#ffe2a0' : '#ff8a7a', 10.5, 'right', 800);
          if (useNow && P.useTotal > 0) { const pr = clamp(1 - P.useT / P.useTotal, 0, 1); ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(cx + 2, sy + sh - 9, sw - 4, 5, 2); ctx.fill(); ctx.fillStyle = '#7fb3e0'; rr(cx + 2.5, sy + sh - 8.5, (sw - 5) * pr, 4, 2); ctx.fill(); }
        }
      }
      if (V9.qPick > 0 && V9.qPickI === i) { ctx.strokeStyle = `rgba(255,240,180,${V9.qPick / 0.35})`; ctx.lineWidth = 2.4; rr(cx - 1.5, sy - 1.5, sw + 3, sh + 3, 8); ctx.stroke(); }
      hot.push({ id: 'v9_quick', payload: i, x: cx, y: sy, w: sw, h: sh, disabled: false });
    }
    if (hoverI >= 0) { const sl = v9QuickSlot(hoverI); const nm = sl ? (sl.kind === 'w' ? v22PlainWeaponName(sl.id) + ` Lv.${(S.weapons[sl.id] && S.weapons[sl.id].lv) || 1}` : ITEMS[sl.id].name + ' ×' + (S.bag[sl.id] || 0)) : '空槽（在背包里点「绑定快捷栏」）';
      ctx.save(); ctx.font = `700 13px ${FONT}`; const tw = Math.max(110, ctx.measureText(nm).width + 24); ctx.restore();
      ctx.fillStyle = 'rgba(10,14,18,0.95)'; rr(rx0 + rw - tw, ry - 56, tw, 26, 7); ctx.fill(); ctx.strokeStyle = 'rgba(240,193,90,0.65)'; ctx.lineWidth = 1; rr(rx0 + rw - tw, ry - 56, tw, 26, 7); ctx.stroke(); text(nm, rx0 + rw - tw / 2, ry - 42, '#ffe9c0', 13, 'center', 700); }
    const dodgeTxt = V19.dodgeCd > 0 ? `翻滚 ${nf1(V19.dodgeCd)}s` : '翻滚就绪';
    text(`1~9 快捷栏 · Tab 背包 · C 人物 · Z ${dodgeTxt}`, sx0 + totalW / 2, ry + 84, V19.dodgeCd > 0 ? 'rgba(170,188,204,0.82)' : 'rgba(196,214,230,0.95)', 11.5, 'center', 600);
  }
  // 低血医疗提醒
  if (typeof v15DrawMedPrompt === 'function' && S.phase === 'playing' && !LOCK && !DLG) v15DrawMedPrompt();
}

// =====================================================================================
//  交互提示（E 胶囊）：底部居中、位于武器栏/快捷栏之上的空隙，不叠任何物件标签
// =====================================================================================
function drawPrompt() {
  const pr = promptInfo; if (!pr || LOCK || S.panel || DLG || S.phase !== 'playing') return;
  const txt = pr.text || ''; ctx.font = `700 16px ${FONT}`; const tw = Math.min(ctx.measureText(txt).width, 520);
  const maxW = Math.max(300, W - 2 * 430);           // 左右避开武器栏(338)与快捷栏(398)，再留 24px 安全边
  const w = Math.min(maxW, Math.max(260, tw + 82)), x = W / 2 - w / 2, y = H - 152, h = 38;
  const isNone = pr.act === 'none', isLock = pr.hold === 'lock';
  const pulse = 0.72 + 0.28 * Math.sin(gameT * 5);
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,14,0.90)'; rr(x, y, w, h, 19); ctx.fill();
  ctx.strokeStyle = isNone ? 'rgba(140,156,170,0.4)' : isLock ? `rgba(255,214,106,${pulse})` : `rgba(120,220,160,${pulse * 0.9})`; ctx.lineWidth = 1.8; rr(x, y, w, h, 19); ctx.stroke();
  if (!isNone) {
    ctx.fillStyle = isLock ? '#ffd66a' : '#8fe0a8'; rr(x + 7, y + 7, 30, 24, 7); ctx.fill();
    ctx.fillStyle = '#14200f'; text(isLock ? '长按' : 'E', x + 22, y + 24, '#14200f', isLock ? 10 : 15.5, 'center', 900);
    v19TextFit(txt, x + 46, y + 23.5, w - 56, isLock ? '#ffe8b8' : '#eef8f0', 16, 700, 'left', 12);
  } else v19TextFit(txt, x + 20, y + 23.5, w - 40, '#c8d4de', 15.5, 600, 'left', 12);
  if (isLock && keys['KeyE']) bar(x + 14, y + h - 7, w - 28, 4, P.holdE / 0.45, '#ffd66a');
  ctx.restore();
}
// 低血医疗提醒：始终位于 E 胶囊上方（或底部栏上方）
function v15DrawMedPrompt() {
  const m = v15MedInfo(); if (!m) return;
  const pulse = 0.62 + 0.38 * Math.abs(Math.sin(gameT * 4.2));
  const txt = m.id ? `生命垂危！按 H 使用 ${m.name}（剩余 ${m.n}）` : '无医疗品！撤离或寻找绷带 / 急救包';
  ctx.save(); ctx.globalAlpha = 0.62 + 0.38 * pulse;
  ctx.font = `800 15.5px ${FONT}`; const tw = ctx.measureText(txt).width;
  const w = Math.max(300, tw + 78), h = 38, x = W / 2 - w / 2, y = promptInfo ? (H - 196) : (H - 152);
  ctx.fillStyle = m.id ? 'rgba(60,8,8,0.92)' : 'rgba(46,10,10,0.92)'; rr(x, y, w, h, 19); ctx.fill();
  ctx.strokeStyle = m.id ? `rgba(255,86,72,${0.6 + 0.4 * pulse})` : 'rgba(255,120,100,0.6)'; ctx.lineWidth = 2; rr(x, y, w, h, 19); ctx.stroke();
  if (m.id) { ctx.fillStyle = 'rgba(255,86,72,0.95)'; rr(x + 9, y + 7, 26, 24, 6); ctx.fill(); text('H', x + 22, y + 24, '#fff', 15, 'center', 900); text(txt, x + 42, y + 24, '#ffe1da', 15.5, 'left', 800); }
  else text(txt, W / 2, y + 24, '#ffd6cc', 15.5, 'center', 800);
  ctx.restore();
  hot.push({ id: 'v15_med', payload: null, x, y, w, h, disabled: !m.id });
}

// =====================================================================================
//  浮动提示 TOAST（v22）：游戏中改为底部居中细条（快捷栏上方、E 胶囊上方），快速淡出
// =====================================================================================
function drawToast() {
  if (TOAST.t <= 0 || !TOAST.text) return;
  const inGame = S.phase === 'playing' && !S.panel && !LOCK;
  ctx.save();
  if (inGame) {
    const a = clamp(TOAST.t / 0.22, 0, 1);
    ctx.globalAlpha = a;
    const slide = (1 - clamp((TOAST.t - 2.0) / 0.3, 0, 1)) * 10;
    ctx.font = `700 14px ${FONT}`;
    let s = String(TOAST.text); const maxW = W - 360;
    while (s.length > 8 && ctx.measureText(s).width > maxW) s = s.slice(0, Math.floor(s.length * maxW / ctx.measureText(s).width) - 1);
    if (s !== String(TOAST.text)) s = s + '…';
    const tw = ctx.measureText(s).width; const w = tw + 44, h = 30, x = W / 2 - w / 2, y = H - 214 + slide;
    ctx.fillStyle = 'rgba(6,10,14,0.84)'; rr(x, y, w, h, 15); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,106,0.9)'; rr(x + 12, y + 13, 3, 7, 1.5); ctx.fill();
    text(s, x + 22, y + 15.5, '#ffe9c0', 14, 'left', 700);
    ctx.restore(); return;
  }
  ctx.globalAlpha = clamp(TOAST.t / 0.35, 0, 1);
  const lines = wrapLines(TOAST.text, 980, 16, 700); ctx.font = `700 16px ${FONT}`;
  let mw = 0; for (const l of lines) mw = Math.max(mw, ctx.measureText(l).width);
  const w = Math.min(1040, mw + 48), h = lines.length * 24 + 16, x = W / 2 - w / 2, y = Math.max(8, H - h - 16);
  ctx.fillStyle = 'rgba(6,10,14,0.9)'; rr(x, y, w, h, 9); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.45)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 9); ctx.stroke();
  lines.forEach((ln, i) => text(ln, W / 2, y + 21 + i * 24, '#ffe9c0', 16, 'center', 700));
  ctx.restore();
}

(function () {
  if (typeof window !== 'undefined' && window.__UC) Object.assign(window.__UC, { drawHUD, drawPrompt, drawToast, v15DrawMedPrompt, v22ItemKind, v22SlotKind, v22KindCol });
})();