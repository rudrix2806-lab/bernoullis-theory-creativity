(function () {
  "use strict";
  var INK = "#4a3728";
  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

  function drawSkyBackdrop(ctx, w, h, time, stormy) {
    var g = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    if (stormy) {
      g.addColorStop(0, "#7594ad"); g.addColorStop(0.6, "#a4bccf"); g.addColorStop(1, "#cbdce8");
    } else {
      g.addColorStop(0, "#8ed0f7"); g.addColorStop(0.6, "#c8ecff"); g.addColorStop(1, "#e8f7ff");
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    var groundY = h * 0.78;
    var gg = ctx.createLinearGradient(0, groundY, 0, h);
    gg.addColorStop(0, stormy ? "#6da653" : "#8fd665");
    gg.addColorStop(1, stormy ? "#578c41" : "#6db548");
    ctx.fillStyle = gg; ctx.fillRect(0, groundY, w, h - groundY);
    return groundY;
  }

  function drawStreamLine(ctx, x1, x2, yBase, amp, time, speed, color, width) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 3.4; ctx.lineCap = "round";
    ctx.setLineDash([44, 46]); ctx.lineDashOffset = -((time * speed * 45) % 90);
    ctx.beginPath(); ctx.moveTo(x1, yBase); ctx.quadraticCurveTo((x1 + x2) / 2, yBase + amp, x2, yBase); ctx.stroke();
    ctx.restore();
  }

  var OutdoorSims = {
    drawPlane: function (ctx, w, h, time, val) {
      var v = clamp(val || 8, 1, 10), art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);
      var liftFrac = (v - 1) / 9;
      var px = safeW * 0.48, py = groundY - 38 - liftFrac * (h * 0.25) + Math.sin(time * 2.4) * 5;

      ctx.fillStyle = "#7a848a"; ctx.fillRect(0, groundY, w, 46);
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.84, py - 58, -56, time, 2.2 + v * 0.55, "#26ad6b", 4);
      drawStreamLine(ctx, safeW * 0.14, safeW * 0.84, py + 44, 14, time, 0.9 + v * 0.2, "#358be0", 3.6);

      ctx.save();
      ctx.translate(px, py); ctx.rotate(-0.06 - liftFrac * 0.14);
      window.Rud.draw(ctx, { x: -8, y: 26, scale: 0.72, facing: 1, pose: "pilot", time: time, mood: "happy", noShadow: true });
      ctx.fillStyle = "#fff8e8"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 96, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd154";
      ctx.beginPath(); ctx.moveTo(-36, 6); ctx.quadraticCurveTo(10, -14, 58, 8); ctx.lineTo(18, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      art.drawPointerLabel(ctx, { text: "Fast Air",      lx: safeW * 0.28, ly: py - 98, tx: safeW * 0.36, ty: py - 84, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Low Pressure",  lx: safeW * 0.64, ly: py - 74, tx: px + 26,      ty: py - 38, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Slow Air",      lx: safeW * 0.30, ly: py + 84, tx: safeW * 0.36, ty: py + 58, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "High Pressure", lx: safeW * 0.64, ly: py + 82, tx: px + 16,      ty: py + 34, viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawSpray: function (ctx, w, h, time, val) {
      var v = clamp(val || 7, 1, 10), art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);
      var tx = safeW * 0.48, tableY = groundY - 68, botY = tableY - 64;

      ctx.fillStyle = "#b87c4b"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(tx, tableY, 128, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255, 224, 130, 0.85)";
      ctx.beginPath(); ctx.arc(tx, botY + 8, 56, 0, Math.PI * 2); ctx.fill();
      art.drawGlassShell(ctx, tx - 58, botY - 48, 116, 112, 56);

      for (var i = 0; i < 16; i++) {
        var frac = (time * (0.9 + v * 0.14) + i * 0.08) % 1;
        ctx.fillStyle = "rgba(255, 220, 115, " + (1 - frac) * 0.85 + ")";
        ctx.beginPath(); ctx.arc(tx + 22 + frac * (140 + v * 10), botY - 76 + Math.sin(i * 11.3) * 44 * frac, 4 + frac * 6, 0, Math.PI * 2); ctx.fill();
      }
      art.drawPointerLabel(ctx, { text: "Squeeze Bulb", lx: tx - 110, ly: botY - 122, tx: tx - 86, ty: botY - 88, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Fine Mist",    lx: tx + 135, ly: botY - 126, tx: tx + 100, ty: botY - 82, viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawRoof: function (ctx, w, h, time, val) {
      var v = clamp(val || 7, 1, 10), art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, true);
      var windFrac = (v - 1) / 9;
      var sx = safeW * 0.48 - 115, sw = 230, sh = 165, sy = groundY - sh;

      ctx.fillStyle = "#b98050"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.fillRect(sx, sy, sw, sh); ctx.strokeRect(sx, sy, sw, sh);

      var lift = windFrac * 42 + Math.sin(time * (6 + v)) * (1.5 + windFrac * 4);
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(-0.04 - lift * 0.008);
      ctx.fillStyle = "#bccad4";
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(sw + 24, 0); ctx.lineTo(sw + 6, -34); ctx.lineTo(-6, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      drawStreamLine(ctx, safeW * 0.14, safeW * 0.86, sy - 64, -18, time, 2.5 + v * 0.65, "#2ec4d6", 4.5);
      art.drawPointerLabel(ctx, { text: "Fast Wind",    lx: safeW * 0.48, ly: sy - 118, tx: safeW * 0.48, ty: sy - 86, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Roof Lifts Up", lx: sx + sw + 62, ly: sy - 26 - lift * 0.6, tx: sx + sw + 10, ty: sy - 16 - lift * 0.5, viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawBall: function (ctx, w, h, time, spinVal, kickTime) {
      var sp = clamp(spinVal || 7, 1, 10), art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);
      var gx = safeW * 0.78, gy = groundY - 120;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.strokeRect(gx, gy, 72, 132);

      var kt = typeof kickTime === "number" ? clamp(kickTime, 0, 1.35) : ((time % 2.4) / 1.4);
      var p = clamp(kt / 1.15, 0, 1);
      var bx0 = safeW * 0.24, by0 = groundY + 4, curve = 48 + sp * 11;
      var bx = bx0 + (gx + 26 - bx0) * p;
      var by = by0 + (gy + 46 - by0) * p - Math.sin(p * Math.PI) * curve;

      window.Rud.draw(ctx, { x: bx0 - 46, y: groundY + 12, scale: clamp(h / 520, 0.78, 1.3), facing: 1, pose: p < 0.35 ? "kick" : "idle", phase: clamp(p * 3, 0, 1), time: time, mood: "happy" });
      ctx.save(); ctx.translate(bx, by); ctx.rotate(time * (4 + sp * 2.1));
      ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      art.drawPointerLabel(ctx, { text: "Ball Spin", lx: bx, ly: by - 44, tx: bx, ty: by - 22, viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawLanding: function (ctx, w, h, time, dropProg) {
      var art = window.UIArt;
      var safeW = w > 720 ? w - 135 : w;
      var groundY = drawSkyBackdrop(ctx, w, h, time, false);
      var cx = safeW * 0.52, padY = groundY + 26;
      ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, padY, 92, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      var p = clamp(typeof dropProg === "number" ? dropProg : ((time % 4.5) / 3.2), 0, 1);
      var ease = 1 - Math.pow(1 - p, 2.2);
      var ry = h * 0.22 + (padY - h * 0.22) * ease;
      if (p < 0.98) {
        ctx.fillStyle = "#ffd154";
        ctx.beginPath(); ctx.arc(cx, ry - 118, 52, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      window.Rud.draw(ctx, { x: cx, y: ry, scale: clamp(h / 520, 0.8, 1.32), facing: 1, pose: p < 0.98 ? "parachute" : "wave", time: time, mood: "happy" });
    }
  };

  var Wing3D = {
    canvas: null, ctx: null, yaw: -0.45, pitch: 0.25, airSpeed: 7, dragging: false, lx: 0, ly: 0, rafId: 0,
    init: function (canvas, slider, valEl) {
      this.canvas = canvas; if (!canvas) return;
      this.ctx = canvas.getContext("2d");
      var self = this;
      canvas.addEventListener("pointerdown", function (e) { self.dragging = true; self.lx = e.clientX; self.ly = e.clientY; });
      canvas.addEventListener("pointermove", function (e) {
        if (!self.dragging) return;
        self.yaw += (e.clientX - self.lx) * 0.012;
        self.pitch = clamp(self.pitch + (e.clientY - self.ly) * 0.01, -0.7, 0.9);
        self.lx = e.clientX; self.ly = e.clientY;
      });
      canvas.addEventListener("pointerup", function () { self.dragging = false; });
      if (slider) {
        slider.addEventListener("input", function () {
          self.airSpeed = Number(slider.value) || 7;
          if (valEl) valEl.textContent = String(self.airSpeed);
        });
      }
    },
    _proj: function (x, y, z, w, h) {
      var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      var x1 = x * cy - z * sy, z1 = x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp + 520;
      var s = 480 / Math.max(120, z2);
      return { x: w / 2 + x1 * s, y: h / 2 + y1 * s };
    },
    start: function () {
      if (this.rafId) return;
      var self = this;
      var loop = function (ms) { self._render(ms * 0.001); self.rafId = requestAnimationFrame(loop); };
      this.rafId = requestAnimationFrame(loop);
    },
    stop: function () { if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; } },
    _render: function (t) {
      if (!this.ctx || !this.canvas) return;
      var ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);
      var ribs = [-190, -100, 0, 100, 190];
      var prof = [[-110, 6], [-72, -32], [-15, -46], [56, -24], [116, 4], [56, 16], [-20, 14], [-78, 12], [-110, 6]];
      var self = this;
      for (var i = 0; i < ribs.length - 1; i++) {
        ctx.beginPath();
        for (var j = 0; j < prof.length; j++) {
          var p = self._proj(prof[j][0], prof[j][1], ribs[i], w, h);
          if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.fillStyle = "rgba(255, 248, 224, 0.76)"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      }
      var a1 = this._proj(0, -18, 0, w, h), a2 = this._proj(0, -108 - this.airSpeed * 4, 0, w, h);
      ctx.strokeStyle = "#e6a622"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
    }
  };

  window.OutdoorSims = OutdoorSims;
  window.Wing3D = Wing3D;
})();
