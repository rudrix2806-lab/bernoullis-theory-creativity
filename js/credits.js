/* =========================================================
   js/credits.js — Full-screen Centered Marble-Lock Title
   + Marvel-style Diagonal Golden Sweep + Glowing Credit
   (NO small card/box around title or credit)
   ========================================================= */
(function () {
  "use strict";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function easeOutBack(t) {
    var c1 = 1.65;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  var Credits = {
    canvas: null,
    ctx: null,
    layer: null,
    width: 1,
    height: 1,
    dpr: 1,
    duration: 4.7,
    marbles: [],
    textCanvas: null,
    sweepCanvas: null,
    fontSize: 64,
    line1Y: 0,
    line2Y: 0,
    creditY: 0,
    _marbleSfxCount: 0,
    _chimePlayed: false,

    init: function (canvas, layer) {
      this.canvas = canvas;
      this.layer = layer;
      this.ctx = canvas.getContext("2d");
      this.resize();
    },

    resize: function () {
      if (!this.canvas) return;
      var w = window.innerWidth || 800;
      var h = window.innerHeight || 600;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + "px";
      this.canvas.style.height = h + "px";
      this._buildTypography();
    },

    reset: function () {
      this._marbleSfxCount = 0;
      this._chimePlayed = false;
      if (this.layer) {
        this.layer.classList.remove("hidden", "fade-out");
      }
    },

    hide: function () {
      if (this.layer) {
        this.layer.classList.add("hidden");
        this.layer.classList.remove("fade-out");
      }
    },

    _buildTypography: function () {
      var w = this.width;
      var h = this.height;
      var fs = Math.floor(Math.min(w * 0.112, h * 0.135, 108));
      fs = Math.max(34, fs);
      this.fontSize = fs;

      var centerY = h * 0.44;
      var lineGap = fs * 1.08;
      this.line1Y = centerY - lineGap * 0.5;
      this.line2Y = centerY + lineGap * 0.5;
      this.creditY = this.line2Y + fs * 0.92 + 24;

      // Build crisp offscreen text mask for both sampling & Marvel light sweep
      var tw = Math.max(1, Math.round(w));
      var th = Math.max(1, Math.round(h));
      var tc = document.createElement("canvas");
      tc.width = tw;
      tc.height = th;
      var tctx = tc.getContext("2d");

      tctx.textAlign = "center";
      tctx.textBaseline = "middle";
      tctx.font = "900 " + fs + "px 'Nunito','Trebuchet MS','Segoe UI',sans-serif";

      // Check width fit for "BERNOULLI'S" on narrow phones
      var measured = tctx.measureText("BERNOULLI'S").width;
      if (measured > w * 0.88) {
        fs = Math.max(28, Math.floor(fs * (w * 0.88 / measured)));
        this.fontSize = fs;
        lineGap = fs * 1.08;
        this.line1Y = centerY - lineGap * 0.5;
        this.line2Y = centerY + lineGap * 0.5;
        this.creditY = this.line2Y + fs * 0.92 + 22;
        tctx.font = "900 " + fs + "px 'Nunito','Trebuchet MS','Segoe UI',sans-serif";
      }

      // Draw bold golden embossed title onto offscreen canvas
      tctx.save();
      tctx.lineJoin = "round";
      tctx.lineWidth = Math.max(5, fs * 0.13);
      tctx.strokeStyle = "#4d2f0e";
      tctx.strokeText("BERNOULLI'S", w / 2, this.line1Y);
      tctx.strokeText("THEOREM", w / 2, this.line2Y);

      var goldGrad = tctx.createLinearGradient(0, this.line1Y - fs * 0.6, 0, this.line2Y + fs * 0.6);
      goldGrad.addColorStop(0.0, "#fff8d1");
      goldGrad.addColorStop(0.28, "#ffd95e");
      goldGrad.addColorStop(0.55, "#f0a51d");
      goldGrad.addColorStop(0.82, "#ffdf78");
      goldGrad.addColorStop(1.0, "#d48414");
      tctx.fillStyle = goldGrad;
      tctx.fillText("BERNOULLI'S", w / 2, this.line1Y);
      tctx.fillText("THEOREM", w / 2, this.line2Y);
      tctx.restore();
      this.textCanvas = tc;

      // Offscreen scratch canvas for masked Marvel diagonal light sweep
      var sc = document.createElement("canvas");
      sc.width = tw;
      sc.height = th;
      this.sweepCanvas = sc;

      // Sample mask pixels to generate golden marble targets
      var sampleStep = Math.max(7, Math.round(fs * 0.125));
      var img = tctx.getImageData(0, 0, tw, th).data;
      var pts = [];
      for (var y = Math.floor(this.line1Y - fs); y < Math.min(th, Math.ceil(this.line2Y + fs)); y += sampleStep) {
        if (y < 0) continue;
        for (var x = 0; x < tw; x += sampleStep) {
          var a = img[(y * tw + x) * 4 + 3];
          if (a > 170) {
            pts.push({ x: x, y: y });
          }
        }
      }

      // Cap marble count so animation stays silky smooth on Android phones
      var maxMarbles = w < 520 ? 175 : 270;
      if (pts.length > maxMarbles) {
        var filtered = [];
        var stride = pts.length / maxMarbles;
        for (var k = 0; k < maxMarbles; k++) {
          filtered.push(pts[Math.floor(k * stride)]);
        }
        pts = filtered;
      }

      // Deterministic pseudo-random scatter for clean swirl-in
      var marbles = [];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var angle = ((i * 137.508) % 360) * Math.PI / 180;
        var radius = Math.max(w, h) * (0.48 + ((i * 19) % 10) * 0.045);
        var normX = clamp(p.x / w, 0, 1);
        var isSkyAccent = (i % 13 === 0);
        marbles.push({
          tx: p.x,
          ty: p.y,
          sx: w / 2 + Math.cos(angle) * radius,
          sy: centerY + Math.sin(angle) * radius,
          delay: normX * 0.42 + ((i * 7) % 10) * 0.015,
          dur: 0.92 + ((i * 11) % 6) * 0.04,
          r: Math.max(3.2, sampleStep * 0.54),
          color: isSkyAccent ? "#8ae0ff" : (i % 3 === 0 ? "#fff1b8" : i % 2 === 0 ? "#ffd24d" : "#f2a31c")
        });
      }
      this.marbles = marbles;
    },

    render: function (t) {
      if (!this.ctx || !this.canvas) return;
      var ctx = this.ctx;
      var w = this.width;
      var h = this.height;
      var fs = this.fontSize;

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Soft translucent sky-tinted cinematic vignette (house stays subtly visible behind)
      var bgAlpha = t < 3.9 ? 0.52 : clamp(0.52 * (1 - (t - 3.9) / 0.8), 0, 0.52);
      var vig = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.08, w / 2, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(28, 44, 68, " + (bgAlpha * 0.92) + ")");
      vig.addColorStop(1, "rgba(18, 28, 44, " + (bgAlpha * 1.18) + ")");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // 1) Solid golden letters cross-fade in once marbles arrive
      var textAlpha = clamp((t - 1.25) / 0.45, 0, 1);
      if (textAlpha > 0 && this.textCanvas) {
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.shadowColor = "rgba(255, 200, 62, 0.48)";
        ctx.shadowBlur = 24;
        ctx.drawImage(this.textCanvas, 0, 0, w, h);
        ctx.restore();
      }

      // 2) Marvel-style diagonal golden light sweep masked STRICTLY inside letters
      if (t >= 1.85 && t <= 3.15 && this.sweepCanvas && this.textCanvas) {
        var sp = (t - 1.85) / 1.15;
        var sctx = this.sweepCanvas.getContext("2d");
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(this.textCanvas, 0, 0, w, h);
        sctx.globalCompositeOperation = "source-atop";
        var beamX = -w * 0.25 + sp * (w * 1.55);
        var beamW = Math.max(75, w * 0.14);
        var bg = sctx.createLinearGradient(beamX - beamW, 0, beamX + beamW, 0);
        bg.addColorStop(0, "rgba(255,255,255,0)");
        bg.addColorStop(0.35, "rgba(255,244,180,0.45)");
        bg.addColorStop(0.5, "rgba(255,255,255,0.95)");
        bg.addColorStop(0.65, "rgba(255,232,140,0.45)");
        bg.addColorStop(1, "rgba(255,255,255,0)");
        sctx.save();
        sctx.translate(beamX, h * 0.45);
        sctx.rotate(-0.34);
        sctx.fillStyle = bg;
        sctx.fillRect(-beamW, -h, beamW * 2, h * 2);
        sctx.restore();
        sctx.globalCompositeOperation = "source-over";

        ctx.drawImage(this.sweepCanvas, 0, 0, w, h);

        if (!this._chimePlayed && window.SFX) {
          this._chimePlayed = true;
          window.SFX.chime();
        }
      }

      // 3) Golden Marbles swooping in & locking with crisp bounce
      var marbleFade = t < 1.38 ? 1 : clamp(1 - (t - 1.38) / 0.36, 0, 1);
      if (marbleFade > 0.01) {
        var lockedNow = 0;
        for (var i = 0; i < this.marbles.length; i++) {
          var m = this.marbles[i];
          var localT = (t - m.delay) / m.dur;
          if (localT <= 0) continue;
          var p = localT >= 1 ? 1 : easeOutBack(localT);
          if (localT >= 1) lockedNow++;
          var x = m.sx + (m.tx - m.sx) * p;
          var y = m.sy + (m.ty - m.sy) * p;
          var r = m.r * (0.85 + Math.min(1, localT) * 0.15) * (0.4 + 0.6 * marbleFade);

          ctx.save();
          ctx.globalAlpha = marbleFade;
          var mg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
          mg.addColorStop(0, "#ffffff");
          mg.addColorStop(0.35, m.color);
          mg.addColorStop(1, "#7c4b10");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (lockedNow > this._marbleSfxCount + 12 && window.SFX) {
          this._marbleSfxCount = lockedNow;
          window.SFX.marble(lockedNow);
        }
      }

      // 4) Soft sparkle pops around title after lock
      if (t >= 1.9 && t <= 3.7) {
        var spAlpha = Math.sin(clamp((t - 1.9) / 1.8, 0, 1) * Math.PI);
        var stars = [
          { x: w * 0.24, y: this.line1Y - fs * 0.55 },
          { x: w * 0.78, y: this.line1Y - fs * 0.42 },
          { x: w * 0.19, y: this.line2Y + fs * 0.35 },
          { x: w * 0.82, y: this.line2Y + fs * 0.32 }
        ];
        ctx.save();
        ctx.fillStyle = "rgba(255, 250, 210, " + spAlpha + ")";
        for (var s = 0; s < stars.length; s++) {
          var pulse = 0.5 + 0.5 * Math.sin(t * 7 + s * 1.9);
          var sr = (6 + pulse * 7) * clamp(fs / 80, 0.55, 1.15);
          this._drawStar(ctx, stars[s].x, stars[s].y, sr);
        }
        ctx.restore();
      }

      // 5) Centered Glowing Credit directly underneath (NO box)
      if (t >= 2.25) {
        var cp = easeOutCubic(clamp((t - 2.25) / 0.78, 0, 1));
        var lineW = Math.min(w * 0.62, 360) * cp;
        var yBase = this.creditY + (1 - cp) * 18;

        ctx.save();
        ctx.globalAlpha = cp;

        // Golden expanding divider line + tiny center diamond
        var lg = ctx.createLinearGradient(w / 2 - lineW / 2, 0, w / 2 + lineW / 2, 0);
        lg.addColorStop(0, "rgba(255, 224, 128, 0)");
        lg.addColorStop(0.5, "rgba(255, 238, 168, 0.98)");
        lg.addColorStop(1, "rgba(255, 224, 128, 0)");
        ctx.strokeStyle = lg;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(w / 2 - lineW / 2, yBase - 22);
        ctx.lineTo(w / 2 + lineW / 2, yBase - 22);
        ctx.stroke();

        ctx.fillStyle = "#fff4bd";
        ctx.translate(w / 2, yBase - 22);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3.5, -3.5, 7, 7);
        ctx.restore();

        // Crisp text line: "Created & Designed by Somnath Dey"
        var subFs = clamp(Math.round(w * 0.032), 12, 16);
        var nameFs = clamp(Math.round(w * 0.068), 23, 40);

        ctx.save();
        ctx.globalAlpha = cp;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.font = "800 " + subFs + "px 'Nunito','Segoe UI',sans-serif";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(42, 28, 14, 0.78)";
        ctx.strokeText("CREATED & DESIGNED BY", w / 2, yBase + 2);
        ctx.fillStyle = "#fff4cf";
        ctx.fillText("CREATED & DESIGNED BY", w / 2, yBase + 2);

        ctx.font = "900 " + nameFs + "px 'Nunito','Trebuchet MS','Segoe UI',sans-serif";
        ctx.lineWidth = 5.5;
        ctx.strokeStyle = "#4d2f0e";
        ctx.shadowColor = "rgba(255, 204, 72, 0.65)";
        ctx.shadowBlur = 18;
        ctx.strokeText("Somnath Dey", w / 2, yBase + nameFs * 0.96);

        var ng = ctx.createLinearGradient(0, yBase + nameFs * 0.45, 0, yBase + nameFs * 1.45);
        ng.addColorStop(0, "#fffdf0");
        ng.addColorStop(0.55, "#ffd95e");
        ng.addColorStop(1, "#f2ab26");
        ctx.fillStyle = ng;
        ctx.fillText("Somnath Dey", w / 2, yBase + nameFs * 0.96);
        ctx.restore();
      }

      ctx.restore();
    },

    _drawStar: function (ctx, x, y, r) {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.closePath();
      ctx.fill();
    }
  };

  window.Credits = Credits;
})();
