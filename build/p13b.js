// =====================================================================================
//  v9 增量层（p13b）：HUD 2.0（带短标签状态条 / 平滑经验条高亮 / 可折叠任务追踪 / 1-9 快捷栏）
//                   + LEVEL UP! 横幅（3 秒后缩为 HUD 角落红点）
//                   + 丧尸倒地/起身绘制 + 安全屋昼夜窗光/灯光色温 + 安全屋自动转向
// =====================================================================================
// 安全屋：靠近设施且静止时自动转向设施（绘制用朝向，不影响操作）
function v9SafeFacing() {
  if (S.sceneId !== 'safehouse' || P.dead) return 0;
  if ((P.attackAnim || 0) > 0 || Math.abs(P.speedX || 0) > 0.2) return 0;
  let best = null, bd = 1.55;
  for (const st of safeStations()) { const d = Math.abs(st.x - P.x); if (d < bd && d > 0.12) { bd = d; best = st; } }
  if (best) return sign(best.x - P.x) || 0;
  return 0;
}
// 安全屋：昼夜改变窗光（昼暖阳 / 黄昏橙 / 夜冷蓝月光）与灯泡色温 + 台灯局部暖晕
function v9SafehouseLight() {
  const ph = (typeof v8DayPhase === 'function' ? v8DayPhase().id : 'night');
  const sx = 1.55 * PPM - camX, wy = GY - 3.6 * PPM, ww = 1.5 * PPM, wh = 1.5 * PPM;
  if (sx > -280 && sx < W + 100) {
    let col, sa, sun;
    if (ph === 'day') { col = '255,232,180'; sa = 0.15; sun = '255,246,218'; }
    else if (ph === 'dusk' || ph === 'dawn') { col = '255,150,90'; sa = 0.13; sun = '255,196,140'; }
    else { col = '150,190,255'; sa = 0.10; sun = '214,226,240'; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(sx, wy, sx + 200, GY + 44); g.addColorStop(0, `rgba(${col},${sa})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, wy + 14); ctx.lineTo(sx + ww, wy + 14); ctx.lineTo(sx + ww + 210, GY + 46); ctx.lineTo(sx + 90, GY + 46); ctx.closePath(); ctx.fill();
    v6Glow(sx + ww * 0.72, wy + wh * 0.26, 72, col, 0.26);
    ctx.fillStyle = `rgba(${sun},0.9)`;
    if (ph === 'night') { ctx.beginPath(); ctx.arc(sx + ww * 0.72, wy + wh * 0.26, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = `rgba(${col},0.55)`; ctx.beginPath(); ctx.arc(sx + ww * 0.72 + 6, wy + wh * 0.26 - 4, 10, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(sx + ww * 0.72, wy + wh * 0.26, 14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = `rgba(${sun},0.18)`; ctx.beginPath(); ctx.arc(sx + ww * 0.72, wy + wh * 0.26, 26, 0, Math.PI * 2); ctx.fill(); }
    // 地面窗格光斑
    ctx.fillStyle = `rgba(${col},${sa * 0.85})`; ctx.beginPath(); ctx.moveTo(sx + 40, GY + 14); ctx.lineTo(sx + ww + 120, GY + 14); ctx.lineTo(sx + ww + 190, GY + 54); ctx.lineTo(sx + 96, GY + 54); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const bx = 8.3 * PPM - camX;
  if (bx > -400 && bx < W + 400) {
    const warm = ph === 'night' ? '255,190,110' : ph === 'dusk' ? '255,168,96' : ph === 'day' ? '255,234,200' : '255,208,152';
    const ba = ph === 'night' ? 0.11 : 0.06;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const cg = ctx.createLinearGradient(0, 140, 0, GY + 34); cg.addColorStop(0, `rgba(${warm},${ba})`); cg.addColorStop(0.7, `rgba(${warm},${ba * 0.4})`); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(bx - 34, 142); ctx.lineTo(bx + 34, 142); ctx.lineTo(bx + 204, GY + 34); ctx.lineTo(bx - 204, GY + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(${warm},${ba * 1.1})`; ctx.beginPath(); ctx.ellipse(bx, GY + 34, 192, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const dx = 6.9 * PPM - camX; if (dx > -220 && dx < W + 220) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; v6Glow(dx - 76, GY - 128, 88, '255,200,112', ph === 'night' ? 0.32 : 0.18); ctx.restore(); }
}

// 丧尸倒地/起身绘制（knockT > 0 时由 p10c drawZombie 头部钩子接管；返回 true 表示已绘制）
function v9DrawKnocked(z, sx) {
  if (!((z.knockT || 0) > 0)) return false;
  if (sx < -180 || sx > W + 180) return true;
  const zd = ZOMBIES[z.type] || ZOMBIES.walker; const st = V6_ZSTYLE[z.type] || V6_ZSTYLE.walker;
  const s = (zd.h * PPM / 125) * st.scale * 1.06;
  const dir = sign(z.kbv || (P.x - z.x) || 1) || 1;
  // down: 0→1 倒地；rising: 0→1 起身
  const down = clamp((0.95 - (z.knockT - 0.38)) / 0.3, 0, 1);
  const rising = clamp((0.44 - z.knockT) / 0.36, 0, 1);
  const ease = clamp(1 - Math.pow(1 - down, 3), 0, 1) * (1 - Math.pow(rising, 2));
  ctx.fillStyle = `rgba(0,0,0,${0.34 - 0.1 * ease})`; ctx.beginPath(); ctx.ellipse(sx + dir * 24 * ease, GY + 5, (30 + 34 * ease) * s, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(sx + dir * 24 * ease, GY - 12 * ease); ctx.scale(dir * s, s); ctx.rotate(-ease * Math.PI / 2);
  ctx.lineJoin = 'round';
  const M = V6_PM, OL = '#07090d';
  const flash = (z.flash || 0) > 0; const fc = (c) => flash ? '#fff3ee' : c;
  const skin = fc(st.skin), skinD = fc(st.skinD), top = fc(st.top), topD = fc(st.topD), pants = fc(st.pants), pantsD = fc(st.pantsD);
  const tw = Math.sin(gameT * 26 + (z.id || 0)) * (1 - ease) * 3;
  // 双腿（摊开）
  v6Limb(0, -14, 12 + tw * 0.4, -30, 11 * st.thick, pantsD, null, OL); v6Limb(12 + tw * 0.4, -30, 22 + tw, -42, 9.5 * st.thick, pantsD, null, OL);
  v6Limb(-6, -14, -14, -30, 11 * st.thick, pants, null, OL); v6Limb(-14, -30, -8 + tw * 0.6, -44, 9.5 * st.thick, pants, null, OL);
  // 躯干
  const sw = M.shW * st.wide, hw = M.hipW * st.wide;
  v6Poly([[-sw, -74], [sw, -74], [hw, -44], [-hw, -44]], top, OL, 3.2);
  ctx.fillStyle = topD; ctx.fillRect(-sw * 0.9, -74, sw * 0.55, 30);
  ctx.fillStyle = 'rgba(130,22,20,0.8)'; ctx.beginPath(); ctx.ellipse(2, -58, 7, 4.5, 0.2, 0, Math.PI * 2); ctx.fill();
  // 头（倒地后眼窝暗、嘴张开）
  const hx = 4, hy = -74 - M.headR * 0.9;
  ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(hx, hy, M.headR + 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, M.headR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a0f10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx + 2, hy - 4); ctx.lineTo(hx + 8, hy + 2); ctx.moveTo(hx + 8, hy - 4); ctx.lineTo(hx + 2, hy + 2); ctx.stroke();
  ctx.fillStyle = '#160c0c'; ctx.beginPath(); ctx.ellipse(hx + 6, hy + 9, 5, 4.2 * (1 + ease * 0.5), 0.3, 0, Math.PI * 2); ctx.fill();
  // 手臂
  v6Limb(sw * 0.6, -66, sw * 0.6 + 14, -52, 8.5 * st.thick, skin, null, OL); v6Limb(sw * 0.6 + 14, -52, sw * 0.6 + 26, -56 + tw, 7.5 * st.thick, skinD, null, OL);
  v6Limb(-sw * 0.6, -66, -sw * 0.6 - 10, -50, 8.5 * st.thick, skinD, null, OL); v6Limb(-sw * 0.6 - 10, -50, -sw * 0.6 - 22, -46, 7.5 * st.thick, skinD, null, OL);
  if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, -56, 24, 34 * st.thick, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // 倒地提示：头顶「眩晕」小星
  if (ease > 0.6) { ctx.save(); ctx.globalAlpha = 0.85; for (let k = 0; k < 3; k++) { const a = gameT * 4 + k * 2.09; const px = sx + Math.cos(a) * 16, py = GY - 34 * s * 0.6 + Math.sin(a) * 5; text('✦', px, py, '#ffe08a', 11, 'center', 800); } ctx.restore(); }
  return true;
}

// ------------------------------ HUD 2.0（覆盖 p10d 的 drawHUD） ------------------------------
function drawHUD() {
  if (S.phase !== 'playing') return;
  const sc = SCENES[S.sceneId]; if (!sc) return;
  const w = WEAPONS[S.weaponId]; const st = S.weaponId === 'fists' ? null : S.weapons[S.weaponId];
  const inDistrict = sc.danger > 0 && S.sceneId !== 'safehouse';
  const clsDef = (typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === S.cls)) || null;

  // ================= 左上：紧凑状态条（短标签 + 细条 + 数值；异常闪烁） =================
  {
    const x = 14, y = 12, w0 = 272;
    const icons = [];
    if (S.bleed > 0) icons.push({ k: '流血', col: '#e0564e', txt: '×' + S.bleed, blink: true });
    if (painEff() > 5) icons.push({ k: '疼痛', col: '#ff9a4a', txt: Math.round(painEff()), blink: false });
    if (S.fatigue > 8) icons.push({ k: '疲劳', col: '#8fb4d0', txt: Math.round(S.fatigue), blink: S.fatigue > 60 });
    if (S.painkiller > 0) icons.push({ k: '镇痛', col: '#6fe89a', txt: Math.ceil(S.painkiller) + 's', blink: false });
    if (S.nausea > 0) icons.push({ k: '中毒', col: '#9fd85a', txt: Math.ceil(S.nausea) + 's', blink: false });
    const hpR = S.hp / maxHp(), lowHp = hpR < 0.3, lowH = S.hunger < LOW_HUNGER, lowR = S.rest < LOW_REST;
    const sm = stamMax(), sr = stamRatio(), lowS = S.stamina <= 0, lowS2 = sr < 0.25;
    const hgt = 108 + (icons.length ? 24 : 0);
    ctx.fillStyle = 'rgba(8,11,15,0.62)'; rr(x, y, w0, hgt, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,190,0.16)'; ctx.lineWidth = 1; rr(x, y, w0, hgt, 10); ctx.stroke();
    // 标题行：Lv · 职业 · 第 N 天 / 待分配点
    text(`Lv.${S.level}`, x + 12, y + 24, '#ffd66a', 19, 'left', 800);
    text(clsDef ? clsDef.name : '幸存者', x + 60, y + 23, '#cfd8e0', 13, 'left', 700);
    if (S.attrPoints > 0 || S.skillPoints > 0) { ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 4)); text(`● ${S.attrPoints}属 ${S.skillPoints}技 (C)`, x + w0 - 8, y + 23, '#ffb04a', 11, 'right', 800); ctx.restore(); }
    else text(`第 ${S.day} 天`, x + w0 - 8, y + 23, '#9fb0bc', 12, 'right', 700);
    // 升级红点（横幅收起后常驻，点击/C 打开角色面板）
    if (V9.dot > 0) {
      const pul = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 5.5));
      ctx.save(); ctx.globalAlpha = pul; ctx.fillStyle = '#ff3b30'; circle(x + w0 - 4, y + 2, 9); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; circle(x + w0 - 4, y + 2, 9); ctx.stroke(); ctx.restore();
      text('!', x + w0 - 4, y + 6, '#fff', 12, 'center', 900);
      hot.push({ id: 'v9_lvdot', payload: null, x: x + w0 - 22, y: y - 6, w: 34, h: 24, disabled: false });
    }
    // 五条：短标签 + 图标 + 细条 + 数值（异常才闪烁）
    const bx = x + 10, bw = w0 - 20; let by = y + 32;
    const row = (lab, frac, col, valTxt, flash, ch) => {
      ctx.save(); if (flash) ctx.globalAlpha = 0.42 + 0.58 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = hexA(col, 0.92); rr(bx, by, 15, 12, 3); ctx.fill(); text(ch, bx + 7.5, by + 10, '#0b1014', 9.5, 'center', 900);
      text(lab, bx + 19, by + 10, flash ? col : '#aebcc8', 10.5, 'left', 700);
      const barX = bx + 48, barW = bw - 48 - 54;
      ctx.fillStyle = 'rgba(255,255,255,0.11)'; rr(barX, by + 2.5, barW, 7, 3.5); ctx.fill();
      const ww = clamp(frac, 0, 1) * (barW - 4); if (ww > 1) { ctx.fillStyle = col; rr(barX + 2, by + 4, ww, 4, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(barX + 2, by + 4, ww, 1.6, 0.8); ctx.fill(); }
      text(valTxt, bx + bw, by + 10.5, flash ? col : '#cfd8e0', 10.5, 'right', 700);
      ctx.restore(); by += 13.6;
    };
    row('生命', hpR, lowHp ? '#ff4a44' : '#e0564e', `${Math.ceil(S.hp)}/${maxHp()}`, lowHp, '命');
    row('体力', sr, lowS ? '#ff5a3a' : lowS2 ? '#ffb24a' : '#7fd86a', `${Math.round(S.stamina)}/${sm}`, lowS, '力');
    row('饱腹', S.hunger / 100, lowH ? '#ff6a3a' : '#d9903a', nf1(S.hunger) + '%', lowH, '饱');
    row('休息', S.rest / 100, lowR ? '#ff8a3a' : '#4a9ad9', nf1(S.rest) + '%', lowR, '休');
    row('感染', clamp(S.infection, 0, 100) / 100, S.infection >= 100 ? '#e03a8a' : S.infection >= 60 ? '#d0745a' : S.infection > 0.5 ? '#a070c8' : '#5f6e7a', nf1(S.infection) + '%', S.infection >= 60, '染');
    // 经验条：平滑增长 + 获得时高亮
    const yb = y + hgt - 10, xw = bw, xr = clamp(V9.xpShow, 0, 1), fl = clamp(V9.xpFlash, 0, 1);
    ctx.fillStyle = 'rgba(255,214,106,0.15)'; rr(bx, yb, xw, 4.5, 2.2); ctx.fill();
    if (fl > 0.02) { ctx.save(); ctx.globalAlpha = fl * 0.65; ctx.fillStyle = '#fff2b0'; rr(bx - 2, yb - 2, xw * xr + 4, 8.5, 4); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = fl > 0.05 ? '#fff0a8' : '#e8c24a'; rr(bx, yb, Math.max(2, xw * xr), 4.5, 2.2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; if (xr > 0.02) rr(bx + 1, yb + 0.8, Math.max(1, xw * xr - 2), 1.3, 0.6), ctx.fill();
    if (V9.gainT > 0 && V9.gain > 0) { ctx.save(); ctx.globalAlpha = clamp(V9.gainT / 0.6, 0, 1); text(`+${Math.round(V9.gain)} EXP`, bx + xw, yb - 3, '#ffe58a', 10.5, 'right', 800); ctx.restore(); }
    else { text(`EXP ${Math.round(S.xp)}/${xpNext()}`, bx + xw, yb - 3, 'rgba(214,190,120,0.72)', 9.5, 'right', 600); }
    if (V9.gainT <= 0) V9.gain = 0;
    // 异常小标签
    if (icons.length) {
      let ix = x + 10, iy = y + 107;
      for (let i = 0; i < Math.min(3, icons.length); i++) { const ic = icons[i]; const wd = 29 + String(ic.txt).length * 6.4;
        ctx.save(); if (ic.blink) ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(gameT * 6));
        ctx.fillStyle = hexA(ic.col, 0.2); rr(ix, iy, wd, 17, 5); ctx.fill(); ctx.strokeStyle = hexA(ic.col, 0.9); ctx.lineWidth = 1.2; rr(ix, iy, wd, 17, 5); ctx.stroke();
        text(ic.k + ' ' + ic.txt, ix + wd / 2, iy + 12.2, ic.col, 9.8, 'center', 800); ctx.restore(); ix += wd + 4; }
    }
  }

  // ================= 右上：区域 · 危险 · 威胁细条 · 任务追踪（可折叠） =================
  {
    const rx = W - 16;
    if (sc.danger === 0) {
      text('安全屋 · 休整区', rx, 30, '#9fd8b0', 16, 'right', 800);
      text(`难度「${diff().name}」 · 击杀 ${S.kills} · 尸潮 ${S.hordes} · 用时 ${fmtTime(S.playTime)}`, rx, 48, 'rgba(160,178,190,0.72)', 11, 'right', 600);
    } else {
      const dcol = DANGER_COL[sc.danger] || '#ffd66a';
      const nm = sc.name.replace(/\s*·?\s*(街区|区域)?$/, '');
      text(nm, rx - 74, 30, '#ffe2b0', 16, 'right', 800);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i < sc.danger ? dcol : 'rgba(255,255,255,0.13)'; rr(rx - 66 + i * 13, 17, 10, 12, 3); ctx.fill(); }
      const hAt = hordeAt(); const warnAt = Math.max(40, hAt - 32); const tv = TH.v;
      const tcol = TH.horde ? '#ff4a3a' : tv >= warnAt ? '#ff9a3a' : tv >= hAt * 0.4 ? '#e8c24a' : '#6fa8d8';
      const warnBlink = TH.horde || tv >= warnAt || TH.warn;
      const bw = 206, bx = rx - bw, byy = 38;
      ctx.save(); if (warnBlink) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(gameT * 7));
      ctx.fillStyle = 'rgba(6,9,13,0.55)'; rr(bx - 4, byy - 4, bw + 8, 13, 6); ctx.fill();
      ctx.fillStyle = hexA(tcol, 0.9); rr(bx, byy - 1.5, Math.max(2, clamp(tv / hAt, 0, 1) * bw), 5, 2.5); ctx.fill();
      text(TH.horde ? `尸潮 ${TH.wave}/${TH.waves} 波` : (tv >= warnAt ? `⚠ 威胁 ${Math.round(tv)}/${hAt}` : `威胁 ${Math.round(tv)}/${hAt}`), bx - 10, byy + 4, tv >= warnAt ? '#ffb89a' : 'rgba(190,205,218,0.8)', 10.5, 'right', 800);
      ctx.restore();
      if (TH.cooldown > 0) text(`冷却 ${Math.ceil(TH.cooldown)}s`, bx + bw, byy + 17, 'rgba(150,168,182,0.7)', 9.5, 'right', 600);
      else if (inDistrict) text(`产出 ${Math.round(lootMult() * 100)}% · 第${S.visits[sc.id] || 1}次`, bx + bw, byy + 17, 'rgba(150,168,182,0.7)', 9.5, 'right', 600);
    }
    // 任务追踪：标题可点击折叠
    const activeQ = S.quests.filter(q => !q.claimed);
    const qy0 = sc.danger === 0 ? 72 : 84; let qy = qy0;
    const hh = V9.qCol ? 24 : 20 + 17 * Math.min(3, activeQ.length + (S.npcQuest ? 1 : 0)) + (activeQ.length || S.npcQuest ? 0 : 16);
    ctx.fillStyle = 'rgba(6,9,13,0.34)'; rr(rx - 268, qy - 15, 264, hh, 8); ctx.fill();
    hot.push({ id: 'v9_qfold', payload: null, x: rx - 268, y: qy - 15, w: 264, h: 20, disabled: false });
    text(`任务追踪 · ${activeQ.length}${S.npcQuest ? '＋委托' : ''} ${V9.qCol ? '▸' : '▾'}`, rx - 8, qy, 'rgba(255,214,140,0.92)', 11.5, 'right', 800);
    if (!V9.qCol) {
      qy += 17; let qn = 0;
      if (S.npcQuest && qn < 3) { const q = S.npcQuest; const dn = q.prog >= q.need; const ttl = q.title.replace('老陈的委托 · ', '').slice(0, 15); text(`◆ 老陈·${ttl} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 8, qy, dn ? '#9fe8a0' : 'rgba(255,214,106,0.92)', 11, 'right', 700); qy += 17; qn++; }
      for (const q of activeQ) { if (qn >= 3) break; const dn = q.prog >= q.need; const ttl = q.title.length > 16 ? q.title.slice(0, 15) + '…' : q.title; text(`· ${ttl} ${q.prog}/${q.need}${dn ? ' ✔' : ''}`, rx - 8, qy, dn ? 'rgba(159,232,160,0.95)' : 'rgba(208,220,230,0.84)', 11, 'right', 600); qy += 17; qn++; }
      if (!qn) text('回安全屋任务板接任务（E 任务板）', rx - 8, qy, 'rgba(150,168,182,0.75)', 11, 'right', 600);
    }
    // 连杀 / 尸潮加成提示（右上，威胁条下）
    if (V9.combo >= 2 && V9.comboT > 0) {
      const cw = 132, cx0 = rx - cw, cy0 = qy0 + hh + 5;
      ctx.fillStyle = 'rgba(30,16,6,0.72)'; rr(cx0, cy0, cw, 20, 6); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,70,0.75)'; ctx.lineWidth = 1.2; rr(cx0, cy0, cw, 20, 6); ctx.stroke();
      ctx.fillStyle = 'rgba(255,170,70,0.85)'; rr(cx0 + 2, cy0 + 17.4, (cw - 4) * clamp(V9.comboT / 6.5, 0, 1), 2, 1); ctx.fill();
      text(TH.horde ? `尸潮加成 ×${V9.combo}` : `连杀 ×${V9.combo}`, cx0 + cw / 2, cy0 + 14, '#ffcf7a', 12, 'center', 800);
    }
  }

  // ================= 顶部中间：尸潮 / Boss 横幅 =================
  if (inDistrict && bossRef && !bossRef.dead) {
    const bw = 380, bx = W / 2 - bw / 2, by = 14;
    ctx.fillStyle = 'rgba(20,8,14,0.78)'; rr(bx, by, bw, 34, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,150,0.62)'; ctx.lineWidth = 1.6; rr(bx, by, bw, 34, 8); ctx.stroke();
    text(`☠ ${ZOMBIE_NAME[bossRef.type] || '特殊感染者'}  Lv.${bossRef.danger || sc.danger}`, bx + 12, by + 15, '#ff8ac0', 12.5, 'left', 800);
    text(`${Math.ceil(bossRef.hp)} / ${bossRef.maxHp}`, bx + bw - 12, by + 15, '#ffd0e0', 11.5, 'right', 700);
    bar(bx + 12, by + 20, bw - 24, 9, bossRef.hp / bossRef.maxHp, '#e03a8a', 'rgba(0,0,0,0.5)');
  }
  if (inDistrict && TH.horde && TH.waves > 0) {
    const pulse = 0.62 + 0.38 * Math.sin(gameT * 6.5); const bw = 420, bx = W / 2 - bw / 2, by = (bossRef && !bossRef.dead) ? 54 : 16;
    ctx.fillStyle = `rgba(128,14,10,${0.74 * pulse})`; rr(bx, by, bw, 28, 8); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,100,${0.85 * pulse})`; ctx.lineWidth = 1.5; rr(bx, by, bw, 28, 8); ctx.stroke();
    const alive = zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0);
    text(`☠ 尸 潮 来 袭 · 第 ${TH.wave}/${TH.waves} 波 · 场上 ${alive} 只${TH.pending > 0 ? ' · 增援将至' : ''}`, W / 2, by + 18.5, '#ffe6dc', 13.5, 'center', 800);
  } else if (inDistrict && TH.v >= Math.max(40, hordeAt() - 32)) {
    const pulse = 0.5 + 0.5 * Math.sin(gameT * 7); const bw = 330, bx = W / 2 - bw / 2, by = 16;
    ctx.fillStyle = `rgba(120,60,10,${0.62 * pulse})`; rr(bx, by, bw, 24, 7); ctx.fill();
    text(`⚠ 威胁过高：丧尸正在聚集（${Math.round(TH.v)}/${hordeAt()}）`, W / 2, by + 16, '#ffe8c8', 12.5, 'center', 800);
  }

  // ================= 左下：当前武器 + 弹药 + 耐久 + 护具 =================
  {
    const x = 14, y = H - 80, w0 = 236, h0 = 68;
    ctx.fillStyle = 'rgba(8,11,15,0.62)'; rr(x, y, w0, h0, 10); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.16)'; ctx.lineWidth = 1; rr(x, y, w0, h0, 10); ctx.stroke();
    const qlv = st ? (st.lv || 1) : 1; const qcol = st ? QUAL_COL[qlv] : '#8fa0ac';
    ctx.save(); ctx.beginPath(); rr(x + 6, y + 6, 70, 38, 6); ctx.clip(); drawWeaponIcon(S.weaponId, x + 41, y + 25, 58); ctx.restore();
    const rawN = wDisplayName(S.weaponId); const wn = rawN.length > 8 ? rawN.slice(0, 7) + '…' : rawN;
    const tx = x + 82, tr = x + w0 - 8;
    text(wn, tx, y + 17, qcol, 12.5, 'left', 800);
    if (w.kind === 'gun') {
      const mag = st.mag, ms = magSize(S.weaponId), res = S.bag[w.ammo] || 0;
      text(`${mag}`, tx, y + 37, mag === 0 ? '#ff6a5a' : '#fff', 18, 'left', 800);
      const mw = mag >= 100 ? 32 : mag >= 10 ? 21 : 11;
      text(`/ ${ms}  备 ${res}`, tx + mw, y + 36, '#b8c4ce', 11, 'left', 700);
      const dr = clamp(st.dur / wDurMax(S.weaponId), 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(tx, y + 43, 140, 4, 2); ctx.fill(); ctx.fillStyle = dr < 0.3 ? '#d94a4a' : '#8fa0ac'; rr(tx, y + 43, Math.max(2, dr * 140), 4, 2); ctx.fill();
      if (st.jammed) text('卡壳 R', tr, y + 17, Math.floor(gameT * 5) % 2 ? '#ff5a4a' : '#ffb04a', 11, 'right', 800);
      else if (P.reloading) text(P.reloadKind === 'unjam' ? '排障…' : '装填…', tr, y + 17, '#7fd4ff', 11, 'right', 700);
      else if (st.mods && st.mods.suppressor) text('消音', tr, y + 17, '#8fe0b0', 10.5, 'right', 700);
    } else if (S.weaponId === 'fists') {
      text('徒手', tx, y + 37, '#b8c4ce', 13, 'left', 700);
    } else {
      const dr = clamp(st.dur / wDurMax(S.weaponId), 0, 1);
      text(`耐久 ${nf1(Math.min(st.dur, wDurMax(S.weaponId)))}/${nf1(wDurMax(S.weaponId))}`, tx, y + 32, dr < 0.25 ? '#ff8a7a' : '#c8d2da', 11.5, 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(tx, y + 38, 140, 4, 2); ctx.fill(); ctx.fillStyle = dr < 0.25 ? '#d94a4a' : '#c9a24a'; rr(tx, y + 38, Math.max(2, dr * 140), 4, 2); ctx.fill();
      if (st.dur <= 0) text('损毁', tr, y + 17, '#ff5a4a', 11, 'right', 800);
    }
    for (let i = 0; i < 4; i++) { const inst = S.gear[ARMOR_SLOTS[i]]; const pct = inst ? clamp(inst.dur / durMaxOf(inst), 0, 1) : 0; const bx2 = tx + i * 36, by2 = y + 52;
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(bx2, by2, 33, 12, 3); ctx.fill();
      if (inst) { ctx.fillStyle = pct > 0.5 ? '#5fb87a' : pct > 0.2 ? '#e8b24a' : '#d94a4a'; rr(bx2, by2, Math.max(4, pct * 33), 12, 3); ctx.fill(); }
      text(['头', '躯', '腿', '包'][i], bx2 + 16.5, by2 + 9.5, inst ? '#0b1014' : '#5a646c', 8.5, 'center', 900); }
    const nr = inDistrict ? P.noiseR : 0;
    const nCol = nr < 2 ? '#7fd4ff' : nr < 4 ? '#e8c24a' : nr < 6.5 ? '#ff9a3a' : '#ff5a4a';
    const stance = !inDistrict ? '安全' : P.crouch ? '潜行' : nr >= 4.5 ? '奔跑' : nr >= 4 ? '脚步' : nr >= 2 ? '安静' : '静谧';
    text(`噪音 ${nf1(nr)}·${stance}`, x + 8, y + 60, P.crouch ? '#9fe8a0' : nCol, 10, 'left', 700);
  }

  // ================= 右下：1—9 快捷栏（绑定 武器 / 食物 / 医疗） =================
  {
    v9QuickEnsure();
    const rw = 280, rh = 68, x0 = W - 14, rx0 = x0 - rw, ry = H - 80;
    ctx.fillStyle = 'rgba(8,11,15,0.56)'; rr(rx0, ry, rw, rh, 10); ctx.fill(); ctx.strokeStyle = 'rgba(150,170,190,0.14)'; ctx.lineWidth = 1; rr(rx0, ry, rw, rh, 10); ctx.stroke();
    const sw = 29, gap = 2.2, sy = ry + 8, sh = 40;
    let hoverI = -1;
    for (let i = 0; i < 9; i++) {
      const cx = rx0 + 5 + i * (sw + gap), sl = v9QuickSlot(i);
      const hov = mouse.x >= cx && mouse.x <= cx + sw && mouse.y >= sy && mouse.y <= sy + sh;
      if (hov) hoverI = i;
      const selW = sl && sl.kind === 'w' && S.weaponId === sl.id;
      const useNow = sl && sl.kind === 'i' && P.useT > 0 && P.useItem === sl.id;
      ctx.fillStyle = selW ? 'rgba(255,214,106,0.92)' : useNow ? 'rgba(110,200,255,0.42)' : hov ? 'rgba(120,150,180,0.42)' : 'rgba(84,104,124,0.34)';
      rr(cx, sy, sw, sh, 5); ctx.fill();
      if (selW) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; rr(cx, sy, sw, sh, 5); ctx.stroke(); }
      text(String(i + 1), cx + 4.5, sy + 10.5, selW ? '#3a2a08' : 'rgba(190,205,220,0.82)', 8.6, 'left', 800);
      if (sl) {
        if (sl.kind === 'w') {
          const ws = S.weapons[sl.id]; const qc = QUAL_COL[(ws && ws.lv) || 1];
          text(WEAPONS[sl.id].short, cx + sw / 2, sy + 27, selW ? '#1c1408' : qc, 10.5, 'center', 800);
          if (ws && ws.dur <= 0) { ctx.fillStyle = 'rgba(200,50,40,0.65)'; rr(cx, sy, sw, sh, 5); ctx.fill(); text('损', cx + sw / 2, sy + 29, '#ffe0d8', 11, 'center', 900); }
        } else {
          ctx.save(); ctx.translate(cx + sw / 2, sy + 21); drawItemIcon(sl.id, 0, 0, 23); ctx.restore();
          const n = sl.id === 'medkit' && ITEMS[sl.id].kind === 'med' ? (S.bag[sl.id] || 0) : (S.bag[sl.id] || 0);
          text('×' + n, cx + sw - 2.5, sy + sh - 3, n > 0 ? '#ffe2a0' : '#ff7a6a', 8.8, 'right', 800);
          if (useNow && P.useTotal > 0) { const pr = clamp(1 - P.useT / P.useTotal, 0, 1); ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(cx + 1, sy + sh - 6.5, sw - 2, 5, 2); ctx.fill(); ctx.fillStyle = '#7fd4ff'; rr(cx + 1.5, sy + sh - 6, (sw - 3) * pr, 4, 2); ctx.fill(); }
        }
      }
      if (V9.qPick > 0 && V9.qPickI === i) { ctx.strokeStyle = `rgba(255,240,180,${V9.qPick / 0.35})`; ctx.lineWidth = 2; rr(cx - 1, sy - 1, sw + 2, sh + 2, 6); ctx.stroke(); }
      hot.push({ id: 'v9_quick', payload: i, x: cx, y: sy, w: sw, h: sh, disabled: false });
    }
    // 悬停名称
    if (hoverI >= 0) { const sl = v9QuickSlot(hoverI); const nm = sl ? (sl.kind === 'w' ? WEAPONS[sl.id].name : ITEMS[sl.id].name + ' ×' + (S.bag[sl.id] || 0)) : '空槽（在背包里点「绑定快捷栏」）';
      const tw = Math.max(90, nm.length * 12 + 20); ctx.fillStyle = 'rgba(10,14,18,0.9)'; rr(rx0 + rw - tw, sy - 26, tw, 22, 6); ctx.fill(); ctx.strokeStyle = 'rgba(255,214,106,0.5)'; ctx.lineWidth = 1; rr(rx0 + rw - tw, sy - 26, tw, 22, 6); ctx.stroke(); text(nm, rx0 + rw - tw / 2, sy - 11, '#ffe9c0', 11.5, 'center', 700); }
    text('1~9 快捷栏 · Tab 背包 · C 人物 · Y 天赋 · V 徒手 · H 医疗 · F 食/拾取', x0 - 4, ry + 60, 'rgba(156,172,186,0.7)', 9.3, 'right', 600);
    const tw2 = totalWeight(), cc = carryCap(), over = tw2 > cc;
    text(`背包 ${bagUsed()}/${bagCap()} 格 · ${nf1(tw2)}/${cc}kg` + (over ? ' 超重' : ''), x0 - 4, ry - 6, over ? '#ff9a6a' : 'rgba(176,192,206,0.78)', 10.5, 'right', 600);
    text(`护具 ${Math.round(armorDurabilityPct() * 100)}% · 评分 ${gearScore()} · 声望 ${S.rep}`, x0 - 4, ry - 20, 'rgba(150,166,180,0.66)', 10, 'right', 500);
  }
}

// ------------------------------ LEVEL UP! 横幅（金/青脉冲；不阻塞操作；3 秒后缩为 HUD 红点） ------------------------------
function drawV9Banner() {
  const b = V9.banner; if (!b) return;
  const t = b.t; const inT = clamp(t / 0.3, 0, 1); const e = 1 - Math.pow(1 - inT, 3);
  const outT = clamp((t - b.dur - b.hold) / 0.4, 0, 1); const a = e * (1 - outT * outT);
  if (a <= 0.01) return;
  const cx = W / 2, cy = 116;
  ctx.save(); ctx.globalAlpha = a;
  // 外发光脉冲（金色 ⇄ 青色交替）
  const pr = (t % 1.0) / 1.0; const gold = Math.floor(t / 0.5) % 2 === 0;
  const ringCol = gold ? '255,214,106' : '110,224,255';
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const rg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 300); rg.addColorStop(0, `rgba(${ringCol},${0.34 * (1 - pr * 0.5)})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(cx - 320, cy - 120, 640, 240);
  for (let k = 0; k < 2; k++) { const pp = (pr + k * 0.5) % 1; const ww = 250 + pp * 160, hh = 50 + pp * 26; ctx.strokeStyle = `rgba(${ringCol},${0.5 * (1 - pp)})`; ctx.lineWidth = 3; rr(cx - ww, cy - hh, ww * 2, hh * 2, 18 + pp * 10); ctx.stroke(); }
  ctx.restore();
  const sc = 0.82 + 0.18 * e + (t < 0.9 ? Math.sin(t * 16) * 0.015 * (1 - t / 0.9) : 0);
  ctx.translate(cx, cy); ctx.scale(sc, sc);
  // 面板
  const pw = 470, ph = 100;
  ctx.fillStyle = 'rgba(10,14,20,0.9)'; rr(-pw / 2, -ph / 2, pw, ph, 16); ctx.fill();
  const bg = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2); bg.addColorStop(0, gold ? 'rgba(255,214,106,0.20)' : 'rgba(110,224,255,0.16)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg; rr(-pw / 2, -ph / 2, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = `rgba(${ringCol},${0.85})`; ctx.lineWidth = 2.4; rr(-pw / 2, -ph / 2, pw, ph, 16); ctx.stroke();
  // 标题：LEVEL UP!  +  Lv.X
  ctx.save(); ctx.shadowColor = 'rgba(255,200,80,0.9)'; ctx.shadowBlur = 18;
  text('LEVEL UP!', -pw / 2 + 30, -8, '#ffe27a', 38, 'left', 900);
  ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(110,224,255,0.95)'; ctx.shadowBlur = 16;
  text(`Lv.${b.lv}`, pw / 2 - 30, -10, '#8fe8ff', 34, 'right', 900);
  ctx.restore();
  text(`+${b.ap} 属性点  /  +${b.sp} 技能点${b.tp ? '  /  +' + b.tp + ' 天赋点' : ''}`, 0, 20, '#fff2cc', 15, 'center', 800);
  text('按 C 或点击角色加点（不打断战斗）', 0, 40, 'rgba(190,214,228,0.9)', 11.5, 'center', 600);
  ctx.restore();
}

// v9 渲染后置：计时器 + 升级横幅
function v9PostRender() {
  const now = gameT; const dt = clamp(now - (V9.lastT || now), 0, 0.05); V9.lastT = now;
  if (S.phase === 'playing') v9Tick(dt);
  if (S.phase !== 'playing' || S.panel || LOCK) return;
  drawV9Banner();
}