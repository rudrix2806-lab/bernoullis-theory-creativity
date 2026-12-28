/* =========================================================
   js/sims-indoor.js — Zoomed-In Indoor Rooms (1 to 4)
   Unified Home Water Supply System (Daylight Glass Pipes)
   Zero formulas or definitions — short crisp pointer labels
   ========================================================= */
(function () {
  "use strict";

  var INK = "#4a3728";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /* Shared sunny daylight room backdrop */
  function drawRoomBox(ctx, w, h, cTop, cBot, hasWindow) {
    var floorY = h * 0.80;
    // Ceiling
    ctx.fillStyle = "#faf0dc";
    ctx.fillRect(0, 0, w, h * 0.12);
    // Pastel wall
    var wg = ctx.createLinearGradient(0, h * 0.12, 0, floorY);
    wg.addColorStop(0, cTop);
    wg.addColorStop(1, cBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, h * 0.12, w, floorY - h * 0.12);

    // Subtle room corner lines
    ctx.strokeStyle = "rgba(74, 55, 40, 0.22)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.12);
    ctx.lineTo(w, h * 0.12);
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();

    // Baseboard
    ctx.fillStyle = "#f2e1c4";
    ctx.fillRect(0, floorY - 14, w, 14);
    ctx.strokeStyle = "rgba(74, 55, 40, 0.28)";
    ctx.beginPath();
    ctx.moveTo(0, floorY - 14);
    ctx.lineTo(w, floorY - 14);
    ctx.stroke();

    // Warm wooden plank floor
    var fg = ctx.createLinearGradient(0, floorY, 0, h);
    fg.addColorStop(0, "#dfaf77");
    fg.addColorStop(1, "#c78f52");
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = "rgba(105, 65, 30, 0.22)";
    ctx.lineWidth = 1.8;
    for (var px = 0; px < w + 80; px += 92) {
      ctx.beginPath();
      ctx.moveTo(px, floorY);
      ctx.lineTo(px - 36, h);
      ctx.stroke();
    }

    // Ceiling dome lamp
    var lg = ctx.createRadialGradient(w * 0.48, h * 0.12, 8, w * 0.48, h * 0.16, 150);
    lg.addColorStop(0, "rgba(255, 245, 195, 0.52)");
    lg.addColorStop(1, "rgba(255, 245, 195, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(w * 0.48, h * 0.12, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff1b8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(w * 0.48, h * 0.12, 34, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left sunlit window
    if (hasWindow) {
      var wx = w * 0.045, wy = h * 0.24, ww = Math.min(115, w * 0.13), wh = h * 0.34;
      ctx.fillStyle = "#fff6e5";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      ctx.strokeRect(wx - 6, wy - 6, ww + 12, wh + 12);
      ctx.fillStyle = "#b8e6ff";
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = "#95d678";
      ctx.beginPath();
      ctx.arc(wx + ww * 0.25, wy + wh, 28, Math.PI, 0);
      ctx.arc(wx + ww * 0.72, wy + wh, 34, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = "#fff6e5";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
    }

    return floorY;
  }

  /* Helper: animated stream arrows inside a horizontal segment */
  function drawFlowArrows(ctx, x1, x2, y, time, speed, color) {
    var spacing = 54;
    var off = (time * (45 + speed * 24)) % spacing;
    ctx.save();
    ctx.strokeStyle = color || "#2ca85d";
    ctx.fillStyle = color || "#2ca85d";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    for (var ax = x1 + off; ax < x2 - 10; ax += spacing) {
      ctx.beginPath();
      ctx.moveTo(ax - 12, y);
      ctx.lineTo(ax + 8, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax + 12, y);
      ctx.lineTo(ax + 2, y - 6);
      ctx.lineTo(ax + 2, y + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  var IndoorSims = {
    /* -------------------------------------------------------
       ROOM 1: PRESSURE ENERGY (Compression Water Pump)
       Gauge & Rising Water Pipe BOTH connect to lower chamber
       ------------------------------------------------------- */
    drawRoom1: function (ctx, w, h, time, val) {
      var v = clamp(val || 7, 1, 10);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#c7e7fa", "#e8f6ff", true);

      // Safe drawable center (leaving space for right frosted control card on landscape)
      var safeW = w > 720 ? w - 135 : w;
      var cx = safeW * 0.52;
      var cylW = clamp(safeW * 0.16, 86, 138);
      var cylH = h * 0.37;
      var cylTop = floorY - cylH - 18;
      var cylBot = floorY - 18;

      // Dynamic pump press based on slider value (plus gentle live breathing)
      var pressFrac = (v - 1) / 9;
      var bob = Math.sin(time * (1.8 + pressFrac * 2.2)) * 4;
      var pistonY = cylTop + 34 + pressFrac * (cylH * 0.36) + bob;

      // Heavy brass base stand
      ctx.fillStyle = "#c99438";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - cylW * 0.7, cylBot - 14, cylW * 1.4, 24, 6);
      ctx.fill();
      ctx.stroke();

      // Lower side pipe connecting chamber -> Rising Water Tube
      var elbowX = cx + cylW * 0.5 + clamp(safeW * 0.08, 42, 72);
      var pipeY = cylBot - 52;
      ctx.fillStyle = "rgba(85, 192, 248, 0.72)";
      ctx.fillRect(cx + cylW * 0.48, pipeY - 11, elbowX - (cx + cylW * 0.48) + 12, 22);
      art.drawGlassShell(ctx, cx + cylW * 0.48, pipeY - 12, elbowX - (cx + cylW * 0.48) + 12, 24, 4);

      // Vertical transparent Rising Water Tube (height directly matches Push Force!)
      var tubeW = 30;
      var tubeTop = h * 0.18;
      var tubeBot = pipeY + 12;
      var tubeH = tubeBot - tubeTop;
      var waterRise = clamp(0.18 + pressFrac * 0.72 + Math.sin(time * 2.4) * 0.025, 0.12, 0.92);
      var waterH = tubeH * waterRise;
      ctx.fillStyle = "rgba(82, 190, 248, 0.78)";
      ctx.fillRect(elbowX - tubeW / 2 + 2, tubeBot - waterH, tubeW - 4, waterH);
      // Upward bubbles inside rising pipe
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (var b = 0; b < 5; b++) {
        var by = tubeBot - ((time * (40 + v * 10) + b * 48) % Math.max(20, waterH));
        ctx.beginPath();
        ctx.arc(elbowX + Math.sin(time * 3 + b) * 5, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      art.drawGlassShell(ctx, elbowX - tubeW / 2, tubeTop, tubeW, tubeH, 6);
      art.drawBrassFlange(ctx, elbowX, tubeBot - 2, 18, 12);

      // Lower side pipe connecting chamber -> Analog Pressure Gauge
      var gX = elbowX + clamp(safeW * 0.10, 56, 86);
      var gY = cylBot - 36;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + cylW * 0.48, cylBot - 22);
      ctx.lineTo(gX, cylBot - 22);
      ctx.lineTo(gX, gY + 26);
      ctx.stroke();
      ctx.strokeStyle = "#d9a544";
      ctx.lineWidth = 5;
      ctx.stroke();

      // Analog pressure dial
      var gR = clamp(safeW * 0.055, 32, 46);
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(gX, gY, gR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#e05a47";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(gX, gY, gR - 7, -Math.PI * 0.25, Math.PI * 0.15);
      ctx.stroke();
      var nAng = -Math.PI * 1.15 + pressFrac * Math.PI * 1.3 + bob * 0.012;
      ctx.strokeStyle = "#c93b2d";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(gX, gY);
      ctx.lineTo(gX + Math.cos(nAng) * (gR - 10), gY + Math.sin(nAng) * (gR - 10));
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(gX, gY, 5, 0, Math.PI * 2);
      ctx.fill();

      // Water compressed inside glass chamber
      var chamWaterH = Math.max(24, cylBot - pistonY - 12);
      var wGrad = ctx.createLinearGradient(cx, pistonY + 12, cx, cylBot);
      wGrad.addColorStop(0, "rgba(110, 212, 255, 0.85)");
      wGrad.addColorStop(1, "rgba(42, 146, 224, 0.9)");
      ctx.fillStyle = wGrad;
      ctx.fillRect(cx - cylW / 2 + 3, pistonY + 12, cylW - 6, chamWaterH);

      // Outward pressure arrows inside water
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 2.4;
      var aLen = 12 + pressFrac * 14;
      var wMidY = pistonY + 12 + chamWaterH * 0.5;
      var dirs = [[-1, 0], [1, 0], [-0.7, 0.7], [0.7, 0.7], [0, 0.9]];
      for (var d = 0; d < dirs.length; d++) {
        var dx = dirs[d][0] * aLen, dy = dirs[d][1] * aLen;
        ctx.beginPath();
        ctx.moveTo(cx, wMidY);
        ctx.lineTo(cx + dx, wMidY + dy);
        ctx.stroke();
      }

      // Piston disc & vertical steel rod
      ctx.fillStyle = "#8a99a6";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(cx - cylW / 2 + 3, pistonY, cylW - 6, 14);
      ctx.strokeRect(cx - cylW / 2 + 3, pistonY, cylW - 6, 14);
      ctx.fillStyle = "#bcc8d2";
      ctx.fillRect(cx - 7, pistonY - 78, 14, 78);
      ctx.strokeRect(cx - 7, pistonY - 78, 14, 78);

      // Top brass lid & glass shell
      art.drawBrassFlange(ctx, cx, cylTop + 4, 10, cylW + 18);
      art.drawGlassShell(ctx, cx - cylW / 2, cylTop + 8, cylW, cylH - 8, 6);

      // Lever handle pivoting into RUD's hands
      var pivotX = cx - cylW * 0.25;
      var pivotY = cylTop - 32;
      var rodTopY = pistonY - 76;
      var handleEndX = cx - cylW * 0.98 - 22;
      var handleEndY = pivotY + (pivotY - rodTopY) * 1.15;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, rodTopY);
      ctx.lineTo(pivotX, pivotY);
      ctx.lineTo(handleEndX, handleEndY);
      ctx.stroke();
      ctx.strokeStyle = "#d9a24b";
      ctx.lineWidth = 5.5;
      ctx.stroke();

      // Animated RUD standing on left pushing the handle
      var rudScale = clamp(h / 520, 0.78, 1.35);
      var rudX = handleEndX - 36 * rudScale;
      window.Rud.draw(ctx, {
        x: rudX,
        y: floorY,
        scale: rudScale,
        facing: 1,
        pose: "push",
        time: time,
        mood: v >= 7 ? "focus" : "smile",
        rightTarget: { x: (handleEndX - rudX) / rudScale, y: (handleEndY - floorY) / rudScale }
      });

      // Short clamped pointer labels (NO formulas!)
      art.drawPointerLabel(ctx, { text: "Water Pump", lx: cx - cylW * 0.45, ly: cylTop - 52, tx: pivotX, ty: pivotY, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "High Pressure", lx: cx - cylW * 0.85, ly: wMidY, tx: cx - cylW * 0.22, ty: wMidY, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Rising Water", lx: elbowX + 76, ly: tubeTop + 48, tx: elbowX + 12, ty: tubeTop + 56, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Pressure Gauge", lx: gX + 4, ly: gY - gR - 26, tx: gX, ty: gY - gR + 4, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* -------------------------------------------------------
       ROOM 2: KINETIC ENERGY (Fast Glass Pipe + Paddle Wheel)
       ------------------------------------------------------- */
    drawRoom2: function (ctx, w, h, time, val) {
      var v = clamp(val || 8, 1, 10);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#c6f0db", "#e8fbf2", false);
      var safeW = w > 720 ? w - 135 : w;

      var pipeX = safeW * 0.14;
      var pipeW = safeW * 0.62;
      var pipeY = h * 0.50;
      var pipeH = clamp(h * 0.17, 68, 106);

      // Sturdy brass legs on wooden floor
      ctx.fillStyle = "#c99438";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      var leg1 = pipeX + pipeW * 0.22, leg2 = pipeX + pipeW * 0.78;
      ctx.fillRect(leg1 - 8, pipeY + pipeH / 2, 16, floorY - (pipeY + pipeH / 2));
      ctx.strokeRect(leg1 - 8, pipeY + pipeH / 2, 16, floorY - (pipeY + pipeH / 2));
      ctx.fillRect(leg2 - 8, pipeY + pipeH / 2, 16, floorY - (pipeY + pipeH / 2));
      ctx.strokeRect(leg2 - 8, pipeY + pipeH / 2, 16, floorY - (pipeY + pipeH / 2));

      // Moving turquoise water inside clear glass pipe
      var wg = ctx.createLinearGradient(0, pipeY - pipeH / 2, 0, pipeY + pipeH / 2);
      wg.addColorStop(0, "rgba(118, 224, 240, 0.72)");
      wg.addColorStop(1, "rgba(44, 162, 224, 0.85)");
      ctx.fillStyle = wg;
      ctx.fillRect(pipeX, pipeY - pipeH * 0.36, pipeW, pipeH * 0.84);

      // Speeding motion streaks & bubbles
      drawFlowArrows(ctx, pipeX + 18, pipeX + pipeW - 18, pipeY + 4, time, v, "#229c57");

      // Spinning paddle wheel
      var wheelX = pipeX + pipeW * 0.52;
      ctx.save();
      ctx.translate(wheelX, pipeY);
      ctx.rotate(time * (0.9 + v * 0.52));
      ctx.fillStyle = "#d9a24c";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (var i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillRect(-5, -pipeH * 0.42, 10, pipeH * 0.84);
        ctx.strokeRect(-5, -pipeH * 0.42, 10, pipeH * 0.84);
      }
      ctx.fillStyle = "#ffd966";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Clear glossy glass shell + brass flanges
      art.drawGlassShell(ctx, pipeX, pipeY - pipeH / 2, pipeW, pipeH, 8);
      art.drawBrassFlange(ctx, pipeX + 6, pipeY, pipeH * 0.62, 14);
      art.drawBrassFlange(ctx, pipeX + pipeW - 6, pipeY, pipeH * 0.62, 14);

      // SINGLE brass household tap + pouring water into floor sink
      var tapX = pipeX + pipeW + 44;
      var tapY = pipeY + 2;
      ctx.fillStyle = "#cfa042";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(pipeX + pipeW, tapY - 8, 44, 16);
      ctx.strokeRect(pipeX + pipeW, tapY - 8, 44, 16);
      ctx.fillRect(tapX - 8, tapY - 4, 16, 28);
      ctx.strokeRect(tapX - 8, tapY - 4, 16, 28);
      // Valve crossbar
      ctx.fillRect(tapX - 18, tapY - 22, 36, 7);
      ctx.strokeRect(tapX - 18, tapY - 22, 36, 7);

      // Sink tray on floor
      var sinkW = 110;
      ctx.fillStyle = "#d9e3ea";
      ctx.strokeStyle = INK;
      ctx.fillRect(tapX - sinkW / 2, floorY + 2, sinkW, 24);
      ctx.strokeRect(tapX - sinkW / 2, floorY + 2, sinkW, 24);
      ctx.fillStyle = "rgba(85, 192, 248, 0.78)";
      var jW = 8 + v * 1.1;
      ctx.fillRect(tapX - jW / 2, tapY + 24, jW, floorY + 12 - (tapY + 24));

      // Animated RUD cheering near inlet
      var rudScale = clamp(h / 520, 0.78, 1.32);
      window.Rud.draw(ctx, {
        x: Math.max(60, pipeX - 12),
        y: floorY,
        scale: rudScale,
        facing: 1,
        pose: "point",
        time: time,
        mood: "happy"
      });

      // Short clamped pointer labels
      art.drawPointerLabel(ctx, { text: "Water Pipe", lx: pipeX + pipeW * 0.2, ly: pipeY - pipeH * 0.85, tx: pipeX + pipeW * 0.2, ty: pipeY - pipeH * 0.45, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Fast Flow", lx: pipeX + pipeW * 0.34, ly: pipeY + pipeH * 0.88, tx: pipeX + pipeW * 0.34, ty: pipeY + pipeH * 0.35, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Spinning Wheel", lx: wheelX, ly: pipeY - pipeH * 0.88, tx: wheelX, ty: pipeY - pipeH * 0.42, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Water Tap", lx: tapX, ly: tapY - 56, tx: tapX, ty: tapY - 22, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* -------------------------------------------------------
       ROOM 3: POTENTIAL ENERGY (Overhead Tank on Pulley Hoist)
       Tank stays SAFELY ABOVE floor; rope attached OUTSIDE tank
       ------------------------------------------------------- */
    drawRoom3: function (ctx, w, h, time, val) {
      var v = clamp(val || 8, 1, 10);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#e5d6f2", "#f6eefb", true);
      var safeW = w > 720 ? w - 135 : w;

      var frameX = safeW * 0.25;
      var topBeamY = h * 0.20;
      var tankW = clamp(safeW * 0.16, 98, 138);
      var tankH = h * 0.22;
      var tankX = frameX + 78;

      // Height strictly stays ABOVE wooden floor (min gap = 22px, max height below beam)
      var hFrac = (v - 1) / 9;
      var minTankBot = floorY - 22;
      var maxTankBot = topBeamY + tankH + 54;
      var tankBot = minTankBot - hFrac * (minTankBot - maxTankBot);
      var tankTop = tankBot - tankH;

      // Wooden pulley hoist frame
      ctx.fillStyle = "#a87040";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(frameX - 10, topBeamY, 20, floorY - topBeamY);
      ctx.strokeRect(frameX - 10, topBeamY, 20, floorY - topBeamY);
      ctx.fillRect(frameX - 10, topBeamY, tankX + tankW / 2 - frameX + 20, 16);
      ctx.strokeRect(frameX - 10, topBeamY, tankX + tankW / 2 - frameX + 20, 16);

      // External pulley wheels + rope attached to OUTER brass bail handle (NOT inside water!)
      var p1X = frameX, p2X = tankX + tankW / 2;
      ctx.strokeStyle = "#8a6238";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(frameX - 18, floorY - 96);
      ctx.lineTo(p1X, topBeamY - 6);
      ctx.lineTo(p2X, topBeamY - 6);
      ctx.lineTo(p2X, tankTop - 22);
      ctx.stroke();

      // External brass bail arch over tank lid
      ctx.strokeStyle = "#c99438";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tankX + 12, tankTop + 4);
      ctx.quadraticCurveTo(p2X, tankTop - 36, tankX + tankW - 12, tankTop + 4);
      ctx.stroke();

      // Pulley discs
      [p1X, p2X].forEach(function (px) {
        ctx.fillStyle = "#d9a24b";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(px, topBeamY - 2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Overhead clear glass tank + sparkling water
      ctx.fillStyle = "rgba(92, 194, 248, 0.78)";
      ctx.fillRect(tankX + 3, tankTop + 26, tankW - 6, tankH - 28);
      // Soft downward gravity arrows inside tank
      ctx.strokeStyle = "#6c48b8";
      ctx.fillStyle = "#6c48b8";
      ctx.lineWidth = 2.6;
      for (var ga = -1; ga <= 1; ga++) {
        var gx = p2X + ga * 24;
        var gy1 = tankTop + 46 + (Math.sin(time * 3 + ga) * 4);
        ctx.beginPath();
        ctx.moveTo(gx, gy1);
        ctx.lineTo(gx, gy1 + 26);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx, gy1 + 31);
        ctx.lineTo(gx - 5, gy1 + 22);
        ctx.lineTo(gx + 5, gy1 + 22);
        ctx.closePath();
        ctx.fill();
      }
      art.drawGlassShell(ctx, tankX, tankTop, tankW, tankH, 8);

      // Clean Height Scale standing SAFELY beside tank (left edge of tank gap — clear of water jet!)
      var rulerX = tankX - 36;
      ctx.fillStyle = "#f7d58b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillRect(rulerX, topBeamY + 42, 18, floorY - (topBeamY + 42));
      ctx.strokeRect(rulerX, topBeamY + 42, 18, floorY - (topBeamY + 42));
      for (var ty = floorY - 14; ty > topBeamY + 50; ty -= 16) {
        ctx.beginPath();
        ctx.moveTo(rulerX, ty);
        ctx.lineTo(rulerX + ((ty % 32 === 0) ? 10 : 6), ty);
        ctx.stroke();
      }

      // Bottom nozzle + smooth curved water jet -> catch tray on floor
      var nozX = tankX + tankW;
      var nozY = tankBot - 22;
      var reach = 75 + hFrac * 115;
      var trayX = tankX + tankW + 145;
      ctx.fillStyle = "#d9a24b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillRect(nozX - 2, nozY - 8, 22, 16);
      ctx.strokeRect(nozX - 2, nozY - 8, 22, 16);

      ctx.fillStyle = "#d9e3ea";
      ctx.fillRect(trayX - 66, floorY + 2, 132, 22);
      ctx.strokeRect(trayX - 66, floorY + 2, 132, 22);

      ctx.strokeStyle = "rgba(80, 194, 248, 0.85)";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(nozX + 20, nozY);
      ctx.quadraticCurveTo(nozX + reach * 0.65, nozY + 6, Math.min(trayX + 50, nozX + reach + 24), floorY + 8);
      ctx.stroke();

      // Animated RUD turning crank handle on left
      var rudScale = clamp(h / 520, 0.78, 1.32);
      window.Rud.draw(ctx, {
        x: Math.max(58, frameX - 54),
        y: floorY,
        scale: rudScale,
        facing: 1,
        pose: "crank",
        phase: time * (2.5 + hFrac * 3),
        time: time,
        mood: "happy"
      });

      // Short clamped pointer labels
      art.drawPointerLabel(ctx, { text: "Overhead Tank", lx: p2X, ly: tankTop - 44, tx: p2X, ty: tankTop + 6, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Height Scale", lx: rulerX - 46, ly: floorY - 76, tx: rulerX + 4, ty: floorY - 76, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Water Flow", lx: nozX + reach * 0.6 + 44, ly: nozY + 34, tx: nozX + reach * 0.45, ty: nozY + 28, viewW: safeW, viewH: h, fontSize: 13 });
    },

    /* -------------------------------------------------------
       ROOM 4: BERNOULLI'S THEOREM (Unified Home Water Supply)
       Pump + Overhead Tank + Wide/Narrow Venturi Pipe + 3 Tubes
       + ONE clean household tap & sink
       ------------------------------------------------------- */
    drawRoom4: function (ctx, w, h, time, val) {
      var v = clamp(val || 7, 1, 10);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#fae6bd", "#fff6e1", false);
      var safeW = w > 720 ? w - 135 : w;
      var speedFrac = (v - 1) / 9;

      // 1) Left: WATER PUMP (Pressure Energy)
      var pumpX = safeW * 0.11;
      var pumpW = 54, pumpH = 92;
      ctx.fillStyle = "#c99438";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(pumpX - pumpW * 0.65, floorY - 12, pumpW * 1.3, 12);
      ctx.strokeRect(pumpX - pumpW * 0.65, floorY - 12, pumpW * 1.3, 12);
      ctx.fillStyle = "rgba(88, 194, 248, 0.78)";
      ctx.fillRect(pumpX - pumpW / 2 + 3, floorY - 56, pumpW - 6, 44);
      art.drawGlassShell(ctx, pumpX - pumpW / 2, floorY - pumpH - 12, pumpW, pumpH, 5);
      // Moving pump handle
      var hb = Math.sin(time * (2.5 + speedFrac * 2)) * 12;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pumpX, floorY - pumpH - 22);
      ctx.lineTo(pumpX - 38, floorY - pumpH + 10 + hb);
      ctx.stroke();

      // Rising pipe from Pump -> Overhead Tank
      var tankX = safeW * 0.21;
      var tankW = clamp(safeW * 0.14, 86, 120);
      var tankH = h * 0.19;
      var tankTop = h * 0.24;
      var tankBot = tankTop + tankH;

      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pumpX + pumpW / 2, floorY - 38);
      ctx.lineTo(tankX - 18, floorY - 38);
      ctx.lineTo(tankX - 18, tankTop - 22);
      ctx.lineTo(tankX + tankW / 2, tankTop - 22);
      ctx.lineTo(tankX + tankW / 2, tankTop + 6);
      ctx.stroke();
      ctx.strokeStyle = "#62caf5";
      ctx.lineWidth = 8;
      ctx.stroke();

      // 2) Elevated: OVERHEAD TANK (Potential Energy)
      ctx.fillStyle = "#a37042";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(tankX + 8, tankBot, 12, floorY - tankBot);
      ctx.strokeRect(tankX + 8, tankBot, 12, floorY - tankBot);
      ctx.fillRect(tankX + tankW - 20, tankBot, 12, floorY - tankBot);
      ctx.strokeRect(tankX + tankW - 20, tankBot, 12, floorY - tankBot);
      ctx.fillStyle = "rgba(88, 194, 248, 0.78)";
      ctx.fillRect(tankX + 3, tankTop + 26, tankW - 6, tankH - 28);
      art.drawGlassShell(ctx, tankX, tankTop, tankW, tankH, 7);

      // 3) Center: WIDE -> NARROW -> WIDE GLASS VENTURI PIPE (Kinetic Energy)
      var pipeX = safeW * 0.42;
      var pipeW = safeW * 0.45;
      var pipeY = floorY - 96;
      var wideH = 44;
      var narrowH = 21;
      var x1 = pipeX + pipeW * 0.28;
      var x2 = pipeX + pipeW * 0.42;
      var x3 = pipeX + pipeW * 0.58;
      var x4 = pipeX + pipeW * 0.72;

      // Connector pipe from Overhead Tank -> Venturi Inlet
      ctx.strokeStyle = INK;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(tankX + tankW, tankBot - 22);
      ctx.lineTo(pipeX - 24, tankBot - 22);
      ctx.lineTo(pipeX - 24, pipeY);
      ctx.lineTo(pipeX + 2, pipeY);
      ctx.stroke();
      ctx.strokeStyle = "#62caf5";
      ctx.lineWidth = 11;
      ctx.stroke();

      // Pipe water fill
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pipeX, pipeY - wideH);
      ctx.lineTo(x1, pipeY - wideH);
      ctx.quadraticCurveTo(x2, pipeY - narrowH, x3, pipeY - narrowH);
      ctx.quadraticCurveTo(x4, pipeY - wideH, pipeX + pipeW, pipeY - wideH);
      ctx.lineTo(pipeX + pipeW, pipeY + wideH);
      ctx.lineTo(x4, pipeY + wideH);
      ctx.quadraticCurveTo(x3, pipeY + narrowH, x2, pipeY + narrowH);
      ctx.quadraticCurveTo(x1, pipeY + wideH, pipeX, pipeY + wideH);
      ctx.closePath();
      var vg = ctx.createLinearGradient(pipeX, pipeY, pipeX + pipeW, pipeY);
      vg.addColorStop(0, "rgba(76, 184, 240, 0.75)");
      vg.addColorStop(0.5, "rgba(78, 224, 178, 0.85)");
      vg.addColorStop(1, "rgba(76, 184, 240, 0.75)");
      ctx.fillStyle = vg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Brass flanges + floor stands
      art.drawBrassFlange(ctx, pipeX + 4, pipeY, wideH + 10, 12);
      art.drawBrassFlange(ctx, pipeX + pipeW - 4, pipeY, wideH + 10, 12);
      ctx.fillStyle = "#c99438";
      ctx.fillRect(pipeX + 22, pipeY + wideH, 12, floorY - (pipeY + wideH));
      ctx.strokeRect(pipeX + 22, pipeY + wideH, 12, floorY - (pipeY + wideH));
      ctx.fillRect(pipeX + pipeW - 34, pipeY + wideH, 12, floorY - (pipeY + wideH));
      ctx.strokeRect(pipeX + pipeW - 34, pipeY + wideH, 12, floorY - (pipeY + wideH));

      // Animated fast flow arrows inside throat
      drawFlowArrows(ctx, pipeX + 12, pipeX + pipeW - 14, pipeY, time, v * 1.15, "#1f9c54");

      // Three tall vertical glass pressure tubes (High, Low in middle, High)
      var tH = h * 0.28;
      var tW = 24;
      var tBaseY = pipeY - wideH;
      var drop = 0.16 + speedFrac * 0.44;
      var tubes = [
        { x: pipeX + pipeW * 0.16, lvl: 0.82, lbl: "High" },
        { x: pipeX + pipeW * 0.50, lvl: clamp(0.76 - drop, 0.18, 0.65), lbl: "Low" },
        { x: pipeX + pipeW * 0.84, lvl: 0.78, lbl: "High" }
      ];
      for (var i = 0; i < tubes.length; i++) {
        var tb = tubes[i];
        var tbTop = (i === 1 ? pipeY - narrowH : tBaseY) - tH;
        var tbBot = (i === 1 ? pipeY - narrowH : tBaseY);
        var wH = tH * tb.lvl + Math.sin(time * 3 + i) * 2.5;
        ctx.fillStyle = "rgba(82, 190, 248, 0.82)";
        ctx.fillRect(tb.x - tW / 2 + 2, tbBot - wH, tW - 4, wH);
        art.drawGlassShell(ctx, tb.x - tW / 2, tbTop, tW, tH, 4);
      }

      // SINGLE household tap at right outlet + simple floor sink
      var tapX = pipeX + pipeW + 30;
      ctx.fillStyle = "#cfa042";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillRect(pipeX + pipeW, pipeY - 7, 30, 14);
      ctx.strokeRect(pipeX + pipeW, pipeY - 7, 30, 14);
      ctx.fillRect(tapX - 6, pipeY - 4, 12, 24);
      ctx.strokeRect(tapX - 6, pipeY - 4, 12, 24);
      ctx.fillStyle = "rgba(80, 194, 248, 0.85)";
      ctx.fillRect(tapX - 4, pipeY + 20, 8, floorY + 10 - (pipeY + 20));
      ctx.fillStyle = "#d9e3ea";
      ctx.fillRect(tapX - 38, floorY + 2, 76, 18);
      ctx.strokeRect(tapX - 38, floorY + 2, 76, 18);

      // Animated RUD near middle pointing at Narrow Throat
      var rudScale = clamp(h / 560, 0.68, 1.15);
      window.Rud.draw(ctx, {
        x: pipeX - 58,
        y: floorY,
        scale: rudScale,
        facing: 1,
        pose: "point",
        time: time,
        mood: "happy"
      });

      // Clear Energy Tags (so everyone immediately sees all 3 parts!)
      art.drawPointerLabel(ctx, { text: "Pressure Energy", lx: pumpX + 8, ly: floorY - pumpH - 54, tx: pumpX, ty: floorY - pumpH - 12, viewW: safeW, viewH: h, fontSize: 12, bg: "#dceeff" });
      art.drawPointerLabel(ctx, { text: "Potential Energy", lx: tankX + tankW / 2, ly: tankTop - 42, tx: tankX + tankW / 2, ty: tankTop + 4, viewW: safeW, viewH: h, fontSize: 12, bg: "#eee4fb" });
      art.drawPointerLabel(ctx, { text: "Kinetic Energy", lx: pipeX + pipeW * 0.5, ly: pipeY + wideH + 28, tx: pipeX + pipeW * 0.5, ty: pipeY + narrowH + 2, viewW: safeW, viewH: h, fontSize: 12, bg: "#dff7e9" });
      art.drawPointerLabel(ctx, { text: "Low Level", lx: tubes[1].x, ly: pipeY - narrowH - tH - 16, tx: tubes[1].x, ty: pipeY - narrowH - tH * tubes[1].lvl, viewW: safeW, viewH: h, fontSize: 12 });
    }
  };

  window.IndoorSims = IndoorSims;
})();
