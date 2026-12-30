// =====================================================================================
//  v14 增量层 A（p18a）：视觉主题令牌 + 统一控件（扁平化低饱和）+ 食物「安全屋储物箱共用」逻辑
//   · 不改任何数值 / 存档 / 系统逻辑，仅统一配色、字级、圆角与按钮层级
//   · 语义色：绿=可用/增益  红=损失/危险/不可用  琥珀=选中/里程碑  蓝=信息
// =====================================================================================
const V14C = {
  bgDim: 'rgba(3,6,10,0.66)', panel: 'rgba(13,19,27,0.98)', panelEdge: 'rgba(140,170,198,0.15)', header: 'rgba(255,255,255,0.028)',
  card: 'rgba(255,255,255,0.035)', card2: 'rgba(255,255,255,0.06)', line: 'rgba(140,170,198,0.12)', line2: 'rgba(140,170,198,0.24)',
  hi: '#eef4f9', body: '#c2ced9', muted: 'rgba(160,176,192,0.68)', faint: 'rgba(160,176,192,0.45)',
  green: '#5fd39b', red: '#ee7d6d', amber: '#f0c15a', blue: '#7fb3e0', amberDim: 'rgba(240,193,90,0.16)', blueDim: 'rgba(127,179,224,0.14)', greenDim: 'rgba(95,211,155,0.12)', redDim: 'rgba(238,125,109,0.12)'
};
// v14 UI 状态（仅视觉：选中/折叠，不进存档）
const V14UI = { attrSel: 'str', skillSel: null, skillHov: null, wMore: {}, aMore: {}, derivedAll: false, hintOff: false };
function v14W(id) { ctx.save(); ctx.font = `700 10.5px ${FONT}`; ctx.restore(); return id; }
function v14Ellipsis(str, maxW, size, weight) {
  str = String(str == null ? '' : str); ctx.save(); ctx.font = `${weight || 500} ${size}px ${FONT}`;
  if (ctx.measureText(str).width <= maxW) { ctx.restore(); return str; }
  let o = str; while (o.length > 2 && ctx.measureText(o + '…').width > maxW) o = o.slice(0, -1); ctx.restore(); return o + '…';
}
function v14Wrap(str, maxW, size, weight) {
  str = String(str == null ? '' : str); ctx.save(); ctx.font = `${weight || 500} ${size}px ${FONT}`;
  const out = []; let cur = '';
  for (const ch of str) { if (ch === '\n') { out.push(cur); cur = ''; continue; } if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; }
  if (cur) out.push(cur); ctx.restore(); return out;
}

// ---------------- 统一按钮：扁平低饱和（替换 v5Btn 原渐变高饱和实现；签名不变） ----------------
function v5Btn(id, payload, x, y, w, h, label, kind, disabled, fs) {
  const K = {
    ok: ['rgba(52,110,90,0.94)', 'rgba(95,211,155,0.50)', '#e9f8f1'],
    gold: ['rgba(196,152,62,0.95)', 'rgba(255,224,156,0.72)', '#1b1507'],
    blue: ['rgba(44,76,106,0.92)', 'rgba(127,179,224,0.42)', '#e4effa'],
    red: ['rgba(126,58,50,0.94)', 'rgba(238,125,109,0.62)', '#fdece9'],
    ghost: ['rgba(255,255,255,0.028)', 'rgba(150,175,198,0.26)', '#cfd9e3'],
    danger: ['rgba(255,255,255,0.02)', 'rgba(238,125,109,0.30)', '#e39a90']
  };
  const k = K[kind] || ['rgba(255,255,255,0.05)', 'rgba(150,175,198,0.22)', '#d9e3ec'];
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h && !disabled;
  hot.push({ id, payload, x, y, w, h, disabled: !!disabled });
  ctx.save();
  ctx.fillStyle = disabled ? 'rgba(38,46,56,0.55)' : k[0]; rr(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(140,160,180,0.10)' : hov ? 'rgba(255,236,196,0.85)' : k[1]; ctx.lineWidth = hov ? 1.4 : 1; rr(x, y, w, h, 8); ctx.stroke();
  ctx.restore();
  const c = disabled ? 'rgba(160,178,192,0.42)' : hov ? '#ffffff' : k[2];
  text(label, x + w / 2, y + h / 2 + 0.5, c, fs || 12.5, 'center', 700);
}

// ---------------- 统一按钮：面板分组 / 子页签（替换 uiButton 原实现；签名不变） ----------------
function uiButton(id, payload, x, y, w, h, label, opts) {
  opts = opts || {};
  const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h && !opts.disabled;
  hot.push({ id, payload, x, y, w, h, disabled: !!opts.disabled });
  ctx.save();
  if (opts.disabled) ctx.fillStyle = 'rgba(36,44,54,0.55)';
  else if (opts.active) ctx.fillStyle = 'rgba(240,193,90,0.94)';
  else if (opts.col) ctx.fillStyle = opts.col;
  else ctx.fillStyle = 'rgba(40,52,66,0.80)';
  rr(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = opts.disabled ? 'rgba(140,160,180,0.10)' : hov ? 'rgba(255,236,196,0.85)' : opts.active ? 'rgba(255,226,160,0.6)' : 'rgba(140,170,198,0.22)';
  ctx.lineWidth = hov ? 1.3 : 1; rr(x, y, w, h, 8); ctx.stroke();
  ctx.restore();
  text(label, x + w / 2, y + h / 2 + 0.5, opts.disabled ? 'rgba(160,178,192,0.42)' : opts.active ? '#1a1409' : '#dde6ee', opts.fs || 12.5, 'center', opts.active ? 700 : 600);
}

// ---------------- 食物「安全屋储物箱共用」：与材料一致（安全屋内 背包 + 储物箱 合计可用） ----------------
function v14FoodShared() { return S.sceneId === 'safehouse'; }
function v14IsFood(id) { return !!(ITEMS[id] && ITEMS[id].kind === 'food'); }
// 安全屋内：背包里没有食物时，从储物箱取 1 份到背包（立即可用 / 被吃掉的正是这一份）
function v14UseFromStash(id) {
  if (!v14FoodShared() || !v14IsFood(id)) return false;
  if ((S.bag[id] || 0) > 0) return true;
  if ((S.stash[id] || 0) <= 0) return false;
  S.stash[id] -= 1; if (S.stash[id] <= 0) delete S.stash[id];
  S.bag[id] = (S.bag[id] || 0) + 1;
  return true;
}
// 某物品当前可用数量（食物在安全屋内合并储物箱；其它物品仅背包）
function v14Avail(id) { return (S.bag[id] || 0) + ((v14FoodShared() && v14IsFood(id)) ? (S.stash[id] || 0) : 0); }
// 统一整理 / 存入等提示：食物共用说明
function v14FoodShareHint() { return v14FoodShared() ? '食物与材料：安全屋内背包 + 储物箱共用' : ''; }

function v14PostRender() {
  // 预留：v14 的轻量提示（当前无阻断层）
}
