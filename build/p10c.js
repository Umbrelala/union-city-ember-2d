// =====================================================================================
//  v6 渲染层（p10c）：分段人形骨架（玩家 / 丧尸 / 尸体）
//  头、颈、躯干、上臂、前臂、手、大腿、小腿、脚、当前武器；粗黑描边 + 两段明暗；程序化动画。
// =====================================================================================
const V6_PM = { hipH: 53, thigh: 26, shin: 25, foot: 12, torso: 31, neck: 2.5, headR: 19, shW: 13, hipW: 7, upArm: 25, foreArm: 23, handR: 5.4 };
const V6_PS = 1.16;        // 玩家整体缩放：总高 ≈ (53+31+2.5+38)×1.16 ≈ 145px，头身比 ≈ 1:2.95

// 两段 IK：返回位置更低的肘部（手臂自然下垂肘）
function v6IkElbow(sx, sy, hx, hy, l1, l2) {
  let dx = hx - sx, dy = hy - sy; let d = Math.hypot(dx, dy);
  if (d < 1e-3) { dx = 0.01; dy = 0.01; d = 0.014; }
  d = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx); const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  const hx2 = sx + ux * d, hy2 = sy + uy * d;
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); const ang = Math.acos(cosA);
  const e1 = { x: sx + Math.cos(a + ang) * l1, y: sy + Math.sin(a + ang) * l1 };
  const e2 = { x: sx + Math.cos(a - ang) * l1, y: sy + Math.sin(a - ang) * l1 };
  return (e1.y >= e2.y ? e1 : e2);
}

