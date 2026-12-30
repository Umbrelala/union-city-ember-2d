// =====================================================================================
//  v14 增量层 C（p18c）：动作路由 + 导出（__UC.V14* 只读调试接口，不参与游戏逻辑）
// =====================================================================================
function v14OnAction(id, p) {
  switch (id) {
    case 'v14_attr_sel': if (V13_ATTR_DESC[p]) { V14UI.attrSel = p; Sfx.click && Sfx.click(); return true; } return false;
    case 'v14_skill_sel': if (V13_SKILL_IDS && V13_SKILL_IDS.includes(p)) { V14UI.skillSel = V14UI.skillSel === p ? null : p; Sfx.click && Sfx.click(); return true; } return false;
    case 'v14_derived_all': V14UI.derivedAll = !V14UI.derivedAll; Sfx.click && Sfx.click(); return true;
    case 'v14_w_more': V14UI.wMore[p] = !V14UI.wMore[p]; Sfx.click && Sfx.click(); return true;
    case 'v14_a_more': V14UI.aMore[p] = !V14UI.aMore[p]; Sfx.click && Sfx.click(); return true;
    case 'v14_hint': V14UI.hintOff = !V14UI.hintOff; Sfx.click && Sfx.click(); return true;
  }
  return false;
}
try {
  Object.assign(window.__UC, {
    V14C, V14UI, v14OnAction, v14Avail, v14UseFromStash, v14FoodShared, v14IsFood, v14Diff, v14Ellipsis, v14Wrap, v14CharFooter,
    V14_DERIVED_CORE, V14_ATTR_CORE, render
  });
} catch (e) {}
