// =====================================================================================
//  v35 美术覆盖层（p35a.js）—— 精细化模型改造
//  ① 主角精细化模型：分段骨架保留 v32 手感，重绘服装/褶皱/手套/靴/头发/配件
//  ② 4 套备选主角模型（陈默/林夏/凯恩/阿梅），标题页（开头）可预览与切换 → 存档 S.v35.hero
//  ③ 所有武器精细化：全局 drawWeaponShape → v35 重绘 18 把武器（含枪械配件 mods 可视化）
//  ④ 不同防具穿戴可视化：cap/hardhat/riot_helm · jacket/leather/scrapplate/kevlar/riot_vest
//     · jeans/workpants/riot_legs · satchel/schoolbag/hiking/milpack（+ packExt 挂包）
//  ⑤ 场景互动点（货架/冷柜/收银台/工具箱/保险箱/储物柜/弹药箱/药柜/军械柜/卷帘门/金库/书桌）
//     与设施（爆炸桶/路障/电闸/警铃/售货机/车辆/工作台）追加动态细节层
//  ⑥ 安全屋设施（床铺/书桌/工作台/储物箱/任务板·无线电）追加动态细节层
//  纯覆盖层：不改任何数值/存档字段（S.v35 为新增带默认值字段）；不触碰 v14 静态条带缓存键
//  （drawNode / drawFixture / drawStation / drawPlayer 一直是动态层绘制，不进入缓存）
//  调试：__UC.v35 = { heroes, hero, setHero, show(open), drawHero, state }
// =====================================================================================
(function () {
  'use strict';

  // ---------- 0) 4 套备选主角模型 ----------
  const V35_HEROES = [
    {
      id: 'chen', name: '陈默', role: '工地班长 · 力量型', tag: '肩宽手大 · 旧夹克围巾', weapon: 'bat', accent: '#e0b25a',
      desc: '旧工地夹克、粗呢围巾、缠布护腕；扛得住也打得动，默认主角模型。',
      B: { shW: 16.6, hipW: 8.4, headS: 1.0, arm: 1.04, leg: 1.0, bulk: 1.06 },
      skin: '#cdab8e', skinD: '#9b7d66', hair: '#1d1a19', hairStyle: 'short',
      top: '#4a4f4a', pants: '#2c3b4c', scarf: '#8a7a4a', boot: '#15181c', bootD: '#0d0f12', glove: null, armStyle: 'wrap', acc: null,
    },
    {
      id: 'lin', name: '林夏', role: '夜班护士 · 敏捷型', tag: '身形轻捷 · 马尾短夹克', weapon: 'machete', accent: '#7fd0c0',
      desc: '高马尾、修身短夹克与长围巾，摆动带惯性；脚步更轻。',
      B: { shW: 14.0, hipW: 7.3, headS: 0.96, arm: 0.98, leg: 1.0, bulk: 0.90 },
      skin: '#d3ad91', skinD: '#a5836b', hair: '#241a18', hairStyle: 'ponytail',
      top: '#434a52', pants: '#333a44', scarf: '#a0563e', boot: '#181a1e', bootD: '#0e1013', glove: null, armStyle: 'rolled', acc: 'scarfLong',
    },
    {
      id: 'kane', name: '凯恩', role: '退役宪兵 · 重装型', tag: '板寸护肩 · 战术胸挂', weapon: 'axe', accent: '#c8b06a',
      desc: '板寸、单侧战术护肩与胸挂，体型高大、步伐沉稳。',
      B: { shW: 17.4, hipW: 8.2, headS: 1.03, arm: 1.06, leg: 1.03, bulk: 1.10 },
      skin: '#b9987c', skinD: '#8a6a56', hair: '#111010', hairStyle: 'buzz',
      top: '#3c4038', pants: '#2a2e2a', scarf: '#3c4a3f', boot: '#12140f', bootD: '#0b0c09', glove: '#2a2c28', armStyle: 'rolled', acc: 'shoulder+rig',
    },
    {
      id: 'mei', name: '阿梅', role: '急诊科医生 · 生存型', tag: '白大褂马甲 · 低马尾腰包', weapon: 'revolver', accent: '#5cb0a0',
      desc: '低马尾、剪短的白色工作马甲与腰包，口罩挂脖，沉着冷静。',
      B: { shW: 14.6, hipW: 7.6, headS: 0.98, arm: 1.0, leg: 1.02, bulk: 0.94 },
      skin: '#cdab92', skinD: '#9c7d66', hair: '#2a1e1a', hairStyle: 'lowbun',
      top: '#8a8f8c', pants: '#39424a', scarf: '#5cb0a0', boot: '#1b1d20', bootD: '#101214', glove: null, armStyle: 'rolled', acc: 'coat+mask',
    },
  ];
  const V35 = { show: false, hover: null, t0: (typeof gameT === 'number' ? gameT : 0), lastHero: null };

  function v35Ensure() {
    if (typeof S === 'undefined' || !S) return { hero: 'chen' };
    if (!S.v35 || typeof S.v35 !== 'object') S.v35 = { hero: 'chen' };
    if (!V35_HEROES.find(h => h.id === S.v35.hero)) S.v35.hero = 'chen';
    return S.v35;
  }
  function v35HeroId() { return v35Ensure().hero; }
  function v35Hero(id) { return V35_HEROES.find(h => h.id === (id || v35HeroId())) || V35_HEROES[0]; }

  // 主角调色板（结合当前防具）
  function v35Colors(heroId) {
    const h = v35Hero(heroId);
    const g = (S && S.gear) || {};
    const torsoDef = g.torso ? g.torso.def : 'jacket';
    const legDef = g.legs ? g.legs.def : 'jeans';
    const headDef = g.head ? g.head.def : null;
    const bpDef = g.backpack ? g.backpack.def : 'satchel';
    let top = h.top;
    if (torsoDef === 'leather') top = '#5a4434';
    else if (torsoDef === 'kevlar') top = '#2b3840';
    else if (torsoDef === 'riot_vest') top = '#232b31';
    else if (torsoDef === 'scrapplate') top = h.top;
    let pants = h.pants;
    if (legDef === 'workpants') pants = '#42403a';
    else if (legDef === 'riot_legs') pants = '#22272c';
    top = v21Desat(top, 0.78); pants = v21Desat(pants, 0.78);
    return {
      H: h, heroId: h.id, bulk: h.B.bulk, shW: h.B.shW, hipW: h.B.hipW, headS: h.B.headS, armK: h.B.arm, legK: h.B.leg,
      top, topD: v6Shade(top, 0.66), pants, pantsD: v6Shade(pants, 0.64),
      skin: h.skin, skinD: h.skinD, hair: h.hair, hairStyle: h.hairStyle,
      scarf: v21Desat(h.scarf, 0.72), shoe: h.boot, shoeD: h.bootD, glove: h.glove, armStyle: h.armStyle, acc: h.acc || '',
      torsoDef, legDef, headDef, bpDef,
    };
  }

  // ---------- 1) 部件画笔 ----------
  const OL = V21_OL;

  // 腿 + 护膝/护胫 + 靴
  function v35Leg(HC, hx, hy, L, back) {
    const wT = 13.2 * HC.bulk * HC.legK, wS = 11.2 * HC.bulk * HC.legK;
    const col = back ? HC.pantsD : HC.pants;
    v21Seg(hx, hy, L.kx, L.ky, wT, wS + 0.6, col, OL, 2.6);
    // 大腿侧缝线
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(hx + 1, hy + 2); ctx.lineTo(L.kx + 1, L.ky - 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(hx - 1.5, hy + 4); ctx.lineTo(L.kx - 1.5, L.ky - 1); ctx.stroke();
    v21Seg(L.kx, L.ky, L.ax, L.ay, wS, wS * 0.82, col, OL, 2.6);
    // 膝部：护膝 / 膝盖高光
    if (HC.legDef === 'workpants' || HC.legDef === 'riot_legs') {
      const ang = Math.atan2(L.ay - L.ky, L.ax - L.kx) - Math.PI / 2;
      ctx.save(); ctx.translate(L.kx, L.ky); ctx.rotate(ang);
      const kc = HC.legDef === 'riot_legs' ? '#1b2127' : '#38362e';
      ctx.fillStyle = kc; rr(-wS * 0.60, -8.5, wS * 1.20, 17, 5); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; rr(-wS * 0.60, -8.5, wS * 1.20, 17, 5); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; rr(-wS * 0.48, -6.4, wS * 0.96, 3.6, 1.8); ctx.fill();
      if (HC.legDef === 'riot_legs') {
        ctx.fillStyle = '#252d34'; rr(-wS * 0.42, 8, wS * 0.84, 19, 4); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; rr(-wS * 0.42, 8, wS * 0.84, 19, 4); ctx.stroke();
        ctx.fillStyle = 'rgba(160,200,230,0.14)'; rr(-wS * 0.3, 11, wS * 0.3, 13, 2); ctx.fill();
        ctx.fillStyle = '#0f1216'; ctx.fillRect(-wS * 0.6, -10.5, wS * 1.2, 2.6);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = back ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.ellipse(L.kx, L.ky + 1, wS * 0.42, wS * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    }
    // 靴
    const c = Math.cos(L.fa), s2 = Math.sin(L.fa);
    const bx0 = L.ax - c * 4, by0 = L.ay - s2 * 4 + 2.8, bx1 = L.ax + c * 12.8, by1 = L.ay + s2 * 12.8 + 2.8;
    v21Seg(bx0, by0, bx1, by1, wS * 0.88, wS * 0.60, back ? HC.shoeD : HC.shoe, OL, 2.6);
    // 靴底
    ctx.strokeStyle = 'rgba(230,226,214,0.20)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(L.ax - c * 2, L.ay - s2 * 2 + 6.4); ctx.lineTo(L.ax + c * 11.5, L.ay + s2 * 11.5 + 6.4); ctx.stroke();
    // 鞋带
    ctx.strokeStyle = 'rgba(230,226,214,0.28)'; ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(L.ax + k * 2.4 - 1, L.ay - 4.2); ctx.lineTo(L.ax + k * 2.4 + 3.4, L.ay + 0.4); ctx.stroke(); }
    // 裤脚压靴口
    ctx.fillStyle = col; rr(L.ax - wS * 0.50 - 1.6, L.ay - 7.5, wS * 1.0, 6.4, 2); ctx.fill();
    ctx.strokeStyle = OL; ctx.lineWidth = 1.6; rr(L.ax - wS * 0.50 - 1.6, L.ay - 7.5, wS * 1.0, 6.4, 2); ctx.stroke();
  }

  // 手臂（上臂 + 前臂：袖子 → 卷袖/缠布/皮肤）+ 手
  function v35Arm(HC, sx, sy, ex, ey, hx, hy, back, drawHand, handR) {
    const wUp = 10.8 * HC.bulk * HC.armK, wFore = 9.4 * HC.bulk * HC.armK;
    const top = back ? HC.topD : HC.top;
    v21Seg(sx, sy, ex, ey, wUp, wUp * 0.9, top, OL, 2.4);
    // 袖褶
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1.2;
    const mx = sx + (ex - sx) * 0.55, my = sy + (ey - sy) * 0.55;
    ctx.beginPath(); ctx.moveTo(mx - wUp * 0.3, my - 1); ctx.lineTo(mx + wUp * 0.3, my + 2); ctx.stroke();
    // 前臂：前半段袖子，后半段按英雄着装（缠布 / 卷袖露肤）
    const dx = hx - ex, dy = hy - ey;
    const fx0 = ex, fy0 = ey, fx1 = ex + dx * 0.52, fy1 = ey + dy * 0.52, fx2 = hx, fy2 = hy;
    if (HC.armStyle === 'wrap') {
      const wc = back ? '#4a4032' : '#6b5a44';
      v21Seg(fx0, fy0, fx1, fy1, wFore, wFore * 0.92, back ? HC.topD : HC.top, OL, 2.4);
      v21Seg(fx1 - dx * 0.06, fy1 - dy * 0.06, fx2, fy2, wFore * 0.94, wFore * 0.80, wc, OL, 2.4);
      ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 1.1;
      for (let k = 0; k < 3; k++) { const t = 0.22 + k * 0.24; ctx.beginPath(); ctx.moveTo(fx1 + dx * t - 3, fy1 + dy * t - 3); ctx.lineTo(fx1 + dx * t + 3, fy1 + dy * t + 3); ctx.stroke(); }
    } else {
      const sk = back ? HC.skinD : HC.skin;
      v21Seg(fx0, fy0, fx1, fy1, wFore, wFore * 0.86, back ? HC.topD : HC.top, OL, 2.4);
      // 卷起的袖口
      const nx = -dy, ny = dx, nl = Math.hypot(nx, ny) || 1;
      ctx.fillStyle = back ? HC.topD : HC.top; rr(fx1 - 3 + (nx / nl) * 0, fy1 - 6, 6, 12, 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; rr(fx1 - 3, fy1 - 6, 6, 12, 2); ctx.stroke();
      v21Seg(fx1, fy1, fx2, fy2, wFore * 0.86, wFore * 0.74, sk, OL, 2.4);
    }
    if (drawHand !== false) {
      const hc = HC.glove || HC.skin;
      v21DrawHand(hx, hy, handR, back && !HC.glove ? HC.skinD : hc, OL);
      // 指节分线
      ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(hx - handR * 0.6, hy - handR * 0.25); ctx.lineTo(hx + handR * 0.6, hy - handR * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx - handR * 0.15, hy - handR * 0.7); ctx.lineTo(hx - handR * 0.15, hy + handR * 0.7); ctx.stroke();
    }
  }

  // 躯干（上衣 + 褶皱 + 拉链 + 口袋 + 护甲层 + 领口围巾）
  function v35Torso(HC, hipX, hipY, chestX, chestY, lean, atkMelee, twistLean, lungeX, sprint, ph, moving, P32) {
    const sw = HC.shW, hw = HC.hipW;
    const fc = (c) => c;
    const torsoPts = [[hipX - hw, hipY + 2], [hipX + hw, hipY + 2], [chestX + sw * 0.9, chestY + 4], [chestX + sw, chestY - 0.5], [chestX + sw * 0.82, chestY - 4.2], [chestX - sw * 0.9, chestY - 4.2], [chestX - sw * 1.04, chestY], [chestX - sw * 0.92, chestY + 5]];
    v21Poly(torsoPts, HC.top, OL, 3.0);
    ctx.save(); v21Path(torsoPts); ctx.clip();
    // 背光面
    ctx.fillStyle = HC.topD; ctx.beginPath(); ctx.moveTo(chestX - sw * 1.4, chestY - 8); ctx.lineTo(chestX - sw * 0.18, chestY - 8); ctx.lineTo(hipX - hw * 0.05, hipY + 6); ctx.lineTo(hipX - hw * 1.5, hipY + 6); ctx.closePath(); ctx.fill();
    // 受光面
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.1, chestY - 4); ctx.lineTo(chestX + sw * 0.86, chestY - 3); ctx.lineTo(hipX + hw * 0.8, hipY - 2); ctx.lineTo(hipX + hw * 0.1, hipY - 4); ctx.closePath(); ctx.fill();
    // 衣褶（随奔跑/挥砍产生）
    ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 1.4;
    const fold = sprint ? 2.2 : (moving ? 1.2 : 0.6);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(hipX - hw * 0.7 + k * hw * 0.55, hipY - 2); ctx.lineTo(chestX - sw * 0.2 + k * sw * 0.32, chestY + 14 + k * 2); ctx.stroke(); }
    // 拉链/门襟
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(chestX + sw * 0.42, chestY - 3); ctx.lineTo(hipX + hw * 0.30, hipY + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,160,140,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(chestX + sw * 0.42 + 1.4, chestY - 3); ctx.lineTo(hipX + hw * 0.30 + 1.4, hipY + 1); ctx.stroke(); ctx.setLineDash([]);
    // 胸袋 + 拉链头
    ctx.fillStyle = 'rgba(0,0,0,0.26)'; rr(chestX + sw * 0.12, chestY + 12, sw * 0.52, 7, 1.6); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,160,0.55)'; ctx.fillRect(chestX + sw * 0.36, chestY - 3.2, 2.4, 4.2);
    // 下摆压暗
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hipX - hw - 2.5, hipY - 4, hw * 2.3, 6.4);
    ctx.restore();

    // 腰带 + 扣 + 腰包
    ctx.fillStyle = '#221c16'; ctx.fillRect(hipX - hw - 2, hipY - 5.8, hw * 2 + 4, 5.5);
    ctx.fillStyle = '#9a8a58'; ctx.fillRect(hipX + 1.8, hipY - 5.8, 4.4, 5.5);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(hipX + 3.2, hipY - 5.8, 1.6, 5.5);
    ctx.fillStyle = '#2a2f36'; rr(hipX - hw - 5.5, hipY - 6, 6, 11, 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; rr(hipX - hw - 5.5, hipY - 6, 6, 11, 2); ctx.stroke();

    // ---- 英雄专属：白大褂下摆 / 胸挂 ----
    if (HC.acc.indexOf('coat') >= 0) {
      const hem = Math.sin(gameT * 7) * 1.6 + (sprint ? 5 : 0) + P32.hemSway * 0.6;
      ctx.fillStyle = HC.top; ctx.beginPath(); ctx.moveTo(hipX - hw - 2, hipY - 1); ctx.lineTo(hipX + hw + 2, hipY - 1); ctx.lineTo(hipX + hw + 5 + hem * 0.5, hipY + 24); ctx.lineTo(hipX - hw - 5 - hem * 0.5, hipY + 24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(hipX + 0.5, hipY); ctx.lineTo(hipX + 0.5 + hem * 0.3, hipY + 23); ctx.stroke();
    }
    if (HC.acc.indexOf('rig') >= 0) {
      ctx.save(); ctx.translate(chestX + 0.6, chestY + 6); ctx.rotate(lean);
      // 胸挂：两条斜带 + 3 个弹匣包
      ctx.strokeStyle = '#1c1f1a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-sw * 0.7, -8); ctx.lineTo(sw * 0.2, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sw * 0.8, -8); ctx.lineTo(-sw * 0.1, 2); ctx.stroke();
      for (let k = 0; k < 3; k++) { const px = -6 + k * 6.4; ctx.fillStyle = '#2e332c'; rr(px, 5, 5.2, 12, 1.6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.4; rr(px, 5, 5.2, 12, 1.6); ctx.stroke(); ctx.fillStyle = '#c8a94a'; ctx.fillRect(px + 1.4, 4, 2.4, 2.4); }
      ctx.restore();
    }
    // ---- 护甲层（按 torso 防具） ----
    ctx.save(); ctx.translate(chestX + 0.8, chestY + 4); ctx.rotate(lean);
    if (HC.torsoDef === 'scrapplate') {
      v21Poly([[-10.4, -5.2], [10.4, -5.2], [13.6, 3.9], [12.3, 20.8], [-8.4, 20.8], [-12.3, 5.2]], '#6b6656', OL, 2.6);
      ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-9 + (k % 2) * 2, -2 + k * 8); ctx.lineTo(10 - (k % 2) * 1.5, 1 + k * 8); ctx.stroke(); }
      ctx.fillStyle = '#c9c2ac'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(-7.5 + (k % 2) * 15 + (k > 1 ? 1.5 : 0), -3 + Math.floor(k / 2) * 19, 1.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(140,70,40,0.5)'; ctx.beginPath(); ctx.ellipse(-3, 12, 4, 2.6, 0.4, 0, Math.PI * 2); ctx.fill();
    } else if (HC.torsoDef === 'kevlar') {
      v21Poly([[-10.2, -5.2], [10.2, -5.2], [13.2, 3.4], [12.0, 20.8], [-8.2, 20.8], [-12.0, 4.8]], '#33454f', OL, 2.6);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-8.4, -2.6, 16.8, 3.6);
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(2.6, -2.6, 7.8, 20.8);
      // MOLLE 织带 3 行 + 侧扣
      ctx.fillStyle = 'rgba(0,0,0,0.38)'; for (let k = 0; k < 3; k++) ctx.fillRect(-8, 5 + k * 5.2, 15.4, 1.8);
      ctx.fillStyle = '#1b2328'; rr(-11.4, 2, 3.2, 15, 1.4); ctx.fill(); rr(11.4, 2, 3.2, 15, 1.4); ctx.fill();
      ctx.fillStyle = '#8fa4b2'; ctx.fillRect(-2.4, 8, 4.4, 2.2);
    } else if (HC.torsoDef === 'riot_vest') {
      v21Poly([[-10.6, -5.4], [10.6, -5.4], [14.0, 3.6], [12.6, 21.2], [-8.6, 21.2], [-12.8, 5.4]], '#333c44', OL, 2.8);
      ctx.fillStyle = 'rgba(255,255,255,0.11)'; ctx.fillRect(-8.2, -2.8, 16.4, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(2.8, -2.8, 8.2, 21.2);
      // 胸前硬板 + 侧板
      ctx.fillStyle = '#1e252b'; rr(-9.4, 3.2, 18.8, 15.6, 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2; rr(-9.4, 3.2, 18.8, 15.6, 2); ctx.stroke();
      ctx.fillStyle = 'rgba(210,220,230,0.22)'; rr(-8.4, 4.2, 16.8, 3.2, 1.4); ctx.fill();
      ctx.fillStyle = '#1e252b'; ctx.fillRect(-10.4, 13.2, 22, 3.4);
      text('RIOT', 0.2, 15.8, 'rgba(220,230,240,0.55)', 5.6, 'center', 900);
      ctx.fillStyle = '#0f1318'; for (let k = 0; k < 4; k++) ctx.fillRect(-9 + k * 5.6, 1.2 - 3, 1.6, 3.4);
    }
    ctx.restore();

    // 肩甲（凯恩：前肩）
    if (HC.acc.indexOf('shoulder') >= 0) {
      ctx.save(); ctx.translate(chestX + 2.4, chestY - 1.2); ctx.rotate(lean * 0.6);
      ctx.fillStyle = '#2e3630'; ctx.beginPath(); ctx.ellipse(2.4, -1, sw * 0.54, 9.4, -0.18, Math.PI, Math.PI * 2); ctx.lineTo(sw * 0.54 + 2, 4); ctx.lineTo(-sw * 0.3, 5.4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.ellipse(0.4, -2.6, sw * 0.32, 4.0, -0.2, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a8f7a'; ctx.beginPath(); ctx.arc(5.4, 1.6, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(-1.6, 2.2, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 衣领 + 围巾（带惯性摆动）
    ctx.save(); ctx.translate(chestX, chestY + 0.5); ctx.rotate(lean);
    const scarfLong = HC.acc.indexOf('scarfLong') >= 0;
    ctx.fillStyle = HC.scarf; rr(-10.4, -5.5, 22, 7.3, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; rr(-10.4, -5.5, 22, 7.3, 3); ctx.stroke();
    const swv = Math.sin(gameT * 7) * 2.6 + (sprint ? 6 : 0) + P32.hemSway;
    const tailLen = scarfLong ? 1.45 : 1.0;
    ctx.fillStyle = HC.scarf; ctx.beginPath(); ctx.moveTo(-7.8, -3.4); ctx.quadraticCurveTo(-21 * tailLen - (sprint ? 9 : 0), 0.6 + swv, -30 * tailLen - (sprint ? 12 : 0), 11.4 * tailLen + swv); ctx.quadraticCurveTo(-27 * tailLen, 16.4 * tailLen + swv, -22 * tailLen, 13.4 * tailLen + swv); ctx.quadraticCurveTo(-15 * tailLen, 7.4 + swv, -7.8, 2.0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.0; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.moveTo(-9, -2.4); ctx.quadraticCurveTo(-19 * tailLen, 2.6 + swv, -26 * tailLen, 10.6 * tailLen + swv); ctx.lineTo(-24 * tailLen, 12 * tailLen + swv); ctx.quadraticCurveTo(-17 * tailLen, 5 + swv, -9, -0.6); ctx.closePath(); ctx.fill();
    // 围巾织纹
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-11, -1.6); ctx.lineTo(-18 * tailLen, 4.4 + swv * 0.7); ctx.stroke();
    // 阿梅：口罩挂脖
    if (HC.acc.indexOf('mask') >= 0) {
      ctx.fillStyle = '#d8dde2'; rr(4.4, 1.2, 9.6, 6.4, 2.4); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; rr(4.4, 1.2, 9.6, 6.4, 2.4); ctx.stroke();
      ctx.strokeStyle = 'rgba(230,235,240,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(6, 1.6); ctx.lineTo(12, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6.2, 7); ctx.lineTo(-1, 4.2); ctx.stroke();
    }
    ctx.restore();
  }

  // 背包（按 backpack 防具 + packExt 挂包数量）
  function v35Backpack(HC, chestX, chestY, lean, atkMelee, lungeX, twistLean, moving, ph, P32) {
    const bp = HC.bpDef;
    const bpCol = ({ satchel: '#5a5142', schoolbag: '#34495a', hiking: '#5c4438', milpack: '#3b4236' })[bp] || '#5a5142';
    const bpRot = lean * 0.8 + (atkMelee ? -twistLean * 0.9 : 0) + (moving ? Math.sin(ph * 2) * 0.05 : 0) - P32.bagSway * 0.5;
    ctx.save(); ctx.translate(chestX - 5.2 - (atkMelee ? lungeX * 0.35 : 0) - P32.bagSway, chestY + 9.1 + (atkMelee ? Math.abs(twistLean) * 4 : 0)); ctx.rotate(bpRot);
    v21Poly([[-19.5, -17], [-4, -19.5], [0, 15.6], [-15.6, 18.2]], bpCol, OL, 2.8);
    if (bp === 'satchel') {
      // 帆布挎包：翻盖 + 扣带
      ctx.fillStyle = v6Shade(bpCol, 0.78); ctx.beginPath(); ctx.moveTo(-19.5, -17); ctx.lineTo(-4, -19.5); ctx.lineTo(-3.4, -6); ctx.lineTo(-17.4, -3.6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#b8a878'; rr(-11.2, -6.4, 3.6, 7, 1.4); ctx.fill();
      ctx.strokeStyle = 'rgba(150,130,90,0.50)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-7, -19); ctx.quadraticCurveTo(1, -27, 9, -31); ctx.stroke();
    } else if (bp === 'schoolbag') {
      // 双肩书包：主袋 + 前副袋 + 反光条 + 拉链
      ctx.fillStyle = v6Shade(bpCol, 0.72); rr(-17, -8, 12.4, 21, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; rr(-17, -8, 12.4, 21, 3); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-18.2, -14.6, 3.6, 24);
      ctx.fillStyle = 'rgba(220,230,150,0.5)'; ctx.fillRect(-14, 6, 8, 2.2);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-18, -10); ctx.lineTo(-4, -12.4); ctx.stroke();
    } else if (bp === 'hiking') {
      // 登山包：高包体 + 顶盖 + 睡袋卷 + 侧袋 + 冰镐绳
      ctx.fillStyle = v6Shade(bpCol, 0.74); rr(-21, -28, 16, 12, 4); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; rr(-21, -28, 16, 12, 4); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-16, -27); ctx.lineTo(-16, -17); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-10.4, -27); ctx.lineTo(-10.4, -17); ctx.stroke();
      ctx.fillStyle = '#7a4a2e'; rr(-24.6, -1, 6.2, 15, 2.4); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.4; rr(-24.6, -1, 6.2, 15, 2.4); ctx.stroke();
      ctx.fillStyle = '#9a8a58'; rr(-13, 6.2, 9, 2.2); ctx.fill();
    } else if (bp === 'milpack') {
      // 军用背包：MOLLE + 侧挂 + 无线电天线 + 卡扣
      ctx.fillStyle = v6Shade(bpCol, 0.70); rr(-18, -9, 13.4, 22, 2.6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; rr(-18, -9, 13.4, 22, 2.6); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.36)'; for (let k = 0; k < 3; k++) ctx.fillRect(-17, -3 + k * 5.4, 11.6, 1.8);
      ctx.fillStyle = '#2a2420'; rr(-19, -24, 4.6, 9, 1.4); ctx.fill();
      ctx.strokeStyle = '#8a8a7a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-16.8, -24); ctx.lineTo(-18.4, -44); ctx.stroke();
      ctx.fillStyle = Math.floor(gameT * 2.2) % 2 ? '#e0554a' : '#5a2420'; ctx.beginPath(); ctx.arc(-18.4, -45, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9a8a58'; ctx.fillRect(-6, -15, 6.4, 2.4);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(-16, -0.6, 13.2, 3.6);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(-18.5, -15.5, 4.2, 25);
    // packExt 挂包
    for (let i = 0; i < (S.packExt || 0); i++) { ctx.fillStyle = v6Shade(bpCol, 0.6); rr(-27.3 - (i % 2) * 5.2, -10.4 + i * 11.7, 7.8, 10.4, 2.6); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.5; rr(-27.3 - (i % 2) * 5.2, -10.4 + i * 11.7, 7.8, 10.4, 2.6); ctx.stroke(); }
    ctx.restore();
    // 肩带（从肩到包）
    ctx.strokeStyle = v6Shade(bpCol, 0.55); ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(chestX + 1.6, chestY + 2.4); ctx.lineTo(chestX - 4.6, chestY + 14); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.strokeStyle = OL; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.moveTo(chestX + 2.8, chestY + 2.4); ctx.lineTo(chestX - 3.4, chestY + 14); ctx.stroke();
  }

  // 头部（按英雄发型 + 防具头盔/安全帽/棒球帽/防暴头盔）
  function v35Head(hx, hy, ang, HC, opt) {
    opt = opt || {};
    const w = V21B.headW * HC.headS, h = V21B.headH * HC.headS;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
    ctx.fillStyle = HC.skinD; ctx.fillRect(-w * 0.20, h * 0.30, w * 0.40, h * 0.34);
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
    ctx.fillStyle = HC.skin; headPath(); ctx.fill();
    ctx.save(); headPath(); ctx.clip();
    ctx.fillStyle = HC.skinD; ctx.beginPath(); ctx.moveTo(-w * 0.62, -h * 0.6); ctx.lineTo(-w * 0.08, -h * 0.6); ctx.lineTo(w * 0.00, h * 0.05); ctx.lineTo(-w * 0.16, h * 0.62); ctx.lineTo(-w * 0.62, h * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(24,18,14,0.22)'; ctx.beginPath(); ctx.moveTo(w * 0.04, h * 0.20); ctx.lineTo(w * 0.66, h * 0.16); ctx.lineTo(w * 0.66, h * 0.64); ctx.lineTo(-w * 0.12, h * 0.64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(26,18,14,0.18)'; ctx.beginPath(); ctx.ellipse(w * 0.16, h * 0.15, w * 0.16, h * 0.06, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 眼窝 / 眼 / 眉 / 鼻 / 嘴 / 耳 / 疤
    ctx.fillStyle = 'rgba(14,11,10,0.88)'; ctx.beginPath(); ctx.ellipse(w * 0.24, -h * 0.05, w * 0.175, h * 0.085, 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e6e0cf'; ctx.beginPath(); ctx.ellipse(w * 0.27, -h * 0.04, w * 0.088, h * 0.044, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(w * 0.315, -h * 0.04, w * 0.044, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = HC.hair; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.06, -h * 0.155 + (opt.frown || 0) * 0.02); ctx.lineTo(w * 0.43, -h * 0.105); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,14,12,0.62)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.015); ctx.lineTo(w * 0.32, h * 0.005); ctx.stroke();
    ctx.strokeStyle = 'rgba(28,18,14,0.6)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(w * 0.33, h * 0.14); ctx.lineTo(w * 0.30, h * 0.32); ctx.stroke();
    ctx.strokeStyle = '#33201b'; ctx.lineWidth = 2.0; ctx.beginPath(); ctx.moveTo(w * 0.18, h * 0.335 + (opt.frown || 0) * 0.025); ctx.lineTo(w * 0.41, h * 0.33); ctx.stroke();
    ctx.fillStyle = HC.skinD; ctx.beginPath(); ctx.ellipse(-w * 0.14, h * 0.03, w * 0.075, h * 0.10, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(110,72,62,0.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(w * 0.08, -h * 0.27); ctx.lineTo(w * 0.20, h * 0.02); ctx.stroke();

    // ---- 发型（英雄） ----
    const hs = HC.hairStyle;
    if (hs === 'ponytail' || hs === 'lowbun') {
      // 贴颅头发 + 发髻/马尾
      ctx.fillStyle = HC.hair; ctx.beginPath();
      ctx.moveTo(-w * 0.52, -h * 0.02); ctx.quadraticCurveTo(-w * 0.62, -h * 0.62, -w * 0.02, -h * 0.64); ctx.quadraticCurveTo(w * 0.50, -h * 0.60, w * 0.50, -h * 0.20);
      ctx.lineTo(w * 0.30, -h * 0.30); ctx.lineTo(w * 0.12, -h * 0.22); ctx.lineTo(-w * 0.10, -h * 0.30); ctx.lineTo(-w * 0.24, h * 0.06); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
      if (hs === 'ponytail') {
        const sway = Math.sin(gameT * 5.4) * 2.4 + (opt.sprint ? 4 : 0) + (P && P.walkT ? Math.sin(P.walkT * 4.5) * 2 : 0);
        ctx.fillStyle = HC.hair; ctx.beginPath(); ctx.moveTo(-w * 0.46, -h * 0.38); ctx.quadraticCurveTo(-w * 1.05 - sway * 0.4, -h * 0.30 + sway, -w * 1.18 - sway * 0.6, h * 0.22 + sway * 1.3); ctx.quadraticCurveTo(-w * 0.86 - sway * 0.2, h * 0.02 + sway * 0.6, -w * 0.44, -h * 0.08); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#b8503a'; rr(-w * 0.60, -h * 0.36, w * 0.18, h * 0.11, 2); ctx.fill();
      } else {
        ctx.fillStyle = HC.hair; ctx.beginPath(); ctx.arc(-w * 0.52, h * 0.10, w * 0.30, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(-w * 0.58, h * 0.03, w * 0.10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b8503a'; rr(-w * 0.62, -h * 0.02, w * 0.16, h * 0.09, 1.6); ctx.fill();
      }
    } else if (hs === 'buzz') {
      ctx.fillStyle = HC.hair; ctx.beginPath(); ctx.moveTo(-w * 0.50, -h * 0.02); ctx.quadraticCurveTo(-w * 0.56, -h * 0.58, 0, -h * 0.60); ctx.quadraticCurveTo(w * 0.46, -h * 0.56, w * 0.48, -h * 0.20); ctx.lineTo(w * 0.26, -h * 0.30); ctx.lineTo(-w * 0.22, -h * 0.24); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.ellipse(-w * 0.10, -h * 0.48, w * 0.22, h * 0.04, -0.1, 0, Math.PI * 2); ctx.fill();
    } else {
      // short（陈默）：原有短乱发 + 鬓角
      ctx.fillStyle = HC.hair; ctx.beginPath();
      ctx.moveTo(-w * 0.52, h * 0.02); ctx.quadraticCurveTo(-w * 0.64, -h * 0.56, -w * 0.02, -h * 0.56); ctx.quadraticCurveTo(w * 0.40, -h * 0.56, w * 0.48, -h * 0.26);
      ctx.lineTo(w * 0.30, -h * 0.30); ctx.lineTo(w * 0.22, -h * 0.20); ctx.lineTo(w * 0.10, -h * 0.28); ctx.lineTo(-w * 0.04, -h * 0.16); ctx.lineTo(-w * 0.20, -h * 0.24); ctx.lineTo(-w * 0.22, h * 0.04);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = 'rgba(20,18,18,0.75)'; ctx.beginPath(); ctx.moveTo(-w * 0.48, 0); ctx.lineTo(-w * 0.34, h * 0.38); ctx.lineTo(-w * 0.24, h * 0.30); ctx.lineTo(-w * 0.30, -h * 0.04); ctx.closePath(); ctx.fill();
    }

    // ---- 头部防具（按 head 防具 def） ----
    const hd = HC.headDef;
    if (hd === 'riot_helm' || hd === 'helmet') {
      // 防暴头盔：圆盔 + 面罩（玻璃反光）+ 下颌护片 + 盔沿
      ctx.fillStyle = '#2a3138'; ctx.beginPath(); ctx.moveTo(-w * 0.58, h * 0.02); ctx.quadraticCurveTo(-w * 0.66, -h * 0.68, w * 0.06, -h * 0.70); ctx.quadraticCurveTo(w * 0.62, -h * 0.64, w * 0.60, -h * 0.12); ctx.lineTo(w * 0.34, -h * 0.14); ctx.lineTo(-w * 0.32, -h * 0.04); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 2.8; ctx.stroke();
      ctx.fillStyle = '#1b232a'; ctx.fillRect(-w * 0.62, -h * 0.10, w * 1.28, h * 0.10);
      // 面罩
      ctx.fillStyle = 'rgba(150,205,235,0.34)'; ctx.beginPath(); ctx.moveTo(w * 0.16, -h * 0.12); ctx.lineTo(w * 0.66, -h * 0.14); ctx.lineTo(w * 0.60, h * 0.20); ctx.lineTo(w * 0.18, h * 0.16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(205,235,250,0.60)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(w * 0.30, -h * 0.08); ctx.lineTo(w * 0.42, h * 0.10); ctx.stroke();
      // 下颌护片 + 盔徽
      ctx.fillStyle = '#20262c'; rr(w * 0.06, h * 0.22, w * 0.52, h * 0.26, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.8; rr(w * 0.06, h * 0.22, w * 0.52, h * 0.26, 3); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.ellipse(-w * 0.14, -h * 0.50, w * 0.26, h * 0.07, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8b25a'; ctx.beginPath(); ctx.arc(w * 0.10, -h * 0.44, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (hd === 'hardhat') {
      ctx.fillStyle = '#a8842e'; ctx.beginPath(); ctx.moveTo(-w * 0.60, -h * 0.10); ctx.quadraticCurveTo(-w * 0.62, -h * 0.68, w * 0.02, -h * 0.70); ctx.quadraticCurveTo(w * 0.54, -h * 0.66, w * 0.60, -h * 0.18); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = '#8a6a22'; rr(-w * 0.66, -h * 0.22, w * 1.46, h * 0.12, 2); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.ellipse(-w * 0.1, -h * 0.52, w * 0.28, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      // 头盔筋线 + 前灯
      ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-w * 0.04, -h * 0.68); ctx.lineTo(-w * 0.02, -h * 0.24); ctx.stroke();
      ctx.fillStyle = '#2a2f36'; rr(w * 0.24, -h * 0.44, 8, 7, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,240,190,0.85)'; ctx.beginPath(); ctx.arc(w * 0.24 + 8, -h * 0.44 + 3.5, 2.3, 0, Math.PI * 2); ctx.fill();
    } else if (hd === 'cap') {
      ctx.fillStyle = '#33465a'; ctx.beginPath(); ctx.moveTo(-w * 0.54, -h * 0.08); ctx.quadraticCurveTo(-w * 0.56, -h * 0.60, w * 0.04, -h * 0.62); ctx.quadraticCurveTo(w * 0.48, -h * 0.58, w * 0.52, -h * 0.22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#243342'; ctx.beginPath(); ctx.moveTo(w * 0.30, -h * 0.24); ctx.lineTo(w * 0.94, -h * 0.20); ctx.lineTo(w * 0.66, -h * 0.08); ctx.lineTo(w * 0.34, -h * 0.12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#c8b25a'; ctx.beginPath(); ctx.arc(w * 0.02, -h * 0.46, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    // 凯恩：额前护目镜（无头盔时）
    if (!hd && HC.acc.indexOf('shoulder') >= 0) {
      ctx.strokeStyle = '#1b1e1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-w * 0.46, -h * 0.30); ctx.lineTo(w * 0.38, -h * 0.34); ctx.stroke();
      ctx.fillStyle = '#2a3138'; rr(-w * 0.10, -h * 0.46, w * 0.42, h * 0.22, 3); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; rr(-w * 0.10, -h * 0.46, w * 0.42, h * 0.22, 3); ctx.stroke();
      ctx.fillStyle = 'rgba(150,210,235,0.5)'; rr(w * 0.02, -h * 0.42, w * 0.10, h * 0.14, 2); ctx.fill(); rr(w * 0.18, -h * 0.42, w * 0.10, h * 0.14, 2); ctx.fill();
    }
    if (opt.sweat) { ctx.fillStyle = 'rgba(170,215,240,0.8)'; ctx.beginPath(); ctx.ellipse(w * 0.44, -h * 0.34 - Math.sin(gameT * 5) * 1.5, 1.8, 2.8, 0.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // 残影（翻滚/冲刺）
  function v35Ghosts() {
    const V32 = (window.__UC && window.__UC.v32 && window.__UC.v32.V32) || null; if (!V32) return;
    for (const g of (V32.ghosts || [])) {
      const k = clamp(g.t / g.life, 0, 1);
      ctx.save(); ctx.globalAlpha = 0.30 * k; ctx.fillStyle = '#9fc4de';
      ctx.beginPath(); ctx.ellipse(g.sx, g.feetY - 34, 30 * (1 - 0.2 * k), 34 * (1 - 0.1 * k), 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // 翻滚（团身滚动，服装/护甲/头部跟随）
  function v35Roll(sx, feetY, dir, V32) {
    const r = V32.roll, u = clamp(r.t / r.dur, 0, 1);
    const HC = v35Colors();
    ctx.save(); ctx.translate(sx, feetY);
    if (r.t < r.inv) ctx.globalAlpha = 0.94;
    ctx.fillStyle = 'rgba(2,4,7,0.42)'; ctx.beginPath(); ctx.ellipse(0, 4, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
    const rise = Math.sin(Math.PI * u); const cy = -30 - rise * 10;
    const rollAng = dir * (u < 0.82 ? u / 0.82 : 1) * Math.PI * 2;
    ctx.save(); ctx.translate(0, cy); ctx.rotate(rollAng); ctx.scale(dir, 1);
    ctx.save(); ctx.rotate(-Math.sin(Math.PI * u) * 0.25);
    // 背包贴背
    ctx.fillStyle = '#5a5142'; rr(-30, -8, 12, 24, 4); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; rr(-30, -8, 12, 24, 4); ctx.stroke();
    v21Seg(-16, -2, 16, -4, 22, 26, HC.top, OL, 2.8);
    v21Seg(8, 4, 24, 10, 12, 10, HC.pants, OL, 2.6);
    v21Seg(24, 10, 12, 20, 10, 8.5, HC.pantsD, OL, 2.2);
    v21Seg(-10, 4, -20, 14, 11, 9, HC.pantsD, OL, 2.4);
    v21Seg(0, -8, 14, -14, 10, 8, HC.topD, OL, 2.4);
    ctx.restore();
    v35Head(-10, -12, 0.55, HC, {});
    ctx.restore();
    // 尘土
    const dust = Math.sin(Math.PI * u) * 0.6;
    ctx.fillStyle = `rgba(190,180,160,${0.25 * dust})`;
    ctx.beginPath(); ctx.ellipse(-dir * 22, 2, 16 + 10 * u, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // =====================================================================================
  //  2) 主角绘制（v35：位置/姿态数学 100% 沿用 v32 手感，只重绘形体与着装）
  // =====================================================================================
  function v35Metrics(HC) {
    const M = V21B;
    return {
      hipH: M.hipH, thigh: M.thigh * HC.legK, shin: M.shin * HC.legK, foot: M.foot, torso: M.torso, neck: M.neck,
      headH: M.headH, headW: M.headW, shW: M.shW * HC.shW / 15.6, hipW: M.hipW * HC.hipW / 7.9,
      upArm: M.upArm * HC.armK, foreArm: M.foreArm * HC.armK, handR: M.handR,
    };
  }
  function v32SwingEase(u, heavy) {
    u = clamp(u, 0, 1);
    const wind = heavy ? 0.28 : 0.20, hit = heavy ? 0.64 : 0.60;
    if (u < wind) return -0.08 * (u / wind) * (heavy ? 1.7 : 1);
    if (u < hit) { const t = (u - wind) / (hit - wind); return -0.08 + 1.11 * (t * t * (3 - 2 * t)); }
    const t = (u - hit) / (1 - hit);
    return 1.03 + 0.05 * Math.sin(t * Math.PI) - 0.06 * t;
  }

  function v35DrawPlayer() {
    const V32r = (window.__UC && window.__UC.v32 && window.__UC.v32.V32) || null;
    if (!V32r || !V32r.pose) return v32DrawPlayer()();
    if (P.dead) return v32DrawPlayer()();
    const sx = P.x * PPM - camX, feetY = GY - (P.y || 0) * PPM;
    const facing = (typeof v9SafeFacing === 'function' && v9SafeFacing()) || playerFacing();
    const inSafe = S.sceneId === 'safehouse';
    const P32 = V32r.pose;
    const dt = V32r.realDt || 0.016;
    v35Ghosts(sx, feetY);
    if (V32r.roll.on && V32r.roll.t > 0) { v35Roll(sx, feetY, V32r.roll.dir, V32r); return; }

    const shR = Math.max(13, 36 - (P.y || 0) * 18);
    ctx.fillStyle = `rgba(2,4,7,${clamp(0.50 - (P.y || 0) * 0.12, 0.16, 0.50)})`; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(sx, GY + 5, shR * 0.55, 5.2, 0, 0, Math.PI * 2); ctx.fill();

    const HC = v35Colors();
    const id = S.weaponId || 'fists', w = WEAPONS[id] || WEAPONS.fists, isGun = w.kind === 'gun';
    const cat = (window.__UC.v32.cat ? window.__UC.v32.cat(id) : 'blunt');
    const flash = (P.hurtStun > 0 || (hurtFlash || 0) > 0.34);

    const moving = P32.stride > 0.04 && P.onGround !== false;
    const air = P.onGround === false;
    const sprint = P32.sprintK > 0.5;
    const cK = P32.crouchK;
    const ph = (P.walkT || 0) * 4.5;
    const br = Math.sin(gameT * 2.2) * 0.9;
    const atkMelee = !!(P.attackAnim > 0 && !isGun && P.swing);
    const swU = atkMelee ? clamp(1 - P.attackAnim / (P.attackDur || P.swing.dur || 0.26), 0, 1) : 0;
    const heavy = !!(P.swing && P.swing.heavy);
    const swE = atkMelee ? v32SwingEase(swU, heavy) : 0;
    const bell = atkMelee ? Math.sin(clamp(swU * 1.1, 0, 1) * Math.PI) : 0;
    const twistLean = atkMelee ? ((P.swing.dir === 'down' || P.swing.dir === 'heavy' ? 0.20 : P.swing.dir === 'back' ? -0.26 : P.swing.dir === 'up' ? -0.13 : 0.13) * bell * (heavy ? 1.4 : 1)) : 0;
    const lungeX = atkMelee ? ((P.swing.dir === 'back' ? -6.5 : 6.0) * bell * (heavy ? 1.3 : 1)) : 0;
    const stepF = atkMelee ? ((P.swing.dir === 'back' ? -8 : 9) * bell) : 0, stepB = atkMelee ? ((P.swing.dir === 'back' ? 6 : -5) * bell) : 0;
    let lean = P32.lean + twistLean;
    if (isGun) lean += clamp(V32r.gun.p, -6, 14) * 0.010;
    let hipH = V21B.hipH - 15 * cK;
    const A = P32.stride * (1 - 0.35 * cK);
    const hdT = (P.v21HurtT || 0), hdD = (P.v21HurtDir || 0);
    let hitRot = 0; if (hdT > 0) { const k = clamp(hdT / 0.32, 0, 1); hitRot = hdD * 0.34 * k; lean += hdD * 0.22 * k; }

    ctx.save();
    ctx.translate(sx, feetY);
    if (P.invuln > 0 && V32r.roll.after > 0 && !P.dead) ctx.globalAlpha = 0.86;
    ctx.scale(facing, 1);
    ctx.lineJoin = 'round';

    const M = v35Metrics(HC);

    // ---------- 腿 ----------
    let legF, legB;
    if (air) { legF = { a: 0.72, b: 1.15 }; legB = { a: -0.3, b: 0.5 }; hipH += 1; }
    else if (cK > 0.5) { legF = { a: 0.92 + Math.sin(ph) * A * 0.6, b: 1.3 }; legB = { a: 0.2 + Math.sin(ph + Math.PI) * A * 0.6, b: 1.25 }; }
    else if (moving) {
      legF = { a: Math.sin(ph) * A, b: 0.1 + Math.max(0, -Math.sin(ph - 0.5)) * 1.1 * A * 1.8 };
      legB = { a: Math.sin(ph + Math.PI) * A, b: 0.1 + Math.max(0, -Math.sin(ph + Math.PI - 0.5)) * 1.1 * A * 1.8 };
    } else { legF = { a: 0.08, b: 0.08 }; legB = { a: -0.08, b: 0.08 }; }
    const bobY = moving ? -Math.abs(Math.sin(ph)) * 2.0 * (sprint ? 1.3 : 1) : br * 0.4;
    let hipX = lungeX, hipY = -hipH + bobY;
    const LF = v6LegPts(hipX + 2.2 + stepF, hipY, legF.a + (atkMelee ? stepF * 0.012 : 0), legF.b, M.thigh, M.shin, M.foot);
    const LB = v6LegPts(hipX - 2.2 + stepB, hipY, legB.a + (atkMelee ? stepB * 0.012 : 0), legB.b, M.thigh, M.shin, M.foot);
    const lowest = Math.max(LF.ay, LB.ay); const over = lowest + 3; if (over > 0 && !air) { hipY += -over + 0.01; }

    // ---------- 躯干 ----------
    const chestX = hipX + Math.sin(lean) * M.torso, chestY = hipY - Math.cos(lean) * M.torso;
    const perpX = Math.cos(lean), perpY = Math.sin(lean);
    const shF = { x: chestX + perpX * (4.7 + Math.abs(twistLean) * 24), y: chestY + perpY * 4.7 - 1.8 };
    const shB = { x: chestX - perpX * 6.8, y: chestY - perpY * 6.8 - 1.8 };
    const headAng = lean * 0.55 + (P.hurtStun > 0 ? -0.22 : 0) - 0.08 * cK + Math.sin(gameT * 2.2) * 0.012 + hitRot * 0.5;
    const hcx = chestX + Math.sin(lean + (P.hurtStun > 0 ? -0.26 : 0)) * (M.neck + M.headH * 0.48);
    const hcy = chestY - Math.cos(lean + (P.hurtStun > 0 ? -0.26 : 0)) * (M.neck + M.headH * 0.48) - (air ? 1 : 0);

    // ---------- 手臂 & 武器目标 ----------
    const armLen = M.upArm + M.foreArm;
    let handF = { x: shF.x + 4, y: shF.y + armLen * 0.9 }, handB = { x: shB.x + 2, y: shB.y + armLen * 0.92 };
    let weaponAng = null, showWeapon = true, backSupport = false, safeStow = false;
    const attacking = P.attackAnim > 0;
    if (P.useT > 0 && P.useItem) {
      handB = { x: hcx + 8, y: hcy + M.headH * 0.45 }; showWeapon = false; weaponAng = null;
      handF = { x: shF.x + 7, y: shF.y + armLen * 0.8 };
    } else if (P.pushAnim > 0) {
      const a = P32.aimA; const dx = Math.cos(a), dy = Math.sin(a);
      handF = { x: shF.x + dx * armLen * 0.92, y: shF.y + dy * armLen * 0.92 - 3 };
      handB = { x: shB.x + dx * armLen * 0.86, y: shB.y + dy * armLen * 0.86 - 3 };
      showWeapon = false;
    } else if (!isGun) {
      const cfg = V35_WCFG[cat] || V35_WCFG.pipe;
      const sp = P.swing || v7SwingParams(id, 0, 'front', false);
      const safeIdle = inSafe && P.attackAnim <= 0;
      let swT, reachT;
      if (atkMelee) {
        swT = lerp(sp.a0, sp.a1, swE);
        const lenF = cat === 'blade' ? 0.90 : cat === 'heavy' ? 0.80 : 0.84;
        reachT = armLen * lenF * (1 + 0.14 * clamp(swE, 0, 1.05));
        P32.mA = swT; P32.mL = reachT / armLen;
      } else if (safeIdle) {
        showWeapon = false; safeStow = id !== 'fists'; swT = cfg.idleA; reachT = armLen * 0.88;
      } else {
        const chMax = (typeof V7_CHARGE !== 'undefined' && V7_CHARGE.full) ? V7_CHARGE.full : 0.9;
        const charge = clamp((P.chargeT || 0) / chMax, 0, 1);
        let tA = cfg.idleA, tL = cfg.idleLen;
        if (cK > 0.5) { tA = cfg.crouchA; tL = cfg.crouchLen || cfg.idleLen; }
        if (sprint && cK < 0.5) { tA = cfg.runA; tL = cfg.runLen || 0.52; }
        if (charge > 0) { tA = cfg.idleA - 0.55 * charge; tL = cfg.idleLen * (1 - 0.16 * charge); }
        P32.mA += (tA - P32.mA) * (1 - Math.exp(-dt * 13));
        P32.mL += (tL - P32.mL) * (1 - Math.exp(-dt * 13));
        swT = P32.mA + Math.sin(gameT * 1.9) * 0.02 + (moving ? Math.sin(ph) * 0.05 : 0);
        reachT = armLen * P32.mL;
      }
      const sw = swT, reach = reachT;
      const shx = shF.x + (atkMelee ? Math.cos(sw) * 4.4 * clamp(swE, 0, 1) : 0), shy = shF.y + (atkMelee ? Math.sin(sw) * 3.2 * clamp(swE, 0, 1) : 0);
      handF = { x: shx + Math.cos(sw) * reach, y: shy + Math.sin(sw) * reach };
      weaponAng = (id === 'fists') ? null : sw;
      if (cfg.two && !safeIdle) {
        const gl = Math.max(10, 26 * (cfg.grip || 0.42));
        handB = { x: handF.x - Math.cos(sw) * gl, y: handF.y - Math.sin(sw) * gl };
        backSupport = true;
      } else if (atkMelee && !safeIdle) {
        const swB = lerp(sp.a0, sp.a1, clamp(swE - 0.18, 0, 1)) * 0.62;
        handB = { x: shB.x + Math.cos(swB) * armLen * 0.60 + 4, y: shB.y + Math.sin(swB) * armLen * 0.60 + 10 };
        backSupport = true;
      }
      if (P.attackAnim > 0 && id !== 'fists') {
        if (!P.trail) P.trail = [];
        if (typeof V7_TRAIL_SAMPLES !== 'undefined') {
          if (V7_TRAIL_SAMPLES._owner !== P.trail) { V7_TRAIL_SAMPLES.length = 0; V7_TRAIL_SAMPLES._owner = P.trail; }
          const tipLen = (sp.tip || 60) * 0.76 * (P.attackHeavy ? 1.12 : 1) * (1 + 0.1 * clamp(swE, 0, 1));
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
      }
    } else {
      const g = V35_GCFG[cat] || V35_GCFG.rifle;
      const safeGun = inSafe && !attacking && !P.reloading;
      let holdT = 1;
      if (safeGun) holdT = 0;
      else if (P.reloading) holdT = 0.55;
      else if (sprint && cK < 0.5) holdT = 0.72;
      P32.holdK += (holdT - P32.holdK) * (1 - Math.exp(-dt * 11));
      const rec = V32r.gun;
      const thAim = P32.aimA - clamp(rec.ang, -0.6, 0.6);
      let th = lerp(g.lower, thAim, P32.holdK);
      if (sprint) th += Math.sin(ph) * 0.05;
      let reach = armLen * g.reach * (1 - 0.14 * (1 - P32.holdK));
      reach -= clamp(rec.p, 0, 14);
      const gx = shF.x + Math.cos(th) * reach, gy = shF.y + Math.sin(th) * reach;
      handF = { x: gx, y: gy }; weaponAng = th;
      const dx = Math.cos(th), dy = Math.sin(th), px = -dy, py = dx;
      if (safeGun && P32.holdK < 0.5) { backSupport = false; }
      else {
        backSupport = true;
        let fg = g.fore || 0;
        if (cat === 'shotgun' && rec.pump > 0) { fg -= 15 * Math.sin(clamp(rec.pump, 0, 1) * Math.PI); }
        if (P.reloading) {
          const rp = 1 - P.reloadT / Math.max(0.01, P.reloadTotal || 1);
          const cyc = Math.sin(rp * Math.PI * 2);
          handB = { x: gx - dx * 6 + px * (6 + Math.abs(cyc) * 9), y: gy - dy * 6 + py * (6 + Math.abs(cyc) * 9) + 5 };
        } else if (fg <= 1) { handB = { x: gx - dx * 5 + px * 4.5, y: gy - dy * 5 + py * 4.5 }; }
        else { handB = { x: gx + dx * fg + px * 1.5, y: gy + dy * fg + py * 1.5 }; }
      }
    }
    const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
    const fsw = -P32.armSwing * 0.62 + 0.05 + (moving ? Math.sin(ph + Math.PI) * P32.armSwing * 0.55 : 0);
    const elbB = backSupport ? v6IkElbow(shB.x, shB.y, handB.x, handB.y, M.upArm, M.foreArm)
      : { x: shB.x + Math.sin(fsw) * M.upArm, y: shB.y + Math.cos(fsw) * M.upArm };
    if (!backSupport) { const a2 = fsw + 0.32; handB = { x: elbB.x + Math.sin(a2) * M.foreArm, y: elbB.y + Math.cos(a2) * M.foreArm }; }

    // =============== 绘制（v35 精细化部件） ===============
    const ctxDraw = { P32, atkMelee, twistLean, lungeX, sprint, ph, moving };
    // 1) 后臂
    v35Arm(HC, shB.x, shB.y, elbB.x, elbB.y, handB.x, handB.y, true, true, M.handR);
    // 2) 后腿
    v35Leg(HC, hipX - 2.2 + stepB, hipY, LB, true);
    // 3) 背包
    if (S.gear && S.gear.backpack) v35Backpack(HC, chestX, chestY, lean, atkMelee, lungeX, twistLean, moving, ph, P32);
    // 安全屋待机：武器收在背后
    if (safeStow) {
      ctx.save(); ctx.translate(chestX - 14, chestY + 30); ctx.rotate(-1.2); ctx.scale(0.70, 0.70);
      ctx.globalAlpha *= 0.92; ctx.translate(-4, 0); drawWeaponShape(id, 0);
      ctx.restore();
    }
    // 4) 躯干（含护甲层 / 围巾 / 英雄着装）
    v35Torso(HC, hipX, hipY, chestX, chestY, lean, atkMelee, twistLean, lungeX, sprint, ph, moving, P32);
    // 5) 前腿（+ 护膝/护胫由 v35Leg 处理）
    v35Leg(HC, hipX + 2.2 + stepF, hipY, LF, false);
    // 6) 颈 + 头
    v21Seg(chestX + 0.6, chestY - 2, hcx, hcy + M.headH * 0.34, 8.6, 7.8, HC.skinD, OL, 2.8);
    const pEff = (typeof painEff === 'function' ? painEff() : 0);
    v35Head(hcx, hcy, headAng, HC, { headDef: HC.headDef, sweat: pEff > 40, frown: P.hurtStun > 0 ? -1 : 0, sprint });
    // 7) 前臂 + 武器
    if (showWeapon && id !== 'fists' && weaponAng !== null) {
      if (typeof V12 !== 'undefined' && V12.sw > 0) {
        const pp = clamp(1 - V12.sw / 0.26, 0, 1); const kk = Math.sin(pp * Math.PI);
        ctx.translate(-6 * kk, 15 * kk); ctx.rotate((V12.swDir < 0 ? -1 : 1) * 0.5 * Math.sin(pp * Math.PI * 2)); ctx.globalAlpha *= (0.5 + 0.5 * pp);
      }
      const _wk = (typeof V22_WSCALE !== 'undefined' && V22_WSCALE[id]) || (isGun ? 0.82 : 0.78);
      ctx.save(); ctx.translate(handF.x, handF.y); ctx.rotate(weaponAng); ctx.scale(_wk, _wk);
      if (isGun) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(2.6, -3.9, 62, 15.2, 5.2); ctx.fill(); }
      ctx.translate(isGun ? -8 : -5.5, isGun ? 1.1 : -2.2);
      drawWeaponShape(id, 0);
      ctx.restore();
    }
    v35Arm(HC, shF.x, shF.y, elbF.x, elbF.y, handF.x, handF.y, false, true, M.handR + 0.5);
    // 前手压住握把
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(handF.x, handF.y, M.handR * 0.9, M.handR * 0.8, 0, 0, Math.PI * 2); ctx.fill();

    // 8) 使用物品
    if (P.useT > 0 && P.useItem && ITEMS[P.useItem]) {
      ctx.save(); ctx.translate(handB.x, handB.y - 5); ctx.scale(0.56, 0.56); drawItemIcon(P.useItem, 0, 0, 40); ctx.restore();
      v6Glow(handB.x, handB.y - 6, 18, '140,240,170', 0.4);
    }
    // 9) 受击闪白 / 暗红
    if (flash) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.20; ctx.fillStyle = '#ffe6dc';
      ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 22, 52, lean, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      if ((hurtFlash || 0) > 0.2) { ctx.globalAlpha = 0.30; ctx.fillStyle = '#7a1414'; ctx.beginPath(); ctx.ellipse(chestX, (chestY + hipY) / 2, 22, 52, lean, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // =============== 头顶 UI（与 v32 完全一致） ===============
    const topY = feetY - 135 * (cK > 0.5 ? 0.82 : 1);
    if (P.useT > 0 && P.useTotal > 0) {
      const p = 1 - P.useT / P.useTotal; const it = ITEMS[P.useItem];
      v6Ring(sx, topY + 30, 26, p, '#9fe8a0', 4.5);
      ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 52, topY - 8, 104, 22, 6); ctx.fill();
      text(`使用 ${it ? it.name : ''} (${nf1(Math.max(0, P.useT))}s)`, sx, topY + 7, '#c8f5c8', 12.5, 'center', 700);
    }
    if (P.reloading) {
      const p = 1 - P.reloadT / (P.reloadTotal || 1);
      v6Ring(sx, topY + 36, 24, p, P.reloadKind === 'unjam' ? '#ffb24a' : '#7fd4ff', 4.5);
      ctx.fillStyle = 'rgba(8,12,14,0.72)'; rr(sx - 44, topY - 6, 88, 22, 6); ctx.fill();
      text(P.reloadKind === 'unjam' ? '排除故障' : '装填中', sx, topY + 9, '#cfe6ff', 12.5, 'center', 700);
    }
    if (cK > 0.5 && !P.reloading) { ctx.fillStyle = 'rgba(10,22,16,0.72)'; rr(sx - 30, topY + 4, 60, 19, 5); ctx.fill(); text('潜行中', sx, topY + 17, '#9fe8a0', 12.5, 'center', 800); }
    if (S.bleed > 0 && Math.random() < 0.10) FX.parts.push({ x: P.x + rand(-0.15, 0.15), y: rand(0.5, 1.1), vx: rand(-0.3, 0.3), vy: 0.1, col: '#a01c1c', t: 0.5, life: 0.5, size: rand(2, 3.5), grav: 9 });
    if ((P.chargeT || 0) > 0 && !P.reloading) {
      const full0 = (typeof V7_CHARGE !== 'undefined' && V7_CHARGE.full) ? V7_CHARGE.full : 0.9;
      const cp = clamp(P.chargeT / full0, 0, 1); const full = cp >= 0.999;
      v6Ring(sx, topY + 30, 26, cp, full ? '#ff7a3a' : '#ffd66a', 5);
      if (full) v6Glow(sx, topY + 30, 42, '255,150,70', 0.30);
      ctx.fillStyle = 'rgba(12,8,6,0.78)'; rr(sx - 40, topY - 8, 80, 22, 6); ctx.fill();
      text(full ? '蓄力已满' : '蓄力…', sx, topY + 7, full ? '#ffb060' : '#ffe2a8', 12.5, 'center', 800);
    }
  }

  // 闭包内私有姿态表（与 p32a 同值复制）
  const V35_WCFG = {
    fists: { two: false, idleA: 0.32, idleLen: 0.74, crouchA: 0.40, crouchLen: 0.70, runA: 0.55, runLen: 0.70 },
    bat: { two: false, idleA: -0.98, idleLen: 0.42, crouchA: 0.56, crouchLen: 0.56, runA: 0.95, runLen: 0.50 },
    pipe: { two: false, idleA: 0.62, idleLen: 0.58, crouchA: 0.66, crouchLen: 0.56, runA: 0.95, runLen: 0.50 },
    heavy: { two: true, idleA: 0.62, idleLen: 0.66, crouchA: 0.74, crouchLen: 0.62, runA: 1.0, runLen: 0.52, grip: 0.44 },
    blade: { two: false, idleA: 0.46, idleLen: 0.60, crouchA: 0.64, crouchLen: 0.56, runA: 0.86, runLen: 0.52 },
  };
  const V35_GCFG = {
    pistol: { reach: 0.74, fore: 0, lower: 1.05 },
    revolver: { reach: 0.76, fore: 0, lower: 1.05 },
    shotgun: { reach: 0.66, fore: 26, lower: 0.95 },
    rifle: { reach: 0.64, fore: 27, lower: 0.92 },
    smg: { reach: 0.70, fore: 18, lower: 0.95 },
    crossbow: { reach: 0.68, fore: 22, lower: 0.95 },
  };

  // ---------- 3) 站立展示（标题页备选主角预览） ----------
  function v35DrawStanding(cx, feetY, heroId, sc, weaponId, t) {
    const HC = v35Colors(heroId);
    const M = v35Metrics(HC);
    const dummy = { hemSway: 0, bagSway: 0 };
    ctx.save(); ctx.translate(cx, feetY); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(2,4,7,0.50)'; ctx.beginPath(); ctx.ellipse(0, 4, 36, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 4, 20, 5.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(1.08, 1.08);
    const br = Math.sin((t || 0) * 2.0) * 0.6;
    const hipX = 0, hipY = -M.hipH + br * 0.3;
    const lean = 0.03;
    const chestX = Math.sin(lean) * M.torso, chestY = hipY - Math.cos(lean) * M.torso;
    const LF = v6LegPts(hipX + 2.4, hipY, 0.13, 0.07, M.thigh, M.shin, M.foot);
    const LB = v6LegPts(hipX - 2.4, hipY, -0.13, 0.07, M.thigh, M.shin, M.foot);
    const shF = { x: chestX + 4.7, y: chestY - 1.8 }, shB = { x: chestX - 6.8, y: chestY - 1.8 };
    const armLen = M.upArm + M.foreArm;
    const sw = 0.92 + Math.sin((t || 0) * 1.4) * 0.03;
    const handF = { x: shF.x + Math.cos(sw) * armLen * 0.86, y: shF.y + Math.sin(sw) * armLen * 0.86 };
    const elbF = v6IkElbow(shF.x, shF.y, handF.x, handF.y, M.upArm, M.foreArm);
    const fsw = 0.16;
    const elbB = { x: shB.x + Math.sin(fsw) * M.upArm, y: shB.y + Math.cos(fsw) * M.upArm };
    const handB = { x: elbB.x + Math.sin(fsw + 0.26) * M.foreArm, y: elbB.y + Math.cos(fsw + 0.26) * M.foreArm };
    const hcx = chestX + Math.sin(lean) * (M.neck + M.headH * 0.48), hcy = chestY - Math.cos(lean) * (M.neck + M.headH * 0.48);

    v35Arm(HC, shB.x, shB.y, elbB.x, elbB.y, handB.x, handB.y, true, true, M.handR);
    v35Leg(HC, hipX - 2.4, hipY, LB, true);
    if (S && S.gear && S.gear.backpack) v35Backpack(HC, chestX, chestY, lean, false, 0, 0, false, 0, dummy);
    v35Torso(HC, hipX, hipY, chestX, chestY, lean, false, 0, 0, false, 0, false, dummy);
    v35Leg(HC, hipX + 2.4, hipY, LF, false);
    v21Seg(chestX + 0.6, chestY - 2, hcx, hcy + M.headH * 0.34, 8.6, 7.8, HC.skinD, OL, 2.8);
    v35Head(hcx, hcy, lean * 0.5, HC, { headDef: HC.headDef, sweat: false, frown: 0, sprint: false });
    if (weaponId && weaponId !== 'fists') {
      const wk = (typeof V22_WSCALE !== 'undefined' && V22_WSCALE[weaponId]) || 0.78;
      ctx.save(); ctx.translate(handF.x, handF.y); ctx.rotate(sw); ctx.scale(wk, wk);
      ctx.translate(-5.5, -2.2); drawWeaponShape(weaponId, 0); ctx.restore();
    }
    v35Arm(HC, shF.x, shF.y, elbF.x, elbF.y, handF.x, handF.y, false, true, M.handR + 0.5);
    ctx.restore();
  }

  // =====================================================================================
  //  4) 武器精细化：替换全局 drawWeaponShape（手持 / 快捷栏 / 背包 / 掉落 / 图标 同步生效）
  //     坐标约定不变：握把原点，枪口/刃尖 +x，长度 70~96 单位
  // =====================================================================================
  const WOL = '#04060a';
  const WST = '#a7b2bd', WST_L = '#dbe3ea', WST_D = '#5c6772', WDK = '#2b323a', WDK_L = '#4b5560', WWD = '#7c5230', WWD_L = '#a4713f', WWD_D = '#4a2e18';
  function wR(x, y, w, h, r, fill, ol, lw) { rr(x, y, w, h, r || 0); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (ol !== 0) { ctx.strokeStyle = ol || WOL; ctx.lineWidth = lw == null ? 2.2 : lw; ctx.lineJoin = 'round'; rr(x, y, w, h, r || 0); ctx.stroke(); } }
  function wL(x1, y1, x2, y2, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'butt'; }
  function wF(pts, fill, ol, lw) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (ol !== 0) { ctx.strokeStyle = ol || WOL; ctx.lineWidth = lw == null ? 2.2 : lw; ctx.lineJoin = 'round'; ctx.stroke(); } }
  function wA(cx, cy, r, a0, a1, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke(); ctx.lineCap = 'butt'; }
  function wDot(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  // 木纹
  function wGrain(x0, x1, y, n, col) { for (let k = 0; k < n; k++) { const yy = y + (k - (n - 1) / 2) * 2.0; wL(x0 + (k % 2) * 3, yy, x1 - (k % 2) * 4, yy + (k % 3 - 1) * 0.6, 0.9, col || 'rgba(40,20,8,0.28)'); } }
  // 高光条（金属）
  function wShine(x, y, w, h, a) { ctx.fillStyle = `rgba(255,255,255,${a == null ? 0.28 : a})`; ctx.fillRect(x, y, w, h); }
  // 血渍
  function wBlood(x, y, rx, ry, rot, a) { ctx.fillStyle = `rgba(112,22,18,${a == null ? 0.5 : a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fill(); }
  // 枪械配件（读 S.weapons[id].mods）
  function wMods(id) { if (typeof S === 'undefined' || !S || !S.weapons) return {}; const w = S.weapons[id]; return (w && w.mods) || {}; }
  function wScope(x, y, len) {
    wR(x, y - 7, len, 12, 5, '#1c2228', WOL, 2.2);
    wShine(x + 3, y - 5.4, len - 6, 2.0, 0.18);
    wR(x + 2, y - 5, 4, 8, 2, '#7fb3e0', 0); wDot(x + 4, y - 1, 1.7, 'rgba(190,225,255,0.85)');
    wR(x + len - 5, y - 5.4, 4, 8.4, 2, '#3c4b58', 0); wDot(x + len - 3, y - 1.2, 1.6, 'rgba(140,190,235,0.7)');
    for (let k = 0; k < 2; k++) wR(x + 5 + k * (len - 16), y + 5, 5, 3.6, 1, '#3a424a', WOL, 1.4);
    wDot(x + len * 0.5, y - 7.4, 2.2, '#2a3238');
  }
  function wSuppressor(x, y, len) {
    wR(x, y - 7.4, len, 14.8, 3.8, '#22272d', WOL, 2.4);
    ctx.fillStyle = '#3d4650'; ctx.fillRect(x + 2.4, y - 6.2, len - 5, 3.0);
    for (let k = 0; k < Math.floor(len / 6); k++) wL(x + 5 + k * 6, y - 6.8, x + 5 + k * 6, y + 6.8, 1.2, 'rgba(0,0,0,0.52)');
    wR(x + len - 4.4, y - 5.6, 4.4, 11.2, 1.4, '#15191d', WOL, 1.6); wDot(x + len - 2, y - 0.2, 1.6, '#05070a');
  }
  function wStock(x, y, kind) {
    wR(x, y - 6, 4, 12, 1.6, '#2a3036', WOL, 1.8);
    if (kind === 'wood') { wF([[x - 22, y - 3.4], [x - 14, y - 6.6], [x, y - 5.4], [x, y + 4.4], [x - 14, y + 3.0], [x - 22, y + 8.6]], WWD, WOL, 2.2); wL(x - 18, y - 2.2, x - 2, y - 4.0, 1.4, 'rgba(255,220,170,0.22)'); wL(x - 21.6, y - 2.6, x - 21.6, y + 8.4, 3.0, '#2a211a'); }
    else { wF([[x - 22, y - 3.0], [x - 4, y - 6.2], [x, y - 4.4], [x, y + 4.4], [x - 8, y + 2.4], [x - 8, y + 7.6], [x - 22, y + 7.6]], '#2c3238', WOL, 2.2); for (let k = 0; k < 3; k++) wR(x - 21 + k * 6.4, y - 4.2 + k * 0.3, 2.6, 6.0, 0.8, '#12161a', 0); wShine(x - 19, y - 2.0, 14, 1.6, 0.10); }
  }
  function wExtMag(x, y, len, kind) {
    if (kind === 'rifle') { wF([[x - 4.4, y], [x + 4.6, y], [x + 8.4, y + len + 7], [x + 3.4, y + len + 12], [x - 3.4, y + len + 11.4], [x - 6.4, y + len * 0.4]], '#20262c', WOL, 2.2); wShine(x - 2.6, y + 2.4, 2.6, len + 4, 0.10); wR(x - 3.4, y + len + 8, 10.4, 3.0, 1, '#15191d', WOL, 1.4); }
    else { wF([[x - 3.6, y], [x + 4.4, y], [x + 3.8, y + len + 8], [x - 3.2, y + len + 10], [x - 5.6, y + len * 0.4]], '#20262c', WOL, 2.2); wShine(x - 2.2, y + 2.4, 2.4, len + 4, 0.10); wR(x - 4.0, y + len + 6.6, 8.6, 3.0, 1, '#15191d', WOL, 1.4); }
  }

  function v35DrawWeaponShape(id, sw) {
    ctx.save(); if (sw) ctx.rotate(sw); ctx.lineJoin = 'round';
    const mods = wMods(id);
    // 通用投影（让武器从背景中"立"起来）
    ctx.save(); ctx.globalAlpha *= 0.16; wR(6, -6, Math.min(84, 76), 18, 8, '#000', 0); ctx.restore();

    if (id === 'fists') {
      // 缠布拳套
      wR(22, -8.4, 19, 17.2, 7.4, '#b9987e', WOL, 2.2);
      wR(22.6, -2.4, 17.6, 6.4, 3, '#6b5a44', WOL, 1.6);
      for (let k = 0; k < 3; k++) wL(25 + k * 4.6, -7.4, 25 + k * 4.6, 1.6, 1.0, 'rgba(40,26,18,0.45)');
      wA(30, -8.4, 9.4, -1.9, -0.9, 1.0, 'rgba(255,255,255,0.28)');
      wDot(38.2, -5.6, 1.4, 'rgba(200,190,170,0.55)'); wDot(38.2, 0.6, 1.4, 'rgba(200,190,170,0.55)');
    } else if (id === 'bat') {
      // 棒球棍：木纹 + 缠柄 + 加固胶带 + 钉帽
      wF([[2, -4.2], [14, -4.0], [40, -5.4], [62, -7.4], [74, -8.4], [80, -5.6], [80, 5.6], [74, 8.4], [62, 7.4], [40, 5.4], [14, 4.0], [2, 4.2]], WWD, WOL, 2.4);
      wGrain(14, 76, -1.6, 3, 'rgba(46,24,10,0.30)');
      ctx.fillStyle = WWD_L; ctx.beginPath(); ctx.moveTo(16, -3.4); ctx.lineTo(40, -4.8); ctx.lineTo(62, -6.4); ctx.lineTo(76, -7.2); ctx.lineTo(76, -3.6); ctx.lineTo(62, -3.2); ctx.lineTo(40, -1.8); ctx.lineTo(16, -1.0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.moveTo(14, 2.6); ctx.lineTo(40, 3.6); ctx.lineTo(62, 5.2); ctx.lineTo(78, 6.2); ctx.lineTo(74, 8.0); ctx.lineTo(62, 7.0); ctx.lineTo(40, 5.0); ctx.lineTo(14, 3.8); ctx.closePath(); ctx.fill();
      // 缠柄
      wR(0, -5.0, 17, 10, 2.4, '#2a211a', WOL, 2.2);
      for (let k = 0; k < 6; k++) wL(2.4 + k * 2.8, -4.4, 1.2 + k * 2.8, 4.4, 1.1, 'rgba(160,128,86,0.50)');
      wR(46, -7.8, 5.4, 15.6, 1.2, '#8a1e1a', WOL, 1.6); wL(48.4, -7.4, 48.4, 7.4, 1.0, 'rgba(255,200,190,0.25)');
      wR(53.6, -8.2, 2.6, 16.4, 0.8, '#c9c2ac', 0);
      wDot(66, -2.6, 1.7, WST); wDot(73.4, 1.2, 1.7, WST); wDot(60, 5.2, 1.5, WST);
      wL(24, 0.4, 42, 1.0, 1.0, 'rgba(0,0,0,0.35)');
      wBlood(66, 4.2, 6.0, 2.6, -0.2, 0.52); wBlood(58, -2.2, 3.4, 1.6, 0.3, 0.34);
      wA(40, -4.6, 22, -0.42, -0.26, 1.6, 'rgba(255,240,220,0.30)');
    } else if (id === 'axe') {
      // 消防斧：长柄 + 皮革握把 + 大斧头（倒角/漆条/背镐）
      wF([[0, -4.0], [10, -4.4], [56, -3.4], [68, -3.0], [68, 3.0], [56, 3.4], [10, 4.4], [0, 4.0]], WWD, WOL, 2.4);
      wL(8, -2.6, 62, -2.2, 1.4, 'rgba(255,214,160,0.24)'); wL(8, 2.4, 64, 2.2, 1.2, 'rgba(0,0,0,0.32)');
      wGrain(12, 46, 0.2, 2, 'rgba(40,20,8,0.30)');
      wR(0, -4.6, 13, 9.2, 2.2, '#33241a', WOL, 2.0);
      for (let k = 0; k < 4; k++) wL(2.2 + k * 2.8, -4.0, 1.6 + k * 2.8, 4.0, 1.1, 'rgba(176,138,90,0.48)');
      wR(14.4, -5.0, 4.0, 10.0, 1.4, '#20262c', WOL, 1.6);
      wF([[46, -4], [55, -15], [65, -22], [74, -23], [83, -19], [84, -3], [72, -1], [48, 0]], WST, WOL, 2.4);
      wF([[72, -21.6], [83, -18.2], [84, -3.6], [75, -3]], WST_L, 0);
      wF([[46, -4], [55, -15], [60, -8.4], [50, 0]], WST_D, 0);
      wF([[52, 0], [66, 4], [73, 19], [62, 14], [49, 4]], '#3c454f', WOL, 2.2);
      wL(60, 4.4, 71, 17.6, 1.2, 'rgba(255,255,255,0.25)');
      wR(48.6, -5.4, 6.2, 10.8, 1.6, '#8f9aa5', WOL, 1.8); wDot(51.6, -2.8, 1.0, 'rgba(0,0,0,0.5)'); wDot(51.6, 2.8, 1.0, 'rgba(0,0,0,0.5)');
      wL(62, -17, 63, -4.4, 2.2, '#a02824'); wL(66.4, -18, 67.4, -4.4, 2.2, '#d9dde2');
      ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.beginPath(); ctx.ellipse(58, -10.4, 3.6, 5.2, 0.4, 0, Math.PI * 2); ctx.fill();
      wA(68, -12, 10, -1.24, -0.42, 1.4, 'rgba(255,255,255,0.42)');
      wBlood(76, 6.4, 4.0, 1.8, 0.5, 0.42);
    } else if (id === 'pipe') {
      // 铁管：螺纹端 + 管箍 + 缠带 + 锈蚀
      wR(4, -4.4, 66, 8.8, 2.4, WST, WOL, 2.4);
      wShine(8, -3.4, 58, 2.0, 0.34); ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(8, 2.2, 58, 1.8);
      wR(56, -6.6, 12, 13.2, 3, '#7d8893', WOL, 2.2);
      for (let k = 0; k < 3; k++) wL(59 + k * 3.2, -5.6, 59 + k * 3.2, 5.6, 1.1, 'rgba(0,0,0,0.36)');
      wR(62, -3.2, 10, 6.4, 1, WST_D, WOL, 1.6);
      for (let k = 0; k < 3; k++) wL(64 + k * 2.4, -3.4, 64 + k * 2.4, 3.4, 0.9, 'rgba(255,255,255,0.22)');
      wR(8, -5.2, 20, 10.4, 2.2, '#3b2d20', WOL, 2.0);
      for (let k = 0; k < 5; k++) wL(10 + k * 4, -4.6, 9 + k * 4, 4.6, 1.2, 'rgba(160,128,86,0.45)');
      wL(36, -4.2, 36, 4.2, 1.4, 'rgba(0,0,0,0.45)'); wL(44, -4.2, 44, 4.2, 1.4, 'rgba(0,0,0,0.45)');
      wDot(48, 1, 2.2, 'rgba(124,66,30,0.55)'); wDot(33, -1.6, 1.6, 'rgba(124,66,30,0.50)'); wDot(70, -4.6, 1.3, 'rgba(124,66,30,0.5)');
    } else if (id === 'machete') {
      wF([[0, -4.0], [13, -4.0], [13, 4.0], [0, 4.0]], '#4a3320', WOL, 2.2);
      for (let k = 0; k < 3; k++) wL(2, -3.4, 2, 3.4, 1.0, 'rgba(20,12,6,0.4)');
      wDot(4.2, 0, 1.5, '#c9a24a'); wDot(10.4, 0, 1.5, '#c9a24a');
      wR(12.6, -8.4, 4.4, 16.8, 1.4, WST_D, WOL, 2.0);
      wF([[17, -7.2], [60, -9.0], [79, -3.2], [78, 3.2], [65, 7.4], [40, 7.6], [17, 6.2]], WST, WOL, 2.4);
      wF([[18, 3.8], [40, 4.8], [65, 4.4], [77, 2.4], [75.6, 3.6], [65, 7.0], [40, 7.2], [18, 6.0]], WST_L, 0);
      wF([[18, -6.8], [60, -8.6], [77, -3.2], [77, -1.8], [60, -5.6], [18, -3.6]], WST_D, 0);
      wL(24, -1.2, 56, -1.6, 1.6, 'rgba(0,0,0,0.30)');    // 血槽
      for (let k = 0; k < 4; k++) wF([[32 + k * 12, -8.6], [36 + k * 12, -5.2], [40 + k * 12, -8.8]], WST_D, 0);
      wDot(18.6, -5.4, 0.9, 'rgba(0,0,0,0.5)'); wDot(36, 0, 0.9, 'rgba(0,0,0,0.5)');
      wA(42, -1.2, 16, -0.95, -0.35, 1.2, 'rgba(255,255,255,0.34)');
      wBlood(64, 1.2, 6.4, 2.2, -0.08, 0.50); wBlood(50, 4.4, 4.0, 1.2, 0.05, 0.34);
    } else if (id === 'sledge') {
      wF([[0, -3.8], [8, -4.2], [64, -3.2], [72, -2.8], [72, 2.8], [64, 3.2], [8, 4.2], [0, 3.8]], WWD, WOL, 2.4);
      wL(8, -2.6, 62, -2.2, 1.4, 'rgba(255,214,160,0.22)'); wGrain(10, 58, 0.2, 2, 'rgba(40,20,8,0.3)');
      wR(0, -4.2, 14, 8.4, 2.0, '#2a211a', WOL, 2.0);
      for (let k = 0; k < 4; k++) wL(2.2 + k * 3.0, -3.8, 2.0 + k * 3.0, 3.8, 1.1, 'rgba(160,128,86,0.50)');
      wR(58, -19, 20, 38, 4.4, '#6e7a86', WOL, 2.6);
      wR(58, -19, 5, 38, 3, WST_D, 0); wR(73.6, -19, 4.4, 38, 3, WST_L, 0);
      wShine(64, -16.4, 11, 4.4, 0.24); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(60, 6, 16, 8.4);
      wL(68, -17.6, 68, 17.6, 1.4, 'rgba(0,0,0,0.42)');
      wR(62, -3.6, 12.4, 7.2, 1.6, '#3a424b', WOL, 1.8); wDot(65, 0, 1.2, '#11151a'); wDot(71.4, 0, 1.2, '#11151a');
      ctx.fillStyle = '#8a1e1a'; ctx.fillRect(40, -3.6, 5.4, 7.2); wL(42.6, -3.4, 42.6, 3.4, 1.0, 'rgba(255,200,190,0.25)');
      wA(68, -8, 10, -1.12, -0.3, 1.3, 'rgba(255,255,255,0.30)');
      wL(60, -18.6, 76, -18.6, 1.2, 'rgba(0,0,0,0.3)'); wL(60, 18.6, 76, 18.6, 1.2, 'rgba(0,0,0,0.3)');
    } else if (id === 'stick') {
      // 尖刺木棍：削尖 + 钉入铁钉 + 布条
      wF([[2, -3.6], [50, -5.4], [66, -3.6], [74, -0.4], [74, 0.4], [66, 3.6], [50, 5.4], [2, 3.6]], WWD, WOL, 2.2);
      wGrain(6, 60, 0, 2, 'rgba(40,20,8,0.3)');
      wF([[60, -4.2], [74, -0.4], [74, 0.4], [60, 4.2], [64, 0]], '#d9c2a0', 0);
      for (let k = 0; k < 4; k++) { wL(40 + k * 5.6, -5.6, 43 + k * 5.6, -8.4, 1.8, WST); wDot(40.6 + k * 5.6, -5.4, 1.2, WST_L); }
      wR(6, -4.6, 16, 9.2, 2.2, '#4a3a2a', WOL, 1.8);
      for (let k = 0; k < 4; k++) wL(8 + k * 3.6, -4.2, 7.4 + k * 3.6, 4.2, 1.1, 'rgba(180,150,100,0.42)');
      wR(26, -4.8, 5, 9.6, 1.0, '#8a1e1a', WOL, 1.2);
    } else if (id === 'cleaver') {
      // 菜刀：方刃 + 挂孔 + 铆钉柄
      wR(0, -3.6, 14, 7.2, 2.0, '#4a3320', WOL, 2.0);
      wDot(3.4, 0, 1.4, '#c9a24a'); wDot(10, 0, 1.4, '#c9a24a');
      wF([[12.6, -6], [16, -6], [16, 6], [12.6, 6]], WST_D, WOL, 1.8);
      wF([[16, -11.6], [46, -12.4], [52, -9.4], [52, 9.6], [46, 11.2], [16, 10.4]], WST, WOL, 2.4);
      wF([[16, 6.4], [52, 6.4], [52, 9.4], [46, 11.0], [16, 10.2]], WST_L, 0);
      wF([[16, -11.4], [46, -12.2], [52, -9.2], [52, -7.6], [46, -9.8], [16, -8.8]], WST_D, 0);
      wDot(22.6, -7.4, 2.0, '#0b0e12'); wA(22.6, -7.4, 2.0, 0, Math.PI * 2, 1.0, 'rgba(255,255,255,0.25)');
      for (let k = 0; k < 3; k++) wL(28 + k * 7, 7.4, 28 + k * 7, 9.4, 1.0, 'rgba(0,0,0,0.3)');
      wA(30, 0, 14, -0.6, 0.2, 1.1, 'rgba(255,255,255,0.25)');
      wBlood(42, 3.6, 4.4, 1.6, 0.1, 0.45);
    } else if (id === 'hatchet') {
      // 手斧：短柄 + 小斧头 + 背锤
      wF([[0, -3.4], [8, -3.8], [52, -3.0], [58, -2.6], [58, 2.6], [52, 3.0], [8, 3.8], [0, 3.4]], WWD, WOL, 2.2);
      wL(6, -2.2, 50, -2.0, 1.2, 'rgba(255,214,160,0.22)');
      wR(0, -3.8, 10, 7.6, 1.8, '#2a211a', WOL, 1.8);
      for (let k = 0; k < 3; k++) wL(2 + k * 2.6, -3.4, 1.6 + k * 2.6, 3.4, 1.0, 'rgba(160,128,86,0.5)');
      wF([[34, -3.6], [42, -12.4], [50, -17.6], [58, -15.4], [60, -2.6], [48, -0.6], [36, 0]], WST, WOL, 2.2);
      wF([[51, -16.4], [58, -14.4], [60, -2.8], [52, -2.4]], WST_L, 0);
      wF([[38, -3], [46, 2.6], [50, 9.4], [43, 6.4], [36, 1.6]], '#3c454f', WOL, 1.8);
      wR(36, -4.4, 5.0, 8.8, 1.2, '#8f9aa5', WOL, 1.6);
      wA(50, -9.4, 8, -1.2, -0.4, 1.2, 'rgba(255,255,255,0.36)');
    } else if (id === 'pistol' || id === 'deagle') {
      const big = id === 'deagle';
      const sy = big ? -10.4 : -9.4, ex = big ? 46 : 42;
      wF([[10, sy], [ex, sy], [ex, big ? -1.8 : -2.2], [22, big ? -1.8 : -2.2], [16, 0.6], [10, 0.6]], WDK, WOL, 2.2);
      wR(10, sy, ex - 11, 3.4, 1.2, big ? '#6d7986' : WDK_L, 0);
      // 前后防滑纹
      for (let k = 0; k < 4; k++) wL(11.6 + k * 2.2, sy + 1.8, 10.2 + k * 2.2, -3.4, 1.1, 'rgba(0,0,0,0.5)');
      for (let k = 0; k < 4; k++) wL(ex - 9 + k * 2.2, sy + 1.8, ex - 10.4 + k * 2.2, -3.4, 1.1, 'rgba(0,0,0,0.5)');
      // 抛壳窗
      wR(ex - 20, sy - 0.4, 9, 2.6, 0.8, '#0b0e12', 0); wShine(ex - 19, sy + 0.1, 7, 1.0, 0.22);
      // 枪口
      wR(ex - 1.4, sy + 2.6, big ? 6.4 : 4.6, big ? 5.6 : 4.4, 1, big ? '#c9d1d9' : WST, WOL, 1.6);
      wDot(ex + (big ? 2.0 : 1.2), sy + (big ? 5.4 : 4.6), big ? 2.0 : 1.5, '#0a0c0f');
      wR(11.6, sy - 2.2, 2.6, 2.4, 0.6, '#0e1114', 0); wR(ex - 4, sy - 2.2, 3, 2.4, 0.6, '#0e1114', 0);
      if (big) { for (let k = 0; k < 4; k++) wR(15 + k * 4.6, sy + 3.4, 2.6, 3.6, 0.8, 'rgba(0,0,0,0.55)', 0); }
      // 握把
      wF([[11.5, -2.2], [22, -2.2], [27.4, 0.4], [21.4, 2.2], [14, 2.2], [13.4, 11.6], [22.6, 20.4], [10.6, 21.6], [3.6, 14.6], [6.6, 4]], big ? '#2c3238' : '#3a3038', WOL, 2.2);
      ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.moveTo(9.6, 8); ctx.lineTo(16.6, 8); ctx.lineTo(14.6, 17); ctx.lineTo(7.6, 14); ctx.closePath(); ctx.fill();
      for (let k = 0; k < 3; k++) wL(8.6 + k * 1.4, 11 + k * 2.8, 15 + k * 0.6, 9.6 + k * 2.8, 1, 'rgba(0,0,0,0.35)');
      wR(8.4, 13.6, 4.6, 1.6, 0.5, '#9a8a58', 0);    // 握把螺钉
      wA(27.4, -2.2, 4.6, 0.25, 1.5, 1.6, WOL); wL(28, -1.8, 26.4, 1.4, 1.4, '#8f9aa5');
      wR(10.4, sy - 0.2, 12, 1.3, 0.6, 'rgba(255,255,255,0.26)', 0);
      if (mods.sight) { wR(20, sy - 6.4, 12, 5.0, 1.6, '#1c2228', WOL, 1.8); wDot(24.4, sy - 3.8, 1.5, 'rgba(170,215,250,0.8)'); }
      if (mods.extmag) wR(6.4, 19.6, 12, 5.0, 1.4, WST_D, WOL, 1.6);
      if (mods.suppressor) wSuppressor(ex, -4.6, 26);
    } else if (id === 'silenced') {
      wF([[8, -9], [28, -9], [28, -2.4], [18, -2.4], [14, 0.4], [8, 0.4]], WDK, WOL, 2.2);
      wR(8, -9, 20, 3, 1, WDK_L, 0);
      for (let k = 0; k < 3; k++) wL(10 + k * 2.2, -7.4, 9 + k * 2.2, -3.6, 1.1, 'rgba(0,0,0,0.5)');
      wR(10.6, -11.2, 2.4, 2.2, 0.5, '#0e1114', 0);
      wR(27, -8.4, 40, 14.4, 3.6, '#22272d', WOL, 2.4);
      ctx.fillStyle = '#3c454f'; ctx.fillRect(30, -7, 34, 3.0);
      for (let k = 0; k < 6; k++) wL(32 + k * 5.6, -8, 32 + k * 5.6, 5.8, 1.2, 'rgba(0,0,0,0.55)');
      for (let k = 0; k < 4; k++) wDot(35.4 + k * 8, 1.6, 1.0, 'rgba(0,0,0,0.6)');
      wR(64, -6.4, 4.6, 10.4, 1.4, '#15191d', WOL, 1.6); wDot(67, -1.2, 1.7, '#05070a');
      wF([[9.5, -2.4], [18, -2.4], [23, 0.2], [18.4, 2], [12, 2], [11.4, 11], [19.6, 19.4], [9, 20.6], [2.6, 14], [5.4, 3.4]], '#3a3038', WOL, 2.2);
      wA(23, -2.2, 4.4, 0.25, 1.5, 1.5, WOL);
      for (let k = 0; k < 3; k++) wL(7.8 + k * 1.3, 10.6 + k * 2.6, 14 + k * 0.6, 9.4 + k * 2.6, 1, 'rgba(0,0,0,0.35)');
      wShine(30, -5.6, 32, 1.2, 0.16);
    } else if (id === 'revolver') {
      wR(28, -6.6, 24, 6.2, 1.6, '#8a949e', WOL, 2.2);
      ctx.fillStyle = '#c6cfd8'; ctx.fillRect(30, -5.8, 20, 1.5);
      wL(30, -1.6, 50, -1.6, 2.2, '#4b545e');
      wR(50, -5.4, 3.6, 3.0, 0.8, '#40474f', WOL, 0); wDot(52.4, -4.2, 1.0, '#0a0c0f');
      wR(29, -2.6, 22, 2.4, 1, '#4b545e', 0);
      // 转轮
      ctx.fillStyle = '#39424c'; ctx.beginPath(); ctx.arc(20.4, -2.4, 9.2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = WOL; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#59636e'; ctx.beginPath(); ctx.arc(20.4, -2.4, 6.6, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - 0.5; wDot(20.4 + Math.cos(a) * 4.4, -2.4 + Math.sin(a) * 4.4, 1.4, '#12161a'); }
      wA(17, -7.4, 5.4, -2.6, -1.4, 1.2, 'rgba(255,255,255,0.34)');
      wF([[10, -6.6], [28, -6.6], [33, -1.2], [30, 0.6], [22.6, 0.6], [16.6, 2.6], [15, 12.6], [23.6, 20.6], [10, 22.6], [2, 15.6], [5, 4.4]], '#3a3038', WOL, 2.2);
      wF([[7, 6], [15, 4.4], [20.6, 19], [10.4, 21], [4.6, 15]], '#6b4a2c', 0);
      wDot(10.6, 12.6, 1.3, '#c9a24a');
      wA(26.6, -1.2, 4.2, 0.3, 1.55, 1.4, WOL);
      wF([[24, -9.4], [28, -11.6], [30, -8.6], [26.4, -6.8]], '#59636e', WOL, 1.6);
      wR(29.4, -7.6, 2.2, 2.0, 0.5, '#0e1114', 0);    // 照门
      if (mods.sight) { wR(33, -12.6, 14, 5.2, 1.6, '#1c2228', WOL, 1.8); wDot(37, -10, 1.5, 'rgba(170,215,250,0.8)'); }
      if (mods.suppressor) wSuppressor(53, -3.6, 24);
    } else if (id === 'shotgun') {
      wF([[0, -2.6], [6, -6.2], [26, -6.2], [29, -3.8], [29, 1.2], [12, 2.2], [6, 8.4], [0, 8.8]], WWD, WOL, 2.4);
      wGrain(4, 26, -2.6, 3, 'rgba(40,20,8,0.30)');
      wL(0.6, -2.6, 0.6, 8.8, 2.6, '#1c1510');    // 托底
      wR(26, -8.2, 18, 11.2, 2.2, WDK, WOL, 2.4); wR(28, -7.2, 14, 2.2, 0.8, WDK_L, 0);
      wR(30, -4.6, 9, 3.2, 1, '#0b0e12', 0);     // 抛壳窗
      wR(43, -8.2, 44, 5.0, 1.6, WST, WOL, 2.2); wShine(44, -7.4, 40, 1.4, 0.34);
      wR(43, -2.4, 30, 2.6, 1.2, '#5b6671', WOL, 1.6);
      wR(52, -0.6, 22, 9.4, 2.6, WWD, WOL, 2.2);
      for (let k = 0; k < 6; k++) wL(55 + k * 3.2, 0.4, 55 + k * 3.2, 8.2, 1.1, 'rgba(0,0,0,0.42)');
      wR(54, -0.2, 2.4, 8.6, 1, '#c9a24a', 0);
      wDot(84, -9.4, 1.8, '#e8eef4'); wA(84, -9.4, 1.8, 0, Math.PI * 2, 1.0, WOL);
      wR(30, 3.0, 9, 4.4, 1.2, '#3a424a', WOL, 1.6); wL(34.4, 3.6, 34, 6.6, 1.2, '#8f9aa5');
      for (let k = 0; k < 4; k++) { ctx.fillStyle = '#0b0e12'; rr(66 + k * 4.4, -4.4, 2.4, 3.4, 0.8); ctx.fill(); }   // 隔热罩孔
      wR(20, 2.4, 4, 3.2, 1, '#9a8a58', WOL, 1.2);    // 弹药挡片
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(41, -4, 4, 7);
      if (mods.suppressor) wSuppressor(88, -5.6, 20);
      if (mods.sight) { wR(36, -13.4, 12, 5.4, 1.6, '#1c2228', WOL, 1.8); wDot(40, -10.8, 1.5, 'rgba(170,215,250,0.8)'); }
      if (mods.extmag) wR(48, 6.2, 14, 9.6, 2.6, WDK, WOL, 1.8);
    } else if (id === 'smg') {
      // 折叠托 + 机匣 + 顶部导轨 + 弹匣 + 握把 + 前握
      wR(0, -6.4, 10, 2.6, 1, WST_D, WOL, 1.8); wL(1.4, -5.2, 9, 1.4, 2.4, WST_D);
      wR(8, -9.6, 34, 13.4, 2.6, WDK, WOL, 2.4);
      ctx.fillStyle = WDK_L; ctx.fillRect(10, -8.6, 30, 3.0); ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(10, 0.6, 30, 2.4);
      for (let k = 0; k < 6; k++) wR(11 + k * 4.6, -11.8, 3, 2.2, 0.6, '#1a1f24', 0);
      wR(41, -4.8, 12, 4.2, 1.2, WST, WOL, 1.8); wR(52, -3.6, 7, 2.4, 1, WST_D, WOL, 1.6);
      wR(18, 3.8, 2.4, 12, 1, '#15191d', WOL, 1.2);    // 前握把
      wF([[20, 3.8], [29, 3.8], [28, 22.6], [19.6, 22.6], [17.4, 13]], '#20262c', WOL, 2.2);
      wShine(21, 5, 2.6, 16, 0.10); wL(22, 22.2, 27, 22.2, 2.0, '#0e1114');
      wF([[8, 3.8], [16, 3.8], [15, 19.6], [7, 19.6], [5, 12]], '#3a3038', WOL, 2.2);
      for (let k = 0; k < 3; k++) wL(7.4 + k * 1.2, 8 + k * 3, 13 + k * 0.5, 7 + k * 3, 0.9, 'rgba(0,0,0,0.35)');
      wA(20.5, 3.6, 4.2, 0.3, 1.4, 1.4, WOL);
      wL(36, -7.4, 40, -7.4, 2.2, '#8f9aa5');
      wR(30, -6.4, 6, 2.4, 0.8, '#0b0e12', 0);
      if (mods.suppressor) wSuppressor(58, -2.4, 24);
      if (mods.sight) { wR(20, -16.6, 12, 5.2, 1.6, '#1c2228', WOL, 1.8); wDot(24, -14, 1.5, 'rgba(170,215,250,0.8)'); }
      if (mods.extmag) wExtMag(24, 20, 8, 'smg');
      if (mods.stock) wStock(8, -3, 'metal');
    } else if (id === 'carbine') {
      wF([[0, -4.6], [14, -6.6], [14, 1.2], [8, 2.4], [2, 5.6], [0, 5.6]], '#2c3238', WOL, 2.2);
      wShine(2, -4.2, 11, 1.8, 0.10); wL(1, -4, 1, 5.6, 2.2, '#15191d');
      wR(13, -9.8, 24, 13.0, 2.4, WDK, WOL, 2.4);
      ctx.fillStyle = WDK_L; ctx.fillRect(15, -8.8, 20, 2.6);
      wR(15, -12.4, 20, 2.4, 0.8, '#1a1f24', WOL, 0);
      for (let k = 0; k < 6; k++) wR(16 + k * 3.2, -12.0, 1.8, 1.6, 0.4, 'rgba(0,0,0,0.6)', 0);
      wR(17, -6.6, 8, 3.0, 0.8, '#0b0e12', 0);    // 抛壳窗 + 防尘盖
      wR(36, -8.2, 22, 9.4, 2.6, '#3a4148', WOL, 2.4);
      for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(38.6 + k * 3.8, -5.6, 2.0, 5.8, 0.8); ctx.fill(); }
      wR(37, -10.6, 18, 2.4, 0.8, '#1a1f24', WOL, 1.2);
      wR(57, -6.6, 18, 4.0, 1.4, WST, WOL, 2); wShine(58, -6.0, 15, 1.2, 0.34);
      wR(74, -5.6, 5.4, 6.2, 1.2, WST_D, WOL, 1.8);
      wR(60, -13.4, 3, 7.4, 0.8, '#15191d', WOL, 0);
      wF([[22, 3.2], [31, 3.2], [35.6, 19.6], [31, 23.6], [24, 23.2], [20, 12]], '#20262c', WOL, 2.2);
      wShine(23.4, 5, 2.6, 14, 0.10);
      wF([[11, 3.2], [19.6, 3.2], [18, 18.6], [10, 18.6], [8, 11]], '#3a3038', WOL, 2.2);
      wA(22.6, 3.2, 4.0, 0.3, 1.4, 1.4, WOL);
      wL(40, -19.4, 43, -10.6, 1.8, '#20262c');    // 机械照门
      if (mods.sight) { wR(30, -20.4, 14, 6.2, 1.8, '#1c2228', WOL, 1.8); wDot(34.6, -17.4, 1.8, 'rgba(170,215,250,0.85)'); wR(38, -16.6, 2.2, 4.6, 0.6, '#3a424a', WOL, 1.0); }
      if (mods.suppressor) wSuppressor(79, -2.6, 24);
      if (mods.extmag) wExtMag(26, 22, 10, 'rifle');
      if (mods.stock) wStock(2, 0, 'metal');
    } else if (id === 'rifle') {
      wF([[0, -1.8], [5, -6.8], [22, -6.8], [30, -4.2], [30, 1.6], [14, 1.6], [8, 8.0], [0, 9.0]], WWD, WOL, 2.4);
      wGrain(4, 26, -3.4, 3, 'rgba(40,20,8,0.30)');
      wL(0.8, -1.8, 0.8, 9, 2.6, '#1c1510');
      wR(28, -8.0, 22, 10.2, 2.2, WDK, WOL, 2.4); wR(30, -7, 18, 2.2, 0.8, WDK_L, 0);
      wR(28, -4.2, 24, 5.8, 2.0, WWD, WOL, 2.0);    // 护木
      for (let k = 0; k < 4; k++) wL(32 + k * 5.4, -3.2, 32 + k * 5.4, 1.0, 1.0, 'rgba(0,0,0,0.34)');
      wR(48, -1.8, 4.4, 8.8, 1.6, '#2a3036', WOL, 1.6);   // 弹仓/背带环
      wR(50, -6.4, 36, 3.6, 1.4, WST, WOL, 2.2); wShine(51, -5.8, 33, 1.2, 0.36);
      wR(26, -22.2, 24, 7.6, 3.0, '#1c2228', WOL, 2.2);   // 瞄准镜（更高、更长）
      wShine(28, -21.2, 20, 1.8, 0.16);
      wR(25.4, -20.4, 4.8, 4.4, 1.6, '#7fb3e0', 0); wDot(27.8, -18.2, 1.7, 'rgba(190,225,255,0.9)');
      wR(46, -20.8, 4.8, 4.8, 1.8, '#3c4b58', 0); wDot(48.4, -18.4, 1.6, 'rgba(140,190,235,0.75)');
      wR(31, -14.8, 3.4, 3.6, 0.8, '#3a424a', WOL, 1.4); wR(42, -14.8, 3.4, 3.6, 0.8, '#3a424a', WOL, 1.4);
      wDot(38, -22.8, 2.0, '#2a3238');               // 调节旋钮
      wDot(46, -2.6, 2.8, '#9aa5b0'); wA(46, -2.6, 2.8, 0, Math.PI * 2, 1.4, WOL); wL(46, -2.6, 52, -1.4, 2.0, '#9aa5b0');
      wL(50, -9.2, 58, -9.2, 2.2, '#15191d'); wR(74, -10.8, 2.6, 5.2, 0.6, '#15191d', 0);
      wR(74, 1.2, 2.6, 4.0, 0.6, '#15191d', 0);
      wR(12, 3.4, 4.0, 3.4, 1.0, '#9a8a58', WOL, 1.2);   // 背带扣
      if (mods.suppressor) wSuppressor(86, -4.6, 22);
      if (mods.extmag) wR(28, 6.2, 12, 7.6, 1.6, WDK, WOL, 1.8);
    } else if (id === 'crossbow') {
      wR(0, -3.6, 46, 7.2, 2.4, WWD, WOL, 2.2); wGrain(4, 44, 0, 2, 'rgba(40,20,8,0.3)');
      wR(0, -4.4, 12, 8.8, 2.2, '#2a211a', WOL, 1.8);
      wR(44, -5.0, 34, 4.4, 1.6, '#3a4148', WOL, 1.8);   // 枪托/导轨
      wL(48, -2.6, 76, -2.6, 1.2, 'rgba(255,255,255,0.18)');
      // 弓臂
      wF([[62, -2], [70, -16], [80, -22], [84, -18], [76, -10], [68, 0]], WST_D, WOL, 2.2);
      wF([[62, 3], [70, 16], [80, 22], [84, 18], [76, 10], [68, 4]], WST_D, WOL, 2.2);
      wL(83, -19, 83, 19, 1.0, 'rgba(220,230,240,0.75)');   // 弦
      wR(76, -3, 8, 6, 1.4, '#2a3036', WOL, 1.6);
      wDot(30, -3.6, 1.8, WST); wDot(30, 3.6, 1.8, WST);
      wA(60, 0, 6, -0.8, 0.8, 1.4, WOL);
    } else {
      // 兜底：旧版形状（保证任何未知 id 都画得出）
      v22DrawWeaponShape(id, 0);
    }

    // 通用收尾：顶部一道冷色轮廓高光
    ctx.save(); ctx.globalAlpha *= 0.22; ctx.strokeStyle = '#cfe4f2'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(4, -6.4); ctx.lineTo(12, -6.8); ctx.stroke(); ctx.restore();
    ctx.restore();
  }

  // =====================================================================================
  //  5) 场景互动点 / 装置 / 安全屋设施：追加动态细节层（不进 v14 静态条带缓存键）
  // =====================================================================================
  function v35Sheen(x, y, w, h, t, sp, col) {
    // 斜向扫光（金属/玻璃质感）
    const p = ((t * (sp || 0.35)) % 1);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.globalAlpha *= 0.22; ctx.strokeStyle = col || '#dfeeff'; ctx.lineWidth = Math.max(4, w * 0.10);
    const sx0 = x - h + p * (w + h * 2);
    ctx.beginPath(); ctx.moveTo(sx0, y + h); ctx.lineTo(sx0 + h * 0.6, y); ctx.stroke();
    ctx.restore();
  }
  function v35Mote(x, y, w, h, t, n, col) {
    // 光照里的浮尘
    for (let i = 0; i < n; i++) {
      const px = x + ((i * 0.37 + t * 0.03 * (1 + i % 3)) % 1) * w;
      const py = y + h * (0.5 + 0.5 * Math.sin(t * 0.6 + i * 1.7));
      ctx.fillStyle = col || `rgba(255,236,200,${0.10 + 0.10 * Math.sin(t * 1.6 + i)})`;
      ctx.beginPath(); ctx.arc(px, py, 1.2 + (i % 2) * 0.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  function v35Spark(x, y, t, seed, col) {
    // 电火花（确定性闪烁，避免每帧随机抖动）
    const k = Math.sin(t * 17.3 + seed * 5.1) * Math.sin(t * 7.1 + seed * 2.3);
    if (k < 0.72) return;
    ctx.save(); ctx.globalAlpha = (k - 0.72) * 3.2;
    ctx.strokeStyle = col || '#bfe6ff'; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 4); ctx.lineTo(x + 9, y + 2); ctx.lineTo(x + 14, y - 3); ctx.stroke();
    v6Glow(x + 6, y - 1, 16, '160,220,255', 0.55); ctx.restore();
  }

  function v35NodeDetail(n) {
    if (!n || !n.kind) return;
    const sz = (typeof KIND_SIZE !== 'undefined' && KIND_SIZE[n.kind]) || [1.1, 1.2];
    const wpx = sz[0] * PPM, hpx = sz[1] * PPM;
    const sx = n.x * PPM - camX; if (sx + wpx / 2 < -40 || sx - wpx / 2 > W + 40) return;
    const x0 = sx - wpx / 2, y0 = GY - hpx, t = gameT, K = n.kind;
    const near = promptInfo && promptInfo.node === n && !n.opened;
    const dim = n.opened ? 0.42 : 1;
    ctx.save(); ctx.lineJoin = 'round';
    if (K === 'cooler') {
      // 冷柜：冷雾 + 冷光呼吸 + 玻璃斜光
      const pu = 0.5 + 0.5 * Math.sin(t * 2.0);
      v6Glow(sx, y0 + hpx * 0.45, wpx * 0.95, '150,214,255', (0.09 + 0.05 * pu) * dim);
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.4 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(206,238,255,${0.14 * (1 - ph) * dim})`;
        ctx.beginPath(); ctx.ellipse(x0 + wpx * (0.28 + 0.22 * i) + Math.sin(t * 1.4 + i) * 5, y0 + hpx * 0.55 - ph * 26, 13 + ph * 9, 5 + ph * 4, 0, 0, Math.PI * 2); ctx.fill();
      }
      v35Sheen(x0 + 4, y0 + 6, wpx - 8, hpx - 12, t, 0.22, '#dff3ff');
    } else if (K === 'shelf') {
      // 货架：价签晃动 + 浮尘
      for (let r = 0; r < 3; r++) {
        const ty = y0 + hpx * (0.36 + r * 0.27), sw2 = Math.sin(t * 1.6 + r * 1.3 + n.x) * 2.2;
        ctx.save(); ctx.translate(x0 + wpx * (0.22 + 0.3 * r), ty); ctx.rotate(sw2 * 0.03);
        ctx.fillStyle = 'rgba(230,222,200,0.75)'; rr(-5, 0, 10, 6, 1); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1; rr(-5, 0, 10, 6, 1); ctx.stroke();
        ctx.restore();
      }
      v35Mote(x0 + 8, y0 + 10, wpx - 16, hpx - 20, t, 4, 'rgba(240,232,210,0.10)');
    } else if (K === 'counter') {
      // 收银台：收银机 LED + 台面台灯光
      const led = Math.floor(t * 2.4 + n.x) % 2;
      v6Glow(sx - wpx * 0.18, y0 + hpx * 0.42, 26, '120,230,160', led ? 0.30 : 0.14);
      ctx.fillStyle = led ? '#8ff0b0' : '#3a8a5a'; ctx.beginPath(); ctx.arc(sx - wpx * 0.18, y0 + hpx * 0.42, 2.2, 0, Math.PI * 2); ctx.fill();
      v6Glow(sx + wpx * 0.22, y0 + 6, 44, '255,214,140', 0.10);
      v35Sheen(x0 + 6, y0 + 4, wpx - 12, 10, t, 0.4, '#ffe9c0');
    } else if (K === 'toolbox') {
      // 工具箱：金属扫光 + 搭扣亮点
      v35Sheen(x0 + 3, y0 + 2, wpx - 6, hpx - 4, t, 0.28, '#e6f0ff');
      ctx.fillStyle = 'rgba(255,240,190,0.85)'; ctx.beginPath(); ctx.arc(x0 + wpx * 0.5, y0 + hpx * 0.42, 1.8 + 0.6 * Math.sin(t * 4), 0, Math.PI * 2); ctx.fill();
    } else if (K === 'safe' || K === 'vault') {
      // 保险箱 / 金库：转盘刻度环 + 金属扫光 + 锁孔呼吸
      const big = K === 'vault';
      const dx = sx + (big ? wpx * 0.12 : wpx * 0.10), dy = y0 + hpx * 0.52, rr2 = big ? 20 : 13;
      v6Glow(dx, dy, rr2 * 2.4, '255,214,120', 0.10 + 0.06 * Math.sin(t * 2.2));
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(t * (n.opened ? 0.2 : 0.9));
      ctx.strokeStyle = 'rgba(240,214,140,0.75)'; ctx.lineWidth = 1.6;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (rr2 - 4), Math.sin(a) * (rr2 - 4)); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#1a1e22'; ctx.beginPath(); ctx.arc(dx, dy, rr2 * 0.34, 0, Math.PI * 2); ctx.fill();
      v35Sheen(x0 + 6, y0 + 8, wpx - 12, hpx - 16, t, 0.24, '#e8f2ff');
    } else if (K === 'locker') {
      // 储物柜：通风槽阴影 + 把手高光 + 编号牌
      for (let k = 0; k < 3; k++) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(sx - wpx * 0.24, y0 + hpx * (0.16 + k * 0.05), wpx * 0.48, 2.4, 1); ctx.fill(); }
      ctx.fillStyle = 'rgba(240,220,160,0.5)'; rr(sx + wpx * 0.14, y0 + hpx * 0.46, 3.2, 12, 1.4); ctx.fill();
      v35Sheen(x0 + 4, y0 + 4, wpx - 8, hpx - 8, t, 0.26, '#dfeaf6');
    } else if (K === 'ammo') {
      // 弹药箱：黄铜亮点 + 标记条
      for (let k = 0; k < 4; k++) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.8 + k * 1.1)); ctx.fillStyle = `rgba(240,206,110,${tw * dim})`; ctx.beginPath(); ctx.arc(x0 + wpx * (0.28 + k * 0.15), y0 + hpx * 0.62, 1.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(232,194,74,0.30)'; ctx.fillRect(x0 + 6, y0 + hpx * 0.18, wpx - 12, 2.2);
    } else if (K === 'medcab') {
      // 药柜：红/绿十字呼吸 + 玻璃反光
      const pu = 0.5 + 0.5 * Math.sin(t * 2.6);
      ctx.save(); ctx.globalAlpha = (0.55 + 0.45 * pu) * dim; ctx.fillStyle = '#7fe0a0';
      const cx2 = sx, cy2 = y0 + hpx * 0.42, s2 = 4.4; ctx.fillRect(cx2 - s2, cy2 - 1.4, s2 * 2, 2.8); ctx.fillRect(cx2 - 1.4, cy2 - s2, 2.8, s2 * 2); ctx.restore();
      v6Glow(cx2, cy2, 24, '120,230,160', 0.14 * pu);
      v35Sheen(x0 + 4, y0 + 4, wpx - 8, hpx - 8, t, 0.30, '#e2fff0');
    } else if (K === 'armory') {
      // 军械柜：红色警示灯 + 格栅阴影 + 金属反光
      const bl = Math.floor(t * 2.2 + n.x) % 2;
      v6Glow(sx, y0 + 12, 40, '255,110,80', (bl ? 0.34 : 0.12) * dim);
      ctx.fillStyle = bl ? '#ff7a5a' : '#7a2a20'; ctx.beginPath(); ctx.arc(sx, y0 + 12, 3.2, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(sx - wpx * 0.32, y0 + hpx * (0.30 + k * 0.10), wpx * 0.64, 2.6); }
      v35Sheen(x0 + 4, y0 + 18, wpx - 8, hpx - 24, t, 0.20, '#ffe2d2');
    } else if (K === 'shutter') {
      // 卷帘门：缝隙漏光条 + 边缘落尘
      for (let k = 0; k < 4; k++) {
        const yy = y0 + hpx * (0.18 + k * 0.2); const a = 0.08 + 0.05 * Math.sin(t * 1.2 + k);
        ctx.fillStyle = n.opened ? `rgba(255,220,150,${a * 2.2})` : `rgba(190,214,232,${a})`;
        ctx.fillRect(x0 + wpx * 0.06, yy, wpx * 0.88, 2.0);
      }
      v35Sheen(x0 + 4, y0 + 4, wpx - 8, hpx - 8, t, 0.16, '#d8e6f2');
    } else if (K === 'desk') {
      // 书桌：纸张翻动 + 台灯光锥
      for (let k = 0; k < 2; k++) {
        const yy = y0 + hpx * 0.62 + k * 3; ctx.save(); ctx.translate(x0 + wpx * (0.42 + k * 0.16), yy); ctx.rotate(Math.sin(t * 2.4 + k * 1.6) * 0.08);
        ctx.fillStyle = 'rgba(232,226,208,0.85)'; rr(-6, -3, 12, 7, 1); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; rr(-6, -3, 12, 7, 1); ctx.stroke(); ctx.restore();
      }
      v35Mote(x0 + wpx * 0.2, y0 + 4, wpx * 0.6, hpx * 0.5, t, 3);
    }
    if (near && !n.opened) {
      // 可交互提示：四角准星（更精细）
      ctx.strokeStyle = 'rgba(255,214,106,0.85)'; ctx.lineWidth = 1.8;
      const cx4 = 9, cy3 = 9, o = 3;
      const pts = [[x0 - o, y0 - o, 1, 1], [x0 + wpx + o, y0 - o, -1, 1], [x0 - o, y0 + hpx + o, 1, -1], [x0 + wpx + o, y0 + hpx + o, -1, -1]];
      for (const [px, py, sx2, sy2] of pts) { ctx.beginPath(); ctx.moveTo(px + cx4 * sx2, py); ctx.lineTo(px, py); ctx.lineTo(px, py + cy3 * sy2); ctx.stroke(); }
    }
    ctx.restore();
  }

  function v35FixtureDetail(f) {
    if (!f || !f.type) return;
    const sx = f.x * PPM - camX; if (sx < -180 || sx > W + 180) return;
    const t = gameT;
    ctx.save(); ctx.lineJoin = 'round';
    if (f.type === 'barrel') {
      if (!f.gone) {
        // 危险桶：警示呼吸光 + 热浪
        v6Glow(sx, GY - 44, 46, '255,140,80', 0.10 + 0.06 * Math.sin(t * 3.2 + f.x));
        for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i * 0.33) % 1; ctx.strokeStyle = `rgba(255,170,110,${0.16 * (1 - ph)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 8 + i * 8, GY - 78 - ph * 22); ctx.quadraticCurveTo(sx - 4 + i * 8 + Math.sin(t * 4 + i) * 3, GY - 86 - ph * 22, sx - 8 + i * 8, GY - 96 - ph * 22); ctx.stroke(); }
      }
    } else if (f.type === 'breaker') {
      const ty = GY - 1.78 * PPM;
      if (!f.off) { v35Spark(sx + 20, ty + 14, t, f.x); v35Spark(sx - 18, ty + 44, t + 1.3, f.x + 2.1); }
      else { ctx.fillStyle = 'rgba(120,230,170,0.75)'; ctx.beginPath(); ctx.arc(sx + 22, ty + 18, 1.6, 0, Math.PI * 2); ctx.fill(); }
    } else if (f.type === 'alarm') {
      const y = GY - 2.0 * PPM, on = f.state !== 'off';
      if (on) {
        const bl = f.state === 'triggered' ? (Math.sin(t * 14) > 0 ? 0.5 : 0.16) : (0.16 + 0.10 * Math.sin(t * 2.4));
        v6Glow(sx, y - 2, 70, '255,80,70', bl * 0.5);
        ctx.strokeStyle = `rgba(255,120,110,${bl})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(sx, y - 2, 24, -0.6, 0.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, y - 2, 32, -0.5, 0.5); ctx.stroke();
      }
    } else if (f.type === 'vending') {
      const th = GY - 2.2 * PPM;
      if (!f.used) { v6Glow(sx - 8, th + 40, 46, '130,205,255', 0.10 + 0.05 * Math.sin(t * 6)); v35Sheen(sx - 36, th + 18, 54, 2.0 * PPM - 34, t, 0.5, '#cfeeff'); }
    } else if (f.type === 'car') {
      const al = f.alarmed && Math.floor(t * 4) % 2;
      if (al) { v6Glow(sx - 100, GY - 48, 64, '255,150,60', 0.38); v6Glow(sx + 102, GY - 48, 64, '255,150,60', 0.38); }
      // 挡风玻璃斜光
      ctx.globalAlpha = 0.10; ctx.strokeStyle = '#cfe4f2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 40, GY - 66); ctx.lineTo(sx - 18, GY - 84); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (f.type === 'barricade') {
      const bl = Math.floor(t * 1.6 + f.x) % 2;
      ctx.fillStyle = bl ? 'rgba(255,90,70,0.9)' : 'rgba(120,30,24,0.8)';
      ctx.beginPath(); ctx.arc(sx - 54, GY - 118, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(sx + 54, GY - 118, 2.4, 0, Math.PI * 2); ctx.fill();
      if (bl) { v6Glow(sx - 54, GY - 118, 16, '255,80,60', 0.35); v6Glow(sx + 54, GY - 118, 16, '255,80,60', 0.35); }
    } else if (f.type === 'workbench') {
      v6Glow(sx - 10, GY - 150, 60, '255,206,120', 0.10 + 0.05 * Math.sin(t * 2.2));
      v35Spark(sx + 40, GY - 120, t, f.x + 0.7, '#ffd68a');
      v35Mote(sx - 60, GY - 190, 120, 100, t, 4);
    }
    ctx.restore();
  }

  function v35StationDetail(st) {
    if (!st || !st.act) return;
    const sx = st.x * PPM - camX; if (sx < -260 || sx > W + 260) return;
    const t = gameT; const act = st.act;
    ctx.save(); ctx.lineJoin = 'round';
    if (act === 'bed') {
      // 床铺：床头壁灯暖光 + 浮尘 + 被沿微皱
      v6Glow(sx - 96, GY - 84, 92, '255,214,140', 0.12 + 0.04 * Math.sin(t * 1.4));
      v35Mote(sx - 130, GY - 130, 120, 80, t, 5);
      ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sx - 60 + k * 46, GY - 58); ctx.quadraticCurveTo(sx - 40 + k * 46, GY - 52, sx - 20 + k * 46, GY - 58); ctx.stroke(); }
      v35Sheen(sx - 120, GY - 76, 240, 46, t, 0.16, '#ffeccf');
    } else if (act === 'desk') {
      // 书桌：台灯光锥 + 悬浮尘埃 + 茶杯蒸汽
      const lx = sx - 76, ly = GY - 132;
      ctx.save(); ctx.globalAlpha = 0.10 + 0.03 * Math.sin(t * 2.6);
      const g = ctx.createLinearGradient(lx, ly, lx, GY - 94); g.addColorStop(0, 'rgba(255,222,150,0.9)'); g.addColorStop(1, 'rgba(255,222,150,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx - 8, ly + 2); ctx.lineTo(lx + 8, ly + 2); ctx.lineTo(lx + 58, GY - 96); ctx.lineTo(lx - 46, GY - 96); ctx.closePath(); ctx.fill(); ctx.restore();
      v35Mote(lx - 40, ly + 6, 90, 40, t, 4);
      for (let k = 0; k < 2; k++) { const ph = (t * 0.5 + k * 0.5) % 1; ctx.strokeStyle = `rgba(235,240,245,${0.16 * (1 - ph)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx + 80 + k * 6, GY - 100 - ph * 22); ctx.quadraticCurveTo(sx + 86 + k * 6, GY - 110 - ph * 22, sx + 80 + k * 6, GY - 120 - ph * 22); ctx.stroke(); }
    } else if (act === 'bench') {
      // 工作台：吊灯摆动 + 光锥 + 工具火花
      const sw = Math.sin(t * 1.2) * 0.06, px = sx - 4, py = GY - 250;
      ctx.save(); ctx.translate(px, py); ctx.rotate(sw);
      ctx.strokeStyle = '#20262c'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#3a444e'; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.lineTo(14, 16); ctx.lineTo(-14, 16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(4,6,9,0.9)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,226,160,0.9)'; ctx.beginPath(); ctx.ellipse(0, 15, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.globalAlpha = 0.12 + 0.03 * Math.sin(t * 3.1);
      const g2 = ctx.createLinearGradient(0, 16, 0, 120); g2.addColorStop(0, 'rgba(255,224,150,0.95)'); g2.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(-12, 16); ctx.lineTo(12, 16); ctx.lineTo(96, 130); ctx.lineTo(-96, 130); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.restore();
      v6Glow(px, py + 20, 110, '255,214,130', 0.10 + 0.04 * Math.sin(t * 2.4));
      v35Mote(sx - 90, GY - 210, 180, 120, t, 6);
      v35Spark(sx - 40, GY - 170, t, st.x + 1.1, '#ffd88a');
      v35Spark(sx + 46, GY - 150, t + 0.7, st.x + 3.3, '#ffd88a');
    } else if (act === 'stash') {
      // 储物箱：金属扫光 + 锁牌呼吸 + 箱角铆钉
      v35Sheen(sx - 92, GY - 132, 184, 128, t, 0.18, '#dff0ff');
      v6Glow(sx, GY - 72, 40, '140,200,255', 0.08 + 0.04 * Math.sin(t * 2.0));
      for (let k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(230,240,250,0.35)'; ctx.beginPath(); ctx.arc(sx - 86 + (k % 2) * 172, GY - 126 + Math.floor(k / 2) * 120, 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(200,210,220,0.5)'; rr(sx - 16, GY - 78, 32, 10, 2); ctx.fill();
    } else if (act === 'board') {
      // 任务板：图纸翻角 + 图钉闪光 + 无线电信号弧
      const pu = 0.5 + 0.5 * Math.sin(t * 2.2);
      for (let k = 0; k < 3; k++) {
        const px = sx - 70 + k * 42, py = GY - 158; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(t * 1.8 + k * 1.4) * 0.05);
        ctx.fillStyle = 'rgba(236,230,212,0.92)'; rr(-11, -11, 22, 26, 1.6); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; rr(-11, -11, 22, 26, 1.6); ctx.stroke();
        ctx.fillStyle = '#b8402e'; ctx.beginPath(); ctx.arc(0, -9, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.strokeStyle = `rgba(130,225,170,${0.22 + 0.30 * pu})`; ctx.lineWidth = 1.6;
      for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(sx + 82, GY - 92, 12 + k * 9 + pu * 3, -0.9, 0.9); ctx.stroke(); }
      v35Mote(sx - 80, GY - 170, 160, 90, t, 3);
    }
    ctx.restore();
  }

  // ---------- 6) 包装既有绘制函数（保持 v14 缓存键不变：以上全部在动态层） ----------
  if (typeof drawNode === 'function') { const _o = drawNode; drawNode = function (n) { const r = _o.apply(this, arguments); try { v35NodeDetail(n); } catch (e) { } return r; }; }
  if (typeof drawFixture === 'function') { const _o = drawFixture; drawFixture = function (f) { const r = _o.apply(this, arguments); try { v35FixtureDetail(f); } catch (e) { } return r; }; }
  if (typeof drawStation === 'function') { const _o = drawStation; drawStation = function (st) { const r = _o.apply(this, arguments); try { v35StationDetail(st); } catch (e) { } return r; }; }

  // ---------- 7) 主角渲染接入 ----------
  if (typeof drawPlayer === 'function') {
    const _p = drawPlayer;
    drawPlayer = function () { try { return v35DrawPlayer(); } catch (e) { console.warn('[v35 drawPlayer]', e); return _p.apply(this, arguments); } };
  }

  // ---------- 8) 武器精细化接入 ----------
  if (typeof drawWeaponShape === 'function') {
    const _w = drawWeaponShape;
    drawWeaponShape = function (id, sw) { try { return v35DrawWeaponShape(id, sw); } catch (e) { return _w.apply(this, arguments); } };
  }

  // =====================================================================================
  //  9) 标题页（开头）：当前主角芯片 + "主角模型" 选择浮层（4 套备选主角，可实时预览）
  // =====================================================================================
  function v35SetHero(id) {
    const h = V35_HEROES.find(x => x.id === id); if (!h) return false;
    const a = v35Ensure(); if (a.hero === h.id) { V35.lastHero = h.id; return true; }
    a.hero = h.id; V35.lastHero = h.id;
    try { if (typeof Sfx !== 'undefined' && Sfx.click) Sfx.click(); } catch (e) { }
    return true;
  }

  function v35TitleUI() {
    v35Ensure();
    if (S.phase !== 'title') { V35.show = false; return; }
    const hero = v35Hero();
    const t = gameT;
    // --- 右上角：当前主角芯片 + 小立绘 ---
    if (!V35.show) {
      const bx = 990, by = 18, bw = 226, bh = 52;
      const hov = mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
      hot.push({ id: 'v35_show', payload: null, x: bx, y: by, w: bw, h: bh, disabled: false });
      ctx.save();
      ctx.fillStyle = hov ? 'rgba(20,28,38,0.92)' : 'rgba(10,15,21,0.78)'; rr(bx, by, bw, bh, 10); ctx.fill();
      ctx.strokeStyle = hov ? hero.accent : 'rgba(140,164,186,0.35)'; ctx.lineWidth = hov ? 1.8 : 1.2; rr(bx, by, bw, bh, 10); ctx.stroke();
      text('主角模型', bx + 12, by + 15, 'rgba(176,192,208,0.85)', 11.5, 'left', 600);
      text(hero.name + ' · ' + hero.role.split(' · ')[0], bx + 12, by + 36, hero.accent, 14.5, 'left', 800);
      text('切换 ▸', bx + bw - 10, by + 15, hov ? '#ffe2a8' : 'rgba(200,214,228,0.75)', 12, 'right', 700);
      text(`${V35_HEROES.findIndex(x => x.id === hero.id) + 1}/4`, bx + bw - 10, by + 36, 'rgba(150,168,184,0.85)', 12, 'right', 600);
      ctx.restore();
      // 小立绘（呼吸微动）
      v35DrawStanding(bx - 26, 100, hero.id, 0.40, hero.weapon, t);
      return;
    }
    // --- 选择浮层 ---
    ctx.save();
    ctx.fillStyle = 'rgba(6,10,14,0.994)'; ctx.fillRect(0, 0, W, H);
    // 浮层底纹：暗角 + 冷光
    v6Glow(W / 2, 300, 520, '60,90,120', 0.10);
    text('选择主角模型', 56, 50, '#f6ead2', 30, 'left', 900);
    text('4 套备选主角：只更换精细化立绘/模型（体型比例、服装、发型、配件、围巾/护肩/白大褂），不改变属性、职业与任何数值', 56, 82, 'rgba(190,204,218,0.86)', 13.5, 'left', 600);
    hot.push({ id: 'v35_noop', payload: null, x: 0, y: 0, w: W, h: H, disabled: false });
    uiButton('v35_show', null, W - 152, 36, 100, 36, '关闭 ✕', { fs: 14 });

    const n = V35_HEROES.length, cw = 286, gap = 14, ch = 512;
    const x0 = (W - (n * cw + (n - 1) * gap)) / 2, cy = 104;
    for (let i = 0; i < n; i++) {
      const h = V35_HEROES[i];
      const x = x0 + i * (cw + gap), y = cy;
      const sel = S.v35.hero === h.id;
      const hov = mouse.x >= x && mouse.x <= x + cw && mouse.y >= y && mouse.y <= y + ch;
      hot.push({ id: 'v35_hero', payload: h.id, x, y, w: cw, h: ch, disabled: false });
      ctx.fillStyle = sel ? 'rgba(26,35,45,0.97)' : hov ? 'rgba(20,28,37,0.96)' : 'rgba(13,19,26,0.94)';
      rr(x, y, cw, ch, 14); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd66a' : hov ? h.accent : 'rgba(140,164,186,0.22)'; ctx.lineWidth = sel ? 2.6 : 1.3; rr(x, y, cw, ch, 14); ctx.stroke();
      // 顶部色带
      ctx.fillStyle = sel ? 'rgba(240,193,90,0.16)' : 'rgba(255,255,255,0.04)'; rr(x + 1, y + 1, cw - 2, 52, 13); ctx.fill();
      ctx.fillStyle = h.accent; ctx.fillRect(x + 14, y + 16, 3, 24);
      text(h.name, x + 26, y + 22, sel ? '#ffe2a8' : '#eef3f8', 19, 'left', 900);
      text(h.role, x + 26, y + 42, 'rgba(168,186,204,0.9)', 12, 'left', 600);
      if (sel) { ctx.fillStyle = '#ffd66a'; rr(x + cw - 58, y + 14, 46, 20, 6); ctx.fill(); text('已选', x + cw - 35, y + 25, '#1a1409', 12, 'center', 800); }
      // 底座光圈
      const gx = x + cw / 2, gy = y + 332;
      v6Glow(gx, gy - 6, 112, sel ? '255,214,120' : '120,160,200', sel ? 0.16 : 0.09);
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.ellipse(gx, gy + 4, 74, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sel ? 'rgba(255,214,106,0.55)' : 'rgba(140,164,186,0.22)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(gx, gy + 4, 74, 13, 0, 0, Math.PI * 2); ctx.stroke();
      // 立绘（按各自武器）
      v35DrawStanding(gx, gy, h.id, 1.42, h.weapon, t * 0.9 + i * 1.7);
      // 下半文字
      const wn = (typeof WEAPONS !== 'undefined' && WEAPONS[h.weapon] && WEAPONS[h.weapon].name) || h.weapon;
      text(`代表武器 ${wn}`, x + 16, y + 362, 'rgba(196,210,224,0.9)', 12.5, 'left', 700);
      v19TextFit(h.tag, x + 16, y + 386, cw - 32, h.accent, 13, 800, 'left', 11.5);
      let ly = y + 410;
      for (const ln of wrapLines(h.desc, cw - 32, 12.2, 500).slice(0, 3)) { text(ln, x + 16, ly, 'rgba(176,192,208,0.88)', 12.2, 'left', 500); ly += 17; }
      text(`体型 ${h.B.shW.toFixed(1)} / ${h.B.hipW.toFixed(1)}`, x + 16, y + ch - 16, 'rgba(140,160,178,0.75)', 11.5, 'left', 600);
      text(sel ? '当前使用中' : (hov ? '点击选用 ▸' : ''), x + cw - 16, y + ch - 16, sel ? '#8fe8b0' : '#ffd66a', 12, 'right', 700);
    }
    text('点击卡片立即切换并保留选择 · 数字键 1~4 快速切换 · Esc 关闭 · 随后点「开始新生存」即用该模型开局', W / 2, 656, 'rgba(170,186,200,0.86)', 13.5, 'center', 600);
    text('外观只影响立绘与模型精细度，不含任何数值增益；防具（头盔/护甲/护腿/背包）仍按实际穿戴在你的模型上显示', W / 2, 682, 'rgba(130,150,168,0.8)', 12, 'center', 500);
    ctx.restore();
  }

  if (typeof drawTitle === 'function') {
    const _t = drawTitle;
    drawTitle = function () { const r = _t.apply(this, arguments); try { v35TitleUI(); } catch (e) { console.warn('[v35 title]', e); } return r; };
  }
  if (typeof handleGlobalKeys === 'function') {
    const _k = handleGlobalKeys;
    handleGlobalKeys = function () {
      try {
        if (typeof S !== 'undefined' && S && S.phase === 'title' && V35.show) {
          if (typeof justPressed !== 'undefined' && justPressed && justPressed.has) {
            if (justPressed.has('Escape')) { V35.show = false; return; }
            for (let i = 0; i < V35_HEROES.length; i++) if (justPressed.has('Digit' + (i + 1))) { v35SetHero(V35_HEROES[i].id); return; }
          }
          return;
        }
      } catch (e) { }
      return _k.apply(this, arguments);
    };
  }
  if (typeof onAction === 'function') {
    const _a = onAction;
    onAction = function (id, p) {
      if (id === 'v35_hero') { v35SetHero(p); return true; }
      if (id === 'v35_show') { V35.show = !V35.show; try { if (typeof Sfx !== 'undefined' && Sfx.click) Sfx.click(); } catch (e) { } return true; }
      if (id === 'v35_noop') return true;
      return _a.apply(this, arguments);
    };
  }

  // ---------- 10) 调试钩子：__UC.v35 ----------
  const UC35 = (window.__UC = window.__UC || {});
  UC35.v35 = {
    heroes: V35_HEROES.map(h => ({ id: h.id, name: h.name, role: h.role, weapon: h.weapon })),
    get hero() { return v35HeroId(); },
    setHero: (id) => v35SetHero(id),
    show: (open) => { V35.show = !!open; if (open) { try { S.phase = 'title'; } catch (e) { } } return V35.show; },
    get showing() { return !!V35.show; },
    drawHero: (id, cx, feetY, sc) => { const h = v35Hero(id); v35DrawStanding(cx, feetY, h.id, sc == null ? 1 : sc, h.weapon, gameT); },
    state: () => { const c = v35Colors(); return { hero: c.heroId, show: V35.show, torso: c.torsoDef, legs: c.legDef, head: c.headDef, backpack: c.bpDef, packExt: S.packExt || 0, weapon: S.weaponId || 'fists' }; },
    ensure: () => v35Ensure(),
    colors: (id) => { const c = v35Colors(id); return { top: c.top, pants: c.pants, scarf: c.scarf, skin: c.skin, hair: c.hair, hairStyle: c.hairStyle }; },
  };

  // 启动时确保字段存在（旧档兼容：S.v35 缺失自动补默认值）
  try { if (typeof S !== 'undefined' && S) v35Ensure(); } catch (e) { }
})();
