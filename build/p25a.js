// =====================================================================================
//  v21 美术层 A（p25a）：暗黑废土写实漫画风 —— 新骨架比例 / 玩家 / 丧尸 / 尸体 / 倒地
//  只改「画法」：不触碰任何玩法数值、背包、装备、天赋、AI、任务与存档字段。
//  头身比 ≈ 1:6（旧 1:2.9），角色在画面中的占屏高度 ≈ 100px（旧 ≈ 145px，缩小约 31%）。
// =====================================================================================
//  v22：角色占屏高度 ≈ 131px（较 v21 的 100px 放大约 30%），头身比 ≈ 1:4.96（回调至 1:4.5~1:5 的成人暗黑漫画比例）
const V21B = {
  hipH: 58, thigh: 27.5, shin: 27.5, foot: 13, torso: 43, neck: 3.6,
  headH: 26.4, headW: 20, shW: 15.6, hipW: 7.9, upArm: 28.5, foreArm: 26.5, handR: 4.5
};
const V22_K = 1.30;   // 相对 v21 的整体比例系数（用于硬编码细节尺寸）
const V21_OL = '#05070a';

// ---- 工具：颜色混合 / 变暗 / 变灰 ----
function v21Hex2rgb(h) { if (h && h[0] === '#') h = h.slice(1); else return null; const n = parseInt(h, 16); if (isNaN(n)) return null; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function v21Mix(a, b, t) {
  const A = v21Hex2rgb(a), B = v21Hex2rgb(b); if (!A || !B) return a;
  return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
}
function v21Desat(col, k, tint) {   // k=饱和度保留系数，tint=注入的冷色
  const A = v21Hex2rgb(col); if (!A) return col;
  const g = A[0] * 0.30 + A[1] * 0.59 + A[2] * 0.11;
  const T = v21Hex2rgb(tint || '#3a4a5e') || [58, 74, 94];
  return 'rgb(' + Math.round(clamp(g + (A[0] - g) * k + (T[0] - g) * 0.10, 0, 255)) + ',' + Math.round(clamp(g + (A[1] - g) * k + (T[1] - g) * 0.10, 0, 255)) + ',' + Math.round(clamp(g + (A[2] - g) * k + (T[2] - g) * 0.10, 0, 255)) + ')';
}

// ---- 块面肢段：锥形多边形 + 粗粝深色描边 + 明暗两个块面（朝前/朝上为受光面） ----
function v21Seg(x1, y1, x2, y2, w1, w2, col, ol, lw) {
  ol = ol || V21_OL; lw = lw == null ? 2.6 : lw;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const q = [[x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x2 + nx * w2 / 2, y2 + ny * w2 / 2], [x2 - nx * w2 / 2, y2 - ny * w2 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2]];
  const quad = () => { ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.lineTo(q[3][0], q[3][1]); ctx.closePath(); };
  ctx.lineJoin = 'round';
  // 描边层
  ctx.fillStyle = ol; quad(); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = ol; ctx.stroke();
  ctx.beginPath(); ctx.arc(x1, y1, w1 / 2 + lw * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x2, y2, w2 / 2 + lw * 0.5, 0, Math.PI * 2); ctx.fill();
  // 本体
  ctx.fillStyle = col; quad(); ctx.fill();
  ctx.beginPath(); ctx.arc(x1, y1, w1 / 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x2, y2, w2 / 2, 0, Math.PI * 2); ctx.fill();
  // 受光面 = 朝上或朝前的一侧
  const lit = (ny < -0.02 || (Math.abs(ny) <= 0.02 && nx > 0)) ? 1 : -1;
  const hx = nx * lit, hy = ny * lit;
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.beginPath(); ctx.moveTo(x1 + hx * w1 * 0.50, y1 + hy * w1 * 0.50); ctx.lineTo(x2 + hx * w2 * 0.50, y2 + hy * w2 * 0.50); ctx.lineTo(x2 + hx * w2 * 0.16, y2 + hy * w2 * 0.16); ctx.lineTo(x1 + hx * w1 * 0.16, y1 + hy * w1 * 0.16); ctx.closePath(); ctx.fill();
  // 背光面
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.moveTo(x1 - hx * w1 * 0.50, y1 - hy * w1 * 0.50); ctx.lineTo(x2 - hx * w2 * 0.50, y2 - hy * w2 * 0.50); ctx.lineTo(x2 - hx * w2 * 0.14, y2 - hy * w2 * 0.14); ctx.lineTo(x1 - hx * w1 * 0.14, y1 - hy * w1 * 0.14); ctx.closePath(); ctx.fill();
  // 关节分段线（肘/膝：在肢段中段压一道深色折痕，强调分段）
  if (L > 18) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, mw = (w1 + w2) * 0.25;
    ctx.strokeStyle = 'rgba(0,0,0,0.40)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(mx + hx * mw, my + hy * mw); ctx.lineTo(mx - hx * mw, my - hy * mw); ctx.stroke();
  }
}
// 多边形填充 + 描边
function v21Poly(pts, fill, ol, lw) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (ol) { ctx.strokeStyle = ol; ctx.lineWidth = lw || 2.6; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function v21Path(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }

// ---- 阵营配色（降饱和：冷灰蓝 / 锈褐 / 脏绿 / 暗红） ----
function v21PlayerColors() {
  const g = S.gear;
  const torsoDef = g.torso ? g.torso.def : 'jacket', legDef = g.legs ? g.legs.def : 'jeans';
  let top = ({ jacket: '#4a4f4a', leather: '#5a4434', kevlar: '#2c3a42', riot_vest: '#242c32', scrapplate: '#5c584c' })[torsoDef] || '#4a4f4a';
  let pants = ({ jeans: '#2c3b4c', workpants: '#42403a', riot_legs: '#22272c' })[legDef] || '#2c3b4c';
  top = v21Desat(top, 0.72); pants = v21Desat(pants, 0.72);
  const cls = (typeof CLASSES !== 'undefined' && CLASSES.find(c => c.id === S.cls)) || null;
  return {
    top, topD: v6Shade(top, 0.66), pants, pantsD: v6Shade(pants, 0.64), shoe: '#15181c', shoeD: '#0d0f12',
    skin: '#b9987e', skinD: '#866a58', hair: '#1d1a19', ol: V21_OL,
    scarf: cls ? v21Desat(cls.col, 0.5) : '#8a7a4a', torsoDef, legDef
  };
}
// 赤手 / 手套
function v21DrawHand(x, y, r, col, ol) {
  ctx.fillStyle = ol || V21_OL; ctx.beginPath(); ctx.arc(x, y, r + 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.arc(x - r * 0.2, y + r * 0.3, r * 0.6, 0, Math.PI * 2); ctx.fill();
}
// 爪手（丧尸）：三指骨爪
function v21DrawClaw(hand, elb, col, colD, r, big) {
  const dx = hand.x - elb.x, dy = hand.y - elb.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, px = -uy, py = ux;
  v21DrawHand(hand.x, hand.y, r, col);
  ctx.strokeStyle = V21_OL; ctx.lineWidth = 2.0; ctx.lineCap = 'round'; ctx.fillStyle = colD;
  const clawL = big ? 8.5 : 6.2;
  for (let k = -1; k <= 1; k++) {
    const bx = hand.x + ux * r * 0.5 + px * k * r * 0.62, by = hand.y + uy * r * 0.5 + py * k * r * 0.62;
    const tx = bx + ux * clawL + px * k * 1.8, ty = by + uy * clawL + py * k * 1.8 + 1.2;
    ctx.strokeStyle = V21_OL; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = big ? '#cfc6b0' : v6Shade(colD, 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

// =====================================================================================
//  玩家头部：硬朗下颌 / 阴影眼窝 / 疲惫沧桑；护具帽子按新头型重画
// =====================================================================================
function v21HeadPlayer(hx, hy, ang, C, opt) {
  opt = opt || {};
  const w = V21B.headW, h = V21B.headH, OL = C.ol || V21_OL;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  // 颈（在头后，带阴影）
  ctx.fillStyle = C.skinD; ctx.fillRect(-w * 0.20, h * 0.30, w * 0.40, h * 0.34);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-w * 0.20, h * 0.30, w * 0.18, h * 0.34);
  const headPath = () => {
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * 0.04);
    ctx.quadraticCurveTo(-w * 0.52, -h * 0.46, -w * 0.06, -h * 0.52);
    ctx.quadraticCurveTo(w * 0.32, -h * 0.52, w * 0.42, -h * 0.20);
    ctx.lineTo(w * 0.50, -h * 0.04);
    ctx.lineTo(w * 0.38, h * 0.08);
    ctx.lineTo(w * 0.62, h * 0.22);
    ctx.lineTo(w * 0.42, h * 0.28);
    ctx.lineTo(w * 0.45, h * 0.38);
    ctx.lineTo(w * 0.30, h * 0.43);
    ctx.lineTo(w * 0.34, h * 0.54);
    ctx.lineTo(w * 0.08, h * 0.56);
    ctx.lineTo(-w * 0.26, h * 0.42);
    ctx.lineTo(-w * 0.44, h * 0.16);
    ctx.closePath();
  };
  ctx.lineJoin = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 3.0; headPath(); ctx.stroke();
  ctx.fillStyle = C.skin; headPath(); ctx.fill();
  ctx.save(); headPath(); ctx.clip();
  // 后脑暗面
  ctx.fillStyle = C.skinD; ctx.beginPath(); ctx.moveTo(-w * 0.62, -h * 0.6); ctx.lineTo(-w * 0.08, -h * 0.6); ctx.lineTo(w * 0.00, h * 0.05); ctx.lineTo(-w * 0.16, h * 0.62); ctx.lineTo(-w * 0.62, h * 0.62); ctx.closePath(); ctx.fill();
  // 下颌胡茬阴影
  ctx.fillStyle = 'rgba(24,18,14,0.34)'; ctx.beginPath(); ctx.moveTo(w * 0.04, h * 0.20); ctx.lineTo(w * 0.66, h * 0.16); ctx.lineTo(w * 0.66, h * 0.64); ctx.lineTo(-w * 0.12, h * 0.64); ctx.closePath(); ctx.fill();
  // 颧骨下凹陷
  ctx.fillStyle = 'rgba(26,18,14,0.30)'; ctx.beginPath(); ctx.ellipse(w * 0.16, h * 0.15, w * 0.16, h * 0.06, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 眼窝阴影
  ctx.fillStyle = 'rgba(14,11,10,0.86)'; ctx.beginPath(); ctx.ellipse(w * 0.24, -h * 0.05, w * 0.155, h * 0.075, 0.14, 0, Math.PI * 2); ctx.fill();
  // 眼（小、疲惫）
  ctx.fillStyle = '#d9d2c0'; ctx.beginPath(); ctx.ellipse(w * 0.27, -h * 0.04, w * 0.075, h * 0.036, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(w * 0.315, -h * 0.04, w * 0.036, 0, Math.PI * 2); ctx.fill();
  // 眉骨压眼（皱眉）
  ctx.strokeStyle = C.hair || '#1c1917'; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(w * 0.06, -h * 0.155 + (opt.frown || 0) * 0.02); ctx.lineTo(w * 0.43, -h * 0.105); ctx.stroke();
  // 眼袋纹
  ctx.strokeStyle = 'rgba(20,14,12,0.62)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.015); ctx.lineTo(w * 0.32, h * 0.005); ctx.stroke();
  // 鼻翼 / 法令纹
  ctx.strokeStyle = 'rgba(28,18,14,0.6)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(w * 0.33, h * 0.14); ctx.lineTo(w * 0.30, h * 0.32); ctx.stroke();
  // 嘴（紧抿、带疲惫）
  ctx.strokeStyle = '#33201b'; ctx.lineWidth = 2.0; ctx.beginPath(); ctx.moveTo(w * 0.18, h * 0.335 + (opt.frown || 0) * 0.025); ctx.lineTo(w * 0.41, h * 0.33); ctx.stroke();
  // 耳
  ctx.fillStyle = C.skinD; ctx.beginPath(); ctx.ellipse(-w * 0.14, h * 0.03, w * 0.075, h * 0.10, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  // 疤痕（沧桑）
  ctx.strokeStyle = 'rgba(110,72,62,0.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(w * 0.08, -h * 0.27); ctx.lineTo(w * 0.20, h * 0.02); ctx.stroke();
  // ---- 头发 / 护具 ----
  const hd = opt.headDef;
  if (hd === 'helmet') {
    ctx.fillStyle = '#2a3138'; ctx.beginPath(); ctx.moveTo(-w * 0.56, h * 0.02); ctx.quadraticCurveTo(-w * 0.62, -h * 0.62, w * 0.06, -h * 0.64); ctx.quadraticCurveTo(w * 0.58, -h * 0.58, w * 0.56, -h * 0.12); ctx.lineTo(w * 0.30, -h * 0.14); ctx.lineTo(-w * 0.30, -h * 0.06); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#1a2026'; ctx.fillRect(w * 0.16, -h * 0.30, w * 0.46, h * 0.12);
    ctx.fillStyle = 'rgba(140,190,230,0.28)'; ctx.fillRect(w * 0.22, -h * 0.28, w * 0.26, h * 0.05);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.ellipse(-w * 0.16, -h * 0.46, w * 0.24, h * 0.07, -0.2, 0, Math.PI * 2); ctx.fill();
  } else if (hd === 'hardhat') {
    ctx.fillStyle = '#a8842e'; ctx.beginPath(); ctx.moveTo(-w * 0.60, -h * 0.10); ctx.quadraticCurveTo(-w * 0.62, -h * 0.66, w * 0.02, -h * 0.68); ctx.quadraticCurveTo(w * 0.52, -h * 0.66, w * 0.60, -h * 0.18); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#8a6a22'; rr(-w * 0.66, -h * 0.22, w * 1.46, h * 0.12, 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.ellipse(-w * 0.1, -h * 0.50, w * 0.28, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hd === 'cap') {
    ctx.fillStyle = '#33465a'; ctx.beginPath(); ctx.moveTo(-w * 0.54, -h * 0.08); ctx.quadraticCurveTo(-w * 0.56, -h * 0.60, w * 0.04, -h * 0.62); ctx.quadraticCurveTo(w * 0.48, -h * 0.58, w * 0.52, -h * 0.22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#243342'; ctx.beginPath(); ctx.moveTo(w * 0.30, -h * 0.24); ctx.lineTo(w * 0.94, -h * 0.20); ctx.lineTo(w * 0.66, -h * 0.08); ctx.lineTo(w * 0.34, -h * 0.12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
  } else if (hd === 'mask') {
    ctx.fillStyle = '#343a40'; ctx.beginPath(); ctx.moveTo(w * 0.02, h * 0.10); ctx.lineTo(w * 0.66, h * 0.06); ctx.lineTo(w * 0.50, h * 0.46); ctx.lineTo(w * 0.10, h * 0.44); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1a1e22'; ctx.fillRect(w * 0.16, h * 0.24, w * 0.34, 2.5);
    ctx.fillStyle = '#1d1a19'; ctx.beginPath(); ctx.moveTo(-w * 0.48, -h * 0.10); ctx.quadraticCurveTo(-w * 0.50, -h * 0.52, w * 0.02, -h * 0.54); ctx.quadraticCurveTo(w * 0.44, -h * 0.52, w * 0.46, -h * 0.22); ctx.closePath(); ctx.fill();
  } else {
    // 短乱发：贴颅顶，鬓角与后颈发际线分明
    ctx.fillStyle = C.hair || '#1d1a19';
    ctx.beginPath();
    ctx.moveTo(-w * 0.50, h * 0.02);
    ctx.quadraticCurveTo(-w * 0.64, -h * 0.56, -w * 0.02, -h * 0.56);
    ctx.quadraticCurveTo(w * 0.40, -h * 0.56, w * 0.48, -h * 0.26);
    ctx.lineTo(w * 0.30, -h * 0.30); ctx.lineTo(w * 0.22, -h * 0.20); ctx.lineTo(w * 0.10, -h * 0.28);
    ctx.lineTo(-w * 0.04, -h * 0.16); ctx.lineTo(-w * 0.20, -h * 0.24); ctx.lineTo(-w * 0.22, h * 0.04);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
    // 后颈发茬
    ctx.fillStyle = 'rgba(20,18,18,0.75)'; ctx.beginPath(); ctx.moveTo(-w * 0.48, h * 0.00); ctx.lineTo(-w * 0.34, h * 0.38); ctx.lineTo(-w * 0.24, h * 0.30); ctx.lineTo(-w * 0.30, -h * 0.04); ctx.closePath(); ctx.fill();
  }
  if (opt.sweat) { ctx.fillStyle = 'rgba(170,215,240,0.8)'; ctx.beginPath(); ctx.ellipse(w * 0.44, -h * 0.34 - Math.sin(gameT * 5) * 1.5, 1.8, 2.8, 0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// =====================================================================================
//  玩家（v21）：新比例 + 旧 v7 全套姿态接口（行走/冲刺/蹲伏/跳跃/多方向近战/枪械/换弹/受击/使用物品/死亡）
// =====================================================================================
function v21DrawPlayer() {
  const sx = P.x * PPM - camX, feetY = GY - (P.y || 0) * PPM;
  const facing = (typeof v9SafeFacing === 'function' && v9SafeFacing()) || playerFacing();
  const inSafe = S.sceneId === 'safehouse';
  const aimAng = P.aim == null ? 0 : P.aim;
  const M = V21B, OL = V21_OL;
  const shR = Math.max(13, 36 - (P.y || 0) * 18);
  ctx.fillStyle = `rgba(2,4,7,${clamp(0.50 - (P.y || 0) * 0.12, 0.16, 0.50)})`; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR * 0.55, 5.2, 0, 0, Math.PI * 2); ctx.fill();

  const C = v21PlayerColors();
  const id = S.weaponId || 'fists', w = WEAPONS[id] || WEAPONS.fists, isGun = w.kind === 'gun';
  const flash = (P.hurtStun > 0 || (hurtFlash || 0) > 0.34);
  const fc = (c) => flash ? '#f0e2dc' : c;

  ctx.save();
  ctx.translate(sx, feetY);
  if (P.invuln > 0 && !P.dead && Math.floor(gameT * 30) % 2 === 0) ctx.globalAlpha = 0.62;

  // ---- 死亡倒地（新比例，侧卧/仰卧） ----
  if (P.dead) {
    ctx.fillStyle = 'rgba(80,14,14,0.55)'; ctx.beginPath(); ctx.ellipse(0, 2, 70, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(facing > 0 ? -57 : 57, -10); ctx.rotate(facing > 0 ? -Math.PI / 2 : Math.PI / 2); ctx.scale(facing, 1);
    const cols = [fc(C.pants), fc(C.pantsD), fc(C.top), fc(C.topD)];
    v21Seg(-2.6, -2.6, 7.8, -28.6, 12.3, 10.4, cols[0], OL, 2.8); v21Seg(7.8, -28.6, 2.6, -57, 10.4, 8.4, cols[0], OL, 2.8);
    v21Seg(10.4, -2.6, 18.2, -26, 12.3, 10.4, cols[1], OL, 2.8); v21Seg(18.2, -26, 13, -54.4, 10.4, 8.4, cols[1], OL, 2.8);
    v21Poly([[-10.4, -57], [19.5, -57], [13, -98.6], [-11.7, -98.6]], cols[2], OL, 3.0);
    v21Seg(-10.4, -91, 10.4, -75.4, 8.4, 7.2, cols[2], OL, 2.6); v21Seg(15.6, -91, 28.6, -72.8, 8.4, 7.2, cols[3], OL, 2.6);
    v21Seg(-5.2, -98.6, -6.5, -112, 7.0, 6.5, cols[3], OL, 2.6);
    v21HeadPlayer(-5.2, -124, -0.3, { skin: fc(C.skin), skinD: fc(C.skinD), hair: C.hair, ol: OL }, {});
    ctx.restore(); ctx.restore();
    return;
  }

  ctx.scale(facing, 1);
  ctx.lineJoin = 'round';

  const moving = Math.abs(P.speedX || 0) > 0.15 && P.onGround !== false;
  const air = P.onGround === false;
  const sprint = !!P.sprint && moving;
  const crouch = !!P.crouch;
  const ph = (P.walkT || 0) * 4.5;
  const br = Math.sin(gameT * 2.2) * 0.9;

  // ---------- 姿态参数 ----------
  let hipH = M.hipH, lean = 0.05, A = 0, armA = 0.32;
  const atkMelee = !!(P.attackAnim > 0 && !isGun && P.swing);
  let swU = 0, swE = 0, twistLean = 0, lungeX = 0, stepF = 0, stepB = 0;
  if (atkMelee) {
    const sp0 = P.swing; swU = clamp(1 - P.attackAnim / (P.attackDur || sp0.dur || 0.26), 0, 1); swE = v7Ease(swU);
    const d0 = sp0.dir, amp = sp0.heavy ? 1.5 : 1, bell = Math.sin(clamp(swU * 1.12, 0, 1) * Math.PI);
    twistLean = (d0 === 'down' || d0 === 'heavy' ? 0.20 : d0 === 'back' ? -0.26 : d0 === 'up' ? -0.13 : 0.13) * bell * amp;
    lungeX = (d0 === 'back' ? -6.5 : 6.0) * bell * amp * (sp0.heavy ? 1.2 : 1);
    stepF = (d0 === 'back' ? -8 : 9) * bell * amp; stepB = (d0 === 'back' ? 6 : -5) * bell * amp;
  }
  if (crouch) { hipH = M.hipH - 15; lean = 0.34; A = moving ? 0.4 : 0; armA = 0.22; }
  else if (sprint) { A = 0.82; lean = 0.26; armA = 0.85; }
  else if (moving) { A = 0.52; lean = 0.10; armA = 0.45; }
  // v21：受击方向性后仰/扭身
  const hdT = (P.v21HurtT || 0), hdD = (P.v21HurtDir || 0);
  if (P.hurtStun > 0) lean = -0.26 + (P.hurtStun / 0.32) * -0.1;
  let hitRot = 0; if (hdT > 0) { const k = clamp(hdT / 0.32, 0, 1); hitRot = hdD * 0.34 * k; lean += hdD * 0.22 * k; }
  if (P.pushAnim > 0) lean += 0.16;
  if (P.reloading) lean += 0.05;
  lean += twistLean;

  // ---------- 腿 ----------
  let legF, legB;
  if (air) { legF = { a: 0.72, b: 1.15 }; legB = { a: -0.3, b: 0.5 }; hipH += 1; }
  else if (crouch) { legF = { a: 0.92 + Math.sin(ph) * A * 0.6, b: 1.3 }; legB = { a: 0.2 + Math.sin(ph + Math.PI) * A * 0.6, b: 1.25 }; }
  else if (moving) {
    legF = { a: Math.sin(ph) * A, b: 0.1 + Math.max(0, -Math.sin(ph - 0.5)) * 1.1 * (A / 0.52) * 0.8 };
    legB = { a: Math.sin(ph + Math.PI) * A, b: 0.1 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 1.1 * (A / 0.52) * 0.8 };
  } else { legF = { a: 0.08, b: 0.08 }; legB = { a: -0.08, b: 0.08 }; }
  const bobY = moving ? -Math.abs(Math.sin(ph)) * 2.0 * (sprint ? 1.3 : 1) : br * 0.4;
  let hipX = lungeX, hipY = -hipH + bobY;
  const LF = v6LegPts(hipX + 2.2 + stepF, hipY, legF.a + (atkMelee ? stepF * 0.012 : 0), legF.b, M.thigh, M.shin, M.foot);
  const LB = v6LegPts(hipX - 2.2 + stepB, hipY, legB.a + (atkMelee ? stepB * 0.012 : 0), legB.b, M.thigh, M.shin, M.foot);
  const lowest = Math.max(LF.ay, LB.ay); const over = lowest + 3; if (over > 0 && !air) { hipY += -over + 0.01; }

  // ---------- 躯干 ----------
  const chestX = hipX + Math.sin(lean) * M.torso, chestY = hipY - Math.cos(lean) * M.torso;
  const perpX = Math.cos(lean), perpY = Math.sin(lean);
  const shF = { x: chestX + perpX * (4.7 + (atkMelee ? Math.abs(twistLean) * 24 : 0)), y: chestY + perpY * 4.7 - 1.8 };
  const shB = { x: chestX - perpX * 6.8, y: chestY - perpY * 6.8 - 1.8 };
  const headAng = lean * 0.55 + (P.hurtStun > 0 ? -0.22 : 0) + (crouch ? -0.1 : 0) + Math.sin(gameT * 2.2) * 0.012 + hitRot * 0.5;
  const hcx = chestX + Math.sin(lean + (P.hurtStun > 0 ? -0.26 : 0)) * (M.neck + M.headH * 0.48);
  const hcy = chestY - Math.cos(lean + (P.hurtStun > 0 ? -0.26 : 0)) * (M.neck + M.headH * 0.48) - (air ? 1 : 0);

  // ---------- 手臂目标（沿用 v7/v9 输入） ----------
  const armLen = M.upArm + M.foreArm;
  const aimL = facing > 0 ? aimAng : Math.PI - aimAng;
  const clampAim = () => { let a = aimL; if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return clamp(a, -1.35, 1.35); };
  let handF = { x: shF.x + 4, y: shF.y + armLen * 0.9 }, handB = { x: shB.x + 2, y: shB.y + armLen * 0.92 };
  let weaponAng = null, showWeapon = true, backSupport = false; let safeStow = false;
  const attacking = P.attackAnim > 0;

  if (P.useT > 0 && P.useItem) {
    handB = { x: hcx + 8, y: hcy + M.headH * 0.45 }; showWeapon = false; weaponAng = null;
    handF = { x: shF.x + 7, y: shF.y + armLen * 0.8 };
  } else if (P.pushAnim > 0) {
    const a = clampAim(); const dx = Math.cos(a), dy = Math.sin(a);
    handF = { x: shF.x + dx * armLen * 0.92, y: shF.y + dy * armLen * 0.92 - 3 };
    handB = { x: shB.x + dx * armLen * 0.86, y: shB.y + dy * armLen * 0.86 - 3 };
    showWeapon = false;
  } else if (!isGun) {
    const sp = P.swing || v7SwingParams(id, 0, 'front', false);
    const safeIdle = inSafe && P.attackAnim <= 0;
    let sw = clamp(clampAim() * 0.72, -0.66, 0.66);
    if (P.attackAnim <= 0) {
      // v22：非攻击待机 —— 武器斜握于身侧（-0.62rad 上挑），随呼吸/步伐轻微摆动，不再笔直举着
      sw = 0.78 + Math.sin(gameT * 1.9) * 0.05 + (moving ? Math.sin(ph) * 0.16 : 0) + br * 0.008;
      sw = clamp(lerp(sw, clamp(clampAim() * 0.5, -0.6, 0.6) + 0.55, 0.30), 0.2, 1.25);
    }
    if (P.attackAnim > 0) { sw = lerp(sp.a0, sp.a1, swE); if (swU > 0.88) sw = lerp(sw, sp.a1 * 0.88, (swU - 0.88) / 0.12); }
    const isBlade = wtypeOf(id) === 'blade';
    let reach = armLen * (P.attackAnim > 0 ? (isBlade ? 0.88 : 0.82) * (1 + 0.16 * swE) : (isBlade ? 0.68 : 0.62));
    const shx = shF.x + (P.attackAnim > 0 ? Math.cos(sw) * 4.4 * swE : 0), shy = shF.y + (P.attackAnim > 0 ? Math.sin(sw) * 3.2 * swE : 0);
    handF = { x: shx + Math.cos(sw) * reach, y: shy + Math.sin(sw) * reach };
    handB = { x: shB.x + Math.sin(-armA * 0.6 + 0.15) * armLen * 0.9, y: shB.y + Math.cos(-armA * 0.6 + 0.15) * armLen * 0.9 };
    if (P.attackAnim > 0 || !crouch) {
      const swB = P.attackAnim > 0 ? lerp(sp.a0, sp.a1, clamp(swE - 0.2, 0, 1)) * 0.72 : sw - 0.35;
      handB = { x: shB.x + Math.cos(swB) * armLen * 0.62 + 4, y: shB.y + Math.sin(swB) * armLen * 0.62 + 10 }; backSupport = true;
    }
    weaponAng = sw;
    if (id === 'fists') weaponAng = null;
    if (safeIdle) {
      // v22：安全屋非战斗待机 —— 双臂自然垂放，武器收在背后（打包/背带），不再举武器站在书桌前
      showWeapon = false; weaponAng = null; safeStow = true;
      handF = { x: shF.x + 3.4 + br * 0.2, y: shF.y + armLen * 0.90 };
      handB = { x: shB.x + 2.2, y: shB.y + armLen * 0.93 };
      backSupport = false;
    }
    if (P.attackAnim > 0 && id !== 'fists') {
      if (!P.trail) P.trail = [];
      if (V7_TRAIL_SAMPLES._owner !== P.trail) { V7_TRAIL_SAMPLES.length = 0; V7_TRAIL_SAMPLES._owner = P.trail; }
      const tipLen = (sp.tip || 60) * 0.76 * (P.attackHeavy ? 1.12 : 1) * (1 + 0.1 * swE);
      const dirx = Math.cos(sw), diry = Math.sin(sw);
      const hlx = handF.x - dirx * 8, hly = handF.y - diry * 8;
      const tlx = handF.x + dirx * tipLen, tly = handF.y + diry * tipLen;
      const last = V7_TRAIL_SAMPLES[V7_TRAIL_SAMPLES.length - 1];
      if (!last || last.t !== gameT) {
        V7_TRAIL_SAMPLES.push({
          id, t: gameT, heavy: !!P.attackHeavy, thin: sp.thin || 0.3, kind: sp.kind, col: sp.col, dir: sp.dir, step: sp.step,
          hxw: P.x + hlx * facing / PPM, hyw: P.y - hly / PPM, txw: P.x + tlx * facing / PPM, tyw: P.y - tly / PPM
        });
        if (V7_TRAIL_SAMPLES.length > 40) V7_TRAIL_SAMPLES.shift();
      }
    }
  } else {
    let th = clampAim() + Math.sin(gameT * 1.6) * 0.012;
    if (P.reloading) { const p = 1 - P.reloadT / P.reloadTotal; th = lerp(th, 0.95, 0.85) + Math.sin(p * Math.PI * 2) * 0.04; }
    const safeGun = inSafe && !attacking && !P.reloading;
    if (safeGun) th = 1.08 + Math.sin(gameT * 1.8) * 0.02;   // 安全屋：枪口下压垂放
    let reach = armLen * (w.kind === 'pistol' || w.kind === 'revolver' ? 0.72 : w.kind === 'smg' ? 0.74 : 0.65);
    if (safeGun) reach = armLen * 0.86;
    let kick = 0; if (attacking && isGun) kick = clamp(P.attackAnim / 0.14, 0, 1);
    if (kick > 0) { th -= 0.07 * kick; reach -= 4.6 * kick; }
    const gx = shF.x + Math.cos(th) * reach, gy = shF.y + Math.sin(th) * reach;
    handF = { x: gx, y: gy }; weaponAng = th;
    const px = -Math.sin(th), py = Math.cos(th);
    if (w.kind === 'pistol' || w.kind === 'revolver') handB = { x: gx - Math.cos(th) * 7 + px * 4.5, y: gy - Math.sin(th) * 7 + py * 4.5 };
    else handB = { x: gx - Math.cos(th) * 17 + px * 2, y: gy - Math.sin(th) * 17 + py * 2 };
    if (P.reloading) { const p = 1 - P.reloadT / P.reloadTotal; const cyc = Math.sin(p * Math.PI * 2); handB = { x: gx - Math.cos(th) * 5 + px * (7 + Math.abs(cyc) * 10), y: gy - Math.sin(th) * 5 + py * (7 + Math.abs(cyc) * 10) + 6 }; }
    backSupport = true;
    if (P.reloading || (inSafe && !attacking)) backSupport = !!P.reloading;
  }
  const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
  const elbB = backSupport ? v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm)
    : { x: shB.x + Math.sin(-armA * 0.62 + 0.05) * M.upArm, y: shB.y + Math.cos(-armA * 0.62 + 0.05) * M.upArm };
  if (!backSupport) { const a2 = -armA * 0.62 + 0.05 + 0.32; handB = { x: elbB.x + Math.sin(a2) * M.foreArm, y: elbB.y + Math.cos(a2) * M.foreArm }; }

  // =============== 绘制 ===============
  const wUp = 10.8, wFore = 9.4, wThigh = 13.2, wShin = 11.2;
  const armTopF = fc(C.top), armTopB = fc(C.topD), legFc = fc(C.pants), legBc = fc(C.pantsD);

  // 1) 后臂（远侧、压暗）
  v21Seg(shB.x, shB.y, elbB.x, elbB.y, wUp, wUp * 0.9, fc(C.topD), OL, 2.4);
  v21Seg(elbB.x, elbB.y, handB.x, handB.y, wFore, wFore * 0.86, fc(v6Shade(C.topD, 0.9)), OL, 2.4);
  v21DrawHand(handB.x, handB.y, M.handR, fc(C.skinD), OL);

  // 2) 后腿
  v21Seg(hipX - 2.2 + stepB, hipY, LB.kx, LB.ky, wThigh, wShin + 0.6, legBc, OL, 2.6);
  v21Seg(LB.kx, LB.ky, LB.ax, LB.ay, wShin, wShin * 0.82, legBc, OL, 2.6);
  { const c = Math.cos(LB.fa), s2 = Math.sin(LB.fa); v21Seg(LB.ax - c * 4, LB.ay - s2 * 4 + 2.8, LB.ax + c * 12.5, LB.ay + s2 * 12.5 + 2.8, wShin * 0.86, wShin * 0.62, fc(C.shoeD || '#0f1215'), OL, 2.6); }

  // 3) 磨损背包（帆布 + 补丁 + 侧袋 + 绑带）
  if (S.gear.backpack) {
    const bp = S.gear.backpack.def; const bpCol = ({ satchel: '#5a5142', schoolbag: '#34495a', hiking: '#5c4438', milpack: '#3b4236' })[bp] || '#5a5142';
    const bpRot = lean * 0.8 + (atkMelee ? -twistLean * 0.9 : 0) + (moving ? Math.sin(ph * 2) * 0.05 : 0);
    ctx.save(); ctx.translate(chestX - 5.2 - (atkMelee ? lungeX * 0.35 : 0), chestY + 9.1 + (atkMelee ? Math.abs(twistLean) * 4 : 0)); ctx.rotate(bpRot);
    v21Poly([[-19.5, -17], [-4, -19.5], [0, 15.6], [-15.6, 18.2]], fc(bpCol), OL, 2.8);
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(-17, -2.6, 14.3, 3.9);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(-18.5, -15.5, 4.5, 26);
    ctx.fillStyle = fc(v6Shade(bpCol, 0.72)); rr(-24.7, 0, 9.1, 16.9, 2.6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    // 补丁 / 磨损
    ctx.fillStyle = 'rgba(180,170,150,0.20)'; ctx.fillRect(-14.3, -14.3, 7.8, 6.5);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-13, 6.5, 9.1, 2.6);
    ctx.strokeStyle = 'rgba(180,160,120,0.5)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-18.2, -11.7); ctx.lineTo(-2.6, -14.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-1.5, -16); ctx.lineTo(-3, 14); ctx.stroke();
    for (let i = 0; i < (S.packExt || 0); i++) { ctx.fillStyle = fc('#463e30'); rr(-27.3 - (i % 2) * 5.2, -10.4 + i * 11.7, 7.8, 10.4, 2.6); ctx.fill(); }
    ctx.restore();
  }
  // v22：安全屋待机时武器收在背后（斜背在背包上，不再举在手里）
  if (safeStow && id !== 'fists') {
    ctx.save(); ctx.translate(chestX - 14, chestY + 30); ctx.rotate(-1.2); ctx.scale(0.70, 0.70);
    ctx.globalAlpha *= 0.92; ctx.translate(-4, 0); drawWeaponShape(id, 0);
    ctx.restore();
  }

  // 4) 躯干：旧夹克（宽肩、收腰、下摆、拉链、口袋、磨损）
  const sw = M.shW, hw = M.hipW;
  const torsoPts = [[hipX - hw, hipY + 2], [hipX + hw, hipY + 2], [chestX + sw * 0.9, chestY + 4], [chestX + sw, chestY - 0.5], [chestX + sw * 0.82, chestY - 4.2], [chestX - sw * 0.9, chestY - 4.2], [chestX - sw * 1.04, chestY], [chestX - sw * 0.92, chestY + 5]];
  v21Poly(torsoPts, fc(C.top), OL, 3.0);
  ctx.save(); v21Path(torsoPts); ctx.clip();
  // 背光面
  ctx.fillStyle = fc(C.topD); ctx.beginPath(); ctx.moveTo(chestX - sw * 1.4, chestY - 8); ctx.lineTo(chestX - sw * 0.18, chestY - 8); ctx.lineTo(hipX - hw * 0.05, hipY + 6); ctx.lineTo(hipX - hw * 1.5, hipY + 6); ctx.closePath(); ctx.fill();
  // 胸前受光块
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.1, chestY - 4); ctx.lineTo(chestX + sw * 0.86, chestY - 3); ctx.lineTo(hipX + hw * 0.8, hipY - 2); ctx.lineTo(hipX + hw * 0.1, hipY - 4); ctx.closePath(); ctx.fill();
  // 夹克开襟线 + 拉链
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.42, chestY - 3); ctx.lineTo(hipX + hw * 0.30, hipY + 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,160,140,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(chestX + sw * 0.42 + 1.4, chestY - 3); ctx.lineTo(hipX + hw * 0.30 + 1.4, hipY + 1); ctx.stroke(); ctx.setLineDash([]);
  // 下摆 / 口袋 / 破洞
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hipX - hw - 2.5, hipY - 4, hw * 2.3, 6.4);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(hipX - 8.4, hipY + 6.5, 7.2, 5.8, 1.3); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.40)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hipX - 8.4, hipY + 8.4); ctx.lineTo(hipX - 1.2, hipY + 8.4); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(chestX - sw * 0.5, chestY + 16.9, 2.8, 2.0, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.ellipse(chestX + sw * 0.55, chestY + 20, 5.2, 3.6, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 腰带 + 扣
  ctx.fillStyle = fc('#221c16'); ctx.fillRect(hipX - hw - 2, hipY - 5.8, hw * 2 + 4, 5.5);
  ctx.fillStyle = fc('#9a8a58'); ctx.fillRect(hipX + 1.8, hipY - 5.8, 4.4, 5.5);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(hipX + 3.2, hipY - 5.8, 1.6, 5.5);
  // 衣领 + 破旧围巾（职业色，压暗）
  ctx.save(); ctx.translate(chestX, chestY + 0.5); ctx.rotate(lean);
  ctx.fillStyle = fc(C.scarf); rr(-10.4, -5.5, 22, 7.3, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; rr(-10.4, -5.5, 22, 7.3, 3); ctx.stroke();
  const swv = Math.sin(gameT * 7) * 2.6 + (sprint ? 6 : 0);
  ctx.fillStyle = fc(C.scarf); ctx.beginPath(); ctx.moveTo(-7.8, -3.1); ctx.quadraticCurveTo(-19.5 - (sprint ? 9 : 0), 1.3 + swv, -26 - (sprint ? 11.7 : 0), 10.4 + swv); ctx.quadraticCurveTo(-17, 5.2 + swv, -7.8, 1.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
  // 躯干护具（凯夫拉 / 防暴 / 废铁板）
  if (C.torsoDef === 'kevlar' || C.torsoDef === 'riot_vest' || C.torsoDef === 'scrapplate') {
    ctx.save(); ctx.translate(chestX + 0.8, chestY + 4); ctx.rotate(lean);
    const ac = C.torsoDef === 'riot_vest' ? '#333c44' : C.torsoDef === 'scrapplate' ? '#6b6656' : '#33454f';
    v21Poly([[-10.4, -5.2], [10.4, -5.2], [13.6, 3.9], [12.3, 20.8], [-8.4, 20.8], [-12.3, 5.2]], fc(ac), OL, 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-7.8, -2.6, 15.6, 3.9);
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(2.6, -2.6, 7.8, 20.8);
    if (C.torsoDef === 'scrapplate') { ctx.fillStyle = '#4a463a'; for (let k = 0; k < 3; k++) { ctx.fillRect(-7.8 + (k % 2) * 11.7, 1.3 + k * 6.5, 2.9, 2.9); } }
    if (C.torsoDef === 'riot_vest') { ctx.fillStyle = '#1e252b'; ctx.fillRect(-10.4, 13, 22, 3.4); }
    ctx.restore();
  }

  // 5) 前腿（牛仔裤 + 膝盖补丁 + 旧靴）
  const knX = (hipX + 2.2 + stepF + LF.kx) / 2, knY = (hipY + LF.ky) / 2;
  v21Seg(hipX + 2.2 + stepF, hipY, LF.kx, LF.ky, wThigh, wShin + 0.6, legFc, OL, 2.6);
  v21Seg(LF.kx, LF.ky, LF.ax, LF.ay, wShin, wShin * 0.82, legFc, OL, 2.6);
  ctx.fillStyle = 'rgba(160,150,130,0.22)'; ctx.beginPath(); ctx.ellipse(LF.kx, LF.ky + 1, wShin * 0.42, wShin * 0.36, 0, 0, Math.PI * 2); ctx.fill();   // 膝盖磨损
  { const c = Math.cos(LF.fa), s2 = Math.sin(LF.fa);
    v21Seg(LF.ax - c * 4, LF.ay - s2 * 4 + 2.8, LF.ax + c * 12.5, LF.ay + s2 * 12.5 + 2.8, wShin * 0.86, wShin * 0.62, fc(C.shoe), OL, 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.ellipse(LF.ax + c * 6.5, LF.ay - 1.6, 4.4, 1.5, LF.fa, 0, Math.PI * 2); ctx.fill(); }

  // 6) 颈 + 头
  v21Seg(chestX + 0.6, chestY - 2, hcx, hcy + M.headH * 0.34, 8.6, 7.8, fc(C.skinD), OL, 2.8);
  v21HeadPlayer(hcx, hcy, headAng, { skin: fc(C.skin), skinD: fc(C.skinD), hair: C.hair, ol: OL }, { headDef: S.gear.head ? S.gear.head.def : null, sweat: painEff() > 40, frown: P.hurtStun > 0 ? -1 : 0 });

  // 7) 前臂 + 武器（武器贴在手里：握把在手掌原点，随武器角度旋转）
  v21Seg(shF.x, shF.y, elbF.x, elbF.y, wUp, wUp * 0.9, armTopF, OL, 2.6);
  if (showWeapon && id !== 'fists' && weaponAng !== null) {
    if (typeof V12 !== 'undefined' && V12.sw > 0) { const pp = clamp(1 - V12.sw / 0.26, 0, 1); const kk = Math.sin(pp * Math.PI); ctx.translate(-6 * kk, 15 * kk); ctx.rotate((V12.swDir < 0 ? -1 : 1) * 0.5 * Math.sin(pp * Math.PI * 2)); ctx.globalAlpha *= (0.5 + 0.5 * pp); }
    const _wk = (typeof V22_WSCALE !== 'undefined' && V22_WSCALE[id]) || (isGun ? 0.82 : 0.78);
    ctx.save(); ctx.translate(handF.x, handF.y); ctx.rotate(weaponAng); ctx.scale(_wk, _wk);
    if (isGun) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(2.6, -3.9, 62, 15.2, 5.2); ctx.fill(); }
    ctx.translate(isGun ? -8 : -5.5, isGun ? 1.1 : -2.2);
    drawWeaponShape(id, 0);
    ctx.restore();
  }
  v21Seg(elbF.x, elbF.y, handF.x, handF.y, wFore, wFore * 0.86, armTopF, OL, 3.0);
  // 前手（握持手套，贴合武器握把）
  v21DrawHand(handF.x, handF.y, M.handR + 0.5, fc(C.skin), OL);
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(handF.x - 1.5, handF.y - 4.2, 3.0, 8.4);

  // 8) 使用物品时手里的东西
  if (P.useT > 0 && P.useItem && ITEMS[P.useItem]) {
    ctx.save(); ctx.translate(handB.x, handB.y - 5); ctx.scale(0.56, 0.56); drawItemIcon(P.useItem, 0, 0, 40); ctx.restore();
    v6Glow(handB.x, handB.y - 6, 18, '140,240,170', 0.4);
  }
  // 9) 受击闪白/暗红（v21：近身叠一层红，远一点白）
  if (flash) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.20; ctx.fillStyle = '#ffe6dc';
    ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 22, 52, lean, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if ((hurtFlash || 0) > 0.2) { ctx.globalAlpha = 0.30; ctx.fillStyle = '#7a1414'; ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 22, 52, lean, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // =============== 头顶 UI（屏幕坐标） ===============
  const topY = feetY - 135 * (crouch ? 0.82 : 1);
  if (P.useT > 0 && P.useTotal > 0) {
    const p = 1 - P.useT / P.useTotal; const it = ITEMS[P.useItem];
    v6Ring(sx, topY + 30, 26, p, '#9fe8a0', 4.5);
    ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 52, topY - 8, 104, 22, 6); ctx.fill();
    text(`使用 ${it ? it.name : ''} (${nf1(Math.max(0, P.useT))}s)`, sx, topY + 7, '#c8f5c8', 12.5, 'center', 700);
  }
  if (P.reloading) {
    const p = 1 - P.reloadT / P.reloadTotal;
    v6Ring(sx, topY + 36, 24, p, P.reloadKind === 'unjam' ? '#ffb24a' : '#7fd4ff', 4.5);
    ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 44, topY - 6, 88, 22, 6); ctx.fill();
    text(P.reloadKind === 'unjam' ? '排除故障' : '装填中', sx, topY + 9, '#cfe6ff', 12.5, 'center', 700);
  }
  if (crouch && !P.reloading) { ctx.fillStyle = 'rgba(10,22,16,0.72)'; rr(sx - 30, topY + 4, 60, 19, 5); ctx.fill(); text('潜行中', sx, topY + 17, '#9fe8a0', 12.5, 'center', 800); }
  if (S.bleed > 0 && Math.random() < 0.14) FX.parts.push({ x: P.x + rand(-0.15, 0.15), y: rand(0.5, 1.1), vx: rand(-0.3, 0.3), vy: 0.1, col: '#a01c1c', t: 0.5, life: 0.5, size: rand(2, 3.5), grav: 9 });
  if ((P.chargeT || 0) > 0 && !P.reloading) {
    const cp = clamp(P.chargeT / V7_CHARGE.full, 0, 1); const full = cp >= 0.999;
    v6Ring(sx, topY + 30, 26, cp, full ? '#ff7a3a' : '#ffd66a', 5);
    if (full) v6Glow(sx, topY + 30, 42, '255,150,70', 0.30);
    ctx.fillStyle = 'rgba(12,8,6,0.78)'; rr(sx - 40, topY - 8, 80, 22, 6); ctx.fill();
    text(full ? '蓄力已满' : '蓄力…', sx, topY + 7, full ? '#ffb060' : '#ffe2a8', 12.5, 'center', 800);
  }
}

// =====================================================================================
//  丧尸风格表（v21）：灰白腐败皮肤 / 凹陷黑眼窝 / 血污破衣 / 关节扭曲；5 类体型 × 4 变体配色
// =====================================================================================
const V21_ZBODY = {
  walker: { scale: 1.00, wide: 1.00, thick: 1.00, hunch: 0.30, jaw: 0, claw: false, spikes: 0 },
  runner: { scale: 0.96, wide: 0.90, thick: 0.84, hunch: 0.52, jaw: 0, claw: false, spikes: 0 },
  brute: { scale: 1.14, wide: 1.46, thick: 1.36, hunch: 0.24, jaw: 1, claw: true, spikes: 0 },
  screamer: { scale: 1.02, wide: 0.82, thick: 0.80, hunch: 0.18, jaw: 0, claw: false, spikes: 0 },
  special: { scale: 1.18, wide: 1.26, thick: 1.20, hunch: 0.30, jaw: 1, claw: true, spikes: 4 }
};
// 冷灰腐败皮肤 + 脏衣配色（4 组变体）
const V21_ZPAL = [
  { skin: '#8f9a90', skinD: '#5f6a64', top: '#3d4a42', topD: '#28322d', pants: '#2c3531', pantsD: '#1d2421', blood: '#5c1616', hair: '#161a18', eye: '#c9c08a' },
  { skin: '#97a094', skinD: '#687169', top: '#4a3f36', topD: '#302923', pants: '#33302a', pantsD: '#211f1c', blood: '#651a18', hair: '#151311', eye: '#c9a274' },
  { skin: '#8a8f96', skinD: '#5c626a', top: '#36424c', topD: '#232c34', pants: '#2a2f36', pantsD: '#1b1f24', blood: '#571414', hair: '#131518', eye: '#b9c2b4' },
  { skin: '#9c9286', skinD: '#6c6459', top: '#473d42', topD: '#2d272b', pants: '#33303a', pantsD: '#201e26', blood: '#6a1a16', hair: '#161214', eye: '#c9a06c' }
];
function v21ZStyle(z) {
  const b = V21_ZBODY[z.type] || V21_ZBODY.walker;
  const p = V21_ZPAL[((z.variant || 0) % 4 + 4) % 4];
  let skin = p.skin, skinD = p.skinD;
  if (z.type === 'special') { skin = '#8a7a76'; skinD = '#584c4c'; }
  if (z.type === 'brute') { skin = '#79857f'; skinD = '#4e5854'; }
  return Object.assign({}, p, { skin, skinD, scale: b.scale, wide: b.wide, thick: b.thick, hunch: b.hunch, jaw: b.jaw, claw: b.claw, spikes: b.spikes, eye: z.type === 'special' ? '#c2483a' : z.type === 'runner' ? '#c99a62' : z.type === 'screamer' ? '#b58aa8' : p.eye });
}
function v21ZPixelH(z, zd) { const b = V21_ZBODY[z.type] || V21_ZBODY.walker; return 130.7 * (zd.h * PPM / 125) * 1.04 * b.scale; }

// =====================================================================================
//  丧尸头（v21）：灰白腐败颅骨 + 凹陷黑眼窝 + 血污下颌 + 裂隙；jawPlate/jawOpen 控制张合
// =====================================================================================
function v21HeadZombie(z, hx, hy, ang, st, opt) {
  opt = opt || {};
  const w = V21B.headW * 0.94 * (opt.size || 1), h = V21B.headH * 1.04 * (opt.size || 1);
  const skin = opt.skin || st.skin, skinD = opt.skinD || st.skinD, OL = V21_OL;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  // 颈（腐肉筋）
  ctx.fillStyle = skinD; ctx.fillRect(-w * 0.22, h * 0.18, w * 0.42, h * 0.42);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w * 0.04, h * 0.22); ctx.lineTo(w * 0.02, h * 0.5); ctx.stroke();
  // 头骨轮廓：后脑扁、颧骨突、下颌前伸
  const hp = () => {
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, -h * 0.02);
    ctx.quadraticCurveTo(-w * 0.54, -h * 0.46, -w * 0.08, -h * 0.52);
    ctx.quadraticCurveTo(w * 0.30, -h * 0.50, w * 0.40, -h * 0.20);
    ctx.lineTo(w * 0.43, -h * 0.02);
    ctx.lineTo(w * 0.24, h * 0.04);            // 眼眶下凹
    ctx.lineTo(w * 0.50, h * 0.20);            // 鼻骨/上颌
    ctx.lineTo(w * 0.40, h * 0.30);
    ctx.lineTo(w * 0.50, h * 0.42);            // 下颚前伸
    ctx.lineTo(w * 0.22, h * 0.52);
    ctx.lineTo(-w * 0.18, h * 0.36);
    ctx.lineTo(-w * 0.40, h * 0.14);
    ctx.closePath();
  };
  ctx.lineJoin = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 2.8; hp(); ctx.stroke();
  ctx.fillStyle = skin; hp(); ctx.fill();
  ctx.save(); hp(); ctx.clip();
  ctx.fillStyle = skinD; ctx.beginPath(); ctx.moveTo(-w * 0.62, -h * 0.6); ctx.lineTo(-w * 0.10, -h * 0.6); ctx.lineTo(-w * 0.02, h * 0.1); ctx.lineTo(-w * 0.2, h * 0.62); ctx.lineTo(-w * 0.62, h * 0.62); ctx.closePath(); ctx.fill();
  // 血污（嘴角、脸颊）
  ctx.fillStyle = 'rgba(88,20,20,0.72)'; ctx.beginPath(); ctx.ellipse(w * 0.30, h * 0.42, w * 0.26, h * 0.13, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(70,16,16,0.55)'; ctx.beginPath(); ctx.ellipse(w * 0.04, h * 0.16, w * 0.14, h * 0.20, 0.5, 0, Math.PI * 2); ctx.fill();
  // 头部裂口（腐败）
  ctx.strokeStyle = 'rgba(60,16,16,0.75)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-w * 0.30, -h * 0.30); ctx.lineTo(-w * 0.16, -h * 0.12); ctx.lineTo(-w * 0.26, 0.02 * h + h * 0.04); ctx.stroke();
  if (z.type === 'special') { ctx.strokeStyle = `rgba(190,60,44,${0.5 + 0.3 * Math.sin(gameT * 6)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-w * 0.4, -h * 0.2); ctx.lineTo(-w * 0.08, 0); ctx.lineTo(-w * 0.24, h * 0.22); ctx.stroke(); }
  ctx.restore();
  // 凹陷黑眼窝（大而深）+ 微弱点状瞳光（不再豆豆眼/糖果色）
  ctx.fillStyle = '#07080a'; ctx.beginPath(); ctx.ellipse(w * 0.24, -h * 0.06, w * 0.19, h * 0.125, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(w * 0.26, -h * 0.04, w * 0.24, h * 0.15, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = st.eye; ctx.globalAlpha = 0.55 + 0.25 * Math.sin(gameT * 5 + (z.id || 0)); ctx.beginPath(); ctx.arc(w * 0.30, -h * 0.055, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  // 颧骨 / 眉脊
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(w * 0.05, -h * 0.20); ctx.lineTo(w * 0.40, -h * 0.14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.05, h * 0.02); ctx.lineTo(w * 0.30, h * 0.06); ctx.stroke();
  // 嘴：常态微张，前摇/嘶吼/冲撞大张（下颌下垂）
  const open = clamp(opt.open == null ? 0.25 : opt.open, 0, 1);
  const mh = h * (0.05 + 0.16 * open);
  ctx.fillStyle = '#120a0a'; ctx.beginPath(); ctx.ellipse(w * 0.32, h * 0.31 + mh * 0.4, w * 0.20, mh, 0.10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d6cdb4'; for (let k = 0; k < 3; k++) ctx.fillRect(w * (0.20 + k * 0.10), h * 0.31 + mh * 0.4 - mh * 0.86, 2.0, 2.6);
  if (open > 0.4) { ctx.fillStyle = 'rgba(120,22,20,0.85)'; ctx.beginPath(); ctx.ellipse(w * 0.30, h * 0.31 + mh * 1.0, w * 0.11, mh * 0.34, 0, 0, Math.PI * 2); ctx.fill(); }
  // 下颌金属/骨板（厚皮）
  if (st.jaw >= 1) { ctx.fillStyle = '#5a666c'; rr(w * 0.06, h * 0.36, w * 0.44, h * 0.20, 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke(); ctx.fillStyle = '#8a989e'; ctx.beginPath(); ctx.arc(w * 0.16, h * 0.45, 1.2, 0, Math.PI * 2); ctx.arc(w * 0.42, h * 0.45, 1.2, 0, Math.PI * 2); ctx.fill(); }
  // 稀疏残发 / 头皮
  if (z.type !== 'brute' && z.type !== 'special') {
    ctx.fillStyle = st.hair; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(-w * 0.46, -h * 0.14); ctx.quadraticCurveTo(-w * 0.52, -h * 0.52, -w * 0.04, -h * 0.54); ctx.quadraticCurveTo(w * 0.16, -h * 0.52, w * 0.26, -h * 0.36); ctx.lineTo(w * 0.10, -h * 0.36); ctx.lineTo(w * 0.02, -h * 0.28); ctx.lineTo(-w * 0.14, -h * 0.36); ctx.lineTo(-w * 0.28, -h * 0.2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = st.hair; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-w * 0.2, -h * 0.48); ctx.lineTo(-w * 0.3, -h * 0.66); ctx.moveTo(w * 0.0, -h * 0.5); ctx.lineTo(w * 0.04, -h * 0.68); ctx.stroke();
  }
  ctx.restore();
}

// =====================================================================================
//  丧尸（v21）：驼背拖步 / 前倾奔跑 / 扑咬 / 硬直 / 倒地 / 断肢（断头断臂断腿由 z.v21 提供）
// =====================================================================================
function v21DrawZombie(z) {
  const zd = ZOMBIES[z.type] || ZOMBIES.walker;
  const st = v21ZStyle(z);
  if (z.dead) { v21DrawZombieCorpse(z, z.x * PPM - camX); return; }
  const sx = z.x * PPM - camX; if (sx < -180 || sx > W + 180) return;
  const v = v21Ensure(z);
  const facing = z.facing || 1;
  const s = (zd.h * PPM / 125) * 1.04 * st.scale;
  const M = V21B, OL = V21_OL;
  const flash = (z.flash || 0) > 0 || (z.v21Flash || 0) > 0;
  const fc = (c) => flash ? '#efe2dc' : c;
  const type = z.type, isBrute = type === 'brute', isSpecial = type === 'special', isRunner = type === 'runner', isScreamer = type === 'screamer';
  const pixelH = 130.7 * s;

  // 影子
  const shR = Math.max(13, 34 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR*0.55, 4.8, 0, 0, Math.PI * 2); ctx.fill();
  // 头顶 UI 位置（按新身高）
  const topY = GY - pixelH - 20;
  const dcol = DANGER_COL[z.danger || 1] || '#ffd66a';
  const _se = z.spawnT == null ? 1 : clamp(z.spawnT, 0, 1);

  const down = (z.knockT || 0) > 0 ? clamp((0.95 - (z.knockT - 0.38)) / 0.3, 0, 1) : 0;
  const rising = (z.knockT || 0) > 0 ? clamp((0.44 - z.knockT) / 0.36, 0, 1) : 0;
  const kEase = (z.knockT || 0) > 0 ? clamp(1 - Math.pow(1 - down, 3), 0, 1) * (1 - Math.pow(rising, 2)) : 0;
  // 爬行判定
  const crawling = !!(v.noLeg && !z.knockT && !v.noHead);

  ctx.save();
  if (_se < 1) ctx.globalAlpha *= 0.25 + 0.75 * _se;
  ctx.translate(sx, GY - (z.kbH || 0) * PPM * 0.55);
  if (kEase > 0.001) {
    // 倒地：整体绕脚底向击退方向放倒
    const dir = sign(z.kbv || (P.x - z.x) || 1) || 1;
    ctx.rotate(dir * kEase * Math.PI / 2); ctx.translate(0, -4 * kEase * s);
  }
  ctx.scale(facing * s * (0.8 + 0.2 * _se), s * (0.8 + 0.2 * _se));
  ctx.lineJoin = 'round';

  const phase = z.anim || 0, state = z.state || 'patrol';
  const stunned = (z.stun || 0) > 0.01;
  const ph = phase * (state === 'chase' ? (isRunner ? 10 : isBrute ? 5.2 : 7.2) : 3.8);
  const A = state === 'chase' ? (isRunner ? 0.80 : 0.62) : state === 'charge' ? 0.66 : state === 'attack' ? 0.22 : 0.34;
  const sway = Math.sin(phase * 0.5 + 1) * (state === 'patrol' ? 0.10 : 0.03);
  const wuProg = state === 'attack' && z.windup > 0 && z.windupMax ? clamp(1 - z.windup / z.windupMax, 0, 1) : 0;
  const scrProg = state === 'scream' && z.screamT > 0 ? clamp(1 - z.screamT / (z.screamMax || 1.05), 0, 1) : 0;

  let lean = st.hunch + (state === 'chase' ? (isRunner ? 0.28 : 0.06) : state === 'charge' ? 0.5 : 0) + sway * 0.6;
  if (state === 'scream') lean = -0.08 + scrProg * 0.14;
  if (state === 'attack') { if (wuProg < 0.82) lean = lerp(st.hunch, st.hunch - 0.34, wuProg / 0.82); else lean = lerp(st.hunch - 0.34, st.hunch + 0.5, (wuProg - 0.82) / 0.18); }
  if (stunned) lean = -0.24 + Math.sin(gameT * 30) * 0.05;
  if (z.tiltBack > 0) lean -= clamp(z.tiltBack, 0, 1.2) * 0.42;
  if (v.hitLean) lean -= v.hitLean * 0.22;
  // 断腿 → 爬行：单独画法
  if (crawling) { v21DrawCrawler(z, ctx, st, v, type, fc, OL, phase); }
  else v21DrawZombieStanding(z, st, v, type, isBrute, isSpecial, isRunner, isScreamer, state, ph, A, lean, sway, wuProg, scrProg, stunned, fc, OL, phase);
  // 受击闪白/暗红覆层（v21）
  if (flash) {
    const a = clamp((Math.max(z.flash || 0, z.v21Flash || 0)) / 0.14, 0, 1);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.26 * a; ctx.fillStyle = '#fff0ea';
    ctx.beginPath(); ctx.ellipse(0, -56 * st.thick, 21 * st.wide + 5, 55 * st.thick, lean, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if (z.v21FlashR > 0) { ctx.globalAlpha = 0.34 * clamp(z.v21FlashR / 0.18, 0, 1); ctx.fillStyle = '#8a1414'; ctx.beginPath(); ctx.ellipse(0, -56 * st.thick, 21 * st.wide + 5, 55 * st.thick, lean, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // ---------- 头顶：名称 / 血条 / 警觉（沿用旧交互，位置按新身高） ----------
  if (sx > -80 && sx < W + 80 && _se >= 0.55) {
    const nameY = topY - 10;
    { const calm = state === 'patrol' && !z.alerted; const nm = `${zd.name} Lv.${z.lv || z.danger || 1}`; const tw = nm.length * 9 + 16;
      ctx.save(); if (calm) ctx.globalAlpha = 0.62;
      ctx.fillStyle = 'rgba(8,12,16,0.55)'; rr(sx - tw / 2, nameY - 15, tw, 17, 5); ctx.fill();
      text(nm, sx, nameY - 2, calm ? '#b8c4bc' : dcol, 12, 'center', 800); ctx.restore(); }
    const bw = Math.round(28 + zd.h * 12); const bh = 5;
    const hpf = clamp(z.hp / z.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(6,10,14,0.75)'; rr(sx - bw / 2 - 1.5, topY - 3.5, bw + 3, bh + 3, 3); ctx.fill();
    ctx.fillStyle = dcol; rr(sx - bw / 2, topY - 2, bw * hpf, bh, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(sx - bw / 2 + 1, topY - 1.5, Math.max(0, bw * hpf - 2), 1.5);
    if (z.armor && z.armor > 0.1 && (z.armorHp == null || z.armorHp > 0)) { ctx.fillStyle = 'rgba(150,200,230,0.85)'; ctx.fillRect(sx - bw / 2, topY + 4, bw * clamp(z.armorHp != null ? z.armorHp : 1, 0, 1), 2); }
    if (v.noLeg) { ctx.fillStyle = 'rgba(120,20,20,0.8)'; text('爬行', sx, nameY - 17, '#ff8a7a', 10.5, 'center', 800); }
    else if (v.noArm) { ctx.fillStyle = 'rgba(120,20,20,0.8)'; text('断臂', sx, nameY - 17, '#ffb08a', 10, 'center', 800); }
    else if (state === 'investigate' && z.alert > 0.25 && z.alert < 0.95) text('?', sx, nameY - 18, '#ffd24a', 15, 'center', 900);
    else if (state === 'chase' || state === 'attack' || state === 'charge') { if (Math.floor(gameT * 4) % 2 === 0 || state !== 'chase') text('!', sx, nameY - 18, '#ff5a4a', 17, 'center', 900); }
  }
}

// 站立/奔跑/攻击的丧尸（坐标系原点=脚底，朝向 +x，已缩放）
function v21DrawZombieStanding(z, st, v, type, isBrute, isSpecial, isRunner, isScreamer, state, ph, A, lean, sway, wuProg, scrProg, stunned, fc, OL, phase) {
  // z: 丧尸实例（用于确定性破衣种子）
  const M = V21B;
  const skin = fc(st.skin), skinD = fc(st.skinD), top = fc(st.top), topD = fc(st.topD), pants = fc(st.pants), pantsD = fc(st.pantsD);
  const wide = st.wide, thick = st.thick;
  const hipH0 = M.hipH * (isBrute ? 0.95 : 0.98);
  const legAmp = A;
  const stepF = Math.sin(ph) * legAmp, stepB = Math.sin(ph + Math.PI) * legAmp;
  let legF, legB;
  if (state === 'charge') { legF = { a: 0.8 + stepF * 0.6, b: 1.0 }; legB = { a: -0.7 + stepB * 0.5, b: 0.4 }; }
  else { legF = { a: stepF + 0.06, b: 0.10 + Math.max(0, -Math.sin(ph - 0.5)) * 0.95 * (legAmp / 0.5) }; legB = { a: stepB - 0.06, b: 0.10 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 0.95 * (legAmp / 0.5) }; }
  if (type === 'walker') { legB.a *= 0.5; legB.b = 0.04; }   // 拖脚
  const swayX = Math.sin(phase * 0.5) * (state === 'patrol' ? 1.6 : 0.4);
  let hipX = swayX * 0.5, hipY = -hipH0 - Math.abs(Math.sin(ph)) * 1.4;
  const legLack = v.noLeg ? (v.legSide || 1) : 0;
  // 断腿：一条腿不画，改用残肢 + 身体下沉
  const LF = v6LegPts(hipX + 2.4 * wide, hipY, legF.a, legF.b, M.thigh, M.shin, M.foot);
  const LB = v6LegPts(hipX - 2.4 * wide, hipY, legB.a, legB.b, M.thigh, M.shin, M.foot);
  const lowest = Math.max(LF.ay, LB.ay); const over = lowest + 3; if (over > 0) hipY += -over + 0.01;

  const tanL = lean + sway * 0.4;
  const chestX = hipX + Math.sin(tanL) * M.torso * (isBrute ? 1.02 : 1), chestY = hipY - Math.cos(tanL) * M.torso;
  const ppx = Math.cos(tanL), ppy = Math.sin(tanL);
  const sw = M.shW * wide, hw = M.hipW * wide;
  const shF = { x: chestX + ppx * 4.9, y: chestY + ppy * 4.9 - 1.8 }, shB = { x: chestX - ppx * 6.8, y: chestY - ppy * 6.8 - 1.8 };
  const neckS = isScreamer ? 6.4 : (isBrute ? 1.8 : 3.0);
  const headTilt = isScreamer || state === 'scream' ? -0.42 + Math.sin(gameT * 22) * 0.05 : (isRunner && state === 'chase' ? 0.16 : 0.05 + Math.sin(phase * 0.6) * 0.1);
  const headAng = tanL * 0.45 + headTilt + (stunned ? 0.4 : 0);
  const hR = neckS + V21B.headH * 0.5 * (isBrute ? 0.92 : 1);
  const hcx = chestX + Math.sin(tanL + headTilt + 0.22) * hR, hcy = chestY - Math.cos(tanL + headTilt + 0.22) * hR + 0.5;
  const armLen = M.upArm + M.foreArm;
  const armThick = thick * (v.noArm ? 1 : 1);
  // 手臂目标
  const L = armLen * 0.95;
  let handF, handB;
  if (stunned) { handF = { x: shF.x + 2, y: shF.y + armLen * 0.98 }; handB = { x: shB.x - 2, y: shB.y + armLen * 0.98 }; }
  else if (state === 'charge') { handF = { x: shF.x + L * 0.86, y: shF.y - 6 }; handB = { x: shB.x + L * 0.9, y: shB.y - 8 }; }
  else if (state === 'attack') {
    if (wuProg < 0.82) { const a = wuProg / 0.82; handF = { x: shF.x + lerp(L * 0.5, -L * 0.22, a), y: shF.y + lerp(8, -L * 0.95, a) }; handB = { x: shB.x + lerp(L * 0.46, -L * 0.3, a), y: shB.y + lerp(4, -L * 0.98, a) }; }
    else { const a = clamp((wuProg - 0.82) / 0.18, 0, 1); handF = { x: shF.x + lerp(-L * 0.22, L * 0.98, a), y: shF.y + lerp(-L * 0.95, L * 0.2, a) }; handB = { x: shB.x + lerp(-L * 0.3, L * 0.9, a), y: shB.y + lerp(-L * 0.98, L * 0.26, a) }; }
  } else if (state === 'scream') {
    const w = Math.sin(gameT * 24) * 3 + scrProg * 5;
    handF = { x: shF.x - L * 0.34 + w, y: shF.y + L * 0.5 + scrProg * 8 }; handB = { x: shB.x + L * 0.1 - w, y: shB.y + L * 0.6 + scrProg * 6 };
    if (isScreamer) { handF = { x: hcx + 4 + w * 0.5, y: hcy - 4 }; handB = { x: hcx - 10 - w * 0.5, y: hcy - 6 }; }
  } else if (state === 'chase') {
    const osc = Math.sin(ph * 0.5) * 3.5;
    handF = { x: shF.x + L * 0.90, y: shF.y + 3 + osc }; handB = { x: shB.x + L * 0.78, y: shB.y + 9 - osc };
    if (isBrute) { handF.x = shF.x + L * 0.78; handB.x = shB.x + L * 0.66; handF.y = shF.y + 10; handB.y = shB.y + 14; }
  } else {
    const aF = 0.42 + stepF * 0.55 + (state === 'investigate' ? 0.25 : 0), aB = 0.3 - stepB * 0.5 + (state === 'investigate' ? 0.2 : 0);
    handF = { x: shF.x + Math.sin(aF) * armLen * 0.92 + 4, y: shF.y + Math.cos(aF) * armLen * 0.92 };
    handB = { x: shB.x + Math.sin(aB) * armLen * 0.8 + 2, y: shB.y + Math.cos(aB) * armLen * 0.82 };
  }
  const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
  const elbB = v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm);
  const wUp = 10.2 * thick, wFore = 8.9 * thick, wThigh = 12.0 * thick, wShin = 10.2 * thick;

  // 1) 后臂（远端，暗）
  v21Seg(shB.x, shB.y, elbB.x, elbB.y, wUp, wUp * 0.9, skinD, OL, 2.4);
  v21Seg(elbB.x, elbB.y, handB.x, handB.y, wFore, wFore * 0.86, skinD, OL, 2.4);
  v21DrawClaw(handB, elbB, skinD, skinD, M.handR * 0.9 * thick, st.claw);

  // 2) 后腿（破裤+露腐肉）
  const legBackLost = v.noLeg && (legLack === -1);
  if (!legBackLost) {
    v21Seg(hipX - 2.4 * wide, hipY, LB.kx, LB.ky, wThigh, wShin + 0.6, pantsD, OL, 2.4);
    if (v21Torn(phase + 1)) { v21Seg(LB.kx, LB.ky, LB.ax, LB.ay, wShin * 0.9, wShin * 0.74, skinD, OL, 2.2); }
    else v21Seg(LB.kx, LB.ky, LB.ax, LB.ay, wShin, wShin * 0.8, pantsD, OL, 2.4);
    { const c = Math.cos(LB.fa), s2 = Math.sin(LB.fa); v21Seg(LB.ax - c * 4, LB.ay - s2 * 4 + 2.6, LB.ax + c * 9.1, LB.ay + s2 * 9.1 + 2.6, wShin * 0.82, wShin * 0.54, fc('#121415'), OL, 2.4); }
  } else {
    // 断腿残端（大腿断口，血污）
    v21Seg(hipX - 2.4 * wide, hipY, hipX - 2.4 * wide + Math.sin(LB.a0 || -0.2) * 8, hipY + 9, wThigh, wThigh * 0.8, pantsD, OL, 2.4);
    ctx.fillStyle = '#5a1414'; ctx.beginPath(); ctx.arc(hipX - 2.4 * wide + Math.sin(LB.a0 || -0.2) * 8, hipY + 9, wThigh * 0.36, 0, Math.PI * 2); ctx.fill();
  }

  // 3) 躯干（破衣、露皮肉、血污、背部骨刺）
  const hem = 4 + (isBrute ? 2 : 0);
  const torsoPts = [[hipX - hw, hipY + 1], [hipX - hw * 0.4, hipY + 2 + hem], [hipX + 0.5, hipY + 1], [hipX + hw * 0.5, hipY + 2 + hem], [hipX + hw, hipY + 1], [chestX + sw * 0.94, chestY + 3], [chestX + sw, chestY - 0.6], [chestX + sw * 0.84, chestY - 4.4], [chestX - sw * 0.9, chestY - 4.4], [chestX - sw * 1.04, chestY], [chestX - sw * 0.94, chestY + 4]];
  v21Poly(torsoPts, top, OL, 2.8);
  ctx.save(); v21Path(torsoPts); ctx.clip();
  ctx.fillStyle = topD; ctx.beginPath(); ctx.moveTo(chestX - sw * 1.4, chestY - 8); ctx.lineTo(chestX - sw * 0.18, chestY - 8); ctx.lineTo(hipX - hw * 0.05, hipY + 8); ctx.lineTo(hipX - hw * 1.5, hipY + 8); ctx.closePath(); ctx.fill();
  // 破口露肉 + 血污
  const rngZ = v6Seed('v21tw' + (z.id || 0) + (z.variant || 0));
  const tearX = chestX + sw * (0.1 + rngZ() * 0.4), tearY = chestY + 10 + rngZ() * 8;
  ctx.fillStyle = skinD; ctx.beginPath(); ctx.ellipse(tearX, tearY, sw * 0.30, 5.5, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(96,20,18,0.85)'; ctx.beginPath(); ctx.ellipse(tearX + 1, tearY + 1, sw * 0.16, 3.4, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(96,20,18,0.62)'; ctx.beginPath(); ctx.ellipse(hipX - hw * 0.2, hipY + 8, 3.6, 2.2, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.1, chestY - 4); ctx.lineTo(chestX + sw * 0.8, chestY - 4); ctx.lineTo(hipX + hw * 0.6, hipY); ctx.lineTo(hipX + 1, hipY); ctx.closePath(); ctx.fill();
  // 衣服破洞锯齿
  ctx.fillStyle = topD; ctx.beginPath(); ctx.moveTo(hipX - hw * 0.6, hipY + 2); ctx.lineTo(hipX - hw * 0.3, hipY - 1); ctx.lineTo(hipX - hw * 0.1, hipY + 2); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (isSpecial || isBrute) {
    ctx.fillStyle = isSpecial ? '#b0a08e' : '#73838a'; ctx.strokeStyle = OL; ctx.lineWidth = 1.6;
    for (let k2 = 0; k2 < (isSpecial ? 4 : 2); k2++) { const bx = chestX - sw * 0.92, by = chestY + 4 + k2 * 6.2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - (isSpecial ? 12 : 7), by - 5 - k2 * 1.6); ctx.lineTo(bx, by + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  if (isSpecial) { ctx.strokeStyle = `rgba(200,66,48,${0.5 + 0.3 * Math.sin(gameT * 6)})`; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(chestX - 1, chestY + 2); ctx.lineTo(chestX + 3, chestY + 8); ctx.lineTo(chestX - 1, chestY + 13); ctx.lineTo(chestX + 4, chestY + 19); ctx.stroke(); }
  if (isScreamer) { ctx.fillStyle = `rgba(170,120,170,${0.5 + 0.25 * Math.sin(gameT * 9)})`; ctx.beginPath(); ctx.ellipse(chestX + 4, chestY - 1, 5, 4.6, 0.2, 0, Math.PI * 2); ctx.fill(); }

  // 4) 前腿
  const legFrontLost = v.noLeg && (legLack === 1);
  if (!legFrontLost) {
    v21Seg(hipX + 2.4 * wide, hipY, LF.kx, LF.ky, wThigh, wShin + 0.6, pants, OL, 2.6);
    if (v21Torn(phase)) v21Seg(LF.kx, LF.ky, LF.ax, LF.ay, wShin * 0.9, wShin * 0.74, skin, OL, 2.2);
    else v21Seg(LF.kx, LF.ky, LF.ax, LF.ay, wShin, wShin * 0.8, pants, OL, 2.6);
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.beginPath(); ctx.ellipse(LF.kx, LF.ky + 1, wShin * 0.30, wShin * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    { const c = Math.cos(LF.fa), s2 = Math.sin(LF.fa); v21Seg(LF.ax - c * 4, LF.ay - s2 * 4 + 2.6, LF.ax + c * 9.1, LF.ay + s2 * 9.1 + 2.6, wShin * 0.82, wShin * 0.54, fc('#121415'), OL, 2.4); }
  } else {
    v21Seg(hipX + 2.4 * wide, hipY, hipX + 2.4 * wide + Math.sin(legF.a) * 8, hipY + 9, wThigh, wThigh * 0.8, pants, OL, 2.6);
    ctx.fillStyle = '#5a1414'; ctx.beginPath(); ctx.arc(hipX + 2.4 * wide + Math.sin(legF.a) * 8, hipY + 9, wThigh * 0.36, 0, Math.PI * 2); ctx.fill();
  }

  // 5) 颈 + 头（断头则画颈断面喷血）
  if (v.noHead) {
    ctx.fillStyle = skinD; v21Seg(chestX + 1, chestY - 2, chestX + 5, chestY - 10, 8.2, 7.2, skinD, OL, 2.6);
    ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.ellipse(chestX + 5.4, chestY - 10.6, 4.6, 3.0, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a1c1c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(chestX + 5, chestY - 12); ctx.lineTo(chestX + 2 + Math.sin(gameT * 40) * 2.5, chestY - 21); ctx.stroke();
  } else {
    v21Seg(chestX, chestY - 1.5, hcx, hcy + V21B.headH * 0.32, 8.0 * thick * 0.92, 7.2 * thick * 0.86, skinD, OL, 2.6);
    const openM = state === 'scream' ? 1 : state === 'attack' ? 0.35 + wuProg * 0.55 : state === 'chase' ? 0.45 + 0.15 * Math.sin(phase * 3) : 0.2;
    v21HeadZombie(z, hcx, hcy, headAng, { skin, skinD, hair: st.hair, eye: st.eye, jaw: st.jaw }, { open: openM, size: isBrute ? 0.92 : isSpecial ? 0.95 : 1 });
  }

  // 6) 前臂 + 爪（断臂：画断端与喷血，另一只手臂保留）
  const armFrontLost = v.noArm && ((v.armSide || 1) === 1);
  if (armFrontLost) {
    v21Seg(shF.x, shF.y, shF.x + 7, shF.y + 10, wUp, wUp * 0.78, top, OL, 2.4);
    ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.arc(shF.x + 7, shF.y + 10, wUp * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a1c1c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(shF.x + 7, shF.y + 11); ctx.lineTo(shF.x + 6 + Math.sin(gameT * 34) * 2, shF.y + 18); ctx.stroke();
  } else {
    v21Seg(shF.x, shF.y, elbF.x, elbF.y, wUp, wUp * 0.9, skin, OL, 2.4);
    v21Seg(elbF.x, elbF.y, handF.x, handF.y, wFore, wFore * 0.86, skin, OL, 2.4);
    // 前臂破袖
    ctx.fillStyle = top; ctx.globalAlpha = 0.8; v21Seg(shF.x, shF.y, (shF.x + elbF.x) / 2, (shF.y + elbF.y) / 2, wUp * 1.06, wUp * 0.96, top, 'rgba(0,0,0,0)', 0); ctx.globalAlpha = 1;
    v21DrawClaw(handF, elbF, skin, skinD, M.handR * thick, st.claw);
  }
}
// 衣裤破洞的确定性判定
function v21Torn(seed) { return Math.abs(Math.sin(seed * 1.7 + 3.1)) > 0.52; }

// 断腿爬行丧尸（拖血爬行）：身体几乎贴地，前臂交替扒地
function v21DrawCrawler(z, ctx, st, v, type, fc, OL, phase) {
  const skin = fc(st.skin), skinD = fc(st.skinD), top = fc(st.top), topD = fc(st.topD), pants = fc(st.pants),
    pantsD = fc(st.pantsD);
  const t = gameT * 6.2 + (z.id || 0);
  const crawlX = Math.sin(t) * 2.2;
  ctx.translate(-4, 2.5); ctx.scale(1.56, 1.56);
  // 躯干（俯卧前倾）
  ctx.save(); ctx.translate(0, -9);
  v21Poly([[-20, 2], [12, 2], [24, -5], [20, -13], [-14, -13], [-23, -6]], top, OL, 2.6);
  ctx.fillStyle = topD; ctx.beginPath(); ctx.moveTo(-23, -6); ctx.lineTo(-20, 2); ctx.lineTo(-6, 2); ctx.lineTo(-8, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(96,20,18,0.72)'; ctx.beginPath(); ctx.ellipse(4, -4, 7, 4.4, 0.2, 0, Math.PI * 2); ctx.fill();
  // 拖在身后的残腿（一条完好腿拖地）
  const legX = -20, legY = -2;
  v21Seg(legX, legY, legX - 13 + crawlX * 0.6, legY + 3, 8 * st.thick, 6.4 * st.thick, pantsD, OL, 2.2);
  v21Seg(legX - 13 + crawlX * 0.6, legY + 3, legX - 25 + crawlX, legY + 5, 6.4 * st.thick, 5 * st.thick, skinD, OL, 2.0);
  // 断腿残端
  v21Seg(-14, 1, -22, 3, 8 * st.thick, 6.4 * st.thick, pants, OL, 2.2);
  ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.arc(-22, 3, 3.2, 0, Math.PI * 2); ctx.fill();
  // 双臂交替扒地
  for (let k = 0; k < 2; k++) {
    const aa = t + k * Math.PI; const fx = 16 + Math.cos(aa) * 9, fy = -2 - Math.max(0, Math.sin(aa)) * 5;
    const ex = 8 + Math.cos(aa) * 3, ey = 2;
    v21Seg(4 + k * 2, -8, ex, ey, 6.6 * st.thick, 5.6 * st.thick, k ? skinD : skin, OL, 2.2);
    v21Seg(ex, ey, fx, fy, 5.6 * st.thick, 4.6 * st.thick, k ? skinD : skin, OL, 22 * 0.1);
    v21DrawHand(fx, fy, 3.2 * st.thick, k ? skinD : skin, OL);
  }
  // 头（贴地前探）
  if (!v.noHead) v21HeadZombie(z, 26, -12 + Math.sin(t * 0.7) * 1.2, 0.05, { skin, skinD, hair: st.hair, eye: st.eye, jaw: st.jaw }, { open: 0.55, size: type === 'brute' ? 0.94 : 1 });
  else { ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.arc(22, -9, 3.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// =====================================================================================
//  丧尸尸体（v21）：按新比例侧卧/仰卧 + 血泊 + 断头/断肢状态 + 9 秒淡出
// =====================================================================================
function v21DrawZombieCorpse(z, sx) {
  const zd = ZOMBIES[z.type] || ZOMBIES.walker; const st = v21ZStyle(z); const v = v21Ensure(z);
  const dt = z.deadT || 0;
  const t = clamp(dt * 3.0, 0, 1); const ease = 1 - Math.pow(1 - t, 3);
  const fade = dt > 7.6 ? clamp((9 - dt) / 1.4, 0, 1) : 1;
  if (sx < -180 || sx > W + 180) return;
  const s = (zd.h * PPM / 125) * 1.04 * st.scale;
  const dir = z.fallDir || 1;
  const OL = V21_OL;
  // 血泊
  ctx.save(); ctx.fillStyle = `rgba(76,12,12,${0.55 * ease * fade})`; ctx.beginPath(); ctx.ellipse(sx + dir * 18 * ease * s, GY + 7, (18 + ease * 42) * st.wide * s, 7 + ease * 7.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(110,18,16,${0.42 * ease * fade})`; ctx.beginPath(); ctx.ellipse(sx + dir * 4, GY + 5, (12 + ease * 24) * st.wide * s, 4 + ease * 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  ctx.save();
  ctx.globalAlpha = fade * 0.97;
  ctx.translate(sx + dir * 20 * ease * s, GY - 10 * ease * s);
  ctx.scale(dir * s, s); ctx.rotate(dir * ease * Math.PI / 2);
  ctx.lineJoin = 'round';
  const M = V21B, wide = st.wide, thick = st.thick;
  const skin = st.skin, skinD = st.skinD, top = st.top, topD = st.topD, pants = st.pants, pantsD = st.pantsD;
  // 在「站立坐标」里画松弛仰卧的尸体（脚在原点，v22 比例 131px）
  // 双腿
  if (!(v.noLeg && v.legSide === 1)) { v21Seg(4, -3, 11.7, -29, 11.4 * thick, 9.6 * thick, pants, OL, 2.6); v21Seg(11.7, -29, 17, -56, 9.6 * thick, 8.0 * thick, pants, OL, 2.6); }
  if (!(v.noLeg && v.legSide === -1)) { v21Seg(-5.2, -3, -10.4, -29, 11.4 * thick, 9.6 * thick, pantsD, OL, 2.6); v21Seg(-10.4, -29, -6.5, -56, 9.6 * thick, 8.0 * thick, pantsD, OL, 2.6); }
  // 躯干
  v21Poly([[-M.shW * wide, -101], [M.shW * wide, -101], [M.hipW * wide, -57], [-M.hipW * wide, -57]], top, OL, 3.0);
  ctx.fillStyle = topD; ctx.fillRect(-M.shW * wide * 0.85, -101, M.shW * 0.5, 40);
  ctx.fillStyle = 'rgba(96,20,18,0.75)'; ctx.beginPath(); ctx.ellipse(2.6, -78, 7.8, 5.2, 0.2, 0, Math.PI * 2); ctx.fill();
  // 手臂
  if (!(v.noArm && v.armSide === 1)) { v21Seg(M.shW * wide * 0.6, -95, M.shW * wide * 0.6 + 13, -76, 9.6 * thick, 8.3 * thick, skin, OL, 2.6); v21Seg(M.shW * wide * 0.6 + 13, -76, M.shW * wide * 0.6 + 28.6, -82, 8.3 * thick, 7.0 * thick, skinD, OL, 2.6); }
  if (!(v.noArm && v.armSide === -1)) { v21Seg(-M.shW * wide * 0.6, -95, -M.shW * wide * 0.6 - 10.4, -74, 9.6 * thick, 8.3 * thick, skinD, OL, 2.6); v21Seg(-M.shW * wide * 0.6 - 10.4, -74, -M.shW * wide * 0.6 - 26, -68, 8.3 * thick, 7.0 * thick, skinD, OL, 2.6); }
  // 头 / 断头
  if (!v.noHead) v21HeadZombie(z, 2.6, -121, 0.25, { skin, skinD, hair: st.hair, eye: st.eye, jaw: st.jaw }, { open: 0.5, size: 1 });
  else { ctx.fillStyle = '#5a1313'; ctx.beginPath(); ctx.ellipse(2.6, -106, 6.8, 4.2, 0.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
