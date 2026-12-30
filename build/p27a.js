// ============================== v23 音频重制：成套拟真音效 + 场景环境音 ==============================
// 设计：全部程序化合成（不依赖任何外部素材，保持单文件）——
//   ① 噪声层（扫频带通/高通/低通 + 起音/保持/指数衰减）做冲击、撕裂、布料、金属碎屑；
//   ② 音高层（正弦/三角/锯齿 + 滑音 + 颤动 LFO + 带通共振峰）做枪膛气压、骨肉闷响、丧尸喉音；
//   ③ 金属泛音列（非谐和分音）做弹壳、弹匣、锁芯、工具敲击；
//   ④ 总线：master Gain → DynamicsCompressor → destination，统一防削波；为每个音效加轻微随机音高/声像，
//      避免连发听起来像电子复读机；
//   ⑤ 环境音层（风 / 雨 / 室内底噪 / 危险嗡鸣）随 场景(室内外) + 天气 + 昼夜 + 威胁值 平滑混合，
//      远处随机低吼 + 低血心跳。
(function () {
  const V27 = { master: null, comp: null, an: null, amb: null, ambA: null, on: true, nextMoan: 0, nextBeat: 0, rmsBuf: null, played: 0 };

  function ac() {
    try {
      if (!AC) initAudio();
      if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) { } }
    } catch (e) { }
    return AC;
  }
  function bus() {
    const a = ac(); if (!a) return null;
    if (V27.master && V27.master.context === a) return V27.master;
    try {
      const m = a.createGain(); m.gain.value = 0.92;
      const c = a.createDynamicsCompressor();
      c.threshold.value = -16; c.knee.value = 14; c.ratio.value = 5; c.attack.value = 0.003; c.release.value = 0.22;
      m.connect(c); c.connect(a.destination);
      const an = a.createAnalyser(); an.fftSize = 2048; c.connect(an);
      V27.master = m; V27.comp = c; V27.an = an; V27.rmsBuf = new Float32Array(an.fftSize);
    } catch (e) { return a.destination; }
    return V27.master;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function out(a, node, pan) {
    const b = bus(); if (!b) return;
    try {
      if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p); p.connect(b); }
      else node.connect(b);
    } catch (e) { }
  }
  let _nz = null, _nzA = null;
  function nbuf(a) {
    if (_nz && _nzA === a) return _nz;
    const n = Math.floor(a.sampleRate * 1.6); _nz = a.createBuffer(1, n, a.sampleRate);
    const d = _nz.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    _nzA = a; return _nz;
  }
  // ---- 噪声层：扫频滤波 + 包络 ----
  function N(o) {
    const a = ac(); if (!a || !V27.on) return; V27.played++;
    try {
      const t0 = a.currentTime + (o.t || 0); const dur = Math.max(0.025, o.dur || 0.1);
      const s = a.createBufferSource(); s.buffer = nbuf(a); s.loop = true; s.playbackRate.value = o.rate || 1;
      let node = s;
      if (o.hp) { const h = a.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = o.hp; node.connect(h); node = h; }
      const f = a.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q == null ? 1 : o.q;
      const f0 = o.f0 || 1200; f.frequency.setValueAtTime(Math.max(24, f0), t0);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(24, o.f1), t0 + dur * (o.sweep == null ? 1 : o.sweep));
      node.connect(f);
      const g = a.createGain(); const peak = Math.max(0.0002, o.gain == null ? 0.08 : o.gain); const at = Math.min(o.a == null ? 0.003 : o.a, dur * 0.4);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + at);
      if (o.hold) g.gain.setValueAtTime(peak, t0 + Math.min(at + o.hold, dur * 0.75));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      f.connect(g); out(a, g, o.pan);
      s.start(t0, Math.random() * 1.2); s.stop(t0 + dur + 0.04);
    } catch (e) { }
  }
  // ---- 音高层：滑音 + 颤音 + 共振峰 ----
  function O(o) {
    const a = ac(); if (!a || !V27.on) return; V27.played++;
    try {
      const t0 = a.currentTime + (o.t || 0); const dur = Math.max(0.03, o.dur || 0.12);
      const os = a.createOscillator(); os.type = o.type || 'sine';
      const f0 = Math.max(16, o.f0 || 200); os.frequency.setValueAtTime(f0, t0);
      if (o.f1) os.frequency.exponentialRampToValueAtTime(Math.max(12, o.f1), t0 + dur * (o.sweep == null ? 1 : o.sweep));
      if (o.vib) {
        const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibAmt == null ? 14 : o.vibAmt;
        l.connect(lg); lg.connect(os.frequency); l.start(t0); l.stop(t0 + dur + 0.05);
      }
      let node = os;
      if (o.bp) { const b = a.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = o.bp; b.Q.value = o.bq == null ? 2.5 : o.bq; node.connect(b); node = b; }
      if (o.lp) { const b = a.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = o.lp; node.connect(b); node = b; }
      const g = a.createGain(); const peak = Math.max(0.0002, o.gain == null ? 0.06 : o.gain); const at = Math.min(o.a == null ? 0.004 : o.a, dur * 0.35);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + at);
      if (o.hold) g.gain.setValueAtTime(peak, t0 + Math.min(at + o.hold, dur * 0.8));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      node.connect(g); out(a, g, o.pan);
      os.start(t0); os.stop(t0 + dur + 0.04);
    } catch (e) { }
  }
  // ---- 金属泛音：非谐和分音列（弹壳/弹匣/锁芯/工具） ----
  function M(freqs, t, dur, gain, pan) {
    for (let i = 0; i < freqs.length; i++) O({ t: t + i * 0.0035, dur: dur * (i ? 0.55 : 1), f0: freqs[i] * rnd(0.98, 1.03), f1: freqs[i] * 0.985, type: 'triangle', gain: gain / (1 + i * 0.9), a: 0.001, pan: pan == null ? 0 : pan });
  }
  // ---- 弹壳落地：2~4 次递减的金属颤音 ----
  function casing(t0, pan) {
    const base = rnd(3600, 4600), g = rnd(0.022, 0.04);
    for (let i = 0; i < 3; i++) {
      M([base * rnd(0.95, 1.08), base * 1.62], t0 + i * rnd(0.07, 0.12), 0.055, g * (1 - i * 0.28), pan + rnd(-0.2, 0.2));
      N({ t: t0 + i * 0.075, dur: 0.02, gain: 0.018, type: 'bandpass', f0: 5200, q: 5, pan });
    }
  }
  // ---- 僵尸喉音：锯齿基频 + 颤动 + 共振峰 + 气声 ----
  function gurgle(dur, gain, base, pan, at) {
    // v24：主喉音(基频锯齿)+第二共振峰+胸腔低鸣 + 痰音/喘息噪声；共振峰全部落在 500~2400Hz，笔记本/手机小喇叭也清晰可辨
    const b = base || rnd(84, 112), p = pan == null ? rnd(-0.4, 0.4) : pan, t0 = at || 0, g = gain;
    O({ t: t0, dur: dur, f0: b, f1: b * 0.78, type: 'sawtooth', gain: g, bp: Math.min(1500, b * 5.6), bq: 2.0, vib: rnd(5.5, 8.5), vibAmt: b * 0.1, a: 0.025, pan: p });
    O({ t: t0 + 0.015, dur: dur * 0.9, f0: b * 1.04, f1: b * 0.83, type: 'sawtooth', gain: g * 0.68, bp: Math.min(2500, b * 11), bq: 2.6, vib: rnd(6, 10), vibAmt: b * 0.13, a: 0.035, pan: p });
    O({ t: t0, dur: dur * 0.85, f0: b * 0.52, f1: b * 0.44, type: 'square', gain: g * 0.42, bp: Math.min(760, b * 3.3), bq: 1.8, vib: 6, vibAmt: b * 0.05, a: 0.05, pan: p });
    N({ t: t0, dur: dur * 0.95, gain: g * 0.85, type: 'bandpass', f0: rnd(780, 1080), f1: rnd(460, 650), q: 1.5, a: 0.05, pan: p });
    N({ t: t0, dur: dur * 0.55, gain: g * 0.5, type: 'bandpass', f0: rnd(1650, 2250), q: 2.4, a: 0.07, pan: p });
    if (Math.random() < 0.6) {
      const t2 = t0 + dur * rnd(0.55, 0.8), d2 = dur * 0.42, b2 = b * rnd(0.9, 1.16);
      O({ t: t2, dur: d2, f0: b2, f1: b2 * 0.74, type: 'sawtooth', gain: g * 0.8, bp: Math.min(1600, b2 * 5.8), bq: 2.2, vib: 7, vibAmt: b2 * 0.1, a: 0.02, pan: p });
      N({ t: t2, dur: d2, gain: g * 0.6, type: 'bandpass', f0: rnd(620, 900), f1: rnd(420, 520), q: 1.8, a: 0.03, pan: p });
    }
  }
  // ---- 通用枪声：超声爆裂 + 膛压低频 + 混响尾 + 机械件 ----
  function gunshot(c) {
    const p = rnd(-0.08, 0.08);
    N({ dur: 0.03 + c.crack * 0.02, gain: c.crack, type: 'highpass', f0: c.hp || 2800, hp: 1400, a: 0.001, pan: p });
    N({ dur: 0.05 + c.bodyDur, gain: c.band, type: 'bandpass', f0: c.bf, f1: c.bf * 0.42, q: 0.65, a: 0.0015, pan: p });
    O({ dur: 0.06 + c.bodyDur, f0: c.low, f1: c.low * 0.32, type: 'triangle', gain: c.lowG, a: 0.002, pan: p });
    O({ dur: 0.14 + c.tailDur, f0: (c.low || 160) * 0.62, f1: 30, type: 'sine', gain: c.lowG * 0.55, a: 0.008, pan: p });
    N({ t: 0.012, dur: c.tail, gain: c.tailG, type: 'lowpass', f0: c.tf || 520, f1: 140, q: 0.5, a: 0.02, pan: p });
    N({ t: 0.004, dur: 0.018, gain: c.mech == null ? 0.09 : c.mech, type: 'bandpass', f0: rnd(3200, 3800), q: 4, pan: p });
  }

  // ============ 全套 Sfx（覆盖 p1 + p9 旧版定义，补齐 16 个此前缺失=静音的键） ============
  Object.assign(Sfx, {
    // —— 枪械 ——
    shootPistol() { gunshot({ crack: 0.30, band: 0.26, bf: rnd(1900, 2400), low: rnd(170, 205), lowG: 0.26, bodyDur: 0.075, tail: 0.20, tailG: 0.10, tf: 460 }); casing(0.27); },
    shootHeavy() { gunshot({ crack: 0.40, band: 0.34, bf: rnd(1500, 1800), low: rnd(120, 150), lowG: 0.36, bodyDur: 0.14, tail: 0.34, tailG: 0.17, tf: 420, hp: 2400 }); casing(0.33); },
    shootShotgun() {
      gunshot({ crack: 0.30, band: 0.42, bf: rnd(820, 1000), low: rnd(88, 104), lowG: 0.34, bodyDur: 0.2, tail: 0.46, tailG: 0.18, tf: 380, hp: 2000 });
      // 泵动：后拉—前推
      N({ t: 0.40, dur: 0.085, gain: 0.11, type: 'bandpass', f0: 1200, f1: 700, q: 2.2, pan: 0.05 });
      N({ t: 0.53, dur: 0.075, gain: 0.10, type: 'bandpass', f0: 800, f1: 1250, q: 2.4, pan: 0.05 });
      M([1080, 1900], 0.55, 0.05, 0.05, 0.05);
      casing(0.75, 0.1);
    },
    shootRifle() { gunshot({ crack: 0.38, band: 0.3, bf: rnd(2000, 2500), low: rnd(128, 152), lowG: 0.28, bodyDur: 0.11, tail: 0.36, tailG: 0.14, tf: 480, hp: 2600 }); casing(0.3, 0.12); },
    shootSmg() { gunshot({ crack: 0.24, band: 0.22, bf: rnd(2200, 2700), low: rnd(190, 225), lowG: 0.18, bodyDur: 0.045, tail: 0.11, tailG: 0.06, tf: 600 }); casing(0.16, 0.15); },
    shootSilenced() {
      N({ dur: 0.09, gain: 0.11, type: 'bandpass', f0: rnd(650, 800), f1: 330, q: 1.5, a: 0.002 });
      O({ dur: 0.055, f0: 280, f1: 120, type: 'sine', gain: 0.06 });
      N({ t: 0.004, dur: 0.016, gain: 0.08, type: 'bandpass', f0: 3600, q: 4 });
      N({ t: 0.05, dur: 0.05, gain: 0.045, type: 'bandpass', f0: 1500, f1: 900, q: 2.4 });
      casing(0.24, 0.1);
    },
    gunClick() { N({ dur: 0.03, gain: 0.16, type: 'bandpass', f0: 3200, q: 4, a: 0.001 }); O({ dur: 0.03, f0: 1500, f1: 1100, type: 'triangle', gain: 0.06 }); M([2100, 3300], 0.005, 0.05, 0.045); },
    empty() { N({ dur: 0.028, gain: 0.15, type: 'bandpass', f0: 3400, q: 5 }); O({ dur: 0.04, f0: 900, f1: 620, type: 'triangle', gain: 0.06 }); },
    reload() {
      N({ dur: 0.03, gain: 0.15, type: 'bandpass', f0: 2600, q: 4 }); M([1900, 3100], 0.02, 0.055, 0.06);
      N({ t: 0.13, dur: 0.09, gain: 0.12, type: 'bandpass', f0: 1100, f1: 600, q: 2.2 });       // 抽匣
      N({ t: 0.30, dur: 0.055, gain: 0.12, type: 'bandpass', f0: 760, f1: 420, q: 1.8 }); O({ t: 0.305, dur: 0.05, f0: 170, f1: 90, type: 'triangle', gain: 0.1 }); // 弹匣入位
      M([1050, 1750], 0.31, 0.05, 0.05);
      N({ t: 0.46, dur: 0.05, gain: 0.1, type: 'bandpass', f0: 2300, f1: 1500, q: 3 }); M([1500, 2500], 0.47, 0.045, 0.045);   // 拉栓
    },
    reloadDone() { N({ dur: 0.05, gain: 0.11, type: 'bandpass', f0: 2400, f1: 1700, q: 3 }); M([1380, 2260], 0.02, 0.06, 0.06); N({ t: 0.06, dur: 0.03, gain: 0.06, type: 'bandpass', f0: 3600, q: 5 }); },
    jam() {
      N({ dur: 0.12, gain: 0.14, type: 'bandpass', f0: 520, f1: 300, q: 2 }); O({ dur: 0.14, f0: 130, f1: 70, type: 'square', gain: 0.06, lp: 700 });
      M([640, 1150, 1830], 0.0, 0.07, 0.05); N({ t: 0.1, dur: 0.06, gain: 0.07, type: 'bandpass', f0: 1600, q: 3 });
    },
    // —— 近战挥击（此前 6 个键全部未定义 = 无声） ——
    swing() { Sfx.swingBlade(); },
    swingFist() { N({ dur: 0.12, gain: 0.07, type: 'bandpass', f0: 620, f1: 240, q: 0.9, a: 0.03, pan: rnd(-0.1, 0.1) }); },
    swingBat() {
      N({ dur: 0.19, gain: 0.11, type: 'bandpass', f0: 430, f1: 170, q: 0.85, a: 0.045, sweep: 0.7 });
      N({ dur: 0.1, gain: 0.04, type: 'bandpass', f0: 1200, f1: 500, q: 2, a: 0.03 }); O({ t: 0.01, dur: 0.12, f0: 96, f1: 70, type: 'sine', gain: 0.035, a: 0.04 });
    },
    swingAxe() {
      N({ dur: 0.23, gain: 0.12, type: 'bandpass', f0: 640, f1: 210, q: 1.1, a: 0.05, sweep: 0.75 });
      N({ dur: 0.13, gain: 0.045, type: 'bandpass', f0: 2600, f1: 900, q: 3, a: 0.04 }); O({ dur: 0.16, f0: 128, f1: 62, type: 'triangle', gain: 0.06, a: 0.05 });
    },
    swingBlade() {
      N({ dur: 0.15, gain: 0.085, type: 'bandpass', f0: 2700, f1: 900, q: 1.6, a: 0.03, sweep: 0.8 });
      N({ dur: 0.1, gain: 0.03, type: 'highpass', f0: 4200, a: 0.03 });
    },
    swingPipe() { N({ dur: 0.17, gain: 0.085, type: 'bandpass', f0: 1150, f1: 480, q: 2.4, a: 0.04 }); O({ dur: 0.11, f0: 660, f1: 520, type: 'sine', gain: 0.03, a: 0.03 }); },
    heavySwing() {
      N({ dur: 0.3, gain: 0.15, type: 'bandpass', f0: 320, f1: 110, q: 1, a: 0.07, sweep: 0.7 });
      N({ dur: 0.22, gain: 0.06, type: 'bandpass', f0: 1800, f1: 600, q: 2.2, a: 0.05 }); O({ dur: 0.26, f0: 82, f1: 46, type: 'sawtooth', gain: 0.055, lp: 320, a: 0.06 });
    },
    chargeUp() { O({ dur: 0.34, f0: 170, f1: 540, type: 'triangle', gain: 0.045, a: 0.08 }); N({ dur: 0.3, gain: 0.035, type: 'bandpass', f0: 320, f1: 1100, q: 1.6, a: 0.1 }); },
    // —— 命中（按武器类型区分） ——
    hit() { O({ dur: 0.085, f0: rnd(135, 160), f1: 48, type: 'triangle', gain: 0.24 }); N({ dur: 0.075, gain: 0.18, type: 'bandpass', f0: 380, f1: 240, q: 1.2 }); N({ dur: 0.05, gain: 0.07, type: 'bandpass', f0: 1400, q: 1.4, a: 0.002 }); },
    hitBlunt() {
      O({ dur: 0.13, f0: rnd(105, 125), f1: 42, type: 'triangle', gain: 0.3 });
      N({ dur: 0.085, gain: 0.24, type: 'lowpass', f0: 340, f1: 120, q: 0.8 });
      N({ dur: 0.055, gain: 0.12, type: 'bandpass', f0: rnd(480, 620), q: 2.2, a: 0.001 });   // 骨骼/木棒闷响
      O({ t: 0.004, dur: 0.06, f0: 380, f1: 250, type: 'sine', gain: 0.06, lp: 900 });      // 骨架共振
      N({ t: 0.012, dur: 0.09, gain: 0.06, type: 'bandpass', f0: 240, f1: 160, q: 3 });     // 内脏余震
    },
    hitChop() {
      N({ dur: 0.11, gain: 0.27, type: 'bandpass', f0: rnd(850, 1050), f1: 380, q: 1.3 });
      O({ dur: 0.13, f0: 92, f1: 38, type: 'triangle', gain: 0.24 });
      N({ dur: 0.09, gain: 0.14, type: 'lowpass', f0: 260, f1: 110, q: 0.8 });
      N({ t: 0.03, dur: 0.12, gain: 0.09, type: 'bandpass', f0: 360, f1: 200, q: 4.5, a: 0.01 }); // 劈入的湿声
    },
    hitSlice() {
      N({ dur: 0.075, gain: 0.2, type: 'bandpass', f0: 2400, f1: 1100, q: 1.4, a: 0.001 });
      N({ t: 0.02, dur: 0.14, gain: 0.13, type: 'bandpass', f0: 760, f1: 300, q: 1.6, a: 0.012 });
      O({ t: 0.02, dur: 0.09, f0: 130, f1: 60, type: 'triangle', gain: 0.12 });
    },
    crit() { Sfx.hitBlunt(); N({ t: 0.005, dur: 0.05, gain: 0.24, type: 'highpass', f0: 2600, a: 0.001 }); O({ t: 0.01, dur: 0.15, f0: 170, f1: 40, type: 'triangle', gain: 0.26 }); N({ t: 0.02, dur: 0.1, gain: 0.1, type: 'bandpass', f0: 1500, f1: 600, q: 3 }); },
    backstab() { N({ dur: 0.16, gain: 0.18, type: 'bandpass', f0: 1200, f1: 300, q: 2, a: 0.004 }); N({ t: 0.03, dur: 0.16, gain: 0.13, type: 'bandpass', f0: 520, f1: 220, q: 3.2, a: 0.02 }); O({ dur: 0.16, f0: 96, f1: 46, type: 'triangle', gain: 0.16 }); },
    breakW() { N({ dur: 0.26, gain: 0.24, type: 'bandpass', f0: 720, f1: 220, q: 2.8, a: 0.002 }); O({ dur: 0.26, f0: 86, f1: 38, type: 'triangle', gain: 0.22 }); for (let i = 0; i < 4; i++) N({ t: 0.04 + i * 0.035, dur: 0.03, gain: 0.07, type: 'bandpass', f0: rnd(1400, 2600), q: 4, pan: rnd(-0.3, 0.3) }); },
    // —— 肢解/血腥（v21 物理肢解配套，新增） ——
    headshot() {
      N({ dur: 0.06, gain: 0.3, type: 'bandpass', f0: rnd(1600, 2200), f1: 500, q: 1, a: 0.001 });
      O({ dur: 0.09, f0: 185, f1: 55, type: 'triangle', gain: 0.28 });
      N({ t: 0.03, dur: 0.16, gain: 0.16, type: 'bandpass', f0: 700, f1: 240, q: 2.4, a: 0.01 });
      N({ t: 0.004, dur: 0.03, gain: 0.18, type: 'highpass', f0: 3000, a: 0.001 });
    },
    headPop() {
      N({ dur: 0.085, gain: 0.32, type: 'bandpass', f0: 1500, f1: 320, q: 0.9, a: 0.001 });
      O({ dur: 0.1, f0: rnd(190, 230), f1: 52, type: 'triangle', gain: 0.3 });
      N({ t: 0.025, dur: 0.32, gain: 0.2, type: 'bandpass', f0: 520, f1: 180, q: 1.1, a: 0.012 });   // 喷血
      N({ t: 0.01, dur: 0.05, gain: 0.14, type: 'highpass', f0: 3000, a: 0.001 });
    },
    boneCrack() { N({ dur: 0.032, gain: 0.22, type: 'highpass', f0: 2400, a: 0.001 }); N({ t: 0.004, dur: 0.06, gain: 0.16, type: 'bandpass', f0: 1700, f1: 900, q: 3 }); O({ dur: 0.055, f0: 390, f1: 170, type: 'triangle', gain: 0.09 }); },
    gib() { N({ dur: 0.13, gain: 0.22, type: 'bandpass', f0: 900, f1: 320, q: 1, a: 0.003 }); N({ t: 0.02, dur: 0.16, gain: 0.13, type: 'bandpass', f0: 340, f1: 200, q: 4, a: 0.02 }); O({ dur: 0.1, f0: 110, f1: 50, type: 'triangle', gain: 0.14 }); },
    gore() { N({ dur: 0.22, gain: 0.24, type: 'bandpass', f0: 620, f1: 170, q: 0.85, a: 0.006 }); N({ t: 0.04, dur: 0.2, gain: 0.14, type: 'bandpass', f0: 300, f1: 160, q: 4.5, a: 0.03 }); O({ dur: 0.2, f0: 72, f1: 36, type: 'triangle', gain: 0.2 }); },
    splat() { N({ dur: 0.07, gain: 0.14, type: 'bandpass', f0: rnd(1300, 1800), f1: 500, q: 1.2, pan: rnd(-0.4, 0.4) }); N({ t: 0.01, dur: 0.09, gain: 0.08, type: 'bandpass', f0: 380, q: 4, pan: rnd(-0.3, 0.3) }); },
    // —— 丧尸 ——
    zombie() { gurgle(rnd(0.3, 0.46), 0.2, rnd(86, 112)); },
    growl() { gurgle(rnd(0.6, 0.9), 0.26, rnd(60, 80)); N({ t: 0.2, dur: 0.3, gain: 0.07, type: 'bandpass', f0: 520, f1: 360, q: 1.6, a: 0.06 }); },
    // 按丧尸类型 + 距离音量 + 方位声像发声（环境循环调用）
    vocal(type, vol, pan) {
      const v = vol == null ? 1 : Math.max(0.15, vol), p = pan == null ? rnd(-0.45, 0.45) : pan;
      if (type === 'runner') gurgle(rnd(0.26, 0.36), 0.22 * v, rnd(132, 164), p);
      else if (type === 'brute' || type === 'boss') { gurgle(rnd(0.62, 0.86), 0.3 * v, rnd(54, 68), p); N({ dur: 0.5, gain: 0.07 * v, type: 'lowpass', f0: 200, f1: 95, q: 0.8, pan: p }); }
      else if (type === 'screamer') gurgle(rnd(0.42, 0.56), 0.24 * v, rnd(150, 192), p);
      else if (type === 'special') { gurgle(rnd(0.55, 0.78), 0.28 * v, rnd(66, 82), p); N({ dur: 0.5, gain: 0.06 * v, type: 'bandpass', f0: 1300, f1: 600, q: 1.4, pan: p }); }
      else gurgle(rnd(0.34, 0.5), 0.2 * v, rnd(86, 112), p);
    },
    // 丧尸扑咬：短促凶猛的低吼 + 牙齿合拢的咔哒
    zombieAttack(type) {
      const p = rnd(-0.3, 0.3), b = type === 'brute' ? rnd(58, 70) : rnd(112, 148);
      gurgle(0.2, 0.24, b, p);
      N({ t: 0.04, dur: 0.05, gain: 0.1, type: 'bandpass', f0: 2400, f1: 1300, q: 2.2, pan: p });
      O({ t: 0.02, dur: 0.1, f0: b * 1.3, f1: b * 0.7, type: 'square', gain: 0.08, bp: 900, bq: 3, pan: p });
    },
    // 丧尸倒地：喉咙漏气的长嘶（音高下滑）+ 躯干倒地闷响
    zombieDie(z) {
      const t = (z && z.type) || 'walker'; const p = rnd(-0.3, 0.3);
      const b = t === 'brute' || t === 'boss' ? rnd(46, 56) : t === 'runner' ? rnd(140, 170) : rnd(82, 100);
      gurgle(0.55, 0.2, b * 0.8, p);
      O({ t: 0.05, dur: 0.55, f0: b * 1.1, f1: b * 0.42, type: 'sawtooth', gain: 0.14, bp: Math.min(1400, b * 6.2), bq: 2.2, vib: 6, vibAmt: b * 0.08, a: 0.03, pan: p });
      N({ t: 0.1, dur: 0.5, gain: 0.07, type: 'bandpass', f0: 620, f1: 240, q: 1.4, a: 0.08, pan: p });
      O({ t: 0.42, dur: 0.12, f0: 82, f1: 40, type: 'triangle', gain: 0.16, pan: p }); N({ t: 0.42, dur: 0.1, gain: 0.1, type: 'lowpass', f0: 260, f1: 120, q: 0.8, pan: p });
    },
    distantMoan() { gurgle(rnd(0.8, 1.2), 0.11, rnd(52, 70), rnd(-0.8, 0.8)); N({ dur: 0.9, gain: 0.04, type: 'lowpass', f0: 380, f1: 160, q: 0.7, a: 0.2, pan: rnd(-0.6, 0.6) }); },
    scream() {
      O({ dur: 0.62, f0: 540, f1: 1280, type: 'sawtooth', gain: 0.2, bp: 1250, bq: 1.8, vib: 13, vibAmt: 70, a: 0.02, sweep: 0.45 });
      O({ t: 0.06, dur: 0.5, f0: 760, f1: 320, type: 'sawtooth', gain: 0.1, bp: 980, bq: 2.6, vib: 9, vibAmt: 40, a: 0.02 });
      N({ dur: 0.55, gain: 0.14, type: 'bandpass', f0: 1700, q: 2.4, a: 0.02 });
      gurgle(0.4, 0.2, 96, 0, 0.26);
    },
    roar() {
      gurgle(0.85, 0.3, rnd(50, 58), 0);
      O({ t: 0.02, dur: 0.85, f0: 62, f1: 34, type: 'sawtooth', gain: 0.2, bp: 330, bq: 1.5, vib: 5.5, vibAmt: 9, a: 0.03 });
      O({ t: 0.04, dur: 0.78, f0: 92, f1: 46, type: 'sawtooth', gain: 0.12, bp: 700, bq: 2.2, vib: 7, vibAmt: 12, a: 0.04 });
      N({ dur: 0.8, gain: 0.16, type: 'bandpass', f0: 520, f1: 200, q: 1.1, a: 0.03 });
    },
    horde() {
      N({ dur: 1.4, gain: 0.14, type: 'bandpass', f0: 420, q: 1.2, a: 0.25, sweep: 1 });
      O({ dur: 0.9, f0: 64, f1: 38, type: 'sawtooth', gain: 0.14, bp: 300, bq: 1.6, a: 0.08 });
      for (let i = 0; i < 5; i++) gurgle(rnd(0.32, 0.55), 0.2, rnd(60, 120), rnd(-0.8, 0.8), i * 0.22);
    },
    hordeAlarm() {
      for (let i = 0; i < 3; i++) {
        const t = i * 0.62;
        O({ t: t, dur: 0.32, f0: 392, f1: 466, type: 'sawtooth', gain: 0.05, lp: 1800, a: 0.03, sweep: 0.5 });
        O({ t: t + 0.3, dur: 0.3, f0: 466, f1: 392, type: 'sawtooth', gain: 0.05, lp: 1800, a: 0.02 });
        N({ t: t, dur: 0.6, gain: 0.02, type: 'bandpass', f0: 900, q: 1.2, a: 0.1 });
      }
      try { setTimeout(() => { gurgle(0.7, 0.05, 58, -0.4); gurgle(0.5, 0.045, 74, 0.5); }, 500); } catch (e) { }
    },
    hordeWarn() { O({ dur: 0.38, f0: 420, f1: 300, type: 'sawtooth', gain: 0.045, lp: 1400, vib: 6, vibAmt: 12 }); O({ t: 0.48, dur: 0.4, f0: 420, f1: 290, type: 'sawtooth', gain: 0.05, lp: 1400, vib: 6, vibAmt: 12 }); gurgle(0.5, 0.055, 60, 0.2); },
    // —— 玩家 ——
    hurt() {
      O({ dur: 0.2, f0: rnd(150, 190), f1: 92, type: 'sawtooth', gain: 0.07, bp: 620, bq: 2.4, vib: 8, vibAmt: 10 });
      O({ t: 0.01, dur: 0.16, f0: 300, f1: 240, type: 'sawtooth', gain: 0.03, bp: 1150, bq: 3 });
      N({ dur: 0.15, gain: 0.08, type: 'lowpass', f0: 380, q: 0.9 }); O({ dur: 0.11, f0: 110, f1: 46, type: 'triangle', gain: 0.16 });
    },
    heartbeat() { O({ dur: 0.11, f0: 62, f1: 34, type: 'sine', gain: 0.2, a: 0.006 }); O({ t: 0.14, dur: 0.13, f0: 50, f1: 30, type: 'sine', gain: 0.14, a: 0.008 }); N({ dur: 0.09, gain: 0.022, type: 'lowpass', f0: 160, q: 0.6 }); },
    step() {
      const g = rnd(0.07, 0.11);
      N({ dur: 0.075, gain: g, type: 'lowpass', f0: rnd(280, 360), f1: 140, q: 0.9, a: 0.004, pan: rnd(-0.06, 0.06) });
      N({ t: 0.01, dur: 0.03, gain: g * 0.4, type: 'highpass', f0: 2400, a: 0.002 });    // 砂砾
      O({ dur: 0.05, f0: rnd(82, 100), f1: 48, type: 'sine', gain: g * 0.9 });
    },
    jump() { N({ dur: 0.12, gain: 0.06, type: 'bandpass', f0: 600, f1: 1200, q: 1.4, a: 0.03 }); N({ dur: 0.14, gain: 0.035, type: 'bandpass', f0: 2400, q: 1.4, a: 0.05 }); },
    land() { O({ dur: 0.11, f0: 90, f1: 42, type: 'triangle', gain: 0.24 }); N({ dur: 0.08, gain: 0.16, type: 'lowpass', f0: 300, f1: 130, q: 0.8 }); N({ t: 0.01, dur: 0.04, gain: 0.05, type: 'highpass', f0: 2200 }); },
    push() { N({ dur: 0.19, gain: 0.14, type: 'bandpass', f0: 170, f1: 90, q: 0.8, a: 0.02 }); N({ dur: 0.16, gain: 0.05, type: 'bandpass', f0: 2400, q: 1.3, a: 0.06 }); M([300, 680], 0.02, 0.08, 0.04); },
    sleep() { N({ dur: 0.5, gain: 0.05, type: 'lowpass', f0: 260, q: 0.7, a: 0.15 }); O({ dur: 0.5, f0: 220, f1: 140, type: 'sine', gain: 0.035, a: 0.12 }); },
    // —— 交互/物品 ——
    pickup() { N({ dur: 0.045, gain: 0.07, type: 'bandpass', f0: 2300, f1: 1500, q: 2, a: 0.002 }); O({ dur: 0.075, f0: 880, f1: 1180, type: 'triangle', gain: 0.04 }); M([1560, 2350], 0.02, 0.04, 0.025); },
    drop() { N({ dur: 0.13, gain: 0.15, type: 'lowpass', f0: 220, f1: 80, q: 0.8 }); O({ dur: 0.08, f0: 96, f1: 50, type: 'triangle', gain: 0.13 }); N({ t: 0.03, dur: 0.06, gain: 0.04, type: 'bandpass', f0: 1200, q: 2 }); },
    cloth() { N({ dur: 0.2, gain: 0.075, type: 'bandpass', f0: 2500, f1: 1700, q: 1.4, a: 0.05 }); N({ t: 0.06, dur: 0.12, gain: 0.045, type: 'bandpass', f0: 1500, f1: 2100, q: 1.4, a: 0.04 }); },
    eat() { for (let i = 0; i < 3; i++) N({ t: i * 0.11, dur: 0.07, gain: 0.075, type: 'bandpass', f0: rnd(1500, 2100), f1: 900, q: 1.3, a: 0.004 }); O({ t: 0.02, dur: 0.09, f0: 150, f1: 90, type: 'sine', gain: 0.04 }); },
    drink() { O({ dur: 0.12, f0: 330, f1: 170, type: 'sine', gain: 0.09, a: 0.02 }); O({ t: 0.19, dur: 0.13, f0: 300, f1: 160, type: 'sine', gain: 0.075, a: 0.02 }); N({ t: 0.02, dur: 0.05, gain: 0.03, type: 'bandpass', f0: 800, q: 3 }); },
    bandage() { for (let i = 0; i < 2; i++) N({ t: i * 0.1, dur: 0.09, gain: 0.06, type: 'bandpass', f0: 3000, f1: 1800, q: 1.4, a: 0.02 }); O({ dur: 0.3, f0: 220, f1: 180, type: 'sine', gain: 0.02, a: 0.08 }); },
    heal() { O({ dur: 0.26, f0: 520, f1: 660, type: 'sine', gain: 0.05, a: 0.03 }); O({ t: 0.13, dur: 0.3, f0: 780, f1: 990, type: 'triangle', gain: 0.035, a: 0.03 }); N({ t: 0.02, dur: 0.3, gain: 0.012, type: 'highpass', f0: 4200, a: 0.1 }); },
    pill() { N({ dur: 0.04, gain: 0.05, type: 'bandpass', f0: 3300, q: 1.6, a: 0.002 }); N({ t: 0.08, dur: 0.03, gain: 0.04, type: 'bandpass', f0: 2800, q: 2 }); O({ t: 0.02, dur: 0.06, f0: 920, f1: 1250, type: 'triangle', gain: 0.03 }); },
    inject() { N({ dur: 0.13, gain: 0.06, type: 'highpass', f0: 3600, a: 0.01, sweep: 0.6 }); N({ dur: 0.022, gain: 0.08, type: 'bandpass', f0: 2600, q: 4 }); O({ t: 0.1, dur: 0.16, f0: 520, f1: 700, type: 'sine', gain: 0.035, a: 0.04 }); },
    craft() {
      N({ dur: 0.03, gain: 0.09, type: 'bandpass', f0: 2500, q: 3 }); M([980, 1620, 2500], 0.0, 0.07, 0.05);
      N({ t: 0.12, dur: 0.05, gain: 0.08, type: 'bandpass', f0: 1500, f1: 900, q: 2 });
      M([1250, 2050], 0.24, 0.09, 0.055); N({ t: 0.24, dur: 0.04, gain: 0.06, type: 'bandpass', f0: 3200, q: 5 });
      O({ t: 0.36, dur: 0.12, f0: 660, f1: 880, type: 'triangle', gain: 0.035 });
    },
    craftFail() { N({ dur: 0.14, gain: 0.11, type: 'bandpass', f0: 480, f1: 260, q: 1.6 }); O({ dur: 0.16, f0: 180, f1: 90, type: 'sawtooth', gain: 0.055, lp: 700 }); },
    hammer() { M([920, 1480, 2340, 3380], 0, 0.11, 0.085); N({ dur: 0.03, gain: 0.11, type: 'bandpass', f0: 3000, q: 3, a: 0.001 }); O({ dur: 0.09, f0: 160, f1: 80, type: 'triangle', gain: 0.09 }); N({ t: 0.08, dur: 0.04, gain: 0.035, type: 'bandpass', f0: 2000, q: 2 }); },
    // —— UI（比旧版更轻、更"实"） ——
    click() { N({ dur: 0.022, gain: 0.09, type: 'bandpass', f0: 2300, q: 3, a: 0.001 }); O({ dur: 0.026, f0: 1150, f1: 900, type: 'triangle', gain: 0.045 }); },
    tick() { N({ dur: 0.018, gain: 0.08, type: 'bandpass', f0: 3600, q: 5, a: 0.001 }); O({ dur: 0.02, f0: 1500, f1: 1300, type: 'sine', gain: 0.034 }); },
    open() { N({ dur: 0.13, gain: 0.09, type: 'bandpass', f0: 620, f1: 1700, q: 1.4, a: 0.03 }); O({ dur: 0.085, f0: 430, f1: 680, type: 'triangle', gain: 0.055 }); M([1300, 2100], 0.03, 0.04, 0.025); },
    deny() { O({ dur: 0.1, f0: 150, f1: 110, type: 'sawtooth', gain: 0.05, lp: 640 }); O({ t: 0.12, dur: 0.11, f0: 140, f1: 100, type: 'sawtooth', gain: 0.05, lp: 600 }); N({ dur: 0.08, gain: 0.03, type: 'lowpass', f0: 320, q: 1 }); },
    bad() { O({ dur: 0.13, f0: 260, f1: 180, type: 'triangle', gain: 0.05, lp: 900 }); O({ t: 0.11, dur: 0.18, f0: 196, f1: 130, type: 'triangle', gain: 0.05, lp: 800 }); },
    good() { O({ dur: 0.1, f0: 660, f1: 700, type: 'triangle', gain: 0.045 }); O({ t: 0.09, dur: 0.15, f0: 880, f1: 940, type: 'triangle', gain: 0.045 }); N({ t: 0.09, dur: 0.12, gain: 0.012, type: 'highpass', f0: 4500 }); },
    levelup() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        O({ t: i * 0.11, dur: 0.42, f0: f, type: 'triangle', gain: 0.055, a: 0.006 });
        O({ t: i * 0.11, dur: 0.3, f0: f * 2.01, type: 'sine', gain: 0.02, a: 0.006 });
        O({ t: i * 0.11, dur: 0.16, f0: f * 4.02, type: 'sine', gain: 0.008, a: 0.004 });
      });
      N({ t: 0.02, dur: 0.5, gain: 0.02, type: 'bandpass', f0: 900, f1: 4200, q: 1.2, a: 0.2 });
      O({ t: 0.46, dur: 0.7, f0: 1046.5, type: 'sine', gain: 0.05, a: 0.01 });
    },
    v9Level() { Sfx.levelup(); N({ t: 0.42, dur: 0.3, gain: 0.025, type: 'highpass', f0: 5200, a: 0.05 }); },
    save() { O({ dur: 0.14, f0: 660, f1: 700, type: 'sine', gain: 0.045 }); O({ t: 0.12, dur: 0.22, f0: 990, f1: 1000, type: 'sine', gain: 0.04 }); N({ t: 0.02, dur: 0.1, gain: 0.015, type: 'highpass', f0: 4000, a: 0.02 }); },
    alarm() { for (let i = 0; i < 3; i++) { O({ t: i * 0.26, dur: 0.14, f0: 780, f1: 540, type: 'sawtooth', gain: 0.085, lp: 2000 }); O({ t: i * 0.26 + 0.13, dur: 0.14, f0: 540, f1: 780, type: 'sawtooth', gain: 0.085, lp: 2000 }); N({ t: i * 0.26, dur: 0.25, gain: 0.03, type: 'bandpass', f0: 1200, q: 1.6 }); } },
    radio() {
      N({ dur: 0.5, gain: 0.055, type: 'bandpass', f0: 1900, f1: 1200, q: 0.7, a: 0.02 });
      O({ t: 0.08, dur: 0.07, f0: 880, type: 'sine', gain: 0.028 }); O({ t: 0.24, dur: 0.07, f0: 880, type: 'sine', gain: 0.022 });
      for (let i = 0; i < 4; i++) N({ t: 0.05 + i * 0.11, dur: 0.03, gain: 0.05, type: 'bandpass', f0: rnd(1400, 2600), q: 3 });
      N({ t: 0.42, dur: 0.16, gain: 0.035, type: 'bandpass', f0: 1300, f1: 800, q: 1.4 });
    },
    evade() { N({ dur: 0.26, gain: 0.06, type: 'bandpass', f0: 280, f1: 900, q: 1.2, a: 0.06 }); O({ dur: 0.18, f0: 230, f1: 420, type: 'triangle', gain: 0.03, a: 0.05 }); },
    rat() { O({ dur: 0.05, f0: 3300, f1: 2900, type: 'sine', gain: 0.04 }); O({ t: 0.07, dur: 0.045, f0: 3100, f1: 2700, type: 'sine', gain: 0.032 }); N({ t: 0.02, dur: 0.03, gain: 0.03, type: 'bandpass', f0: 4200, q: 3 }); },
    lockTick() { N({ dur: 0.022, gain: 0.08, type: 'bandpass', f0: 4200, q: 6, a: 0.001 }); O({ dur: 0.024, f0: 2500, f1: 2200, type: 'triangle', gain: 0.04 }); },
    lockOk() { M([1200, 1900, 2800], 0, 0.08, 0.055); O({ t: 0.1, dur: 0.16, f0: 880, f1: 1175, type: 'triangle', gain: 0.04 }); O({ t: 0.2, dur: 0.22, f0: 1175, type: 'sine', gain: 0.035 }); },
    lockBad() { M([420, 760, 1140], 0, 0.1, 0.06); O({ dur: 0.16, f0: 150, f1: 92, type: 'sawtooth', gain: 0.05, lp: 520 }); N({ dur: 0.07, gain: 0.06, type: 'bandpass', f0: 700, f1: 400, q: 2 }); },
    merchant() { O({ dur: 0.1, f0: 523, type: 'triangle', gain: 0.045 }); O({ t: 0.11, dur: 0.16, f0: 659, type: 'triangle', gain: 0.04 }); O({ t: 0.11, dur: 0.2, f0: 1318, type: 'sine', gain: 0.014 }); },
    // —— 爆炸 ——
    boom() {
      N({ dur: 0.95, gain: 0.42, type: 'lowpass', f0: 900, f1: 110, q: 0.6, a: 0.004 });
      O({ dur: 0.62, f0: 92, f1: 24, type: 'sine', gain: 0.4, a: 0.004 });
      O({ dur: 0.5, f0: 190, f1: 40, type: 'sawtooth', gain: 0.16, lp: 320 });
      N({ dur: 0.045, gain: 0.3, type: 'highpass', f0: 2800, a: 0.001 });
      N({ t: 0.14, dur: 0.7, gain: 0.14, type: 'bandpass', f0: 1500, f1: 500, q: 1, a: 0.03 });     // 碎片
      for (let i = 0; i < 5; i++) N({ t: rnd(0.2, 0.6), dur: 0.04, gain: 0.07, type: 'bandpass', f0: rnd(1200, 2800), q: 4, pan: rnd(-0.5, 0.5) });
    }
  });

  // ============ 事件挂点：肢解 / 头颅落地 发声（与 v21 物理肢解同步） ============
  try {
    if (typeof v21SpawnGib === 'function') {
      const _gib = v21SpawnGib;
      v21SpawnGib = function (z, kind, opt) {
        try {
          if (kind === 'head') Sfx.headPop();
          else if (kind === 'arm' || kind === 'leg') Sfx.boneCrack();
          else if (kind === 'torso') Sfx.gore();
          else Sfx.gib();
        } catch (e) { }
        return _gib.apply(this, arguments);
      };
    }
  } catch (e) { }

  // ============ 事件挂点：丧尸死亡 / 扑咬 / 受击痛吼 ============
  try {
    if (typeof damageZombie === 'function') {
      const _dz = damageZombie;
      damageZombie = function (z, dmg, kind, crit) {
        const was = z && z.dead;
        const r = _dz.apply(this, arguments);
        try {
          if (!was && z && z.dead) Sfx.zombieDie(z);
          else if (z && !z.dead && kind !== 'gun' && Math.random() < 0.45) Sfx.vocal(z.type, 0.7, Math.max(-0.6, Math.min(0.6, (z.x - P.x) / 5)));
        } catch (e) { }
        return r;
      };
    }
    if (typeof hurtPlayer === 'function') {
      const _hp = hurtPlayer;
      hurtPlayer = function (rawDmg, kind, fromZ, causeTxt) { try { if (fromZ && !fromZ.dead) Sfx.zombieAttack(fromZ.type); } catch (e) { } return _hp.apply(this, arguments); };
    }
  } catch (e) { }

  // ============ 环境音层：风 / 雨 / 室内底噪 / 危险嗡鸣 ============
  function startAmb() {
    const a = ac(); if (!a) return;
    if (V27.amb && V27.ambA === a) return;
    try {
      const ambG = a.createGain(); ambG.gain.value = 0.26; out(a, ambG, 0);
      const src = () => { const s = a.createBufferSource(); s.buffer = nbuf(a); s.loop = true; s.start(0, Math.random()); return s; };
      // 风
      const wf = a.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 230; wf.Q.value = 0.9;
      const wg = a.createGain(); wg.gain.value = 0.0001; const ws = src(); ws.playbackRate.value = 0.7; ws.connect(wf); wf.connect(wg); wg.connect(ambG);
      const wl = a.createOscillator(); wl.frequency.value = 0.09; const wlg = a.createGain(); wlg.gain.value = 150; wl.connect(wlg); wlg.connect(wf.frequency); wl.start();
      const wl2 = a.createOscillator(); wl2.frequency.value = 0.06; const wl2g = a.createGain(); wl2g.gain.value = 0.22; wl2.connect(wl2g); wl2g.connect(wg.gain); wl2.start();
      // 雨
      const rf = a.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1400;
      const rg = a.createGain(); rg.gain.value = 0.0001; const rs = src(); rs.playbackRate.value = 1.4; rs.connect(rf); rf.connect(rg); rg.connect(ambG);
      // 室内底噪（日光灯 / 通风）
      const hg = a.createGain(); hg.gain.value = 0.0001; hg.connect(ambG);
      const h1 = a.createOscillator(); h1.type = 'sine'; h1.frequency.value = 60; const h1g = a.createGain(); h1g.gain.value = 0.05; h1.connect(h1g); h1g.connect(hg); h1.start();
      const h2 = a.createOscillator(); h2.type = 'sawtooth'; h2.frequency.value = 120; const hf = a.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 380; const h2g = a.createGain(); h2g.gain.value = 0.014; h2.connect(hf); hf.connect(h2g); h2g.connect(hg); h2.start();
      const hn = src(); hn.playbackRate.value = 0.5; const hnf = a.createBiquadFilter(); hnf.type = 'lowpass'; hnf.frequency.value = 520; const hng = a.createGain(); hng.gain.value = 0.1; hn.connect(hnf); hnf.connect(hng); hng.connect(hg);
      // 危险低频嗡鸣
      const dg = a.createGain(); dg.gain.value = 0.0001; dg.connect(ambG);
      const d1 = a.createOscillator(); d1.type = 'sawtooth'; d1.frequency.value = 43; const df = a.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 150; const d1g = a.createGain(); d1g.gain.value = 0.16; d1.connect(df); df.connect(d1g); d1g.connect(dg); d1.start();
      const d2 = a.createOscillator(); d2.type = 'sine'; d2.frequency.value = 64.5; const d2g = a.createGain(); d2g.gain.value = 0.1; d2.connect(d2g); d2g.connect(dg); d2.start();
      V27.amb = { ambG, wg, rg, hg, dg }; V27.ambA = a;
    } catch (e) { }
  }
  function v27Tick() {
    try {
      const a = AC; if (!a) return;
      startAmb(); if (!V27.amb) return;
      const playing = (typeof S !== 'undefined') && S && S.phase === 'playing';
      const sc = ((typeof SCENES !== 'undefined') && SCENES[S.sceneId]) || {};
      const indoor = S.sceneId === 'safehouse' || !!sc.interior;
      const wt = sc.weather || 'ember';
      const t = a.currentTime;
      const set = (node, v) => { if (node) node.gain.setTargetAtTime(Math.max(0.0001, v), t, 0.7); };
      const quiet = (playing && !S.panel) ? 1 : 0.3;
      const night = (S.clock != null && (S.clock < 6 * 60 || S.clock > 19 * 60)) ? 1.3 : 1;
      set(V27.amb.wg, (indoor ? 0.032 : 0.055) * night * quiet);   // v25：压低风声底噪（原 0.045/0.085），让 AI 丧尸吼叫/扑咬声在风声之上清晰可辨
      set(V27.amb.rg, (indoor ? 0.012 : (wt === 'storm' ? 0.16 : wt === 'rain' ? 0.10 : 0)) * quiet);
      set(V27.amb.hg, (indoor ? (S.sceneId === 'safehouse' ? 0.26 : 0.42) : 0) * quiet);
      let th = 0; try { if (typeof TH !== 'undefined' && TH) th = TH.v || 0; } catch (e) { }
      set(V27.amb.dg, ((!indoor && playing) ? (0.025 + (th / 100) * 0.14) : 0) * quiet);
      // 丧尸vocals：由最近的存活丧尸发声（声像=方位，音量=距离），追击中更频繁
      if (playing && !S.panel && typeof zombies !== 'undefined' && zombies && zombies.length) {
        if (V27.nextVoc == null) V27.nextVoc = t + 0.6;
        if (t > V27.nextVoc) {
          let best = null, bd = 1e9;
          for (let i = 0; i < zombies.length; i++) { const z = zombies[i]; if (!z || z.dead) continue; const d = Math.abs(z.x - P.x); if (d < bd) { bd = d; best = z; } }
          if (best && bd < 15) {
            const pan = Math.max(-0.8, Math.min(0.8, (best.x - P.x) / 5.5));
            const vol = Math.max(0.3, Math.min(1.1, 1.15 - bd / 15));
            const chasing = best.state === 'chase' || best.state === 'attack' || best.state === 'charge' || best.state === 'scream' || best.state === 'windup';
            Sfx.vocal(best.type, vol * (chasing ? 1.15 : 0.9), pan);
            V27.nextVoc = t + (chasing ? rnd(1.0, 2.2) : rnd(1.8, 4.0));
          } else V27.nextVoc = t + rnd(0.8, 1.6);
        }
      }
      if (playing && !indoor && !S.panel && t > V27.nextMoan) { V27.nextMoan = t + rnd(7, 16); Sfx.distantMoan(); }
      if (playing && S.hp > 0 && S.hp / Math.max(1, S.maxHp) < 0.32 && t > V27.nextBeat) { const k = S.hp / Math.max(1, S.maxHp); V27.nextBeat = t + 0.55 + k * 2.1; Sfx.heartbeat(); }
    } catch (e) { }
  }
  try { setInterval(v27Tick, 280); } catch (e) { }

  // ============ 导出（测试/调试用） ============
  V27.rms = function () {
    try {
      const an = V27.an; if (!an || !V27.rmsBuf) return 0;
      an.getFloatTimeDomainData(V27.rmsBuf); let s = 0; for (let i = 0; i < V27.rmsBuf.length; i++) s += V27.rmsBuf[i] * V27.rmsBuf[i];
      return Math.sqrt(s / V27.rmsBuf.length);
    } catch (e) { return 0; }
  };
  V27.state = function () { try { return { ac: AC ? AC.state : 'none', master: !!V27.master, amb: !!V27.amb, on: V27.on, played: V27.played }; } catch (e) { return { err: 1 }; } };
  V27.mute = function (m) { V27.on = !m; try { if (V27.master) V27.master.gain.setTargetAtTime(m ? 0.0001 : 0.92, AC.currentTime, 0.05); if (V27.amb) V27.amb.ambG.gain.setTargetAtTime(m ? 0.0001 : 0.26, AC.currentTime, 0.1); } catch (e) { } };
  V27.run = function (name) {
    try { if (!Sfx[name]) return 'missing'; Sfx[name](); return 'ok'; } catch (e) { return 'err:' + e.message; }
  };
  V27.ensure = function () { ac(); bus(); startAmb(); };
  try { if (typeof window !== 'undefined' && window.__UC) window.__UC.v27 = V27; } catch (e) { }
})();