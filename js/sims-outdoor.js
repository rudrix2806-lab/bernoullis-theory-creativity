/* =========================================================
   js/sims-outdoor.js — 5 Full-Screen Outdoor Applications
   + Daylight 3D Aeroplane Wing Drag-to-Rotate Popup
   ========================================================= */
(function () {
  "use strict";

  var INK = "#4a3728";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function drawSkyBackdrop(ctx, w, h, time, stormy) {
    var g = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    if (stormy) {
      g.addColorStop(0, "#7594ad");
      g.addColorStop(0.6, "#a4bccf");
      g.addColorStop(1, "#cbdce8");
    } else {
      g.addColorStop(0, "#8ed0f7");
      g.addColorStop(0.6, "#c8ecff");
      g.addColorStop(1, "#e8f7ff");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft clouds
    var drift = (time * (stormy ? 34 : 12)) % (w + 260);
    ctx.fillStyle = stormy ? "rgba(182, 198, 212, 0.85)" : "rgba(255,255,255,0.9)";
    [
      { x: drift - 120, y: h * 0.16, s: 1.0 },
      { x: (drift + w * 0.48) % (w + 260) - 120, y: h * 0.24, s: 0.78 }
    ].forEach(function (c) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.s, c.s);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.arc(28, -10, 32, 0, Math.PI * 2);
      ctx.arc(60, -2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Distant hills
    ctx.fillStyle = stormy ? "#78a66e" : "#aae092";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.28, h * 0.62, w * 0.56, h * 0.73);
    ctx.quadraticCurveTo(w * 0.82, h * 0.60, w, h * 0.71);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Grass lawn
    var groundY = h * 0.78;
    var gg = ctx.createLinearGradient(0, groundY, 0, h);
    gg.addColorStop(0, stormy ? "#6da653" : "#8fd665");
    gg.addColorStop(1, stormy ? "#578c41" : "#6db548");
    ctx.fillStyle = gg;
    ctx.fillRect(0, groundY, w, h - groundY);
    return groundY;
  }

  function drawStreamLine(ctx, x1, x2, yBase, amp, time, speed, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 3.4;
    ctx.lineCap = "round";
    var off = (time * speed * 45) % 90;
    ctx.setLineDash([44, 46]);
    ctx.lineDashOffset = -off;
    ctx.beginPath();
    ctx.moveTo(x1, yBase);
    ctx.quadraticCurveTo((x1 + x2) / 2, yBase + amp, x2, yBase);
    ctx.stroke();
    ctx.restore();
  }

  var OutdoorSims = {
    /* 1) AEROPLANE WING — Open-top cartoon jet lifting off mini runway */
    drawPlane: function (ctx, w, h, time, val) {
      var v = clamp(val || 8, 1, 10);
      var art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);

      // Tiny corner of house on far right for spatial continuity
      ctx.save();
      ctx.fillStyle = "#efe0c4";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(w - 58, groundY - 90, 80, 90);
      ctx.strokeRect(w - 58, groundY - 90, 80, 90);
      ctx.fillStyle = "#d95d39";
      ctx.beginPath();
      ctx.moveTo(w - 72, groundY - 90);
      ctx.lineTo(w - 14, groundY - 138);
      ctx.lineTo(w + 30, groundY - 90);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Garden mini runway
      ctx.fillStyle = "#7a848a";
      ctx.fillRect(0, groundY, w, 46);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.setLineDash([28, 22]);
      ctx.lineDashOffset = time * (40 + v * 28);
      ctx.beginPath();
      ctx.moveTo(0, groundY + 23);
      ctx.lineTo(w, groundY + 23);
      ctx.stroke();
      ctx.setLineDash([]);

      // Plane lift height responds directly to Air Speed slider
      var liftFrac = (v - 1) / 9;
      var px = safeW * 0.48;
      var py = groundY - 38 - liftFrac * (h * 0.25) + Math.sin(time * 2.4) * 5;
      var tilt = -0.06 - liftFrac * 0.14;

      // Fast green air on top / slow blue air below
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.84, py - 58, -56, time, 2.2 + v * 0.55, "#26ad6b", 4);
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.84, py - 78, -64, time + 0.3, 2.2 + v * 0.55, "#42c789", 3.2);
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.84, py + 44, 14, time, 0.9 + v * 0.2, "#358be0", 3.6);
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.84, py + 62, 10, time + 0.4, 0.9 + v * 0.2, "#5fa8ed", 3.0);

      // Upward golden lift arrow above wing
      var arrowH = 42 + liftFrac * 52;
      ctx.save();
      ctx.fillStyle = "#ffd954";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(px + 22, py - 24);
      ctx.lineTo(px + 22, py - 24 - arrowH);
      ctx.lineTo(px + 8, py - 24 - arrowH);
      ctx.lineTo(px + 30, py - 50 - arrowH);
      ctx.lineTo(px + 52, py - 24 - arrowH);
      ctx.lineTo(px + 38, py - 24 - arrowH);
      ctx.lineTo(px + 38, py - 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Cute chunky cartoon aeroplane + RUD waving in cockpit
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tilt);

      // Exhaust puff
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      for (var p = 0; p < 3; p++) {
        var r = 12 + p * 5 + Math.sin(time * 8 + p) * 2;
        ctx.beginPath();
        ctx.arc(-112 - p * 24, 6 + Math.sin(time * 6 + p) * 4, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tail fin
      ctx.fillStyle = "#ffd154";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-78, -6);
      ctx.lineTo(-108, -56);
      ctx.lineTo(-68, -48);
      ctx.lineTo(-54, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // RUD in open cockpit
      window.Rud.draw(ctx, {
        x: -8,
        y: 26,
        scale: 0.72,
        facing: 1,
        pose: "pilot",
        time: time,
        mood: "happy",
        noShadow: true
      });

      // Main fuselage
      ctx.fillStyle = "#fff8e8";
      ctx.beginPath();
      ctx.ellipse(0, 0, 96, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Yellow stripe & nose
      ctx.fillStyle = "#ffd154";
      ctx.beginPath();
      ctx.ellipse(76, 0, 22, 18, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
      ctx.stroke();

      // Curved aerofoil wing
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(-36, 6);
      ctx.quadraticCurveTo(10, -14, 58, 8);
      ctx.lineTo(18, 22);
      ctx.lineTo(-36, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Windshield
      ctx.fillStyle = "rgba(160, 232, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(14, -20, 16, Math.PI, -0.15);
      ctx.lineTo(28, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Crisp short labels
      art.drawPointerLabel(ctx, { text: "Fast Air", lx: safeW * 0.28, ly: py - 98, tx: safeW * 0.36, ty: py - 84, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Low Pressure", lx: safeW * 0.64, ly: py - 74, tx: px + 26, ty: py - 38, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Upward Lift", lx: px + 106, ly: py - 42 - arrowH, tx: px + 38, ty: py - 34 - arrowH, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Slow Air", lx: safeW * 0.30, ly: py + 84, tx: safeW * 0.36, ty: py + 58, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "High Pressure", lx: safeW * 0.64, ly: py + 82, tx: px + 16, ty: py + 34, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* 2) ATOMIZER / SPRAY — Garden patio table with perfume bottle */
    drawSpray: function (ctx, w, h, time, val) {
      var v = clamp(val || 7, 1, 10);
      var art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);

      var tx = safeW * 0.48;
      var tableY = groundY - 68;
      // Patio wooden table
      ctx.fillStyle = "#b87c4b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(tx - 14, tableY, 28, 76);
      ctx.strokeRect(tx - 14, tableY, 28, 76);
      ctx.fillStyle = "#cf925d";
      ctx.beginPath();
      ctx.ellipse(tx, tableY, 128, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bottle glass body
      var botY = tableY - 64;
      ctx.fillStyle = "rgba(255, 224, 130, 0.85)";
      ctx.beginPath();
      ctx.arc(tx, botY + 8, 56, 0, Math.PI * 2);
      ctx.fill();
      art.drawGlassShell(ctx, tx - 58, botY - 48, 116, 112, 56);

      // Rising vertical tube inside bottle
      var pulse = Math.abs(Math.sin(time * (2.5 + v * 0.35)));
      ctx.fillStyle = "#ffe58a";
      ctx.fillRect(tx - 6, botY - 82, 12, 118);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(tx - 6, botY - 82, 12, 118);

      // Squeeze rubber bulb on left
      var sq = 1 - pulse * 0.25 * (v / 10);
      ctx.fillStyle = "#e06d7d";
      ctx.beginPath();
      ctx.ellipse(tx - 78, botY - 76, 30 * sq, 22 / Math.max(0.8, sq), -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tx - 50, botY - 76);
      ctx.lineTo(tx + 18, botY - 76);
      ctx.stroke();

      // Fine golden mist spray cone
      for (var i = 0; i < 18; i++) {
        var frac = ((time * (0.9 + v * 0.14) + i * 0.08) % 1);
        var mx = tx + 22 + frac * (140 + v * 10);
        var my = botY - 76 + (Math.sin(i * 11.3) * 44) * frac;
        ctx.fillStyle = "rgba(255, 220, 115, " + (1 - frac) * 0.85 + ")";
        ctx.beginPath();
        ctx.arc(mx, my, 4 + frac * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      art.drawPointerLabel(ctx, { text: "Squeeze Bulb", lx: tx - 110, ly: botY - 122, tx: tx - 86, ty: botY - 88, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Fast Air", lx: tx, ly: botY - 128, tx: tx, ty: botY - 84, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Fine Mist", lx: tx + 135, ly: botY - 126, tx: tx + 100, ty: botY - 82, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Rising Liquid", lx: tx + 86, ly: botY + 12, tx: tx + 8, ty: botY + 12, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* 3) TIN ROOF — Stormy wind lifting corrugated shed roof */
    drawRoof: function (ctx, w, h, time, val) {
      var v = clamp(val || 7, 1, 10);
      var art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, true);
      var windFrac = (v - 1) / 9;

      // Diagonal rain streaks
      ctx.strokeStyle = "rgba(220, 240, 255, 0.55)";
      ctx.lineWidth = 2;
      var rCount = 14 + v * 3;
      for (var r = 0; r < rCount; r++) {
        var rx = ((r * 87 + time * (160 + v * 38)) % (w + 120)) - 60;
        var ry = ((r * 63 + time * 420) % groundY);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 14 - v * 1.4, ry + 24);
        ctx.stroke();
      }

      var sx = safeW * 0.48 - 115;
      var sw = 230;
      var sh = 165;
      var sy = groundY - sh;

      // Wooden shed body
      ctx.fillStyle = "#b98050";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.fillStyle = "#8a5a32";
      ctx.fillRect(sx + sw / 2 - 34, sy + 52, 68, sh - 52);
      ctx.strokeRect(sx + sw / 2 - 34, sy + 52, 68, sh - 52);

      // Lifting tin roof
      var lift = windFrac * 42 + Math.sin(time * (6 + v)) * (1.5 + windFrac * 4);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.04 - lift * 0.008);
      ctx.fillStyle = "#bccad4";
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(sw + 24, 0);
      ctx.lineTo(sw + 6, -34);
      ctx.lineTo(-6, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Stormy fast wind arrows above roof
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.86, sy - 64, -18, time, 2.5 + v * 0.65, "#2ec4d6", 4.5);
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.86, sy - 92, -22, time + 0.35, 2.5 + v * 0.65, "#68e1f0", 3.6);

      art.drawPointerLabel(ctx, { text: "Fast Wind (Low Pressure)", lx: safeW * 0.48, ly: sy - 118, tx: safeW * 0.48, ty: sy - 86, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Calm Air (High Pressure)", lx: sx + sw / 2, ly: sy + 96, tx: sx + sw / 2, ty: sy + 42, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Roof Lifts Up", lx: sx + sw + 62, ly: sy - 26 - lift * 0.6, tx: sx + sw + 10, ty: sy - 16 - lift * 0.5, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* 4) SPINNING BALL — RUD kicks soccer ball curving into goal */
    drawBall: function (ctx, w, h, time, spinVal, kickTime) {
      var sp = clamp(spinVal || 7, 1, 10);
      var art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);

      // Football field lines
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 4;
      ctx.strokeRect(safeW * 0.08, groundY + 10, safeW * 0.84, h - groundY - 24);

      // Goal net on right
      var gx = safeW * 0.78;
      var gy = groundY - 120;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.strokeRect(gx, gy, 72, 132);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      for (var nx = gx + 14; nx < gx + 70; nx += 14) {
        ctx.beginPath(); ctx.moveTo(nx, gy); ctx.lineTo(nx, gy + 132); ctx.stroke();
      }
      for (var ny = gy + 18; ny < gy + 130; ny += 18) {
        ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx + 72, ny); ctx.stroke();
      }

      // Kick trajectory cycle (loops gently or resets on Kick button)
      var kt = typeof kickTime === "number" ? clamp(kickTime, 0, 1.35) : ((time % 2.4) / 1.4);
      var p = clamp(kt / 1.15, 0, 1);
      var bx0 = safeW * 0.24, by0 = groundY + 4;
      var curve = 48 + sp * 11;
      var bx = bx0 + (gx + 26 - bx0) * p;
      var by = by0 + (gy + 46 - by0) * p - Math.sin(p * Math.PI) * curve;

      // Dashed golden arc path
      ctx.save();
      ctx.setLineDash([9, 8]);
      ctx.strokeStyle = "#ffd95c";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.quadraticCurveTo((bx0 + gx) / 2, by0 - curve * 1.65, gx + 26, gy + 46);
      ctx.stroke();
      ctx.restore();

      // Animated RUD kicking
      window.Rud.draw(ctx, {
        x: bx0 - 46,
        y: groundY + 12,
        scale: clamp(h / 520, 0.78, 1.3),
        facing: 1,
        pose: p < 0.35 ? "kick" : "idle",
        phase: clamp(p * 3, 0, 1),
        time: time,
        mood: "happy"
      });

      // Spinning soccer ball
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(time * (4 + sp * 2.1));
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2b2b2b";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.arc(14, 0, 4.5, 0, Math.PI * 2);
      ctx.arc(-14, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      art.drawPointerLabel(ctx, { text: "Ball Spin", lx: bx, ly: by - 44, tx: bx, ty: by - 22, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Curved Path", lx: safeW * 0.50, ly: groundY - curve - 32, tx: safeW * 0.50, ty: groundY - curve * 0.78, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* 5) PARACHUTE LANDING — Soft descent onto garden target pad */
    drawLanding: function (ctx, w, h, time, dropProg) {
      var art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);

      var cx = safeW * 0.52;
      var padY = groundY + 26;
      // Target pad
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, padY, 92, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e05a47";
      ctx.beginPath(); ctx.ellipse(cx, padY, 62, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.ellipse(cx, padY, 32, 8, 0, 0, Math.PI * 2); ctx.fill();

      var p = clamp(typeof dropProg === "number" ? dropProg : ((time % 4.5) / 3.2), 0, 1);
      var ease = 1 - Math.pow(1 - p, 2.2);
      var ry = h * 0.22 + (padY - h * 0.22) * ease;
      var sway = p < 0.98 ? Math.sin(time * 2.5) * 18 * (1 - p) : 0;

      if (p < 0.98) {
        // Golden canopy + lines
        var canopyY = ry - 118;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + sway - 46, canopyY);
        ctx.lineTo(cx + sway - 12, ry - 60);
        ctx.moveTo(cx + sway + 46, canopyY);
        ctx.lineTo(cx + sway + 12, ry - 60);
        ctx.stroke();

        ctx.fillStyle = "#ffd154";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx + sway, canopyY, 52, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        art.drawPointerLabel(ctx, { text: "Air Drag", lx: cx + sway + 92, ly: canopyY - 12, tx: cx + sway + 44, ty: canopyY - 22, viewW: safeW, viewH: h, fontSize: 13 });
      }

      window.Rud.draw(ctx, {
        x: cx + sway,
        y: ry,
        scale: clamp(h / 520, 0.8, 1.32),
        facing: 1,
        pose: p < 0.98 ? "parachute" : "wave",
        time: time,
        mood: "happy"
      });
    }
  };

  /* ---------------------------------------------------------
     Lightweight Daylight 3D Aeroplane Wing Drag-to-Rotate Modal
     --------------------------------------------------------- */
  var Wing3D = {
    canvas: null,
    ctx: null,
    yaw: -0.45,
    pitch: 0.25,
    airSpeed: 7,
    dragging: false,
    lx: 0,
    ly: 0,
    rafId: 0,

    init: function (canvas, slider, valEl) {
      this.canvas = canvas;
      if (!canvas) return;
      this.ctx = canvas.getContext("2d");
      var self = this;

      canvas.addEventListener("pointerdown", function (e) {
        self.dragging = true;
        self.lx = e.clientX;
        self.ly = e.clientY;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      });
      canvas.addEventListener("pointermove", function (e) {
        if (!self.dragging) return;
        self.yaw += (e.clientX - self.lx) * 0.012;
        self.pitch = clamp(self.pitch + (e.clientY - self.ly) * 0.01, -0.7, 0.9);
        self.lx = e.clientX;
        self.ly = e.clientY;
      });
      canvas.addEventListener("pointerup", function () { self.dragging = false; });
      canvas.addEventListener("pointercancel", function () { self.dragging = false; });

      if (slider) {
        slider.addEventListener("input", function () {
          self.airSpeed = Number(slider.value) || 7;
          if (valEl) valEl.textContent = String(self.airSpeed);
        });
      }
    },

    _proj: function (x, y, z, w, h) {
      var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      var cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      var x1 = x * cy - z * sy;
      var z1 = x * sy + z * cy;
      var y1 = y * cp - z1 * sp;
      var z2 = y * sp + z1 * cp + 520;
      var s = 480 / Math.max(120, z2);
      return { x: w / 2 + x1 * s, y: h / 2 + y1 * s };
    },

    start: function () {
      var self = this;
      if (this.rafId) return;
      var loop = function (ms) {
        self._render(ms * 0.001);
        self.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    },

    stop: function () {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    },

    _render: function (t) {
      if (!this.ctx || !this.canvas) return;
      var ctx = this.ctx;
      var w = this.canvas.width;
      var h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      var ribs = [-190, -100, 0, 100, 190];
      var prof = [
        [-110, 6], [-72, -32], [-15, -46], [56, -24], [116, 4],
        [56, 16], [-20, 14], [-78, 12], [-110, 6]
      ];
      var self = this;

      // Translucent aerofoil wing surface ribs
      for (var i = 0; i < ribs.length - 1; i++) {
        ctx.beginPath();
        for (var j = 0; j < prof.length; j++) {
          var p = self._proj(prof[j][0], prof[j][1], ribs[i], w, h);
          if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.fillStyle = "rgba(255, 248, 224, 0.76)";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      // Connecting span edges
      ctx.strokeStyle = "#4a3728";
      ctx.lineWidth = 2;
      [0, 2, 4, 6].forEach(function (idx) {
        var a = self._proj(prof[idx][0], prof[idx][1], ribs[0], w, h);
        var b = self._proj(prof[idx][0], prof[idx][1], ribs[ribs.length - 1], w, h);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      });

      // Curved fast green airflow over top
      [-120, 0, 120].forEach(function (z) {
        ctx.beginPath();
        for (var k = 0; k <= 12; k++) {
          var fx = -190 + k * 32;
          var fy = -58 - Math.sin((k / 12) * Math.PI) * 38;
          var pp = self._proj(fx, fy, z, w, h);
          if (k === 0) ctx.moveTo(pp.x, pp.y); else ctx.lineTo(pp.x, pp.y);
        }
        ctx.strokeStyle = "#24ad69";
        ctx.lineWidth = 4;
        ctx.setLineDash([28, 20]);
        ctx.lineDashOffset = -t * (30 + self.airSpeed * 22);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Blue upward lift arrow
      var a1 = this._proj(0, -18, 0, w, h);
      var a2 = this._proj(0, -108 - this.airSpeed * 4, 0, w, h);
      ctx.strokeStyle = "#e6a622";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
    }
  };

  window.OutdoorSims = OutdoorSims;
  window.Wing3D = Wing3D;
})();
