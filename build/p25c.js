// =====================================================================================
//  v21 美术层 C（p25c）：场景尺度（建筑立面/货架/车辆/路灯/门窗/室内设施放大）+ 冷灰蓝夜色调色
//    + 受击方向红边 + 镜头方向震动 + __UC 导出（全部运行时钩子，不改存档与玩法数值）
// =====================================================================================
const V21_SCALE = { facY: 1.24, prop: 1.22, station: 1.12, interior: 1.16 };

// 以 (sx, GY) 为锚点放大绘制（底边/落点不动，不改变世界坐标、碰撞与交互点）
function v21ScaledDraw(sx, kx, ky, fn) {
  ctx.save();
  ctx.translate(sx, GY); ctx.scale(kx, ky); ctx.translate(-sx, -GY);
  try { fn(); } finally { ctx.restore(); }
}

(function () {
  // 1) 建筑立面：纵向 1.24（更高的楼体与门窗 → 街区更有压迫感；横向位置不变，不影响出口对齐）
  const origFac = v6Facades;
  v6Facades = function (sc, th) {
    ctx.save(); ctx.translate(0, GY); ctx.scale(1.0, V21_SCALE.facY); ctx.translate(0, -GY);
    const r = origFac(sc, th);
    // 破旧磨损纹理：墙面水渍 / 锈蚀 / 裂缝（确定性、随相机滚动）
    try {
      if (typeof v6EachWorld === 'function') {
        v6EachWorld('v21grime' + (sc && sc.id || ''), 150, (i, sx, rng) => {
          if (sx < -200 || sx > W + 200) return;
          const top = GY - (330 + rng() * 260), len = 70 + rng() * 160, w = 6 + rng() * 20;
          const gg = ctx.createLinearGradient(0, top, 0, top + len);
          gg.addColorStop(0, 'rgba(10,14,16,0.42)'); gg.addColorStop(1, 'rgba(10,14,16,0)');
          ctx.fillStyle = gg; ctx.fillRect(sx, top, w, len);
          if (rng() < 0.55) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '122,74,44' : '60,92,80'},${0.14 + rng() * 0.14})`; ctx.beginPath(); ctx.ellipse(sx + rng() * 60 - 30, GY - 26 - rng() * 46, 20 + rng() * 46, 10 + rng() * 22, rng() * 0.6, 0, Math.PI * 2); ctx.fill(); }
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx + 40, top + 30); ctx.lineTo(sx + 46 + rng() * 14, top + 80); ctx.lineTo(sx + 38 + rng() * 20, top + 130); ctx.stroke();
        });
      }
    } catch (e) { }
    ctx.restore(); return r;
  };
  // 2) 节点/货架/柜体/卷帘门 等：以节点屏幕位置为锚，放大 1.22
  const origNode = drawNode;
  drawNode = function (n) { const sx = n.x * PPM - camX; return v21ScaledDraw(sx, V21_SCALE.prop, V21_SCALE.prop, () => origNode(n)); };
  // 3) 车辆/油桶/路灯/售货机 等场景物件：以物件位置为锚，放大 1.22
  const origFix = drawFixture;
  drawFixture = function (f) { const sx = f.x * PPM - camX; return v21ScaledDraw(sx, V21_SCALE.prop, V21_SCALE.prop, () => origFix(f)); };
  // 4) 安全屋设施（工作台/灶台/医疗台/床…）：放大 1.18
  const origSt = drawStation;
  drawStation = function (st) {
    if (st.act === 'npc') return origSt(st);
    const sx = st.x * PPM - camX; if (sx < -320 || sx > W + 320) return origSt(st);
    return v21ScaledDraw(sx, V21_SCALE.station, V21_SCALE.station, () => origSt(st));
  };
  // 5) 商人 / 室内门
  if (typeof v5DrawMerchant === 'function') {
    const origM = v5DrawMerchant;
    v5DrawMerchant = function (m) { const sx = (m.x != null ? m.x : 0) * PPM - camX; return v21ScaledDraw(sx, V21_SCALE.prop, V21_SCALE.prop, () => origM(m)); };
  }
  // 6) 更强的前后景遮挡：在原有前景剪影之上，再叠一层更近的稀疏遮挡物（视差 1.45，偶发遮到脚踝/路沿）
  if (typeof v6Foreground === 'function') {
    const origFG = v6Foreground;
    v6Foreground = function (sc, th) {
      const r = origFG(sc, th);
      try {
        if (th && typeof v6EachPar === 'function') {
          v6EachPar('v21fg' + (sc && sc.id || ''), 620, 1.45, (i, sx, rng) => {
            if (sx < -260 || sx > W + 260) return;
            const k = rng();
            ctx.save(); ctx.fillStyle = th.fg || '#05070a'; ctx.globalAlpha = 0.94;
            if (k < 0.34) {            // 铁丝网围栏立柱 + 顶栏（遮到小腿高度）
              const hgt = 150 + rng() * 50;
              ctx.fillRect(sx, H - hgt, 9, hgt); ctx.fillRect(sx + 118, H - hgt + 8, 9, hgt - 8);
              ctx.fillRect(sx - 6, H - hgt + 2, 140, 7); ctx.fillRect(sx - 6, H - hgt + 40, 132, 4);
              ctx.strokeStyle = th.fg || '#05070a'; ctx.lineWidth = 2.4;
              for (let j = 0; j < 7; j++) { const xx = sx + 8 + j * 17; ctx.beginPath(); ctx.moveTo(xx, H - hgt + 6); ctx.lineTo(xx + (j % 2 ? 14 : -14), H - 4); ctx.stroke(); }
            } else if (k < 0.62) {     // 齐腰灌木 / 杂草剪影
              for (let j = 0; j < 11; j++) { const bx = sx + j * 13; ctx.beginPath(); ctx.ellipse(bx, H - 16 - (j % 3) * 10, 16 + rng() * 12, 46 + rng() * 34, (rng() - 0.5) * 0.3, 0, Math.PI * 2); ctx.fill(); }
            } else if (k < 0.84) {     // 路灯底座 / 消防栓 / 垃圾箱剪影（近景）
              const w2 = 78 + rng() * 30, h2 = 150 + rng() * 44;
              ctx.fillRect(sx, H - h2, w2, h2); ctx.fillRect(sx - 8, H - h2, w2 + 16, 10);
              ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(sx + 6, H - h2 + 12, w2 * 0.34, h2 - 18);
            } else {                    // 垂落电缆 / 断线
              ctx.strokeStyle = th.fg || '#05070a'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(sx, 0); ctx.quadraticCurveTo(sx + 30, 120 + rng() * 60, sx + 80, 60 + rng() * 40); ctx.stroke(); ctx.lineCap = 'butt';
            }
            ctx.restore();
          });
        }
      } catch (e) { }
      return r;
    };
  }
})();

// =====================================================================================
//  冷灰蓝夜景调色 + 受击方向红边
// =====================================================================================
const V21_GRADE = { cv: null, w: 0, h: 0 };
function v21GradeSprite() {
  if (V21_GRADE.cv && V21_GRADE.w === W && V21_GRADE.h === H) return V21_GRADE.cv;
  const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H); const g = c.getContext('2d');
  // 冷灰蓝整体罩色（上方更冷，压暗饱和与暖色糖果感）
  let lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, 'rgba(16,26,40,0.34)'); lg.addColorStop(0.45, 'rgba(20,30,42,0.20)'); lg.addColorStop(0.8, 'rgba(26,30,34,0.14)'); lg.addColorStop(1, 'rgba(10,12,16,0.30)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // 夜雾（地平线附近冷雾带）
  lg = g.createLinearGradient(0, GY - 210, 0, GY + 40);
  lg.addColorStop(0, 'rgba(40,58,74,0)'); lg.addColorStop(0.6, 'rgba(46,64,80,0.16)'); lg.addColorStop(1, 'rgba(24,30,38,0.04)');
  g.fillStyle = lg; g.fillRect(0, GY - 210, W, 250);
  // 四角暗角
  let rg = g.createRadialGradient(W / 2, H * 0.52, H * 0.36, W / 2, H * 0.52, Math.max(W, H) * 0.74);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(2,4,8,0.52)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // 胶片噪点/划痕（极淡，增加粗粝感）
  g.globalAlpha = 0.05; g.fillStyle = '#c8d2dc';
  for (let i = 0; i < 260; i++) { g.fillRect((i * 73.13) % W, (i * 197.7) % H, 1 + (i % 2), 1 + (i % 3)); }
  g.globalAlpha = 1;
  V21_GRADE.cv = c; V21_GRADE.w = W; V21_GRADE.h = H;
  return c;
}
function v21DrawGrade() {
  ctx.save(); ctx.drawImage(v21GradeSprite(), 0, 0, W, H);
  // 受击方向红边（左/右半屏径向血红）
  if ((P.v21HurtT || 0) > 0) {
    const k = clamp(P.v21HurtT / 0.34, 0, 1); const side = (P.v21HurtDir || 0) <= 0 ? 1 : 0;   // 被推向左侧 → 来袭方向在右边
    const x0 = side ? W : 0, x1 = side ? W - 340 : 340;
    const rg = ctx.createLinearGradient(x0, 0, x1, 0);
    rg.addColorStop(0, `rgba(196,36,26,${0.46 * k})`); rg.addColorStop(1, 'rgba(196,36,26,0)');
    ctx.fillStyle = rg; ctx.fillRect(side ? W - 340 : 0, 0, 340, H);
  }
  ctx.restore();
}
(function () {
  const origPrompt = drawPrompt;
  drawPrompt = function () { const r = origPrompt(); try { if (S.phase === 'playing' && !S.panel) v21DrawGrade(); } catch (e) { } return r; };
})();

// 镜头方向震动：在相机最终位置叠加短促定向偏移（不改 V6C 目标，不产生漂移）
(function () {
  const origCam = v6Camera;
  v6Camera = function (dt) {
    const r = origCam(dt);
    try { if (V21.kx && world) { const maxCam = Math.max(0, world.len * PPM - W); camX = clamp(camX + V21.kx, 0, maxCam); } } catch (e) { }
    return r;
  };
})();

// 旧 v9 倒地绘制由新 v21DrawZombie 接管 → 旧函数禁用
v9DrawKnocked = function () { return false; };

// 切换新画法入口（运行时重赋值）
drawPlayer = v21DrawPlayer;
drawZombie = v21DrawZombie;
drawZombieCorpse = v21DrawZombieCorpse;

// ---- 导出给测试/调试 ----
(function () {
  if (typeof window !== 'undefined' && window.__UC) {
    Object.assign(window.__UC, {
      V21, V21B, V21_CAPS, V21_SCALE, V21_ZBODY, V21_ZPAL, V21_GRADE, v21Update, v21DrawGore, v21SpawnGib, v21Ensure, v21ZStyle, v21ZPixelH, v21WeaponInfo, v21DrawZombie, v21DrawPlayer,
      v21DecideDismember, v21Mist, v21BloodBurst, v21SplatDecal, drawPlayer: v21DrawPlayer, drawZombie: v21DrawZombie, drawZombieCorpse: v21DrawZombieCorpse,
      damageZombie, updateZombie, hurtPlayer, gunAttack, meleeAttack, enterScene, drawPrompt, v9DrawKnocked, v21DrawZombieStanding, v21DrawCrawler, v21HeadPlayer, v21HeadZombie,
      v21DebugHit(id, gun) { V7_HIT = id; if (gun) V21.lastGun = gun; }
    });
  }
})();