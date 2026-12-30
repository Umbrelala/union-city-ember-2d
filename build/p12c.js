// =====================================================================================
//  v8 增量层（p12c）：按钮路由（v8_* 动作）+ 自动化测试接口导出
// =====================================================================================
function v8OnAction(id, p) {
  if (typeof id === 'string' && id.indexOf('v8_') === 0) {
    switch (id) {
      case 'v8_ctx': return v8CtxAction(p);
      case 'v8_confirm_build': if (V8_CONFIRM) v8DoBuildBarricade(V8_CONFIRM.f); return true;
      case 'v8_confirm_cancel': V8_CONFIRM = null; Sfx.click(); return true;
      case 'v8_equip_fists': v8ToggleFistsRaw(); return true;
      case 'v8_salvage_a': v8SalvageArmor(parseInt(p, 10)); return true;
      case 'v8_build_stove': v8BuildStove(); return true;
      case 'v8_cook': v8Cook(String(p)); return true;
    }
    return false;
  }
  if (V8_MENU) V8_MENU = null;     // 点其它任意按钮 → 关闭右键菜单
  return false;
}

Object.assign(window.__UC, {
  V8_WX, V8_WX_BY_DANGER, V8_BUFFS, V8_DISH_BUFF, V8_COOK_RECIPES, V8_NEW_ITEMS, V8_STOVE_COST, V8_CLOCK_RATE, V8_SALVAGE,
  v8Weather, v8Wx, v8DayPhase, v8ClockRate, v8ClockText, v8RerollWeather, v8AddClock, v8WorldTick, v8AddBuff, v8Buff, v8ClearBuffs, v8BuffDur,
  v8BuildStove, v8StoveInfo, v8Cook, v8CookReason, v8SalvageArmor, v8SalvageYields,
  v8ToggleFists: v8ToggleFistsRaw, v8ToggleFistsKey: v8ToggleFists, v8DoBuildBarricade, v8RightClick, v8CtxAction,
  v8ItemFuncShort, v8ItemFuncLines, v8WeightCanTake, v8SlotsCanTake, v8WxNoiseMul, v8WxVisionMul, v8NightThreatMul,
  addItem, bagCanTake, bagCap, carryCap, bagWeight, bagUsed, totalWeight, stashUsed, speedFactor, damageMul, hungerRate, restDrainRate, threatMul, emitNoise, applyItem, tryEat, useItemTime: (id) => USE_TIME[id] || 1
});
Object.defineProperties(window.__UC, {
  v8Menu: { get() { return V8_MENU; }, set(v) { V8_MENU = v; } },
  v8Hover: { get() { return V8_HOV; } },
  v8Confirm: { get() { return V8_CONFIRM; }, set(v) { V8_CONFIRM = v; } }
});