// 肢段：粗黑描边 + 主色 + 上缘高光（两段明暗）
function v6Limb(x1, y1, x2, y2, w, col, hi, ol) {
  const OL = ol || '#07090d';
  ctx.lineCap = 'round';
  ctx.strokeStyle = OL; ctx.lineWidth = w + 5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  if (hi) {
    const dx = x2 - x1, dy = y2 - y1; const L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L; if (ny > 0) { nx = -nx; ny = -ny; }
    const off = w * 0.24; const sh = 0.78;
    ctx.strokeStyle = hi; ctx.lineWidth = Math.max(1.5, w * 0.26);
    ctx.beginPath(); ctx.moveTo(x1 + dx * 0.08 + nx * off, y1 + dy * 0.08 + ny * off); ctx.lineTo(x1 + dx * sh + nx * off, y1 + dy * sh + ny * off); ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

// 腿关节计算：hip 点 + 前摆角 a（+ 向前）+ 膝弯 bend + 脚长 fl
function v6LegPts(hx, hy, a, bend, l1, l2, fl) {
  const kx = hx + Math.sin(a) * l1, ky = hy + Math.cos(a) * l1;
  const a2 = a - bend;
  const ax = kx + Math.sin(a2) * l2, ay = ky + Math.cos(a2) * l2;
  return { kx, ky, ax, ay, fa: clamp(a2 * 0.35, -0.45, 0.25) };
}

// 画一条腿（大腿 + 小腿 + 脚）
function v6DrawLeg(L, hipX, hipY, col, colD, shoe, shoeHi, wThigh, wShin, fl, hi) {
  v6Limb(hipX, hipY, L.kx, L.ky, wThigh, col, hi);
  v6Limb(L.kx, L.ky, L.ax, L.ay, wShin, col, hi);
  // 脚：由脚跟到脚尖的厚底鞋
  const c = Math.cos(L.fa), s = Math.sin(L.fa);
  const heelX = L.ax - c * fl * 0.3, heelY = L.ay - s * fl * 0.3 + 2.5;
  const toeX = L.ax + c * fl * 0.82, toeY = L.ay + s * fl * 0.82 + 2.5;
  v6Limb(heelX, heelY, toeX, toeY, wShin * 0.82, shoe, shoeHi, '#05070a');
  ctx.lineCap = 'butt';
}

// 画一条手臂：肩→肘→手
function v6DrawArm(sh, elb, hand, col, colD, skin, wUp, wFore, handR, hi, handCol) {
  v6Limb(sh.x, sh.y, elb.x, elb.y, wUp, col, hi);
  v6Limb(elb.x, elb.y, hand.x, hand.y, wFore, colD || col, hi);
  // 手
  ctx.fillStyle = '#07090d'; ctx.beginPath(); ctx.arc(hand.x, hand.y, handR + 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = handCol || skin; ctx.beginPath(); ctx.arc(hand.x, hand.y, handR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(hand.x - handR * 0.3, hand.y - handR * 0.35, handR * 0.42, 0, Math.PI * 2); ctx.fill();
}

// 颜色明暗微调
function v6Shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * k), 0, 255); g = clamp(Math.round(g * k), 0, 255); b = clamp(Math.round(b * k), 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// 画头（玩家：肤色 + 头发/护具 + 五官 + 汗/血）
function v6DrawHead(hx, hy, r, tilt, c, opt) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt);
  // 描边圆
  ctx.fillStyle = c.ol; ctx.beginPath(); ctx.arc(0, 0, r + 2.8, 0, Math.PI * 2); ctx.fill();
  // 颈部（在头后）
  ctx.restore();
  // 头本体
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt);
  ctx.fillStyle = c.skin; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // 暗部（下 1/3）
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = c.skinD; ctx.beginPath(); ctx.ellipse(r * 0.1, r * 0.72, r * 0.95, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.36, r * 0.42, r * 0.30, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  opt = opt || {};
  const hd = opt.headDef;   // 护具
  // 头发 / 护具
  if (hd === 'cap') { ctx.fillStyle = '#3a5a7a'; ctx.beginPath(); ctx.arc(0, -2, r + 1.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2c4660'; rr(-r * 0.2, -r * 0.45, r * 1.5, r * 0.3, 3); ctx.fill(); }
  else if (hd === 'hardhat') { ctx.fillStyle = '#d9a63a'; ctx.beginPath(); ctx.arc(0, -2, r + 2.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#b8862a'; rr(-r - 3, -r * 0.2, r * 2 + 9, r * 0.28, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(-r * 0.5, -r * 0.92, r * 0.5, r * 0.22, 2); ctx.fill(); }
  else if (hd === 'helmet') { ctx.fillStyle = '#2a323b'; ctx.beginPath(); ctx.arc(0, -1, r + 2.5, Math.PI * 0.92, Math.PI * 2.06); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1a2026'; rr(r * 0.1, -r * 0.22, r * 0.95, r * 0.26, 2); ctx.fill(); ctx.fillStyle = 'rgba(140,200,255,0.3)'; rr(r * 0.1, -r * 0.22, r * 0.5, r * 0.12, 1); ctx.fill(); }
  else if (hd === 'mask') { ctx.fillStyle = '#3a4048'; rr(-r * 0.6, r * 0.05, r * 1.2, r * 0.5, 4); ctx.fill(); ctx.fillStyle = '#1a1e22'; ctx.fillRect(-r * 0.3, r * 0.2, r * 0.6, 2.5); }
  else { ctx.fillStyle = c.hair || '#2a2420'; ctx.beginPath(); ctx.arc(0, -r * 0.18, r + 0.6, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); ctx.fillStyle = c.hair || '#2a2420'; ctx.beginPath(); ctx.moveTo(-r * 1.0, -r * 0.3); ctx.quadraticCurveTo(-r * 1.2, r * 0.1, -r * 0.82, r * 0.25); ctx.lineTo(-r * 0.6, -r * 0.2); ctx.closePath(); ctx.fill(); }
  // 五官（侧面朝 +x）：眼、眉、鼻、嘴、耳
  ctx.fillStyle = '#12151a'; ctx.beginPath(); ctx.ellipse(r * 0.42, -r * 0.06, r * 0.17, r * 0.21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * 0.47, -r * 0.12, r * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c.ol; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.32); ctx.lineTo(r * 0.62, -r * 0.26); ctx.stroke();
  // 耳
  ctx.fillStyle = c.skinD; ctx.beginPath(); ctx.ellipse(-r * 0.12, r * 0.06, r * 0.15, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  // 鼻 & 嘴
  ctx.fillStyle = c.skinD; ctx.beginPath(); ctx.moveTo(r * 0.82, 0); ctx.lineTo(r * 0.98, r * 0.18); ctx.lineTo(r * 0.76, r * 0.22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a2f28'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(r * 0.36, r * 0.44); ctx.lineTo(r * 0.74, r * 0.42 + (opt.frown || 0)); ctx.stroke();
  if (opt.sweat) { ctx.fillStyle = 'rgba(160,220,255,0.85)'; ctx.beginPath(); ctx.ellipse(r * 0.9, -r * 0.5 - Math.sin(gameT * 5) * 2, 2.4, 3.6, 0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// 职业配色：上衣 / 裤子 / 围巾
function v6PlayerColors() {
  const g = S.gear;
  const torsoDef = g.torso ? g.torso.def : 'jacket', legDef = g.legs ? g.legs.def : 'jeans';
  let top = ({ jacket: '#5f6d4e', leather: '#7a4e32', kevlar: '#31465a', riot_vest: '#2c3640', scrapplate: '#77705c' })[torsoDef] || '#5f6d4e';
  let pants = ({ jeans: '#33465c', workpants: '#544f3c', riot_legs: '#2a3038' })[legDef] || '#33465c';
  const cls = (typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === S.cls)) || null;
  return { top, topD: v6Shade(top, 0.72), pants, pantsD: v6Shade(pants, 0.72), shoe: '#171c22', shoeHi: 'rgba(255,255,255,0.14)', skin: '#d7b08a', skinD: '#b08a68', hair: '#2a2420', ol: '#080b0f', scarf: cls ? cls.col : '#d9b24a', torsoDef, legDef };
}

// =====================================================================================
//  玩家（v6 分段骨架 + 程序化动画）
// =====================================================================================
function drawPlayer() {
  const sx = P.x * PPM - camX, feetY = GY - (P.y || 0) * PPM, facing = playerFacing();
  const inSafe = S.sceneId === 'safehouse';
  const aimAng = P.aim == null ? 0 : P.aim;
  // 影子（随跳跃缩小）
  const shR = Math.max(10, 30 - (P.y || 0) * 14);
  ctx.fillStyle = `rgba(0,0,0,${clamp(0.42 - (P.y || 0) * 0.12, 0.14, 0.42)})`; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 7, 0, 0, Math.PI * 2); ctx.fill();

  const C = v6PlayerColors();
  const id = S.weaponId || 'fists', w = WEAPONS[id] || WEAPONS.fists, isGun = w.kind === 'gun';
  const flash = (P.hurtStun > 0 || (hurtFlash || 0) > 0.34);
  const fc = (c) => flash ? '#ffe9e2' : c;

  ctx.save();
  ctx.translate(sx, feetY);
  if (P.invuln > 0 && !P.dead && Math.floor(gameT * 30) % 2 === 0) ctx.globalAlpha = 0.62;

  // ---- 死亡倒地：把坐标系旋转 90° 后按站立姿势躺在地上 ----
  if (P.dead) {
    ctx.fillStyle = 'rgba(90,16,14,0.5)'; ctx.beginPath(); ctx.ellipse(0, 2, 62, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(facing > 0 ? -34 : 34, -6); ctx.rotate(facing > 0 ? -Math.PI / 2 : Math.PI / 2); ctx.scale(facing, 1); ctx.scale(V6_PS, V6_PS);
    const M = V6_PM, cols = [fc(C.pants), fc(C.top)];
    v6Limb(-4, -6, 8, -30, 12, cols[0], null); v6Limb(8, -30, 2, -52, 10, cols[0], null);
    v6Limb(-2, -10, 14, -36, 12, cols[1], null); v6Limb(14, -36, 10, -58, 10, cols[1], null);
    v6Limb(-4, -52, -8, -84, 24, cols[1], 'rgba(255,255,255,0.10)');
    v6Limb(-10, -70, 16, -66, 9, cols[1], null); v6Limb(14, -86, 22, -58, 9, cols[1], null);
    ctx.fillStyle = C.ol; ctx.beginPath(); ctx.arc(-4, -102, M.headR + 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = fc(C.skin); ctx.beginPath(); ctx.arc(-4, -102, M.headR, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.restore();
    // 死亡后也画换弹/使用环之类不再显示
    return;
  }

  ctx.scale(facing, 1);
  const S_ = V6_PS;
  ctx.scale(S_, S_);
  ctx.lineJoin = 'round';

  const M = V6_PM;
  const moving = Math.abs(P.speedX || 0) > 0.15 && P.onGround !== false;
  const air = P.onGround === false;
  const sprint = !!P.sprint && moving;
  const crouch = !!P.crouch;
  const ph = (P.walkT || 0) * 4.5;
  // ---------- 姿态参数 ----------
  let hipH = M.hipH, lean = 0.06, A = 0, armA = 0.32;
  const br = Math.sin(gameT * 2.2) * 1.0;
  if (crouch) { hipH = M.hipH - 17; lean = 0.36; A = moving ? 0.4 : 0; armA = 0.22; }
  else if (sprint) { A = 0.82; lean = 0.25; armA = 0.85; }
  else if (moving) { A = 0.52; lean = 0.10; armA = 0.45; }
  if (P.hurtStun > 0) lean = -0.26 + (P.hurtStun / 0.32) * -0.1;
  if (P.pushAnim > 0) lean += 0.16;
  if (P.reloading) lean += 0.05;

  // ---------- 腿 ----------
  let legF, legB;
  if (air) {
    legF = { a: 0.72, b: 1.15 }; legB = { a: -0.3, b: 0.5 }; hipH += 1;
  } else if (crouch) {
    legF = { a: 0.92 + Math.sin(ph) * A * 0.6, b: 1.3 }; legB = { a: 0.2 + Math.sin(ph + Math.PI) * A * 0.6, b: 1.25 };
  } else if (moving) {
    legF = { a: Math.sin(ph) * A, b: 0.1 + Math.max(0, -Math.sin(ph - 0.5)) * 1.1 * (A / 0.52) * 0.8 };
    legB = { a: Math.sin(ph + Math.PI) * A, b: 0.1 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 1.1 * (A / 0.52) * 0.8 };
  } else {
    legF = { a: 0.07, b: 0.07 }; legB = { a: -0.07, b: 0.07 };
  }
  // 骨盆（含上下起伏）
  const bobY = moving ? -Math.abs(Math.sin(ph)) * 2.2 * (sprint ? 1.3 : 1) : br * 0.45;
  let hipX = 0, hipY = -hipH + bobY;
  const LF = v6LegPts(hipX + 2.5, hipY, legF.a, legF.b, M.thigh, M.shin, M.foot);
  const LB = v6LegPts(hipX - 2.5, hipY, legB.a, legB.b, M.thigh, M.shin, M.foot);
  // 贴地修正：若最低脚踝高于地面过多（下坡/腾空）忽略；若脚穿地则微调
  const lowest = Math.max(LF.ay, LB.ay); const over = (lowest + 3) - 0; if (over > 0 && !air) { const dy = -over + 0.01; hipY += dy; }

  // ---------- 躯干 ----------
  const chestX = hipX + Math.sin(lean) * M.torso, chestY = hipY - Math.cos(lean) * M.torso;
  const perpX = Math.cos(lean), perpY = Math.sin(lean);   // 躯干“向前”方向（用于肩膀偏移）
  const shF = { x: chestX + perpX * 3.5, y: chestY + perpY * 3.5 - 1.5 };
  const shB = { x: chestX - perpX * 4.5, y: chestY - perpY * 4.5 - 1.5 };
  const headAng = lean * 0.55 + (P.hurtStun > 0 ? -0.25 : 0) + (crouch ? -0.1 : 0) + Math.sin(gameT * 2.2) * 0.012;
  const hcx = chestX + Math.sin(lean + (P.hurtStun > 0 ? -0.3 : 0)) * (M.neck + M.headR);
  const hcy = chestY - Math.cos(lean + (P.hurtStun > 0 ? -0.3 : 0)) * (M.neck + M.headR) - (air ? 1 : 0);

  // ---------- 手臂目标 ----------
  const armLen = M.upArm + M.foreArm;
  const aimL = facing > 0 ? aimAng : Math.PI - aimAng;
  const clampAim = () => { let a = aimL; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return clamp(a, -1.35, 1.35); };
  let handF = { x: shF.x + 4, y: shF.y + armLen * 0.9 }, handB = { x: shB.x + 2, y: shB.y + armLen * 0.92 };
  let weaponAng = null;      // null = 不画武器（徒手）
  let showWeapon = true, backSupport = false;
  const attacking = P.attackAnim > 0;

  if (P.useT > 0 && P.useItem) {
    // 使用医疗/食物：一手举到嘴边
    const it = ITEMS[P.useItem];
    handB = { x: hcx + 10, y: hcy + M.headR * 0.5 }; showWeapon = false; weaponAng = null;
    handF = { x: shF.x + 8, y: shF.y + armLen * 0.8 };
  } else if (P.pushAnim > 0) {
    // 推击：双臂前推
    const a = clampAim(); const dx = Math.cos(a), dy = Math.sin(a);
    handF = { x: shF.x + dx * armLen * 0.92, y: shF.y + dy * armLen * 0.92 - 3 };
    handB = { x: shB.x + dx * armLen * 0.86, y: shB.y + dy * armLen * 0.86 - 3 };
    showWeapon = false;
  } else if (!isGun) {
    // ---- 近战（徒手 / 利刃 / 钝器）：按武器类型小幅挥舞 ----
    let sw = 0;
    if (attacking) { const u = 1 - P.attackAnim / 0.26; const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; sw = (P.attackSide || 1) > 0 ? lerp(-1.3, 0.95, e) : lerp(0.95, -1.3, e); }
    else { sw = clamp(clampAim() * 0.8, -0.7, 0.7) + (moving ? Math.sin(ph) * 0.12 : 0) - 0.25; }
    const isBlade = wtypeOf(id) === 'blade';
    const reach = armLen * (isBlade ? 0.96 : 0.88);
    handF = { x: shF.x + Math.cos(sw) * reach, y: shF.y + Math.sin(sw) * reach };
    handB = { x: shB.x + Math.sin(-armA * 0.6 + 0.15) * armLen * 0.9, y: shB.y + Math.cos(-armA * 0.6 + 0.15) * armLen * 0.9 };
    if (attacking || !crouch) { handB = { x: shB.x + Math.cos(sw - 0.35) * armLen * 0.6 + 4, y: shB.y + Math.sin(sw - 0.35) * armLen * 0.6 + 10 }; backSupport = true; }
    weaponAng = sw;
    if (id === 'fists') { weaponAng = null; }
    // 挥砍拖尾弧（在身体前方）
    if (attacking) {
      const u = 1 - P.attackAnim / 0.26; const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const side = (P.attackSide || 1) > 0 ? 1 : -1;
      const a0 = side > 0 ? -1.3 : 0.95, a1 = side > 0 ? lerp(-1.3, 0.95, e) : lerp(0.95, -1.3, e);
      const rad = (isBlade ? 78 : 66) * (meleeReachOf ? meleeReachOf(id) / 1.6 : 1); const R0 = Math.max(40, rad);
      for (let k = 0; k < 3; k++) {
        const kk = k / 3; ctx.strokeStyle = `rgba(${isBlade ? '210,235,255' : '255,224,160'},${0.34 * (1 - kk) * (1 - Math.abs(u - 0.45))})`;
        ctx.lineWidth = 10 - k * 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(shF.x + 4, shF.y + 4, R0 * (0.8 + kk * 0.2), Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
  } else {
    // ---- 枪械：瞄准抬手 / 后坐力 / 换弹 / 收枪 ----
    let th = clampAim();
    if (P.reloading) { const p = 1 - P.reloadT / P.reloadTotal; th = lerp(th, 0.95, 0.85) + Math.sin(p * Math.PI * 2) * 0.04; }
    if (inSafe && !attacking) th = 0.42;       // 安全屋里枪口朝下
    let reach = armLen * (w.kind === 'pistol' || w.kind === 'revolver' ? 0.70 : w.kind === 'smg' ? 0.72 : 0.62);
    let kick = 0; if (attacking && isGun) kick = clamp(P.attackAnim / 0.14, 0, 1);
    if (kick > 0) { th -= 0.07 * kick; reach -= 5.5 * kick; }
    const gx = shF.x + Math.cos(th) * reach, gy = shF.y + Math.sin(th) * reach;
    handF = { x: gx, y: gy };
    weaponAng = th;
    // 后手托枪/握把
    const px = -Math.sin(th), py = Math.cos(th);
    if (w.kind === 'pistol' || w.kind === 'revolver') handB = { x: gx - Math.cos(th) * 8 + px * 5, y: gy - Math.sin(th) * 8 + py * 5 };
    else handB = { x: gx - Math.cos(th) * 20 + px * 2, y: gy - Math.sin(th) * 20 + py * 2 };
    if (P.reloading) {
      const p = 1 - P.reloadT / P.reloadTotal; const cyc = Math.sin(p * Math.PI * 2);
      handB = { x: gx - Math.cos(th) * 6 + px * (8 + Math.abs(cyc) * 12), y: gy - Math.sin(th) * 6 + py * (8 + Math.abs(cyc) * 12) + 6 };
    }
    backSupport = true;
    if (P.reloading || (inSafe && !attacking)) backSupport = !!P.reloading;
  }
  const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
  const elbB = backSupport ? v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm)
                           : { x: shB.x + Math.sin(-armA * 0.62 + 0.05) * M.upArm, y: shB.y + Math.cos(-armA * 0.62 + 0.05) * M.upArm };
  if (!backSupport) { const a2 = -armA * 0.62 + 0.05 + 0.32; handB = { x: elbB.x + Math.sin(a2) * M.foreArm, y: elbB.y + Math.cos(a2) * M.foreArm }; }

  // =============== 开始绘制 ===============
  const wUp = 8.6, wFore = 7.6, wThigh = 11.2, wShin = 9.6;
  const hiTop = 'rgba(255,255,255,0.20)', hiSkin = 'rgba(255,255,255,0.24)';
  const armTopF = fc(C.top), armTopB = fc(C.topD);
  const legFc = fc(C.pants), legBc = fc(C.pantsD);

  // 1) 后臂（远侧，较暗）
  v6DrawArm(shB, elbB, handB, armTopB, v6Shade(armTopB, 0.85), fc(C.skinD), wUp, wFore, M.handR, null, fc(C.skinD));

  // 2) 后腿
  v6DrawLeg(LB, hipX - 2.5, hipY, legBc, null, fc(C.shoe), null, wThigh, wShin, M.foot, null);

  // 3) 背包（身后）
  if (S.gear.backpack) {
    const bp = S.gear.backpack.def; const bpCol = ({ satchel: '#6b5a3e', schoolbag: '#3e5a6b', hiking: '#7a4a3a', milpack: '#3a4434' })[bp] || '#6b5a3e';
    ctx.save(); ctx.translate(chestX - 2, chestY + 8); ctx.rotate(lean * 0.8);
    v6OutlineRR(-17, -14, 17, 32, 6, fc(bpCol), 2.4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-15, 0, 13, 3);
    ctx.fillStyle = fc(v6Shade(bpCol, 0.75)); rr(-19, 2, 6, 12, 2); ctx.fill();
    for (let i = 0; i < (S.packExt || 0); i++) { ctx.fillStyle = fc('#4a4030'); rr(-22 - (i % 2) * 4, -8 + i * 9, 6, 8, 2); ctx.fill(); }
    ctx.restore();
  }

  // 4) 躯干（带渐变明暗 + 腰带 + 护甲）
  ctx.save();
  ctx.beginPath();
  const nx = Math.cos(lean), ny = Math.sin(lean); // 躯干前向单位
  v6Poly([[hipX - M.hipW, hipY + 2], [hipX + M.hipW, hipY + 2], [chestX + M.shW, chestY + 2], [chestX - M.shW * 1.05, chestY + 2], [chestX - M.shW * 0.9, chestY - 4], [chestX + M.shW * 0.85, chestY - 4]], fc(C.top), C.ol, 3.4);
  ctx.clip();
  // 暗面（背侧 40%）
  v6Poly([[chestX - M.shW * 1.3, chestY + 6], [chestX - M.shW * 0.15, chestY + 6], [hipX - M.hipW * 0.1, hipY + 4], [hipX - M.hipW * 1.3, hipY + 4]], fc(C.topD));
  // 亮面（前胸受光）
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; v6Poly([[chestX + 2, chestY - 4], [chestX + M.shW * 0.8, chestY - 4], [hipX + M.hipW * 0.7, hipY], [hipX + 1, hipY]]);
  // 腰带
  ctx.fillStyle = fc('#2a221a'); ctx.fillRect(hipX - 12, hipY - 7, 24, 6); ctx.fillStyle = fc('#c9a24a'); ctx.fillRect(hipX + 2, hipY - 7, 5, 6);
  // 衣服破损 / 口袋
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(hipX - 9, hipY + 16, 9, 8);
  ctx.restore();
  // 护甲（躯干护具）
  if (C.torsoDef === 'kevlar' || C.torsoDef === 'riot_vest' || C.torsoDef === 'scrapplate') {
    ctx.save(); ctx.translate(chestX, chestY + 2); ctx.rotate(lean);
    const ac = C.torsoDef === 'riot_vest' ? '#3a444e' : C.torsoDef === 'scrapplate' ? '#8a7f66' : '#3e5266';
    v6OutlineRR(-9, -3, 20, 24, 4, fc(ac), 2.2); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-7, -1, 16, 4);
    if (C.torsoDef === 'scrapplate') { ctx.fillStyle = '#5a5242'; ctx.fillRect(-7, 6, 4, 4); ctx.fillRect(4, 6, 4, 4); ctx.fillRect(-7, 14, 4, 4); ctx.fillRect(4, 14, 4, 4); }
    if (C.torsoDef === 'riot_vest') { ctx.fillStyle = '#232b33'; ctx.fillRect(-9, 14, 20, 3); }
    ctx.restore();
  }
  // 围巾（职业色，随风飘动）
  { ctx.save(); ctx.translate(chestX, chestY + 1); ctx.rotate(lean);
    ctx.fillStyle = fc(C.scarf); rr(-11, -5, 23, 8, 3.5); ctx.fill(); ctx.strokeStyle = C.ol; ctx.lineWidth = 2; rr(-11, -5, 23, 8, 3.5); ctx.stroke();
    const sw = Math.sin(gameT * 7) * 3 + (sprint ? 6 : 0);
    ctx.fillStyle = fc(C.scarf); ctx.beginPath(); ctx.moveTo(-9, -3); ctx.quadraticCurveTo(-20 - (sprint ? 8 : 0), 2 + sw, -26 - (sprint ? 10 : 0), 10 + sw); ctx.quadraticCurveTo(-18, 6 + sw, -8, 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.ol; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore(); }

  // 5) 前腿
  v6DrawLeg(LF, hipX + 2.5, hipY, legFc, null, fc(C.shoe), C.shoeHi, wThigh, wShin, M.foot, hiTop);

  // 6) 颈 + 头
  v6Limb(chestX, chestY - 1, hcx, hcy + M.headR * 0.4, 9, fc(C.skinD), null, C.ol);
  v6DrawHead(hcx, hcy, M.headR, headAng, { skin: fc(C.skin), skinD: fc(C.skinD), hair: C.hair, ol: C.ol }, { headDef: S.gear.head ? S.gear.head.def : null, sweat: painEff() > 40, frown: (P.hurtStun > 0 ? -3 : 0) });

  // 7) 前臂 + 武器（武器在手臂之下、躯干之上绘制；手在武器上方）
  // 先画手肘到手的上臂段（让武器压在前臂上更自然）
  v6Limb(shF.x, shF.y, elbF.x, elbF.y, wUp, armTopF, hiTop);
  // 武器
  if (showWeapon && id !== 'fists' && weaponAng !== null) {
    if (typeof V12 !== 'undefined' && V12.sw > 0) { const pp = clamp(1 - V12.sw / 0.26, 0, 1); const kk = Math.sin(pp * Math.PI); ctx.translate(-7 * kk, 18 * kk); ctx.rotate((V12.swDir < 0 ? -1 : 1) * 0.5 * Math.sin(pp * Math.PI * 2)); ctx.globalAlpha *= (0.5 + 0.5 * pp); }   // v12：切武器短促收刀/举武器动作
    ctx.save(); ctx.translate(handF.x, handF.y); ctx.rotate(weaponAng);
    // 枪身投影
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(2, -3, 56, 14, 4); ctx.fill();
    ctx.translate(-2, -1.5);
    drawWeaponShape(id, 0);
    ctx.restore();
  }
  v6Limb(elbF.x, elbF.y, handF.x, handF.y, wFore, armTopF, hiTop);
  // 前手
  ctx.fillStyle = C.ol; ctx.beginPath(); ctx.arc(handF.x, handF.y, M.handR + 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = fc(C.skin); ctx.beginPath(); ctx.arc(handF.x, handF.y, M.handR, 0, Math.PI * 2); ctx.fill();

  // 8) 使用物品时手里的东西
  if (P.useT > 0 && P.useItem && ITEMS[P.useItem]) {
    ctx.save(); ctx.translate(handB.x, handB.y - 5); ctx.scale(0.62, 0.62); drawItemIcon(P.useItem, 0, 0, 40); ctx.restore();
    // 医疗十字微光
    v6Glow(handB.x, handB.y - 6, 20, '140,240,170', 0.4);
  }
  // 9) 受击闪白遮罩感（额外的一层白光轮廓）
  if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 20, 44, lean, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }

  ctx.restore();   // 结束本地坐标

  // =============== 头顶 UI（屏幕坐标，不受镜像影响） ===============
  const topY = feetY - 150 * (crouch ? 0.82 : 1);
  if (P.useT > 0 && P.useTotal > 0) {
    const p = 1 - P.useT / P.useTotal; const it = ITEMS[P.useItem];
    // 环形进度（v6：围绕头部的环）
    v6Ring(sx, topY + 34, 30, p, '#9fe8a0', 4.5);
    ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 52, topY - 8, 104, 22, 6); ctx.fill();
    text(`使用 ${it ? it.name : ''} (${nf1(Math.max(0, P.useT))}s)`, sx, topY + 7, '#c8f5c8', 12.5, 'center', 700);
  }
  if (P.reloading) {
    const p = 1 - P.reloadT / P.reloadTotal;
    v6Ring(sx, topY + 40, 26, p, P.reloadKind === 'unjam' ? '#ffb24a' : '#7fd4ff', 4.5);
    ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 44, topY - 6, 88, 22, 6); ctx.fill();
    text(P.reloadKind === 'unjam' ? '排除故障' : '装填中', sx, topY + 9, '#cfe6ff', 12.5, 'center', 700);
  }
  if (crouch && !P.reloading) { ctx.fillStyle = 'rgba(10,22,16,0.72)'; rr(sx - 30, topY + 4, 60, 19, 5); ctx.fill(); text('潜行中', sx, topY + 17, '#9fe8a0', 12.5, 'center', 800); }
  if (S.bleed > 0 && Math.random() < 0.14) FX.parts.push({ x: P.x + rand(-0.15, 0.15), y: rand(0.5, 1.1), vx: rand(-0.3, 0.3), vy: 0.1, col: '#a01c1c', t: 0.5, life: 0.5, size: rand(2, 3.5), grav: 9 });
}

// 环形进度条
function v6Ring(cx, cy, r, p, col, w) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(6,10,14,0.62)'; ctx.lineWidth = (w || 4.5) + 3.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = w || 4.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w || 4.5; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p, 0, 1)); ctx.stroke();
  ctx.restore();
}

// =====================================================================================
//  丧尸（v6）：5 类体型 / 配色 / 破损衣装；蹒跚摇晃 / 奔跑前倾 / 扑咬前摇 / 嘶吼 / 冲撞 / 硬直 / 受击闪白
// =====================================================================================
const V6_ZSTYLE = {
  walker: { skin: '#7d917f', skinD: '#5a6d60', top: '#3d4a41', topD: '#2c3730', pants: '#2c3730', pantsD: '#1f2823', eye: '#d6ff7a', hair: '#1e2420', scale: 0.98, wide: 1.0, thick: 1.0, jaw: 0.0 },
  runner: { skin: '#9a6a5c', skinD: '#764c42', top: '#5a4038', topD: '#3e2c26', pants: '#3e2c26', pantsD: '#2c1f1b', eye: '#ffb056', hair: '#1a1412', scale: 0.96, wide: 0.94, thick: 0.9, jaw: 0.0 },
  brute: { skin: '#62757c', skinD: '#43545c', top: '#2f383d', topD: '#20272b', pants: '#212a2e', pantsD: '#161c20', eye: '#ff6a4a', hair: '#12181a', scale: 1.08, wide: 1.42, thick: 1.42, jaw: 1.0 },
  screamer: { skin: '#9384a6', skinD: '#6e5e82', top: '#4a3e56', topD: '#322a3c', pants: '#322a3c', pantsD: '#221c2a', eye: '#ff5ad0', hair: '#1c1522', scale: 1.0, wide: 0.88, thick: 0.84, jaw: 0.0 },
  special: { skin: '#7a4552', skinD: '#552a36', top: '#3c2f36', topD: '#261d22', pants: '#261d22', pantsD: '#181216', eye: '#ff2a2a', hair: '#140a0e', scale: 1.12, wide: 1.26, thick: 1.24, jaw: 2.0 }
};

function drawZombie(z) {
  const zd = ZOMBIES[z.type] || ZOMBIES.walker; const st = (typeof v11ZStyle === 'function' && v11ZStyle(z)) || V6_ZSTYLE[z.type] || V6_ZSTYLE.walker;   // v11：4 种体型配色变体
  if (z.dead) { drawZombieCorpse(z, z.x * PPM - camX); return; }
  const facing = z.facing || 1;
  const sx = z.x * PPM - camX + (z.kbv ? 0 : 0);
  if (sx < -160 || sx > W + 160) return;
  if (typeof v9DrawKnocked === 'function' && v9DrawKnocked(z, sx)) return;   // v9：倒地 / 起身动作
  const kbOff = 0;   // 击退位移已体现在 z.x
  const s = (zd.h * PPM / 125) * (st.scale / 1.0) * 1.06;
  const M = V6_PM;
  const flash = (z.flash || 0) > 0 || (z.hitFx || 0) > 0.1;
  const fc = (c) => flash ? '#fff3ee' : c;
  const type = z.type;
  const isBrute = type === 'brute', isSpecial = type === 'special', isRunner = type === 'runner', isScreamer = type === 'screamer';
  // 影子
  const shR = Math.max(10, 28 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.36)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  // 头顶信息（名称 / 等级 / 血条，颜色按危险等级）
  const dcol = DANGER_COL[z.danger || 1] || '#ffd66a';
  const topY = GY - zd.h * PPM - 26;

  const _se = z.spawnT == null ? 1 : clamp(z.spawnT, 0, 1);   // v9：出生过渡（从地面钻出 / 淡入）
  ctx.save();
  if (_se < 1) ctx.globalAlpha *= 0.25 + 0.75 * _se;
  ctx.translate(sx, GY - (z.kbH || 0) * PPM * 0.55);
  ctx.scale(facing, 1); ctx.scale(s * (0.8 + 0.2 * _se), s * (0.8 + 0.2 * _se));
  ctx.lineJoin = 'round';

  const phase = z.anim || 0;
  const state = z.state || 'patrol';
  const stunned = (z.stun || 0) > 0.01;
  const wUp = 9.0 * st.thick, wFore = 8.0 * st.thick, wThigh = 11.5 * st.thick, wShin = 10 * st.thick;
  const sw = M.shW * st.wide, hipW = M.hipW * st.wide;
  const hipH0 = M.hipH * (isBrute ? 0.94 : 1);

  // ---------- 姿态 ----------
  let hipH = hipH0, lean = 0.14, A = 0.3, k = 4.2, legAmpK = 1;
  if (state === 'patrol') { A = 0.32; k = 3.6; lean = 0.16 + Math.sin(phase * 0.7) * 0.04; }
  else if (state === 'investigate') { A = 0.38; k = 4.2; lean = 0.2; }
  else if (state === 'chase') { A = isRunner ? 0.78 : 0.62; k = isRunner ? 10 : (isBrute ? 5.2 : 7.2); lean = isRunner ? 0.5 : (isBrute ? 0.2 : 0.28); }
  else if (state === 'charge') { A = 0.6; k = 7; lean = 0.85; }
  else if (state === 'attack') { A = 0.2; k = 5; lean = 0.3; }
  else if (state === 'scream') { A = 0.1; k = 3; lean = -0.05; }
  if (isScreamer && state !== 'scream') lean += 0.05;
  // 蹒跚：躯干左右摇摆 + 高低起伏
  const sway = Math.sin(phase * 0.5 + 1) * (state === 'patrol' ? 0.10 : 0.03);
  const swayX = Math.sin(phase * 0.5) * (state === 'patrol' ? 2.2 : 0.5);
  const ph = phase * k;
  const bobY = -Math.abs(Math.sin(ph)) * 2.2;
  let hipX = swayX * 0.5, hipY = -hipH + bobY;
  // 攻击前摇 / 嘶吼 / 硬直
  const wuProg = state === 'attack' && z.windup > 0 && z.windupMax ? clamp(1 - z.windup / z.windupMax, 0, 1) : 0;
  const scrProg = state === 'scream' && z.screamT > 0 ? clamp(1 - z.screamT / (z.screamMax || 1.05), 0, 1) : 0;
  if (state === 'attack') { if (wuProg < 0.82) lean = lerp(0.2, -0.16, wuProg / 0.82); else lean = lerp(-0.16, 0.52, (wuProg - 0.82) / 0.18); }
  if (stunned) { lean = -0.3 + Math.sin(gameT * 30) * 0.05; }
  if ((z.kbv || 0) !== 0) lean -= clamp(Math.abs(z.kbv) * 0.06, 0, 0.25) * sign(z.kbv * facing);
  if (z.tiltBack > 0) lean -= clamp(z.tiltBack, 0, 1.2) * 0.42;   // v9：方向性受击后仰（上挑后仰更明显）

  // 腿
  const stepF = Math.sin(ph) * A, stepB = Math.sin(ph + Math.PI) * A;
  let legF, legB;
  if (state === 'charge') { legF = { a: 0.8 + stepF * 0.6, b: 1.0 }; legB = { a: -0.7 + stepB * 0.5, b: 0.4 }; }
  else if (state === 'patrol' && Math.abs(stepF) < 0.08 && Math.sin(phase * 0.5) < 0) { legF = { a: stepF, b: 0.08 }; legB = { a: stepB, b: 0.08 }; }
  else { legF = { a: stepF + 0.05, b: 0.14 + Math.max(0, -Math.sin(ph - 0.5)) * 0.95 * (A / 0.5) }; legB = { a: stepB - 0.05, b: 0.14 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 0.95 * (A / 0.5) }; }
  // 拖脚（步行者一条腿僵直）
  if (type === 'walker') { legB.a *= 0.55; legB.b = 0.05; }
  const LF = v6LegPts(hipX + 2.5 * st.wide, hipY, legF.a, legF.b, M.thigh, M.shin, M.foot);
  const LB = v6LegPts(hipX - 2.5 * st.wide, hipY, legB.a, legB.b, M.thigh, M.shin, M.foot);
  const lowest = Math.max(LF.ay, LB.ay); const over = lowest + 3; if (over > 0) hipY += -over + 0.01;

  // 躯干
  const tanL = lean + sway * 0.5;
  const chestX = hipX + Math.sin(tanL) * M.torso * (isBrute ? 1.05 : 1), chestY = hipY - Math.cos(tanL) * M.torso;
  const ppx = Math.cos(tanL), ppy = Math.sin(tanL);
  const shF = { x: chestX + ppx * 3.5, y: chestY + ppy * 3.5 - 1.5 }, shB = { x: chestX - ppx * 4.5, y: chestY - ppy * 4.5 - 1.5 };
  const headTilt = isScreamer || state === 'scream' ? -0.5 + Math.sin(gameT * 22) * 0.05 : (isRunner && state === 'chase' ? 0.18 : 0.06 + Math.sin(phase * 0.6) * 0.1);
  const headAng = tanL * 0.5 + headTilt + (stunned ? 0.4 : 0);
  const neckS = isScreamer ? 6.5 : 3;
  const hcx = chestX + Math.sin(tanL + headTilt) * (M.neck + neckS + M.headR * (isBrute ? 0.86 : 1));
  const hcy = chestY - Math.cos(tanL + headTilt) * (M.neck + neckS + M.headR * (isBrute ? 0.86 : 1));
  const headR = M.headR * (isBrute ? 0.88 : isSpecial ? 0.95 : isScreamer ? 0.96 : 1);

  // 手臂目标
  const armLen = M.upArm + M.foreArm; const armSX = st.thick * 1;
  let handF, handB;
  const L = armLen * 0.95;
  if (stunned) { handF = { x: shF.x + 2, y: shF.y + armLen * 0.98 }; handB = { x: shB.x - 2, y: shB.y + armLen * 0.98 }; }
  else if (state === 'charge') { handF = { x: shF.x + L * 0.86, y: shF.y - 6 }; handB = { x: shB.x + L * 0.93, y: shB.y - 10 }; }
  else if (state === 'attack') {
    if (wuProg < 0.82) { const a = wuProg / 0.82; handF = { x: shF.x + lerp(L * 0.5, -L * 0.22, a), y: shF.y + lerp(8, -L * 0.92, a) }; handB = { x: shB.x + lerp(L * 0.46, -L * 0.3, a), y: shB.y + lerp(4, -L * 0.98, a) }; }
    else { const a = clamp((wuProg - 0.82) / 0.18, 0, 1); handF = { x: shF.x + lerp(-L * 0.22, L * 0.96, a), y: shF.y + lerp(-L * 0.92, L * 0.2, a) }; handB = { x: shB.x + lerp(-L * 0.3, L * 0.9, a), y: shB.y + lerp(-L * 0.98, L * 0.26, a) }; }
  } else if (state === 'scream') {
    const w = Math.sin(gameT * 24) * 3 + scrProg * 6;
    handF = { x: shF.x - L * 0.34 + w, y: shF.y + L * 0.52 - scrProg * 10 }; handB = { x: shB.x + L * 0.1 - w, y: shB.y + L * 0.62 - scrProg * 8 };
    if (isScreamer) { handF = { x: hcx + headR * 1.05, y: hcy - 6 + w * 0.5 }; handB = { x: hcx - headR * 0.95, y: hcy - 10 - w * 0.5 }; }   // 抱头尖叫
  } else if (state === 'chase') {
    const osc = Math.sin(ph * 0.5) * 3.5;
    handF = { x: shF.x + L * 0.92, y: shF.y - 4 + osc }; handB = { x: shB.x + L * 0.86, y: shB.y + 2 - osc };
    if (isBrute) { handF.x = shF.x + L * 0.8; handB.x = shB.x + L * 0.7; handF.y = shF.y + 8; handB.y = shB.y + 12; }
  } else { // patrol / investigate：垂臂前探，步行者一臂无力斜挎
    const aF = 0.42 + stepF * 0.55 + (state === 'investigate' ? 0.25 : 0), aB = 0.3 - stepB * 0.5 + (state === 'investigate' ? 0.2 : 0);
    handF = { x: shF.x + Math.sin(aF) * armLen * 0.92 + 4, y: shF.y + Math.cos(aF) * armLen * 0.92 };
    handB = { x: shB.x + Math.sin(aB) * armLen * 0.8 + 2, y: shB.y + Math.cos(aB) * armLen * 0.82 };
  }
  const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
  const elbB = v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm);

  // =============== 绘制 ===============
  const skin = fc(st.skin), skinD = fc(st.skinD), top = fc(st.top), topD = fc(st.topD), pants = fc(st.pants), pantsD = fc(st.pantsD);
  const OL = '#07090d';
  const hiT = 'rgba(255,255,255,0.16)', hiS = 'rgba(255,255,255,0.18)';

  // 后臂（裸露皮肤为主，破烂衣袖）
  v6DrawArm(shB, elbB, handB, skinD, skinD, skinD, wUp, wFore, M.handR * st.thick, null, skinD);
  // 后腿（裤腿 + 露腿）
  v6DrawLeg(LB, hipX - 2.5 * st.wide, hipY, pantsD, null, fc('#14181c'), null, wThigh, wShin, M.foot, null);

  // 躯干（破烂上衣：下摆锯齿）
  ctx.beginPath();
  const hem = 5 + (isBrute ? 2 : 0);
  const pts = [[hipX - hipW, hipY + 2], [hipX - hipW * 0.4, hipY + 2 + hem], [hipX + 1, hipY + 2], [hipX + hipW * 0.5, hipY + 2 + hem], [hipX + hipW, hipY + 2], [chestX + sw, chestY + 2], [chestX - sw * 1.05, chestY + 2], [chestX - sw * 0.9, chestY - 4], [chestX + sw * 0.85, chestY - 4]];
  ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath();
  ctx.fillStyle = top; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.save(); ctx.clip();
  // 暗面
  v6Poly([[chestX - sw * 1.3, chestY + 8], [chestX - sw * 0.2, chestY + 8], [hipX - hipW * 0.1, hipY + 6], [hipX - hipW * 1.4, hipY + 6]], topD);
  // 露出的皮肉伤口（破衣服）
  const rngZ = v6Seed('tw' + (z.id || 0));
  ctx.fillStyle = skinD; ctx.beginPath(); ctx.ellipse(chestX + sw * 0.1, chestY + 12, sw * 0.3, 8, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(130,22,20,0.85)'; ctx.beginPath(); ctx.ellipse(chestX + sw * 0.12, chestY + 13, sw * 0.16, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  if (rngZ() < 0.7) { ctx.fillStyle = 'rgba(130,22,20,0.7)'; ctx.beginPath(); ctx.ellipse(hipX + 2, hipY + 12, 5, 3, -0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // 类型特征：背上骨刺 / 肩甲 / 撕裂者骨板
  if (isSpecial || isBrute) {
    ctx.fillStyle = isSpecial ? '#c9b4a0' : '#7f8f96'; ctx.strokeStyle = OL; ctx.lineWidth = 2;
    for (let k2 = 0; k2 < (isSpecial ? 4 : 2); k2++) { const bx = chestX - sw - 2, by = chestY + 4 + k2 * 9; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - (isSpecial ? 15 : 9), by - 7 - k2 * 2); ctx.lineTo(bx, by + 7); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  if (isBrute) { ctx.fillStyle = '#5a6a72'; rr(chestX - sw * 0.5, chestY - 1, sw * 1.25, 10, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; rr(chestX - sw * 0.5, chestY - 1, sw * 1.25, 10, 3); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(chestX - sw * 0.4, chestY + 1, sw, 2.5); }
  if (isSpecial) { // 胸口发光裂纹
    ctx.strokeStyle = `rgba(255,70,50,${0.55 + 0.3 * Math.sin(gameT * 6)})`; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(chestX - 2, chestY + 2); ctx.lineTo(chestX + 4, chestY + 10); ctx.lineTo(chestX - 1, chestY + 17); ctx.lineTo(chestX + 5, chestY + 24); ctx.stroke();
  }
  if (isScreamer) { // 喉部鼓包
    ctx.fillStyle = `rgba(190,120,200,${0.6 + 0.25 * Math.sin(gameT * 9)})`; ctx.beginPath(); ctx.ellipse(chestX + 5, chestY - 2, 7, 6, 0.2, 0, Math.PI * 2); ctx.fill();
  }

  // 前腿
  v6DrawLeg(LF, hipX + 2.5 * st.wide, hipY, pants, null, fc('#14181c'), hiT, wThigh, wShin, M.foot, hiT);

  // 颈 + 头
  v6Limb(chestX, chestY - 1, hcx, hcy + headR * 0.45, 8.5 * st.thick * 0.9, skinD, null, OL);
  // 头：肉色 + 眼窝 + 发光眼 + 张开的嘴
  ctx.save(); ctx.translate(hcx, hcy); ctx.rotate(headAng);
  ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(0, 0, headR + 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = skinD; ctx.beginPath(); ctx.ellipse(0, headR * 0.8, headR, headR * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  // 腐斑 / 血渍
  ctx.fillStyle = 'rgba(110,20,18,0.55)'; ctx.beginPath(); ctx.ellipse(-headR * 0.3, headR * 0.4, headR * 0.3, headR * 0.2, 0.4, 0, Math.PI * 2); ctx.fill();
  if (isSpecial) { ctx.strokeStyle = `rgba(255,60,44,${0.5 + 0.3 * Math.sin(gameT * 5)})`; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-headR * 0.6, -headR * 0.2); ctx.lineTo(-headR * 0.2, 0); ctx.lineTo(-headR * 0.45, headR * 0.3); ctx.stroke(); }
  ctx.restore();
  // 稀疏头发（spiky）
  if (!isBrute) { ctx.fillStyle = fc(st.hair); ctx.beginPath(); ctx.moveTo(-headR * 0.95, -headR * 0.25); for (let k2 = 0; k2 < 5; k2++) { const a0 = Math.PI * (1.02 + k2 * 0.2); ctx.lineTo(Math.cos(a0) * headR * 1.12, Math.sin(a0) * headR * 1.12 + Math.sin(k2 * 3.3) * 2); } ctx.lineTo(headR * 0.55, -headR * 0.78); ctx.closePath(); ctx.fill(); }
  // 眼窝 + 发光眼
  ctx.fillStyle = 'rgba(8,10,12,0.78)'; ctx.beginPath(); ctx.ellipse(headR * 0.42, -headR * 0.08, headR * 0.24, headR * 0.2, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fc(st.eye); ctx.beginPath(); ctx.arc(headR * 0.48, -headR * 0.06, headR * 0.1 + (isSpecial ? 1.2 : 0), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fc(st.eye); ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(headR * 0.48, -headR * 0.06, headR * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  // 嘴：常态微张；前摇/嘶吼/冲撞时大张
  const openM = state === 'scream' ? 1 : state === 'attack' ? 0.35 + wuProg * 0.5 : state === 'chase' ? 0.45 + 0.15 * Math.sin(phase * 3) : 0.18;
  const mh = headR * (0.12 + 0.34 * openM);
  ctx.fillStyle = '#160c0c'; ctx.beginPath(); ctx.ellipse(headR * 0.52, headR * 0.42, headR * 0.34, mh, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e0c8'; for (let k2 = 0; k2 < 3; k2++) { ctx.fillRect(headR * (0.3 + k2 * 0.16), headR * 0.42 - mh * 0.86, 3, 4.5); }
  if (openM > 0.4) { ctx.fillStyle = 'rgba(150,24,22,0.85)'; ctx.beginPath(); ctx.ellipse(headR * 0.5, headR * 0.42 + mh * 0.35, headR * 0.2, mh * 0.3, 0, 0, Math.PI * 2); ctx.fill(); }
  // 下颌金属板（厚皮）
  if (st.jaw >= 1) { ctx.fillStyle = fc('#5c6c74'); rr(headR * 0.08, headR * 0.5, headR * 0.86, headR * 0.34, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; rr(headR * 0.08, headR * 0.5, headR * 0.86, headR * 0.34, 3); ctx.stroke(); ctx.fillStyle = '#8a9aa2'; circle(headR * 0.22, headR * 0.64, 1.8); ctx.fill(); circle(headR * 0.78, headR * 0.64, 1.8); ctx.fill(); }
  ctx.restore();

  // 前臂（伸向目标）：上臂 + 前臂 + 爪手
  v6Limb(shF.x, shF.y, elbF.x, elbF.y, wUp, skin, hiS);
  v6Limb(elbF.x, elbF.y, handF.x, handF.y, wFore, skin, hiS);
  // 爪（3 指）
  { const dx = handF.x - elbF.x, dy = handF.y - elbF.y; const L2 = Math.hypot(dx, dy) || 1; const ux = dx / L2, uy = dy / L2; const px = -uy, py = ux;
    ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.fillStyle = fc(isBrute || isSpecial ? '#d8d0c0' : st.skinD);
    for (let k2 = -1; k2 <= 1; k2++) { const cx0 = handF.x + ux * 2 + px * k2 * 3.6, cy0 = handF.y + uy * 2 + py * k2 * 3.6; const clawL = (isBrute || isSpecial ? 11 : 6.5);
      ctx.beginPath(); ctx.moveTo(cx0 + px * 2.2, cy0 + py * 2.2); ctx.lineTo(cx0 + ux * clawL + px * k2 * 2.4, cy0 + uy * clawL + py * k2 * 2.4); ctx.lineTo(cx0 - px * 2.2, cy0 - py * 2.2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(handF.x, handF.y, M.handR * st.thick + 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(handF.x, handF.y, M.handR * st.thick, 0, Math.PI * 2); ctx.fill(); }
  // 后臂的爪手（后臂 detail 简化）
  // 受击闪白
  if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 20, 44 * st.thick, tanL, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();

  // ---------- 头顶：名称 / 等级 / 血条（按危险等级颜色） ----------
  if (sx > -80 && sx < W + 80 && _se >= 0.55) {
    const nameY = topY - 14;
    { const calm = state === 'patrol' && !z.alerted; const nm = `${zd.name} Lv.${z.danger || 1}`; const tw = nm.length * 9 + 16;
      ctx.save(); if (calm) ctx.globalAlpha = 0.62;
      ctx.fillStyle = 'rgba(8,12,16,0.55)'; rr(sx - tw / 2, nameY - 15, tw, 17, 5); ctx.fill();
      text(nm, sx, nameY - 2, calm ? '#b8c4bc' : dcol, 12, 'center', 800); ctx.restore(); }
    // 血条（宽度随体型）
    const bw = Math.round(30 + zd.h * 14); const bh = 5;
    const hpf = clamp(z.hp / z.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(6,10,14,0.75)'; rr(sx - bw / 2 - 1.5, topY - 3.5, bw + 3, bh + 3, 3); ctx.fill();
    ctx.fillStyle = dcol; rr(sx - bw / 2, topY - 2, bw * hpf, bh, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(sx - bw / 2 + 1, topY - 1.5, Math.max(0, bw * hpf - 2), 1.5);
    if (z.armor && z.armor > 0.1 && (z.armorHp == null || z.armorHp > 0)) { ctx.fillStyle = 'rgba(150,200,230,0.85)'; ctx.fillRect(sx - bw / 2, topY + 4, bw * clamp(z.armorHp != null ? z.armorHp : 1, 0, 1), 2); }
    // 警觉状态图标（？ / ！）
    if (state === 'investigate' && z.alert > 0.25 && z.alert < 0.95) text('?', sx, nameY - 18, '#ffd24a', 15, 'center', 900);
    else if (state === 'chase' || state === 'attack' || state === 'charge') { if (Math.floor(gameT * 4) % 2 === 0 || state !== 'chase') text('!', sx, nameY - 18, '#ff5a4a', 17, 'center', 900); }
  }
}

// 丧尸尸体（v6）：按倒地方向躺平的分段骨架 + 血泊，残骸停留约 9 秒淡出
function drawZombieCorpse(z, sx) {
  const zd = ZOMBIES[z.type] || ZOMBIES.walker; const st = V6_ZSTYLE[z.type] || V6_ZSTYLE.walker;
  const dt = z.deadT || 0;
  const t = clamp(dt * 3.0, 0, 1); const ease = 1 - Math.pow(1 - t, 3);
  const fade = dt > 7.6 ? clamp((9 - dt) / 1.4, 0, 1) : 1;
  if (sx < -180 || sx > W + 180) return;
  const s = (zd.h * PPM / 125) * st.scale * 1.06;
  const dir = z.fallDir || 1;
  ctx.save(); ctx.globalAlpha = fade * 0.96;
  // 血泊（逐渐摊大）
  ctx.fillStyle = `rgba(84,14,14,${0.5 * ease})`; ctx.beginPath(); ctx.ellipse(sx + dir * 30 * ease, GY + 7, (22 + ease * 52) * st.wide, 6 + ease * 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(120,20,18,${0.4 * ease})`; ctx.beginPath(); ctx.ellipse(sx + dir * 10, GY + 5, (14 + ease * 30) * st.wide, 5 + ease * 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = fade * 0.97;
  ctx.translate(sx + dir * 26 * ease, GY - 12 * ease); ctx.scale(dir * s, s); ctx.rotate(-ease * Math.PI / 2 + (1 - ease) * 0.0);
  // 在“站立姿态”的局部坐标里画一具松弛的尸体（脚在原点）
  const M = V6_PM, OL = '#07090d';
  const skin = st.skin, skinD = st.skinD, top = st.top, topD = st.topD, pants = st.pants, pantsD = st.pantsD;
  const flopped = ease;
  v6Limb(2, -8, 14, -30, 11 * st.thick, pantsD, null, OL); v6Limb(14, -30, 26, -46, 9.5 * st.thick, pantsD, null, OL);
  v6Limb(-4, -8, -12 + flopped * 10, -28, 11 * st.thick, pants, null, OL); v6Limb(-12 + flopped * 10, -28, -4 + flopped * 16, -46, 9.5 * st.thick, pants, null, OL);
  // 躯干
  ctx.save(); ctx.translate(0, -14); ctx.rotate(0.3 * (1 - flopped));
  v6Poly([[-M.shW * st.wide, -28], [M.shW * st.wide, -28], [M.hipW * st.wide, 4], [-M.hipW * st.wide, 4]], top, OL, 3);
  ctx.fillStyle = topD; ctx.fillRect(-M.shW * st.wide * 0.7, -28, M.shW * 0.5, 32);
  ctx.fillStyle = 'rgba(130,22,20,0.75)'; ctx.beginPath(); ctx.ellipse(4, -10, 7, 4.5, 0.2, 0, Math.PI * 2); ctx.fill();
  // 头
  ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(4, -28 - M.headR, M.headR + 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(4, -28 - M.headR, M.headR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(8,10,12,0.8)'; ctx.beginPath(); ctx.ellipse(11, -28 - M.headR - 1, 4.5, 3.5, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#160c0c'; ctx.beginPath(); ctx.ellipse(12, -28 - M.headR + 8, 5, 4.5, 0.3, 0, Math.PI * 2); ctx.fill();
  // 手臂（摊开）
  v6Limb(M.shW * st.wide * 0.6, -20, M.shW * st.wide * 0.6 + 12, -4, 8.5 * st.thick, skin, null, OL); v6Limb(M.shW * st.wide * 0.6 + 12, -4, M.shW * st.wide * 0.6 + 26, -6, 7.5 * st.thick, skinD, null, OL);
  v6Limb(-M.shW * st.wide * 0.6, -20, -M.shW * st.wide * 0.6 - 10, -2, 8.5 * st.thick, skinD, null, OL); v6Limb(-M.shW * st.wide * 0.6 - 10, -2, -M.shW * st.wide * 0.6 - 22 + flopped * 8, -10, 7.5 * st.thick, skinD, null, OL);
  ctx.restore();
  ctx.restore();
}