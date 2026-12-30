// =====================================================================================
//  v11 增量层（p15c）：导出接口（window.__UC）供验收脚本使用
// =====================================================================================
Object.assign(window.__UC, {
  V11, V11_BOOKS, V11_BASIC_MELEE, V11_WEAR, V11_ZV_TAB, v11EnsureState, v11MeleeWear, v11WeaponBroken, v11IsBroken, v11BrokenMul, v11DurPct,
  v11RepairCost, v11RestoreAmt, v11CountMat, v11SpendMat, v11RollBook, v11LootGuarantee, v11OnZombieDeath, v11OnEnterScene, v11OnAction,
  v11ReadOnce, readAllBooks, v11Transcribe, v11Respec, v11RespecCost, v11TalentPointsFor, v11SpentTalents, v11ClassDef, v11TalentUnlocked,
  v11BookCount, v11CareLv, v11ZStyle, v11WorldOverlay, v11PostRender, v11HungerMul, v11NoiseMul, doRepairWeapon, repairCostWeapon, repairArmorCost,
  craftsmanship: typeof craftInfo === 'function' ? craftInfo : null,
  V11_ALLW: () => V11_ALLW.slice(), V11_CLASSES: () => CLASSES.map(c => c.id), V11_TALENTS: () => TALENTS.map(t => ({ id: t.id, tree: t.tree, cls: t.cls || null, tier: t.tier || 0, max: t.max, req: t.req || null, name: t.name })),
  v11BtnKinds: { respec: v11Respec, transcribe: v11Transcribe },
  V11_LOOT: () => LOOT, V11_LOOT_LOCKED: () => LOOT_LOCKED, V11_RECIPES: () => RECIPES, V11_CLASSES_ALL: () => CLASSES, V11_TALENTS_ALL: () => TALENTS,
  V11_ITEMS: () => ITEMS, V11_WEAPONS: () => WEAPONS, v11CraftInfo: craftInfo, v11TalentState: talentState, weaponUsable, wtypeOf, v5NoiseMul, v5BackstabMul, v5UseTimeMul, v5MeleeStamMul, carryCap, damageMul
});