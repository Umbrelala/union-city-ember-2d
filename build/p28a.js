// ============================== v24 UI：左上状态栏 / 异常标签 / 经验条 悬停说明 ==============================
// 鼠标移到 生命 / 体力 / 饱腹 / 休息 / 感染 / 经验 / 异常标签（流血·疼痛·疲劳·镇痛·中毒）上：
//   · 该行出现高亮描边
//   · 面板右侧浮出说明卡（当前数值 + 作用 + 阈值警告 + 恢复方式），不遮挡状态框本身
(function () {
  const V24 = { hover: null, mouse: { x: -1, y: -1 } };
  const X0 = 14, Y0 = 12, W0 = 296, BX = X0 + 11, BW = W0 - 22;
  const ROWS = [
    { key: 'hp', by: Y0 + 38, lab: '生命' },
    { key: 'stam', by: Y0 + 57, lab: '体力' },
    { key: 'hunger', by: Y0 + 76, lab: '饱腹' },
    { key: 'rest', by: Y0 + 95, lab: '休息' },
    { key: 'infect', by: Y0 + 114, lab: '感染' }
  ];
  const XP_RECT = { key: 'xp', x: BX - 2, y: Y0 + 143, w: BW + 4, h: 19 };

  function pct(v) { return Math.round(clamp(v, 0, 1) * 100); }
  function chipList() {
    const icons = [];
    if (S.bleed > 0) icons.push({ k: '流血', txt: '×' + S.bleed, key: 'bleed' });
    if (painEff() > 5) icons.push({ k: '疼痛', txt: String(Math.round(painEff())), key: 'pain' });
    if (S.fatigue > 8) icons.push({ k: '疲劳', txt: String(Math.round(S.fatigue)), key: 'fatigue' });
    if (S.painkiller > 0) icons.push({ k: '镇痛', txt: Math.ceil(S.painkiller) + 's', key: 'painkiller' });
    if (S.nausea > 0) icons.push({ k: '中毒', txt: Math.ceil(S.nausea) + 's', key: 'nausea' });
    return icons;
  }
  function chipRects() {
    const icons = chipList(); const out = [];
    if (!icons.length) return out;
    let ix = X0 + 10; const iy = Y0 + 162;
    for (let i = 0; i < Math.min(3, icons.length); i++) {
      const ic = icons[i]; const lab = ic.k + ' ' + ic.txt;
      ctx.save(); ctx.font = `800 12px ${FONT}`; const tw = ctx.measureText(lab).width; ctx.restore();
      const wd = tw + 16; if (ix + wd > X0 + W0 - 6) break;
      out.push({ key: ic.key, x: ix, y: iy, w: wd, h: 20 }); ix += wd + 4;
    }
    return out;
  }
  // 说明内容
  function info(key) {
    const hp = Math.ceil(S.hp), mh = maxHp(), hr = S.hp / Math.max(1, mh);
    switch (key) {
      case 'hp': return {
        title: '生命', col: hr < 0.3 ? '#ff5a4e' : '#e0564e', value: `${hp} / ${mh} · ${pct(hr)}%`,
        lines: [
          hr < 0.3 ? '⚠ 低于 30%：红边闪烁 + 心跳声 + 视野泛红（低血警报）' : '低于 30% 触发低血警报：红边闪烁 / 心跳声 / 视野泛红',
          '归零即死亡。失血、饥饿、感染高热、疼痛都会持续扣血',
          '恢复：绷带 +8（1.2s）· 急救包 +45（2.8s）· 熟食 +6 · 床铺睡眠回满大半'
        ]
      };
      case 'stam': return {
        title: '体力', col: '#7fd86a', value: `${Math.round(S.stamina)} / ${stamMax()} · ${pct(stamRatio())}%`,
        lines: [
          '冲刺、翻滚（Z）、挥砍/蓄力重击/推搡都消耗体力',
          '脱战后自动恢复；饱腹 < 25% 或休息 < 25% 会降低体力上限与回复速度',
          '为 0 时无法冲刺/翻滚，挥击变慢；咖啡等食物可快速补充'
        ]
      };
      case 'hunger': return {
        title: '饱腹', col: S.hunger < LOW_HUNGER ? '#ff6a3a' : '#d9903a', value: `${nf1(S.hunger)}%`,
        lines: [
          S.hunger < LOW_HUNGER ? '⚠ 饥饿中：持续掉血，体力回复 −40%，体力上限下降' : '低于 25% 进入饥饿：持续掉血、体力回复 −40%',
          '食物：罐头 +30 · 熟食 +52 · 净水 +34 · 生食 +14（有食物中毒风险）',
          '安全屋厨房可把生食烹饪成熟食，效率更高'
        ]
      };
      case 'rest': return {
        title: '休息', col: S.rest < LOW_REST ? '#ff8a3a' : '#4a9ad9', value: `${nf1(S.rest)}%`,
        lines: [
          S.rest < LOW_REST ? '⚠ 疲劳中：瞄准抖动加大，体力上限 −25%，暴击率 −10%' : '低于 25% 进入疲劳：瞄抖加大、体力上限 −25%、暴击 −10%',
          '睡眠（安全屋床铺）恢复最快，咖啡/能量棒可应急',
          '夜晚/长时间探索会加速消耗'
        ]
      };
      case 'infect': return {
        title: '感染', col: S.infection >= 60 ? '#d0745a' : '#a070c8', value: `${nf1(S.infection)} / 100`,
        lines: [
          S.infection >= 100 ? '⚠ 已达 100%：变异死亡' : S.infection >= 60 ? '⚠ 高热：生命上限 −25%，休息消耗大增' : '≥ 60% 低烧（生命上限 −25%）；达到 100% 变异死亡',
          '来源：被丧尸咬伤按概率感染（受防咬值/体质影响），脏水/生食也可能',
          '降低：抗生素 −60 · 消毒剂 −15 · 净水 −4（抗生素/消毒剂在背包里使用）'
        ]
      };
      case 'xp': return {
        title: '经验', col: '#e8c24a', value: `${Math.round(S.xp)} / ${xpNext()}`,
        lines: [
          '来源：击杀 / 爆头 / 暴击 / 背刺 / 开锁 / 任务 / 搜刮 都会给经验',
          '升级：+1 属性点；技能点 = 10 × (1 + 智力 × 10%)',
          '每 5 级额外 +2 天赋点（按 T 打开天赋树）'
        ]
      };
      case 'bleed': return {
        title: `流血 ×${S.bleed}`, col: '#f08a7a', value: '正在失血',
        lines: ['每隔约 2.5 秒扣少量生命，直到止血', '止血：绷带 / 急救包（使用需 1.2~2.8 秒，期间被攻击会中断）', '床铺睡眠也会自动止血']
      };
      case 'pain': return {
        title: `疼痛 ${Math.round(painEff())}`, col: '#ff9a4a', value: painEff() > 45 ? '重度疼痛' : '疼痛中',
        lines: ['疼痛越高：近战命中率/枪械散布/移动速度越差', '来源：受伤、低血、疲劳累积；随休息缓慢衰减', '止痛药：疼痛清零 + 45 秒镇痛（镇痛期间不累积疼痛）']
      };
      case 'fatigue': return {
        title: `疲劳 ${Math.round(S.fatigue)}`, col: '#8fb4d0', value: S.fatigue > 60 ? '重度疲劳' : '疲劳累积',
        lines: ['降低体力上限、体力回复速度与暴击率', '睡眠可以清零；咖啡/能量棒能临时压制', '持续奔跑、熬夜、低休息都会加速疲劳']
      };
      case 'painkiller': return {
        title: '镇痛', col: '#5fd39b', value: `剩余 ${Math.ceil(S.painkiller)} 秒`,
        lines: ['期间疼痛强制为 0，不再累积', '止痛效果结束后疼痛会继续正常累积']
      };
      case 'nausea': return {
        title: '中毒', col: '#9fd85a', value: `剩余 ${Math.ceil(S.nausea)} 秒`,
        lines: ['持续掉少量生命，体力回复变慢', '来自：脏水、生食、不洁食物；净水/抗生素可缓解', '倒计时结束自动解除']
      };
    }
    return null;
  }
  function wrap(txt, size, weight, maxW) {
    ctx.save(); ctx.font = `${weight || 600} ${size}px ${FONT}`;
    const words = String(txt).split(''); const lines = []; let cur = '';
    for (const ch of words) {
      if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; } else cur += ch;
    }
    if (cur) lines.push(cur);
    ctx.restore(); return lines;
  }

  function drawHover() {
    if (S.phase !== 'playing' || !S || S.panel) return;
    const mx = mouse.x, my = mouse.y;
    // 命中检测（行 → 经验 → 标签）
    let hit = null;
    for (const r of ROWS) { if (mx >= BX - 4 && mx <= BX + BW + 4 && my >= r.by - 4 && my <= r.by + 16) { hit = { key: r.key, rect: { x: BX - 5, y: r.by - 4, w: BW + 10, h: 20 } }; break; } }
    if (!hit) { for (const c of chipRects()) { if (mx >= c.x && mx <= c.x + c.w && my >= c.y - 2 && my <= c.y + c.h) { hit = { key: c.key, rect: c }; break; } } }
    if (!hit && mx >= XP_RECT.x && mx <= XP_RECT.x + XP_RECT.w && my >= XP_RECT.y && my <= XP_RECT.y + XP_RECT.h) hit = { key: 'xp', rect: XP_RECT };
    V24.hover = hit ? hit.key : null;
    // 行悬停反馈 + 热区（吞掉点击，避免穿透）
    if (hit) {
      const R = hit.rect;
      ctx.save(); ctx.fillStyle = 'rgba(150,200,255,0.10)'; rr(R.x, R.y, R.w, R.h, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(190,220,255,0.42)'; ctx.lineWidth = 1; rr(R.x, R.y, R.w, R.h, 5); ctx.stroke(); ctx.restore();
    }
    // 注册热区（仅悬停时有效，不动画）
    if (hit) hot.push({ id: 'v24_st_' + hit.key, payload: null, x: hit.rect.x, y: hit.rect.y, w: hit.rect.w, h: hit.rect.h, disabled: false });
    const inf = hit && info(hit.key); if (!inf) return;

    // 说明卡：贴在状态框右侧，垂直跟随鼠标
    const w = 344, pad = 13;
    const lineLen = inf.lines.map(l => wrap(l, 11.8, 600, w - pad * 2));
    const totalLines = lineLen.reduce((a, b) => a + b.length, 0);
    const h = 56 + totalLines * 16.5 + 10;
    let x = X0 + W0 + 14, y = clamp(my - 30, 72, Math.max(72, H - h - 8));
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
    ctx.fillStyle = 'rgba(8,12,18,0.97)'; rr(x, y, w, h, 11); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = hexA(inf.col, 0.72); ctx.lineWidth = 1.4; rr(x, y, w, h, 11); ctx.stroke();
    // 左侧色条
    ctx.fillStyle = hexA(inf.col, 0.9); rr(x + 1.5, y + 12, 3.4, 30, 2); ctx.fill();
    text(inf.title, x + pad + 6, y + 24, inf.col, 15, 'left', 800);
    text(inf.value, x + w - pad, y + 24, '#eef4f9', 13.5, 'right', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x + pad, y + 36, w - pad * 2, 1);
    let ly = y + 56;
    for (let i = 0; i < inf.lines.length; i++) {
      const first = lineLen[i][0] || '';
      const warn = first.startsWith('⚠');
      for (let j = 0; j < lineLen[i].length; j++) {
        text(lineLen[i][j], x + pad + (j === 0 ? 0 : 0), ly, j === 0 && i === 0 ? (warn ? '#ffb37a' : '#dfe8ee') : (warn && j === 0 ? '#ffb37a' : (j === 0 ? (i === 0 ? '#dfe8ee' : '#c8d6e2') : '#b9c8d6')), 11.8, 'left', 600);
        ly += 16.5;
      }
      ly += 2;
    }
    ctx.restore();
  }

  // 包装 drawHUD：先画原 HUD，再叠悬停层（热区已在 drawHUD 末尾追加）
  try {
    if (typeof drawHUD === 'function' && !drawHUD.__v24) {
      const _hud = drawHUD;
      const wrapped = function () { const r = _hud.apply(this, arguments); try { drawHover(); } catch (e) { } return r; };
      wrapped.__v24 = true;
      drawHUD = wrapped;
    }
  } catch (e) { }

  // 测试/调试桥（v24）：悬停查询、图标离屏绘制、HUD 单帧渲染
  try {
    if (typeof window !== 'undefined' && window.__UC) {
      window.__UC.v24Hover = V24;
      window.__UC.v24 = {
        hover: V24, sfx: typeof Sfx !== 'undefined' ? Sfx : null,
        hudAt(mx, my) { mouse.x = mx; mouse.y = my; if (hot && hot.length !== undefined) hot.length = 0; drawHUD(); return { hover: V24.hover, hot: (hot || []).map(h => h.id) }; },
        clickAt(mx, my) { mouse.x = mx; mouse.y = my; hot.length = 0; drawHUD(); if (typeof handleClick === 'function') handleClick(mx, my); },
        iconOn(id, c2, sc) { if (typeof drawWeaponIcon !== 'function') return 'no drawWeaponIcon'; const old = ctx; ctx = c2; c2.save(); c2.scale(sc || 1, sc || 1); drawWeaponIcon(id, 0, 0, 86); c2.restore(); ctx = old; return 'ok'; },
        hasIcon(id) { return typeof drawWeaponIcon === 'function'; }, chips: () => chipRects(),
        hurt: (d, k, z) => hurtPlayer(d, k, z), dmgZ: (z, d, k, c) => damageZombie(z, d, k, c), playVocal: (t, v, p) => Sfx.vocal(t, v, p)
      };
    }
  } catch (e) { }
})();