/* =========================================================
   js/house.js — 2-Part Daylight Cutaway Bungalow Renderer
   World coordinate space: 1600 x 900 (wide horizontal layout)
   ========================================================= */
(function () {
  "use strict";

  var INK = "#4a3728";

  var HOUSE = {
    worldW: 1600,
    worldH: 900,
    groundY: 790,

    // Main cutaway structure (2 indoor floors only + rooftop terrace)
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

    // Hitboxes for Explore Mode tapping (full house view)
    spots: [
      { id: "room1", label: "1. Pressure Energy",  type: "indoor",  x: 378, y: 288, w: 314, h: 234 },
      { id: "room2", label: "2. Kinetic Energy",   type: "indoor",  x: 908, y: 288, w: 314, h: 234 },
      { id: "room3", label: "3. Potential Energy", type: "indoor",  x: 378, y: 548, w: 314, h: 234 },
      { id: "room4", label: "4. Bernoulli's Theorem", type: "indoor", x: 908, y: 548, w: 314, h: 234 },
      { id: "plane", label: "Aeroplane Wing",      type: "outdoor", x: 24,  y: 525, w: 320, h: 170 },
      { id: "spray", label: "Atomizer / Spray",    type: "outdoor", x: 118, y: 695, w: 185, h: 125 },
      { id: "roof",  label: "Tin Roof",            type: "outdoor", x: 1250, y: 455, w: 185, h: 195 },
      { id: "ball",  label: "Spinning Ball",       type: "outdoor", x: 1260, y: 625, w: 315, h: 145 },
      { id: "land",  label: "Landing",             type: "outdoor", x: 1250, y: 745, w: 180, h: 115 }
    ],

    hitTest: function (wx, wy) {
      for (var i = this.spots.length - 1; i >= 0; i--) {
        var s = this.spots[i];
        if (wx >= s.x && wx <= s.x + s.w && wy >= s.y && wy <= s.y + s.h) {
          return s;
        }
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

      // Soft warm sun glow (top left)
      var sunG = ctx.createRadialGradient(165, 130, 18, 165, 130, 155);
      sunG.addColorStop(0, "rgba(255, 250, 200, 0.92)");
      sunG.addColorStop(0.35, "rgba(255, 238, 165, 0.45)");
      sunG.addColorStop(1, "rgba(255, 238, 165, 0)");
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(165, 130, 155, 0, Math.PI * 2);
      ctx.fill();

      // Gently drifting cartoon clouds
      var drift1 = (time * 9) % (this.worldW + 300);
      var drift2 = (time * 6 + 600) % (this.worldW + 300);
      this._drawCloud(ctx, drift1 - 150, 128, 1.0);
      this._drawCloud(ctx, drift2 - 150, 195, 0.72);
      this._drawCloud(ctx, 1360 + Math.sin(time * 0.4) * 18, 135, 0.92);

      // Subtle birds
      ctx.strokeStyle = "rgba(84, 108, 128, 0.55)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      var birds = [{ x: 245, y: 230 }, { x: 278, y: 215 }, { x: 1385, y: 240 }, { x: 1420, y: 222 }];
      for (var i = 0; i < birds.length; i++) {
        var b = birds[i];
        var flap = Math.sin(time * 4 + i) * 3.5;
        ctx.beginPath();
        ctx.moveTo(b.x - 10, b.y + flap);
        ctx.quadraticCurveTo(b.x - 4, b.y - 5, b.x, b.y);
        ctx.quadraticCurveTo(b.x + 4, b.y - 5, b.x + 10, b.y + flap);
        ctx.stroke();
      }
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
      // Far soft hills
      ctx.fillStyle = "#b5e09e";
      ctx.beginPath();
      ctx.moveTo(-400, this.groundY);
      ctx.quadraticCurveTo(180, 560, 560, 680);
      ctx.quadraticCurveTo(1060, 540, 1480, 610);
      ctx.quadraticCurveTo(1750, 580, 2000, this.groundY);
      ctx.closePath();
      ctx.fill();

      // Fluffy trees flanking the house
      var trees = [
        { x: 95,  y: 610, s: 1.05 },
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
        // Trunk
        ctx.fillStyle = "#9c704c";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-10, -10, 20, 95, 5);
        ctx.fill();
        ctx.stroke();
        // Canopy
        ctx.translate(sway, 0);
        ctx.fillStyle = "#76bf66";
        ctx.beginPath();
        ctx.arc(0, -45, 42, 0, Math.PI * 2);
        ctx.arc(-28, -22, 30, 0, Math.PI * 2);
        ctx.arc(28, -22, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Highlight puff
        ctx.fillStyle = "#9be082";
        ctx.beginPath();
        ctx.arc(-12, -55, 18, 0, Math.PI * 2);
        ctx.fill();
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

      // Subtle grass tufts
      ctx.strokeStyle = "rgba(68, 120, 42, 0.45)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      var tufts = [80, 320, 460, 740, 1080, 1340, 1520];
      for (var i = 0; i < tufts.length; i++) {
        var gx = tufts[i];
        var gy = this.groundY + 26 + (i % 3) * 14;
        ctx.beginPath();
        ctx.moveTo(gx - 6, gy);
        ctx.lineTo(gx - 10, gy - 8);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy - 11);
        ctx.moveTo(gx + 6, gy);
        ctx.lineTo(gx + 10, gy - 8);
        ctx.stroke();
      }
    },

    _drawHouseShell: function (ctx) {
      // Soft house ground shadow
      ctx.fillStyle = "rgba(50, 76, 30, 0.24)";
      ctx.beginPath();
      ctx.roundRect(this.leftX - 18, this.floor0Bot - 2, (this.rightX - this.leftX) + 36, 22, 11);
      ctx.fill();

      // Main thick cream outer frame
      ctx.fillStyle = "#efe0c4";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(this.leftX - 10, this.floor1Top - 10, (this.rightX - this.leftX) + 20, (this.floor0Bot - this.floor1Top) + 20, 10);
      ctx.fill();
      ctx.stroke();

      // Room pastel wall backgrounds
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

        // Warm wooden plank floor
        ctx.fillStyle = "#d9a972";
        ctx.fillRect(r.x, r.y + r.h - 24, r.w, 24);
        ctx.fillStyle = "#c9955e";
        ctx.fillRect(r.x, r.y + r.h - 24, r.w, 4);
        ctx.strokeStyle = "rgba(105, 68, 36, 0.3)";
        ctx.lineWidth = 1.6;
        for (var px = r.x + 36; px < r.x + r.w; px += 44) {
          ctx.beginPath();
          ctx.moveTo(px, r.y + r.h - 20);
          ctx.lineTo(px, r.y + r.h);
          ctx.stroke();
        }
        // Subtle baseboard
        ctx.fillStyle = "#f4e6cc";
        ctx.fillRect(r.x, r.y + r.h - 32, r.w, 8);

        // Ceiling dome lamp
        ctx.fillStyle = "#ffeeb0";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + 4, 22, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp room frame border
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }

      // Slanted terracotta tiled roofs on left & right of terrace
      this._drawRoofWing(ctx, this.leftX - 30, this.roofY, this.stairX - 18, 128);
      this._drawRoofWing(ctx, this.rightRoomX + 18, this.roofY, this.rightX + 30, 128);
    },

    _drawRoofWing: function (ctx, x1, baseY, x2, h) {
      var peakX = (x1 + x2) / 2;
      var peakY = baseY - h;

      // Terracotta fill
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

      // Tile horizontal scallops
      ctx.strokeStyle = "rgba(85, 32, 16, 0.36)";
      ctx.lineWidth = 2.2;
      for (var row = 1; row <= 4; row++) {
        var frac = row / 5;
        var ry = peakY + h * frac;
        var rx1 = (peakX - 18) + (x1 - (peakX - 18)) * frac + 6;
        var rx2 = (peakX + 18) + (x2 - (peakX + 18)) * frac - 6;
        ctx.beginPath();
        ctx.moveTo(rx1, ry);
        ctx.lineTo(rx2, ry);
        ctx.stroke();
      }
      // Tile ridge lines
      for (var col = -2; col <= 2; col++) {
        ctx.beginPath();
        ctx.moveTo(peakX + col * 14, peakY + 4);
        ctx.lineTo(peakX + col * 52, baseY - 2);
        ctx.stroke();
      }
    },

    _drawTerrace: function (ctx, time, btnPressed, hatchOpen) {
      var tx = this.stairX - 18;
      var tw = this.stairW + 36;
      var ty = this.roofY;

      // Wooden terrace floor strip
      ctx.fillStyle = "#d9a972";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(tx, ty - 14, tw, 18);
      ctx.strokeRect(tx, ty - 14, tw, 18);

      // Railing slats behind RUD
      ctx.fillStyle = "#fff5e2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      for (var rx = tx + 10; rx < tx + tw - 8; rx += 18) {
        ctx.fillRect(rx, ty - 56, 6, 42);
        ctx.strokeRect(rx, ty - 56, 6, 42);
      }
      ctx.fillRect(tx, ty - 62, tw, 8);
      ctx.strokeRect(tx, ty - 62, tw, 8);

      // Open/Closed roof hatch leading DOWN to 1st Floor staircase
      var hx = this.stairX + 14;
      var hy = ty - 14;
      ctx.fillStyle = "#5c3f28";
      ctx.fillRect(hx, hy - 2, 54, 14);
      if (hatchOpen) {
        ctx.fillStyle = "#b87f4b";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx - 10, hy - 44);
        ctx.lineTo(hx + 22, hy - 44);
        ctx.lineTo(hx + 28, hy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = "#b87f4b";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.fillRect(hx, hy - 8, 54, 9);
        ctx.strokeRect(hx, hy - 8, 54, 9);
      }

      // Glowing golden pedestal button
      var bx = this.stairX + 128;
      var by = ty - 14;
      ctx.fillStyle = "#d9a23b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(bx - 16, by - 7, 32, 7);
      ctx.strokeRect(bx - 16, by - 7, 32, 7);
      ctx.fillRect(bx - 5, by - 46, 10, 39);
      ctx.strokeRect(bx - 5, by - 46, 10, 39);
      var pressOff = btnPressed ? 5 : 0;
      var glow = 0.55 + Math.sin(time * 5) * 0.25;
      if (!btnPressed) {
        ctx.fillStyle = "rgba(255, 224, 102, " + glow + ")";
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
      var sx = this.stairX;
      var sw = this.stairW;
      var f1T = this.floor1Top, f1B = this.floor1Bot;
      var f0T = this.floor0Top, f0B = this.floor0Bot;

      // Warm creamy stairwell wall background
      ctx.fillStyle = "#f2e1c4";
      ctx.fillRect(sx, f1T, sw, f1B - f1T);
      ctx.fillStyle = "#ecd6b4";
      ctx.fillRect(sx, f0T, sw, f0B - f0T);

      // Floor slabs & wooden floors
      ctx.fillStyle = "#d9a972";
      ctx.fillRect(sx, f1B - 24, sw, 24);
      ctx.fillRect(sx, f0B - 24, sw, 24);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, f1T, sw, f1B - f1T);
      ctx.strokeRect(sx, f0T, sw, f0B - f0T);

      // Left & Right wooden doors on 1st Floor
      this._drawDoor(ctx, sx + 4, f1B - 24, 24, 118, !!state.door1L);
      this._drawDoor(ctx, sx + sw - 28, f1B - 24, 24, 118, !!state.door1R);
      // Left & Right wooden doors on Ground Floor
      this._drawDoor(ctx, sx + 4, f0B - 24, 24, 118, !!state.door0L);
      this._drawDoor(ctx, sx + sw - 28, f0B - 24, 24, 118, !!state.door0R);

      // Ground Floor MAIN EXIT DOOR (back wall center — leads outside to garden!)
      var mx = sx + sw / 2 - 28;
      var my = f0B - 24 - 118;
      ctx.fillStyle = "#8a5a32";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(mx, my, 56, 118, [12, 12, 0, 0]);
      ctx.fill();
      ctx.stroke();
      if (state.mainDoorOpen) {
        ctx.fillStyle = "#c8ecff";
        ctx.fillRect(mx + 6, my + 8, 44, 108);
      } else {
        ctx.fillStyle = "#a97142";
        ctx.fillRect(mx + 8, my + 12, 40, 44);
        ctx.fillRect(mx + 8, my + 64, 40, 44);
        ctx.fillStyle = "#ffd65c";
        ctx.beginPath();
        ctx.arc(mx + 44, my + 64, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1) UPPER STAIRS (Roof Hatch -> 1st Floor)
      this._drawStairFlight(ctx, sx + 42, f1T + 6, sx + sw - 42, f1B - 24, 8, false);
      // 1st Floor safety railing next to stairwell opening ONLY (not on Ground Floor!)
      ctx.fillStyle = "#fff5e2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(sx + 40, f1B - 76, 52, 6);
      ctx.strokeRect(sx + 40, f1B - 76, 52, 6);
      for (var p = 0; p < 4; p++) {
        ctx.fillRect(sx + 43 + p * 14, f1B - 70, 5, 46);
        ctx.strokeRect(sx + 43 + p * 14, f1B - 70, 5, 46);
      }

      // 2) LOWER STAIRS (1st Floor -> SOLID Ground Floor — NO basement stairs below!)
      this._drawStairFlight(ctx, sx + 44, f0T + 6, sx + sw - 44, f0B - 24, 8, true);

      // Ceiling lamps in stairwell
      ctx.fillStyle = "#ffeeb0";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx + sw / 2, f1T + 4, 15, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx + sw / 2, f0T + 4, 15, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    },

    _drawStairFlight: function (ctx, x1, y1, x2, y2, steps, flipDir) {
      var dx = (x2 - x1) / steps;
      var dy = (y2 - y1) / steps;
      ctx.save();
      // Wooden stair stringer backing
      ctx.fillStyle = "#b8824e";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (!flipDir) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2, y2 - 14);
        ctx.lineTo(x1 + 14, y1);
      } else {
        ctx.moveTo(x2, y1);
        ctx.lineTo(x1, y2);
        ctx.lineTo(x1, y2 - 14);
        ctx.lineTo(x2 - 14, y1);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Individual crisp steps
      for (var i = 0; i < steps; i++) {
        var sx = !flipDir ? x1 + i * dx : x2 - (i + 1) * dx;
        var sy = y1 + i * dy;
        ctx.fillStyle = "#d9a268";
        ctx.fillRect(sx, sy, Math.abs(dx) + 2, dy + 2);
        ctx.strokeRect(sx, sy, Math.abs(dx) + 2, dy + 2);
      }

      // Handrail line
      ctx.strokeStyle = "#825229";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (!flipDir) {
        ctx.moveTo(x1 + 2, y1 - 36);
        ctx.lineTo(x2 + 2, y2 - 42);
      } else {
        ctx.moveTo(x2 - 2, y1 - 36);
        ctx.lineTo(x1 - 2, y2 - 42);
      }
      ctx.stroke();
      ctx.strokeStyle = "#cfa06e";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    },

    _drawDoor: function (ctx, x, floorY, w, h, isOpen) {
      ctx.save();
      ctx.fillStyle = isOpen ? "#3c291b" : "#9c683c";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillRect(x, floorY - h, w, h);
      ctx.strokeRect(x, floorY - h, w, h);
      if (!isOpen) {
        ctx.fillStyle = "#ffd65c";
        ctx.beginPath();
        ctx.arc(x + w / 2 + 4, floorY - h * 0.48, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    /* Clean lightweight miniature previews INSIDE each room on Full House view */
    _drawIndoorPreviews: function (ctx, time) {
      var art = window.UIArt;

      // Room 1: Pressure Energy mini piston cylinder
      var r1x = this.leftX + 125, r1y = this.floor1Bot - 24;
      ctx.save();
      var pBob = Math.sin(time * 2.2) * 8;
      ctx.fillStyle = "#e3b046";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(r1x - 42, r1y - 14, 84, 14);
      ctx.strokeRect(r1x - 42, r1y - 14, 84, 14);
      // Blue water inside
      ctx.fillStyle = "rgba(95, 190, 245, 0.72)";
      ctx.fillRect(r1x - 32, r1y - 82 + pBob * 0.5, 64, 68 - pBob * 0.5);
      // Piston disc
      ctx.fillStyle = "#7c8c99";
      ctx.fillRect(r1x - 33, r1y - 92 + pBob, 66, 12);
      ctx.strokeRect(r1x - 33, r1y - 92 + pBob, 66, 12);
      // Rod & Handle
      ctx.fillRect(r1x - 5, r1y - 148 + pBob, 10, 56);
      ctx.strokeRect(r1x - 5, r1y - 148 + pBob, 10, 56);
      // Glass shell
      art.drawGlassShell(ctx, r1x - 35, r1y - 128, 70, 114, 6);
      // Side rising glass tube + mini gauge
      ctx.fillStyle = "rgba(95, 190, 245, 0.75)";
      ctx.fillRect(r1x + 56, r1y - 98 - pBob * 0.9, 14, 52 + pBob * 0.9);
      art.drawGlassShell(ctx, r1x + 54, r1y - 146, 18, 100, 5);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(r1x + 98, r1y - 68, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#d44b3c";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(r1x + 98, r1y - 68);
      ctx.lineTo(r1x + 98 + Math.cos(-1.6 + pBob * 0.08) * 14, r1y - 68 + Math.sin(-1.6 + pBob * 0.08) * 14);
      ctx.stroke();
      ctx.restore();

      // Room 2: Kinetic Energy mini glass pipe + spinning wheel
      var r2x = this.rightRoomX + 20, r2y = this.floor1Bot - 110;
      ctx.save();
      ctx.fillStyle = "rgba(70, 190, 220, 0.65)";
      ctx.fillRect(r2x, r2y - 20, 250, 44);
      art.drawGlassShell(ctx, r2x, r2y - 24, 250, 48, 8);
      art.drawBrassFlange(ctx, r2x + 6, r2y, 30, 12);
      art.drawBrassFlange(ctx, r2x + 244, r2y, 30, 12);
      // Spinning paddle wheel
      ctx.save();
      ctx.translate(r2x + 125, r2y);
      ctx.rotate(time * 2.8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = "#d9a24c";
      for (var bl = 0; bl < 6; bl++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillRect(-4, -20, 8, 40);
        ctx.strokeRect(-4, -20, 8, 40);
      }
      ctx.restore();
      ctx.restore();

      // Room 3: Potential Energy mini overhead tank + ruler
      var r3x = this.leftX + 128, r3y = this.floor0Bot - 24;
      ctx.save();
      ctx.fillStyle = "#a37042";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillRect(r3x - 54, r3y - 68, 12, 68);
      ctx.strokeRect(r3x - 54, r3y - 68, 12, 68);
      ctx.fillRect(r3x + 28, r3y - 68, 12, 68);
      ctx.strokeRect(r3x + 28, r3y - 68, 12, 68);
      ctx.fillRect(r3x - 60, r3y - 72, 106, 10);
      ctx.strokeRect(r3x - 60, r3y - 72, 106, 10);
      ctx.fillStyle = "rgba(95, 190, 245, 0.72)";
      ctx.fillRect(r3x - 42, r3y - 134, 70, 62);
      art.drawGlassShell(ctx, r3x - 44, r3y - 150, 74, 78, 8);
      // Curved jet
      ctx.strokeStyle = "#5cc6f5";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(r3x + 32, r3y - 84);
      ctx.quadraticCurveTo(r3x + 88, r3y - 80, r3x + 102, r3y - 12);
      ctx.stroke();
      // Height ruler
      ctx.fillStyle = "#f7d58b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(r3x + 126, r3y - 135, 18, 135);
      ctx.strokeRect(r3x + 126, r3y - 135, 18, 135);
      ctx.restore();

      // Room 4: Bernoulli's Theorem mini Venturi pipe + 3 tubes
      var r4x = this.rightRoomX + 35, r4y = this.floor0Bot - 78;
      ctx.save();
      // Tank on left corner
      ctx.fillStyle = "rgba(95, 190, 245, 0.75)";
      ctx.fillRect(r4x, r4y - 76, 44, 42);
      art.drawGlassShell(ctx, r4x - 2, r4y - 88, 48, 54, 5);
      // Mini wide-narrow-wide pipe
      ctx.fillStyle = "rgba(72, 196, 224, 0.7)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r4x + 56, r4y - 22);
      ctx.lineTo(r4x + 115, r4y - 22);
      ctx.quadraticCurveTo(r4x + 145, r4y - 10, r4x + 175, r4y - 10);
      ctx.quadraticCurveTo(r4x + 205, r4y - 22, r4x + 235, r4y - 22);
      ctx.lineTo(r4x + 266, r4y - 22);
      ctx.lineTo(r4x + 266, r4y + 22);
      ctx.lineTo(r4x + 235, r4y + 22);
      ctx.quadraticCurveTo(r4x + 205, r4y + 10, r4x + 175, r4y + 10);
      ctx.quadraticCurveTo(r4x + 145, r4y + 22, r4x + 115, r4y + 22);
      ctx.lineTo(r4x + 56, r4y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 3 pressure tubes (high, low, high)
      var tubes = [{ x: r4x + 88, h: 68 }, { x: r4x + 165, h: 32 }, { x: r4x + 232, h: 64 }];
      for (var t = 0; t < tubes.length; t++) {
        var tb = tubes[t];
        ctx.fillStyle = "rgba(85, 190, 248, 0.78)";
        ctx.fillRect(tb.x + 2, r4y - 18 - tb.h, 12, tb.h);
        art.drawGlassShell(ctx, tb.x, r4y - 102, 16, 84, 3);
      }
      ctx.restore();
    },

    _drawOutdoorMinis: function (ctx, time) {
      // LEFT LAWN: Mini runway + cute aeroplane
      ctx.save();
      ctx.fillStyle = "#7a848a";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-80, 745);
      ctx.lineTo(356, 610);
      ctx.lineTo(356, 650);
      ctx.lineTo(-80, 810);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Yellow cartoon plane bobbing gently
      var pb = Math.sin(time * 2.2) * 5;
      ctx.translate(185, 620 + pb);
      ctx.rotate(-0.2);
      ctx.fillStyle = "#ffd154";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff7df";
      ctx.beginPath();
      ctx.moveTo(-24, -2);
      ctx.lineTo(28, -14);
      ctx.lineTo(14, 10);
      ctx.lineTo(-28, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tail
      ctx.fillStyle = "#ffd154";
      ctx.beginPath();
      ctx.moveTo(-42, -6);
      ctx.lineTo(-62, -32);
      ctx.lineTo(-40, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // LEFT LAWN FRONT: Garden patio table + spray bottle
      ctx.save();
      ctx.fillStyle = "#b87c4b";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(215, 748, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(208, 762, 14, 42);
      ctx.strokeRect(208, 762, 14, 42);
      // Perfume glass bottle
      ctx.fillStyle = "#ffe596";
      ctx.beginPath();
      ctx.arc(215, 728, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e06d7d";
      ctx.beginPath();
      ctx.arc(194, 712, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // RIGHT LAWN: Wooden shed + lifting tin roof
      ctx.save();
      var lift = Math.max(0, Math.sin(time * 2.5)) * 7;
      ctx.fillStyle = "#b98050";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(1265, 535, 118, 95);
      ctx.strokeRect(1265, 535, 118, 95);
      ctx.fillStyle = "#8a5a32";
      ctx.fillRect(1306, 566, 36, 64);
      ctx.strokeRect(1306, 566, 36, 64);
      // Tin roof slightly lifted by wind
      ctx.save();
      ctx.translate(1265, 535);
      ctx.rotate(-0.08 - lift * 0.015);
      ctx.fillStyle = "#b7c4cd";
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(132, 0);
      ctx.lineTo(116, -24);
      ctx.lineTo(8, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // RIGHT LAWN: Mini football pitch + curving ball
      ctx.save();
      ctx.fillStyle = "#6bc259";
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(1275, 675);
      ctx.lineTo(1545, 675);
      ctx.lineTo(1585, 765);
      ctx.lineTo(1335, 765);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Goal net
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.strokeRect(1480, 640, 62, 42);
      // Curving dashed arc & soccer ball
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = "#ffd95c";
      ctx.beginPath();
      ctx.moveTo(1365, 725);
      ctx.quadraticCurveTo(1415, 625, 1485, 648);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(1485 + Math.sin(time * 2) * 3, 648 + Math.cos(time * 2) * 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // RIGHT FRONT: Target landing pad + golden parachute
      ctx.save();
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(1338, 804, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e05a47";
      ctx.beginPath();
      ctx.ellipse(1338, 804, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.ellipse(1338, 804, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Mini floating golden canopy
      var py = 720 + Math.sin(time * 1.9) * 5;
      ctx.fillStyle = "#ffd154";
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(1338, py, 28, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },

    /* Clean room names ONLY on exterior overview (no sliders/formulas!) */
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
        var fs = t.id === hoveredId ? 17 : 15;
        art.drawRoomTag(ctx, t.x, t.y, t.text, fs, 12);
      }
    }
  };

  window.HOUSE = HOUSE;
})();
