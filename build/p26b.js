// =====================================================================================
//  v22 美术层 B（p26b）：场景尺度回调 + 安全屋人体尺度重绘与光照 + 提亮调色 + 标签清理
//  只改画法/观感：不改世界坐标、碰撞、交互距离与任何玩法数值。
// =====================================================================================
(function () {
  // ---- 1) 环境尺度回调（v21 放大的道具/建筑回调到与 131px 角色匹配的人体尺度）----
  try { Object.assign(V21_SCALE, { facY: 1.0, prop: 0.92, station: 1.0, interior: 1.06 }); } catch (e) { }

  // ---- 2) 地面文字标签抑制：object 绘制期间，跳过落在脚尖下方的重复名字标签 ----
  let v22Sup = 0;
  const origText = text;
  text = function (str, x, y, col, size, align, weight) {
    if (v22Sup > 0 && y > GY + 11 && y < GY + 46) return;
    return origText(str, x, y, col, size, align, weight);
  };
  const wrapNoLabel = (fn) => function () { v22Sup++; try { return fn.apply(null, arguments); } finally { v22Sup--; } };
  drawNode = wrapNoLabel(drawNode);
  drawFixture = wrapNoLabel(drawFixture);
  // 旧的物件上方「E 徽章」去掉：统一改用底部居中的单个 E 胶囊（drawPrompt），靠近时仅保留柔和高亮
  v6InteractHint = function (x, y, near) {
    if (!near) return;
    v6Glow(x, y, 96, '255,214,106', 0.16 + 0.05 * Math.sin(gameT * 5));
  };
  // 街区出口门框：门高 ≈ 1.4 倍身高（旧 240px → 190px）
  const origExit = v6ExitDoor;
  v6ExitDoor = function (sc) {
    if (!world || world.exitX == null) return;
    const sx = world.exitX * PPM - camX;
    ctx.save(); ctx.translate(sx, GY); ctx.scale(0.82, 0.80); ctx.translate(-sx, -GY);
    try { origExit(sc); } finally { ctx.restore(); }
  };
})();

// =====================================================================================
//  丧尸暗部提亮（保持冷灰腐败色，但不再死黑）
// =====================================================================================
(function () {
  const oStyle = v21ZStyle;
  v21ZStyle = function (z) {
    const o = oStyle(z);
    o.top = v21Mix(o.top, '#7b8b96', 0.17); o.topD = v21Mix(o.topD, '#6b7c88', 0.20);
    o.pants = v21Mix(o.pants, '#7a8792', 0.17); o.pantsD = v21Mix(o.pantsD, '#6a7784', 0.20);
    o.skin = v21Mix(o.skin, '#cfd6d0', 0.10); o.skinD = v21Mix(o.skinD, '#a8b2ae', 0.12);
    return o;
  };
})();

