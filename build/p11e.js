// =====================================================================================
//  v7 增量层（p11e）：面板动作分发 + 调试/测试导出
// =====================================================================================
function v7OnAction(id, p) {
  switch (id) {
    case 'v7grp': {
      const g = V7_GROUPS.find(x => x.id === p); if (!g) return true;
      S.v7Tab = S.v7Tab || {};
      const curG = v7GroupOf(S.panel);
      if (S.panel === 'help' || curG !== g.id) S.panel = (S.v7Tab[g.id] && g.tabs.some(t => t.id === S.v7Tab[g.id])) ? S.v7Tab[g.id] : g.tabs[0].id;
      S.dropAsk = null; return true;
    }
    case 'v7_help': v7ToggleHelp(); return true;
    case 'v7cat': S.invCat = p; S.safeCat = p; return true;
    case 'v7_tidy': v7Tidy(p); return true;
    case 'v7_sel': { const a = String(p).split('|'); v7Select(a[0], a.slice(1).join('|')); return true; }
    case 'v7_use': v7UseSel(); return true;
    case 'v7_equip': v7EquipSel(); return true;
    case 'v7_drop': v7DropSel(); return true;
    case 'v7_split': v7SplitSel(); return true;
    case 'v7_tr': { const a = String(p).split('|'); v7Transfer(a[0], a[1], a[2]); return true; }
    case 'v7_equip_w': {
      if (!LOCK && p && S.weapons[p] && S.weapons[p].owned) {
        if (weaponUsable(p)) { equipWeapon(p); S.invSel = null; if (S.sceneId === 'safehouse') saveGame(); }
        else { Sfx.deny(); showToast(`「${WEAPONS[p].name}」已损毁，去维修台修好再用`, 1.8); }
      }
      return true;
    }
    case 'v7_equip_a': v7EquipArmorFromBag(Number(p)); return true;
    case 'v7_unequip_a': v7UnequipArmor(p); return true;
  }
  return false;
}
Object.assign(window.__UC, {
  V7_GROUPS, V7_SWING, V7_CHARGE, V7_CATS, v7GroupOf, v7ItemCat, v7CanUse, v7Select, v7SelInfo, v7UseSel, v7DropSel, v7SplitSel, v7Transfer, v7Tidy,
  v7GroundDrop, v7ArmorBag, v7EquipArmorFromBag, v7UnequipArmor, v7SwingParams, v7PickDir, v7MeleeHold, v7ReleaseCharge, readBook,
  heavyAttack: (cf, dir) => meleeAttack(cf || 1, dir), swingInfo: () => P.swing || null, swing: (dir) => meleeAttack(0, dir), trailCount: () => V7_TRAIL_SAMPLES.length, shakeNow: () => shake
});
