// =====================================================================================
//  v9 增量层（p13c）：导出到 window.__UC（供验收脚本调用）+ 音效/动作路由说明
// =====================================================================================
Object.assign(window.__UC, {
  V9_ARC, V9_DIR_LABEL, V9_KILL_COL, V9_QUICK_FOOD, V9_QUICK_MED,
  addXP, xpNext, nf1, maxHp, meleeAttack, v7SwingParams, v7PickDir, v9SwingParams, v9HitReact, v9PreZombie, v9PreDamage, v9NoteKill, v9FirstLoot,
  v9Tick, v9OnAction, v9QuickEnsure, v9QuickSlot, v9QuickUse, v9QuickKey, v9BindQuick, v9SafeFacing, v9SetSrc, v9XpFloater,
  get v9XpSrc() { return V9_XP_SRC; }
});
try { if (typeof window !== 'undefined' && window.__UC) { Object.defineProperty(window.__UC, 'v9Banner', { get() { return V9.banner; } }); Object.defineProperty(window.__UC, 'v9Dot', { get() { return V9.dot; } }); Object.defineProperty(window.__UC, 'v9Combo', { get() { return V9.combo; } }); } } catch (e) { }
