<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>逃出生天：丧尸余烬（2D 横版 RPG · 完整版）</title>
<style>
  html, body { margin: 0; height: 100%; background: #05070a; overflow: hidden; }
  #game { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: block; background: #0a0e13; box-shadow: 0 0 60px rgba(0, 0, 0, 0.8); }
</style>
</head>
<body>
<canvas id="game"></canvas>
<script>
(function () {
'use strict';

/* =====================================================================
 *  逃出生天：丧尸余烬 —— 2D 横版侧视角 丧尸末日生存 RPG（完整版）
 *  纯原生 HTML5 Canvas 2D + JavaScript，单文件、无外部依赖。
 *  坐标约定：世界是一条水平街道（单位：米，1 米 = 96 像素）；角色只能左右移动与小跳；
 *  所有场景、角色、丧尸、特效、界面均为 2D 侧视角 Canvas 绘制。
 *
 *  系统清单：
 *   1. 属性/技能/等级（力量 体质 感知 智力 运气；近战 手枪 步枪 霰弹枪 开锁 生存 制作维修）
 *   2. 10 种武器（棒球棍 消防斧 手枪 消音手枪 左轮 霰弹枪 冲锋枪 栓动步枪 弩 + 赤手空拳）
 *      枪械：弹匣/装填/噪音/散布/后坐力/耐久(故障率)/弹药口径；改装件：瞄准镜 消音器 扩容弹匣 枪托
 *   3. 护具 4 部位（头部 躯干 腿部 背包），护甲/防咬/耐久/重量/噪音/速度修正 + 随机词缀，装备评分
 *   4. 5 个危险等级街区（便利店1 五金店2 警察局3 医院4 军事检查站5），进入门槛（线索/评分/开锁/防咬）
 *   5. 开锁小游戏：锁具 1~5 级，工具（发卡 撬棍 断线钳 电子解码器），绿色区间 + 指针 + 空格推进，
 *      失败加噪音/威胁、卡锁、触发警铃、高价值锁可能直接引出小尸潮
 *   6. 威胁值 0~100 → 1~3 波尸潮；消音器/关电闸/关警铃/堵路障/快速搜刮可降风险
 *   7. 场景互动：搜刮容器 / 开锁 / 路障(木板) / 电闸 / 警铃 / 爆炸桶 / 车辆警报 / 自动售货机 / 工作台
 *   8. 安全屋：床铺（睡眠+存档+刷新）、书桌（属性/技能/读书）、工作台（制作/维修/改装/设施升级）、
 *      储物箱（存物资）、任务板/无线电（悬赏任务 + 剧情线索）
 *   9. 死亡惩罚：丢失一半随身物资、装备耐久 −25%、次日开场威胁值 25；不删档，回到安全屋醒来
 * ===================================================================== */

// ============================== 基础设置 ==============================
const W = 1280, H = 720;
const PPM = 96;                 // 每米像素
const GY = 592;                 // 地面线（角色脚底所在屏幕 y）
const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", system-ui, sans-serif';
const SAVE_KEY = 'union-city-ember-2d-save-v3';
const MAX_ATTR = 20;   // v25：属性点上限 12 → 20，后期成长空间更大
const MAX_SKILL = 10;
const LOW_REST = 30, LOW_HUNGER = 25, STARVE_DPS = 3;
const CRIT_MUL = 1.6;
const INTERACT_RANGE = 1.55;
const TH_MAX = 100;

const cv = document.getElementById('game');
let ctx = cv.getContext('2d');   // v10：烘焙离屏场景缓存时允许临时切换绘制目标
let dpr = 1;
function resize() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dw = Math.max(320, Math.floor(W * s)), dh = Math.floor(H * s);
  cv.style.width = dw + 'px'; cv.style.height = dh + 'px';
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize); resize();

// ============================== 小工具 ==============================
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const sign = (v) => v < 0 ? -1 : 1;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function weightedPick(list) { let total = 0; for (const r of list) total += r.w; let x = Math.random() * total; for (const r of list) { x -= r.w; if (x <= 0) return r; } return list[list.length - 1]; }
function pickWeightedMap(weights) { let total = 0; for (const k in weights) total += weights[k]; let r = Math.random() * total; for (const k in weights) { r -= weights[k]; if (r <= 0) return k; } return Object.keys(weights)[0]; }

// ============================== 音效（WebAudio 实时合成） ==============================
let AC = null;
function initAudio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
function tone(freq, dur, type, gain, slideTo) {
  if (!AC) return;
  try {
    const t0 = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* 忽略音频错误 */ }
}
// 白噪声爆破（枪声/爆炸/布料等更“有质感”的音效基底）
function noiseBurst(dur, gain, freq, q, type) {
  if (!AC) return;
  try {
    const t0 = AC.currentTime, n = Math.max(1, Math.floor(AC.sampleRate * dur));
    const buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = AC.createBufferSource(); src.buffer = buf;
    const f = AC.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 1200, t0); f.Q.value = q || 0.8;
    if (type === 'bandpass') f.frequency.exponentialRampToValueAtTime(Math.max(80, (freq || 1200) * 0.35), t0 + dur);
    const g = AC.createGain(); g.gain.setValueAtTime(gain || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(AC.destination); src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (e) { /* 忽略音频错误 */ }
}
const Sfx = {
  swing() { tone(190, 0.08, 'sawtooth', 0.03, 90); noiseBurst(0.08, 0.025, 900, 1, 'bandpass'); },
  hit() { tone(130, 0.09, 'square', 0.05, 60); noiseBurst(0.06, 0.05, 500, 1); },
  crit() { tone(240, 0.12, 'square', 0.06, 70); noiseBurst(0.09, 0.07, 700, 1); },
  backstab() { tone(90, 0.14, 'triangle', 0.07, 50); noiseBurst(0.1, 0.06, 320, 1); },
  shootPistol() { noiseBurst(0.12, 0.16, 2000, 0.7); tone(320, 0.08, 'square', 0.06, 70); },
  shootHeavy() { noiseBurst(0.34, 0.28, 900, 0.6); tone(150, 0.2, 'sawtooth', 0.09, 36); },
  shootSmg() { noiseBurst(0.07, 0.11, 2400, 0.8); tone(260, 0.05, 'square', 0.04, 90); },
  shootShotgun() { noiseBurst(0.3, 0.3, 1100, 0.5); tone(110, 0.22, 'sawtooth', 0.11, 40); },
  shootRifle() { noiseBurst(0.28, 0.3, 1500, 0.6); tone(700, 0.18, 'sawtooth', 0.08, 90); },
  shootSilenced() { noiseBurst(0.05, 0.06, 800, 1.5, 'bandpass'); tone(520, 0.05, 'triangle', 0.025, 300); },
  reload() { tone(480, 0.05, 'triangle', 0.03, 700); noiseBurst(0.04, 0.03, 2500, 1, 'bandpass'); },
  reloadDone() { tone(640, 0.06, 'square', 0.04, 980); noiseBurst(0.05, 0.04, 1800, 1); },
  jam() { tone(120, 0.18, 'square', 0.06, 60); noiseBurst(0.1, 0.04, 700, 1); },
  hurt() { tone(110, 0.18, 'sawtooth', 0.06, 50); noiseBurst(0.12, 0.06, 380, 1); },
  pickup() { tone(640, 0.07, 'triangle', 0.05, 980); },
  levelup() { tone(520, 0.1, 'triangle', 0.05, 900); setTimeout(() => tone(780, 0.16, 'triangle', 0.05, 1500), 110); setTimeout(() => tone(1040, 0.2, 'triangle', 0.04, 1800), 240); },
  click() { tone(700, 0.03, 'square', 0.025); },
  open() { tone(420, 0.05, 'triangle', 0.035, 620); },
  deny() { tone(140, 0.12, 'square', 0.05, 80); },
  push() { tone(250, 0.1, 'triangle', 0.05, 110); noiseBurst(0.08, 0.04, 420, 1); },
  empty() { tone(900, 0.04, 'square', 0.03, 600); },
  sleep() { tone(300, 0.25, 'triangle', 0.04, 180); setTimeout(() => tone(220, 0.4, 'sine', 0.03, 140), 260); },
  craft() { tone(420, 0.08, 'square', 0.04, 620); noiseBurst(0.06, 0.04, 1400, 1, 'bandpass'); setTimeout(() => tone(620, 0.09, 'square', 0.035, 840), 90); },
  craftFail() { tone(220, 0.14, 'square', 0.05, 120); noiseBurst(0.12, 0.05, 600, 1); },
  hammer() { noiseBurst(0.08, 0.09, 2200, 1, 'bandpass'); tone(180, 0.08, 'square', 0.05, 90); },
  breakW() { tone(90, 0.25, 'square', 0.06, 40); noiseBurst(0.2, 0.08, 600, 1); },
  zombie() { tone(85, 0.22, 'sawtooth', 0.03, 60); noiseBurst(0.2, 0.02, 300, 2, 'bandpass'); },
  growl() { tone(70, 0.35, 'sawtooth', 0.035, 48); noiseBurst(0.3, 0.025, 260, 2, 'bandpass'); },
  scream() { tone(520, 0.55, 'sawtooth', 0.07, 140); setTimeout(() => tone(680, 0.4, 'square', 0.04, 200), 60); noiseBurst(0.5, 0.06, 1600, 3, 'bandpass'); },
  roar() { tone(58, 0.7, 'sawtooth', 0.12, 34); noiseBurst(0.6, 0.1, 420, 1); },
  tick() { tone(880, 0.035, 'square', 0.03); },
  good() { tone(660, 0.06, 'triangle', 0.05, 900); },
  bad() { tone(180, 0.16, 'square', 0.06, 80); },
  boom() { noiseBurst(0.7, 0.32, 500, 0.5); tone(70, 0.45, 'sawtooth', 0.12, 28); },
  alarm() { tone(760, 0.18, 'square', 0.04, 520); },
  horde() { noiseBurst(1.1, 0.1, 240, 2, 'bandpass'); tone(62, 0.6, 'sawtooth', 0.1, 40); },
  hordeWarn() { tone(440, 0.35, 'sawtooth', 0.035, 300); setTimeout(() => tone(440, 0.35, 'sawtooth', 0.035, 300), 420); },
  heartbeat() { tone(62, 0.09, 'sine', 0.07, 44); setTimeout(() => tone(54, 0.1, 'sine', 0.05, 40), 130); },
  step() { noiseBurst(0.035, 0.022, 700, 1.2, 'bandpass'); },
  jump() { tone(300, 0.12, 'triangle', 0.035, 560); },
  land() { noiseBurst(0.07, 0.05, 380, 1); tone(120, 0.06, 'sine', 0.04, 70); },
  eat() { noiseBurst(0.05, 0.05, 1500, 1.4, 'bandpass'); setTimeout(() => noiseBurst(0.05, 0.04, 1100, 1.4, 'bandpass'), 110); },
  drink() { tone(420, 0.08, 'sine', 0.03, 260); setTimeout(() => tone(380, 0.08, 'sine', 0.03, 240), 140); },
  bandage() { noiseBurst(0.22, 0.05, 2600, 1.2, 'bandpass'); },
  heal() { tone(520, 0.1, 'sine', 0.045, 780); setTimeout(() => tone(700, 0.14, 'sine', 0.04, 980), 110); },
  pill() { noiseBurst(0.05, 0.035, 3200, 1.5, 'bandpass'); tone(880, 0.05, 'triangle', 0.03, 1200); },
  inject() { tone(660, 0.07, 'square', 0.03, 990); noiseBurst(0.06, 0.04, 2400, 1, 'bandpass'); },
  radio() { noiseBurst(0.45, 0.06, 2200, 0.8, 'bandpass'); noiseBurst(0.16, 0.05, 1400, 3, 'bandpass'); },
  save() { tone(620, 0.08, 'triangle', 0.04, 820); setTimeout(() => tone(920, 0.12, 'triangle', 0.035, 1100), 100); },
  evade() { tone(240, 0.16, 'triangle', 0.04, 480); },
  rat() { tone(1400, 0.03, 'square', 0.03); setTimeout(() => tone(1100, 0.04, 'square', 0.03), 70); },
  lockTick() { tone(1000, 0.025, 'square', 0.02); }
};
// ============================== 物品表 ==============================
const ITEMS = {
  // —— 食物 ——
  food:       { name: '罐头',       short: '罐', color: '#d98c3a', stack: 4,  weight: 0.4,  kind: 'food', desc: '饱腹 +30（开罐即食）' },
  cooked:     { name: '熟食',       short: '熟', color: '#e0a04a', stack: 3,  weight: 0.4,  kind: 'food', desc: '饱腹 +52、生命 +6；厨房等级越高恢复越多' },
  cleanwater: { name: '净水',       short: '净', color: '#7fc8f0', stack: 4,  weight: 0.4,  kind: 'food', desc: '饱腹 +34、感染 −4' },
  rawfood:    { name: '生食',       short: '生', color: '#a8b878', stack: 4,  weight: 0.4,  kind: 'food', desc: '饱腹 +14，35% 食物中毒；厨房可加工成熟食' },
  dirtywater: { name: '脏水',       short: '污', color: '#7a8a6a', stack: 4,  weight: 0.5,  kind: 'food', desc: '饱腹 +10，40% 食物中毒；厨房可加工成净水' },
  // —— 医疗 ——
  medkit:     { name: '急救包',     short: '急', color: '#d9534f', stack: 2,  weight: 0.6,  kind: 'med', desc: '生命 +45、感染 −30、止血（使用 2.8 秒）' },
  bandage:    { name: '绷带',       short: '绷', color: '#e8e2d0', stack: 3,  weight: 0.1,  kind: 'med', desc: '止血、生命 +8（使用 1.2 秒）' },
  disinf:     { name: '消毒剂',     short: '消', color: '#7fe0d8', stack: 2,  weight: 0.2,  kind: 'med', desc: '感染 −15（使用 1.5 秒）' },
  anti:       { name: '抗生素',     short: '抗', color: '#7fd4e8', stack: 2,  weight: 0.2,  kind: 'med', desc: '感染 −60（使用 2.0 秒）' },
  painkiller: { name: '止痛药',     short: '痛', color: '#f0a8c0', stack: 3,  weight: 0.1,  kind: 'med', desc: '疼痛清零，45 秒内镇痛（使用 1.0 秒）' },
  // —— 弹药 ——
  ammo9:   { name: '9mm 弹药',   short: '9',  color: '#c9a94a', stack: 24, weight: 0.02 },
  ammo357: { name: '.357 弹',    short: '357',color: '#d99a5a', stack: 18, weight: 0.03 },
  ammo12:  { name: '12号霰弹',   short: '霰', color: '#e07a4a', stack: 12, weight: 0.05 },
  ammo556: { name: '步枪弹',     short: '步', color: '#8fb85a', stack: 15, weight: 0.04 },
  bolt:    { name: '弩箭',       short: '箭', color: '#9ad8c8', stack: 8,  weight: 0.05 },
  // —— 材料 ——
  parts:   { name: '零件',       short: '件', color: '#8f9aa6', stack: 8,  weight: 0.3,  kind: 'mat', desc: '维修 / 制作 / 设施升级的基础材料' },
  wood:    { name: '木板',       short: '木', color: '#b58a52', stack: 6,  weight: 0.8,  kind: 'mat', desc: '堵路障、厨房燃料、设施升级' },
  cloth:   { name: '布料',       short: '布', color: '#c8b89a', stack: 8,  weight: 0.1,  kind: 'mat', desc: '绷带 / 护具 / 背包扩容 / 设施升级' },
  chip:    { name: '电子元件',   short: '芯', color: '#7fd86a', stack: 6,  weight: 0.05, kind: 'mat', desc: '高级材料：解码器 / 消音器 / 设施升级（高危险区掉落）' },
  suppkit: { name: '消音器零件', short: '消件', color: '#9ad8c8', stack: 2, weight: 0.3, kind: 'mat', desc: '在工作台为冲锋枪/步枪安装消音器' },
  book:    { name: '幸存者笔记', short: '书', color: '#7fb4d8', stack: 2,  weight: 0.3,  kind: 'mat', desc: '阅读 +30 经验' },
  // —— 工具 ——
  pick:    { name: '发卡',       short: '卡', color: '#d9d2c0', stack: 1,  weight: 0.1,  kind: 'tool', desc: '开锁基础工具' },
  crowbar: { name: '撬棍',       short: '撬', color: '#c0504a', stack: 1,  weight: 1.0,  kind: 'tool', desc: '撬 1~2 级锁很有效，噪音大' },
  cutter:  { name: '断线钳',     short: '钳', color: '#9aa4b0', stack: 1,  weight: 1.6,  kind: 'tool', desc: '对付 2~4 级锁' },
  decoder: { name: '电子解码器', short: '解', color: '#6fd8a6', stack: 1,  weight: 0.8,  kind: 'tool', desc: '对付 4~5 级电子锁' },
  // —— 线索 / 遗物 ——
  clue_p:  { name: '失踪者报案记录', short: '案', color: '#ffb86a', stack: 1, weight: 0.01, kind: 'quest', desc: '进入第9分局警察局的线索（剧情「老张的录音」）' },
  clue_h:  { name: '隔离区通行证', short: '证', color: '#ffd66a', stack: 1, weight: 0.01, kind: 'quest', desc: '进入圣玛丽医院的线索' },
  clue_c:  { name: '军用频段密钥', short: '钥', color: '#ff8a66', stack: 1, weight: 0.01, kind: 'quest', desc: '进入军事检查站的线索' },
  relic_badge: { name: '林夏的工牌', short: '牌', color: '#ffd66a', stack: 1, weight: 0.03, kind: 'quest', desc: '任务遗物：便利店 / 五金店的 ★容器或特殊感染者掉落' },
  relic_note:  { name: '日记残页',   short: '页', color: '#e8d8b0', stack: 1, weight: 0.03, kind: 'quest', desc: '任务遗物：警察局 / 医院' },
  relic_ring:  { name: '婚戒',       short: '戒', color: '#f0d878', stack: 1, weight: 0.03, kind: 'quest', desc: '任务遗物：军事检查站' },
  // —— v4 新增物品 ——
  energybar:  { name: '能量棒',     short: '棒', color: '#e8c05a', stack: 4,  weight: 0.15, kind: 'food', desc: '饱腹 +20、体力回满（立即可用，无需等待）' },
  herb:       { name: '草药',       short: '草', color: '#7fc86a', stack: 3,  weight: 0.1,  kind: 'med',  desc: '感染 −8、生命 +5（使用 1.0 秒）' },
  vitamins:   { name: '维生素',     short: '维', color: '#ffb0d0', stack: 3,  weight: 0.05, kind: 'med',  desc: '疲劳 −45、疼痛 −15（使用 0.8 秒）' },
  ducttape:   { name: '胶带',       short: '胶', color: '#c0c4c8', stack: 5,  weight: 0.1,  kind: 'mat',  desc: '高级材料：护具制作 / 维修 / 设施升级' },
  metal:      { name: '废铁',       short: '铁', color: '#8a9098', stack: 6,  weight: 0.6,  kind: 'mat',  desc: '高级材料：制作武器与护具 / 设施升级（五金店及以上）' },
  powder:     { name: '火药',       short: '药', color: '#6a6876', stack: 4,  weight: 0.2,  kind: 'mat',  desc: '高级材料：制作弹药盒 / 大口径弹药（警察局及以上）' },
  bp_kevlar:  { name: '凯夫拉图纸', short: '图', color: '#6fb6ff', stack: 1,  weight: 0.01, kind: 'bp',   desc: '解锁配方：凯夫拉背心（工作台 Lv4 + 制作 Lv3）；不会消耗' },
  bp_riot:    { name: '防暴套装图纸', short: '图', color: '#c98cff', stack: 1, weight: 0.01, kind: 'bp',  desc: '解锁配方：防暴背心（工作台 Lv5 + 制作 Lv4）；不会消耗' }
};
const ITEM_ORDER = ['cooked', 'cleanwater', 'food', 'rawfood', 'dirtywater', 'energybar', 'medkit', 'bandage', 'disinf', 'anti', 'painkiller', 'herb', 'vitamins', 'ammo9', 'ammo357', 'ammo12', 'ammo556', 'bolt', 'parts', 'wood', 'cloth', 'chip', 'suppkit', 'ducttape', 'metal', 'powder', 'book', 'pick', 'crowbar', 'cutter', 'decoder', 'bp_kevlar', 'bp_riot', 'clue_p', 'clue_h', 'clue_c', 'relic_badge', 'relic_note', 'relic_ring'];
const STACK = {}; for (const k of ITEM_ORDER) STACK[k] = ITEMS[k].stack;
// 仓库分类（分类存货用）
const STASH_CATS = [
  { id: 'all', name: '全部', match: () => true },
  { id: 'food', name: '食物药品', match: (k) => ITEMS[k] && (ITEMS[k].kind === 'food' || ITEMS[k].kind === 'med') },
  { id: 'ammo', name: '弹药', match: (k) => /^ammo|^bolt$/.test(k) },
  { id: 'mat', name: '材料 / 书籍', match: (k) => ITEMS[k] && (ITEMS[k].kind === 'mat' || ITEMS[k].kind === 'note') },
  { id: 'tool', name: '工具图纸', match: (k) => ITEMS[k] && (ITEMS[k].kind === 'tool' || ITEMS[k].kind === 'bp') },
  { id: 'quest', name: '任务物品', match: (k) => ITEMS[k] && ITEMS[k].kind === 'quest' }
];

// ============================== 武器表（10 种） ==============================
// kind: melee 近战 / gun 枪械；gun 字段：ammo 口径 mag 弹匣 reload 装填秒 spread 基础散布(弧度) pierce 穿透
// pellets 弹丸数 auto 全自动 noise 噪音半径(米) recoil 后坐力(屏幕震动) jamBase 基础故障率 range 射程(米) mods 可装改装件
const WEAPONS = {
  fists:    { name: '赤手空拳', short: '拳', kind: 'melee', dmg: 6,  rate: 0.5,  range: 1.5, noise: 2, weight: 0,   score: 0,  skill: 'melee', desc: '什么都没有的时候……' },
  bat:      { name: '棒球棍',   short: '棒', kind: 'melee', dmg: 15, rate: 0.5,  range: 2.0, noise: 3, durMax: 30, weight: 1.2, score: 8,  skill: 'melee', desc: '顺手，但杀伤有限' },
  axe:      { name: '消防斧',   short: '斧', kind: 'melee', dmg: 30, rate: 0.68, range: 2.2, noise: 4, durMax: 24, weight: 2.4, score: 16, skill: 'melee', desc: '沉重，劈砍极痛' },
  pipe:     { name: '铁管',     short: '管', kind: 'melee', dmg: 21, rate: 0.44, range: 2.0, noise: 3, durMax: 36, weight: 1.6, score: 12, skill: 'melee', desc: '自制裁短铁管：攻速快、耐久高，背刺同样有效' },
  pistol:   { name: '手枪',     short: '枪', kind: 'gun', dmg: 18, rate: 0.3,  noise: 8,  ammo: 'ammo9',   mag: 8,  reload: 1.15, spread: 0.030, pierce: 1, pellets: 1, weight: 1.0, score: 12, skill: 'pistol',  durMax: 100, jamBase: 0.020, range: 12, recoil: 0.10, mods: ['sight', 'extmag', 'stock'], desc: '中距离，弹药常见但伤害一般' },
  silenced: { name: '消音手枪', short: '消', kind: 'gun', dmg: 15, rate: 0.32, noise: 3,  ammo: 'ammo9',   mag: 8,  reload: 1.2,  spread: 0.035, pierce: 1, pellets: 1, weight: 1.1, score: 18, skill: 'pistol',  durMax: 100, jamBase: 0.025, range: 11, recoil: 0.07, mods: ['sight', 'extmag'], desc: '潜行首选：枪声几乎不扩散' },
  revolver: { name: '左轮',     short: '左', kind: 'gun', dmg: 40, rate: 0.55, noise: 11, ammo: 'ammo357',  mag: 6,  reload: 2.1,  spread: 0.020, pierce: 1, pellets: 1, weight: 1.4, score: 20, skill: 'pistol',  durMax: 100, jamBase: 0.012, range: 13, recoil: 0.22, mods: ['sight', 'stock'], desc: '单发伤害高，装弹慢，噪音大' },
  shotgun:  { name: '霰弹枪',   short: '霰', kind: 'gun', dmg: 12, rate: 0.85, noise: 13, ammo: 'ammo12',   mag: 5,  reload: 2.4,  spread: 0.170, pierce: 1, pellets: 6, weight: 3.4, score: 26, skill: 'shotgun', durMax: 100, jamBase: 0.030, range: 7.5, recoil: 0.32, mods: ['sight', 'extmag', 'stock'], desc: '近距离 6 颗弹丸散射，尸群克星' },
  smg:      { name: '冲锋枪',   short: '冲', kind: 'gun', dmg: 9,  rate: 0.085,noise: 9,  ammo: 'ammo9',   mag: 30, reload: 1.9,  spread: 0.075, pierce: 1, pellets: 1, auto: true, weight: 3.0, score: 24, skill: 'pistol',  durMax: 100, jamBase: 0.050, range: 11, recoil: 0.06, mods: ['sight', 'extmag', 'stock', 'suppressor'], desc: '高射速低单发，耗弹极快' },
  rifle:    { name: '栓动步枪', short: '步', kind: 'gun', dmg: 46, rate: 0.55, noise: 15, ammo: 'ammo556',  mag: 5,  reload: 1.8,  spread: 0.015, pierce: 2, pellets: 1, weight: 3.8, score: 30, skill: 'rifle',   durMax: 100, jamBase: 0.020, range: 18, recoil: 0.30, mods: ['sight', 'extmag', 'stock', 'suppressor'], desc: '高伤害、穿透 2 人，噪音半径极大，容易拉尸潮' },
  crossbow: { name: '弩',       short: '弩', kind: 'gun', dmg: 42, rate: 0.5,  noise: 3,  ammo: 'bolt',    mag: 1,  reload: 1.3,  spread: 0.010, pierce: 2, pellets: 1, weight: 2.6, score: 22, skill: 'rifle',   durMax: 100, jamBase: 0.030, range: 15, recoil: 0.06, mods: ['sight'], desc: '安静、穿透 2 人，单发装填' },
  // —— v4 新增 4 把 ——
  machete:  { name: '砍刀',     short: '刀', kind: 'melee', dmg: 22, rate: 0.40, range: 2.0, noise: 3, durMax: 34, weight: 1.3, score: 14, skill: 'melee', knock: 1.1, desc: '轻快锋利：攻速快、耗体力少，砍击带击退' },
  sledge:   { name: '破拆大锤', short: '锤', kind: 'melee', dmg: 46, rate: 0.95, range: 2.3, noise: 5, durMax: 26, weight: 4.2, score: 24, skill: 'melee', knock: 2.1, desc: '一击碎骨：超高伤害与击退，但极耗体力、挥舞很慢' },
  deagle:   { name: '大口径手枪', short: '鹰', kind: 'gun', dmg: 34, rate: 0.36, noise: 11, ammo: 'ammo357', mag: 7, reload: 1.6, spread: 0.026, pierce: 1, pellets: 1, weight: 1.6, score: 26, skill: 'pistol', durMax: 100, jamBase: 0.022, range: 12, recoil: 0.24, mods: ['sight', 'extmag', 'stock'], desc: '半自动大口径手枪：单发高、比左轮射速快（.357 弹）' },
  carbine:  { name: '卡宾枪',   short: '卡', kind: 'gun', dmg: 15, rate: 0.105, noise: 11, ammo: 'ammo556', mag: 24, reload: 2.0, spread: 0.050, pierce: 1, pellets: 1, auto: true, weight: 3.0, score: 34, skill: 'rifle', durMax: 100, jamBase: 0.035, range: 15, recoil: 0.07, mods: ['sight', 'extmag', 'stock', 'suppressor'], desc: '全自动卡宾枪：连续火力压制，耗弹较快' }
};
// 14 个快捷栏位：数字键 1~9 + 0，以及 - = [ ]
const SLOTS = ['bat', 'axe', 'pipe', 'pistol', 'silenced', 'revolver', 'shotgun', 'smg', 'rifle', 'crossbow', 'machete', 'sledge', 'deagle', 'carbine'];
const SLOT_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight'];
const MODS = {
  sight:      { name: '瞄准镜',   parts: 4, craft: 1, desc: '散布 −30%' },
  stock:      { name: '枪托',     parts: 4, craft: 1, desc: '散布 −20%，后坐力 −35%' },
  extmag:     { name: '扩容弹匣', parts: 5, craft: 2, desc: '弹匣容量 +40%' },
  suppressor: { name: '消音器',   parts: 0, need: 'suppkit', craft: 2, desc: '噪音 −55%（需先制作「消音器零件」）' }
};
const MOD_ORDER = ['sight', 'stock', 'extmag', 'suppressor'];

// ============================== 护具表（头部 / 躯干 / 腿部 / 背包） ==============================
const ARMOR_SLOTS = ['head', 'torso', 'legs', 'backpack'];
const SLOT_NAMES = { head: '头部', torso: '躯干', legs: '腿部', backpack: '背包' };
// armor 护甲值 armor: 减伤；bite 防咬值：降低撕咬伤害与感染；durMax 耐久；weight 重量(kg)；cap 背包格数；score 装备评分；fixedAffix 固定词缀
const ARMOR_DEFS = {
  cap:       { name: '棒球帽',       slot: 'head', rarity: '普通', armor: 1, bite: 1, durMax: 16, weight: 0.2, score: 4 },
  hardhat:   { name: '工地安全帽',   slot: 'head', rarity: '普通', armor: 2, bite: 2, durMax: 26, weight: 0.6, score: 8 },
  riot_helm: { name: '防暴头盔',     slot: 'head', rarity: '稀有', armor: 4, bite: 4, durMax: 42, weight: 1.2, score: 18, fixedAffix: 'mil' },
  jacket:    { name: '旧夹克',       slot: 'torso', rarity: '普通', armor: 1, bite: 3, durMax: 18, weight: 0.8, score: 6 },
  leather:   { name: '皮夹克',       slot: 'torso', rarity: '普通', armor: 3, bite: 5, durMax: 30, weight: 1.8, score: 14 },
  scrapplate:{ name: '拼装护甲',     slot: 'torso', rarity: '普通', armor: 3, bite: 4, durMax: 26, weight: 1.2, score: 12, craftOnly: true },
  kevlar:    { name: '凯夫拉背心',   slot: 'torso', rarity: '稀有', armor: 5, bite: 6, durMax: 48, weight: 2.4, score: 24 },
  riot_vest: { name: '防暴背心',     slot: 'torso', rarity: '史诗', armor: 7, bite: 9, durMax: 72, weight: 4.2, score: 36, fixedAffix: 'bite' },
  jeans:     { name: '牛仔裤',       slot: 'legs', rarity: '普通', armor: 1, bite: 2, durMax: 20, weight: 0.7, score: 5 },
  workpants: { name: '护膝工装裤',   slot: 'legs', rarity: '普通', armor: 2, bite: 4, durMax: 28, weight: 1.1, score: 10 },
  riot_legs: { name: '防暴护腿',     slot: 'legs', rarity: '稀有', armor: 4, bite: 5, durMax: 46, weight: 2.0, score: 20 },
  satchel:   { name: '帆布挎包',     slot: 'backpack', rarity: '普通', armor: 0, bite: 0, durMax: 14, weight: 0.4, cap: 12, score: 10, fixedAffix: 'light' },
  schoolbag: { name: '双肩书包',     slot: 'backpack', rarity: '普通', armor: 0, bite: 1, durMax: 20, weight: 0.7, cap: 16, score: 15 },
  hiking:    { name: '登山包',       slot: 'backpack', rarity: '普通', armor: 0, bite: 1, durMax: 28, weight: 1.3, cap: 20, score: 20 },
  milpack:   { name: '军用背包',     slot: 'backpack', rarity: '稀有', armor: 1, bite: 2, durMax: 38, weight: 1.8, cap: 24, score: 28, fixedAffix: 'mil' }
};
const AFFIXES = {
  bite:   { name: '防咬加强', desc: '防咬值 +50%' },
  light:  { name: '轻量',     desc: '重量 −30%' },
  silent: { name: '静音',     desc: '枪声噪音 −15%' },
  mil:    { name: '军规',     desc: '护甲 +1，耐久 +30%' }
};
const RARITY_COL = { '普通': '#c7cfd6', '稀有': '#6fb6ff', '史诗': '#c98cff' };
const ARMOR_POOL = {
  market:     [['cap', 26], ['hardhat', 14], ['jacket', 24], ['jeans', 24], ['satchel', 8], ['schoolbag', 4]],
  hardware:   [['hardhat', 24], ['cap', 10], ['leather', 20], ['jacket', 10], ['workpants', 22], ['jeans', 8], ['hiking', 5], ['schoolbag', 6], ['satchel', 4]],
  police:     [['hardhat', 12], ['riot_helm', 10], ['leather', 16], ['kevlar', 14], ['riot_vest', 6], ['workpants', 12], ['riot_legs', 10], ['hiking', 8], ['milpack', 8], ['schoolbag', 6]],
  hospital:   [['riot_helm', 12], ['kevlar', 22], ['riot_vest', 14], ['riot_legs', 16], ['workpants', 10], ['hiking', 10], ['milpack', 12], ['leather', 8]],
  checkpoint: [['riot_helm', 18], ['riot_vest', 24], ['riot_legs', 20], ['kevlar', 12], ['milpack', 18], ['hiking', 6], ['leather', 4]]
};

// ============================== 属性 / 技能 ==============================
const ATTRS = [
  { id: 'str', name: '力量', desc: '近战伤害 +12%/点，负重上限 +3kg/点，背包 +1 格/点' },
  { id: 'con', name: '体质', desc: '生命上限 +10/点，饱腹消耗 −3%/点，防咬 +2/点' },
  { id: 'per', name: '感知', desc: '暴击 +2.5%/点，搜刮额外发现 +2%/点，尸潮预警更早' },
  { id: 'int', name: '智力', desc: '每级技能点 +10%/点，开锁绿区更宽，制作更省' },
  { id: 'luk', name: '运气', desc: '稀有物资 +2%/点，锁内好物、爆装备词缀概率提升' }
];
const SKILLS = [
  { id: 'melee',    name: '近战熟练', desc: '近战伤害 +12%/级，近战耐久消耗更慢' },
  { id: 'pistol',   name: '手枪熟练', desc: '手枪/左轮/冲锋枪：伤害 +8%/级，散布/故障/装填时间下降' },
  { id: 'rifle',    name: '步枪熟练', desc: '步枪/弩：伤害 +10%/级，散布/故障率下降' },
  { id: 'shotgun',  name: '霰弹枪熟练', desc: '霰弹枪：伤害 +10%/级，散布收拢' },
  { id: 'lockpick', name: '开锁',     desc: '0~10 级：每 2 级可开高 1 级的锁；绿区更宽、指针更慢' },
  { id: 'survival', name: '生存',     desc: '饱腹消耗 −8%/级，搜刮发现 +4%/级，威胁积累 −3%/级' },
  { id: 'craft',    name: '制作/维修', desc: '提升制作成功率、解锁高阶配方与改装、降低维修零件消耗；高区电子元件需要更高制作等级' }
];
const SKILL_COSTS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]; // 升到 Lv1..Lv10 所需技能点

// ============================== 街区（危险等级 1~5） ==============================
const SCENES = {
  safehouse:  { id: 'safehouse', name: '安全屋', short: '安全屋', length: 18, spawnX: 6.4, danger: 0 },
  market:     { id: 'market',     name: '好邻居便利店', short: '便利店', danger: 1, length: 32, spawnX: 3.3, spawnMin: 4, spawnMax: 6,
    weights: { walker: 0.62, runner: 0.38, brute: 0, screamer: 0, special: 0 }, reserve: 0, threatMul: 1.0, mul: 1.0, weather: 'ember', sky: 0,
    desc: '街角便利店：食物、布料、生鲜与少量零件；偶尔有 2 级铁柜。适合起步。', unlockText: '随时可进入' },
  hardware:   { id: 'hardware',   name: '铁砧五金店', short: '五金店', danger: 2, length: 36, spawnX: 3.3, spawnMin: 6, spawnMax: 8,
    weights: { walker: 0.50, runner: 0.28, brute: 0.12, screamer: 0.10, special: 0 }, reserve: 1, threatMul: 1.2, mul: 1.16, weather: 'ash', sky: 1,
    desc: '零件、木板、布料与工具；保险柜(Lv2)里藏着消防斧，角落有工作台，深处有电闸与警铃。', unlockText: '从便利店带物资撤离 · 装备评分 ≥ 36 · 设施总等级 ≥ 6' },
  police:     { id: 'police',     name: '第9分局警察局', short: '警察局', danger: 3, length: 40, spawnX: 3.3, spawnMin: 8, spawnMax: 11,
    weights: { walker: 0.38, runner: 0.30, brute: 0.16, screamer: 0.11, special: 0.05 }, reserve: 2, threatMul: 1.45, mul: 1.34, weather: 'rain', sky: 2,
    desc: '枪械、弹药与电子元件；军械柜(Lv4)与上锁证物柜(Lv3)，警铃一响全街都听得见。', unlockText: '失踪者报案记录 · 装备评分 ≥ 75 · 开锁 ≥ 2 · 工作台 ≥ 2' },
  hospital:   { id: 'hospital',   name: '圣玛丽医院', short: '医院', danger: 4, length: 44, spawnX: 3.4, spawnMin: 11, spawnMax: 14,
    weights: { walker: 0.30, runner: 0.28, brute: 0.19, screamer: 0.14, special: 0.09 }, reserve: 3, threatMul: 1.7, mul: 1.55, weather: 'fog', sky: 3,
    desc: '药品、护具、高级医疗与电子保险柜；尸潮概率高，常有一只特殊感染者盘踞。', unlockText: '隔离区通行证 · 剧情「第9分局的档案」· 装备评分 ≥ 120 · 防咬 ≥ 12 · 厨房 ≥ 2' },
  checkpoint: { id: 'checkpoint', name: '军事检查站', short: '检查站', danger: 5, length: 48, spawnX: 3.4, spawnMin: 14, spawnMax: 18,
    weights: { walker: 0.24, runner: 0.26, brute: 0.24, screamer: 0.14, special: 0.12 }, reserve: 4, threatMul: 2.0, mul: 1.8, weather: 'storm', sky: 4,
    desc: '重兵把守：军械柜(Lv4)与指挥所电子保险柜(Lv5)。开启指挥所保险柜即通关。', unlockText: '军用频段密钥 · 剧情「隔离区的留言」· 装备评分 ≥ 175 · 开锁 ≥ 6 · 防咬 ≥ 18 · 防御工事 ≥ 3' }
};
const DISTRICT_IDS = ['market', 'hardware', 'police', 'hospital', 'checkpoint'];

// 丧尸基础数值（实际数值按街区危险等级缩放）
// 丧尸基础数值（实际数值按街区危险等级缩放）。armor = 护甲减伤比例；hear = 听觉系数；boss = 特殊感染者（Boss 级）
const ZOMBIES = {
  walker:   { name: '步行丧尸', hp: 56, spd: 1.55, dmg: 10, windup: 0.55, range: 1.2,  awareness: 6.5, hear: 1.25, armor: 0,    xp: 12, radius: 0.30, h: 1.70, col: '#3d4a41', col2: '#2c3730', head: '#586a5d', eye: '#d6ff7a' },
  runner:   { name: '奔跑丧尸', hp: 38, spd: 2.9,  dmg: 8,  windup: 0.38, range: 1.15, awareness: 7.5, hear: 1.40, armor: 0,    xp: 16, radius: 0.28, h: 1.62, col: '#5a4038', col2: '#3e2c26', head: '#8a5e50', eye: '#ffb056' },
  brute:    { name: '厚皮丧尸', hp: 150, spd: 1.12, dmg: 21, windup: 0.85, range: 1.5, awareness: 5.5, hear: 1.10, armor: 0.38, xp: 34, radius: 0.42, h: 2.10, col: '#2f383d', col2: '#20272b', head: '#4c5a60', eye: '#ff6a4a' },
  screamer: { name: '嘶吼丧尸', hp: 62, spd: 1.95, dmg: 7,  windup: 0.45, range: 1.15, awareness: 9.5, hear: 1.50, armor: 0,    xp: 28, radius: 0.32, h: 1.78, col: '#4a3e56', col2: '#322a3c', head: '#7a6a8c', eye: '#ff5ad0', screamR: 16, screamCd: 7 },
  special:  { name: '特殊感染者·撕裂者', hp: 420, spd: 1.9, dmg: 28, windup: 0.7, range: 1.7, awareness: 11, hear: 1.55, armor: 0.24, xp: 150, radius: 0.50, h: 2.35, col: '#3c2f36', col2: '#261d22', head: '#5a4148', eye: '#ff2a2a', boss: true }
};
const ZOMBIE_NAME = { walker: '步行丧尸', runner: '奔跑丧尸', brute: '厚皮丧尸', screamer: '嘶吼丧尸', special: '特殊感染者' };
// 街区掉落遗物映射
const RELIC_BY_DIST = { market: 'relic_badge', hardware: 'relic_badge', police: 'relic_note', hospital: 'relic_note', checkpoint: 'relic_ring' };

// 锁具等级名称
const LOCK_NAMES = ['', '普通门锁', '铁皮柜', '卷帘门', '军械柜', '电子保险柜'];

// 容器类型默认名
const KIND_NAME = { shelf: '货架', cooler: '冷柜', counter: '收银台', toolbox: '工具箱', safe: '保险柜', desk: '办公桌', locker: '储物柜', ammo: '弹药箱', medcab: '医疗柜', armory: '军械柜', shutter: '卷帘门', vault: '电子保险柜' };

// 各街区资源点（位置：米；lock 锁具等级；value 高价值容器；special 剧情/保底容器）
const NODES = {
  market: [
    { id: 'm-shelf-1', kind: 'shelf', x: 7.2 }, { id: 'm-shelf-2', kind: 'shelf', x: 12.5 }, { id: 'm-cooler-1', kind: 'cooler', x: 14.9 },
    { id: 'm-shelf-3', kind: 'shelf', x: 17.2 }, { id: 'm-shelf-4', kind: 'shelf', x: 22.5 }, { id: 'm-cooler-2', kind: 'cooler', x: 24.9 },
    { id: 'm-counter-1', kind: 'counter', x: 27.4, value: true }, { id: 'm-storage-1', kind: 'locker', name: '储物铁柜', x: 30.2, lock: 2, value: true }
  ],
  hardware: [
    { id: 'h-shelf-1', kind: 'shelf', x: 7.0 }, { id: 'h-tool-1', kind: 'toolbox', x: 10.6 }, { id: 'h-shelf-2', kind: 'shelf', x: 13.4 },
    { id: 'h-shelf-3', kind: 'shelf', x: 18.6 }, { id: 'h-tool-2', kind: 'toolbox', x: 23.6 }, { id: 'h-shelf-4', kind: 'shelf', x: 29.2 },
    { id: 'h-safe-1', kind: 'safe', x: 26.8, lock: 2, special: 'safe', value: true }, { id: 'h-shelf-5', kind: 'shelf', x: 31.6 },
    { id: 'h-cab-1', kind: 'locker', name: '铁皮柜', x: 34.4, lock: 2, value: true }
  ],
  police: [
    { id: 'p-desk-1', kind: 'desk', x: 6.5 }, { id: 'p-locker-1', kind: 'locker', x: 10.0 }, { id: 'p-desk-2', kind: 'desk', x: 13.6 },
    { id: 'p-ammo-1', kind: 'ammo', x: 15.4, special: 'rifle' }, { id: 'p-cab-1', kind: 'locker', name: '证物铁柜', x: 19.0, lock: 3, value: true },
    { id: 'p-med-1', kind: 'medcab', x: 21.6 }, { id: 'p-locker-2', kind: 'locker', x: 24.5 }, { id: 'p-ammo-2', kind: 'ammo', x: 26.4 },
    { id: 'p-ammo-3', kind: 'ammo', x: 31.4 }, { id: 'p-locker-3', kind: 'locker', name: '上锁的证物柜', x: 33.8, lock: 3, value: true },
    { id: 'p-armory', kind: 'armory', name: '军械柜', x: 37.5, lock: 4, special: 'armory', value: true }
  ],
  hospital: [
    { id: 'h-desk-1', kind: 'desk', name: '护士站', x: 6.4 }, { id: 'h-cab-1', kind: 'medcab', x: 9.3 }, { id: 'h-desk-2', kind: 'desk', x: 12.6 },
    { id: 'h-cab-2', kind: 'medcab', x: 15.2 }, { id: 'h-shelf-1', kind: 'shelf', name: '物资架', x: 19.8 }, { id: 'h-locker-1', kind: 'locker', name: '员工铁柜', x: 22.9, lock: 3, value: true },
    { id: 'h-cab-3', kind: 'medcab', x: 26.8 }, { id: 'h-pharm', kind: 'shutter', name: '药房卷帘门', x: 30.4, lock: 3, special: 'pharmacy', value: true },
    { id: 'h-cab-4', kind: 'medcab', x: 36.0 }, { id: 'h-vault', kind: 'vault', name: '药品保险库', x: 41.4, lock: 4, special: 'vault', value: true }
  ],
  checkpoint: [
    { id: 'c-crate-1', kind: 'ammo', name: '军用补给箱', x: 7.4 }, { id: 'c-crate-2', kind: 'ammo', name: '军用补给箱', x: 12.6 },
    { id: 'c-desk-1', kind: 'desk', name: '值班桌', x: 17.4 }, { id: 'c-cab-1', kind: 'locker', name: '武器铁柜', x: 20.6, lock: 4, value: true },
    { id: 'c-crate-3', kind: 'ammo', name: '军用补给箱', x: 25.2 }, { id: 'c-locker-1', kind: 'locker', x: 28.4 },
    { id: 'c-crate-4', kind: 'ammo', name: '军用补给箱', x: 32.2 }, { id: 'c-cab-2', kind: 'locker', name: '武器铁柜', x: 35.8, lock: 4, value: true },
    { id: 'c-armory', kind: 'armory', name: '军械柜', x: 39.4, lock: 4, special: 'carmory', value: true },
    { id: 'c-final', kind: 'vault', name: '指挥所电子保险柜', x: 45.6, lock: 5, special: 'final', value: true }
  ]
};

// 街区互动设施（爆炸桶 / 路障点 / 电闸 / 警铃 / 售货机 / 车辆 / 工作台）
const FIXTURES = {
  market:     { barrels: [19.4, 24.0], barricades: [10.8, 21.0], breaker: [], alarms: [], vending: [29.0], cars: [5.4], workbench: [] },
  hardware:   { barrels: [11.9, 25.2], barricades: [9.2, 21.6], breaker: [5.2], alarms: [29.9], vending: [], cars: [35.5], workbench: [16.0] },
  police:     { barrels: [12.2, 28.9], barricades: [8.2, 23.2], breaker: [5.2], alarms: [20.4, 35.6], vending: [30.0], cars: [38.8], workbench: [] },
  hospital:   { barrels: [11.4, 24.2, 37.6], barricades: [7.6, 20.8, 32.8], breaker: [5.0], alarms: [17.8, 34.2], vending: [25.9], cars: [43.2], workbench: [38.9] },
  checkpoint: { barrels: [10.6, 22.0, 33.4, 42.6], barricades: [8.6, 18.8, 30.4, 37.0], breaker: [5.0], alarms: [14.6, 26.8, 41.2], vending: [29.6], cars: [47.0], workbench: [43.6] }
};

// 掉落表：k = 物品 id / 武器 id / 'armor'(随机护具)；lockTier>0 表示开锁容器专用表（更高价值）
const LOOT = {
  market: [ { k: 'food', w: 22, min: 1, max: 2 }, { k: 'rawfood', w: 16, min: 1, max: 2 }, { k: 'dirtywater', w: 14, min: 1, max: 2 }, { k: 'bandage', w: 8, min: 1, max: 1 }, { k: 'cloth', w: 13, min: 1, max: 2 },
    { k: 'medkit', w: 7, min: 1, max: 1 }, { k: 'ammo9', w: 13, min: 2, max: 5 }, { k: 'parts', w: 11, min: 1, max: 2 }, { k: 'wood', w: 8, min: 1, max: 2 }, { k: 'book', w: 6, min: 1, max: 1 },
    { k: 'anti', w: 4, min: 1, max: 1 }, { k: 'armor', w: 6 }, { k: 'pick', w: 4, min: 1, max: 1 }, { k: 'painkiller', w: 4, min: 1, max: 1 } ],
  hardware: [ { k: 'parts', w: 30, min: 1, max: 3 }, { k: 'wood', w: 14, min: 2, max: 3 }, { k: 'cloth', w: 10, min: 1, max: 2 }, { k: 'chip', w: 3, min: 1, max: 1 }, { k: 'ammo9', w: 9, min: 2, max: 5 },
    { k: 'ammo12', w: 5, min: 1, max: 3 }, { k: 'rawfood', w: 5, min: 1, max: 1 }, { k: 'dirtywater', w: 5, min: 1, max: 1 }, { k: 'bandage', w: 5, min: 1, max: 1 }, { k: 'book', w: 6, min: 1, max: 1 },
    { k: 'food', w: 5, min: 1, max: 1 }, { k: 'bat', w: 6 }, { k: 'armor', w: 9 }, { k: 'crowbar', w: 5, min: 1, max: 1 }, { k: 'pick', w: 4, min: 1, max: 1 }, { k: 'cutter', w: 3, min: 1, max: 1 } ],
  police: [ { k: 'ammo9', w: 15, min: 2, max: 6 }, { k: 'ammo357', w: 9, min: 2, max: 6 }, { k: 'ammo12', w: 9, min: 2, max: 4 }, { k: 'ammo556', w: 10, min: 1, max: 4 }, { k: 'parts', w: 8, min: 1, max: 2 },
    { k: 'chip', w: 9, min: 1, max: 2 }, { k: 'cloth', w: 7, min: 1, max: 2 }, { k: 'bandage', w: 7, min: 1, max: 1 }, { k: 'painkiller', w: 7, min: 1, max: 1 }, { k: 'disinf', w: 6, min: 1, max: 1 },
    { k: 'medkit', w: 8, min: 1, max: 1 }, { k: 'book', w: 6, min: 1, max: 1 }, { k: 'revolver', w: 5 }, { k: 'smg', w: 5 }, { k: 'armor', w: 12 }, { k: 'cutter', w: 4, min: 1, max: 1 }, { k: 'decoder', w: 2, min: 1, max: 1 } ],
  hospital: [ { k: 'medkit', w: 15, min: 1, max: 2 }, { k: 'anti', w: 13, min: 1, max: 2 }, { k: 'disinf', w: 12, min: 1, max: 2 }, { k: 'painkiller', w: 12, min: 1, max: 2 }, { k: 'bandage', w: 11, min: 1, max: 2 },
    { k: 'cooked', w: 6, min: 1, max: 1 }, { k: 'cleanwater', w: 6, min: 1, max: 1 }, { k: 'parts', w: 8, min: 1, max: 2 }, { k: 'chip', w: 9, min: 1, max: 2 }, { k: 'cloth', w: 8, min: 1, max: 2 }, { k: 'book', w: 7, min: 1, max: 1 },
    { k: 'ammo9', w: 7, min: 2, max: 6 }, { k: 'ammo12', w: 5, min: 2, max: 4 }, { k: 'ammo556', w: 5, min: 1, max: 4 }, { k: 'bolt', w: 5, min: 2, max: 5 }, { k: 'silenced', w: 5 }, { k: 'smg', w: 4 }, { k: 'rifle', w: 4 }, { k: 'armor', w: 15 }, { k: 'decoder', w: 4, min: 1, max: 1 } ],
  checkpoint: [ { k: 'ammo556', w: 13, min: 2, max: 5 }, { k: 'ammo12', w: 11, min: 2, max: 5 }, { k: 'ammo357', w: 8, min: 2, max: 6 }, { k: 'ammo9', w: 12, min: 4, max: 10 }, { k: 'parts', w: 10, min: 1, max: 3 }, { k: 'chip', w: 13, min: 1, max: 2 },
    { k: 'cloth', w: 6, min: 1, max: 2 }, { k: 'cooked', w: 5, min: 1, max: 1 }, { k: 'cleanwater', w: 5, min: 1, max: 1 }, { k: 'medkit', w: 8, min: 1, max: 1 }, { k: 'painkiller', w: 6, min: 1, max: 1 }, { k: 'disinf', w: 6, min: 1, max: 1 },
    { k: 'armor', w: 16 }, { k: 'rifle', w: 6 }, { k: 'smg', w: 6 }, { k: 'shotgun', w: 6 }, { k: 'crossbow', w: 5 }, { k: 'revolver', w: 5 }, { k: 'decoder', w: 4, min: 1, max: 1 }, { k: 'book', w: 5, min: 1, max: 1 } ]
};
// 上锁容器专用掉落（更高价值）
const LOOT_LOCKED = {
  market: [ { k: 'food', w: 16, min: 1, max: 2 }, { k: 'bandage', w: 12, min: 1, max: 1 }, { k: 'cloth', w: 14, min: 1, max: 2 }, { k: 'ammo9', w: 16, min: 3, max: 6 }, { k: 'parts', w: 16, min: 2, max: 3 }, { k: 'medkit', w: 10, min: 1, max: 1 }, { k: 'book', w: 8, min: 1, max: 1 }, { k: 'armor', w: 14 } ],
  hardware: [ { k: 'parts', w: 28, min: 2, max: 4 }, { k: 'wood', w: 12, min: 2, max: 3 }, { k: 'cloth', w: 13, min: 1, max: 2 }, { k: 'chip', w: 8, min: 1, max: 1 }, { k: 'ammo12', w: 10, min: 2, max: 4 }, { k: 'book', w: 10, min: 1, max: 1 }, { k: 'armor', w: 14 }, { k: 'cutter', w: 7, min: 1, max: 1 }, { k: 'smg', w: 4 }, { k: 'revolver', w: 4 } ],
  police: [ { k: 'ammo9', w: 12, min: 3, max: 8 }, { k: 'ammo357', w: 10, min: 3, max: 8 }, { k: 'ammo12', w: 10, min: 2, max: 5 }, { k: 'ammo556', w: 10, min: 2, max: 5 }, { k: 'chip', w: 11, min: 1, max: 2 }, { k: 'painkiller', w: 8, min: 1, max: 1 }, { k: 'cloth', w: 8, min: 1, max: 2 }, { k: 'armor', w: 20 }, { k: 'smg', w: 7 }, { k: 'revolver', w: 6 }, { k: 'shotgun', w: 5 }, { k: 'decoder', w: 7, min: 1, max: 1 } ],
  hospital: [ { k: 'medkit', w: 14, min: 1, max: 2 }, { k: 'anti', w: 12, min: 1, max: 2 }, { k: 'disinf', w: 10, min: 1, max: 2 }, { k: 'painkiller', w: 10, min: 1, max: 2 }, { k: 'chip', w: 12, min: 1, max: 2 }, { k: 'cloth', w: 8, min: 2, max: 3 }, { k: 'armor', w: 22 }, { k: 'ammo556', w: 8, min: 2, max: 5 }, { k: 'rifle', w: 7 }, { k: 'silenced', w: 7 }, { k: 'decoder', w: 7, min: 1, max: 1 }, { k: 'book', w: 8, min: 1, max: 1 } ],
  checkpoint: [ { k: 'armor', w: 22 }, { k: 'chip', w: 14, min: 2, max: 3 }, { k: 'ammo556', w: 12, min: 3, max: 6 }, { k: 'ammo12', w: 10, min: 3, max: 6 }, { k: 'rifle', w: 9 }, { k: 'shotgun', w: 9 }, { k: 'smg', w: 7 }, { k: 'crossbow', w: 7 }, { k: 'parts', w: 10, min: 2, max: 4 }, { k: 'medkit', w: 8, min: 1, max: 1 }, { k: 'painkiller', w: 6, min: 1, max: 1 } ]
};

// ============================== 安全屋设施（5 个，每个 Lv1~5） ==============================
const FAC_MAX = 5;
const FAC_KEYS = ['bed', 'storage', 'workbench', 'kitchen', 'defense'];
const FAC_DEFS = {
  bed:       { name: '床铺',     icon: '床', desc: '提高睡眠恢复效率，降低休息度消耗', col: '#5a8fe0' },
  storage:   { name: '储物箱',   icon: '箱', desc: '提高仓库容量（16 格起，每级增加），支持分类存放', col: '#c8a050' },
  workbench: { name: '工作台',   icon: '台', desc: '解锁制作与维修；等级决定可制作层级、维修上限与成功率', col: '#d08040' },
  kitchen:   { name: '净水厨房', icon: '厨', desc: '把生食/脏水加工成安全食物，并提高熟食/净水的饱腹恢复', col: '#60b080' },
  defense:   { name: '防御工事', icon: '垒', desc: '提高夜袭防御值与尸潮奖励，降低威胁积累与夜袭物资损失', col: '#b05a4a' }
};
// FAC_COST[key][当前等级] = 升到下一级的材料（索引 1..4 有效）；FAC_REQ[key][当前等级] = 技能门槛
const FAC_COST = {
  bed:       [null, { cloth: 3, wood: 2 },               { cloth: 5, parts: 3 },                { cloth: 8, parts: 6, chip: 1 },          { cloth: 12, parts: 10, chip: 2 } ],
  storage:   [null, { wood: 4, parts: 2 },               { wood: 6, parts: 5, cloth: 2 },       { wood: 10, parts: 8, cloth: 4 },         { parts: 12, cloth: 6, chip: 2 } ],
  workbench: [null, { parts: 6, wood: 2 },               { parts: 10, cloth: 3 },               { parts: 14, chip: 2, cloth: 4 },         { parts: 18, chip: 4 } ],
  kitchen:   [null, { parts: 4, wood: 3 },               { parts: 8, cloth: 3 },                { parts: 12, chip: 2 },                   { parts: 16, chip: 3, cloth: 6 } ],
  defense:   [null, { wood: 5, parts: 3 },               { wood: 8, parts: 6, cloth: 2 },       { wood: 12, parts: 10, chip: 1 },         { wood: 16, parts: 14, chip: 3 } ]
};
const FAC_REQ = {
  bed:       [null, null,                    { survival: 2 }, { survival: 3 }, { survival: 5 } ],
  storage:   [null, null,                    null,            { craft: 2 },    { craft: 3 } ],
  workbench: [null, { craft: 1 },            { craft: 2 },    { craft: 3 },    { craft: 4 } ],
  kitchen:   [null, null,                    { survival: 2 }, { survival: 3 }, { survival: 4 } ],
  defense:   [null, null,                    { craft: 2 },    { craft: 3 },    { craft: 4 } ]
};
const STASH_CAP = [16, 28, 40, 56, 72];      // 储物箱 Lv1~5 容量
const REPAIR_CAP = [0.55, 0.70, 0.85, 1.0, 1.0]; // 工作台 Lv1~5 单次维修可恢复的耐久上限比例

// 工作台制作配方（cat: ammo 弹药 / med 医疗 / tool 工具 / gear 装备；wb 工作台等级；craft 制作技能门槛）
const RECIPES = [
  { id: 'ammo9',    cat: 'ammo', name: '9mm 弹药 ×6',        out: 'ammo9',    cnt: 6,  cost: { parts: 3 }, wb: 1, craft: 0, desc: '手枪 / 消音手枪 / 冲锋枪通用' },
  { id: 'ammo357',  cat: 'ammo', name: '.357 弹 ×4',         out: 'ammo357',  cnt: 4,  cost: { parts: 3 }, wb: 1, craft: 0, desc: '左轮专用' },
  { id: 'ammo12',   cat: 'ammo', name: '12号霰弹 ×3',        out: 'ammo12',   cnt: 3,  cost: { parts: 3 }, wb: 1, craft: 0, desc: '霰弹枪专用' },
  { id: 'ammo556',  cat: 'ammo', name: '步枪弹 ×3',          out: 'ammo556',  cnt: 3,  cost: { parts: 4 }, wb: 1, craft: 0, desc: '栓动步枪专用' },
  { id: 'bolt',     cat: 'ammo', name: '弩箭 ×4',            out: 'bolt',     cnt: 4,  cost: { parts: 2 }, wb: 1, craft: 0, desc: '弩专用' },
  { id: 'ammo_box', cat: 'ammo', name: '弹药盒 · 9mm ×14',   out: 'ammo9',    cnt: 14, cost: { parts: 4, wood: 1 }, wb: 2, craft: 1, desc: '整盒装弹药，比散装更划算' },
  { id: 'bandage',  cat: 'med',  name: '绷带 ×2',            out: 'bandage',  cnt: 2,  cost: { cloth: 2 }, wb: 1, craft: 0, desc: '止血、回复少量生命' },
  { id: 'disinf',   cat: 'med',  name: '消毒剂 ×1',          out: 'disinf',   cnt: 1,  cost: { cleanwater: 1, cloth: 1 }, wb: 1, craft: 0, desc: '降低感染值（需要净水）' },
  { id: 'medkit',   cat: 'med',  name: '急救包 ×1',          out: 'medkit',   cnt: 1,  cost: { parts: 2, food: 1, cloth: 1 }, wb: 2, craft: 1, desc: '大量回血、降感染、止血' },
  { id: 'wood',     cat: 'tool', name: '路障木板 ×2',        out: 'wood',     cnt: 2,  cost: { parts: 2 }, wb: 1, craft: 0, desc: '堵路障、厨房燃料、设施升级都要用' },
  { id: 'pick',     cat: 'tool', name: '开锁工具 · 发卡',    out: 'pick',     cnt: 1,  cost: { parts: 2 }, wb: 1, craft: 0, desc: '基础开锁工具' },
  { id: 'crowbar',  cat: 'tool', name: '开锁工具 · 撬棍',    out: 'crowbar',  cnt: 1,  cost: { parts: 8, wood: 1 }, wb: 2, craft: 1, desc: '1~2 级锁 +1，但开锁噪音大' },
  { id: 'cutter',   cat: 'tool', name: '开锁工具 · 断线钳',  out: 'cutter',   cnt: 1,  cost: { parts: 6, wood: 1 }, wb: 3, craft: 2, desc: '2~4 级锁 +1~2' },
  { id: 'decoder',  cat: 'tool', name: '开锁工具 · 电子解码器', out: 'decoder', cnt: 1, cost: { chip: 2, parts: 4 }, wb: 4, craft: 3, desc: '4~5 级电子锁 +2，需要高区电子元件' },
  { id: 'scrap_armor', cat: 'gear', name: '简易护具 · 拼装护甲', out: 'armor:scrapplate', cnt: 1, cost: { cloth: 4, parts: 2 }, wb: 2, craft: 1, desc: '躯干护具：护甲 3 / 防咬 4 / 耐久 26' },
  { id: 'pipe',     cat: 'gear', name: '近战武器 · 铁管',    out: 'weapon:pipe', cnt: 1, cost: { parts: 6, cloth: 1 }, wb: 2, craft: 1, desc: '攻速 0.44s 的近战武器（快捷栏第 3 格）' },
  { id: 'suppkit',  cat: 'gear', name: '消音器零件 ×1',      out: 'suppkit',  cnt: 1,  cost: { parts: 5, cloth: 2, chip: 1 }, wb: 3, craft: 2, desc: '安装消音器（冲锋枪 / 步枪）所需' },
  { id: 'pack_ext', cat: 'gear', name: '背包扩容（+4 格）', out: 'PACK_EXT', cnt: 1, cost: { cloth: 4, parts: 4 }, wb: 3, craft: 2, desc: '给现有背包加装侧袋，永久 +4 格（最多扩容 3 次）', maxCount: 3 }
];
// 净水/厨房加工配方（消耗 1 木板作燃料）
const KITCHEN_RECIPES = [
  { id: 'k_cooked', name: '熟食 ×N', out: 'cooked', in: { rawfood: 2 }, fuel: { wood: 1 }, desc: '2 生食 + 1 木板 → 熟食（饱腹 +52，厨房等级越高产出越多、恢复越多）' },
  { id: 'k_water',  name: '净水 ×N', out: 'cleanwater', in: { dirtywater: 2 }, fuel: { wood: 1 }, desc: '2 脏水 + 1 木板 → 净水（饱腹 +34、感染 −4）' }
];

// ============================== 任务板（每次刷新 3 个） ==============================
// push = 与真实系统挂钩的计数器键：collect:物品id / lock（按锁等级）/ clear:街区id / horde / collect:遗物id
const QUEST_PUSH_FREE = 0;
function questTemplatesByDanger() { return QUEST_POOL; }
const QUEST_POOL = [
  { type: 'collect', item: 'cloth',   min: 4, max: 8,  minDanger: 1, xp: 46, items: [['parts', 2]],               text: (n) => `搜刮指定物资：带回归安全屋 布料 ×${n}（搜刮 / 开锁 / 任务奖励均可，领取时扣除）` },
  { type: 'collect', item: 'rawfood', min: 3, max: 6,  minDanger: 1, xp: 40, items: [['wood', 2]],                text: (n) => `搜刮指定物资：带回 生食 ×${n}（厨房可加工）` },
  { type: 'collect', item: 'parts',   min: 5, max: 10, minDanger: 2, xp: 50, items: [['cloth', 3]],               text: (n) => `搜刮指定物资：带回 零件 ×${n}` },
  { type: 'collect', item: 'chip',    min: 1, max: 3,  minDanger: 3, xp: 70, items: [['bandage', 2], ['medkit', 1]], text: (n) => `搜刮指定物资：带回 电子元件 ×${n}（警察局及以上）` },
  { type: 'collect', item: 'bandage', min: 2, max: 4,  minDanger: 1, xp: 44, items: [['cloth', 2]],               text: (n) => `搜刮指定物资：带回 绷带 ×${n}` },
  { type: 'lock',    lockLv: 2, need: 1, minDanger: 1, xp: 52, items: [['ammo9', 8]],   text: (n, lv) => `开锁：成功打开 ${n} 个 ${lv} 级及以上的锁` },
  { type: 'lock',    lockLv: 3, need: 2, minDanger: 2, xp: 72, items: [['book', 1]],    text: (n, lv) => `开锁：成功打开 ${n} 个 ${lv} 级及以上的锁` },
  { type: 'lock',    lockLv: 4, need: 1, minDanger: 3, xp: 88, items: [['chip', 2]],    text: (n, lv) => `开锁：成功打开 ${n} 个 ${lv} 级及以上的锁` },
  { type: 'clear',   district: 'market',   min: 4, max: 6,  minDanger: 1, xp: 48, items: [['food', 2]],            text: (n, lv, d) => `清理尸群：在「${d}」击杀 ${n} 只丧尸` },
  { type: 'clear',   district: 'hardware', min: 5, max: 8,  minDanger: 1, xp: 60, items: [['parts', 3]],           text: (n, lv, d) => `清理尸群：在「${d}」击杀 ${n} 只丧尸` },
  { type: 'clear',   district: 'police',   min: 6, max: 10, minDanger: 2, xp: 80, items: [['ammo9', 12]],          text: (n, lv, d) => `清理尸群：在「${d}」击杀 ${n} 只丧尸` },
  { type: 'clear',   district: 'hospital', min: 8, max: 12, minDanger: 3, xp: 100, items: [['medkit', 2]],         text: (n, lv, d) => `清理尸群：在「${d}」击杀 ${n} 只丧尸` },
  { type: 'horde',   need: 1, minDanger: 1, xp: 80, items: [['medkit', 1], ['ammo9', 10]], text: (n) => `存活一次尸潮：清场或熬过 ${n} 次尸潮` },
  { type: 'relic',   district: 'market',   item: 'relic_note',  need: 1, minDanger: 1, xp: 90,  items: [['book', 1]], key: 'clue_note',  text: (n, lv, d) => `带回某人遗物：「日记残页」——在警察局 / 医院的 ★高价值容器或特殊感染者身上` },
  { type: 'relic',   district: 'checkpoint', item: 'relic_ring', need: 1, minDanger: 4, xp: 120, items: [['medkit', 1]], text: (n, lv, d) => `带回某人遗物：「婚戒」——在军事检查站的 ★高价值容器或特殊感染者身上` },
  { type: 'radio',   need: 1, minDanger: 1, xp: 66, items: [['book', 1]], cost: { parts: 4, chip: 1 }, text: () => `修复无线电：消耗 零件×4 + 电子元件×1，修复后可收听加密频道并解锁剧情` }
];
// 剧情（无线电 / 剧情线索，5 段）
const STORIES = [
  { id: 'st1', title: '余烬未熄', speaker: '林夏 · 留言', freq: '88.6 MHz', lines: ['“……如果你听到这条留言，说明我还没回来。”', '“我去街角便利店拿退烧药了。要是我没赶回来，你就去铁砧五金店，找老张留下的东西。”', '“别来找我。好好活着。”'], unlock: 'start' },
  { id: 'st2', title: '老张的录音', speaker: '老张 · 录音带', freq: '91.2 MHz', lines: ['“我是老张。林夏那丫头来过，抱走了消防斧。”', '“她说第9分局档案室里锁着她的报案记录——警察把隔离名单都塞进了军械柜。”', '“想去警察局？先把斧头带回来，把身板练结实。”'], unlock: 'police', gives: [['clue_p', 1]], xp: 25 },
  { id: 'st3', title: '第9分局的档案', speaker: '档案室 · 录音', freq: '91.2 MHz', lines: ['“编号 0714，林夏，密切接触者，转送圣玛丽医院隔离区。”', '“军械柜里的隔离区通行证还能用。医院那边……尸潮闹得比这儿凶多了。”'], unlock: 'armory', xp: 30 },
  { id: 'st4', title: '隔离区的留言', speaker: '林夏 · 字条', freq: '87.9 MHz', lines: ['“他们说要把我们送去军事检查站。我把军用频段的密钥藏在了药品保险库。”', '“检查站的指挥所里有台加密电台——如果能接通它，也许就能找到我。”', '“我的婚戒……留在了检查站。别为我冒险。”'], unlock: 'vault', xp: 35 },
  { id: 'st5', title: '最后的广播', speaker: '城外车队 · 87.9 MHz', freq: '87.9 MHz', lines: ['“……联合城还有活人？这里是城外幸存者车队！”', '“我们会在东桥接应。还有——一个叫林夏的女人就在我们车上，她一直守着这台电台呼你。”', '“活着走出来。这是命令，也是请求。”'], unlock: 'final', xp: 60 }
];
// ============================== v4 数据表 ==============================
// 武器品质（等级 1~5）与随机词缀：武器实例 { owned, dur, mag, mods, jammed, lv, affix }
const QUAL = ['', '普通', '精良', '稀有', '史诗', '传说'];
const QUAL_COL = { 1: '#c7cfd6', 2: '#7fd8a0', 3: '#6fb6ff', 4: '#c98cff', 5: '#ffb24a' };
const WEAPON_AFFIXES = {
  sharp:  { name: '锋利', desc: '伤害 +12%' },
  rapid:  { name: '轻快', desc: '挥舞/射击间隔 −12% · 耗体力 −20%' },
  quiet:  { name: '低调', desc: '噪音 −18%' },
  steady: { name: '稳定', desc: '散布 −18%' },
  tough:  { name: '坚固', desc: '耐久上限 +25%' }
};
const WEAPON_AFFIX_KEYS = ['sharp', 'rapid', 'quiet', 'steady', 'tough'];

// 三档难度：只改倍率/概率，不改核心系统
const DIFFS = {
  easy:   { id: 'easy',   name: '生存', col: '#7fd8a0', desc: '丧尸伤害 ×0.7 · 丧尸血量 ×0.95 · 收益（资源/经验）×0.9 · 饱腹消耗 ×0.85 · 威胁积累 ×0.85 · 尸潮 −1 波 · 死亡丢 1/4 随身物资', zDmg: 0.7, zHp: 0.95, loot: 0.9, hunger: 0.85, hordeTh: 112, waveAdd: -1, deathLoss: 0.25, threat: 0.85, xp: 0.9 },
  normal: { id: 'normal', name: '标准', col: '#ffd66a', desc: '丧尸伤害 ×1.0 · 丧尸血量 ×1.0 · 收益 ×1.0 · 饱腹消耗 ×1.0 · 威胁 ×1.0 · 尸潮按公式 · 死亡丢一半随身物资', zDmg: 1.0, zHp: 1.0, loot: 1.0, hunger: 1.0, hordeTh: 100, waveAdd: 0, deathLoss: 0.5, threat: 1.0, xp: 1.0 },
  hard:   { id: 'hard',   name: '硬核', col: '#ff7a6a', desc: '丧尸伤害 ×1.4 · 丧尸血量 ×1.35 · 收益（资源 ×1.2 / 经验 ×1.35）· 掉落品级更高 · 饱腹消耗 ×1.2 · 威胁 ×1.25 · 尸潮 +1 波 · 死亡丢 3/4 随身物资', zDmg: 1.4, zHp: 1.35, loot: 1.2, hunger: 1.2, hordeTh: 88, waveAdd: 1, deathLoss: 0.75, threat: 1.25, xp: 1.35 }
};
const DIFF_ORDER = ['easy', 'normal', 'hard'];

// 数值表：1~5 危险等级（面板「数值表」页展示；改这里请同步 SCENES / ZOMBIES 的缩放公式）
const BALANCE_TABLE = [
  { d: 1, name: '街角便利店', hp: '×1.00（步行 56 / 奔跑 38 / 厚皮 150 / 嘶吼 62）', dmg: '×1.00（10）',  lock: 'Lv.1–2', res: '食物/布料/零件/废铁，基础近战', horde: '1–2 波', gate: '初始开放（Lv.1）' },
  { d: 2, name: '铁砧五金店', hp: '×1.15', dmg: '×1.10', lock: 'Lv.2–3', res: '零件/木板/废铁/胶带/火药，砍刀', horde: '1–2 波', gate: '初始开放（Lv.1）' },
  { d: 3, name: '第9分局',   hp: '×1.30', dmg: '×1.20', lock: 'Lv.3–4', res: '电子元件/火药/废铁、左轮/冲锋枪/大口径手枪', horde: '2–3 波', gate: '幸存者等级 ≥ Lv.2' },
  { d: 4, name: '圣玛丽医院', hp: '×1.45', dmg: '×1.30', lock: 'Lv.4–5', res: '医疗品/图纸(凯夫拉)/卡宾枪，必刷精英', horde: '2–3 波', gate: '幸存者等级 ≥ Lv.4' },
  { d: 5, name: '军事检查站', hp: '×1.60', dmg: '×1.40', lock: 'Lv.5 电子锁', res: '防暴图纸/废铁/火药/卡宾枪/大锤，Boss 必刷', horde: '3–4 波', gate: '幸存者等级 ≥ Lv.6' }
];
const DANGER_COL = { 1: '#7fd8a0', 2: '#e8d24a', 3: '#ffb04a', 4: '#ff7a4a', 5: '#ff4a5a' };

// 商人与 NPC（老陈 · 流动商人，驻扎在安全屋窗边）
const REP_TIERS = [{ min: 0, name: '陌生人' }, { min: 20, name: '相识' }, { min: 50, name: '熟客' }, { min: 90, name: '信赖' }, { min: 140, name: '过命交情' }];
const NPC = { name: '老陈', title: '流动商人 · 前五金店会计', x: 2.2, range: 1.25 };
// 货单：t = 需要声望等级(1~5)；wb = 需要工作台等级；give = 付出（背包+仓库合计）；get = 所得
const SHOP_OFFERS = [
  { id: 's_ammo9',   t: 1, wb: 1, give: [['food', 1]],                    get: ['ammo9', 10],      label: '罐头×1 → 9mm 弹药×10' },
  { id: 's_bandage', t: 1, wb: 1, give: [['cloth', 3]],                   get: ['bandage', 2],     label: '布料×3 → 绷带×2' },
  { id: 's_wood',    t: 1, wb: 1, give: [['parts', 3]],                   get: ['wood', 3],        label: '零件×3 → 木板×3（路障/燃料）' },
  { id: 's_pick',    t: 1, wb: 1, give: [['parts', 4]],                   get: ['pick', 1],        label: '零件×4 → 发卡×1（开锁工具）' },
  { id: 's_tape',    t: 2, wb: 1, give: [['cloth', 4]],                   get: ['ducttape', 2],    label: '布料×4 → 胶带×2' },
  { id: 's_med',     t: 2, wb: 2, give: [['parts', 4], ['cloth', 2]],     get: ['medkit', 1],      label: '零件×4 + 布料×2 → 急救包×1' },
  { id: 's_parts',   t: 2, wb: 1, give: [['cooked', 1]],                  get: ['parts', 5],       label: '熟食×1 → 零件×5' },
  { id: 's_disinf',  t: 2, wb: 1, give: [['dirtywater', 2], ['cloth', 2]], get: ['disinf', 2],     label: '脏水×2 + 布料×2 → 消毒剂×2' },
  { id: 's_energy',  t: 2, wb: 1, give: [['parts', 2], ['cloth', 1]],     get: ['energybar', 2],   label: '零件×2 + 布料×1 → 能量棒×2' },
  { id: 's_crowbar', t: 3, wb: 2, give: [['parts', 10]],                  get: ['crowbar', 1],     label: '零件×10 → 撬棍×1' },
  { id: 's_ammo556', t: 3, wb: 2, give: [['parts', 4]],                   get: ['ammo556', 6],     label: '零件×4 → 步枪弹×6' },
  { id: 's_machete', t: 3, wb: 2, give: [['parts', 8], ['metal', 2]],     get: ['weapon', 'machete'], label: '零件×8 + 废铁×2 → 砍刀（随机等级/词缀）' },
  { id: 's_bp_kevlar', t: 3, wb: 2, give: [['parts', 10], ['chip', 2]],   get: ['bp_kevlar', 1],   label: '零件×10 + 电子元件×2 → 凯夫拉图纸（解锁配方）' },
  { id: 's_smg',     t: 4, wb: 3, give: [['parts', 18], ['chip', 3]],     get: ['weapon', 'smg'],  label: '零件×18 + 电子元件×3 → 冲锋枪（随机等级/词缀）' },
  { id: 's_deagle',  t: 4, wb: 3, give: [['parts', 12], ['metal', 3]],    get: ['weapon', 'deagle'], label: '零件×12 + 废铁×3 → 大口径手枪（随机等级/词缀）' },
  { id: 's_shotgun', t: 4, wb: 3, give: [['parts', 20], ['metal', 4]],    get: ['weapon', 'shotgun'], label: '零件×20 + 废铁×4 → 霰弹枪（随机等级/词缀）' },
  { id: 's_armor',   t: 4, wb: 3, give: [['parts', 14], ['cloth', 8], ['metal', 4]], get: ['armor_high'], label: '零件×14 + 布料×8 + 废铁×4 → 高级护具（随机）' },
  { id: 's_bp_riot', t: 5, wb: 4, give: [['parts', 24], ['chip', 6], ['metal', 8]], get: ['bp_riot', 1], label: '零件×24 + 电子元件×6 + 废铁×8 → 防暴套装图纸' },
  { id: 's_carbine', t: 5, wb: 4, give: [['parts', 28], ['metal', 8], ['chip', 5]], get: ['weapon', 'carbine'], label: '零件×28 + 废铁×8 + 电子元件×5 → 卡宾枪（随机等级/词缀）' },
  { id: 's_sledge',  t: 5, wb: 4, give: [['metal', 10], ['wood', 6], ['ducttape', 3]], get: ['weapon', 'sledge'], label: '废铁×10 + 木板×6 + 胶带×3 → 破拆大锤（随机等级/词缀）' }
];
// 老陈的委托（NPC 任务）：以物易物 + 声望
const NPC_QUESTS = [
  { id: 'nq_meat',  type: 'collect', item: 'rawfood', min: 4, max: 6,  text: '老陈要腌制肉干：带来 生食 ×N', xp: 55, rep: 14, items: [['ducttape', 2], ['ammo9', 8]] },
  { id: 'nq_lock',  type: 'lock',    lockLv: 3, need: 1,               text: '老陈想验验你的手艺：成功打开 1 个 Lv.3 及以上的锁', xp: 70, rep: 16, items: [['metal', 2], ['parts', 4]] },
  { id: 'nq_clear', type: 'clear',   district: 'hardware', min: 6, max: 8, text: '五金店最近总丢东西：在铁砧五金店清理 6~8 只丧尸', xp: 76, rep: 18, items: [['bp_kevlar', 1]] },
  { id: 'nq_horde', type: 'horde',   need: 1,                           text: '老陈不信你能扛住尸潮：存活 1 次尸潮', xp: 90, rep: 20, items: [['powder', 2], ['medkit', 1]] },
  { id: 'nq_parts', type: 'collect', item: 'parts', min: 6, max: 10,    text: '老陈在修一台发电机：带来 零件 ×N', xp: 60, rep: 15, items: [['chip', 2]] }
];
// NPC 情报（按当前进度给出下一步提示）
const NPC_TIPS = [
  { ok: () => !S.unlocked.hardware, text: '“先去街角便利店，带点东西活着回来。顺手把设施升一级——我听说五金店的老板在保险柜里留了把消防斧。”' },
  { ok: () => !hasClue('clue_p'), text: '“广播里那个老张的录音带，翻来覆去就那几句。先把消防斧拿到手，再去第9分局——军械柜里的东西，能带你进医院。”' },
  { ok: () => !hasClue('clue_h'), text: '“第9分局档案室有林夏的报案记录。开锁练到 Lv.2、工作台升到 Lv.2——军械柜是 Lv.4 的锁。”' },
  { ok: () => !hasClue('clue_c'), text: '“医院隔离区的人被送去检查站了。药品保险库（Lv.5 电子锁）里有军用频段密钥——净水厨房升到 Lv.2，防咬堆到 12 再动身。”' },
  { ok: () => !S.flags.finalOpened, text: '“检查站指挥所里有台加密电台。开锁 Lv.6、防御工事 Lv.3、防咬 18，装备评分 175——凑齐了再去，别硬闯。”' },
  { ok: () => true, text: '“电台接通了，车队在东桥等你们。想去就去吧——不过联合城里还有的是箱子没开呢。”' }
];

// 随机遭遇（地图旅行途中）：选择或短战斗处理
const ENC_DEFS = {
  roadblock: { name: '路障', col: '#8fa0ac', desc: '倒下的货车与碎砖堵住了半条街。', opts: [
    { id: 'a', label: '翻过去（消耗体力）', desc: '体力 −25、耗时；可能擦伤', key: 'block_climb' },
    { id: 'b', label: '清理路障', desc: '消耗木板×1；威胁 −8，之后更顺路', key: 'block_clear' },
    { id: 'c', label: '绕远路', desc: '休息 −10、饱腹 −5、耗时翻倍；但更安全', key: 'block_detour' } ] },
  horde: { name: '游荡尸群', col: '#d9553a', desc: '一小群丧尸正沿着马路游荡，还没发现你。', opts: [
    { id: 'a', label: '蹲伏绕行（潜行判定）', desc: '感知/潜行越高越稳；失败会被发现打一场短战斗', key: 'horde_sneak' },
    { id: 'b', label: '先手突袭（短战斗）', desc: '立刻进入战斗：3~4 只丧尸，胜利有额外掉落', key: 'horde_fight' },
    { id: 'c', label: '扔诱饵引开', desc: '消耗罐头×1；威胁 −6 直接脱身', key: 'horde_bait' } ] },
  survivor: { name: '幸存者求救', col: '#7fd8a0', desc: '一名幸存者被堵在公交站台后，正朝你挥手。', opts: [
    { id: 'a', label: '救他（短战斗：清理围攻的丧尸）', desc: '胜利：大量声望 + 物资谢礼', key: 'surv_rescue' },
    { id: 'b', label: '丢一罐食物给他然后离开', desc: '消耗罐头×1；声望 +4', key: 'surv_give' },
    { id: 'c', label: '不惹麻烦', desc: '无事发生', key: 'surv_leave' } ] },
  merchant: { name: '商人车队', col: '#ffd66a', desc: '老陈的同行——一支挂着油灯的流动货车停在路边。', opts: [
    { id: 'a', label: '以物易物（用布料换弹药）', desc: '布料×2 → 弹药/医疗品随机；声望 +2', key: 'caravan_trade' },
    { id: 'b', label: '打听消息', desc: '免费：获得经验 + 顺带降低一点威胁', key: 'caravan_talk' },
    { id: 'c', label: '继续赶路', desc: '什么都不做', key: 'caravan_go' } ] },
  airdrop: { name: '空投物资', col: '#6fb6ff', desc: '一只降落伞挂在路灯上，箱子半开着。', opts: [
    { id: 'a', label: '立刻搜刮（快速搜刮）', desc: '拿到补给；但可能引来注意（威胁 +6）', key: 'drop_grab' },
    { id: 'b', label: '小心拆解（耗时、需要制作 Lv.1）', desc: '多得一份材料，威胁 +2', key: 'drop_slow' },
    { id: 'c', label: '只拿最值钱的', desc: '消耗体力 −15，威胁不增加', key: 'drop_pick' } ] },
  alarm: { name: '车辆警报', col: '#ff9a3a', desc: '一只猫踩到了车门——不远处一辆车的警报就要响了！', opts: [
    { id: 'a', label: '冲过去拉住车门', desc: '消耗体力 −20；成功：威胁 −5；失败（运气判定）：警报大作', key: 'alarm_stop' },
    { id: 'b', label: '拆下电瓶（需要零件×2）', desc: '稳定拆除，还白得零件×3；威胁 +0', key: 'alarm_battery' },
    { id: 'c', label: '快步离开', desc: '威胁 +10（警报还是响了）', key: 'alarm_run' } ] }
};
const ENC_ORDER = ['roadblock', 'horde', 'survivor', 'merchant', 'airdrop', 'alarm'];
const ENC_BY_DANGER = { 1: { roadblock: 24, airdrop: 18, alarm: 16, survivor: 16, horde: 14, merchant: 12 }, 2: { roadblock: 22, alarm: 17, airdrop: 16, survivor: 16, horde: 17, merchant: 12 }, 3: { horde: 24, alarm: 18, roadblock: 17, airdrop: 15, survivor: 14, merchant: 12 }, 4: { horde: 28, alarm: 20, roadblock: 15, airdrop: 15, survivor: 12, merchant: 10 }, 5: { horde: 32, alarm: 22, roadblock: 14, airdrop: 14, survivor: 10, merchant: 8 } };

// 标题界面 5 步教程
const TUTORIAL_STEPS = [
  { t: '1 · 移动 / 瞄准 / 攻击', lines: ['A/D 移动 · 鼠标瞄准 · 左键 攻击 · R 装弹 · W 跳跃 · 右键/空格 推击。', '近战/推击/跳跃/奔跑都耗体力：体力低时挥舞变慢，耗尽后行动迟缓。'] },
  { t: '2 · 搜刮 / 开锁', lines: ['靠近容器按 E：拾取小弹窗出现在容器上方，点图标逐件拾取或「全部拾取」。', '上锁容器按住 E 进入开锁小游戏；开锁等级与撬棍/断线钳/解码器提高成功率。'] },
  { t: '3 · 威胁值 / 尸潮', lines: ['枪声、警报、嘶吼推高威胁值；蹲伏、消音器、背刺压低它。', '到预警线闪烁提示，到顶触发尸潮：靠路障/爆炸桶硬撑或撤离，撑过有奖励与声望。'] },
  { t: '4 · 安全屋休整', lines: ['床铺睡眠（醒来街区物资刷新）· 书桌加点 · 工作台制作/维修/改装 · 储物箱 · 升级 5 个设施 · 任务板。', '流浪商人老陈会在各个街区随机驻留：以物易物、委托、情报、精修高级装备。'] },
  { t: '5 · 装备与背包', lines: ['武器有品级 1~5 与随机词缀、爆头暴击、利器/钝器；越危险的街区掉得越好。', 'C 人物/属性/装备/背包（属性点随时可加）· Y 天赋 · S 蹲伏 · F 进食 · G 用药；死亡不删档。'] }
];

// v4：扩充街区掉落表（高级材料 / 新武器 / 图纸）
(function () {
  const add = (tbl, list) => { for (const d in list) tbl[d] = tbl[d].concat(list[d]); };
  add(LOOT, {
    market: [{ k: 'energybar', w: 8, min: 1, max: 1 }, { k: 'herb', w: 6, min: 1, max: 2 }, { k: 'ducttape', w: 3, min: 1, max: 1 }, { k: 'metal', w: 2, min: 1, max: 1 }],
    hardware: [{ k: 'metal', w: 10, min: 1, max: 2 }, { k: 'ducttape', w: 7, min: 1, max: 2 }, { k: 'powder', w: 3, min: 1, max: 1 }, { k: 'machete', w: 4 }],
    police: [{ k: 'metal', w: 8, min: 1, max: 2 }, { k: 'powder', w: 9, min: 1, max: 2 }, { k: 'ducttape', w: 6, min: 1, max: 2 }, { k: 'deagle', w: 4 }, { k: 'machete', w: 4 }],
    hospital: [{ k: 'powder', w: 6, min: 1, max: 2 }, { k: 'ducttape', w: 8, min: 1, max: 2 }, { k: 'metal', w: 6, min: 1, max: 2 }, { k: 'vitamins', w: 8, min: 1, max: 1 }, { k: 'herb', w: 6, min: 1, max: 2 }, { k: 'carbine', w: 3 }],
    checkpoint: [{ k: 'powder', w: 10, min: 2, max: 3 }, { k: 'metal', w: 12, min: 2, max: 4 }, { k: 'ducttape', w: 8, min: 1, max: 3 }, { k: 'carbine', w: 6 }, { k: 'sledge', w: 5 }, { k: 'deagle', w: 5 }]
  });
  add(LOOT_LOCKED, {
    hardware: [{ k: 'powder', w: 6, min: 1, max: 2 }, { k: 'machete', w: 4 }, { k: 'metal', w: 10, min: 1, max: 2 }],
    police: [{ k: 'powder', w: 8, min: 1, max: 2 }, { k: 'deagle', w: 4 }, { k: 'carbine', w: 3 }],
    hospital: [{ k: 'bp_kevlar', w: 3, min: 1, max: 1 }, { k: 'carbine', w: 4 }, { k: 'metal', w: 8, min: 2, max: 3 }],
    checkpoint: [{ k: 'bp_riot', w: 3, min: 1, max: 1 }, { k: 'bp_kevlar', w: 4, min: 1, max: 1 }, { k: 'carbine', w: 6 }, { k: 'sledge', w: 5 }, { k: 'metal', w: 12, min: 2, max: 4 }]
  });
})();
// v4：新增配方（需图纸的配方在 craftInfo 中校验 needBp）
RECIPES.push(
  { id: 'energybar', cat: 'med',  name: '能量棒 ×2',            out: 'energybar', cnt: 2,  cost: { food: 1, cloth: 1 }, wb: 2, craft: 1, desc: '饱腹 +20、体力回满（探索续航）' },
  { id: 'ammo_box556', cat: 'ammo', name: '弹药盒 · 步枪弹 ×10', out: 'ammo556', cnt: 10, cost: { parts: 4, powder: 1 }, wb: 3, craft: 2, desc: '整盒步枪弹（撬开军火箱也要火药）' },
  { id: 'ammo_box357', cat: 'ammo', name: '弹药盒 · .357 ×8',   out: 'ammo357', cnt: 8,  cost: { parts: 4, powder: 1 }, wb: 3, craft: 2, desc: '左轮 / 大口径手枪通用' },
  { id: 'machete', cat: 'gear', name: '近战武器 · 砍刀',        out: 'weapon:machete', cnt: 1, cost: { metal: 3, parts: 6, ducttape: 1 }, wb: 3, craft: 2, desc: '攻速 0.40s、耗体力少的近战武器（快捷栏 - 键）' },
  { id: 'sledge',  cat: 'gear', name: '近战武器 · 破拆大锤',    out: 'weapon:sledge', cnt: 1, cost: { metal: 6, wood: 3, parts: 8 }, wb: 4, craft: 3, desc: '单发 46 伤害 + 强击退，极耗体力（快捷栏 = 键）' },
  { id: 'deagle',  cat: 'gear', name: '枪械 · 大口径手枪',      out: 'weapon:deagle', cnt: 1, cost: { metal: 5, parts: 12, chip: 1 }, wb: 4, craft: 3, desc: '半自动 .357 手枪（快捷栏 [ 键）' },
  { id: 'carbine', cat: 'gear', name: '枪械 · 卡宾枪',          out: 'weapon:carbine', cnt: 1, cost: { metal: 6, parts: 14, chip: 3 }, wb: 5, craft: 4, desc: '全自动步枪（快捷栏 ] 键）' },
  { id: 'kevlar',  cat: 'gear', name: '护具 · 凯夫拉背心',      out: 'armor:kevlar', cnt: 1, cost: { metal: 4, cloth: 6, ducttape: 2 }, wb: 4, craft: 3, needBp: 'bp_kevlar', desc: '躯干：护甲 5 / 防咬 6 / 耐久 48（需要图纸）' },
  { id: 'riot_vest', cat: 'gear', name: '护具 · 防暴背心',      out: 'armor:riot_vest', cnt: 1, cost: { metal: 8, cloth: 8, ducttape: 3, chip: 2 }, wb: 5, craft: 4, needBp: 'bp_riot', desc: '躯干：护甲 7 / 防咬 9 / 耐久 72（需要图纸）' }
);
