(function () {
  "use strict";
  var INK = "#4a3728";

  var HOUSE = {
    worldW: 1600,
    worldH: 900,
    groundY: 790,
    leftX: 370,
    rightX: 1230,
    leftW: 330,
    stairX: 700,
    stairW: 200,
    rightRoomX: 900,
    rightW: 330,
    roofY: 270,
    floor1Top: 280,
    floor1Bot: 530,
    floor0Top: 540,
    floor0Bot: 790,

    spots: [
      { id: "room1", label: "1. Pressure Energy",     type: "indoor",  x: 378,  y: 288, w: 314, h: 234 },
      { id: "room2", label: "2. Kinetic Energy",      type: "indoor",  x: 908,  y: 288, w: 314, h: 234 },
      { id: "room3", label: "3. Potential Energy",    type: "indoor",  x: 378,  y: 548, w: 314, h: 234 },
      { id: "room4", label: "4. Bernoulli's Theorem", type: "indoor",  x: 908,  y: 548, w: 314, h: 234 },
      { id: "plane", label: "Aeroplane Wing",         type: "outdoor", x: 24,   y: 525, w: 320, h: 170 },
      { id: "spray", label: "Atomizer / Spray",       type: "outdoor", x: 118,  y: 695, w: 185, h: 125 },
      { id: "roof",  label: "Tin Roof",               type: "outdoor", x: 1250, y: 455, w: 185, h: 195 },
      { id: "ball",  label: "Spinning Ball",          type: "outdoor", x: 1260, y: 625, w: 315, h: 145 },
      { id: "land",  label: "Landing",                type: "outdoor", x: 1250, y: 745, w: 180, h: 115 }
    ],

    hitTest: function (wx, wy) {
      for (var i = this.spots.length - 1; i >= 0; i--) {
        var s = this.spots[i];
        if (wx >= s.x && wx <= s.x + s.w && wy >= s.y && wy <= s.y + s.h) return s;
      }
      return null;
    },

    drawWorld: function (ctx, time, state) {
      state = state || {};
      this._drawSky(ctx, time);
      this._drawHillsAndTrees(ctx, time);
      this._drawLawn(ctx);
      this._drawOutdoorMinis(ctx, time);
      this._drawHouseShell(ctx);
      this._drawTerrace(ctx, time, state.terraceButtonPressed, state.hatchOpen);
      this._drawStairwell(ctx, state);
      this._drawIndoorPreviews(ctx, time);
      this._drawExteriorLabels(ctx, state.hoveredId);
    },

    _drawSky: function (ctx, time) {
      var sg = ctx.createLinearGradient(0, 0, 0, this.groundY);
      sg.addColorStop(0, "#8ed0f7");
      sg.addColorStop(0.55, "#c6ebff");
      sg.addColorStop(1, "#eaf7ff");
      ctx.fillStyle = sg;
      ctx.fillRect(-400, -300, this.worldW + 800, this.groundY + 320);

      var drift1 = (time * 9) % (this.worldW + 300);
      var drift2 = (time * 6 + 600) % (this.worldW + 300);
      this._drawCloud(ctx, drift1 - 150, 128, 1.0);
      this._drawCloud(ctx, drift2 - 150, 195, 0.72);
      this._drawCloud(ctx, 1360 + Math.sin(time * 0.4) * 18, 135, 0.92);
    },

    _drawCloud: function (ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.arc(30, -10, 34, 0, Math.PI * 2);
      ctx.arc(64, -2, 26, 0, Math.PI * 2);
      ctx.arc(-28, 4, 21, 0, Math.PI * 2);
      ctx.fillRect(-30, 0, 96, 26);
      ctx.fill();
      ctx.restore();
    },

    _drawHillsAndTrees: function (ctx, time) {
      ctx.fillStyle = "#b5e09e";
      ctx.beginPath();
      ctx.moveTo(-400, this.groundY);
      ctx.quadraticCurveTo(180, 560, 560, 680);
      ctx.quadraticCurveTo(1060, 540, 1480, 610);
      ctx.quadraticCurveTo(1750, 580, 2000, this.groundY);
      ctx.closePath();
      ctx.fill();

      var trees = [
        { x: 95, y: 610, s: 1.05 },
        { x: 255, y: 590, s: 0.85 },
        { x: 1475, y: 575, s: 1.08 },
        { x: 1555, y: 615, s: 0.78 }
      ];
      for (var i = 0; i < trees.length; i++) {
        var t = trees[i];
        var sway = Math.sin(time * 1.4 + i) * 2;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.scale(t.s, t.s);
        ctx.fillStyle = "#9c704c";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-10, -10, 20, 95, 5);
        ctx.fill();
        ctx.stroke();
        ctx.translate(sway, 0);
        ctx.fillStyle = "#76bf66";
        ctx.beginPath();
        ctx.arc(0, -45, 42, 0, Math.PI * 2);
        ctx.arc(-28, -22, 30, 0, Math.PI * 2);
        ctx.arc(28, -22, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    },

    _drawLawn: function (ctx) {
      var gg = ctx.createLinearGradient(0, this.groundY - 120, 0, this.worldH + 220);
      gg.addColorStop(0, "#97d96c");
      gg.addColorStop(0.55, "#82c759");
      gg.addColorStop(1, "#6fb04b");
      ctx.fillStyle = gg;
      ctx.fillRect(-400, this.groundY - 115, this.worldW + 800, 520);
    },

    _drawHouseShell: function (ctx) {
      ctx.fillStyle = "rgba(50, 76, 30, 0.24)";
      ctx.beginPath();
      ctx.roundRect(this.leftX - 18, this.floor0Bot - 2, (this.rightX - this.leftX) + 36, 22, 11);
      ctx.fill();

      ctx.fillStyle = "#efe0c4";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(this.leftX - 10, this.floor1Top - 10, (this.rightX - this.leftX) + 20, (this.floor0Bot - this.floor1Top) + 20, 10);
      ctx.fill();
      ctx.stroke();

      var rooms = [
        { x: this.leftX,      y: this.floor1Top, w: this.leftW,  h: this.floor1Bot - this.floor1Top, c1: "#cdeaf9", c2: "#e8f6ff" },
        { x: this.rightRoomX, y: this.floor1Top, w: this.rightW, h: this.floor1Bot - this.floor1Top, c1: "#c7efdc", c2: "#e6faf0" },
        { x: this.leftX,      y: this.floor0Top, w: this.leftW,  h: this.floor0Bot - this.floor0Top, c1: "#e6d8f2", c2: "#f6eefb" },
        { x: this.rightRoomX, y: this.floor0Top, w: this.rightW, h: this.floor0Bot - this.floor0Top, c1: "#fae7bf", c2: "#fff6e0" }
      ];
      for (var i = 0; i < rooms.length; i++) {
        var r = rooms[i];
        var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
        g.addColorStop(0, r.c1);
        g.addColorStop(1, r.c2);
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);

        ctx.fillStyle = "#d9a972";
        ctx.fillRect(r.x, r.y + r.h - 24, r.w, 24);
        ctx.fillStyle = "#f4e6cc";
        ctx.fillRect(r.x, r.y + r.h - 32, r.w, 8);

        ctx.fillStyle = "#ffeeb0";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + 4, 22, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }

      this._drawRoofWing(ctx, this.leftX - 30, this.roofY, this.stairX - 18, 128);
      this._drawRoofWing(ctx, this.rightRoomX + 18, this.roofY, this.rightX + 30, 128);
    },

    _drawRoofWing: function (ctx, x1, baseY, x2, h) {
      var peakX = (x1 + x2) / 2;
      var peakY = baseY - h;
      var rg = ctx.createLinearGradient(0, peakY, 0, baseY);
      rg.addColorStop(0, "#eb734b");
      rg.addColorStop(1, "#c84f2f");
      ctx.fillStyle = rg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(x1, baseY);
      ctx.lineTo(peakX - 18, peakY);
      ctx.lineTo(peakX + 18, peakY);
      ctx.lineTo(x2, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },

    _drawTerrace: function (ctx, time, btnPressed, hatchOpen) {
      var tx = this.stairX - 18, tw = this.stairW + 36, ty = this.roofY;
      ctx.fillStyle = "#d9a972";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(tx, ty - 14, tw, 18);
      ctx.strokeRect(tx, ty - 14, tw, 18);

      ctx.fillStyle = "#fff5e2";
      ctx.lineWidth = 2.2;
      for (var rx = tx + 10; rx < tx + tw - 8; rx += 18) {
        ctx.fillRect(rx, ty - 56, 6, 42);
        ctx.strokeRect(rx, ty - 56, 6, 42);
      }
      ctx.fillRect(tx, ty - 62, tw, 8);
      ctx.strokeRect(tx, ty - 62, tw, 8);

      var hx = this.stairX + 14, hy = ty - 14;
      ctx.fillStyle = "#5c3f28";
      ctx.fillRect(hx, hy - 2, 54, 14);
      ctx.fillStyle = "#b87f4b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      if (hatchOpen) {
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx - 10, hy - 44);
        ctx.lineTo(hx + 22, hy - 44);
        ctx.lineTo(hx + 28, hy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(hx, hy - 8, 54, 9);
        ctx.strokeRect(hx, hy - 8, 54, 9);
      }

      var bx = this.stairX + 128, by = ty - 14;
      ctx.fillStyle = "#d9a23b";
      ctx.fillRect(bx - 16, by - 7, 32, 7);
      ctx.strokeRect(bx - 16, by - 7, 32, 7);
      ctx.fillRect(bx - 5, by - 46, 10, 39);
      ctx.strokeRect(bx - 5, by - 46, 10, 39);
      var pressOff = btnPressed ? 5 : 0;
      if (!btnPressed) {
        ctx.fillStyle = "rgba(255, 224, 102, " + (0.55 + Math.sin(time * 5) * 0.25) + ")";
        ctx.beginPath();
        ctx.arc(bx, by - 50, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = btnPressed ? "#ffd050" : "#ffdf66";
      ctx.beginPath();
      ctx.ellipse(bx, by - 48 + pressOff, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },

    _drawStairwell: function (ctx, state) {
      var sx = this.stairX, sw = this.stairW;
      var f1T = this.floor1Top, f1B = this.floor1Bot, f0T = this.floor0Top, f0B = this.floor0Bot;
      ctx.fillStyle = "#f2e1c4"; ctx.fillRect(sx, f1T, sw, f1B - f1T);
      ctx.fillStyle = "#ecd6b4"; ctx.fillRect(sx, f0T, sw, f0B - f0T);
      ctx.fillStyle = "#d9a972";
      ctx.fillRect(sx, f1B - 24, sw, 24);
      ctx.fillRect(sx, f0B - 24, sw, 24);
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.strokeRect(sx, f1T, sw, f1B - f1T);
      ctx.strokeRect(sx, f0T, sw, f0B - f0T);

      this._drawDoor(ctx, sx + 4, f1B - 24, 24, 118, !!state.door1L);
      this._drawDoor(ctx, sx + sw - 28, f1B - 24, 24, 118, !!state.door1R);
      this._drawDoor(ctx, sx + 4, f0B - 24, 24, 118, !!state.door0L);
      this._drawDoor(ctx, sx + sw - 28, f0B - 24, 24, 118, !!state.door0R);

      var mx = sx + sw / 2 - 28, my = f0B - 24 - 118;
      ctx.fillStyle = "#8a5a32"; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.roundRect(mx, my, 56, 118, [12, 12, 0, 0]); ctx.fill(); ctx.stroke();

      this._drawStairFlight(ctx, sx + 42, f1T + 6, sx + sw - 42, f1B - 24, 8, false);
      ctx.fillStyle = "#fff5e2"; ctx.lineWidth = 2;
      ctx.fillRect(sx + 40, f1B - 76, 52, 6); ctx.strokeRect(sx + 40, f1B - 76, 52, 6);
      this._drawStairFlight(ctx, sx + 44, f0T + 6, sx + sw - 44, f0B - 24, 8, true);
    },

    _drawStairFlight: function (ctx, x1, y1, x2, y2, steps, flipDir) {
      var dx = (x2 - x1) / steps, dy = (y2 - y1) / steps;
      ctx.save();
      ctx.fillStyle = "#d9a268"; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      for (var i = 0; i < steps; i++) {
        var sx = !flipDir ? x1 + i * dx : x2 - (i + 1) * dx;
        var sy = y1 + i * dy;
        ctx.fillRect(sx, sy, Math.abs(dx) + 2, dy + 2);
        ctx.strokeRect(sx, sy, Math.abs(dx) + 2, dy + 2);
      }
      ctx.restore();
    },

    _drawDoor: function (ctx, x, floorY, w, h, isOpen) {
      ctx.save();
      ctx.fillStyle = isOpen ? "#3c291b" : "#9c683c";
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.fillRect(x, floorY - h, w, h); ctx.strokeRect(x, floorY - h, w, h);
      ctx.restore();
    },

    _drawIndoorPreviews: function (ctx, time) {
      var art = window.UIArt;
      var r1x = this.leftX + 125, r1y = this.floor1Bot - 24;
      var pBob = Math.sin(time * 2.4) * 8;
      ctx.fillStyle = "#e3b046"; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.fillRect(r1x - 42, r1y - 14, 84, 14); ctx.strokeRect(r1x - 42, r1y - 14, 84, 14);
      ctx.fillStyle = "rgba(95, 190, 245, 0.72)";
      ctx.fillRect(r1x - 32, r1y - 82 + pBob * 0.5, 64, 68 - pBob * 0.5);
      art.drawGlassShell(ctx, r1x - 35, r1y - 128, 70, 114, 6);

      var r2x = this.rightRoomX + 20, r2y = this.floor1Bot - 110;
      ctx.fillStyle = "rgba(70, 190, 220, 0.65)";
      ctx.fillRect(r2x, r2y - 20, 250, 44);
      art.drawGlassShell(ctx, r2x, r2y - 24, 250, 48, 8);
      art.drawBrassFlange(ctx, r2x + 6, r2y, 30, 12);
      art.drawBrassFlange(ctx, r2x + 244, r2y, 30, 12);

      var r3x = this.leftX + 128, r3y = this.floor0Bot - 24;
      ctx.fillStyle = "rgba(95, 190, 245, 0.72)";
      ctx.fillRect(r3x - 42, r3y - 134, 70, 62);
      art.drawGlassShell(ctx, r3x - 44, r3y - 150, 74, 78, 8);

      var r4x = this.rightRoomX + 35, r4y = this.floor0Bot - 78;
      ctx.fillStyle = "rgba(72, 196, 224, 0.7)";
      ctx.fillRect(r4x + 56, r4y - 22, 210, 44);
      art.drawGlassShell(ctx, r4x + 56, r4y - 22, 210, 44, 8);
    },

    _drawOutdoorMinis: function (ctx, time) {
      var pb = Math.sin(time * 2.2) * 5;
      ctx.fillStyle = "#ffd154"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(185, 620 + pb, 56, 17, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#b87c4b";
      ctx.beginPath(); ctx.ellipse(215, 748, 52, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#b98050";
      ctx.fillRect(1265, 535, 118, 95); ctx.strokeRect(1265, 535, 118, 95);

      ctx.fillStyle = "#6bc259"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5;
      ctx.fillRect(1275, 675, 270, 90); ctx.strokeRect(1275, 675, 270, 90);

      ctx.fillStyle = "#ffd154"; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.arc(1338, 720 + Math.sin(time * 1.9) * 5, 28, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    },

    _drawExteriorLabels: function (ctx, hoveredId) {
      var art = window.UIArt;
      var tags = [
        { id: "room1", x: this.leftX + 165,      y: this.floor1Top + 34, text: "1. Pressure Energy" },
        { id: "room2", x: this.rightRoomX + 165, y: this.floor1Top + 34, text: "2. Kinetic Energy" },
        { id: "room3", x: this.leftX + 165,      y: this.floor0Top + 34, text: "3. Potential Energy" },
        { id: "room4", x: this.rightRoomX + 165, y: this.floor0Top + 34, text: "4. Bernoulli's Theorem" },
        { id: "plane", x: 176,  y: 545, text: "Aeroplane Wing" },
        { id: "spray", x: 215,  y: 832, text: "Atomizer / Spray" },
        { id: "roof",  x: 1326, y: 472, text: "Tin Roof" },
        { id: "ball",  x: 1472, y: 786, text: "Spinning Ball" },
        { id: "land",  x: 1338, y: 842, text: "Landing" }
      ];
      for (var i = 0; i < tags.length; i++) {
        var t = tags[i];
        art.drawRoomTag(ctx, t.x, t.y, t.text, t.id === hoveredId ? 17 : 15, 12);
      }
    }
  };

  window.HOUSE = HOUSE;
})();
