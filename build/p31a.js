// =====================================================================================
//  v27 美术融合层（p31a）：AI 背景融合/视差 + 一次性像素色彩分级 + 局部光照与湿地面
//                           + 交互物/安全屋协调 + 角色环境光 + 脚步音效 + 音量设置
//  只覆盖渲染与音频表现，不改任何玩法/数值/存档结构。
// =====================================================================================
(function () {
  const U = (typeof window !== 'undefined' && window.__UC) || {};
  const V26 = U.v26 || {};
  const V27D = { cfg: {}, safe: null, grade: null, built: 0 };

  // ---------- 1) 场景背景配置：地面线 %、缩放 zoom（1.0 = 整图正好一屏高，不放大）、视差 par、局部光源 ----------
  // 光源：[fx, fy, 半径, 'r,g,b', alpha]（fx/fy 为单张背景图内的比例坐标；镜像平铺时自动翻转）
  const V27_SC = {
    market: { gy: 0.790, zoom: 1.08, par: 0.84, tone: 'out', lights: [[0.055, 0.10, 160, '190,225,240', 0.30], [0.44, 0.50, 215, '255,236,200', 0.20], [0.63, 0.52, 150, '210,232,235', 0.12], [0.83, 0.30, 120, '150,200,235', 0.16]] },
    hardware: { gy: 0.795, zoom: 1.08, par: 0.84, tone: 'out', lights: [[0.135, 0.14, 175, '255,206,140', 0.28], [0.42, 0.55, 190, '255,215,160', 0.14], [0.62, 0.40, 130, '150,200,220', 0.10]] },
    police: { gy: 0.800, zoom: 1.08, par: 0.84, tone: 'out', lights: [[0.235, 0.62, 120, '110,165,255', 0.30], [0.275, 0.62, 70, '255,90,80', 0.22], [0.86, 0.12, 150, '180,215,240', 0.22], [0.55, 0.45, 170, '165,200,220', 0.08]] },
    hospital: { gy: 0.795, zoom: 1.08, par: 0.84, tone: 'out', lights: [[0.47, 0.44, 140, '190,235,220', 0.22], [0.45, 0.62, 190, '255,225,170', 0.20], [0.12, 0.30, 120, '150,190,220', 0.10]] },
    checkpoint: { gy: 0.800, zoom: 1.08, par: 0.84, tone: 'out', lights: [[0.60, 0.27, 210, '210,230,245', 0.30], [0.62, 0.42, 120, '190,220,245', 0.14], [0.15, 0.55, 140, '255,200,150', 0.07]] },
    market_in: { gy: 0.800, zoom: 1.06, par: 0.90, tone: 'in', lights: [[0.62, 0.16, 200, '200,235,240', 0.24], [0.86, 0.34, 140, '200,235,240', 0.18], [0.50, 0.46, 150, '90,150,220', 0.18]] },
    hardware_in: { gy: 0.800, zoom: 1.06, par: 0.90, tone: 'in', lights: [[0.42, 0.42, 200, '170,210,230', 0.22], [0.58, 0.20, 140, '255,210,150', 0.14]] },
    police_in: { gy: 0.800, zoom: 1.06, par: 0.90, tone: 'in', lights: [[0.34, 0.13, 190, '205,235,240', 0.22], [0.60, 0.19, 170, '205,235,240', 0.20], [0.22, 0.46, 150, '90,140,220', 0.15]] },
    hospital_in: { gy: 0.800, zoom: 1.06, par: 0.90, tone: 'in', lights: [[0.20, 0.44, 140, '120,235,150', 0.22], [0.80, 0.42, 140, '120,235,150', 0.20], [0.50, 0.16, 180, '190,225,230', 0.15]] },
    checkpoint_in: { gy: 0.800, zoom: 1.06, par: 0.90, tone: 'in', lights: [[0.22, 0.36, 110, '255,80,70', 0.22], [0.40, 0.30, 110, '255,80,70', 0.20], [0.52, 0.16, 170, '180,210,225', 0.13], [0.64, 0.52, 110, '110,235,150', 0.18]] },
    safehouse: { gy: 0.800, zoom: 1.06, tone: 'warm', lights: [[0.24, 0.50, 250, '255,196,120', 0.13], [0.47, 0.55, 310, '255,196,120', 0.15], [0.56, 0.30, 270, '110,160,240', 0.16], [0.82, 0.45, 250, '255,190,120', 0.09]] }
  };
  const V27_DEF = { gy: 0.80, zoom: 1.06, par: 0.88, tone: 'out', lights: [] };
  function v27Cfg(id) {
    if (V27D.cfg[id]) return V27D.cfg[id];
    const c = Object.assign({}, V27_DEF, V27_SC[id] || {});
    V27D.cfg[id] = c; return c;
  }
  function v27BgImg(id) { try { return (V26 && V26.bgImg) ? V26.bgImg(id) : null; } catch (e) { return null; } }

  // ---------- 2) 一次性像素色彩分级（烘焙时执行，不进逐帧循环） ----------
  // 暗部 → 冷青黑/深蓝灰；中间调 → 脏灰褐；高光 → 冷青白；降饱和 + 提对比 + 压黑位
  const V27_TONE = {
    out: { sat: 0.80, con: 1.22, piv: 0.36, cLo: 0.11, cMul: 0.66, lift: 7, shR: 10, shG: 26, shB: 40, shAmt: 0.44, midR: 78, midG: 64, midB: 50, midAmt: 0.13, hiR: 186, hiG: 222, hiB: 234, hiAmt: 0.22 },
    in: { sat: 0.78, con: 1.20, piv: 0.36, cLo: 0.11, cMul: 0.68, lift: 8, shR: 8, shG: 22, shB: 34, shAmt: 0.38, midR: 80, midG: 68, midB: 54, midAmt: 0.12, hiR: 196, hiG: 226, hiB: 226, hiAmt: 0.24 },
    warm: { sat: 0.70, con: 1.18, piv: 0.36, cLo: 0.10, cMul: 0.64, lift: 6, shR: 12, shG: 30, shB: 52, shAmt: 0.46, midR: 52, midG: 62, midB: 78, midAmt: 0.36, hiR: 226, hiG: 212, hiB: 196, hiAmt: 0.10 },
    prop: { sat: 0.34, con: 1.16, piv: 0.42, cLo: 0.16, cMul: 0.52, lift: 0, shR: 8, shG: 20, shB: 30, shAmt: 0.42, midR: 50, midG: 46, midB: 40, midAmt: 0.26, hiR: 124, hiG: 138, hiB: 144, hiAmt: 0.20 }
,
    station: { sat: 0.56, con: 1.08, piv: 0.42, cLo: 0.05, cMul: 0.92, lift: 0, mul: 0.74, shR: 22, shG: 30, shB: 44, shAmt: 0.22, midR: 98, midG: 88, midB: 76, midAmt: 0.16, hiR: 212, hiG: 196, hiB: 170, hiAmt: 0.14 }
  };
  function v27GradeCanvas(cv, tone) {
    try {
      const g = cv.getContext('2d'); const w = cv.width, h = cv.height;
      if (!w || !h) return;
      const img = g.getImageData(0, 0, w, h); const d = img.data;
      const T = (typeof tone === 'string') ? V27_TONE[tone] : tone; if (!T) return;
      const sat = T.sat, con = T.con, piv = T.piv, cLo = T.cLo, cMul = T.cMul, lift = T.lift;
      const kG = new Float32Array(256), kS = new Float32Array(256), kM = new Float32Array(256), kH = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        let y = i / 255; y = piv + (y - piv) * con; if (y < 0) y = 0; else if (y > 1) y = 1;
        if (y < cLo) y *= cMul;
        y = y + (lift / 255) * (1 - y); if (y < 0) y = 0; if (y > 1) y = 1;
        kG[i] = y * 255 / (i + 0.6) * (T.mul === undefined ? 1 : T.mul);
        const sw = 1 - Math.min(1, y * 2.6); kS[i] = T.shAmt * sw * sw;
        kM[i] = T.midAmt * 4 * y * (1 - y);
        const hw = Math.max(0, (y - 0.58) / 0.42); kH[i] = T.hiAmt * hw * hw * (3 - 2 * hw);
      }
      const shR = T.shR, shG = T.shG, shB = T.shB, mdR = T.midR, mdG = T.midG, mdB = T.midB, hiR = T.hiR, hiG = T.hiG, hiB = T.hiB;
      for (let p = 0, n = d.length; p < n; p += 4) {
        if (d[p + 3] < 6) continue;
        let r = d[p], gg = d[p + 1], b = d[p + 2];
        const l = 0.299 * r + 0.587 * gg + 0.114 * b;
        r = l + (r - l) * sat; gg = l + (gg - l) * sat; b = l + (b - l) * sat;
        let li = (0.299 * r + 0.587 * gg + 0.114 * b) | 0; if (li < 0) li = 0; else if (li > 255) li = 255;
        const gain = kG[li]; r *= gain; gg *= gain; b *= gain;
        const sa = kS[li], ma = kM[li], ha = kH[li];
        r = r + (shR - r) * sa + (mdR - r) * ma + (hiR - r) * ha;
        gg = gg + (shG - gg) * sa + (mdG - gg) * ma + (hiG - gg) * ha;
        b = b + (shB - b) * sa + (mdB - b) * ma + (hiB - b) * ha;
        d[p] = r < 0 ? 0 : r > 255 ? 255 : r; d[p + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg; d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      }
      g.putImageData(img, 0, 0);
    } catch (e) { console.error('[v27 grade]', e); }
  }

  // ---------- 3) 背景图层：镜像无缝平铺 + 可控 cover 裁剪（按 gy 对齐地面线 GY） ----------
  function v27PaintBgLayer(sc, cfg) {
    const img = v27BgImg(sc.id); if (!img) return false;
    const dh = H * cfg.zoom, dw = dh * img.width / img.height;
    const top = GY - cfg.gy * dh;
    const base = camX * cfg.par;
    const i0 = Math.floor(base / dw) - 1, i1 = Math.floor((base + W) / dw) + 1;
    for (let i = i0; i <= i1; i++) {
      const x0 = i * dw - base;
      try {
        if (i & 1) { ctx.save(); ctx.translate(x0 + dw, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, img.width, img.height, 0, top, dw, dh); ctx.restore(); }
        else ctx.drawImage(img, 0, 0, img.width, img.height, x0, top, dw, dh);
      } catch (e) { }
    }
    return true;
  }
  // 烘焙后在背景条带上叠加：远景冷雾（只贴地平线）+ 局部光源（路灯/室内灯）+ 地面光池
  function v27PostBg(cv, sc, cfg, img) {
    const g = cv.getContext('2d'); const sw = cv.width / dpr;
    const dh = H * cfg.zoom, dw = dh * img.width / img.height, top = GY - cfg.gy * dh;
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!sc.interior) {
      const fg = g.createLinearGradient(0, GY - 230, 0, GY + 10);
      fg.addColorStop(0, 'rgba(58,88,108,0)'); fg.addColorStop(0.62, 'rgba(54,84,104,0.17)'); fg.addColorStop(1, 'rgba(20,32,44,0.02)');
      g.fillStyle = fg; g.fillRect(0, GY - 230, sw, 240);
    }
    const L = cfg.lights || [];
    if (L.length) {
      g.globalCompositeOperation = 'lighter';
      const i1 = Math.floor(sw / dw) + 1;
      for (let i = 0; i <= i1; i++) {
        for (let j = 0; j < L.length; j++) {
          const fx = (i & 1) ? 1 - L[j][0] : L[j][0];
          const Lx = (i + fx) * dw, Ly = top + L[j][1] * dh, r = L[j][2], col = L[j][3], a = L[j][4];
          if (Lx < -r || Lx > sw + r) continue;
          const rg = g.createRadialGradient(Lx, Ly, 0, Lx, Ly, r);
          rg.addColorStop(0, 'rgba(' + col + ',' + a + ')'); rg.addColorStop(0.16, 'rgba(' + col + ',' + (a * 0.66) + ')'); rg.addColorStop(0.45, 'rgba(' + col + ',' + (a * 0.24) + ')'); rg.addColorStop(1, 'rgba(' + col + ',0)');
          g.fillStyle = rg; g.beginPath(); g.arc(Lx, Ly, r, 0, Math.PI * 2); g.fill();
          if (!sc.interior) {
            const pg = g.createRadialGradient(Lx, GY + 12, 0, Lx, GY + 12, r);
            pg.addColorStop(0, 'rgba(' + col + ',' + (a * 0.30) + ')'); pg.addColorStop(1, 'rgba(' + col + ',0)');
            g.save(); g.translate(Lx, GY + 12); g.scale(1, 0.22); g.translate(-Lx, -(GY + 12));
            g.fillStyle = pg; g.beginPath(); g.arc(Lx, GY + 12, r, 0, Math.PI * 2); g.fill(); g.restore();
          }
        }
      }
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }

  // ---------- 4) 地面层（p=1 世界锚定，脚底不滑步）：室外湿沥青 + 积水反光；室内半透明压暗 + 湿地高光 ----------
  function v27PaintGround(sc, cfg) {
    const top = GY - 4;
    if (sc.interior) {
      const g = ctx.createLinearGradient(0, top, 0, H);
      g.addColorStop(0, 'rgba(4,8,12,0.05)'); g.addColorStop(0.3, 'rgba(4,8,12,0.32)'); g.addColorStop(1, 'rgba(2,4,7,0.66)');
      ctx.fillStyle = g; ctx.fillRect(-4, top, W + 12, H - top + 2);
      ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(-4, top, W + 12, 3);
      v6EachWorld('v27inref' + sc.id, 230, function (i, sx, rng) {
        if (sx < -160 || sx > W + 160) return;
        const w = 70 + rng() * 120, y = GY + 12 + rng() * 50;
        const gg = ctx.createLinearGradient(sx - w / 2, 0, sx + w / 2, 0);
        gg.addColorStop(0, 'rgba(150,200,215,0)'); gg.addColorStop(0.5, 'rgba(160,210,225,' + (0.05 + rng() * 0.07).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(150,200,215,0)');
        ctx.fillStyle = gg; ctx.fillRect(sx - w / 2, y, w, 1.5 + rng());
        if (rng() < 0.36) {
          const pw = 30 + rng() * 46, ph = 5 + rng() * 4;
          ctx.fillStyle = 'rgba(6,10,14,0.50)'; ctx.beginPath(); ctx.ellipse(sx, y + 16, pw, ph, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(150,205,228,0.13)'; ctx.beginPath(); ctx.ellipse(sx - pw * 0.2, y + 15, pw * 0.5, ph * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        }
      });
      return;
    }
    // ---- 室外：湿沥青（冷青黑 → 黑），路沿高光 + 天光反射 + 水洼 + 磨损标线 ----
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#26333e'); g.addColorStop(0.09, '#19242e'); g.addColorStop(0.40, '#0f171f'); g.addColorStop(0.78, '#080d13'); g.addColorStop(1, '#04060a');
    ctx.fillStyle = g; ctx.fillRect(-4, top, W + 12, H - top + 2);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-4, top, W + 12, 6);
    ctx.fillStyle = 'rgba(150,196,220,0.24)'; ctx.fillRect(-4, top - 1, W + 12, 1.6);
    const sg = ctx.createLinearGradient(0, top + 6, 0, top + 116);
    sg.addColorStop(0, 'rgba(104,150,180,0.22)'); sg.addColorStop(0.45, 'rgba(70,106,136,0.10)'); sg.addColorStop(1, 'rgba(40,60,80,0)');
    ctx.fillStyle = sg; ctx.fillRect(-4, top + 6, W + 12, 116);
    v6EachWorld('v27sheen' + sc.id, 150, function (i, sx, rng) {
      if (sx < -160 || sx > W + 160) return;
      const w = 60 + rng() * 130, y = GY + 10 + rng() * 40;
      const gg = ctx.createLinearGradient(sx - w / 2, 0, sx + w / 2, 0);
      gg.addColorStop(0, 'rgba(96,140,175,0)'); gg.addColorStop(0.5, 'rgba(128,175,205,' + (0.05 + rng() * 0.09).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(96,140,175,0)');
      ctx.fillStyle = gg; ctx.fillRect(sx - w / 2, y, w, 1.4 + rng() * 1.6);
    });
    v6EachWorld('v27pud' + sc.id, 290, function (i, sx, rng) {
      if (sx < -180 || sx > W + 180) return;
      const pw = 44 + rng() * 80, ph = 6 + rng() * 7, py = GY + 18 + rng() * 62;
      ctx.fillStyle = 'rgba(3,6,10,0.70)'; ctx.beginPath(); ctx.ellipse(sx, py, pw, ph, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(sx, py); ctx.scale(1, ph / pw); ctx.translate(-sx, -py);
      const rg = ctx.createRadialGradient(sx - pw * 0.18, py, 1, sx, py, pw);
      rg.addColorStop(0, 'rgba(130,180,210,0.26)'); rg.addColorStop(0.45, 'rgba(70,110,140,0.12)'); rg.addColorStop(1, 'rgba(20,40,60,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(sx, py, pw, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(170,215,238,0.20)'; ctx.fillRect(sx - pw * 0.42, py - 1, pw * 0.56, 1.2);
    });
    v6EachWorld('v27seam' + sc.id, 210, function (i, sx, rng) {
      if (sx < -40 || sx > W + 40) return;
      ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, GY + 6); ctx.lineTo(sx - 30 - rng() * 26, H); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,160,190,0.07)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + 1.5, GY + 8); ctx.lineTo(sx - 28 - rng() * 20, H); ctx.stroke();
    });
    // 磨损车道标线（世界锚定）
    ctx.fillStyle = 'rgba(196,186,150,0.10)';
    const stp = 180, p0 = Math.floor((camX - stp) / stp) * stp;
    for (let wx = p0; wx < camX + W + stp; wx += stp) ctx.fillRect(wx - camX + 20, GY + 60, 66, 4);
    const bg2 = ctx.createLinearGradient(0, H - 120, 0, H);
    bg2.addColorStop(0, 'rgba(0,0,0,0)'); bg2.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = bg2; ctx.fillRect(-4, H - 120, W + 12, 122);
  }

  // ---------- 5) 交互物 / 固定装置层（p=1 透明底；烘焙后统一降饱和 + 接触阴影压底） ----------
  function v27PaintProps(sc) {
    const firstK = function (k) { return k === 'shutter' || k === 'shelf' || k === 'cooler' || k === 'armory' || k === 'locker'; };
    const inK = function (k) { return k === 'shutter' || k === 'armory' || k === 'locker' || k === 'shelf'; };
    if (!sc.interior) {
      for (const n of world.nodes) if (firstK(n.kind)) drawNode(n);
      for (const f of world.fixtures) if (f.type === 'barrel' || f.type === 'car' || f.type === 'vending') drawFixture(f);
      for (const n of world.nodes) if (!firstK(n.kind)) drawNode(n);
      for (const f of world.fixtures) if (!(f.type === 'barrel' || f.type === 'car' || f.type === 'vending')) drawFixture(f);
      if (typeof v6ExitDoor === 'function') v6ExitDoor(sc);
      if (typeof v5DrawInteriorDoor === 'function') v5DrawInteriorDoor();
      if (world.merchant && typeof v5DrawMerchant === 'function') v5DrawMerchant(world.merchant);
    } else {
      for (const f of world.fixtures) if (f.type === 'barrel') drawFixture(f);
      for (const n of world.nodes) if (inK(n.kind)) drawNode(n);
      for (const f of world.fixtures) if (f.type !== 'barrel') drawFixture(f);
      for (const n of world.nodes) if (!inK(n.kind)) drawNode(n);
      if (typeof v5DrawInteriorDoor === 'function') v5DrawInteriorDoor();
      if (world.exitX != null && typeof v6ExitDoor === 'function') v6ExitDoor(sc);
      if (world.merchant && typeof v5DrawMerchant === 'function') v5DrawMerchant(world.merchant);
    }
    // 底部环境遮蔽（AO）：交互物/固定物脚下再加一层柔和大椭圆压暗，让物体“落”进地面
    ctx.save();
    for (const n of world.nodes) {
      if (n.x * PPM < camX - 220 || n.x * PPM > camX + W + 220) continue;
      const sx = n.x * PPM - camX;
      const rg = ctx.createRadialGradient(sx, GY + 6, 2, sx, GY + 6, 74);
      rg.addColorStop(0, 'rgba(0,0,0,0.42)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(sx, GY + 6, 74, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const f of world.fixtures) {
      if (f.x * PPM < camX - 260 || f.x * PPM > camX + W + 260) continue;
      const sx = f.x * PPM - camX; const rx = f.type === 'car' ? 150 : 56;
      const rg = ctx.createRadialGradient(sx, GY + 6, 2, sx, GY + 6, rx);
      rg.addColorStop(0, 'rgba(0,0,0,0.40)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(sx, GY + 6, rx, f.type === 'car' ? 15 : 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- 6) 缓存覆盖：v14BuildCache → D{bg(par), ground(p=1), world(p=1)} ----------
  try {
    if (typeof v14BuildCache === 'function') {
      const _b27 = v14BuildCache;
      v14BuildCache = function () {
        try {
          const sc = SCENES[S.sceneId]; const img = sc && v27BgImg(sc.id);
          if (sc && img) {
            const cfg = v27Cfg(sc.id);
            const D = { interior: !!sc.interior, v27: true };
            D.bg = v14BakeStrip(cfg.par, function () { v27PaintBgLayer(sc, cfg); });
            v27GradeCanvas(D.bg.cv, cfg.tone);
            v27PostBg(D.bg.cv, sc, cfg, img);
            D.ground = v14BakeStrip(1, function () { v27PaintGround(sc, cfg); });
            D.world = v14BakeStrip(1, function () { v27PaintProps(sc); });
            v27GradeCanvas(D.world.cv, 'prop');
            V27D.built++;
            return D;
          }
        } catch (e) { console.error('[v27 cache]', e); }
        return _b27.apply(this, arguments);
      };
    }
  } catch (e) { console.error('[v27 cache hook]', e); }

  // ---------- 7) 调色层（替换 v21DrawGrade / v22DrawGrade）：暗角 + 细颗粒 + 受击方向红边；不再整屏提亮/蒙灰 ----------
  function v27BuildGrade() {
    if (V27D.grade) return V27D.grade;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    // 暗角（压暗四角，不是加灰）
    const rg = g.createRadialGradient(W * 0.5, H * 0.54, H * 0.34, W * 0.5, H * 0.54, W * 0.72);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.62, 'rgba(2,6,10,0.14)'); rg.addColorStop(1, 'rgba(1,4,8,0.46)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // 顶部/底部轻压（深蓝黑，不是浅灰）
    const tg = g.createLinearGradient(0, 0, 0, 120); tg.addColorStop(0, 'rgba(2,8,18,0.30)'); tg.addColorStop(1, 'rgba(2,8,18,0)');
    g.fillStyle = tg; g.fillRect(0, 0, W, 120);
    const bg2 = g.createLinearGradient(0, H - 90, 0, H); bg2.addColorStop(0, 'rgba(0,0,0,0)'); bg2.addColorStop(1, 'rgba(0,0,0,0.34)');
    g.fillStyle = bg2; g.fillRect(0, H - 90, W, 90);
    // 细颗粒（胶片噪点，alpha 极低，冷/暖杂色各半）
    const rng = v6Seed('v27grain');
    for (let i = 0; i < 2200; i++) {
      const x = (rng() * W) | 0, y = (rng() * H) | 0;
      g.fillStyle = rng() < 0.5 ? 'rgba(210,230,240,' + (0.02 + rng() * 0.05).toFixed(3) + ')' : 'rgba(0,0,0,' + (0.04 + rng() * 0.08).toFixed(3) + ')';
      g.fillRect(x, y, 1 + (i % 2), 1);
    }
    V27D.grade = cv; return cv;
  }
  function v27DrawGrade() {
    try {
      ctx.save(); ctx.drawImage(v27BuildGrade(), 0, 0, W, H);
      const ht = (P.v21HurtT || 0), hd = (P.v21HurtDir || 0);
      if (ht > 0) {
        const a = Math.min(0.42, ht * 0.42);
        const g = hd >= 0 ? ctx.createLinearGradient(0, 0, 200, 0) : ctx.createLinearGradient(W, 0, W - 200, 0);
        g.addColorStop(0, 'rgba(190,26,18,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(190,26,18,0)');
        ctx.fillStyle = g; ctx.fillRect(hd >= 0 ? 0 : W - 200, 0, 200, H);
        if ((P.v21FlashR || 0) > 0.05) { ctx.fillStyle = 'rgba(120,10,8,' + Math.min(0.30, P.v21FlashR * 0.3).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
      }
      ctx.restore();
    } catch (e) { }
  }
  try { v21DrawGrade = v27DrawGrade; } catch (e) { console.error('[v27 grade hook]', e); }
  // 兼容既有验收/调试：V22_GRADE 指向 v27 调色精灵（1280×720）
  try { V22_GRADE.w = W; V22_GRADE.h = H; V22_GRADE.cv = v27BuildGrade(); } catch (e) { }

  // ---------- 8) 街区/室内缓存绘制：bg(视差) → ground(1:1) → props(1:1) → 动态层 → 前景 → 天气 → 提示(+分级) ----------
  try {
    const _outOld = v14DrawDistrictCached, _inOld = v14DrawInteriorCached;
    v14DrawDistrictCached = function () {
      const D = V14_CACHE && V14_CACHE.data;
      if (D && D.v27) {
        try {
          const sc = SCENES[S.sceneId], th = v6Theme(sc);
          v14Blit(D.bg);
          v14Blit(D.ground);
          v14Blit(D.world);
          v6WallHoles();
          v14DynamicActors();
          drawWorldFX();
          v6Foreground(sc, th);
          drawWeather();
          drawPrompt();
          return;
        } catch (e) { console.error('[v27 cached]', e); }
      }
      return _outOld.apply(this, arguments);
    };
    v14DrawInteriorCached = function (sc) {
      const D = V14_CACHE && V14_CACHE.data;
      if (D && D.v27) {
        try {
          v14Blit(D.bg);
          v14Blit(D.ground);
          v14Blit(D.world);
          v14DynamicActors();
          drawWorldFX();
          // 室内立柱前景（沿用原参数：柱间距 560、视差 1.25）
          v6EachPar('inpillar' + sc.id, 560, 1.25, function (i, sx, rng) {
            if (i % 2) return;
            const pw = 56 + rng() * 18;
            const gr = ctx.createLinearGradient(sx - pw / 2, 0, sx + pw / 2, 0);
            gr.addColorStop(0, 'rgba(6,9,13,0)'); gr.addColorStop(0.35, 'rgba(8,12,17,0.72)'); gr.addColorStop(0.7, 'rgba(5,8,11,0.78)'); gr.addColorStop(1, 'rgba(6,9,13,0)');
            ctx.fillStyle = gr; ctx.fillRect(sx - pw / 2, 0, pw, H - 40);
            ctx.fillStyle = 'rgba(130,170,190,0.10)'; ctx.fillRect(sx - 2, 0, 3, H - 60);
          });
          drawWeather();
          drawPrompt();
          return;
        } catch (e) { console.error('[v27 cached in]', e); }
      }
      return _inOld.apply(this, arguments);
    };
  } catch (e) { console.error('[v27 draw hook]', e); }

  // ---------- 9) 前景层次：近景剪影（路沿/挡车墩/垂落电线/钢筋），更快视差 p=1.32 ----------
  function v27NearFg(sc) {
    if (sc.interior) return;
    const th = v6Theme(sc); const col = (th && th.fg) || '#05070a';
    v6EachPar('v27fg' + sc.id, 860, 1.32, function (i, sx, rng) {
      if (sx < -240 || sx > W + 240) return;
      const r = rng();
      if (r < 0.46) {
        // 近景挡车墩 / 路沿水泥块剪影（贴底）
        const bw = 74 + rng() * 66, bh = 26 + rng() * 24, bx = sx - bw / 2, by = H - bh;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx + 6, by); ctx.lineTo(bx + bw - 6, by); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx, by + bh); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(120,160,190,0.22)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(bx + 6, by + 1); ctx.lineTo(bx + bw - 6, by + 1); ctx.stroke();
      } else if (r < 0.72) {
        // 垂落电线（从上缘垂下、微弧）
        const x1 = sx - 180 - rng() * 120, x2 = sx + 160 + rng() * 130, sag = 26 + rng() * 30, y0 = -6 + rng() * 10;
        ctx.strokeStyle = 'rgba(3,5,8,0.85)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x1, y0); ctx.quadraticCurveTo(sx, y0 + sag * 2, x2, y0); ctx.stroke();
      } else if (r < 0.9) {
        // 底部钢筋 / 杂草剪影
        ctx.strokeStyle = col; ctx.lineWidth = 2.2;
        for (let j = 0; j < 5; j++) { const bx = sx + (j - 2) * 9, bh = 16 + rng() * 24; ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + (rng() - 0.5) * 16, H - bh * 0.6, bx + (rng() - 0.5) * 22, H - bh); ctx.stroke(); }
      }
    });
  }
  try {
    const _fgOld = v6Foreground;
    v6Foreground = function (sc, th) {
      const r = _fgOld.apply(this, arguments);
      try { v27NearFg(sc); } catch (e) { }
      return r;
    };
  } catch (e) { console.error('[v27 fg hook]', e); }

  // ---------- 10) 角色 / 丧尸环境色：脚下局部环境光（室外冷青、室内青白、安全屋暖灯） ----------
  function v27FootLight(sx, k) {
    if (sx < -90 || sx > W + 90) return;
    try {
      const sc = SCENES[S.sceneId] || {};
      if (S.sceneId === 'safehouse') v6Glow(sx, GY + 6, 76 * k, '255,196,120', 0.13);
      else if (sc.interior) v6Glow(sx, GY + 6, 72 * k, '170,208,218', 0.09);
      else v6Glow(sx, GY + 6, 72 * k, '92,148,180', 0.11);
    } catch (e) { }
  }
  try {
    const _dp27 = drawPlayer, _dz27 = drawZombie;
    drawPlayer = function () { v27FootLight(P.x * PPM - camX, 1.0); return _dp27.apply(this, arguments); };
    drawZombie = function (z) { if (z && !z.dead) v27FootLight(z.x * PPM - camX, 0.85); return _dz27.apply(this, arguments); };
  } catch (e) { console.error('[v27 actor hook]', e); }

  // ---------- 11) 安全屋：AI 室内背景一次烘焙（暖色分级 + 局部灯光），逐帧按 camX 平移 ----------
  // ---- 设施/门“调色精灵”缓存：一次性烘焙（含像素分级）后逐帧 blit；禁止逐帧 canvas filter（软件光栅下会 2 秒/帧） ----
  const V27ST = { c: {}, SW: 420, SH: 360, AX: 210, AY: 340 };
  function v27BakeSprite(worldPx, drawFn) {
    const d = dpr || 1, SW = V27ST.SW, SH = V27ST.SH, AX = V27ST.AX, AY = V27ST.AY;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(SW * d); cv.height = Math.ceil(SH * d);
    const o = cv.getContext('2d');
    o.setTransform(d, 0, 0, d, 0, (AY - GY) * d);
    const oldCtx = ctx, oldCam = camX;
    try { ctx = o; camX = worldPx - AX; drawFn(); } catch (e) { console.error('[v27 sprite]', e); } finally { ctx = oldCtx; camX = oldCam; }
    try { v27GradeCanvas(cv, 'station'); } catch (e) { }
    return cv;
  }
  function v27BlitSprite(spr, sx) { ctx.drawImage(spr, 0, 0, spr.width, spr.height, sx - V27ST.AX, GY - V27ST.AY, V27ST.SW, V27ST.SH); }
  function v27DrawStationCoated(st) {
    if (!st || st.act === 'npc') return drawStation(st);
    const sx = st.x * PPM - camX; if (sx < -230 || sx > W + 230) return;
    const near = promptInfo && (promptInfo.act === st.act || (st.act === 'board' && promptInfo.act === 'radio'));
    if (near) return drawStation(st);           // 靠近时走原绘制（高亮/脉冲由原逻辑负责）
    let lv = 0; try { lv = facLv(st.act); } catch (e) { }
    const blink = Math.floor(gameT * 2.2) % 2;
    const sig = lv + ',' + ((S.attrPoints > 0 || S.skillPoints > 0) ? blink : 0) + ',' + ((S.rest < 35 || S.hp < maxHp() * 0.4) ? blink : 0);
    const key = st.act + '@' + st.x;
    let c = V27ST.c[key]; if (!c || c.sig !== sig) { c = { sig: sig, cv: v27BakeSprite(st.x * PPM, function () { drawStation(st); }) }; V27ST.c[key] = c; }
    v27BlitSprite(c.cv, sx);
  }
  function v27DrawDoorCoated() {
    const sx = 16.9 * PPM - camX; if (sx < -170 || sx > W + 170) return;
    if (promptInfo && promptInfo.act === 'map') return drawSafehouseDoor();
    let c = V27ST.c['door']; if (!c) { c = { sig: 'd', cv: v27BakeSprite(16.9 * PPM, function () { drawSafehouseDoor(); }) }; V27ST.c['door'] = c; }
    v27BlitSprite(c.cv, sx);
  }

  let V27_SAFE = null;
  function v27SafeBake(img) {
    if (V27_SAFE) return V27_SAFE;
    const cfg = v27Cfg('safehouse');
    const dw = W * 1.16, dh = dw * img.height / img.width, top = GY - cfg.gy * dh;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(dw * dpr); cv.height = Math.ceil(H * dpr);
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.drawImage(img, 0, 0, img.width, img.height, 0, top, dw, dh);
    v27GradeCanvas(cv, 'warm');
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 窗户冷蓝补光（左侧窗 + 全幅极轻冷色）+ 暖灯局部光斑
    const cw = g.createRadialGradient(dw * 0.56, dh * 0.30, 10, dw * 0.56, dh * 0.30, 300);
    cw.addColorStop(0, 'rgba(110,165,240,0.20)'); cw.addColorStop(0.5, 'rgba(100,150,230,0.08)'); cw.addColorStop(1, 'rgba(100,150,230,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = cw; g.fillRect(0, 0, dw, H);
    for (const L of cfg.lights) {
      const Lx = L[0] * dw, Ly = top + L[1] * dh, r = L[2], col = L[3], a = L[4];
      const rg = g.createRadialGradient(Lx, Ly, 0, Lx, Ly, r);
      rg.addColorStop(0, 'rgba(' + col + ',' + a + ')'); rg.addColorStop(0.18, 'rgba(' + col + ',' + (a * 0.66) + ')'); rg.addColorStop(0.5, 'rgba(' + col + ',' + (a * 0.24) + ')'); rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg; g.beginPath(); g.arc(Lx, Ly, r, 0, Math.PI * 2); g.fill();
    }
    // 全幅轻冷色（保持“夜 + 冷窗”冷色占比，不盖死暖灯）
    g.globalCompositeOperation = 'source-over';
    const cb = g.createLinearGradient(0, 0, 0, GY);
    cb.addColorStop(0, 'rgba(70,120,200,0.16)'); cb.addColorStop(0.6, 'rgba(70,120,200,0.05)'); cb.addColorStop(1, 'rgba(70,120,200,0.02)');
    g.fillStyle = cb; g.fillRect(0, 0, dw, GY);
    // 地面木地板远角压暗
    const gf = g.createLinearGradient(0, GY - 6, 0, H);
    gf.addColorStop(0, 'rgba(30,18,8,0.0)'); gf.addColorStop(0.25, 'rgba(20,12,6,0.26)'); gf.addColorStop(1, 'rgba(8,5,3,0.58)');
    g.fillStyle = gf; g.fillRect(0, GY - 6, dw, H - GY + 6);
    g.restore();
    V27_SAFE = { cv: cv, dw: dw }; return V27_SAFE;
  }
  try {
    const _safeOld = drawSafehouse;
    drawSafehouse = function () {
      const img = v27BgImg('safehouse');
      if (img) {
        try {
          const S_ = v27SafeBake(img);
          const scS = SCENES.safehouse || {};
          const camMax = Math.max(0, (scS.length || 14) * PPM - W);
          const pan = camMax > 0 ? clamp(camX / camMax, 0, 1) : 0;
          const srcX = pan * (S_.dw - W);
          ctx.drawImage(S_.cv, srcX * dpr, 0, W * dpr, H * dpr, 0, 0, W, H);
          // 设施与背景协调：调色精灵（烘焙一次，逐帧 blit），不再使用逐帧 ctx.filter
          for (const st of safeStations()) { try { v27DrawStationCoated(st); } catch (e3) { } }
          try { v27DrawDoorCoated(); } catch (e2) { drawSafehouseDoor(); }
          drawPlayer();
          drawWorldFX();
          drawWeather();
          drawPrompt();
          return;
        } catch (e) { console.error('[v27 safe]', e); }
      }
      return _safeOld.apply(this, arguments);
    };
  } catch (e) { console.error('[v27 safe hook]', e); }

  // ---------- 12) 天气与时段：去掉整屏浅灰/泛白蒙层，只留局部冷雾/雨丝/水洼涟漪/低 alpha 夜色 ----------
  function v27TimeTint(indoor) {
    let ph = { id: 'night' }; try { ph = v8DayPhase() || ph; } catch (e) { }
    try {
      if (!indoor) {
        if (ph.id === 'night') {
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, 'rgba(6,14,34,0.15)'); g.addColorStop(0.5, 'rgba(6,14,34,0.045)'); g.addColorStop(1, 'rgba(2,6,16,0.10)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        } else if (ph.id === 'dusk' || ph.id === 'dawn') {
          const g = ctx.createLinearGradient(0, 0, 0, GY);
          g.addColorStop(0, 'rgba(120,70,60,0.07)'); g.addColorStop(1, 'rgba(40,40,60,0.02)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
      } else {
        ctx.fillStyle = 'rgba(8,12,26,0.07)'; ctx.fillRect(0, 0, W, H);
      }
    } catch (e) { }
  }
  try { v8TimeTint = v27TimeTint; } catch (e) { }

  function v27DrawWeather() {
    const sc = SCENES[S.sceneId] || {};
    let wt = 'ember'; try { wt = (S.phase === 'title') ? 'ember' : v8Weather(); } catch (e) { }
    const indoor = !!sc.interior || S.sceneId === 'safehouse' || S.phase === 'title';
    const t = gameT; ctx.save();
    if (wt === 'clear') {
      if (!indoor) {
        ctx.fillStyle = 'rgba(255,232,170,0.30)';
        for (let i = 0; i < 22; i++) {
          const sx = ((i * 137.5 + t * (8 + i % 5)) % (W + 40)) - 20, sy = ((i * 91.7 + Math.sin(t * 0.6 + i) * 22 + t * 5) % 450) + 130;
          ctx.fillRect(sx, sy, 2 + (i % 2), 2 + (i % 2));
        }
      }
    } else if (wt === 'ember') {
      for (let i = 0; i < 5; i++) {
        const px = ((i * 173 + t * 9) % (W + 40)) - 20, py = H - 200 - ((i * 97 + t * 13) % 330), a = 0.55 + 0.45 * Math.sin(t * 2 + i);
        ctx.fillStyle = 'rgba(255,150,90,' + (0.14 + 0.16 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,220,170,' + (0.55 + 0.3 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (wt === 'ash') {
      if (!indoor) {
        ctx.fillStyle = 'rgba(205,200,192,0.46)';
        for (let i = 0; i < 40; i++) {
          const px = ((i * 131 + t * 40 + Math.sin(t + i) * 18) % (W + 40)) - 20, py = ((i * 67 + t * 46) % (H + 20)) - 10;
          ctx.globalAlpha = 0.28 + 0.32 * Math.abs(Math.sin(t + i * 1.3)); ctx.fillRect(px, py, 2 + (i % 2), 2 + (i % 2));
        }
        ctx.globalAlpha = 1;
      }
    } else if (wt === 'rain') {
      if (!indoor) {
        ctx.strokeStyle = 'rgba(170,205,235,0.46)'; ctx.lineWidth = 1.05; ctx.lineCap = 'round';
        for (let i = 0; i < 78; i++) {
          const px = ((i * 197 + t * 320) % (W + 60)) - 20, py = ((i * 71 + t * 560) % (H + 40)) - 20;
          if (py > GY + 40) continue;
          ctx.globalAlpha = 0.30 + 0.28 * Math.abs(Math.sin(i)); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 5, py + 14); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // 地面水洼涟漪（少量）
        ctx.strokeStyle = 'rgba(170,210,235,0.30)'; ctx.lineWidth = 1;
        for (let i = 0; i < 10; i++) {
          const cx = ((i * 173 + (i % 3) * 61) % W), cy = GY + 18 + ((i * 53) % 84), rr2 = 3 + ((t * 26 + i * 11) % 18);
          ctx.globalAlpha = Math.max(0, 0.42 - rr2 * 0.02); ctx.beginPath(); ctx.ellipse(cx, cy, rr2 * 2.2, rr2 * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else if (wt === 'fog') {
      if (!indoor) {
        // 局部冷雾团：贴近地平线 / 路灯附近，不做整屏填充
        for (let i = 0; i < 3; i++) {
          const px = ((t * (14 + i * 9) + i * W * 0.37) % (W + 400)) - 200, py = GY - 92 + i * 44;
          const gr = ctx.createRadialGradient(px, py, 10, px, py, 250);
          gr.addColorStop(0, 'rgba(130,190,175,0.075)'); gr.addColorStop(0.55, 'rgba(110,165,160,0.035)'); gr.addColorStop(1, 'rgba(110,165,160,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, 250, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (wt === 'storm') {
      if (!indoor) {
        ctx.strokeStyle = 'rgba(175,205,240,0.52)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
        for (let i = 0; i < 116; i++) {
          const px = ((i * 211 + t * 460) % (W + 90)) - 30, py = ((i * 73 + t * 760) % (H + 60)) - 20;
          if (py > GY + 30) continue;
          ctx.globalAlpha = 0.30 + 0.28 * Math.abs(Math.sin(i)); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 10, py + 19); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const fl = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3) * Math.sin(t * 0.17) - 0.86) * 6;
        if (fl > 0) { ctx.fillStyle = 'rgba(200,220,255,' + Math.min(0.16, fl * 0.10).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
      }
    }
    v27TimeTint(indoor);
    ctx.restore();
  }
  try { drawWeather = v27DrawWeather; } catch (e) { console.error('[v27 weather hook]', e); }

  // ================= 13) 音频：柔和低频脚步 + 节流 + 声像/音高随机 + 音量分层设置（localStorage 持久化） =================
  const V27A = { master: 0.90, sfx: 1.0, amb: 0.80, muted: false, open: false, nextStep: 0, stepVoices: 0, stepPan: 1, stepCount: 0, lastGain: 0, lastGap: 0, stepPeakT: 0, noise: null };
  const V27A_KEY = 'uc_audio_v27';
  try {
    const raw = localStorage.getItem(V27A_KEY);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o === 'object') { V27A.master = clamp(+o.m >= 0 ? +o.m : 0.9, 0, 1); V27A.sfx = clamp(+o.s >= 0 ? +o.s : 1, 0, 1); V27A.amb = clamp(+o.a >= 0 ? +o.a : 0.8, 0, 1); V27A.muted = !!o.mu; } }
  } catch (e) { }
  function v27SaveVol() { try { localStorage.setItem(V27A_KEY, JSON.stringify({ m: +V27A.master.toFixed(2), s: +V27A.sfx.toFixed(2), a: +V27A.amb.toFixed(2), mu: !!V27A.muted })); } catch (e) { } }
  function v27ApplyVol() {
    try {
      const V = window.__UC && window.__UC.v27; if (!V || !V.master) return;
      const a = (typeof AC !== 'undefined' && AC) ? AC : null; const t = a ? a.currentTime : 0;
      const gm = V27A.muted ? 0.0001 : Math.max(0.0001, 0.92 * V27A.master * V27A.sfx);
      const ga = V27A.muted ? 0.0001 : Math.max(0.0001, 0.26 * V27A.master * V27A.amb);
      if (V.master.gain) { if (a) V.master.gain.setTargetAtTime(gm, t, 0.04); else V.master.gain.value = gm; }
      if (V.amb && V.amb.ambG && V.amb.ambG.gain) { if (a) V.amb.ambG.gain.setTargetAtTime(ga, t, 0.06); else V.amb.ambG.gain.value = ga; }
    } catch (e) { }
  }
  function v27SetMaster(v) { V27A.master = clamp(v, 0, 1); v27SaveVol(); v27ApplyVol(); }
  function v27SetSfx(v) { V27A.sfx = clamp(v, 0, 1); v27SaveVol(); v27ApplyVol(); }
  function v27SetAmb(v) { V27A.amb = clamp(v, 0, 1); v27SaveVol(); v27ApplyVol(); }
  function v27SetMuted(m) { V27A.muted = !!m; v27SaveVol(); v27ApplyVol(); try { const V = window.__UC.v27; if (V) V.on = !V27A.muted; } catch (e) { } }
  (function () {
    try {
      const V = window.__UC && window.__UC.v27; if (!V) return;
      const _ens = V.ensure;
      if (typeof _ens === 'function') V.ensure = function () { const r = _ens.apply(this, arguments); try { v27ApplyVol(); } catch (e) { } return r; };
      V.mute = function (m) { v27SetMuted(m); };
      V.setVol = function (m, s, a) { if (typeof m === 'number') V27A.master = clamp(m, 0, 1); if (typeof s === 'number') V27A.sfx = clamp(s, 0, 1); if (typeof a === 'number') V27A.amb = clamp(a, 0, 1); v27SaveVol(); v27ApplyVol(); };
      V.getVol = function () { return { master: V27A.master, sfx: V27A.sfx, amb: V27A.amb, muted: V27A.muted }; };
      setInterval(function () { try { v27ApplyVol(); if (V27A.muted) { V.on = false; } else if (AC && AC.state === 'running') V.on = true; } catch (e) { } }, 1200);
    } catch (e) { }
  })();

  // 脚步噪声缓冲（0.6s 低频为主的随机噪声，循环复用）
  function v27NoiseBuf(a) {
    if (V27A.noise) return V27A.noise;
    const n = Math.floor(a.sampleRate * 0.6), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.06 * w) / 1.06; d[i] = last * 3.2; }
    V27A.noise = buf; return buf;
  }
  function v27Bus(a) { const V = window.__UC && window.__UC.v27; return (V && V.master) || a.destination; }
  // 柔和脚步：低频噪声包络（lowpass 100~190Hz）+ 低频正弦重心 + 随机音高/声像；同一时刻最多 2 个声部
  function v27Step(force) {
    try {
      if (V27A.muted) return false;
      const a = (typeof AC !== 'undefined') ? AC : null; if (!a || a.state !== 'running') return false;
      const V = window.__UC.v27; if (V && V.on === false && !force) return false;
      const t = a.currentTime;
      if (!force && t < V27A.nextStep) return false;
      const spd = Math.abs((typeof P !== 'undefined' && P && P.speedX) || 0);
      const gap = clamp(0.42 - spd * 0.028, 0.22, 0.42);
      V27A.nextStep = t + gap; V27A.lastGap = gap;
      if (V27A.stepVoices >= 2) return false;
      V27A.stepVoices++; V27A.stepCount++;
      const crouch = (typeof P !== 'undefined' && P && P.crouch) ? 0.5 : 1;
      const sf = clamp(0.45 + spd * 0.09, 0.45, 1.0);           // 0.45 走 → 1.0 冲刺
      const gain = 0.050 * (0.62 + 0.38 * sf) * crouch;        // 峰值约 0.03~0.05（较旧版 AI 采样 0.22 低约 70%~77%）
      V27A.lastGain = gain;
      const bus = v27Bus(a);
      const pan = a.createStereoPanner ? a.createStereoPanner() : null;
      V27A.stepPan = -V27A.stepPan; const pv = V27A.stepPan * (0.08 + Math.random() * 0.08);
      if (pan) pan.pan.value = pv;
      const t0 = t + 0.004;
      // ① 低频摩擦噪声
      const src = a.createBufferSource(); src.buffer = v27NoiseBuf(a); src.loop = true; src.playbackRate.value = 0.82 + Math.random() * 0.3;
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 105 + 85 * sf + Math.random() * 18; lp.Q.value = 0.5;
      const ng = a.createGain();
      ng.gain.setValueAtTime(0.0001, t0); ng.gain.linearRampToValueAtTime(gain, t0 + 0.014); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.135 + 0.03 * sf);
      src.connect(lp); lp.connect(ng); ng.connect(pan || bus); if (pan) pan.connect(bus);
      src.start(t0, Math.random() * 0.4); src.stop(t0 + 0.22);
      src.onended = function () { V27A.stepVoices = Math.max(0, V27A.stepVoices - 1); };
      // ② 重心落地下沉正弦
      const o = a.createOscillator(); o.type = 'sine';
      const f0 = 56 + Math.random() * 10 + sf * 12; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t0 + 0.08);
      const og = a.createGain(); og.gain.setValueAtTime(0.0001, t0); og.gain.linearRampToValueAtTime(gain * 0.95, t0 + 0.016); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.10);
      o.connect(og); og.connect(pan || bus); o.start(t0); o.stop(t0 + 0.12);
      V27A.stepPeakT = t;
      try { if (V && typeof V.played === 'number') V.played++; } catch (e) { }
      return true;
    } catch (e) { V27A.stepVoices = Math.max(0, V27A.stepVoices - 1); return false; }
  }
  function v27Land() {
    try {
      if (V27A.muted) return false;
      const a = (typeof AC !== 'undefined') ? AC : null; if (!a || a.state !== 'running') return false;
      const V = window.__UC.v27; if (V && V.on === false) return false;
      const bus = v27Bus(a); const t0 = a.currentTime + 0.004;
      const o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(78, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.11);
      const og = a.createGain(); og.gain.setValueAtTime(0.0001, t0); og.gain.linearRampToValueAtTime(0.075, t0 + 0.012); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
      o.connect(og); og.connect(bus); o.start(t0); o.stop(t0 + 0.17);
      try { if (V && typeof V.played === 'number') V.played++; } catch (e) { }
      return true;
    } catch (e) { return false; }
  }
  function v27Jump() {
    try {
      if (V27A.muted) return false;
      const a = (typeof AC !== 'undefined') ? AC : null; if (!a || a.state !== 'running') return false;
      const V = window.__UC.v27; if (V && V.on === false) return false;
      const bus = v27Bus(a); const t0 = a.currentTime + 0.004;
      const src = a.createBufferSource(); src.buffer = v27NoiseBuf(a); src.loop = true; src.playbackRate.value = 1.5;
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.8;
      const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.028, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.10);
      src.connect(bp); bp.connect(g); g.connect(bus); src.start(t0); src.stop(t0 + 0.12);
      try { if (V && typeof V.played === 'number') V.played++; } catch (e) { }
      return true;
    } catch (e) { return false; }
  }
  try {
    Sfx.step = function () { v27Step(false); };
    Sfx.land = function () { v27Land(); };
    Sfx.jump = function () { v27Jump(); };
  } catch (e) { console.error('[v27 audio hook]', e); }

  // ---------- 14) 音量设置 UI：右侧中部小喇叭按钮 → 面板（主音量 / 音效 / 环境 + 静音），点击滑块设定 ----------
  const V27UI = { bx: W - 50, by: 298, bw: 34, bh: 30, pw: 232, ph: 144, tw: 104 };
  function v27UIonAction(id, payload) {
    if (id === 'v27_audio_toggle') { V27A.open = !V27A.open; return true; }
    if (id === 'v27_audio_mute') { v27SetMuted(!V27A.muted); return true; }
    if (id === 'v27_audio_close') { V27A.open = false; return true; }
    if (id === 'v27_audio_set') {
      const px = V27UI.bx - V27UI.pw - 8, tx = px + 58;
      const v = clamp((mouse.x - tx) / V27UI.tw, 0, 1);
      if (payload === 'm') v27SetMaster(v); else if (payload === 's') v27SetSfx(v); else if (payload === 'a') v27SetAmb(v);
      return true;
    }
    return false;
  }
  try {
    const _oa = onAction;
    onAction = function (id, p) { try { if (v27UIonAction(id, p)) return; } catch (e) { } return _oa.apply(this, arguments); };
    const _hgk = handleGlobalKeys;
    handleGlobalKeys = function () { try { if (justPressed && justPressed.has && justPressed.has('KeyM')) v27SetMuted(!V27A.muted); } catch (e) { } return _hgk.apply(this, arguments); };
  } catch (e) { console.error('[v27 ui hook]', e); }

  function v27AudioIcon(x, y, s, muted, col) {
    ctx.save(); ctx.fillStyle = col || (muted ? '#ff8a7a' : '#d6e2ec');
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.34); ctx.lineTo(x + s * 0.26, y + s * 0.34); ctx.lineTo(x + s * 0.58, y + s * 0.06); ctx.lineTo(x + s * 0.58, y + s * 0.94); ctx.lineTo(x + s * 0.26, y + s * 0.66); ctx.lineTo(x, y + s * 0.66); ctx.closePath(); ctx.fill();
    if (muted) { ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = Math.max(1.8, s * 0.11); ctx.beginPath(); ctx.moveTo(x + s * 0.72, y + s * 0.22); ctx.lineTo(x + s * 1.12, y + s * 0.78); ctx.moveTo(x + s * 1.12, y + s * 0.22); ctx.lineTo(x + s * 0.72, y + s * 0.78); ctx.stroke(); }
    else { ctx.strokeStyle = col || '#d6e2ec'; ctx.lineWidth = Math.max(1.5, s * 0.085); ctx.beginPath(); ctx.arc(x + s * 0.58, y + s * 0.5, s * 0.26, -0.85, 0.85); ctx.stroke(); ctx.beginPath(); ctx.arc(x + s * 0.58, y + s * 0.5, s * 0.50, -0.82, 0.82); ctx.stroke(); }
    ctx.restore();
  }
  function v27DrawAudioUI() {
    try {
      if (S.phase === 'title' || S.panel) { return; }
      const bx = V27UI.bx, by = V27UI.by, bw = V27UI.bw, bh = V27UI.bh;
      const hov = mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
      ctx.save();
      ctx.fillStyle = 'rgba(8,12,18,0.72)'; rr(bx, by, bw, bh, 8); ctx.fill();
      ctx.strokeStyle = V27A.muted ? 'rgba(240,110,100,0.78)' : hov ? 'rgba(255,232,170,0.92)' : 'rgba(160,185,205,0.36)'; ctx.lineWidth = 1.4; rr(bx, by, bw, bh, 8); ctx.stroke();
      v27AudioIcon(bx + 9, by + 7, 16, V27A.muted);
      hot.push({ id: 'v27_audio_toggle', payload: null, x: bx, y: by, w: bw, h: bh, disabled: false });
      if (V27A.open) {
        const pw = V27UI.pw, ph = V27UI.ph, px = bx - pw - 8, py = by - 8;
        ctx.fillStyle = 'rgba(8,12,18,0.92)'; rr(px, py, pw, ph, 10); ctx.fill();
        ctx.strokeStyle = 'rgba(150,180,205,0.42)'; ctx.lineWidth = 1.2; rr(px, py, pw, ph, 10); ctx.stroke();
        text('音量设置', px + 14, py + 21, '#ffe2b0', 14, 'left', 800);
        text(V27A.muted ? '已静音' : 'M 键静音', px + pw - 14, py + 21, V27A.muted ? '#ff8a7a' : 'rgba(160,180,196,0.85)', 11, 'right', 700);
        const rows = [['m', 'master', '主音量', '#8fd88a'], ['s', 'sfx', '音效', '#e8b24a'], ['a', 'amb', '环境', '#6fb0d0']];
        for (let i = 0; i < 3; i++) {
          const ry = py + 36 + i * 28, v = clamp(V27A[rows[i][1]] || 0, 0, 1);
          text(rows[i][2], px + 14, ry + 12, '#c8d6e2', 12.5, 'left', 700);
          const tx = px + 58, tw = V27UI.tw, th = 9;
          ctx.fillStyle = 'rgba(255,255,255,0.17)'; rr(tx, ry + 3, tw, th, 4.5); ctx.fill();
          ctx.fillStyle = rows[i][3]; rr(tx, ry + 3, Math.max(5, tw * v), th, 4.5); ctx.fill();
          if (V27A.muted) { ctx.fillStyle = 'rgba(8,12,18,0.5)'; rr(tx, ry + 3, tw, th, 4.5); ctx.fill(); }
          ctx.fillStyle = '#f2f6f9'; ctx.beginPath(); ctx.arc(tx + Math.max(4, tw * v), ry + 7.5, 5.5, 0, Math.PI * 2); ctx.fill();
          text(Math.round(v * 100) + '%', tx + tw + 8, ry + 12, '#e6edf3', 11.5, 'left', 700);
          hot.push({ id: 'v27_audio_set', payload: rows[i][0], x: tx - 4, y: ry - 4, w: tw + 8, h: th + 12, disabled: false });
        }
        const mw = 96, mh = 25, mx = px + 14, my = py + ph - 35;
        ctx.fillStyle = V27A.muted ? 'rgba(190,80,70,0.9)' : 'rgba(56,80,98,0.92)'; rr(mx, my, mw, mh, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(190,212,228,0.3)'; ctx.lineWidth = 1; rr(mx, my, mw, mh, 6); ctx.stroke();
        text(V27A.muted ? '取消静音' : '静音  (M)', mx + mw / 2, my + 13, '#f2f6f9', 12, 'center', 700);
        hot.push({ id: 'v27_audio_mute', payload: null, x: mx, y: my, w: mw, h: mh, disabled: false });
        const cx2 = px + pw - 42, cy2 = my;
        ctx.fillStyle = 'rgba(40,52,64,0.92)'; rr(cx2, cy2, 28, mh, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(190,212,228,0.3)'; ctx.lineWidth = 1; rr(cx2, cy2, 28, mh, 6); ctx.stroke();
        text('×', cx2 + 14, cy2 + 16, '#dfe8ee', 15, 'center', 700);
        hot.push({ id: 'v27_audio_close', payload: null, x: cx2, y: cy2, w: 28, h: mh, disabled: false });
      }
      ctx.restore();
      // 拖拽/点击后光标
      if (hot.length) { try { const e = hot[hot.length - 1]; } catch (e2) { } }
    } catch (e) { }
  }
  try {
    const _hud = drawHUD;
    drawHUD = function () { const r = _hud.apply(this, arguments); try { v27DrawAudioUI(); } catch (e) { } return r; };
  } catch (e) { console.error('[v27 hud hook]', e); }

  // ---------- 15) 调试/测试桥 ----------
  try {
    U.v27a = {
      cfg: function (id) { return v27Cfg(id); },
      grade: v27GradeCanvas, tone: V27_TONE,
      vol: function () { return { master: V27A.master, sfx: V27A.sfx, amb: V27A.amb, muted: V27A.muted }; },
      setVol: function (m, s, a) { const V = window.__UC.v27; if (V && V.setVol) V.setVol(m, s, a); },
      setMuted: v27SetMuted, open: function (b) { V27A.open = !!b; },
      isOpen: function () { return !!V27A.open; },
      step: function (force) { return v27Step(!!force); },
      stepStats: function () { return { count: V27A.stepCount, lastGain: V27A.lastGain, lastGap: V27A.lastGap, voices: V27A.stepVoices, next: V27A.nextStep }; },
      resetStep: function () { V27A.nextStep = 0; V27A.stepVoices = 0; V27A.stepCount = 0; },
      drawGrade: v27DrawGrade, weather: v27DrawWeather, timeTint: v27TimeTint,
      built: function () { return V27D.built; },
      cam: function () { return camX; }, pos: function () { return [P.x * PPM - camX, P.x]; },
      safeCv: function () { return V27_SAFE ? V27_SAFE.cv : null; },
      ui: V27UI, audio: V27A,
      stepIsOurs: function () { return Sfx.step === Sfx.step && String(Sfx.step).indexOf('v27Step') >= 0; }
    };
  } catch (e) { }
  // 启动即应用一次音量（若已存在音频上下文/总音量）
  try { v27ApplyVol(); } catch (e) { }
  try { window.v27Bar = V27D; } catch (e) { }
})();