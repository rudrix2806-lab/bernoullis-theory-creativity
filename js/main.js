/* =========================================================
   js/main.js — Uninterruptible Auto-Play Tour + Stair-Climb
   + Full House Pan/Tap Explore Mode + ≡ Menu Controls
   ========================================================= */
(function () {
  "use strict";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  var App = {
    canvas: null,
    ctx: null,
    w: 1,
    h: 1,
    dpr: 1,
    time: 0,
    lastMs: 0,

    // Mode: "tour" (locked uninterruptible video) | "house" (zoomed-out explore) | "scene" (inside room/app)
    mode: "tour",
    activeScene: null,
    transitionAlpha: 0,
    tourT: 0,
    _thudPlayed: false,

    // Camera pan/zoom for Full House Explore Mode
    camZoom: 1,
    camPanX: 0,
    camPanY: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: 0,
    hoveredId: null,

    // Live interactive slider values (default normal mid-high for nice visuals)
    vals: {
      room1: 7,
      room2: 8,
      room3: 8,
      room4: 7,
      plane: 8,
      spray: 7,
      roof: 7,
      ball: 7,
      land: 0
    },
    ballKickTimer: 0,
    landDropTimer: 0,

    // Auto-play timeline (normal crisp speed ~38s total, never boring!)
    segments: [
      { id: "credits", start: 0.0,  end: 4.7 },
      { id: "terrace", start: 4.7,  end: 8.2 },
      { id: "stairs1", start: 8.2,  end: 9.8 },
      { id: "room1",   start: 9.8,  end: 13.0, label: "1. Pressure Energy" },
      { id: "walk12",  start: 13.0, end: 14.0 },
      { id: "room2",   start: 14.0, end: 17.2, label: "2. Kinetic Energy" },
      { id: "stairs2", start: 17.2, end: 18.8 },
      { id: "room3",   start: 18.8, end: 22.0, label: "3. Potential Energy" },
      { id: "walk34",  start: 22.0, end: 23.0 },
      { id: "room4",   start: 23.0, end: 26.8, label: "4. Bernoulli's Theorem" },
      { id: "exit",    start: 26.8, end: 27.9 },
      { id: "plane",   start: 27.9, end: 30.8, label: "Aeroplane Wing" },
      { id: "spray",   start: 30.8, end: 33.1, label: "Atomizer / Spray" },
      { id: "roof",    start: 33.1, end: 35.4, label: "Tin Roof" },
      { id: "ball",    start: 35.4, end: 37.9, label: "Spinning Ball" },
      { id: "land",    start: 37.9, end: 40.6, label: "Landing" },
      { id: "outro",   start: 40.6, end: 41.8 }
    ],

    init: function () {
      this.canvas = document.getElementById("houseCanvas");
      this.ctx = this.canvas.getContext("2d");

      this.lockShield = document.getElementById("videoLockShield");
      this.sceneBadge = document.getElementById("sceneBadge");
      this.sceneBadgeText = document.getElementById("sceneBadgeText");
      this.btnBackHouse = document.getElementById("btnBackHouse");
      this.btnMenu = document.getElementById("btnMenu");
      this.menuPanel = document.getElementById("menuPanel");
      this.btnReplay = document.getElementById("btnReplay");
      this.btnSound = document.getElementById("btnSound");
      this.exploreHint = document.getElementById("exploreHint");
      this.controlCard = document.getElementById("controlCard");
      this.controlBody = document.getElementById("controlBody");
      this.endCardOverlay = document.getElementById("endCardOverlay");
      this.wing3dOverlay = document.getElementById("wing3dOverlay");
      this.btnCloseWing3d = document.getElementById("btnCloseWing3d");

      window.Credits.init(
        document.getElementById("creditCanvas"),
        document.getElementById("creditLayer")
      );
      window.Wing3D.init(
        document.getElementById("wing3dCanvas"),
        document.getElementById("wing3dAirSlider"),
        document.getElementById("wing3dAirVal")
      );

      this.resize();
      this._bindUI();
      this.startTour();

      this.lastMs = performance.now();
      var self = this;
      var tick = function (now) {
        var dt = Math.min(0.05, Math.max(0.001, (now - self.lastMs) / 1000));
        self.lastMs = now;
        self.update(dt);
        self.render();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },

    resize: function () {
      var w = window.innerWidth || 800;
      var h = window.innerHeight || 600;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + "px";
      this.canvas.style.height = h + "px";
      window.Credits.resize();
    },

    _bindUI: function () {
      var self = this;
      window.addEventListener("resize", function () { self.resize(); });

      // Block clicks/scrolls completely during locked video tour
      this.lockShield.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); });
      this.lockShield.addEventListener("touchstart", function (e) { e.preventDefault(); }, { passive: false });

      // Top-right ≡ menu (opening menu NEVER pauses video!)
      this.btnMenu.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = self.menuPanel.classList.toggle("hidden");
        self.btnMenu.setAttribute("aria-expanded", String(!open));
      });
      document.addEventListener("click", function () {
        self.menuPanel.classList.add("hidden");
        self.btnMenu.setAttribute("aria-expanded", "false");
      });
      this.menuPanel.addEventListener("click", function (e) { e.stopPropagation(); });

      this.btnReplay.addEventListener("click", function () {
        self.menuPanel.classList.add("hidden");
        self.startTour();
      });

      this.btnSound.addEventListener("click", function () {
        var on = window.SFX.toggle();
        self.btnSound.textContent = on ? "Sound: On" : "Sound: Off";
      });

      this.btnBackHouse.addEventListener("click", function () {
        self.enterHouseExplore();
      });

      this.btnCloseWing3d.addEventListener("click", function () {
        self.wing3dOverlay.classList.add("hidden");
        window.Wing3D.stop();
      });

      // Explore Mode pan & tap-to-zoom on full house canvas
      this.canvas.addEventListener("pointerdown", function (e) {
        if (self.mode !== "house") return;
        self.dragging = true;
        self.dragStartX = e.clientX;
        self.dragStartY = e.clientY;
        self.dragMoved = 0;
      });
      this.canvas.addEventListener("pointermove", function (e) {
        var pt = self._screenToWorld(e.clientX, e.clientY);
        if (self.mode === "house") {
          var hit = window.HOUSE.hitTest(pt.x, pt.y);
          self.hoveredId = hit ? hit.id : null;
          self.canvas.style.cursor = hit ? "pointer" : "grab";
        }
        if (!self.dragging || self.mode !== "house") return;
        var dx = e.clientX - self.dragStartX;
        var dy = e.clientY - self.dragStartY;
        self.dragMoved += Math.abs(dx) + Math.abs(dy);
        self.camPanX = clamp(self.camPanX + dx, -260, 260);
        self.camPanY = clamp(self.camPanY + dy, -160, 160);
        self.dragStartX = e.clientX;
        self.dragStartY = e.clientY;
      });
      this.canvas.addEventListener("pointerup", function (e) {
        if (self.mode !== "house") return;
        self.dragging = false;
        if (self.dragMoved < 10) {
          var pt = self._screenToWorld(e.clientX, e.clientY);
          var hit = window.HOUSE.hitTest(pt.x, pt.y);
          if (hit) self.openScene(hit.id, hit.label);
        }
      });
      this.canvas.addEventListener("pointercancel", function () { self.dragging = false; });
    },

    _getHouseTransform: function () {
      var H = window.HOUSE;
      var baseScale = Math.min(this.w / H.worldW, this.h / H.worldH);
      // Slight boost on wide tablets so house looks big & inviting
      var s = baseScale * this.camZoom;
      var ox = (this.w - H.worldW * s) / 2 + this.camPanX;
      var oy = (this.h - H.worldH * s) / 2 + this.camPanY;
      return { s: s, ox: ox, oy: oy };
    },

    _screenToWorld: function (sx, sy) {
      var tr = this._getHouseTransform();
      return { x: (sx - tr.ox) / tr.s, y: (sy - tr.oy) / tr.s };
    },

    startTour: function () {
      this.mode = "tour";
      this.tourT = 0;
      this.activeScene = null;
      this._thudPlayed = false;
      this.camZoom = 1;
      this.camPanX = 0;
      this.camPanY = 0;

      this.lockShield.classList.remove("unlocked");
      this.sceneBadge.classList.add("hidden");
      this.btnBackHouse.classList.add("hidden");
      this.exploreHint.classList.add("hidden");
      this.controlCard.classList.add("hidden");
      this.endCardOverlay.classList.add("hidden");
      this.wing3dOverlay.classList.add("hidden");
      window.Wing3D.stop();
      window.Credits.reset();
    },

    enterHouseExplore: function () {
      this.mode = "house";
      this.activeScene = null;
      this.camZoom = 1;
      this.camPanX = 0;
      this.camPanY = 0;
      this.transitionAlpha = 0.35;

      this.lockShield.classList.add("unlocked");
      window.Credits.hide();
      this.sceneBadge.classList.add("hidden");
      this.btnBackHouse.classList.add("hidden");
      this.controlCard.classList.add("hidden");
      this.endCardOverlay.classList.add("hidden");
      this.exploreHint.classList.remove("hidden");
    },

    openScene: function (id, label) {
      this.mode = "scene";
      this.activeScene = id;
      this.transitionAlpha = 0.45;
      this.ballKickTimer = 0;
      this.landDropTimer = 0;

      this.exploreHint.classList.add("hidden");
      this.sceneBadgeText.textContent = label || id;
      this.sceneBadge.classList.remove("hidden");
      this.btnBackHouse.classList.remove("hidden");
      this._buildControls(id);

      if (id === "land") {
        this.endCardOverlay.classList.remove("hidden");
      } else {
        this.endCardOverlay.classList.add("hidden");
      }
      if (window.SFX) window.SFX.pop(520, 0.08, 0.06);
    },

    _buildControls: function (id) {
      var self = this;
      var body = this.controlBody;
      body.innerHTML = "";

      var cfgMap = {
        room1: { lbl: "Push Force", key: "room1", bar: "blue",   unit: "Pressure", mul: 10 },
        room2: { lbl: "Flow Speed", key: "room2", bar: "green",  unit: "Speed",    mul: 1 },
        room3: { lbl: "Tank Height",key: "room3", bar: "purple", unit: "Height",   mul: 1 },
        room4: { lbl: "Flow Speed", key: "room4", bar: "green",  unit: "Speed",    mul: 1 },
        plane: { lbl: "Air Speed",  key: "plane", bar: "green",  unit: "Speed",    mul: 1, extra: "3d" },
        spray: { lbl: "Squeeze",    key: "spray", bar: "gold",   unit: "Mist",     mul: 10 },
        roof:  { lbl: "Wind Speed", key: "roof",  bar: "blue",   unit: "Wind",     mul: 10 },
        ball:  { lbl: "Spin",       key: "ball",  bar: "gold",   unit: "Spin",     mul: 1, extra: "kick" },
        land:  { extra: "drop" }
      };
      var cfg = cfgMap[id];
      if (!cfg) {
        this.controlCard.classList.add("hidden");
        return;
      }
      this.controlCard.classList.remove("hidden");

      if (cfg.key) {
        var cur = this.vals[cfg.key] || 7;
        var lblEl = document.createElement("div");
        lblEl.className = "ctrl-label";
        lblEl.textContent = cfg.lbl;

        var box = document.createElement("div");
        box.className = "ctrl-vslider-box";
        var rng = document.createElement("input");
        rng.type = "range";
        rng.className = "ctrl-range";
        rng.min = "1";
        rng.max = "10";
        rng.value = String(cur);
        box.appendChild(rng);

        var ratioEl = document.createElement("div");
        ratioEl.className = "ctrl-ratio";
        ratioEl.textContent = cur + " / 10";

        var bar = document.createElement("div");
        bar.className = "ctrl-bar";
        var fill = document.createElement("div");
        fill.className = "ctrl-bar-fill " + (cfg.bar || "");
        fill.style.height = (cur * 10) + "%";
        fill.style.width = (cur * 10) + "%";
        bar.appendChild(fill);

        var rd = document.createElement("div");
        rd.className = "ctrl-readout";
        rd.textContent = cfg.unit + ": " + (cur * cfg.mul);

        rng.addEventListener("input", function () {
          var nv = Number(rng.value) || 5;
          self.vals[cfg.key] = nv;
          ratioEl.textContent = nv + " / 10";
          fill.style.height = (nv * 10) + "%";
          fill.style.width = (nv * 10) + "%";
          rd.textContent = cfg.unit + ": " + (nv * cfg.mul);
        });

        body.appendChild(lblEl);
        body.appendChild(box);
        body.appendChild(ratioEl);
        body.appendChild(bar);
        body.appendChild(rd);
      }

      if (cfg.extra === "3d") {
        var b3d = document.createElement("button");
        b3d.type = "button";
        b3d.className = "ctrl-action-btn blue";
        b3d.textContent = "3D Wing";
        b3d.addEventListener("click", function () {
          self.wing3dOverlay.classList.remove("hidden");
          window.Wing3D.start();
        });
        body.appendChild(b3d);
      } else if (cfg.extra === "kick") {
        var bk = document.createElement("button");
        bk.type = "button";
        bk.className = "ctrl-action-btn";
        bk.textContent = "Kick Ball";
        bk.addEventListener("click", function () {
          self.ballKickTimer = 0.001;
          if (window.SFX) window.SFX.kick();
        });
        body.appendChild(bk);
      } else if (cfg.extra === "drop") {
        var bd = document.createElement("button");
        bd.type = "button";
        bd.className = "ctrl-action-btn";
        bd.textContent = "Drop Again";
        bd.addEventListener("click", function () {
          self.landDropTimer = 0.001;
          if (window.SFX) window.SFX.whoosh(0.25);
        });
        body.appendChild(bd);
      }
    },

    _currentSeg: function () {
      var t = this.tourT;
      for (var i = 0; i < this.segments.length; i++) {
        if (t < this.segments[i].end) return this.segments[i];
      }
      return this.segments[this.segments.length - 1];
    },

    update: function (dt) {
      this.time += dt;
      if (this.transitionAlpha > 0) {
        this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.6);
      }

      if (this.mode === "scene") {
        if (this.activeScene === "ball") {
          this.ballKickTimer = Math.min(1.4, this.ballKickTimer + dt * 0.95);
        } else if (this.activeScene === "land") {
          this.landDropTimer = Math.min(1.0, this.landDropTimer + dt * 0.36);
        }
        return;
      }

      if (this.mode === "tour") {
        this.tourT += dt;
        var seg = this._currentSeg();
        if (seg.id !== "credits") {
          window.Credits.hide();
        }
        if (seg.id === "terrace" && this.tourT >= 5.35 && !this._thudPlayed) {
          this._thudPlayed = true;
          if (window.SFX) window.SFX.thud();
        }
        if (this.tourT >= 41.8) {
          this.enterHouseExplore();
        }
      }
    },

    render: function () {
      var ctx = this.ctx;
      var w = this.w, h = this.h;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (this.mode === "house") {
        this._renderHouse(ctx, {});
      } else if (this.mode === "scene") {
        this._renderActiveScene(ctx, this.activeScene);
      } else {
        this._renderTour(ctx);
      }

      // Smooth fade transition when switching between house <-> room/app
      if (this.transitionAlpha > 0.01) {
        ctx.fillStyle = "rgba(255, 248, 232, " + this.transitionAlpha + ")";
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    },

    _renderHouse: function (ctx, houseState) {
      var tr = this._getHouseTransform();
      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.s, tr.s);
      houseState.hoveredId = this.hoveredId;
      window.HOUSE.drawWorld(ctx, this.time, houseState);
      ctx.restore();
    },

    _renderActiveScene: function (ctx, id) {
      var w = this.w, h = this.h, t = this.time;
      var Ind = window.IndoorSims;
      var Out = window.OutdoorSims;
      if (id === "room1") Ind.drawRoom1(ctx, w, h, t, this.vals.room1);
      else if (id === "room2") Ind.drawRoom2(ctx, w, h, t, this.vals.room2);
      else if (id === "room3") Ind.drawRoom3(ctx, w, h, t, this.vals.room3);
      else if (id === "room4") Ind.drawRoom4(ctx, w, h, t, this.vals.room4);
      else if (id === "plane") Out.drawPlane(ctx, w, h, t, this.vals.plane);
      else if (id === "spray") Out.drawSpray(ctx, w, h, t, this.vals.spray);
      else if (id === "roof")  Out.drawRoof(ctx, w, h, t, this.vals.roof);
      else if (id === "ball")  Out.drawBall(ctx, w, h, t, this.vals.ball, this.ballKickTimer);
      else if (id === "land")  Out.drawLanding(ctx, w, h, t, this.landDropTimer);
    },

    _renderTour: function (ctx) {
      var seg = this._currentSeg();
      var local = (this.tourT - seg.start) / Math.max(0.1, seg.end - seg.start);
      var H = window.HOUSE;

      if (seg.id === "credits") {
        this._renderHouse(ctx, {});
        window.Credits.render(this.tourT);
        return;
      }

      // Live full-house stair-climb / drop / main-door exit transitions!
      if (seg.id === "terrace" || seg.id === "stairs1" || seg.id === "walk12" || seg.id === "stairs2" || seg.id === "walk34" || seg.id === "exit" || seg.id === "outro") {
        var st = {};
        var rudX = H.stairX + 100, rudY = H.roofY - 14, rudPose = "idle", rudFacing = 1;
        var burstProg = 0;

        if (seg.id === "terrace") {
          var dropP = clamp(local / 0.28, 0, 1);
          rudY = lerp(80, H.roofY - 14, dropP * dropP);
          rudX = H.stairX + 150;
          if (dropP < 1) {
            rudPose = "fall";
          } else {
            burstProg = clamp((local - 0.28) / 0.28, 0, 1);
            var walkP = clamp((local - 0.42) / 0.40, 0, 1);
            rudX = lerp(H.stairX + 150, H.stairX + 128, walkP);
            rudPose = walkP < 1 ? "walk" : "point";
            rudFacing = -1;
            st.terraceButtonPressed = local > 0.78;
            st.hatchOpen = local > 0.85;
          }
        } else if (seg.id === "stairs1") {
          st.terraceButtonPressed = true;
          st.hatchOpen = true;
          st.door1L = local > 0.8;
          rudX = lerp(H.stairX + 46, H.stairX + 148, easeInOut(local));
          rudY = lerp(H.floor1Top + 14, H.floor1Bot - 24, easeInOut(local));
          rudPose = "stairDown";
          rudFacing = 1;
        } else if (seg.id === "walk12") {
          st.door1L = local < 0.3;
          st.door1R = local > 0.7;
          rudX = lerp(H.stairX + 20, H.stairX + H.stairW - 20, easeInOut(local));
          rudY = H.floor1Bot - 24;
          rudPose = "walk";
        } else if (seg.id === "stairs2") {
          st.door1R = local < 0.25;
          st.door0L = local > 0.8;
          rudX = lerp(H.stairX + H.stairW - 48, H.stairX + 44, easeInOut(local));
          rudY = lerp(H.floor0Top + 14, H.floor0Bot - 24, easeInOut(local));
          rudPose = "stairDown";
          rudFacing = -1;
        } else if (seg.id === "walk34") {
          st.door0L = local < 0.3;
          st.door0R = local > 0.7;
          rudX = lerp(H.stairX + 20, H.stairX + H.stairW - 20, easeInOut(local));
          rudY = H.floor0Bot - 24;
          rudPose = "walk";
        } else if (seg.id === "exit") {
          st.door0R = local < 0.3;
          st.mainDoorOpen = local > 0.45;
          rudX = lerp(H.stairX + H.stairW - 20, H.stairX + H.stairW / 2, easeInOut(local));
          rudY = H.floor0Bot - 24;
          rudPose = "walk";
          rudFacing = -1;
        } else {
          rudX = H.stairX + H.stairW / 2;
          rudY = H.floor0Bot - 24;
          rudPose = "wave";
        }

        var tr = this._getHouseTransform();
        ctx.save();
        ctx.translate(tr.ox, tr.oy);
        ctx.scale(tr.s, tr.s);
        H.drawWorld(ctx, this.time, st);
        window.Rud.draw(ctx, {
          x: rudX,
          y: rudY,
          scale: 0.72,
          facing: rudFacing,
          pose: rudPose,
          phase: this.time * 10,
          time: this.time,
          mood: seg.id === "terrace" && local < 0.28 ? "wow" : "happy"
        });
        if (burstProg > 0 && burstProg < 1) {
          window.UIArt.drawBurst(ctx, rudX, H.roofY - 14, burstProg, "धड़ाम!", H.worldW, H.worldH);
        }
        ctx.restore();
        return;
      }

      // Active full-screen zoomed-in room / outdoor scene during tour
      this._renderActiveScene(ctx, seg.id);
      if (seg.label) {
        window.UIArt.drawRoomTag(ctx, Math.min(this.w * 0.5, 160), 34, seg.label, 14, 14);
      }
    }
  };

  window.addEventListener("DOMContentLoaded", function () {
    App.init();
  });
})();