// =====================================================================================
//  安全屋设施重绘（v22）：按 131px 角色校准的人体尺度
//  书桌顶≈腰髋(70px) · 储物柜 118px(略高于肩 107) · 工作台 86px(胸肩之间) · 床 38px · 任务板 150px 顶
//  每个设施：柔和椭圆地面影 + 暖色局部光 + 靠近才出现高亮圈/光晕；不再画地面文字标签
// =====================================================================================
const V22_CH = 131;
function v22StationBase(sx, rx) {
  ctx.fillStyle = 'rgba(2,4,7,0.46)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, rx, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, rx * 0.62, 5.4, 0, 0, Math.PI * 2); ctx.fill();
}
function v22StationNearFx(sx, topY, rx, near) {
  if (!near) return;
  const pul = 0.5 + 0.5 * Math.sin(gameT * 5);
  v6Glow(sx, (topY + GY) * 0.5, Math.max(110, (GY - topY) * 0.9), '255,212,120', 0.13 + 0.05 * pul);
  ctx.save();
  ctx.strokeStyle = `rgba(255,214,106,${0.45 + 0.30 * pul})`; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(sx, GY + 5, rx, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = `rgba(255,214,106,${0.10 + 0.06 * pul})`; ctx.beginPath(); ctx.ellipse(sx, GY + 5, rx, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function v22DrawStation(st) {
  if (st.act === 'npc') return V22_ORIG_STATION && V22_ORIG_STATION(st);
  const sx = st.x * PPM - camX; if (sx < -200 || sx > W + 200) return;
  const near = promptInfo && (promptInfo.act === st.act || (st.act === 'board' && promptInfo.act === 'radio'));
  const OL = 'rgba(4,6,9,0.92)';
  let topY = GY - 120, rx = 72;

  if (st.act === 'bed') {
    // 床：长 150 · 床垫顶 40 · 床头板 68
    rx = 82; topY = GY - 74;
    v22StationBase(sx, rx);
    const lv = facLv('bed'); const cols = ['#584a68', '#46577a', '#3c6868', '#6a5a38', '#7a3c3c'];
    const bc = cols[clamp(lv, 1, 5) - 1];
    // 床架（后腿/床头/床尾）
    v6OutlineRR(sx - 76, GY - 70, 10, 70, 3, '#3c2a1c', 2.6);
    v6OutlineRR(sx + 68, GY - 46, 9, 46, 3, '#33241a', 2.6);
    v6OutlineRR(sx - 74, GY - 42, 146, 11, 2.5, '#4a3524', 2.6);
    // 床垫
    v6OutlineRR(sx - 70, GY - 52, 138, 13, 5, '#b4ad9c', 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(sx - 66, GY - 50, 130, 3.4, 1.8); ctx.fill();
    // 枕头
    v6OutlineRR(sx - 72, GY - 63, 38, 14, 6, '#e2dccb', 2.4);
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; rr(sx - 64, GY - 57, 24, 3.4, 1.6); ctx.fill();
    // 被子（垂到床沿）
    v6Poly([[sx - 32, GY - 55], [sx + 68, GY - 55], [sx + 70, GY - 40], [sx + 68, GY - 22], [sx - 30, GY - 24], [sx - 34, GY - 40]], bc, OL, 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; v6Poly([[sx - 32, GY - 55], [sx + 68, GY - 55], [sx + 69, GY - 48], [sx - 33, GY - 48]], 'rgba(255,255,255,0.10)');
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1.8;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sx - 12 + k * 30, GY - 54); ctx.quadraticCurveTo(sx - 6 + k * 30, GY - 40, sx - 12 + k * 30, GY - 25); ctx.stroke(); }
    // 床下收纳箱
    v6OutlineRR(sx + 18, GY - 16, 40, 15, 3, '#2f3a44', 2.2); ctx.fillStyle = '#c9a24a'; ctx.fillRect(sx + 34, GY - 11, 8, 4);
    // 等级点
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k < lv ? '#ffd66a' : 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(sx - 62 + k * 11, GY - 78, 3.6, 0, Math.PI * 2); ctx.fill(); }
    if (S.rest < 35 || S.hp < maxHp() * 0.4) { ctx.fillStyle = Math.floor(gameT * 2.2) % 2 ? '#ffd66a' : '#ff9a3a'; ctx.beginPath(); ctx.arc(sx + 58, GY - 74, 9, 0, Math.PI * 2); ctx.fill(); text('!', sx + 58, GY - 73, '#2a1a04', 13, 'center', 900); }
  } else if (st.act === 'desk') {
    // 书桌：宽 120 · 桌面高 70（≈腰髋）· 台灯暖光局部
    rx = 66; topY = GY - 118;
    v22StationBase(sx, rx);
    // 椅子（在桌后侧）
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(sx + 46, GY - 40); ctx.lineTo(sx + 46, GY); ctx.moveTo(sx + 66, GY - 40); ctx.lineTo(sx + 66, GY); ctx.stroke();
    ctx.fillStyle = '#4a3a2a'; rr(sx + 42, GY - 44, 28, 6, 2.5); ctx.fill(); rr(sx + 62, GY - 86, 8, 42, 3); ctx.fill();
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx + 66, GY - 44); ctx.lineTo(sx + 64, GY - 84); ctx.stroke();
    // 桌体
    v6OutlineRR(sx - 60, GY - 70, 120, 10, 2.5, '#6a5236', 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(sx - 56, GY - 68.5, 112, 2.6);
    v6OutlineRR(sx - 56, GY - 60, 50, 60, 2.5, '#4b3a2b', 2.6);      // 左抽屉柜
    v6OutlineRR(sx + 44, GY - 60, 12, 60, 2.5, '#4b3a2b', 2.6);      // 右桌腿
    ctx.fillStyle = '#2a2018'; ctx.fillRect(sx - 52, GY - 46, 42, 3); ctx.fillRect(sx - 52, GY - 24, 42, 3);
    ctx.fillStyle = '#c9a24a'; circle(sx - 31, GY - 32, 3.2); ctx.fill(); circle(sx - 31, GY - 10, 3.2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(sx - 6, GY - 60, 50, 60);   // 桌下阴影
    // 台灯 + 局部暖光
    ctx.fillStyle = '#2a3038'; rr(sx - 50, GY - 76, 16, 7, 2.4); ctx.fill(); ctx.fillRect(sx - 44, GY - 102, 3.6, 27);
    v6Poly([[sx - 60, GY - 100], [sx - 28, GY - 100], [sx - 34, GY - 118], [sx - 54, GY - 118]], '#d9b45a', OL, 2.2);
    const lg = ctx.createLinearGradient(0, GY - 100, 0, GY - 40); lg.addColorStop(0, 'rgba(255,214,130,0.30)'); lg.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(sx - 28, GY - 98); ctx.lineTo(sx - 60, GY - 98); ctx.lineTo(sx + 18, GY - 70); ctx.lineTo(sx + 44, GY - 70); ctx.closePath(); ctx.fill();
    v6Glow(sx - 44, GY - 106, 84, '255,206,120', 0.24);
    // 摊开的书 + 杯子
    ctx.fillStyle = '#e8e0c8'; ctx.beginPath(); ctx.moveTo(sx + 2, GY - 72.5); ctx.lineTo(sx + 26, GY - 75.5); ctx.lineTo(sx + 50, GY - 72.5); ctx.lineTo(sx + 48.5, GY - 71.4); ctx.lineTo(sx + 2, GY - 71.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c0a4'; ctx.fillRect(sx + 24.6, GY - 74.4, 2.6, 2.4);
    ctx.fillStyle = '#8a94a0'; rr(sx + 6, GY - 79, 9, 8, 2); ctx.fill();
    if (S.attrPoints > 0 || S.skillPoints > 0) { const b = Math.floor(gameT * 2.2) % 2; ctx.fillStyle = b ? '#ffd66a' : '#ff9a3a'; ctx.beginPath(); ctx.arc(sx + 54, GY - 86, 10, 0, Math.PI * 2); ctx.fill(); text('+', sx + 54, GY - 85, '#2a1a04', 15, 'center', 900); }
  } else if (st.act === 'bench') {
    // 工作台：台面 86（胸肩之间）· 挂板顶 162
    rx = 68; topY = GY - 162;
    v22StationBase(sx, rx);
    // 墙面工具挂板（挂在墙上：柔和投影 + 洞洞板）
    v6OutlineRR(sx - 62, GY - 162, 124, 58, 3, 'rgba(4,6,9,0.5)', 0);
    v6OutlineRR(sx - 60, GY - 160, 120, 56, 3, '#33404a', 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 10; c2++) ctx.fillRect(sx - 54 + c2 * 12, GY - 154 + r * 12, 2.4, 2.4);
    // 挂板工具：扳手 / 锤 / 锯 / 钳
    ctx.fillStyle = '#a8b4c0'; rr(sx - 46, GY - 148, 5, 24, 2.2); ctx.fill(); ctx.beginPath(); ctx.arc(sx - 43.5, GY - 150, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33404a'; ctx.beginPath(); ctx.arc(sx - 43.5, GY - 150, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a47a46'; ctx.fillRect(sx - 26, GY - 150, 4.6, 30); ctx.fillStyle = '#6a7682'; ctx.fillRect(sx - 34, GY - 153, 20, 9);
    ctx.fillStyle = '#9aa6b2'; ctx.beginPath(); ctx.moveTo(sx - 6, GY - 148); ctx.lineTo(sx + 26, GY - 146.6); ctx.lineTo(sx + 30, GY - 138); ctx.lineTo(sx + 26, GY - 142.6); ctx.lineTo(sx - 6, GY - 142.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5573a'; ctx.fillRect(sx + 36, GY - 148, 6, 28); ctx.fillStyle = '#9aa6b2'; ctx.fillRect(sx + 34, GY - 151, 24, 6);
    ctx.fillStyle = '#c9a24a'; rr(sx + 48, GY - 116, 4.6, 12, 1.6); ctx.fill();
    // 工作台（台面 86）
    v6OutlineRR(sx - 64, GY - 86, 128, 11, 3, '#7a5a38', 2.8);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(sx - 60, GY - 84.6, 120, 2.6);
    ctx.fillStyle = '#2a2018'; ctx.fillRect(sx - 58, GY - 25, 116, 4);   // 下层搁板
    for (let k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(150,180,200,0.25)'; rr(sx - 50 + k * 26, GY - 36, 14, 11, 2); ctx.fill(); }
    v6OutlineRR(sx - 58, GY - 75, 12, 75, 2.5, '#4a3826', 2.6); v6OutlineRR(sx + 46, GY - 75, 12, 75, 2.5, '#4a3826', 2.6);
    // 台钳 + 电路板 + 零件
    v6OutlineRR(sx - 54, GY - 100, 24, 15, 2.6, '#5a6670', 2.2); ctx.fillStyle = '#8f9aa6'; ctx.fillRect(sx - 58, GY - 99, 8, 6); ctx.fillRect(sx - 38, GY - 99, 8, 6);
    ctx.fillStyle = '#2e6a4a'; rr(sx - 18, GY - 90, 28, 5, 1.6); ctx.fill(); ctx.fillStyle = '#7fd86a'; ctx.fillRect(sx - 13, GY - 88.6, 4, 2); ctx.fillRect(sx - 4, GY - 88.6, 7, 2);
    ctx.fillStyle = '#b8862a'; rr(sx + 16, GY - 91, 18, 6.4, 1.6); ctx.fill(); ctx.fillStyle = '#8a9098'; rr(sx + 38, GY - 93, 12, 8.6, 1.6); ctx.fill();
    const lv = facLv('workbench'); for (let k = 0; k < 5; k++) { ctx.fillStyle = k < lv ? '#ffd66a' : 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(sx - 38 + k * 19, GY - 170, 3.8, 0, Math.PI * 2); ctx.fill(); }
    v6Glow(sx, GY - 110, 96, '255,206,110', 0.12);
  } else if (st.act === 'stash') {
    // 储物箱：双门钢柜 高 118（略高于肩 107）· 宽 92 + 旁侧箱堆
    rx = 84; topY = GY - 132;
    v22StationBase(sx, rx);
    v6OutlineRR(sx - 46, GY - 118, 92, 118, 3.4, '#3e4f5c', 2.8);
    ctx.fillStyle = v6Grad(0, GY - 118, 0, GY, [[0, 'rgba(255,255,255,0.14)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.30)']]); rr(sx - 46, GY - 118, 92, 118, 3.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(sx - 42, GY - 116, 12, 114);
    ctx.strokeStyle = OL; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(sx, GY - 115); ctx.lineTo(sx, GY - 3); ctx.stroke();
    for (let r = 0; r < 4; r++) { ctx.fillStyle = 'rgba(0,0,0,0.36)'; rr(sx - 40, GY - 108 + r * 26, 32, 4, 1.6); ctx.fill(); rr(sx + 8, GY - 108 + r * 26, 32, 4, 1.6); ctx.fill(); }
    ctx.fillStyle = '#c9a24a'; circle(sx - 9, GY - 62, 6.6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke(); ctx.fillStyle = '#2a2218'; circle(sx - 9, GY - 62, 2.4); ctx.fill();
    ctx.fillStyle = '#aab6c2'; rr(sx + 5, GY - 74, 5.4, 24, 2.2); ctx.fill(); rr(sx - 10.4, GY - 74, 5.4, 24, 2.2); ctx.fill();
    // 箱堆（容量越大堆越高；每箱 26×22）
    const lv = facLv('storage'); const boxes = Math.min(7, 1 + lv);
    for (let k = 0; k < boxes; k++) { const bx = sx + 52 + (k % 2) * 24, by = GY - 22 - Math.floor(k / 2) * 21; v6OutlineRR(bx, by, 24, 22, 2.6, ['#8a6a42', '#7a5a3a', '#96764e'][k % 3], 2.2); ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(bx + 10, by, 4, 22); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(bx + 2, by + 2, 20, 2.4); }
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k < lv ? '#ffd66a' : 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(sx - 26 + k * 13, GY - 128, 3.8, 0, Math.PI * 2); ctx.fill(); }
  } else if (st.act === 'board') {
    // 任务板：软木板 116×62 顶 150 + 支架 + 无线电小搁板
    rx = 66; topY = GY - 152;
    v22StationBase(sx, rx);
    ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 5; ctx.beginPath();
    ctx.moveTo(sx - 50, GY - 88); ctx.lineTo(sx - 58, GY); ctx.moveTo(sx + 50, GY - 88); ctx.lineTo(sx + 58, GY);
    ctx.moveTo(sx - 50, GY - 60); ctx.lineTo(sx + 50, GY - 60); ctx.stroke();
    v6OutlineRR(sx - 60, GY - 150, 120, 64, 5, '#5c4026', 2.8);
    ctx.fillStyle = '#8a6a42'; rr(sx - 55, GY - 145, 110, 54, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 34; k++) { const r = v6Seed('cork' + k); ctx.fillRect(sx - 53 + r() * 106, GY - 143 + r() * 50, 2.4, 2.4); }
    const notes = [['-44', '-136', '#e8e0c8', 0.9], ['-14', '-130', '#f0e6b0', 0.85], ['20', '-138', '#e0e8f0', 0.9], ['40', '-122', '#f0d8d0', 0.85], ['-30', '-108', '#e8e0c8', 0.9], ['6', '-104', '#dfeede', 0.9]];
    for (const [nx, ny, c2, sc] of notes) { ctx.save(); ctx.translate(sx + +nx, GY + +ny); ctx.rotate(((nx.charCodeAt(0) % 5) - 2) * 0.04); ctx.fillStyle = c2; ctx.fillRect(0, 0, 22 * sc, 19 * sc); ctx.fillStyle = 'rgba(40,40,40,0.5)'; ctx.fillRect(3, 3, 14, 1.6); ctx.fillRect(3, 7, 11, 1.6); ctx.fillStyle = '#c0392b'; circle(11 * sc, 2.4, 2); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = 'rgba(200,50,40,0.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx - 36, GY - 134); ctx.lineTo(sx - 6, GY - 127); ctx.lineTo(sx + 30, GY - 137); ctx.stroke();
    // 无线电（下层搁板）
    ctx.fillStyle = '#3a2c1e'; ctx.fillRect(sx - 46, GY - 60, 56, 6); ctx.fillStyle = '#2a2018'; ctx.fillRect(sx - 42, GY - 54, 5, 54); ctx.fillRect(sx + 4, GY - 54, 5, 54);
    v6OutlineRR(sx - 38, GY - 86, 36, 26, 3.4, '#4a5560', 2.4);
    ctx.fillStyle = '#12181e'; rr(sx - 33, GY - 81, 17, 9, 1.6); ctx.fill(); ctx.fillStyle = Math.floor(gameT * 2) % 2 ? '#7fe0a0' : '#3a8a5a'; ctx.fillRect(sx - 31.4, GY - 79.4, 14, 6); ctx.fill();
    ctx.fillStyle = '#c9a24a'; circle(sx - 10, GY - 71, 4); ctx.fill();
    ctx.strokeStyle = '#9aa6b2'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(sx - 6, GY - 86); ctx.lineTo(sx + 4, GY - 124); ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,106,0.85)'; circle(sx + 4.4, GY - 126, 3); ctx.fill();
    for (let k = 0; k < 2; k++) { const p = ((gameT * 0.7 + k * 0.5) % 1); ctx.strokeStyle = `rgba(255,214,106,${0.5 * (1 - p)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + 4.4, GY - 126, 5 + p * 16, -2.4, -0.8); ctx.stroke(); }
    if (S.quests && S.quests.some(q => !q.claimed) && S.quests.some(q => q.prog >= q.need)) { ctx.fillStyle = Math.floor(gameT * 2.2) % 2 ? '#ffd66a' : '#ff9a3a'; ctx.beginPath(); ctx.arc(sx + 52, GY - 158, 9, 0, Math.PI * 2); ctx.fill(); text('!', sx + 52, GY - 157, '#2a1a04', 13, 'center', 900); }
  } else {
    return V22_ORIG_STATION && V22_ORIG_STATION(st);
  }
  v22StationNearFx(sx, topY, rx, near);
}
(function () {
  if (typeof drawStation === 'function' && !window.__V22_ORIG_STATION) {
    window.__V22_ORIG_STATION = drawStation;
    window.V22_ORIG_STATION = drawStation;
    drawStation = v22DrawStation;
  }
})();

// =====================================================================================
//  安全屋光照：暖色顶灯 + 台灯局部光 + 窗外冷蓝补光（叠加在 v9SafehouseLight 之后）
// =====================================================================================
(function () {
  if (typeof v9SafehouseLight === 'function') {
    const origLight = v9SafehouseLight;
    v9SafehouseLight = function () {
      const r = origLight();
      try {
        const th = THEMES && (THEMES[S.weather] || THEMES.clear) || {};
        // 冷蓝窗外补光：窗口 (1.55*PPM) 向右扩散
        const wx = 1.55 * PPM - camX + 72, wy = GY - 3.6 * PPM + 72;
        let cg = ctx.createLinearGradient(wx - 60, wy, wx + 560, wy + 120);
        cg.addColorStop(0, 'rgba(120,170,240,0.20)'); cg.addColorStop(0.5, 'rgba(100,150,220,0.09)'); cg.addColorStop(1, 'rgba(100,150,220,0)');
        ctx.fillStyle = cg; ctx.fillRect(Math.max(0, wx - 80), Math.max(0, wy - 120), 640, GY - wy + 160);
        v6Glow(wx, wy, 240, '150,190,245', 0.16);
        // 暖色顶灯（吊灯 sx=8.3*PPM，灯罩 y≈140）：大范围暖光 + 光锥
        const lx = 8.3 * PPM - camX, ly = 148;
        v6Glow(lx, ly + 20, 460, '255,196,120', 0.20);
        ctx.save();
        let wg = ctx.createLinearGradient(lx, ly, lx, GY + 20);
        wg.addColorStop(0, 'rgba(255,200,124,0.16)'); wg.addColorStop(1, 'rgba(255,200,124,0.02)');
        ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(lx - 40, ly); ctx.lineTo(lx + 40, ly); ctx.lineTo(lx + 330, GY + 40); ctx.lineTo(lx - 330, GY + 40); ctx.closePath(); ctx.fill();
        ctx.restore();
        // 地面暖光池（吊灯正下方）
        const pg = ctx.createRadialGradient(lx, GY + 20, 10, lx, GY + 20, 260);
        pg.addColorStop(0, 'rgba(255,204,130,0.20)'); pg.addColorStop(1, 'rgba(255,204,130,0)');
        ctx.save(); ctx.translate(lx, GY + 20); ctx.scale(1, 0.22); ctx.translate(-lx, -(GY + 20)); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(lx, GY + 20, 260, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      } catch (e) { }
      return r;
    };
  }
})();

// =====================================================================================
//  提亮调色（v22）：替换 v21 的压暗罩色 —— 暗部 screen 提亮 + 轻冷灰蓝 + 轻暗角
// =====================================================================================
const V22_GRADE = { cv: null, w: 0, h: 0 };
function v22GradeSprite() {
  if (V22_GRADE.cv && V22_GRADE.w === W && V22_GRADE.h === H) return V22_GRADE.cv;
  const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H); const g = c.getContext('2d');
  // 1) screen 提亮暗部（冷灰蓝光膜：暗部 +25~35%，亮部几乎不变）
  g.globalCompositeOperation = 'screen';
  let lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, 'rgba(74,98,124,0.42)'); lg.addColorStop(0.45, 'rgba(84,104,122,0.34)'); lg.addColorStop(0.8, 'rgba(96,100,104,0.30)'); lg.addColorStop(1, 'rgba(58,70,84,0.36)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // 地平线附近冷雾带（更亮、更柔）
  lg = g.createLinearGradient(0, GY - 230, 0, GY + 50);
  lg.addColorStop(0, 'rgba(70,96,120,0)'); lg.addColorStop(0.6, 'rgba(74,100,124,0.24)'); lg.addColorStop(1, 'rgba(40,50,62,0.04)');
  g.fillStyle = lg; g.fillRect(0, GY - 230, W, 280);
  // 2) 轻冷灰蓝罩色（保持降饱和，不再压黑）
  g.globalCompositeOperation = 'source-over';
  lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, 'rgba(16,26,40,0.13)'); lg.addColorStop(0.5, 'rgba(18,28,40,0.07)'); lg.addColorStop(1, 'rgba(10,14,20,0.15)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // 3) 柔和暗角（0.52 → 0.26）
  let rg = g.createRadialGradient(W / 2, H * 0.52, H * 0.46, W / 2, H * 0.52, Math.max(W, H) * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(4,7,12,0.28)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // 4) 胶片噪点（粗粝感）
  g.globalAlpha = 0.045; g.fillStyle = '#c8d2dc';
  for (let i = 0; i < 240; i++) g.fillRect((i * 73.13) % W, (i * 197.7) % H, 1 + (i % 2), 1 + (i % 3));
  g.globalAlpha = 1;
  V22_GRADE.cv = c; V22_GRADE.w = W; V22_GRADE.h = H;
  return c;
}
function v22DrawGrade() {
  ctx.save(); ctx.drawImage(v22GradeSprite(), 0, 0, W, H);
  // 受击方向红边（左/右半屏径向血红）
  if ((P.v21HurtT || 0) > 0) {
    const k = clamp(P.v21HurtT / 0.34, 0, 1); const side = (P.v21HurtDir || 0) <= 0 ? 1 : 0;
    const x0 = side ? W : 0, x1 = side ? W - 340 : 340;
    const rg = ctx.createLinearGradient(x0, 0, x1, 0);
    rg.addColorStop(0, `rgba(196,36,26,${0.46 * k})`); rg.addColorStop(1, 'rgba(196,36,26,0)');
    ctx.fillStyle = rg; ctx.fillRect(side ? W - 340 : 0, 0, 340, H);
  }
  ctx.restore();
}
v21DrawGrade = v22DrawGrade;

// =====================================================================================
//  地面掉落物：额外加一圈柔和高亮环 + 暖色微光，便于一眼分辨
// =====================================================================================
(function () {
  const prevFX = drawWorldFX;
  drawWorldFX = function () {
    const r = prevFX();
    try {
      if (world && S.sceneId !== 'safehouse') {
        for (const d of FX.drops || []) {
          const dsx = d.x * PPM - camX; if (dsx < -60 || dsx > W + 60) continue;
          const pul = 0.55 + 0.45 * Math.sin(gameT * 4 + d.x * 3);
          ctx.save();
          ctx.strokeStyle = `rgba(255,222,140,${0.22 + 0.22 * pul})`; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(dsx, GY + 7, 18, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
          const g = ctx.createRadialGradient(dsx, GY - d.y * PPM - 14, 2, dsx, GY - d.y * PPM - 14, 30);
          g.addColorStop(0, `rgba(255,226,150,${0.15 * pul})`); g.addColorStop(1, 'rgba(255,226,150,0)');
          ctx.fillStyle = g; ctx.fillRect(dsx - 30, GY - d.y * PPM - 44, 60, 60);
          ctx.restore();
        }
      }
    } catch (e) { }
    return r;
  };
})();

(function () {
  if (typeof window !== 'undefined' && window.__UC) {
    Object.assign(window.__UC, { V22_GRADE, V22_CH, v22GradeSprite, v22DrawGrade, v22DrawStation, drawStation, drawNode, drawFixture, v6ExitDoor, v21ZStyle, text });
  }
})();