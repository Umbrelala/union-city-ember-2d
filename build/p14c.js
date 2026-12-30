// =====================================================================================
//  v10 增量层（p14c）：导出性能/规则接口到 window.__UC（供验收与性能回归脚本使用）
// =====================================================================================
// 同步渲染探针：连续 render() 并用 getImageData 强制冲刷光栅队列，返回单帧耗时（毫秒）
function v14Probe(n) {
  const t0 = performance.now();
  for (let i = 0; i < n; i++) { render(); ctx.getImageData(0, 0, 1, 1); }
  return (performance.now() - t0) / n;
}
function v14Bench() {
  const D = V14_CACHE.data; if (!D) return { err: 'no cache' }; const res = {};
  const run = (name, fn, n = 24) => { fn(); ctx.getImageData(0, 0, 1, 1); const t0 = performance.now(); for (let i = 0; i < n; i++) fn(); ctx.getImageData(0, 0, 1, 1); res[name] = +((performance.now() - t0) / n).toFixed(2); };
  for (const k of ['sky', 'sk0', 'sk1', 'fog', 'sk2', 'mid', 'world']) if (D[k]) run(k + '(' + D[k].w + ')', () => v14Blit(D[k]));
  run('vignette', () => v6Vignette(0.5));
  run('weather', () => drawWeather());
  if (typeof v14ShaftSprite === 'function') { run('shaft-sprite', () => ctx.drawImage(v14ShaftSprite(), 0, 0)); }
  run('weather2', () => drawWeather());
  run('actors', () => v14DynamicActors());
  run('fx', () => drawWorldFX());
  run('prompt', () => drawPrompt());
  run('fg', () => v6Foreground(SCENES[S.sceneId], v6Theme(SCENES[S.sceneId])));
  run('hud', () => drawHUD());
  run('all-render', () => render(), 16);
  return res;
}
function v14Dump(k) { const D = V14_CACHE.data; return (D && D[k] && D[k].cv) ? D[k].cv.toDataURL('image/png') : ''; }
function v14Info() { const D = V14_CACHE.data; if (!D) return null; const o = {}; for (const k in D) if (D[k] && D[k].cv) o[k] = [D[k].w, D[k].p, D[k].cv.width, D[k].cv.height]; return { layers: o, key: V14_CACHE.key, camX: camX, len: SCENES[S.sceneId].length }; }
Object.assign(window.__UC, { v14Probe, v14Bench, v14Info, v14Dump, v14DW: () => drawWeather(), v14WX: () => v8Weather(), v14V8WX: typeof V8_WX !== 'undefined' ? Object.keys(V8_WX) : null, v14Shaft: () => v14ShaftSprite(),
  V14, V14_CAPS, v14Perf, v14ResetCache, v14EnsureCache, v14CacheKey, v14CapFX, v14ZombieDt, v14Edge, v14Blit,
  V15, v15IsProtected, v15PoolTick, v15MedInfo, v15UseBestMed, v15OnAction, v15AtStash,
  v7Transfer, v7DropSel, v7SplitSel, v7Select, v7UseSel, startUse, bagWeight, bagUsed, bagCap, carryCap,
});
try { Object.defineProperty(window.__UC, 'v15PoolOn', { get() { return V15.poolOn; } }); Object.defineProperty(window.__UC, 'v15PoolRec', { get() { return V15.poolRec; } }); } catch (e) {}
