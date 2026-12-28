(function () {
  "use strict";

  /* ===== LIGHTWEIGHT OPTIONAL SOUND ENGINE ===== */
  const LabSound = {
    enabled: false,
    ctx: null,
    ensure() {
      if (!this.enabled) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensure();
        this.click();
      }
      return this.enabled;
    },
    click(freq = 520) {
      try {
        const c = this.ensure(); if (!c) return;
        const o = c.createOscillator(), g = c.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(freq, c.currentTime);
        o.frequency.exponentialRampToValueAtTime(freq * 0.6, c.currentTime + 0.06);
        g.gain.setValueAtTime(0.08, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.07);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.075);
      } catch (e) {}
    },
    thud() {
      try {
        const c = this.ensure(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(145, t);
        o.frequency.exponentialRampToValueAtTime(34, t + 0.24);
        g.gain.setValueAtTime(0.28, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.28);
      } catch (e) {}
    },
    chime(freq = 680) {
      try {
        const c = this.ensure(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.045, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.19);
      } catch (e) {}
    },
    whoosh(dur = 0.28) {
      try {
        const c = this.ensure(); if (!c) return;
        const len = Math.floor(c.sampleRate * dur);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = c.createBufferSource(); src.buffer = buf;
        const f = c.createBiquadFilter(); f.type = "bandpass";
        f.frequency.setValueAtTime(420, c.currentTime);
        f.frequency.exponentialRampToValueAtTime(1500, c.currentTime + dur * 0.6);
        const g = c.createGain(); g.gain.setValueAtTime(0.11, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        src.connect(f); f.connect(g); g.connect(c.destination); src.start();
      } catch (e) {}
    },
    sweep() {
      try {
        const c = this.ensure(); if (!c) return;
        const t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
        o.type = "sawtooth"; o.frequency.setValueAtTime(110, t);
        o.frequency.exponentialRampToValueAtTime(220, t + 0.55);
        f.type = "lowpass"; f.frequency.setValueAtTime(300, t);
        f.frequency.exponentialRampToValueAtTime(1400, t + 0.45);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.18);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.92);
      } catch (e) {}
    }
  };

  /* ===== SHARED MATH & VECTOR HELPERS ===== */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOut = (t) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  };
  const easeOutBounce = (t) => {
    let x = clamp(t, 0, 1);
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  };

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw = 2.5, head = 9) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = lw; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawDust(ctx, x, y, p, spread = 46) {
    if (p <= 0 || p >= 1) return;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.65;
    ctx.fillStyle = "#cbd5e1";
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const dir = i < 0 ? -1 : 1;
      const mag = Math.abs(i);
      const px = x + dir * (10 + p * spread * (0.45 + mag * 0.25));
      const py = y - 3 - p * (8 + mag * 5) + p * p * 10;
      const r = (4 + mag * 2.2) * (1 - p * 0.45);
      ctx.beginPath(); ctx.arc(px, py, Math.max(1, r), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBurstText(ctx, x, y, text, p, color = "#ffe08a") {
    if (p <= 0 || p >= 1) return;
    const sc = p < 0.2 ? lerp(0.2, 1.15, p / 0.2) : lerp(1.15, 1.0, (p - 0.2) / 0.8);
    const al = p > 0.7 ? (1 - p) / 0.3 : 1;
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = clamp(al, 0, 1);
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? 54 : 35;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad * 1.15, Math.sin(a) * rad * 0.65);
      else ctx.lineTo(Math.cos(a) * rad * 1.15, Math.sin(a) * rad * 0.65);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(245, 158, 11, 0.25)";
    ctx.strokeStyle = "#f5b942"; ctx.lineWidth = 2.5;
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 1);
    ctx.restore();
  }

  function drawBubble(ctx, x, y, text, dir = "center") {
    ctx.save();
    ctx.font = "700 14px system-ui, sans-serif";
    const tw = ctx.measureText(text).width;
    const bw = Math.max(76, tw + 26), bh = 32;
    let bx = x - bw / 2;
    if (dir === "left") bx = x - bw + 20;
    if (dir === "right") bx = x - 20;
    const by = y - bh - 12;
    ctx.fillStyle = "rgba(15, 22, 34, 0.96)";
    ctx.strokeStyle = "#f5b942"; ctx.lineWidth = 2;
    roundRect(ctx, bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 6, by + bh - 1);
    ctx.lineTo(x, by + bh + 9);
    ctx.lineTo(x + 6, by + bh - 1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe08a";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  /* ===== MAIN RUD STICKMAN HOST ===== */
  function draw(ctx, opts = {}) {
    const {
      x = 120, y = 260, scale = 1, pose = "idle", time = 0,
      facing = 1, goggles = true, tag = true, speech = "",
      squash = 0, tilt = 0, showDizzy = false
    } = opts;

    const blinkCycle = time % 3.6;
    const isBlinking = pose === "fall" ? false : (blinkCycle > 3.44 && blinkCycle < 3.59);
    const breath = pose === "sit" ? 0 : Math.sin(time * 3.2) * 1.4;
    const sqX = 1 + squash * 0.28;
    const sqY = 1 - squash * 0.24;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * sqX, scale * sqY);
    if (tilt) ctx.rotate(tilt);

    /* Parachute canopy when pose === 'parachute' */
    if (pose === "parachute") {
      ctx.save();
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-16, -68); ctx.lineTo(-48, -112);
      ctx.moveTo(16, -68); ctx.lineTo(48, -112);
      ctx.moveTo(-16, -68); ctx.lineTo(-16, -114);
      ctx.moveTo(16, -68); ctx.lineTo(16, -114);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -112, 52, Math.PI, 0, false);
      ctx.quadraticCurveTo(32, -104, 18, -112);
      ctx.quadraticCurveTo(0, -103, -18, -112);
      ctx.quadraticCurveTo(-32, -104, -52, -112);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-50, -162, 50, -112);
      grad.addColorStop(0, "#d97706"); grad.addColorStop(0.5, "#ffe08a"); grad.addColorStop(1, "#b45309");
      ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    const dir = facing >= 0 ? 1 : -1;
    let hipX = 0, hipY = -28 + breath * 0.4;
    let shX = 0, shY = -52 + breath;
    let lFoot = [-9, 0], rFoot = [9, 0];
    let lKnee = [-6, -14], rKnee = [6, -14];
    let lHand = [-14, -34 + breath], rHand = [14, -34 + breath];

    if (pose === "wave") {
      rHand = [dir * 20, -68 + Math.sin(time * 10) * 6];
      lHand = [-dir * 14, -33 + breath];
    } else if (pose === "point") {
      rHand = [dir * 28, -50 + Math.sin(time * 4) * 2];
      lHand = [-dir * 13, -34];
    } else if (pose === "push") {
      shX = dir * 9; shY = -49;
      lFoot = [-dir * 12, 0]; rFoot = [dir * 11, 0];
      lHand = [dir * 28, -46]; rHand = [dir * 30, -39];
    } else if (pose === "pull") {
      shX = -dir * 9; shY = -49;
      lFoot = [-dir * 10, 0]; rFoot = [dir * 13, 0];
      lHand = [dir * 18, -44]; rHand = [dir * 22, -37];
    } else if (pose === "fall") {
      lHand = [-22, -68]; rHand = [22, -66];
      lFoot = [-14, -6]; rFoot = [15, -3];
      lKnee = [-12, -18]; rKnee = [12, -16];
    } else if (pose === "dizzy") {
      shX = Math.sin(time * 6) * 4; shY = -50;
      lHand = [-17, -40]; rHand = [17, -40];
    } else if (pose === "climb") {
      const s = Math.sin(time * 8);
      lFoot = [-8, -2 + Math.max(0, s) * -10];
      rFoot = [8, -2 + Math.max(0, -s) * -10];
      lKnee = [-9, -15 + Math.max(0, s) * -6];
      rKnee = [9, -15 + Math.max(0, -s) * -6];
      lHand = [-14, -56 + s * 10];
      rHand = [14, -56 - s * 10];
    } else if (pose === "parachute") {
      lHand = [-16, -68]; rHand = [16, -68];
      lFoot = [-8, -2 + Math.sin(time * 4) * 3];
      rFoot = [8, -2 - Math.sin(time * 4) * 3];
    } else if (pose === "cheer") {
      lHand = [-20, -72 + Math.sin(time * 9) * 3];
      rHand = [20, -72 - Math.sin(time * 9) * 3];
    } else if (pose === "sit") {
      hipY = -18; shY = -42;
      lKnee = [dir * 14, -15]; rKnee = [dir * 18, -14];
      lFoot = [dir * 20, -3]; rFoot = [dir * 24, -2];
      lHand = [dir * 16, -34]; rHand = [dir * 20, -37];
    }

    const headX = shX + (pose === "dizzy" ? Math.sin(time * 5) * 2.5 : 0);
    const headY = shY - 14.5;

    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "#f1f5f9"; ctx.lineWidth = 3.6;

    /* Legs */
    ctx.beginPath();
    ctx.moveTo(hipX, hipY); ctx.lineTo(lKnee[0], lKnee[1]); ctx.lineTo(lFoot[0], lFoot[1]);
    ctx.moveTo(hipX, hipY); ctx.lineTo(rKnee[0], rKnee[1]); ctx.lineTo(rFoot[0], rFoot[1]);
    ctx.stroke();

    /* Shoes */
    ctx.fillStyle = "#f5b942";
    ctx.beginPath(); ctx.ellipse(lFoot[0] + dir * 2, lFoot[1], 5.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(rFoot[0] + dir * 2, rFoot[1], 5.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();

    /* Torso */
    ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shX, shY); ctx.stroke();

    /* Arms */
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(shX, shY + 3); ctx.lineTo(lHand[0], lHand[1]);
    ctx.moveTo(shX, shY + 3); ctx.lineTo(rHand[0], rHand[1]);
    ctx.stroke();

    /* Head */
    ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(headX, headY, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    /* Goggles */
    if (goggles) {
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(headX - 12.5, headY - 2); ctx.lineTo(headX + 12.5, headY - 2); ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
      ctx.strokeStyle = "#f5b942"; ctx.lineWidth = 1.9;
      const gx = headX + dir * 1.5;
      ctx.beginPath(); ctx.arc(gx - 4.4, headY - 2, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(gx + 4.4, headY - 2, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx - 6, headY - 4); ctx.lineTo(gx - 3, headY - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx + 2.8, headY - 4); ctx.lineTo(gx + 5.8, headY - 1); ctx.stroke();
    }

    /* Eyes (auto blink) */
    const ex = headX + dir * 1.5;
    if (isBlinking || pose === "dizzy") {
      ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 6, headY - 2); ctx.lineTo(ex - 2.6, headY - 2);
      ctx.moveTo(ex + 2.6, headY - 2); ctx.lineTo(ex + 6, headY - 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex - 4.3, headY - 2, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 4.3, headY - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    /* Smile / O-mouth */
    ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (pose === "fall") {
      ctx.arc(ex, headY + 5.2, 2.3, 0, Math.PI * 2);
    } else if (pose === "dizzy") {
      ctx.moveTo(ex - 3.5, headY + 5.5); ctx.quadraticCurveTo(ex, headY + 3, ex + 3.5, headY + 5.5);
    } else {
      ctx.arc(ex, headY + 3.5, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();

    /* Dizzy orbiting stars */
    if (showDizzy || pose === "dizzy") {
      for (let i = 0; i < 3; i++) {
        const a = time * 5.2 + (i * Math.PI * 2) / 3;
        const sx = headX + Math.cos(a) * 18;
        const sy = headY - 19 + Math.sin(a) * 5;
        ctx.fillStyle = i % 2 === 0 ? "#ffe08a" : "#34d399";
        ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* Bouncing RUD name tag */
    if (tag) {
      const tb = Math.sin(time * 7.2) * 1.8;
      const tx = shX + dir * 2, ty = shY + 12 + tb;
      ctx.fillStyle = "#f5b942"; ctx.strokeStyle = "#111827"; ctx.lineWidth = 1.2;
      roundRect(ctx, tx - 14, ty - 6, 28, 12, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#111827";
      ctx.font = "900 7.8px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("RUD", tx, ty + 0.5);
    }

    ctx.restore();

    if (speech) {
      drawBubble(ctx, x, y - (pose === "sit" ? 72 : 84) * scale, speech, "center");
    }
  }

  window.LabSound = LabSound;
  window.RUD = {
    draw, drawBubble, drawDust, drawBurstText, drawArrow, roundRect,
    clamp, lerp, easeOutCubic, easeInOut, easeOutBounce
  };
})();
