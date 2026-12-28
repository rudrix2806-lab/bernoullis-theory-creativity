/* =========================================================
   js/rud.js — Cartoon RUD mascot, SFX synth & clamped UI art
   ========================================================= */
(function () {
  "use strict";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /* ---------------------------------------------------------
     Lightweight Web Audio SFX (muted by default; zero files)
     --------------------------------------------------------- */
  var SFX = {
    enabled: false,
    ctx: null,
    _lastMarble: 0,

    _ensureCtx: function () {
      if (!this.enabled) return null;
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
        } catch (e) {
          return null;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    },

    setEnabled: function (on) {
      this.enabled = !!on;
      if (this.enabled) {
        this._ensureCtx();
        this.pop(560, 0.08, 0.08);
      }
      return this.enabled;
    },

    toggle: function () {
      return this.setEnabled(!this.enabled);
    },

    pop: function (freq, dur, vol) {
      var ctx = this._ensureCtx();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq || 420, now);
      osc.frequency.exponentialRampToValueAtTime((freq || 420) * 1.45, now + (dur || 0.09));
      gain.gain.setValueAtTime(vol || 0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.09));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (dur || 0.09) + 0.02);
    },

    marble: function (idx) {
      if (!this.enabled) return;
      var nowMs = performance.now();
      if (nowMs - this._lastMarble < 58) return;
      this._lastMarble = nowMs;
      var base = 660 + ((idx || 0) % 7) * 75;
      this.pop(base, 0.055, 0.032);
    },

    chime: function () {
      var ctx = this._ensureCtx();
      if (!ctx) return;
      var now = ctx.currentTime;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        var t = now + i * 0.065;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.055, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
      }
    },

    thud: function () {
      var ctx = this._ensureCtx();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    },

    kick: function () {
      var ctx = this._ensureCtx();
      if (!ctx) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.14);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    },

    whoosh: function (dur) {
      var ctx = this._ensureCtx();
      if (!ctx) return;
      var d = dur || 0.28;
      var sampleLen = Math.floor(ctx.sampleRate * d);
      var buffer = ctx.createBuffer(1, sampleLen, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < sampleLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / sampleLen) * Math.PI);
      }
      var src = ctx.createBufferSource();
      src.buffer = buffer;
      var filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(480, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + d);
      filter.Q.value = 1.6;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }
  };

  /* ---------------------------------------------------------
     2-bone analytic IK helper for natural arm reaching
     --------------------------------------------------------- */
  function solveIK(sx, sy, tx, ty, l1, l2, bendDir) {
    var dx = tx - sx;
    var dy = ty - sy;
    var rawD = Math.hypot(dx, dy) || 0.001;
    var maxReach = l1 + l2 - 0.6;
    var minReach = Math.abs(l1 - l2) + 1.0;
    var d = clamp(rawD, minReach, maxReach);
    var cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    var base = Math.atan2(dy, dx);
    var angle = base + Math.acos(cosA) * (bendDir || 1);
    return {
      ex: sx + Math.cos(angle) * l1,
      ey: sy + Math.sin(angle) * l1,
      hx: sx + (dx / rawD) * d,
      hy: sy + (dy / rawD) * d
    };
  }

  /* Classic 2-pass crisp cartoon limb (brown outline + white fill) */
  function strokeLimb(ctx, x1, y1, x2, y2, x3, y3, width, ink) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (x3 !== undefined) {
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
    } else {
      ctx.lineTo(x2, y2);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = width + 5.2;
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = width;
    ctx.stroke();
  }

  /* ---------------------------------------------------------
     RUD Mascot Renderer
     Local origin (0, 0) = ground midpoint between both feet.
     Standing height ≈ 92 units at scale = 1.
     --------------------------------------------------------- */
  var Rud = {
    INK: "#4a3728",

    draw: function (ctx, opts) {
      opts = opts || {};
      var x = opts.x || 0;
      var y = opts.y || 0;
      var scale = opts.scale || 1;
      var facing = opts.facing === -1 ? -1 : 1;
      var pose = opts.pose || "idle";
      var phase = opts.phase || 0;
      var time = opts.time || 0;
      var mood = opts.mood || "happy";
      var squash = opts.squash || 0; // >0 = squished on landing
      var ink = this.INK;

      var sx = scale * (1 + squash * 0.24);
      var sy = scale * (1 - squash * 0.22);

      // Ground contact shadow (hidden while piloting or parachuting)
      if (!opts.noShadow && pose !== "pilot" && pose !== "fall") {
        ctx.save();
        ctx.fillStyle = "rgba(62, 42, 22, 0.18)";
        ctx.beginPath();
        ctx.ellipse(x, y + 1, 20 * sx, 5.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing * sx, sy);

      // Default body posture values
      var bob = 0;
      var torsoTilt = 0;
      var hipY = -28;
      var shoulderY = -50;
      var headY = -71;

      var leftHip = { x: -7, y: hipY };
      var rightHip = { x: 7, y: hipY };
      var leftKnee = { x: -9, y: -14 };
      var rightKnee = { x: 9, y: -14 };
      var leftFoot = { x: -11, y: -3 };
      var rightFoot = { x: 11, y: -3 };

      var leftSh = { x: -11, y: shoulderY };
      var rightSh = { x: 11, y: shoulderY };
      var leftEl = { x: -20, y: -40 };
      var rightEl = { x: 20, y: -40 };
      var leftHand = { x: -20, y: -27 };
      var rightHand = { x: 20, y: -27 };

      if (pose === "idle") {
        bob = Math.sin(time * 3.0) * 1.6;
        hipY += bob;
        shoulderY += bob;
        headY += bob;
        leftHip.y = hipY;
        rightHip.y = hipY;
        leftSh.y = shoulderY;
        rightSh.y = shoulderY;
        leftEl = { x: -21, y: shoulderY + 10 };
        leftHand = { x: -14, y: hipY + 3 };
        rightEl = { x: 21, y: shoulderY + 10 };
        rightHand = { x: 23, y: shoulderY + 21 + Math.sin(time * 3) * 1.5 };
      } else if (pose === "wave") {
        bob = Math.sin(time * 3.6) * 1.8;
        hipY += bob;
        shoulderY += bob;
        headY += bob;
        leftHip.y = rightHip.y = hipY;
        leftSh.y = rightSh.y = shoulderY;
        leftEl = { x: -22, y: shoulderY + 10 };
        leftHand = { x: -14, y: hipY + 2 };
        rightEl = { x: 24, y: shoulderY - 8 };
        rightHand = { x: 29 + Math.sin(time * 9) * 5, y: shoulderY - 24 };
      } else if (pose === "walk") {
        var s = Math.sin(phase);
        var c = Math.cos(phase);
        bob = -Math.abs(s) * 3.6;
        torsoTilt = 0.08;
        hipY += bob;
        shoulderY += bob;
        headY += bob;
        leftHip.y = rightHip.y = hipY;
        leftSh.y = rightSh.y = shoulderY;

        leftFoot = { x: -s * 13, y: -3 - Math.max(0, c) * 7 };
        rightFoot = { x: s * 13, y: -3 - Math.max(0, -c) * 7 };
        leftKnee = { x: lerp(leftHip.x, leftFoot.x, 0.52) + 4, y: lerp(leftHip.y, leftFoot.y, 0.5) - 2 };
        rightKnee = { x: lerp(rightHip.x, rightFoot.x, 0.52) + 4, y: lerp(rightHip.y, rightFoot.y, 0.5) - 2 };

        leftHand = { x: s * 14, y: shoulderY + 20 - Math.abs(s) * 3 };
        rightHand = { x: -s * 14, y: shoulderY + 20 - Math.abs(s) * 3 };
        leftEl = { x: lerp(leftSh.x, leftHand.x, 0.5) - 2, y: shoulderY + 12 };
        rightEl = { x: lerp(rightSh.x, rightHand.x, 0.5) - 2, y: shoulderY + 12 };
      } else if (pose === "stairDown" || pose === "stairUp" || pose === "climb") {
        var st = Math.sin(phase);
        var ct = Math.cos(phase);
        var dir = pose === "stairUp" ? -1 : 1;
        bob = -Math.abs(st) * 3.2;
        torsoTilt = dir > 0 ? 0.14 : 0.16;
        hipY += bob;
        shoulderY += bob;
        headY += bob;
        leftHip.y = rightHip.y = hipY;
        leftSh.y = rightSh.y = shoulderY;

        var liftA = Math.max(0, ct) * 10;
        var liftB = Math.max(0, -ct) * 10;
        leftFoot = { x: -st * 9, y: -3 - liftA + (st > 0 ? 2 : -1) * dir };
        rightFoot = { x: st * 9, y: -3 - liftB + (st < 0 ? 2 : -1) * dir };
        leftKnee = { x: lerp(leftHip.x, leftFoot.x, 0.52) + 7, y: lerp(leftHip.y, leftFoot.y, 0.45) - 4 };
        rightKnee = { x: lerp(rightHip.x, rightFoot.x, 0.52) + 7, y: lerp(rightHip.y, rightFoot.y, 0.45) - 4 };

        // One hand trails handrail gently
        leftEl = { x: -16, y: shoulderY + 12 };
        leftHand = { x: -10 + st * 5, y: shoulderY + 21 };
        rightEl = { x: 20, y: shoulderY + 8 };
        rightHand = { x: 24 + Math.cos(phase) * 4, y: shoulderY + 12 - dir * 5 };
      } else if (pose === "fall") {
        mood = opts.mood || "wow";
        torsoTilt = Math.sin(time * 12) * 0.12;
        leftFoot = { x: -16, y: -9 + Math.sin(time * 18) * 4 };
        rightFoot = { x: 16, y: -6 - Math.sin(time * 18) * 4 };
        leftKnee = { x: -18, y: -19 };
        rightKnee = { x: 17, y: -17 };
        leftEl = { x: -24, y: shoulderY - 10 };
        leftHand = { x: -30, y: shoulderY - 22 + Math.sin(time * 20) * 5 };
        rightEl = { x: 24, y: shoulderY - 10 };
        rightHand = { x: 30, y: shoulderY - 22 - Math.sin(time * 20) * 5 };
      } else if (pose === "point") {
        bob = Math.sin(time * 3.1) * 1.4;
        hipY += bob;
        shoulderY += bob;
        headY += bob;
        leftHip.y = rightHip.y = hipY;
        leftSh.y = rightSh.y = shoulderY;
        leftEl = { x: -23, y: shoulderY + 10 };
        leftHand = { x: -14, y: hipY + 2 };
        rightEl = { x: 23, y: shoulderY + 2 };
        rightHand = { x: 37, y: shoulderY - 8 + Math.sin(time * 4) * 2 };
      } else if (pose === "push") {
        torsoTilt = 0.22;
        leftFoot = { x: -15, y: -3 };
        rightFoot = { x: 12, y: -3 };
        leftKnee = { x: -12, y: -15 };
        rightKnee = { x: 14, y: -15 };
        leftEl = { x: 14, y: shoulderY + 4 };
        rightEl = { x: 18, y: shoulderY + 2 };
        leftHand = { x: 31, y: shoulderY + 1 };
        rightHand = { x: 34, y: shoulderY - 2 };
      } else if (pose === "crank") {
        torsoTilt = 0.1;
        leftEl = { x: -21, y: shoulderY + 10 };
        leftHand = { x: -13, y: hipY + 3 };
        rightEl = { x: 20, y: shoulderY + 5 };
        rightHand = { x: 28 + Math.cos(phase) * 7, y: shoulderY + 4 + Math.sin(phase) * 7 };
      } else if (pose === "kick") {
        var kp = clamp(phase, 0, 1);
        torsoTilt = -0.14 * kp;
        leftFoot = { x: -9, y: -3 };
        leftKnee = { x: -8, y: -15 };
        var swing = Math.sin(kp * Math.PI);
        rightFoot = { x: lerp(-10, 29, kp), y: -3 - swing * 18 };
        rightKnee = { x: lerp(-3, 18, kp), y: -15 - swing * 7 };
        leftEl = { x: -23, y: shoulderY + 7 };
        leftHand = { x: -29, y: shoulderY - 3 };
        rightEl = { x: 21, y: shoulderY + 10 };
        rightHand = { x: 18, y: shoulderY + 20 };
      } else if (pose === "pilot") {
        bob = Math.sin(time * 5) * 1.2;
        hipY += bob;
        shoulderY += bob;
        headY += bob;
        leftSh.y = rightSh.y = shoulderY;
        leftEl = { x: -15, y: shoulderY + 11 };
        leftHand = { x: -1, y: shoulderY + 15 };
        rightEl = { x: 22, y: shoulderY - 6 };
        rightHand = { x: 28 + Math.sin(time * 8) * 4, y: shoulderY - 22 };
      } else if (pose === "parachute") {
        var sw = Math.sin(time * 2.5) * 2.5;
        leftFoot = { x: -11 + sw * 0.6, y: -5 };
        rightFoot = { x: 11 + sw * 0.6, y: -2 };
        leftKnee = { x: -12 + sw * 0.4, y: -16 };
        rightKnee = { x: 10 + sw * 0.4, y: -14 };
        leftEl = { x: -19, y: shoulderY - 12 };
        leftHand = { x: -15, y: shoulderY - 28 };
        rightEl = { x: 19, y: shoulderY - 12 };
        rightHand = { x: 15, y: shoulderY - 28 };
      }

      // Optional IK target for hands (in local space relative to feet, adjusted for facing)
      if (opts.leftTarget) {
        var lt = solveIK(leftSh.x, leftSh.y, opts.leftTarget.x * facing, opts.leftTarget.y, 17, 17, -1);
        leftEl = { x: lt.ex, y: lt.ey };
        leftHand = { x: lt.hx, y: lt.hy };
      }
      if (opts.rightTarget) {
        var rt = solveIK(rightSh.x, rightSh.y, opts.rightTarget.x * facing, opts.rightTarget.y, 17, 17, 1);
        rightEl = { x: rt.ex, y: rt.ey };
        rightHand = { x: rt.hx, y: rt.hy };
      }

      // Back arm & legs
      if (pose !== "pilot") {
        strokeLimb(ctx, leftHip.x, leftHip.y, leftKnee.x, leftKnee.y, leftFoot.x, leftFoot.y, 7.6, ink);
        strokeLimb(ctx, rightHip.x, rightHip.y, rightKnee.x, rightKnee.y, rightFoot.x, rightFoot.y, 7.6, ink);
        // Cute rounded shoes/feet caps
        this._drawFoot(ctx, leftFoot.x + 2.2, leftFoot.y + 0.5, ink);
        this._drawFoot(ctx, rightFoot.x + 2.2, rightFoot.y + 0.5, ink);
      }

      // Upper body tilt group
      ctx.save();
      ctx.translate(0, hipY);
      ctx.rotate(torsoTilt);
      ctx.translate(0, -hipY);

      // Left arm behind torso edge
      strokeLimb(ctx, leftSh.x, leftSh.y, leftEl.x, leftEl.y, leftHand.x, leftHand.y, 6.2, ink);

      // Rounded cute torso
      ctx.beginPath();
      ctx.moveTo(-11, shoulderY - 2);
      ctx.quadraticCurveTo(0, shoulderY - 7, 11, shoulderY - 2);
      ctx.quadraticCurveTo(15, hipY - 6, 11, hipY + 3);
      ctx.quadraticCurveTo(0, hipY + 6, -11, hipY + 3);
      ctx.quadraticCurveTo(-15, hipY - 6, -11, shoulderY - 2);
      ctx.closePath();
      var tg = ctx.createLinearGradient(-12, shoulderY, 12, hipY);
      tg.addColorStop(0, "#ffffff");
      tg.addColorStop(1, "#e5eef6");
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Golden chest badge ("RUD" always un-flipped so readable)
      ctx.save();
      ctx.translate(0, (shoulderY + hipY) * 0.5 + 1);
      ctx.scale(facing, 1);
      ctx.beginPath();
      ctx.roundRect(-10.5, -5.8, 21, 11.6, 3.2);
      ctx.fillStyle = "#ffd65c";
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.font = "900 7.4px 'Nunito','Segoe UI',sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("RUD", 0, 0.4);
      ctx.restore();

      // Right arm in front
      strokeLimb(ctx, rightSh.x, rightSh.y, rightEl.x, rightEl.y, rightHand.x, rightHand.y, 6.2, ink);

      // Head
      ctx.save();
      ctx.translate(0, headY);
      ctx.beginPath();
      ctx.ellipse(0, 0, 21.5, 19, 0, 0, Math.PI * 2);
      var hg = ctx.createRadialGradient(-6, -7, 3, 0, 2, 23);
      hg.addColorStop(0, "#ffffff");
      hg.addColorStop(0.75, "#f7fafd");
      hg.addColorStop(1, "#dfe8f2");
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.9;
      ctx.stroke();

      // Goggle elastic strap
      ctx.fillStyle = "#3f3834";
      ctx.fillRect(-21.2, -7, 42.4, 5.2);

      // Eyes & Blink (slightly forward in facing direction)
      var blinking = (time % 3.7) > 3.55;
      var exOff = 2.2;
      if (blinking) {
        ctx.strokeStyle = "#2b241d";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-9 + exOff, -4);
        ctx.lineTo(-4 + exOff, -4);
        ctx.moveTo(4 + exOff, -4);
        ctx.lineTo(9 + exOff, -4);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#2b241d";
        ctx.beginPath();
        ctx.arc(-6.4 + exOff, -4, 2.7, 0, Math.PI * 2);
        ctx.arc(6.6 + exOff, -4, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-5.6 + exOff, -5, 1.0, 0, Math.PI * 2);
        ctx.arc(7.4 + exOff, -5, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Yellow Safety Goggles frame + glossy translucent sky-blue lens
      ctx.beginPath();
      ctx.roundRect(-14.5 + exOff * 0.55, -11.5, 30.5, 14.2, 6.2);
      ctx.fillStyle = "#f9c438";
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Inner blue lens
      ctx.beginPath();
      ctx.roundRect(-11.2 + exOff * 0.55, -8.8, 24, 9.2, 4.2);
      var lg = ctx.createLinearGradient(0, -9, 0, 1);
      lg.addColorStop(0, "rgba(170, 232, 255, 0.72)");
      lg.addColorStop(1, "rgba(95, 185, 240, 0.42)");
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.strokeStyle = "rgba(50, 95, 128, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glossy diagonal white sheen on goggles
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 2.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-7 + exOff * 0.5, -2.5);
      ctx.lineTo(-2 + exOff * 0.5, -7.2);
      ctx.moveTo(4 + exOff * 0.5, -2.5);
      ctx.lineTo(8 + exOff * 0.5, -7.0);
      ctx.stroke();

      // Expressive Mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.1;
      if (mood === "wow") {
        ctx.beginPath();
        ctx.ellipse(2, 9.2, 4.2, 4.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#c75d4f";
        ctx.fill();
        ctx.stroke();
      } else if (mood === "smile" || mood === "focus") {
        ctx.beginPath();
        ctx.arc(2.2, 6.2, 5.4, 0.25, Math.PI - 0.3);
        ctx.stroke();
      } else {
        // Cheerful open happy D-smile
        ctx.beginPath();
        ctx.moveTo(-4.6, 6.4);
        ctx.lineTo(8.8, 6.4);
        ctx.quadraticCurveTo(8.2, 13.5, 2.1, 13.6);
        ctx.quadraticCurveTo(-4.2, 13.5, -4.6, 6.4);
        ctx.closePath();
        ctx.fillStyle = "#df6e5d";
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore(); // head
      ctx.restore(); // torso tilt
      ctx.restore(); // RUD root
    },

    _drawFoot: function (ctx, x, y, ink) {
      ctx.beginPath();
      ctx.ellipse(x, y, 6.4, 3.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  };

  /* ---------------------------------------------------------
     Shared UI Art Helpers (cream pointer labels, dust burst,
     glass pipe tube, brass flange) — clamped safely on screen
     --------------------------------------------------------- */
  var UIArt = {
    INK: "#4a3728",

    drawPointerLabel: function (ctx, opts) {
      // opts: { text, lx, ly, tx, ty, viewW, viewH, fontSize, align }
      var text = opts.text || "";
      var fs = opts.fontSize || 14;
      ctx.save();
      ctx.font = "800 " + fs + "px 'Nunito','Segoe UI',sans-serif";
      var tw = ctx.measureText(text).width;
      var padX = 11;
      var h = Math.round(fs * 1.9);
      var w = Math.ceil(tw + padX * 2);

      var viewW = opts.viewW || 1200;
      var viewH = opts.viewH || 700;
      var margin = 10;

      // Center box around (lx, ly), then clamp inside viewport bounds
      var bx = clamp(opts.lx - w / 2, margin, Math.max(margin, viewW - w - margin));
      var by = clamp(opts.ly - h / 2, margin, Math.max(margin, viewH - h - margin));

      // Pointer line from box edge to target point
      if (typeof opts.tx === "number" && typeof opts.ty === "number") {
        var cx = clamp(opts.tx, bx + 8, bx + w - 8);
        var cy = clamp(opts.ty, by + 4, by + h - 4);
        ctx.strokeStyle = this.INK;
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(opts.tx, opts.ty);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(opts.tx, opts.ty, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = "#ffe59a";
        ctx.fill();
        ctx.strokeStyle = this.INK;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Soft pill shadow
      ctx.fillStyle = "rgba(64, 42, 22, 0.16)";
      ctx.beginPath();
      ctx.roundRect(bx, by + 2.5, w, h, 9);
      ctx.fill();

      // Cream label body
      ctx.fillStyle = opts.bg || "#fff4dc";
      ctx.strokeStyle = opts.border || this.INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = opts.color || this.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx + w / 2, by + h / 2 + 0.5);
      ctx.restore();
    },

    drawRoomTag: function (ctx, x, y, text, fontSize, padX) {
      var fs = fontSize || 15;
      ctx.save();
      ctx.font = "900 " + fs + "px 'Nunito','Segoe UI',sans-serif";
      var tw = ctx.measureText(text).width;
      var w = tw + (padX || 12) * 2;
      var h = fs * 1.85;
      ctx.fillStyle = "rgba(60,40,20,0.18)";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2 + 2.5, w, h, 9);
      ctx.fill();
      ctx.fillStyle = "#fff5df";
      ctx.strokeStyle = this.INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2, w, h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = this.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    },

    drawBurst: function (ctx, x, y, progress, text, viewW, viewH) {
      if (progress <= 0 || progress >= 1) return;
      var ease = 1 - Math.pow(1 - progress, 3);
      var alpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);

      // Dust puffs
      for (var i = 0; i < 6; i++) {
        var ang = (i / 6) * Math.PI + Math.PI;
        var dist = 14 + ease * 42;
        var px = x + Math.cos(ang) * dist * 1.25;
        var py = y + Math.sin(ang) * dist * 0.4;
        var r = (1 - progress * 0.6) * (9 + (i % 2) * 4);
        ctx.fillStyle = "rgba(255, 248, 232, 0.9)";
        ctx.strokeStyle = "rgba(130, 108, 88, 0.45)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2, r), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Clamped comic pop text (e.g. "धड़ाम!")
      if (text) {
        var sc = 0.75 + Math.sin(Math.min(1, progress * 2.2) * Math.PI * 0.5) * 0.35;
        var tx = clamp(x, 65, (viewW || 1200) - 65);
        var ty = clamp(y - 36 - ease * 26, 36, (viewH || 700) - 36);
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);
        ctx.font = "900 24px 'Nunito','Noto Sans Devanagari','Segoe UI',sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#4a3728";
        ctx.strokeText(text, 0, 0);
        ctx.fillStyle = "#ffd95c";
        ctx.fillText(text, 0, 0);
      }
      ctx.restore();
    },

    drawBrassFlange: function (ctx, x, cy, halfH, thick) {
      var th = thick || 14;
      ctx.save();
      var g = ctx.createLinearGradient(x, cy - halfH, x, cy + halfH);
      g.addColorStop(0, "#ffe494");
      g.addColorStop(0.28, "#e3b046");
      g.addColorStop(0.7, "#b68029");
      g.addColorStop(1, "#e8bd59");
      ctx.fillStyle = g;
      ctx.strokeStyle = this.INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(x - th / 2, cy - halfH, th, halfH * 2, 5);
      ctx.fill();
      ctx.stroke();

      // Tiny rivets
      var dots = [-0.72, -0.32, 0.32, 0.72];
      ctx.fillStyle = "#fff1be";
      for (var i = 0; i < dots.length; i++) {
        ctx.beginPath();
        ctx.arc(x, cy + halfH * dots[i], 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawGlassShell: function (ctx, x, y, w, h, radius) {
      var r = radius || 0;
      ctx.save();
      var sheen = ctx.createLinearGradient(x, y, x, y + h);
      sheen.addColorStop(0, "rgba(255,255,255,0.52)");
      sheen.addColorStop(0.2, "rgba(220,246,255,0.18)");
      sheen.addColorStop(0.72, "rgba(180,228,248,0.12)");
      sheen.addColorStop(1, "rgba(255,255,255,0.34)");
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();

      // Crisp glossy top highlight streak
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = Math.max(2, Math.min(4.5, h * 0.08));
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + 8, y + Math.max(6, h * 0.14));
      ctx.lineTo(x + w - 8, y + Math.max(6, h * 0.14));
      ctx.stroke();

      // Outline
      ctx.strokeStyle = this.INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.stroke();
      ctx.restore();
    }
  };

  window.SFX = SFX;
  window.Rud = Rud;
  window.UIArt = UIArt;
})();
