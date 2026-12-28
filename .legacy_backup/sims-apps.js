(function () {
  "use strict";

  const C = {
    press: "#5da9ff",
    kin: "#34d399",
    pot: "#c084fc",
    gold: "#f5b942",
    goldHi: "#ffe08a",
    muted: "#94a3b8",
    bgTop: "#090f19",
    bgBot: "#121a28"
  };

  let inited = false;
  let els = {};
  let ctx = {};
  let c6El = null;

  /* ===== SIMULATION STATE ===== */
  const st = {
    // Room 6: Aeroplane & 3D Wing
    airTarget: 4, airVal: 4,
    jetX: 118, jetLaunch: false, jetYOff: 0, jetPitch: 0,
    wingZoom: false, wingZoomAnim: 0,
    rotY: -0.58, rotX: 0.30, dragging: false, lastPx: 0, lastPy: 0,
    airLines: [],
    // Room 7: Atomizer
    sprayTarget: 5, sprayVal: 5,
    bulbSqueeze: 0, sprayTimer: 0, tubeRise: 0.15,
    mist: [],
    // Room 8: Tin Roof
    windTarget: 4, windVal: 4, windStorm: false,
    roofLift: 0, roofTilt: 0,
    windStreaks: [], rain: [],
    // Room 9: Magnus Ball
    spinTarget: 6, spinVal: 6,
    ballActive: false, ballT: 0, ballTrail: [], spinAngle: 0,
    magFlow: [],
    // Room 10: Parachute Landing
    paraTime: 0, paraActive: true, paraLanded: false, paraSounded: false,
    confetti: [],
    // Speeches
    msg: { 6: "", 7: "", 8: "", 9: "" },
    msgT: { 6: 0, 7: 0, 8: 0, 9: 0 }
  };

  function say(room, text, dur = 2.6) {
    st.msg[room] = text;
    st.msgT[room] = dur;
  }

  function seed() {
    st.airLines = [];
    for (let i = 0; i < 20; i++) {
      st.airLines.push({ x: (i * 53) % 900, lane: (i % 10) / 9 });
    }
    st.mist = [];
    for (let i = 0; i < 65; i++) {
      st.mist.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 2 });
    }
    st.windStreaks = [];
    for (let i = 0; i < 24; i++) {
      st.windStreaks.push({ x: (i * 41) % 900, y: 42 + (i * 23) % 146, len: 34 + (i % 4) * 14 });
    }
    st.rain = [];
    for (let i = 0; i < 42; i++) {
      st.rain.push({ x: Math.random() * 900, y: Math.random() * 310, l: 10 + Math.random() * 10 });
    }
    st.magFlow = [];
    for (let i = 0; i < 16; i++) {
      st.magFlow.push({ u: Math.random(), lane: i < 8 ? -1 : 1, row: i % 8 });
    }
    st.confetti = [];
    for (let i = 0; i < 26; i++) {
      st.confetti.push({
        x: 280 + Math.random() * 340,
        y: 60 + Math.random() * 140,
        vx: (Math.random() - 0.5) * 60,
        vy: -25 - Math.random() * 55,
        col: i % 3 === 0 ? C.goldHi : (i % 3 === 1 ? C.kin : C.press),
        life: 0, max: 1.4
      });
    }
  }

  function drawLabBg(c, w, h, fy) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, C.bgTop);
    g.addColorStop(1, C.bgBot);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    c.strokeStyle = "rgba(148,163,184,0.05)";
    c.lineWidth = 1;
    for (let x = 0; x <= w; x += 36) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, fy); c.stroke(); }
    for (let y = 0; y <= fy; y += 36) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }

    const fl = c.createLinearGradient(0, fy, 0, h);
    fl.addColorStop(0, "#243044");
    fl.addColorStop(0.22, "#141b27");
    fl.addColorStop(1, "#0b0f17");
    c.fillStyle = fl;
    c.fillRect(0, fy, w, h - fy);
    c.fillStyle = "rgba(245,185,66,0.45)";
    c.fillRect(0, fy, w, 2);
  }

  function drawPanel(c, x, y, w, h, title, color, R) {
    c.save();
    c.fillStyle = "rgba(10,15,24,0.88)";
    c.strokeStyle = color;
    c.lineWidth = 1.5;
    R.roundRect(c, x, y, w, h, 10);
    c.fill(); c.stroke();
    c.fillStyle = color;
    c.font = "800 10px system-ui, sans-serif";
    c.textAlign = "left";
    c.fillText(title, x + 12, y + 18);
    c.restore();
  }

  /* ===== ROOM 6: OPEN-TOP JET & DRAGGABLE 3D AEROFOIL (900x400) ===== */
  function project3D(x, y, z, cx, cy) {
    const cosY = Math.cos(st.rotY), sinY = Math.sin(st.rotY);
    const cosX = Math.cos(st.rotX), sinX = Math.sin(st.rotX);
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const dist = 6.6;
    const sc = 590 / Math.max(1.2, dist + z2);
    return { x: cx + x1 * sc, y: cy - y2 * sc, z: z2, s: sc };
  }

  function airfoilPt(u, top) {
    const yt = 0.28 * (0.2969 * Math.sqrt(Math.max(0, u)) - 0.1260 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1015 * u * u * u * u) / 0.2;
    const yc = 0.19 * Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, u)), 0.78));
    return top ? (yc + yt * 1.45) : (yc - yt * 0.42);
  }

  function draw3DWing(c, t, R) {
    const cx = 445, cy = 208;
    const aNorm = R.clamp((st.airVal - 1) / 9, 0, 1);

    // Subtle radial wind-tunnel spotlight
    const rg = c.createRadialGradient(cx, cy, 40, cx, cy, 380);
    rg.addColorStop(0, "rgba(52,211,153,0.14)");
    rg.addColorStop(0.55, "rgba(93,169,255,0.06)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = rg;
    c.fillRect(0, 0, 900, 400);

    // Build 3D airfoil solid mesh (5 span stations, 14 chordwise segments)
    const spanN = 5, chordN = 14;
    const chord = 2.75, span = 4.3;
    const faces = [];

    const stationPt = (si, ui, isTop) => {
      const sz = si / spanN;
      const z = (sz - 0.5) * span;
      const taper = 1 - sz * 0.26;
      const sweep = sz * 0.38;
      const x = (ui - 0.5) * chord * taper + sweep;
      const y = airfoilPt(ui, isTop) * taper;
      return project3D(x, y, z, cx, cy);
    };

    for (let si = 0; si < spanN; si++) {
      for (let ci = 0; ci < chordN; ci++) {
        const u0 = ci / chordN;
        const u1 = (ci + 1) / chordN;
        // Top cambered quad (High v, Low P)
        const t00 = stationPt(si, u0, true), t10 = stationPt(si, u1, true);
        const t11 = stationPt(si + 1, u1, true), t01 = stationPt(si + 1, u0, true);
        faces.push({ pts: [t00, t10, t11, t01], z: (t00.z + t10.z + t11.z + t01.z) * 0.25, top: true, u: u0 });
        // Bottom flatter quad (Low v, High P)
        const b00 = stationPt(si, u0, false), b10 = stationPt(si, u1, false);
        const b11 = stationPt(si + 1, u1, false), b01 = stationPt(si + 1, u0, false);
        faces.push({ pts: [b00, b01, b11, b10], z: (b00.z + b01.z + b11.z + b10.z) * 0.25, top: false, u: u0 });
      }
    }

    faces.sort((a, b) => b.z - a.z);

    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      c.beginPath();
      c.moveTo(f.pts[0].x, f.pts[0].y);
      c.lineTo(f.pts[1].x, f.pts[1].y);
      c.lineTo(f.pts[2].x, f.pts[2].y);
      c.lineTo(f.pts[3].x, f.pts[3].y);
      c.closePath();
      if (f.top) {
        const sh = Math.round(115 + (1 - f.u) * 85);
        c.fillStyle = `rgba(52, ${sh + 35}, 153, 0.86)`;
        c.strokeStyle = "rgba(167,243,208,0.34)";
      } else {
        const sh = Math.round(92 + (1 - f.u) * 65);
        c.fillStyle = `rgba(45, ${sh}, 210, 0.84)`;
        c.strokeStyle = "rgba(186,230,253,0.32)";
      }
      c.lineWidth = 0.8;
      c.fill(); c.stroke();
    }

    // Golden engineering airfoil ribs at root and tip
    [0, spanN].forEach((si) => {
      c.beginPath();
      for (let ci = 0; ci <= chordN; ci++) {
        const p = stationPt(si, ci / chordN, true);
        if (ci === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y);
      }
      for (let ci = chordN; ci >= 0; ci--) {
        const p = stationPt(si, ci / chordN, false);
        c.lineTo(p.x, p.y);
      }
      c.closePath();
      c.strokeStyle = C.goldHi;
      c.lineWidth = 2;
      c.stroke();
    });

    // 3D Streamline ribbons flowing past wing
    const speedTop = 1.05 + aNorm * 1.4;
    const speedBot = 0.58 + aNorm * 0.72;
    [-1.1, 0, 1.1].forEach((zOff, idx) => {
      const sz = (zOff + span / 2) / span;
      const taper = 1 - sz * 0.26;
      const sweep = sz * 0.38;
      // Top curve ribbon
      c.beginPath();
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        const x = (u - 0.5) * (chord + 2.4) * taper + sweep;
        const inWing = u > 0.22 && u < 0.78;
        const wU = R.clamp((u - 0.22) / 0.56, 0, 1);
        const y = inWing ? (airfoilPt(wU, true) * taper + 0.32) : (0.18 + (u < 0.5 ? 0 : -0.06));
        const p = project3D(x, y, zOff, cx, cy);
        if (k === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y);
      }
      c.strokeStyle = "rgba(52,211,153,0.68)";
      c.lineWidth = 2.2;
      c.stroke();

      // Moving fast top bead
      const buT = (t * speedTop + idx * 0.33) % 1;
      const wxT = (buT - 0.5) * (chord + 2.4) * taper + sweep;
      const wUT = R.clamp((buT - 0.22) / 0.56, 0, 1);
      const wyT = (buT > 0.22 && buT < 0.78) ? (airfoilPt(wUT, true) * taper + 0.32) : 0.16;
      const bpT = project3D(wxT, wyT, zOff, cx, cy);
      c.fillStyle = "#a7f3d0";
      c.beginPath(); c.arc(bpT.x, bpT.y, 4.2, 0, Math.PI * 2); c.fill();

      // Bottom flatter ribbon
      c.beginPath();
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        const x = (u - 0.5) * (chord + 2.4) * taper + sweep;
        const y = -0.34;
        const p = project3D(x, y, zOff, cx, cy);
        if (k === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y);
      }
      c.strokeStyle = "rgba(93,169,255,0.62)";
      c.lineWidth = 2;
      c.stroke();

      // Moving slower bottom bead
      const buB = (t * speedBot + idx * 0.33) % 1;
      const bpB = project3D((buB - 0.5) * (chord + 2.4) * taper + sweep, -0.34, zOff, cx, cy);
      c.fillStyle = "#bae6fd";
      c.beginPath(); c.arc(bpB.x, bpB.y, 3.6, 0, Math.PI * 2); c.fill();
    });

    // Center 3D Upward LIFT Arrow
    const lBase = project3D(0.05, 0.2, 0, cx, cy);
    const lTop = project3D(0.05, 1.35 + aNorm * 0.55, 0, cx, cy);
    R.drawArrow(c, lBase.x, lBase.y, lTop.x, lTop.y, C.goldHi, 5, 14);
    c.fillStyle = C.goldHi; c.font = "900 13px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("LIFT FORCE ↑", lTop.x, lTop.y - 12);

    // Side callouts
    drawPanel(c, 22, 22, 222, 82, "3D AEROFOIL VIEW", C.gold, R);
    c.fillStyle = C.kin; c.font = "700 11.5px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText("Top: Curved → High v → Low P", 34, 58);
    c.fillStyle = C.press;
    c.fillText("Bottom: Flat → Low v → High P", 34, 80);

    c.fillStyle = C.muted; c.font = "600 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("Drag anywhere on wing to rotate 3D • Tap 'Exit 3D Wing' to return to Runway", 450, 368);
  }

  function drawRoom6(t) {
    const c = ctx.r6; if (!c) return;
    const R = window.RUD, W = 900, H = 400, FY = 336;
    drawLabBg(c, W, H, FY);

    if (st.wingZoom) {
      draw3DWing(c, t, R);
      return;
    }

    const aNorm = R.clamp((st.airVal - 1) / 9, 0, 1);

    // Runway markings heading right toward side-gate
    c.fillStyle = "#1f2937";
    c.fillRect(0, FY, W, 16);
    c.fillStyle = "rgba(255,224,138,0.58)";
    for (let rx = 20; rx < W; rx += 64) {
      c.fillRect(rx, FY + 6, 36, 4);
    }

    // Open-top wind-tunnel airflow streamlines behind/around plane
    for (let i = 0; i < st.airLines.length; i++) {
      const a = st.airLines[i];
      const ly = 54 + a.lane * (FY - 110);
      const len = 34 + aNorm * 56;
      c.strokeStyle = a.lane < 0.45 ? "rgba(52,211,153,0.38)" : "rgba(93,169,255,0.28)";
      c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(a.x, ly); c.lineTo(a.x - len, ly); c.stroke();
    }

    // Inset Live Aerofoil Cross-Section Card (Top Left)
    drawPanel(c, 24, 22, 310, 152, "WING CROSS-SECTION (AEROFOIL)", C.gold, R);
    const ix = 178, iy = 104;
    // Upper fast streamline
    c.strokeStyle = C.kin; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(56, iy - 16); c.quadraticCurveTo(ix - 6, iy - 52, 304, iy - 12); c.stroke();
    // Lower slow streamline
    c.strokeStyle = C.press; c.lineWidth = 2;
    c.beginPath(); c.moveTo(56, iy + 22); c.quadraticCurveTo(ix, iy + 32, 304, iy + 20); c.stroke();

    // Animated beads on inset streams
    const btFast = (t * (0.9 + aNorm * 1.1)) % 1;
    const btSlow = (t * (0.5 + aNorm * 0.55)) % 1;
    const fpx = R.lerp(56, 304, btFast);
    const fpy = Math.pow(1 - btFast, 2) * (iy - 16) + 2 * (1 - btFast) * btFast * (iy - 52) + btFast * btFast * (iy - 12);
    c.fillStyle = "#a7f3d0"; c.beginPath(); c.arc(fpx, fpy, 3.6, 0, Math.PI * 2); c.fill();
    const spx = R.lerp(56, 304, btSlow);
    const spy = Math.pow(1 - btSlow, 2) * (iy + 22) + 2 * (1 - btSlow) * btSlow * (iy + 32) + btSlow * btSlow * (iy + 20);
    c.fillStyle = "#bae6fd"; c.beginPath(); c.arc(spx, spy, 3.2, 0, Math.PI * 2); c.fill();

    // Cambered airfoil silhouette inside inset
    c.beginPath();
    c.moveTo(ix - 76, iy + 8);
    c.bezierCurveTo(ix - 56, iy - 32, ix + 18, iy - 22, ix + 78, iy + 8);
    c.quadraticCurveTo(ix, iy + 18, ix - 76, iy + 8);
    c.closePath();
    c.fillStyle = "#334155"; c.fill();
    c.strokeStyle = C.goldHi; c.lineWidth = 2; c.stroke();

    c.font = "800 9.5px system-ui, sans-serif"; c.textAlign = "center";
    c.fillStyle = C.kin; c.fillText("High v → LOW P", ix, iy - 38);
    c.fillStyle = C.press; c.fillText("Low v → HIGH P", ix, iy + 46);
    R.drawArrow(c, ix, iy + 32, ix, iy + 14, C.press, 2.2, 7);

    // Open-Top Mini Jet carrying RUD!
    const jx = st.jetX;
    const jy = FY - 28 - st.jetYOff;

    // Ground shadow
    const shScale = R.clamp(1 - st.jetYOff / 180, 0.35, 1);
    c.fillStyle = `rgba(0,0,0,${(0.42 * shScale).toFixed(2)})`;
    c.beginPath(); c.ellipse(jx + 10, FY + 2, 74 * shScale, 6 * shScale, 0, 0, Math.PI * 2); c.fill();

    c.save();
    c.translate(jx, jy);
    c.rotate(-st.jetPitch);

    // Exhaust jet flame behind tail
    if (st.airVal > 2 || st.jetLaunch) {
      const fLen = 22 + aNorm * 44 + Math.sin(t * 48) * 9;
      const fg = c.createLinearGradient(-84, 0, -84 - fLen, 0);
      fg.addColorStop(0, "#fff8dc");
      fg.addColorStop(0.4, C.gold);
      fg.addColorStop(1, "rgba(249,115,22,0)");
      c.fillStyle = fg;
      c.beginPath(); c.moveTo(-78, -8); c.lineTo(-78 - fLen, 0); c.lineTo(-78, 8); c.closePath(); c.fill();
    }

    // Back fuselage tail fin
    c.fillStyle = "#334155"; c.strokeStyle = C.gold; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-72, -12); c.lineTo(-92, -48); c.lineTo(-60, -48); c.lineTo(-42, -12); c.closePath(); c.fill(); c.stroke();

    // Open-top cockpit RUD seated inside (drawn before front lip)
    R.draw(c, { x: 8, y: 12, scale: 0.72, pose: "sit", time: t, facing: 1, tag: true, goggles: true, speech: st.msgT[6] > 0 ? st.msg[6] : "" });

    // Lower fuselage sleek hull
    const bodyGrad = c.createLinearGradient(-80, -16, 92, 18);
    bodyGrad.addColorStop(0, "#1e293b");
    bodyGrad.addColorStop(0.55, "#334155");
    bodyGrad.addColorStop(1, "#475569");
    c.fillStyle = bodyGrad;
    c.beginPath();
    c.moveTo(-78, -8);
    c.lineTo(-22, -8);
    c.lineTo(-14, 2);
    c.lineTo(36, 2);
    c.lineTo(44, -8);
    c.quadraticCurveTo(86, -4, 98, 8);
    c.quadraticCurveTo(72, 20, -76, 16);
    c.closePath();
    c.fill();
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.8; c.stroke();

    // Golden racing stripe & airfoil wing on side
    c.fillStyle = C.gold;
    c.fillRect(-56, 8, 128, 3);
    c.fillStyle = "#1e293b"; c.strokeStyle = C.kin; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-26, 10); c.quadraticCurveTo(10, -4, 38, 10); c.closePath();
    c.fill(); c.stroke();

    // Mini windshield visor
    c.strokeStyle = "#7dd3fc"; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(38, -2); c.lineTo(26, -18); c.stroke();

    // Landing gear wheels
    c.fillStyle = "#0f172a"; c.strokeStyle = "#94a3b8"; c.lineWidth = 2;
    c.beginPath(); c.arc(-28, 22, 6.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(46, 22, 6.5, 0, Math.PI * 2); c.fill(); c.stroke();

    c.restore();

    // Live Upward Lift Vector above jet wing
    const liftLen = 28 + aNorm * 62 + (st.jetYOff > 8 ? 22 : 0);
    R.drawArrow(c, jx + 8, jy - 26, jx + 8, jy - 26 - liftLen, C.goldHi, 3.8, 12);
    c.fillStyle = C.goldHi; c.font = "900 11.5px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`LIFT (${(aNorm * 100).toFixed(0)}%)`, jx + 8, jy - 34 - liftLen);

    // Gate cue
    c.fillStyle = C.gold; c.font = "800 10.5px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText("RUNWAY EXIT →", W - 18, FY - 14);
  }

  /* ===== ROOM 7: ATOMIZER / PERFUME SPRAY (900x360) ===== */
  function drawRoom7(t) {
    const c = ctx.r7; if (!c) return;
    const R = window.RUD, W = 900, H = 360, FY = 304;
    drawLabBg(c, W, H, FY);

    const sNorm = R.clamp((st.sprayVal - 1) / 9, 0, 1);
    const activeJet = st.sprayTimer > 0 || st.bulbSqueeze > 0.1;

    // Bottle geometry
    const bx = 376, by = 188, bw = 132, bh = 114;
    const neckX = 420, neckY = 160, neckW = 44;
    const airY = 140;

    // Perfume Bottle body (cutaway glass)
    c.fillStyle = "rgba(15,23,42,0.85)";
    R.roundRect(c, bx, by, bw, bh, 18); c.fill();
    R.roundRect(c, neckX, neckY, neckW, by - neckY + 8, 6); c.fill();

    // Liquid inside bottle (warm golden-cyan essence)
    const liqTop = by + 34;
    const lg = c.createLinearGradient(0, liqTop, 0, by + bh);
    lg.addColorStop(0, "rgba(245,185,66,0.72)");
    lg.addColorStop(1, "rgba(180,83,9,0.82)");
    c.fillStyle = lg;
    R.roundRect(c, bx + 6, liqTop, bw - 12, by + bh - liqTop - 6, 12); c.fill();
    // Gentle meniscus ripple
    c.fillStyle = C.goldHi;
    c.fillRect(bx + 10, liqTop, bw - 20, 3);

    // Bottle outline
    c.strokeStyle = "#93c5fd"; c.lineWidth = 2.8;
    R.roundRect(c, bx, by, bw, bh, 18); c.stroke();

    // Atmospheric pressure (Patm) arrows pressing DOWN onto liquid inside bottle!
    const bob = Math.sin(t * 4) * 3;
    R.drawArrow(c, bx + 28, by + 8 + bob, bx + 28, liqTop - 4, C.press, 2.5, 8);
    R.drawArrow(c, bx + bw - 28, by + 8 + bob, bx + bw - 28, liqTop - 4, C.press, 2.5, 8);
    c.fillStyle = C.press; c.font = "800 10px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("Patm", bx + 28, by + 2);
    c.fillText("Patm", bx + bw - 28, by + 2);

    // Vertical Dip Tube inside liquid rising to air nozzle
    const tubeX = 436, tubeW = 12, tubeBot = by + bh - 14, tubeTop = airY + 4;
    c.fillStyle = "rgba(15,23,42,0.9)";
    c.fillRect(tubeX, tubeTop, tubeW, tubeBot - tubeTop);
    const maxRise = tubeBot - tubeTop;
    const fillRise = maxRise * st.tubeRise;
    c.fillStyle = C.gold;
    c.fillRect(tubeX + 2, tubeBot - fillRise, tubeW - 4, fillRise);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.6;
    c.strokeRect(tubeX, tubeTop, tubeW, tubeBot - tubeTop);

    // Horizontal Air Pipe from Rubber Bulb across Dip Tube to Nozzle
    c.fillStyle = "#334155";
    R.roundRect(c, 286, airY - 9, 212, 18, 5); c.fill();
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1.8;
    R.roundRect(c, 286, airY - 9, 212, 18, 5); c.stroke();
    // Nozzle tip cone
    c.fillStyle = C.gold;
    c.beginPath(); c.moveTo(498, airY - 8); c.lineTo(516, airY - 4); c.lineTo(516, airY + 4); c.lineTo(498, airY + 8); c.closePath(); c.fill();

    // Fast airflow lines inside nozzle when bulb squeezed
    if (activeJet) {
      c.strokeStyle = C.kin; c.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const ax = 300 + ((t * (260 + sNorm * 260) + i * 52) % 190);
        c.beginPath(); c.moveTo(ax, airY + (i % 2 === 0 ? -3 : 3)); c.lineTo(Math.min(500, ax + 24), airY + (i % 2 === 0 ? -3 : 3)); c.stroke();
      }
    }

    // Squeezable Rubber Bulb on Left
    const sq = st.bulbSqueeze;
    const blbX = 248, blbY = airY;
    const rx = 44 + sq * 5, ry = 36 - sq * 13;
    const bg = c.createRadialGradient(blbX - 10, blbY - 10, 6, blbX, blbY, rx);
    bg.addColorStop(0, "#fb7185");
    bg.addColorStop(1, "#9f1239");
    c.fillStyle = bg; c.strokeStyle = "#fda4af"; c.lineWidth = 2.2;
    c.beginPath(); c.ellipse(blbX, blbY, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke();

    // Fine Mist Spray Particles shooting right from nozzle
    for (let i = 0; i < st.mist.length; i++) {
      const m = st.mist[i];
      if (!m.active) continue;
      c.globalAlpha = R.clamp(m.life / m.max, 0, 1) * 0.85;
      c.fillStyle = i % 2 === 0 ? C.goldHi : "#a7f3d0";
      c.beginPath(); c.arc(m.x, m.y, m.r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;

    // Labels & Physics Callouts
    c.fillStyle = activeJet ? C.kin : C.muted;
    c.font = "800 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(activeJet ? "FAST AIR → LOW P!" : "Press bulb to blow air", 442, airY - 22);
    if (activeJet) {
      R.drawArrow(c, 442, liqTop + 18, 442, airY + 26, C.goldHi, 2.5, 8);
    }

    drawPanel(c, 646, 212, 232, 74, "BERNOULLI MECHANISM", C.gold, R);
    c.fillStyle = "#e2e8f0"; c.font = "600 11px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText("1. Fast air lowers nozzle P", 658, 250);
    c.fillText("2. Patm pushes liquid UP ↑", 658, 270);

    // RUD pressing bulb
    R.draw(c, {
      x: 158, y: FY, scale: 0.96,
      pose: activeJet ? "push" : "point",
      time: t, facing: 1,
      speech: st.msgT[7] > 0 ? st.msg[7] : ""
    });
  }

  /* ===== ROOM 8: BLOWING OFF OF TIN ROOFS (900x370) ===== */
  function drawRoom8(t) {
    const c = ctx.r8; if (!c) return;
    const R = window.RUD, W = 900, H = 370, FY = 314;
    drawLabBg(c, W, H, FY);

    const wNorm = R.clamp((st.windVal - 1) / 9, 0, 1);
    const windSpeed = 20 + wNorm * 110; // 20–130 km/h
    const pInside = 101.3;
    const pDrop = (windSpeed * windSpeed) / 1450; // illustrative aerodynamic drop in kPa
    const pOut = Math.max(82.0, pInside - pDrop);
    const dP = pInside - pOut;

    // Storm rain if strong wind
    if (wNorm > 0.45) {
      c.strokeStyle = `rgba(148,163,184,${(0.2 + (wNorm - 0.45) * 0.6).toFixed(2)})`;
      c.lineWidth = 1.4;
      for (let i = 0; i < st.rain.length; i++) {
        const rn = st.rain[i];
        c.beginPath(); c.moveTo(rn.x, rn.y); c.lineTo(rn.x + rn.l * 0.9, rn.y + rn.l); c.stroke();
      }
    }

    // House walls (cutaway front showing calm high-pressure air inside!)
    const hx = 304, hw = 276, hy = 188, hh = FY - hy;
    c.fillStyle = "rgba(29,79,145,0.28)";
    c.fillRect(hx, hy, hw, hh);
    c.strokeStyle = "#64748b"; c.lineWidth = 5;
    c.beginPath();
    c.moveTo(hx, hy); c.lineTo(hx, FY);
    c.moveTo(hx + hw, hy); c.lineTo(hx + hw, FY);
    c.stroke();

    // Door outline & window
    c.fillStyle = "rgba(15,23,42,0.7)";
    R.roundRect(c, hx + 32, FY - 72, 48, 72, 3); c.fill();
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.stroke();
    R.roundRect(c, hx + 162, hy + 34, 72, 48, 4); c.fill(); c.stroke();

    // Still high-pressure air particles & UPWARD arrows inside house
    c.fillStyle = C.press; c.font = "800 11.5px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("STILL AIR: HIGH P", hx + hw / 2, FY - 24);
    const upBob = Math.sin(t * 5) * 4;
    for (let ax = hx + 64; ax <= hx + hw - 64; ax += 74) {
      R.drawArrow(c, ax, hy + 56, ax, hy + 10 + upBob - st.roofLift * 0.35, C.press, 3.2, 10);
    }

    // Corrugated Tin Roof (lifts off & rattles when wind is strong!)
    const shake = wNorm > 0.45 ? Math.sin(t * 36) * (wNorm * 3.2) : 0;
    c.save();
    c.translate(hx + hw / 2, hy - 2 - st.roofLift + shake);
    c.rotate(st.roofTilt);
    // Triangular attic shadow edge
    c.fillStyle = "#1e293b";
    c.beginPath(); c.moveTo(-hw / 2 - 22, 4); c.lineTo(0, -48); c.lineTo(hw / 2 + 22, 4); c.closePath(); c.fill();
    // Corrugated bright tin sheet top
    const rg = c.createLinearGradient(-hw / 2, -48, hw / 2, 4);
    rg.addColorStop(0, "#94a3b8");
    rg.addColorStop(0.5, "#e2e8f0");
    rg.addColorStop(1, "#64748b");
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(-hw / 2 - 28, 6); c.lineTo(0, -52); c.lineTo(hw / 2 + 28, 6);
    c.lineTo(hw / 2 + 24, 14); c.lineTo(0, -42); c.lineTo(-hw / 2 - 24, 14); c.closePath(); c.fill();
    c.strokeStyle = C.gold; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#0f172a"; c.font = "900 10px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("TIN ROOF", 0, -14);
    c.restore();

    // Fast wind streamlines racing across the roof
    for (let i = 0; i < st.windStreaks.length; i++) {
      const ws = st.windStreaks[i];
      // Slight upward curve over roof crest
      let wy = ws.y;
      if (ws.x > hx - 30 && ws.x < hx + hw + 30) {
        const u = (ws.x - (hx - 30)) / (hw + 60);
        const hump = Math.sin(u * Math.PI) * 52;
        wy = Math.min(wy, hy - 18 - hump - st.roofLift * 0.45);
      }
      c.strokeStyle = wNorm > 0.5 ? C.kin : "rgba(52,211,153,0.55)";
      c.lineWidth = 1.8 + wNorm * 1.4;
      c.beginPath(); c.moveTo(ws.x, wy); c.lineTo(ws.x + ws.len * (0.6 + wNorm * 0.9), wy); c.stroke();
    }

    // Outside Low P callout
    c.fillStyle = C.kin; c.font = "800 11.5px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`FAST WIND (${windSpeed.toFixed(0)} km/h) → LOW P`, hx + hw / 2, 54);

    if (st.roofLift > 14) {
      c.fillStyle = C.goldHi; c.font = "900 13px system-ui, sans-serif";
      c.fillText("ROOF BLOWS OFF! (Pin > Pout)", hx + hw / 2, 80);
    }

    // Right Pressure Difference Panel
    drawPanel(c, 640, 48, 236, 224, "PRESSURE DIFFERENCE", C.gold, R);
    c.font = "700 12px system-ui, sans-serif"; c.textAlign = "left";
    c.fillStyle = C.kin; c.fillText("Outside Roof:", 656, 98);
    c.textAlign = "right"; c.fillText(`${pOut.toFixed(1)} kPa`, 860, 98);

    c.textAlign = "left"; c.fillStyle = C.press; c.fillText("Inside Room:", 656, 130);
    c.textAlign = "right"; c.fillText(`${pInside.toFixed(1)} kPa`, 860, 130);

    c.textAlign = "left"; c.fillStyle = C.goldHi; c.fillText("Net Upward ΔP:", 656, 166);
    c.textAlign = "right"; c.fillText(`+${dP.toFixed(1)} kPa`, 860, 166);

    // ΔP gauge bar
    c.fillStyle = "rgba(255,255,255,0.08)";
    R.roundRect(c, 656, 186, 204, 22, 6); c.fill();
    c.fillStyle = st.roofLift > 8 ? C.gold : C.kin;
    R.roundRect(c, 656, 186, Math.max(18, R.clamp(dP / 12, 0, 1) * 204), 22, 6); c.fill();
    c.fillStyle = "#0b0f17"; c.font = "800 10.5px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(st.roofLift > 8 ? "LIFT > ROOF WEIGHT" : "SAFE WIND", 758, 201);

    c.fillStyle = C.muted; c.font = "600 10.5px system-ui, sans-serif";
    c.fillText("Push slider above 6 to trigger blow-off", 758, 240);

    // RUD bracing against storm wind
    R.draw(c, {
      x: 136, y: FY, scale: 0.96,
      pose: wNorm > 0.55 ? "push" : "point",
      tilt: wNorm > 0.55 ? 0.08 : 0,
      time: t, facing: 1,
      speech: st.msgT[8] > 0 ? st.msg[8] : ""
    });
  }

  /* ===== ROOM 9: SPINNING BALL — MAGNUS EFFECT (900x370) ===== */
  function drawRoom9(t) {
    const c = ctx.r9; if (!c) return;
    const R = window.RUD, W = 900, H = 370, FY = 330;
    drawLabBg(c, W, H, FY);

    // Top-down pitch lane backdrop
    c.fillStyle = "rgba(16,185,129,0.08)";
    R.roundRect(c, 128, 38, 722, 276, 12); c.fill();
    c.strokeStyle = "rgba(52,211,153,0.28)"; c.lineWidth = 2;
    R.roundRect(c, 128, 38, 722, 276, 12); c.stroke();
    // Center line & goal net on right
    c.setLineDash([7, 7]);
    c.beginPath(); c.moveTo(156, 176); c.lineTo(820, 176); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 3;
    c.strokeRect(824, 96, 26, 160);
    c.fillStyle = "rgba(255,255,255,0.08)";
    c.fillRect(824, 96, 26, 160);

    c.fillStyle = C.muted; c.font = "800 10px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText("TOP VIEW — STRAIGHT DASHED (SPIN = 0)", 146, 58);

    const spin = st.spinVal; // -10 to +10 (+ = CCW/backspin = curve UP)
    const sNorm = spin / 10;

    // Preview curved path (full arc across pitch)
    const sx = 200, sy = 176, ex = 820;
    const maxCurve = -sNorm * 98; // negative Y = UP on canvas when spin > 0!
    c.save();
    c.strokeStyle = Math.abs(spin) < 0.2 ? "#cbd5e1" : C.goldHi;
    c.lineWidth = 3;
    c.setLineDash([6, 4]);
    c.beginPath();
    for (let k = 0; k <= 28; k++) {
      const p = k / 28;
      const px = R.lerp(sx, ex, p);
      const py = sy + p * p * maxCurve;
      if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // Live kicked trail
    if (st.ballTrail.length > 1) {
      c.strokeStyle = C.gold;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(st.ballTrail[0].x, st.ballTrail[0].y);
      for (let i = 1; i < st.ballTrail.length; i++) c.lineTo(st.ballTrail[i].x, st.ballTrail[i].y);
      c.stroke();
    }

    // Ball position (static near launch with streamlines when idle, flies along curve when kicked)
    const bp = st.ballActive ? st.ballT : 0;
    const bx = R.lerp(sx, ex, bp);
    const by = sy + bp * bp * maxCurve;
    const br = 28;

    // Local relative streamlines sweeping RIGHT-to-LEFT past the ball
    for (let i = 0; i < st.magFlow.length; i++) {
      const f = st.magFlow[i];
      const isTop = f.lane < 0;
      const faster = (spin > 0 && isTop) || (spin < 0 && !isTop);
      const spdMul = Math.abs(spin) < 0.2 ? 1 : (faster ? 1.55 : 0.55);
      const fx = bx + 98 - ((f.u + t * 0.45 * spdMul) % 1) * 196;
      const dist = Math.abs(fx - bx);
      const bump = dist < 56 ? Math.cos((dist / 56) * Math.PI * 0.5) * 32 : 0;
      const fy = by + f.lane * (20 + (f.row % 4) * 11 + bump * (faster ? 0.85 : 1.05));
      c.strokeStyle = faster ? C.kin : (Math.abs(spin) < 0.2 ? "#94a3b8" : C.press);
      c.lineWidth = faster ? 2.4 : 1.7;
      c.globalAlpha = faster ? 0.82 : 0.52;
      c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx - (faster ? 28 : 16), fy); c.stroke();
    }
    c.globalAlpha = 1;

    // Spinning Ball drawing with seams
    c.save();
    c.translate(bx, by);
    c.rotate(st.spinAngle);
    const bg = c.createRadialGradient(-8, -8, 4, 0, 0, br);
    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(0.7, "#cbd5e1");
    bg.addColorStop(1, "#475569");
    c.fillStyle = bg;
    c.beginPath(); c.arc(0, 0, br, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#0f172a"; c.lineWidth = 2.6;
    c.beginPath(); c.arc(0, 0, br, 0, Math.PI * 2); c.stroke();
    // Rotating seams so spin direction is unmistakable
    c.strokeStyle = "#0f172a"; c.lineWidth = 2.4;
    c.beginPath(); c.arc(-14, 0, 18, -1.1, 1.1); c.stroke();
    c.beginPath(); c.arc(14, 0, 18, Math.PI - 1.1, Math.PI + 1.1); c.stroke();
    c.fillStyle = C.gold;
    c.beginPath(); c.arc(0, -10, 4.5, 0, Math.PI * 2); c.fill();
    c.restore();

    // Magnus Force Arrow pointing toward Low-Pressure side!
    if (Math.abs(spin) >= 0.4) {
      const fDir = spin > 0 ? -1 : 1; // + spin = UP (-y)
      const fLen = 30 + Math.abs(sNorm) * 44;
      R.drawArrow(c, bx, by + fDir * (br + 4), bx, by + fDir * (br + 4 + fLen), C.goldHi, 3.8, 11);
      c.fillStyle = C.goldHi; c.font = "900 10.5px system-ui, sans-serif"; c.textAlign = "center";
      c.fillText("MAGNUS FORCE", bx, by + fDir * (br + fLen + 18));

      // Pressure tags on top & bottom
      c.fillStyle = spin > 0 ? C.kin : C.press;
      c.fillText(spin > 0 ? "High v → LOW P" : "Low v → HIGH P", bx + 98, by - 46);
      c.fillStyle = spin > 0 ? C.press : C.kin;
      c.fillText(spin > 0 ? "Low v → HIGH P" : "High v → LOW P", bx + 98, by + 56);
    } else {
      c.fillStyle = C.muted; c.font = "800 11px system-ui, sans-serif"; c.textAlign = "center";
      c.fillText("NO SPIN → STRAIGHT PATH", bx + 110, by - 40);
    }

    // RUD standing left ready to kick
    R.draw(c, {
      x: 76, y: 248, scale: 0.96,
      pose: st.ballActive ? "cheer" : "point",
      time: t, facing: 1,
      speech: st.msgT[9] > 0 ? st.msg[9] : ""
    });
  }

  /* ===== ROOM 10: PARACHUTE LANDING (900x270) ===== */
  function drawRoom10(t) {
    const c = ctx.r10; if (!c) return;
    const R = window.RUD, W = 900, H = 270, FY = 228;
    drawLabBg(c, W, H, FY);

    // Subtle twilight glow behind landing pad
    const sg = c.createRadialGradient(450, 90, 20, 450, 120, 360);
    sg.addColorStop(0, "rgba(245,185,66,0.14)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = sg;
    c.fillRect(0, 0, W, FY);

    // Ground Landing Target Pad
    c.fillStyle = "#1e293b";
    c.fillRect(310, FY, 280, 14);
    c.fillStyle = C.gold;
    c.fillRect(330, FY, 36, 14);
    c.fillRect(534, FY, 36, 14);
    c.fillStyle = C.goldHi; c.font = "800 10px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("LANDING PAD", 450, FY + 28);

    const p = R.clamp(st.paraTime / 2.6, 0, 1);
    let rx = 450, ry = FY, pose = "parachute", tilt = 0, sq = 0, speech = "";

    if (!st.paraLanded) {
      rx = 450 + Math.sin(t * 2.6) * (1 - p) * 58;
      ry = R.lerp(-12, FY, R.easeOutCubic(p));
      tilt = Math.cos(t * 2.6) * 0.14 * (1 - p);
      if (p > 0.78) speech = "Soft landing!";
    } else {
      const lt = st.paraTime - 2.6;
      if (lt < 0.45) {
        sq = (1 - lt / 0.45) * 0.25;
        R.drawDust(c, 450, FY, lt / 0.45, 48);
      }
      pose = lt < 1.2 ? "cheer" : "wave";
      speech = "Tour Complete! Read Notes ↓";
    }

    // Shadow on pad growing as RUD descends
    const alt = R.clamp(1 - (FY - ry) / 240, 0.2, 1);
    c.fillStyle = `rgba(0,0,0,${(0.45 * alt).toFixed(2)})`;
    c.beginPath(); c.ellipse(rx, FY + 2, 28 * alt, 5 * alt, 0, 0, Math.PI * 2); c.fill();

    R.draw(c, { x: rx, y: ry, scale: 0.94, pose, time: t, facing: 1, tilt, squash: sq, speech });

    // Subtle celebration sparks after landing
    if (st.paraLanded) {
      for (let i = 0; i < st.confetti.length; i++) {
        const cf = st.confetti[i];
        if (cf.life <= 0) continue;
        c.globalAlpha = R.clamp(cf.life / cf.max, 0, 1);
        c.fillStyle = cf.col;
        c.fillRect(cf.x, cf.y, 4, 4);
      }
      c.globalAlpha = 1;
    }
  }

  /* ===== EVENTS, SYNC & UPDATE ===== */
  function syncUI() {
    if (els.rngAir) els.rngAir.value = st.airTarget;
    if (els.valAir) els.valAir.textContent = String(Math.round(st.airTarget));
    if (els.rngSp) els.rngSp.value = st.sprayTarget;
    if (els.valSp) els.valSp.textContent = String(Math.round(st.sprayTarget));
    if (els.rngW) els.rngW.value = st.windTarget;
    if (els.valW) els.valW.textContent = String(Math.round(st.windTarget));
    if (els.rngSn) els.rngSn.value = st.spinTarget;
    if (els.valSn) els.valSn.textContent = (st.spinTarget > 0 ? `+${st.spinTarget}` : String(st.spinTarget));
  }

  function setWingZoom(on) {
    st.wingZoom = on;
    if (els.btnZoom) els.btnZoom.textContent = on ? "Exit 3D Wing" : "Zoom 3D Wing";
    if (els.dragHint) els.dragHint.classList.toggle("hidden", !on);
    if (c6El) c6El.style.touchAction = on ? "none" : "pan-y";
    if (window.LabSound) window.LabSound.click(on ? 720 : 480);
  }

  function launchMistBurst() {
    const count = 8 + Math.round(st.sprayVal * 1.4);
    let spawned = 0;
    for (let i = 0; i < st.mist.length && spawned < count; i++) {
      const m = st.mist[i];
      if (!m.active) {
        m.active = true;
        m.x = 516; m.y = 140 + (Math.random() - 0.5) * 6;
        const speed = 150 + st.sprayVal * 26 + Math.random() * 110;
        const ang = (Math.random() - 0.5) * 0.48;
        m.vx = Math.cos(ang) * speed;
        m.vy = Math.sin(ang) * speed;
        m.max = 0.55 + Math.random() * 0.65;
        m.life = m.max;
        m.r = 1.6 + Math.random() * 2.5;
        spawned++;
      }
    }
  }

  function init() {
    if (inited) return;
    c6El = document.getElementById("cvs-room-6");
    const c7 = document.getElementById("cvs-room-7");
    const c8 = document.getElementById("cvs-room-8");
    const c9 = document.getElementById("cvs-room-9");
    const c10 = document.getElementById("cvs-room-10");
    if (c6El) ctx.r6 = c6El.getContext("2d");
    if (c7) ctx.r7 = c7.getContext("2d");
    if (c8) ctx.r8 = c8.getContext("2d");
    if (c9) ctx.r9 = c9.getContext("2d");
    if (c10) ctx.r10 = c10.getContext("2d");

    els = {
      btnWing: document.getElementById("btn-wing"),
      btnZoom: document.getElementById("btn-wing-zoom"),
      dragHint: document.getElementById("wingDragHint"),
      rngAir: document.getElementById("rng-airspeed"),
      valAir: document.getElementById("val-airspeed"),
      btnSpray: document.getElementById("btn-spray"),
      rngSp: document.getElementById("rng-spray"),
      valSp: document.getElementById("val-spray"),
      btnRoof: document.getElementById("btn-roof"),
      rngW: document.getElementById("rng-wind"),
      valW: document.getElementById("val-wind"),
      btnMag: document.getElementById("btn-magnus"),
      rngSn: document.getElementById("rng-spin"),
      valSn: document.getElementById("val-spin")
    };

    // Room 6 listeners + 3D pointer drag
    if (els.rngAir) els.rngAir.addEventListener("input", () => {
      st.airTarget = Number(els.rngAir.value); syncUI();
    });
    if (els.btnWing) els.btnWing.addEventListener("click", () => {
      setWingZoom(false);
      st.jetX = 118; st.jetYOff = 0; st.jetPitch = 0;
      st.jetLaunch = true;
      st.airTarget = Math.max(8, st.airTarget);
      syncUI();
      if (window.LabSound) window.LabSound.whoosh(0.5);
      say(6, "High v above → LIFT ↑", 2.8);
    });
    if (els.btnZoom) els.btnZoom.addEventListener("click", () => setWingZoom(!st.wingZoom));
    if (c6El) {
      c6El.addEventListener("pointerdown", (e) => {
        if (!st.wingZoom) return;
        st.dragging = true; st.lastPx = e.clientX; st.lastPy = e.clientY;
        try { c6El.setPointerCapture(e.pointerId); } catch (err) {}
      });
      c6El.addEventListener("pointermove", (e) => {
        if (!st.dragging || !st.wingZoom) return;
        const dx = e.clientX - st.lastPx, dy = e.clientY - st.lastPy;
        st.lastPx = e.clientX; st.lastPy = e.clientY;
        st.rotY += dx * 0.011;
        st.rotX = Math.max(-0.95, Math.min(0.95, st.rotX + dy * 0.009));
      });
      const stopDrag = () => { st.dragging = false; };
      c6El.addEventListener("pointerup", stopDrag);
      c6El.addEventListener("pointercancel", stopDrag);
    }

    // Room 7 listeners
    if (els.rngSp) els.rngSp.addEventListener("input", () => {
      st.sprayTarget = Number(els.rngSp.value); syncUI();
    });
    if (els.btnSpray) els.btnSpray.addEventListener("click", () => {
      st.bulbSqueeze = 1; st.sprayTimer = 2.0;
      if (window.LabSound) window.LabSound.whoosh(0.32);
      say(7, "P drops → Mist sprays!", 2.4);
    });

    // Room 8 listeners
    if (els.rngW) els.rngW.addEventListener("input", () => {
      st.windTarget = Number(els.rngW.value);
      st.windStorm = st.windTarget >= 7;
      syncUI();
    });
    if (els.btnRoof) els.btnRoof.addEventListener("click", () => {
      st.windStorm = !st.windStorm;
      st.windTarget = st.windStorm ? 9 : 3;
      syncUI();
      if (window.LabSound) window.LabSound.whoosh(0.45);
      say(8, st.windStorm ? "Storm! Roof lifts off!" : "Calm breeze restored", 2.6);
    });

    // Room 9 listeners
    if (els.rngSn) els.rngSn.addEventListener("input", () => {
      st.spinTarget = Number(els.rngSn.value); syncUI();
    });
    if (els.btnMag) els.btnMag.addEventListener("click", () => {
      st.ballActive = true; st.ballT = 0; st.ballTrail = [];
      if (window.LabSound) window.LabSound.click(340);
      say(9, Math.abs(st.spinTarget) < 1 ? "No spin — straight!" : "CURVE! Magnus Force", 2.5);
    });

    seed();
    syncUI();
    inited = true;
  }

  function reset() {
    st.airTarget = st.airVal = 4;
    st.jetX = 118; st.jetYOff = 0; st.jetPitch = 0; st.jetLaunch = false;
    setWingZoom(false);
    st.rotY = -0.58; st.rotX = 0.30;
    st.sprayTarget = st.sprayVal = 5; st.bulbSqueeze = 0; st.sprayTimer = 0; st.tubeRise = 0.15;
    st.windTarget = st.windVal = 4; st.windStorm = false; st.roofLift = 0; st.roofTilt = 0;
    st.spinTarget = st.spinVal = 6; st.ballActive = false; st.ballT = 0; st.ballTrail = [];
    st.paraTime = 0; st.paraLanded = false; st.paraSounded = false;
    for (let k = 6; k <= 9; k++) st.msgT[k] = 0;
    syncUI();
  }

  function triggerRoom(num) {
    if (num === 6) {
      setWingZoom(false);
      st.jetX = 118; st.jetYOff = 0; st.jetPitch = 0;
      st.jetLaunch = true; st.airTarget = 8;
      if (window.LabSound) window.LabSound.whoosh(0.45);
      say(6, "Taking off via Lift!", 2.8);
    } else if (num === 7) {
      st.bulbSqueeze = 1; st.sprayTimer = 2.6;
      if (window.LabSound) window.LabSound.whoosh(0.32);
      say(7, "Patm pushes liquid UP!", 2.8);
    } else if (num === 8) {
      st.windStorm = true; st.windTarget = 9;
      if (window.LabSound) window.LabSound.whoosh(0.48);
      say(8, "Strong wind → Roof UP!", 2.8);
    } else if (num === 9) {
      st.ballActive = true; st.ballT = 0; st.ballTrail = [];
      if (window.LabSound) window.LabSound.click(340);
      say(9, "Watch the curve!", 2.6);
    } else if (num === 10) {
      st.paraTime = 0; st.paraLanded = false; st.paraSounded = false;
    }
    syncUI();
  }

  function update(dt) {
    if (!inited) return;
    const sm = Math.min(1, dt * 4.5);
    st.airVal += (st.airTarget - st.airVal) * sm;
    st.sprayVal += (st.sprayTarget - st.sprayVal) * sm;
    st.windVal += (st.windTarget - st.windVal) * sm;
    st.spinVal += (st.spinTarget - st.spinVal) * sm;

    // Room 6 jet launch + airflow
    const aSpd = 120 + st.airVal * 46;
    for (let i = 0; i < st.airLines.length; i++) {
      st.airLines[i].x -= aSpd * dt;
      if (st.airLines[i].x < -60) st.airLines[i].x = 940;
    }
    if (st.jetLaunch) {
      st.jetX += (120 + st.airVal * 26) * dt;
      if (st.jetX > 250) {
        st.jetYOff = Math.min(115, st.jetYOff + dt * 52);
        st.jetPitch = Math.min(0.18, st.jetPitch + dt * 0.14);
      }
      if (st.jetX > 980) {
        st.jetX = 118; st.jetYOff = 0; st.jetPitch = 0; st.jetLaunch = false;
      }
    }

    // Room 7 atomizer physics
    st.bulbSqueeze = Math.max(0, st.bulbSqueeze - dt * 1.4);
    if (st.sprayTimer > 0) {
      st.sprayTimer -= dt;
      st.tubeRise = Math.min(1, st.tubeRise + dt * 1.9);
      if (st.tubeRise > 0.72) launchMistBurst();
    } else {
      st.tubeRise = Math.max(0.15, st.tubeRise - dt * 0.65);
    }
    for (let i = 0; i < st.mist.length; i++) {
      const m = st.mist[i];
      if (!m.active) continue;
      m.x += m.vx * dt; m.y += m.vy * dt;
      m.vy += 38 * dt; m.life -= dt;
      if (m.life <= 0) m.active = false;
    }

    // Room 8 storm wind & roof lift-off
    const wNorm = (st.windVal - 1) / 9;
    const wSpd = 120 + wNorm * 420;
    for (let i = 0; i < st.windStreaks.length; i++) {
      st.windStreaks[i].x += wSpd * dt;
      if (st.windStreaks[i].x > 940) st.windStreaks[i].x = -80;
    }
    for (let i = 0; i < st.rain.length; i++) {
      const rn = st.rain[i];
      rn.x += (190 + wNorm * 220) * dt; rn.y += 280 * dt;
      if (rn.y > 314) { rn.y = -12; rn.x = Math.random() * 900; }
      if (rn.x > 920) rn.x = -12;
    }
    const targetLift = wNorm > 0.56 ? (wNorm - 0.56) * 145 : 0;
    const targetTilt = wNorm > 0.56 ? -(wNorm - 0.56) * 0.34 : 0;
    st.roofLift += (targetLift - st.roofLift) * Math.min(1, dt * 3.8);
    st.roofTilt += (targetTilt - st.roofTilt) * Math.min(1, dt * 3.8);

    // Room 9 Magnus ball flight
    st.spinAngle -= st.spinVal * dt * 1.45;
    if (st.ballActive) {
      st.ballT += dt * 0.72;
      const sx = 200, sy = 176, ex = 820;
      const maxCurve = -(st.spinVal / 10) * 98;
      const p = Math.min(1, st.ballT);
      st.ballTrail.push({ x: sx + (ex - sx) * p, y: sy + p * p * maxCurve });
      if (st.ballTrail.length > 48) st.ballTrail.shift();
      if (st.ballT >= 1.15) { st.ballActive = false; }
    }

    // Room 10 parachute descent & landing confetti
    if (st.paraActive) {
      st.paraTime += dt;
      if (st.paraTime >= 2.6 && !st.paraLanded) {
        st.paraLanded = true;
        if (window.LabSound && !st.paraSounded) {
          st.paraSounded = true;
          window.LabSound.thud();
        }
        for (let i = 0; i < st.confetti.length; i++) {
          const cf = st.confetti[i];
          cf.x = 450; cf.y = 190;
          cf.vx = (Math.random() - 0.5) * 190;
          cf.vy = -80 - Math.random() * 110;
          cf.max = 1.1 + Math.random() * 0.7;
          cf.life = cf.max;
        }
      }
      if (st.paraLanded) {
        for (let i = 0; i < st.confetti.length; i++) {
          const cf = st.confetti[i];
          if (cf.life <= 0) continue;
          cf.x += cf.vx * dt; cf.y += cf.vy * dt; cf.vy += 150 * dt; cf.life -= dt;
        }
      }
    }

    for (let k = 6; k <= 9; k++) {
      if (st.msgT[k] > 0) st.msgT[k] -= dt;
    }
  }

  function draw(globalTime) {
    if (!inited || !window.RUD) return;
    drawRoom6(globalTime);
    drawRoom7(globalTime);
    drawRoom8(globalTime);
    drawRoom9(globalTime);
    drawRoom10(globalTime);
  }

  window.AppsSims = { init, reset, update, draw, triggerRoom };
})();
