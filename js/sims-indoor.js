(function () {
  "use strict";
  var INK = "#4a3728";
  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

  function drawRoomBox(ctx, w, h, cTop, cBot, hasWindow) {
    var floorY = h * 0.80;
    ctx.fillStyle = "#faf0dc";
    ctx.fillRect(0, 0, w, h * 0.12);
    var wg = ctx.createLinearGradient(0, h * 0.12, 0, floorY);
    wg.addColorStop(0, cTop); wg.addColorStop(1, cBot);
    ctx.fillStyle = wg;
    ctx.fillRect(0, h * 0.12, w, floorY - h * 0.12);
    ctx.strokeStyle = "rgba(74, 55, 40, 0.22)";
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.12); ctx.lineTo(w, h * 0.12); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();
    ctx.fillStyle = "#f2e1c4";
    ctx.fillRect(0, floorY - 14, w, 14);
    var fg = ctx.createLinearGradient(0, floorY, 0, h);
    fg.addColorStop(0, "#dfaf77"); fg.addColorStop(1, "#c78f52");
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.fillStyle = "#fff1b8"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(w * 0.48, h * 0.12, 34, 0, Math.PI, false); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (hasWindow) {
      var wx = w * 0.045, wy = h * 0.24, ww = Math.min(115, w * 0.13), wh = h * 0.34;
      ctx.fillStyle = "#fff6e5"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); ctx.strokeRect(wx - 6, wy - 6, ww + 12, wh + 12);
      ctx.fillStyle = "#b8e6ff"; ctx.fillRect(wx, wy, ww, wh);
    }
    return floorY;
  }

  function drawFlowArrows(ctx, x1, x2, y, time, speed, color) {
    var spacing = 54;
    var off = (time * (45 + speed * 28)) % spacing;
    ctx.save();
    ctx.strokeStyle = color || "#2ca85d"; ctx.fillStyle = color || "#2ca85d";
    ctx.lineWidth = 3.2; ctx.lineCap = "round";
    for (var ax = x1 + off; ax < x2 - 10; ax += spacing) {
      ctx.beginPath(); ctx.moveTo(ax - 12, y); ctx.lineTo(ax + 8, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax + 12, y); ctx.lineTo(ax + 2, y - 6); ctx.lineTo(ax + 2, y + 6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function demoPulse(time, isTour, baseVal) {
    if (!isTour) return clamp(baseVal || 7, 1, 10);
    return 2 + (0.5 + 0.5 * Math.sin(time * 2.25)) * 8;
  }

  var IndoorSims = {
    drawRoom1: function (ctx, w, h, time, val, isTour) {
      var v = demoPulse(time, isTour, val);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#c7e7fa", "#e8f6ff", true);
      var safeW = w > 720 ? w - 135 : w;
      var cx = safeW * 0.52, cylW = clamp(safeW * 0.16, 86, 138), cylH = h * 0.37;
      var cylTop = floorY - cylH - 18, cylBot = floorY - 18;
      var pressFrac = (v - 1) / 9;
      var pumpCycle = Math.sin(time * 4.4);
      var pistonY = cylTop + 30 + pressFrac * (cylH * 0.34) + pumpCycle * 10;

      ctx.fillStyle = "#c99438"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(cx - cylW * 0.7, cylBot - 14, cylW * 1.4, 24, 6); ctx.fill(); ctx.stroke();

      var elbowX = cx + cylW * 0.5 + clamp(safeW * 0.08, 42, 72);
      var pipeY = cylBot - 52;
      ctx.fillStyle = "rgba(85, 192, 248, 0.72)";
      ctx.fillRect(cx + cylW * 0.48, pipeY - 11, elbowX - (cx + cylW * 0.48) + 12, 22);
      art.drawGlassShell(ctx, cx + cylW * 0.48, pipeY - 12, elbowX - (cx + cylW * 0.48) + 12, 24, 4);

      var tubeW = 30, tubeTop = h * 0.18, tubeBot = pipeY + 12, tubeH = tubeBot - tubeTop;
      var waterRise = clamp(0.16 + pressFrac * 0.68 + pumpCycle * 0.12, 0.1, 0.94);
      var waterH = tubeH * waterRise;
      ctx.fillStyle = "rgba(82, 190, 248, 0.78)";
      ctx.fillRect(elbowX - tubeW / 2 + 2, tubeBot - waterH, tubeW - 4, waterH);
      art.drawGlassShell(ctx, elbowX - tubeW / 2, tubeTop, tubeW, tubeH, 6);
      art.drawBrassFlange(ctx, elbowX, tubeBot - 2, 18, 12);

      var gX = elbowX + clamp(safeW * 0.10, 56, 86), gY = cylBot - 36, gR = clamp(safeW * 0.055, 32, 46);
      ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx + cylW * 0.48, cylBot - 22); ctx.lineTo(gX, cylBot - 22); ctx.lineTo(gX, gY + 26); ctx.stroke();
      ctx.strokeStyle = "#d9a544"; ctx.lineWidth = 5; ctx.stroke();

      ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(gX, gY, gR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      var nAng = -Math.PI * 1.15 + clamp(pressFrac + pumpCycle * 0.16, 0, 1) * Math.PI * 1.3;
      ctx.strokeStyle = "#c93b2d"; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(gX, gY); ctx.lineTo(gX + Math.cos(nAng) * (gR - 10), gY + Math.sin(nAng) * (gR - 10)); ctx.stroke();

      var chamWaterH = Math.max(24, cylBot - pistonY - 12);
      ctx.fillStyle = "rgba(72, 178, 238, 0.86)";
      ctx.fillRect(cx - cylW / 2 + 3, pistonY + 12, cylW - 6, chamWaterH);

      ctx.fillStyle = "#8a99a6"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.fillRect(cx - cylW / 2 + 3, pistonY, cylW - 6, 14); ctx.strokeRect(cx - cylW / 2 + 3, pistonY, cylW - 6, 14);
      ctx.fillStyle = "#bcc8d2"; ctx.fillRect(cx - 7, pistonY - 78, 14, 78); ctx.strokeRect(cx - 7, pistonY - 78, 14, 78);

      art.drawBrassFlange(ctx, cx, cylTop + 4, 10, cylW + 18);
      art.drawGlassShell(ctx, cx - cylW / 2, cylTop + 8, cylW, cylH - 8, 6);

      var pivotX = cx - cylW * 0.25, pivotY = cylTop - 32, rodTopY = pistonY - 76;
      var handleEndX = cx - cylW * 0.98 - 22;
      var handleEndY = pivotY + (pivotY - rodTopY) * 1.15;
      ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx, rodTopY); ctx.lineTo(pivotX, pivotY); ctx.lineTo(handleEndX, handleEndY); ctx.stroke();
      ctx.strokeStyle = "#d9a24b"; ctx.lineWidth = 5.5; ctx.stroke();

      var rudScale = clamp(h / 520, 0.78, 1.35);
      var rudX = handleEndX - 36 * rudScale;
      window.Rud.draw(ctx, {
        x: rudX, y: floorY, scale: rudScale, facing: 1, pose: "push", time: time, mood: v >= 7 ? "focus" : "smile",
        rightTarget: { x: (handleEndX - rudX) / rudScale, y: (handleEndY - floorY) / rudScale }
      });

      art.drawPointerLabel(ctx, { text: "Water Pump",     lx: cx - cylW * 0.45, ly: cylTop - 52,      tx: pivotX,         ty: pivotY,             viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "High Pressure",  lx: cx - cylW * 0.85, ly: (pistonY + cylBot) / 2, tx: cx - cylW * 0.22, ty: (pistonY + cylBot) / 2, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Rising Water",   lx: elbowX + 76,      ly: tubeTop + 48,       tx: elbowX + 12,   ty: tubeTop + 56,      viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Pressure Gauge", lx: gX + 4,           ly: gY - gR - 26,       tx: gX,              ty: gY - gR + 4,       viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawRoom2: function (ctx, w, h, time, val, isTour) {
      var v = demoPulse(time, isTour, val);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#c6f0db", "#e8fbf2", false);
      var safeW = w > 720 ? w - 135 : w;
      var pipeX = safeW * 0.14, pipeW = safeW * 0.62, pipeY = h * 0.50, pipeH = clamp(h * 0.17, 68, 106);

      ctx.fillStyle = "#c99438"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      [0.22, 0.78].forEach(function (f) {
        var lx = pipeX + pipeW * f;
        ctx.fillRect(lx - 8, pipeY + pipeH / 2, 16, floorY - (pipeY + pipeH / 2));
        ctx.strokeRect(lx - 8, pipeY + pipeH / 2, 16, floorY - (pipeY + pipeH / 2));
      });

      var wg = ctx.createLinearGradient(0, pipeY - pipeH / 2, 0, pipeY + pipeH / 2);
      wg.addColorStop(0, "rgba(118, 224, 240, 0.72)"); wg.addColorStop(1, "rgba(44, 162, 224, 0.85)");
      ctx.fillStyle = wg;
      ctx.fillRect(pipeX, pipeY - pipeH * 0.36, pipeW, pipeH * 0.84);
      drawFlowArrows(ctx, pipeX + 18, pipeX + pipeW - 18, pipeY + 4, time, v, "#229c57");

      var wheelX = pipeX + pipeW * 0.52;
      ctx.save();
      ctx.translate(wheelX, pipeY);
      ctx.rotate(time * (0.6 + v * 0.78));
      ctx.fillStyle = "#d9a24c"; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      for (var i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillRect(-5, -pipeH * 0.42, 10, pipeH * 0.84); ctx.strokeRect(-5, -pipeH * 0.42, 10, pipeH * 0.84);
      }
      ctx.restore();

      art.drawGlassShell(ctx, pipeX, pipeY - pipeH / 2, pipeW, pipeH, 8);
      art.drawBrassFlange(ctx, pipeX + 6, pipeY, pipeH * 0.62, 14);
      art.drawBrassFlange(ctx, pipeX + pipeW - 6, pipeY, pipeH * 0.62, 14);

      var tapX = pipeX + pipeW + 44, tapY = pipeY + 2;
      ctx.fillStyle = "#cfa042"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.fillRect(pipeX + pipeW, tapY - 8, 44, 16); ctx.strokeRect(pipeX + pipeW, tapY - 8, 44, 16);
      ctx.fillRect(tapX - 8, tapY - 4, 16, 28); ctx.strokeRect(tapX - 8, tapY - 4, 16, 28);
      ctx.fillStyle = "#d9e3ea"; ctx.fillRect(tapX - 55, floorY + 2, 110, 24); ctx.strokeRect(tapX - 55, floorY + 2, 110, 24);
      ctx.fillStyle = "rgba(85, 192, 248, 0.78)";
      var jW = 6 + v * 1.4;
      ctx.fillRect(tapX - jW / 2, tapY + 24, jW, floorY + 12 - (tapY + 24));

      window.Rud.draw(ctx, { x: Math.max(60, pipeX - 12), y: floorY, scale: clamp(h / 520, 0.78, 1.32), facing: 1, pose: "point", time: time, mood: "happy" });
      art.drawPointerLabel(ctx, { text: "Water Pipe",     lx: pipeX + pipeW * 0.2,  ly: pipeY - pipeH * 0.85, tx: pipeX + pipeW * 0.2,  ty: pipeY - pipeH * 0.45, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Fast Flow",      lx: pipeX + pipeW * 0.34, ly: pipeY + pipeH * 0.88, tx: pipeX + pipeW * 0.34, ty: pipeY + pipeH * 0.35, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Spinning Wheel", lx: wheelX,               ly: pipeY - pipeH * 0.88, tx: wheelX,               ty: pipeY - pipeH * 0.42, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Water Tap",      lx: tapX,                 ly: tapY - 56,          tx: tapX,                 ty: tapY - 22,          viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawRoom3: function (ctx, w, h, time, val, isTour) {
      var v = demoPulse(time, isTour, val);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#e5d6f2", "#f6eefb", true);
      var safeW = w > 720 ? w - 135 : w;
      var frameX = safeW * 0.25, topBeamY = h * 0.20, tankW = clamp(safeW * 0.16, 98, 138), tankH = h * 0.22, tankX = frameX + 78;
      var hFrac = (v - 1) / 9;
      var tankBot = (floorY - 22) - hFrac * ((floorY - 22) - (topBeamY + tankH + 54));
      var tankTop = tankBot - tankH;

      ctx.fillStyle = "#a87040"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.fillRect(frameX - 10, topBeamY, 20, floorY - topBeamY); ctx.strokeRect(frameX - 10, topBeamY, 20, floorY - topBeamY);
      ctx.fillRect(frameX - 10, topBeamY, tankX + tankW / 2 - frameX + 20, 16); ctx.strokeRect(frameX - 10, topBeamY, tankX + tankW / 2 - frameX + 20, 16);

      var p1X = frameX, p2X = tankX + tankW / 2;
      ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(frameX - 18, floorY - 96); ctx.lineTo(p1X, topBeamY - 6); ctx.lineTo(p2X, topBeamY - 6); ctx.lineTo(p2X, tankTop - 22); ctx.stroke();
      ctx.strokeStyle = "#c99438"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(tankX + 12, tankTop + 4); ctx.quadraticCurveTo(p2X, tankTop - 36, tankX + tankW - 12, tankTop + 4); ctx.stroke();

      ctx.fillStyle = "rgba(92, 194, 248, 0.78)";
      ctx.fillRect(tankX + 3, tankTop + 26, tankW - 6, tankH - 28);
      art.drawGlassShell(ctx, tankX, tankTop, tankW, tankH, 8);

      var rulerX = tankX - 36;
      ctx.fillStyle = "#f7d58b"; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.fillRect(rulerX, topBeamY + 42, 18, floorY - (topBeamY + 42)); ctx.strokeRect(rulerX, topBeamY + 42, 18, floorY - (topBeamY + 42));

      var nozX = tankX + tankW, nozY = tankBot - 22, reach = 70 + hFrac * 135, trayX = tankX + tankW + 150;
      ctx.fillStyle = "#d9a24b"; ctx.fillRect(nozX - 2, nozY - 8, 22, 16); ctx.strokeRect(nozX - 2, nozY - 8, 22, 16);
      ctx.fillStyle = "#d9e3ea"; ctx.fillRect(trayX - 66, floorY + 2, 132, 22); ctx.strokeRect(trayX - 66, floorY + 2, 132, 22);
      ctx.strokeStyle = "rgba(80, 194, 248, 0.85)"; ctx.lineWidth = 10; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(nozX + 20, nozY); ctx.quadraticCurveTo(nozX + reach * 0.65, nozY + 6, Math.min(trayX + 55, nozX + reach + 24), floorY + 8); ctx.stroke();

      window.Rud.draw(ctx, { x: Math.max(58, frameX - 54), y: floorY, scale: clamp(h / 520, 0.78, 1.32), facing: 1, pose: "crank", phase: time * (2.5 + hFrac * 3.5), time: time, mood: "happy" });
      art.drawPointerLabel(ctx, { text: "Overhead Tank", lx: p2X,                ly: tankTop - 44, tx: p2X,                ty: tankTop + 6, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Height Scale",  lx: rulerX - 46,        ly: floorY - 76,  tx: rulerX + 4,         ty: floorY - 76, viewW: safeW, viewH: h, fontSize: 13 });
      art.drawPointerLabel(ctx, { text: "Water Flow",    lx: nozX + reach * 0.6 + 44, ly: nozY + 34, tx: nozX + reach * 0.45, ty: nozY + 28, viewW: safeW, viewH: h, fontSize: 13 });
    },

    drawRoom4: function (ctx, w, h, time, val, isTour) {
      var v = demoPulse(time, isTour, val);
      var art = window.UIArt;
      var floorY = drawRoomBox(ctx, w, h, "#fae6bd", "#fff6e1", false);
      var safeW = w > 720 ? w - 135 : w;
      var speedFrac = (v - 1) / 9;
      var pumpX = safeW * 0.11, pumpW = 54, pumpH = 92;

      ctx.fillStyle = "#c99438"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.fillRect(pumpX - pumpW * 0.65, floorY - 12, pumpW * 1.3, 12); ctx.strokeRect(pumpX - pumpW * 0.65, floorY - 12, pumpW * 1.3, 12);
      ctx.fillStyle = "rgba(88, 194, 248, 0.78)"; ctx.fillRect(pumpX - pumpW / 2 + 3, floorY - 56, pumpW - 6, 44);
      art.drawGlassShell(ctx, pumpX - pumpW / 2, floorY - pumpH - 12, pumpW, pumpH, 5);
      var hb = Math.sin(time * (3.2 + speedFrac * 2.5)) * 13;
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(pumpX, floorY - pumpH - 22); ctx.lineTo(pumpX - 38, floorY - pumpH + 10 + hb); ctx.stroke();

      var tankX = safeW * 0.21, tankW = clamp(safeW * 0.14, 86, 120), tankH = h * 0.19, tankTop = h * 0.24, tankBot = tankTop + tankH;
      ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pumpX + pumpW / 2, floorY - 38); ctx.lineTo(tankX - 18, floorY - 38); ctx.lineTo(tankX - 18, tankTop - 22);
      ctx.lineTo(tankX + tankW / 2, tankTop - 22); ctx.lineTo(tankX + tankW / 2, tankTop + 6);
      ctx.stroke();
      ctx.strokeStyle = "#62caf5"; ctx.lineWidth = 8; ctx.stroke();

      ctx.fillStyle = "#a37042"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.fillRect(tankX + 8, tankBot, 12, floorY - tankBot); ctx.strokeRect(tankX + 8, tankBot, 12, floorY - tankBot);
      ctx.fillRect(tankX + tankW - 20, tankBot, 12, floorY - tankBot); ctx.strokeRect(tankX + tankW - 20, tankBot, 12, floorY - tankBot);
      ctx.fillStyle = "rgba(88, 194, 248, 0.78)"; ctx.fillRect(tankX + 3, tankTop + 26, tankW - 6, tankH - 28);
      art.drawGlassShell(ctx, tankX, tankTop, tankW, tankH, 7);

      var pipeX = safeW * 0.42, pipeW = safeW * 0.45, pipeY = floorY - 96, wideH = 44, narrowH = 21;
      var x1 = pipeX + pipeW * 0.28, x2 = pipeX + pipeW * 0.42, x3 = pipeX + pipeW * 0.58, x4 = pipeX + pipeW * 0.72;
      ctx.strokeStyle = INK; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.moveTo(tankX + tankW, tankBot - 22); ctx.lineTo(pipeX - 24, tankBot - 22); ctx.lineTo(pipeX - 24, pipeY); ctx.lineTo(pipeX + 2, pipeY); ctx.stroke();
      ctx.strokeStyle = "#62caf5"; ctx.lineWidth = 11; ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pipeX, pipeY - wideH); ctx.lineTo(x1, pipeY - wideH);
      ctx.quadraticCurveTo(x2, pipeY - narrowH, x3, pipeY - narrowH);
      ctx.quadraticCurveTo(x4, pipeY - wideH, pipeX + pipeW, pipeY - wideH);
      ctx.lineTo(pipeX + pipeW, pipeY + wideH); ctx.lineTo(x4, pipeY + wideH);
      ctx.quadraticCurveTo(x3, pipeY + narrowH, x2, pipeY + narrowH);
      ctx.quadraticCurveTo(x1, pipeY + wideH, pipeX, pipeY + wideH);
      ctx.closePath();
      var vg = ctx.createLinearGradient(pipeX, pipeY, pipeX + pipeW, pipeY);
      vg.addColorStop(0, "rgba(76, 184, 240, 0.75)"); vg.addColorStop(0.5, "rgba(78, 224, 178, 0.85)"); vg.addColorStop(1, "rgba(76, 184, 240, 0.75)");
      ctx.fillStyle = vg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();

      art.drawBrassFlange(ctx, pipeX + 4, pipeY, wideH + 10, 12);
      art.drawBrassFlange(ctx, pipeX + pipeW - 4, pipeY, wideH + 10, 12);
      drawFlowArrows(ctx, pipeX + 12, pipeX + pipeW - 14, pipeY, time, v * 1.35, "#1f9c54");

      var tH = h * 0.28, tW = 24, tBaseY = pipeY - wideH, drop = 0.14 + speedFrac * 0.48;
      var tubes = [
        { x: pipeX + pipeW * 0.16, lvl: 0.82 },
        { x: pipeX + pipeW * 0.50, lvl: clamp(0.76 - drop, 0.16, 0.65) },
        { x: pipeX + pipeW * 0.84, lvl: 0.78 }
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

      var tapX = pipeX + pipeW + 30;
      ctx.fillStyle = "#cfa042"; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.fillRect(pipeX + pipeW, pipeY - 7, 30, 14); ctx.strokeRect(pipeX + pipeW, pipeY - 7, 30, 14);
      ctx.fillRect(tapX - 6, pipeY - 4, 12, 24); ctx.strokeRect(tapX - 6, pipeY - 4, 12, 24);
      var jetW = 5 + speedFrac * 12;
      var jetCurve = 12 + speedFrac * 34;
      ctx.strokeStyle = "rgba(80, 194, 248, 0.88)"; ctx.lineWidth = jetW; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tapX, pipeY + 20); ctx.quadraticCurveTo(tapX + jetCurve * 0.5, pipeY + 56, tapX + jetCurve, floorY + 10); ctx.stroke();
      ctx.fillStyle = "#d9e3ea"; ctx.fillRect(tapX - 24, floorY + 2, 76 + jetCurve, 18); ctx.strokeRect(tapX - 24, floorY + 2, 76 + jetCurve, 18);

      window.Rud.draw(ctx, { x: pipeX - 58, y: floorY, scale: clamp(h / 560, 0.68, 1.15), facing: 1, pose: "point", time: time, mood: "happy" });
      art.drawPointerLabel(ctx, { text: "Pressure Energy",  lx: pumpX + 8,          ly: floorY - pumpH - 54, tx: pumpX,            ty: floorY - pumpH - 12, viewW: safeW, viewH: h, fontSize: 12, bg: "#dceeff" });
      art.drawPointerLabel(ctx, { text: "Potential Energy", lx: tankX + tankW / 2,  ly: tankTop - 42,        tx: tankX + tankW / 2, ty: tankTop + 4,        viewW: safeW, viewH: h, fontSize: 12, bg: "#eee4fb" });
      art.drawPointerLabel(ctx, { text: "Kinetic Energy",   lx: pipeX + pipeW * 0.5, ly: pipeY + wideH + 28, tx: pipeX + pipeW * 0.5, ty: pipeY + narrowH + 2, viewW: safeW, viewH: h, fontSize: 12, bg: "#dff7e9" });
      art.drawPointerLabel(ctx, { text: "Low Level",        lx: tubes[1].x,         ly: pipeY - narrowH - tH - 16, tx: tubes[1].x, ty: pipeY - narrowH - tH * tubes[1].lvl, viewW: safeW, viewH: h, fontSize: 12 });
    }
  };

  window.IndoorSims = IndoorSims;
})();
