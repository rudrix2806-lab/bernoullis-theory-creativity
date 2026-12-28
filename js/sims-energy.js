(function () {
  "use strict";

  const C = {
    press: "#5da9ff",
    pressDark: "#1d4f91",
    kin: "#34d399",
    kinDark: "#0f6e52",
    pot: "#c084fc",
    potDark: "#5b2a86",
    gold: "#f5b942",
    goldHi: "#ffe08a",
    muted: "#94a3b8",
    steel: "#475569",
    steelDark: "#1e293b",
    bgTop: "#0a101b",
    bgBot: "#121a28"
  };

  let inited = false;
  let els = {};
  let ctx = {};

  /* ===== SIMULATION STATE ===== */
  const st = {
    // Room 2: Pressure
    pTarget: 3, pVal: 3, pToggleHigh: false,
    pDots: [],
    // Room 3: Kinetic
    kTarget: 3, kVal: 3, kToggleHigh: false,
    kAngle: 0, kWheel: 0, kStreams: [],
    // Room 4: Potential
    hTarget: 2, hVal: 2, hToggleHigh: false,
    hDrops: [],
    // Room 5: Venturi
    valveOpen: true, valveAmt: 1,
    narrowTarget: 52, narrowVal: 52,
    vParticles: [],
    // Action speech timers
    r2Msg: "", r2MsgT: 0,
    r3Msg: "", r3MsgT: 0,
    r4Msg: "", r4MsgT: 0,
    r5Msg: "", r5MsgT: 0
  };

  function seedParticles() {
    st.pDots = [];
    for (let i = 0; i < 42; i++) {
      st.pDots.push({
        u: Math.random(),
        v: Math.random(),
        ph: Math.random() * Math.PI * 2,
        sp: 0.7 + Math.random() * 0.8
      });
    }
    st.kStreams = [];
    for (let i = 0; i < 28; i++) {
      st.kStreams.push({
        x: Math.random() * 540,
        y: (i % 7) / 6,
        len: 28 + Math.random() * 44
      });
    }
    st.hDrops = [];
    for (let i = 0; i < 36; i++) {
      st.hDrops.push({
        t: i / 36,
        jitter: (Math.random() - 0.5) * 4
      });
    }
    st.vParticles = [];
    for (let i = 0; i < 48; i++) {
      st.vParticles.push({
        u: Math.random(),
        lane: ((i % 6) + 0.5) / 6
      });
    }
  }

  function say(room, text, dur = 2.6) {
    if (room === 2) { st.r2Msg = text; st.r2MsgT = dur; }
    if (room === 3) { st.r3Msg = text; st.r3MsgT = dur; }
    if (room === 4) { st.r4Msg = text; st.r4MsgT = dur; }
    if (room === 5) { st.r5Msg = text; st.r5MsgT = dur; }
  }

  function drawLabBackdrop(c, w, h, floorY) {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, C.bgTop);
    bg.addColorStop(1, C.bgBot);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    c.strokeStyle = "rgba(148,163,184,0.055)";
    c.lineWidth = 1;
    for (let x = 0; x <= w; x += 36) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, floorY); c.stroke();
    }
    for (let y = 0; y <= floorY; y += 36) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }

    const fl = c.createLinearGradient(0, floorY, 0, h);
    fl.addColorStop(0, "#243044");
    fl.addColorStop(0.2, "#141b27");
    fl.addColorStop(1, "#0b0f17");
    c.fillStyle = fl;
    c.fillRect(0, floorY, w, h - floorY);
    c.fillStyle = "rgba(245,185,66,0.45)";
    c.fillRect(0, floorY, w, 2);
  }

  function drawGaugePanel(c, x, y, w, h, title, color, R) {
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

  /* ===== ROOM 2: PRESSURE ENERGY (900x350) ===== */
  function drawRoom2(t) {
    const c = ctx.r2; if (!c) return;
    const R = window.RUD, W = 900, H = 350, FY = 296;
    drawLabBackdrop(c, W, H, FY);

    const pNorm = R.clamp((st.pVal - 1) / 9, 0, 1);
    const P_kpa = 20 + pNorm * 80; // 20 - 100 kPa
    const V_lit = 8.0 - pNorm * 3.6; // compression decreases volume slightly
    const PV = (P_kpa * V_lit / 100).toFixed(2); // display proxy in kJ scale

    // Cylinder geometry
    const cylX = 250, cylY = 166, cylW = 300, cylH = 104;
    const pistonX = cylX + 26 + pNorm * 92;
    const fluidX = pistonX + 20;
    const fluidW = (cylX + cylW) - fluidX - 4;

    // Support stands
    c.fillStyle = "#334155";
    c.fillRect(cylX + 34, cylY + cylH, 16, FY - (cylY + cylH));
    c.fillRect(cylX + cylW - 50, cylY + cylH, 16, FY - (cylY + cylH));

    // Vertical Manometer Tube connected to cylinder top
    const tubeX = 486, tubeTop = 44, tubeBot = cylY + 2;
    c.fillStyle = "rgba(15,23,42,0.85)";
    c.strokeStyle = "#64748b";
    c.lineWidth = 2;
    R.roundRect(c, tubeX, tubeTop, 28, tubeBot - tubeTop + 6, 6);
    c.fill(); c.stroke();

    // Fluid column inside manometer
    const colH = 22 + pNorm * (tubeBot - tubeTop - 30);
    const colY = tubeBot - colH;
    const colGrad = c.createLinearGradient(0, colY, 0, tubeBot);
    colGrad.addColorStop(0, "#93c5fd");
    colGrad.addColorStop(1, C.pressDark);
    c.fillStyle = colGrad;
    c.fillRect(tubeX + 4, colY, 20, colH + 4);
    c.fillStyle = "#dbeafe";
    c.fillRect(tubeX + 4, colY, 20, 4);
    c.fillStyle = C.press;
    c.font = "800 10px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText("P TUBE", tubeX + 14, tubeTop - 8);
    R.drawArrow(c, tubeX + 40, tubeBot - 8, tubeX + 40, colY + 2, C.press, 2.2, 8);

    // Cylinder back cavity & fluid
    c.fillStyle = "#0f172a";
    R.roundRect(c, cylX, cylY, cylW, cylH, 10);
    c.fill();

    const fg = c.createLinearGradient(fluidX, cylY, fluidX, cylY + cylH);
    fg.addColorStop(0, "rgba(93,169,255,0.68)");
    fg.addColorStop(0.5, "rgba(59,130,246,0.42)");
    fg.addColorStop(1, "rgba(29,79,145,0.72)");
    c.fillStyle = fg;
    c.fillRect(fluidX, cylY + 6, fluidW, cylH - 12);

    // Bouncing pressure molecules inside fluid
    const vib = 2 + pNorm * 7;
    c.fillStyle = "#dbeafe";
    for (let i = 0; i < st.pDots.length; i++) {
      const d = st.pDots[i];
      const bx = fluidX + 8 + d.u * Math.max(20, fluidW - 16) + Math.sin(t * (3 + pNorm * 9) * d.sp + d.ph) * vib;
      const by = cylY + 14 + d.v * (cylH - 28) + Math.cos(t * (3.5 + pNorm * 8) * d.sp + d.ph) * vib * 0.8;
      c.globalAlpha = 0.48 + pNorm * 0.45;
      c.beginPath();
      c.arc(R.clamp(bx, fluidX + 5, cylX + cylW - 9), R.clamp(by, cylY + 10, cylY + cylH - 10), 2.5 + pNorm * 0.9, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // Outward pressure arrows inside cylinder
    const arLen = 12 + pNorm * 14;
    const midY = cylY + cylH / 2;
    R.drawArrow(c, fluidX + fluidW * 0.55, cylY + 34, fluidX + fluidW * 0.55, cylY + 34 - arLen * 0.65, "#bae6fd", 2, 7);
    R.drawArrow(c, fluidX + fluidW * 0.55, cylY + cylH - 34, fluidX + fluidW * 0.55, cylY + cylH - 34 + arLen * 0.65, "#bae6fd", 2, 7);
    R.drawArrow(c, cylX + cylW - 34, midY, cylX + cylW - 10, midY, "#bae6fd", 2.4, 8);

    // Cylinder metallic outline
    c.strokeStyle = "#94a3b8";
    c.lineWidth = 3.5;
    R.roundRect(c, cylX, cylY, cylW, cylH, 10);
    c.stroke();

    // Piston head & push rod
    const rodStartX = pistonX - 88;
    c.fillStyle = "#64748b";
    c.fillRect(rodStartX, midY - 7, pistonX - rodStartX, 14);
    c.fillStyle = "#f5b942";
    R.roundRect(c, rodStartX - 10, midY - 22, 12, 44, 4);
    c.fill();
    const pg = c.createLinearGradient(pistonX, cylY, pistonX + 20, cylY);
    pg.addColorStop(0, "#94a3b8");
    pg.addColorStop(0.5, "#e2e8f0");
    pg.addColorStop(1, "#475569");
    c.fillStyle = pg;
    R.roundRect(c, pistonX, cylY + 5, 20, cylH - 10, 4);
    c.fill();

    // Analog Pressure Dial (left top above piston)
    const dx = 338, dy = 96, dr = 42;
    c.fillStyle = "#0f172a";
    c.strokeStyle = C.press;
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(dx, dy, dr, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.22)";
    c.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.8 + (i / 8) * Math.PI * 1.4;
      c.beginPath();
      c.moveTo(dx + Math.cos(a) * (dr - 9), dy + Math.sin(a) * (dr - 9));
      c.lineTo(dx + Math.cos(a) * (dr - 4), dy + Math.sin(a) * (dr - 4));
      c.stroke();
    }
    const na = Math.PI * 0.8 + pNorm * Math.PI * 1.4;
    c.strokeStyle = C.goldHi;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(dx, dy);
    c.lineTo(dx + Math.cos(na) * (dr - 11), dy + Math.sin(na) * (dr - 11));
    c.stroke();
    c.fillStyle = C.gold;
    c.beginPath(); c.arc(dx, dy, 4.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#cbd5e1";
    c.font = "700 9px system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText(`${P_kpa.toFixed(0)} kPa`, dx, dy + 24);

    // Live Readout Panel (Right)
    drawGaugePanel(c, 610, 56, 250, 214, "PRESSURE ENERGY METER", C.press, R);
    c.fillStyle = "#cbd5e1"; c.font = "600 13px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText(`Pressure (P):`, 626, 102);
    c.fillStyle = C.press; c.font = "800 15px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText(`${P_kpa.toFixed(1)} kPa`, 842, 102);

    c.fillStyle = "#cbd5e1"; c.font = "600 13px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText(`Volume (V):`, 626, 130);
    c.fillStyle = "#e2e8f0"; c.font = "800 14px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText(`${V_lit.toFixed(1)} L`, 842, 130);

    c.fillStyle = "#cbd5e1"; c.font = "600 12px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText(`Work (P · V):`, 626, 158);
    c.fillStyle = C.goldHi; c.font = "800 14px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText(`${PV} kJ`, 842, 158);

    // Energy per unit volume bar
    c.fillStyle = "rgba(255,255,255,0.08)";
    R.roundRect(c, 626, 186, 216, 22, 6); c.fill();
    c.fillStyle = C.press;
    R.roundRect(c, 626, 186, 216 * (0.2 + pNorm * 0.8), 22, 6); c.fill();
    c.fillStyle = "#081220"; c.font = "800 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`PER UNIT VOL = P`, 734, 201);

    c.fillStyle = C.muted; c.font = "600 11px system-ui, sans-serif";
    c.fillText("Higher push → Higher P → Higher tube", 734, 238);

    // RUD pushing the piston rod
    const rudX = rodStartX - 38;
    const rudPose = pNorm > 0.45 ? "push" : (st.r2MsgT > 0 ? "point" : "idle");
    R.draw(c, {
      x: rudX, y: FY, scale: 0.96, pose: rudPose, time: t,
      facing: 1, speech: st.r2MsgT > 0 ? st.r2Msg : ""
    });

    // Label under cylinder
    c.fillStyle = C.muted; c.font = "700 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("FLUID CHAMBER (P · V)", cylX + cylW / 2, FY + 26);
  }

  /* ===== ROOM 3: KINETIC ENERGY (900x350) ===== */
  function drawRoom3(t) {
    const c = ctx.r3; if (!c) return;
    const R = window.RUD, W = 900, H = 350, FY = 296;
    drawLabBackdrop(c, W, H, FY);

    const kNorm = R.clamp((st.kVal - 1) / 9, 0, 1);
    const vel = 1.0 + kNorm * 6.0; // 1.0 to 7.0 m/s
    const rho = 1000;
    const keVol = 0.5 * rho * vel * vel / 1000; // kJ/m³ (0.5 to 24.5)
    const maxKeVol = 0.5 * rho * 7 * 7 / 1000; // 24.5 kJ/m³

    // Main horizontal pipe
    const pX = 112, pY = 128, pW = 500, pH = 98;
    c.fillStyle = "#0b1a18";
    c.fillRect(pX, pY, pW, pH);
    const pg = c.createLinearGradient(0, pY, 0, pY + pH);
    pg.addColorStop(0, "rgba(52,211,153,0.34)");
    pg.addColorStop(0.5, "rgba(16,185,129,0.20)");
    pg.addColorStop(1, "rgba(6,95,70,0.42)");
    c.fillStyle = pg;
    c.fillRect(pX, pY + 4, pW, pH - 8);

    // Pipe walls + end flanges
    c.strokeStyle = "#64748b"; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(pX, pY); c.lineTo(pX + pW, pY);
    c.moveTo(pX, pY + pH); c.lineTo(pX + pW, pY + pH);
    c.stroke();
    c.fillStyle = "#475569";
    c.fillRect(pX - 10, pY - 8, 12, pH + 16);
    c.fillRect(pX + pW - 2, pY - 8, 12, pH + 16);

    // Pipe stands
    c.fillStyle = "#334155";
    c.fillRect(pX + 90, pY + pH, 16, FY - (pY + pH));
    c.fillRect(pX + pW - 90, pY + pH, 16, FY - (pY + pH));

    // Animated emerald streamlines inside pipe
    for (let i = 0; i < st.kStreams.length; i++) {
      const s = st.kStreams[i];
      const sx = pX + 10 + (s.x % (pW - 20));
      const sy = pY + 14 + s.y * (pH - 28);
      const len = R.clamp(s.len * (0.45 + kNorm * 0.9), 14, 78);
      const endX = Math.min(pX + pW - 8, sx + len);
      c.strokeStyle = i % 3 === 0 ? "#a7f3d0" : C.kin;
      c.lineWidth = 2 + (i % 2) * 0.9;
      c.globalAlpha = 0.55 + kNorm * 0.4;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(endX, sy); c.stroke();
    }
    c.globalAlpha = 1;

    // Velocity arrow overlay above pipe
    const arrLen = 50 + kNorm * 110;
    R.drawArrow(c, pX + 170, pY - 26, pX + 170 + arrLen, pY - 26, C.kin, 3.5, 11);
    c.fillStyle = "#a7f3d0"; c.font = "800 13px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText(`v = ${vel.toFixed(1)} m/s`, pX + 170, pY - 38);

    // Left Pump Impeller inside pipe
    const fx = pX + 46, fy = pY + pH / 2;
    c.save(); c.translate(fx, fy); c.rotate(st.kAngle);
    c.strokeStyle = C.goldHi; c.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.stroke();
      c.fillStyle = C.gold;
      c.fillRect(16, -5, 14, 10);
    }
    c.fillStyle = "#1e293b";
    c.beginPath(); c.arc(0, 0, 8, 0, Math.PI * 2); c.fill();
    c.restore();

    // Right Output Paddle Wheel (shows KE doing work)
    const wx = pX + pW - 58, wy = pY + pH / 2;
    c.save(); c.translate(wx, wy); c.rotate(st.kWheel);
    c.strokeStyle = "#a7f3d0"; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(28, 0); c.stroke();
      c.fillStyle = C.kin;
      c.beginPath(); c.arc(28, 0, 3.5, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = "#0f172a"; c.strokeStyle = C.kin; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();

    // Speed Lever Box on floor (left)
    const lx = 266, ly = FY;
    c.fillStyle = "#1e293b"; c.strokeStyle = C.gold; c.lineWidth = 2;
    R.roundRect(c, lx - 22, ly - 32, 44, 32, 6); c.fill(); c.stroke();
    const ang = R.lerp(-0.55, 0.65, kNorm);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(lx, ly - 24); c.lineTo(lx + Math.sin(ang) * 44, ly - 24 - Math.cos(ang) * 44); c.stroke();
    c.fillStyle = C.kin;
    c.beginPath(); c.arc(lx + Math.sin(ang) * 44, ly - 24 - Math.cos(ang) * 44, 7, 0, Math.PI * 2); c.fill();

    // Readout Panel (Right)
    drawGaugePanel(c, 640, 52, 234, 218, "KINETIC ENERGY METER", C.kin, R);
    c.fillStyle = "#cbd5e1"; c.font = "600 13px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText("Velocity (v):", 656, 98);
    c.fillStyle = C.kin; c.font = "800 15px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText(`${vel.toFixed(1)} m/s`, 856, 98);

    c.fillStyle = "#cbd5e1"; c.font = "600 13px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText("Density (ρ):", 656, 126);
    c.fillStyle = "#e2e8f0"; c.font = "800 13px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText("1000 kg/m³", 856, 126);

    c.fillStyle = "#cbd5e1"; c.font = "600 13px system-ui, sans-serif"; c.textAlign = "left";
    c.fillText("½ρv²:", 656, 156);
    c.fillStyle = C.goldHi; c.font = "800 15px system-ui, sans-serif"; c.textAlign = "right";
    c.fillText(`${keVol.toFixed(2)} kJ/m³`, 856, 156);

    // Quadratic v^2 bar
    c.fillStyle = "rgba(255,255,255,0.08)";
    R.roundRect(c, 656, 184, 200, 22, 6); c.fill();
    c.fillStyle = C.kin;
    R.roundRect(c, 656, 184, Math.max(24, 200 * (keVol / maxKeVol)), 22, 6); c.fill();
    c.fillStyle = "#042016"; c.font = "800 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("SCALES WITH v²", 756, 199);

    c.fillStyle = C.muted; c.font = "600 10.5px system-ui, sans-serif";
    c.fillText("2× speed → 4× kinetic energy!", 756, 238);

    // RUD near lever
    const rudPose = kNorm > 0.55 ? "cheer" : (st.kVal !== st.kTarget ? "pull" : "point");
    R.draw(c, {
      x: 196, y: FY, scale: 0.96, pose: rudPose, time: t,
      facing: 1, speech: st.r3MsgT > 0 ? st.r3Msg : ""
    });

    c.fillStyle = C.muted; c.font = "700 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("FLOW PIPE (KE = ½mv²)", pX + pW / 2, FY + 26);
  }

  /* ===== ROOM 4: POTENTIAL ENERGY (900x400) ===== */
  function drawRoom4(t) {
    const c = ctx.r4; if (!c) return;
    const R = window.RUD, W = 900, H = 400, FY = 338;
    drawLabBackdrop(c, W, H, FY);

    const hMeters = R.clamp(st.hVal, 1, 10);
    const hNorm = (hMeters - 1) / 9;
    const rho = 1000, g = 9.8;
    const peVol = (rho * g * hMeters) / 1000; // kJ/m³ (9.8 to 98.0)

    // Reference Level h = 0 line
    c.save();
    c.strokeStyle = C.pot;
    c.lineWidth = 2;
    c.setLineDash([8, 6]);
    c.beginPath(); c.moveTo(118, FY); c.lineTo(720, FY); c.stroke();
    c.setLineDash([]);
    c.restore();
    c.fillStyle = C.pot;
    c.font = "800 11px system-ui, sans-serif";
    c.textAlign = "left";
    c.fillText("REFERENCE LEVEL  h = 0.0 m", 124, FY + 18);

    // Live vertical height scale (ruler)
    const scaleX = 166, topY = 58, botY = FY;
    c.strokeStyle = "#64748b"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(scaleX, topY); c.lineTo(scaleX, botY); c.stroke();
    c.font = "700 10px system-ui, sans-serif"; c.textAlign = "right";
    for (let m = 0; m <= 10; m += 2) {
      const yy = R.lerp(botY, topY, m / 10);
      c.strokeStyle = m === 0 ? C.pot : "#64748b";
      c.beginPath(); c.moveTo(scaleX - 9, yy); c.lineTo(scaleX + 5, yy); c.stroke();
      c.fillStyle = m === 0 ? C.pot : C.muted;
      c.fillText(`${m}m`, scaleX - 13, yy + 3);
    }

    // Hoist tower steel frame
    const tankW = 106, tankH = 74;
    const tankX = 212;
    const waterLineY = R.lerp(botY, topY, hMeters / 10);
    const tankY = waterLineY - 22;

    c.strokeStyle = "#334155"; c.lineWidth = 5;
    c.strokeRect(tankX + tankW / 2 - 4, 34, 8, FY - 34);
    // Pulley at top
    c.fillStyle = "#475569"; c.strokeStyle = C.gold; c.lineWidth = 2;
    c.beginPath(); c.arc(tankX + tankW / 2, 34, 13, 0, Math.PI * 2); c.fill(); c.stroke();
    // Cable
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(tankX + tankW / 2, 34);
    c.lineTo(tankX + tankW / 2, tankY);
    c.stroke();

    // Vertical riser pipe down to fixed floor nozzle (height ~ 38px above FY)
    const nozY = FY - 36;
    const riserX = tankX + tankW - 14;
    c.fillStyle = "#334155";
    c.fillRect(riserX, tankY + tankH - 6, 12, Math.max(0, nozY - (tankY + tankH - 6) + 10));
    c.fillStyle = "rgba(192,132,252,0.52)";
    c.fillRect(riserX + 2, tankY + tankH - 6, 8, Math.max(0, nozY - (tankY + tankH - 6) + 10));
    // Floor nozzle spout
    c.fillStyle = "#94a3b8";
    R.roundRect(c, riserX, nozY - 6, 30, 14, 3); c.fill();
    c.fillStyle = C.gold;
    c.fillRect(riserX + 26, nozY - 4, 6, 10);

    // Distance catch-tray along floor
    const trayStart = riserX + 34, trayEnd = 684;
    c.fillStyle = "rgba(93,169,255,0.14)";
    c.fillRect(trayStart, FY - 8, trayEnd - trayStart, 8);
    c.strokeStyle = "#475569"; c.lineWidth = 2;
    c.strokeRect(trayStart, FY - 8, trayEnd - trayStart, 8);

    // Distance markers
    c.font = "600 9.5px system-ui, sans-serif"; c.textAlign = "center"; c.fillStyle = C.muted;
    for (let i = 1; i <= 5; i++) {
      const mx = R.lerp(trayStart, trayEnd - 10, i / 5);
      c.fillRect(mx, FY - 8, 1.5, 8);
    }

    // Parabolic water jet shooting farther as h rises (v = sqrt(2gh))
    const jetStartX = riserX + 32;
    const jetStartY = nozY + 1;
    const maxRange = 334;
    const range = 92 + Math.sqrt(hMeters / 10) * (maxRange - 92);

    // Solid glowing arc
    c.save();
    c.strokeStyle = "rgba(192,132,252,0.55)";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    for (let s = 0; s <= 24; s++) {
      const p = s / 24;
      const px = jetStartX + p * range;
      const py = jetStartY + p * p * (FY - 6 - jetStartY);
      if (s === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();

    // Animated droplets along parabola
    for (let i = 0; i < st.hDrops.length; i++) {
      const p = st.hDrops[i].t;
      const px = jetStartX + p * range;
      const py = jetStartY + p * p * (FY - 6 - jetStartY) + st.hDrops[i].jitter * p;
      c.fillStyle = i % 3 === 0 ? "#f3e8ff" : "#93c5fd";
      c.beginPath(); c.arc(px, py, 2.8 + (1 - p) * 1.1, 0, Math.PI * 2); c.fill();
    }
    // Splash ring where jet lands
    const landX = jetStartX + range;
    const spl = (Math.sin(t * 14) * 0.5 + 0.5);
    c.strokeStyle = "#d8b4fe";
    c.lineWidth = 1.8;
    c.beginPath();
    c.ellipse(landX, FY - 7, 8 + spl * 8, 3, 0, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = C.goldHi; c.font = "800 10.5px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("Jet Range", landX, FY - 18);
    c.restore();

    // Elevated water tank
    c.fillStyle = "#111827";
    R.roundRect(c, tankX, tankY, tankW, tankH, 8); c.fill();
    const wGrad = c.createLinearGradient(0, waterLineY, 0, tankY + tankH);
    wGrad.addColorStop(0, "rgba(192,132,252,0.85)");
    wGrad.addColorStop(1, C.potDark);
    c.fillStyle = wGrad;
    c.fillRect(tankX + 4, waterLineY, tankW - 8, tankY + tankH - waterLineY - 4);
    c.fillStyle = "#f3e8ff";
    c.fillRect(tankX + 4, waterLineY, tankW - 8, 3);
    c.strokeStyle = C.pot; c.lineWidth = 2.6;
    R.roundRect(c, tankX, tankY, tankW, tankH, 8); c.stroke();
    c.fillStyle = "#fff"; c.font = "800 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`h = ${hMeters.toFixed(1)} m`, tankX + tankW / 2, tankY + tankH - 12);

    // Live dashed indicator from water surface to ruler
    c.save();
    c.strokeStyle = C.goldHi; c.lineWidth = 1.6; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(scaleX + 6, waterLineY); c.lineTo(tankX, waterLineY); c.stroke();
    c.setLineDash([]);
    c.restore();
    R.drawArrow(c, scaleX + 18, botY - 2, scaleX + 18, waterLineY + 2, C.pot, 2, 7);

    // Right Panel with live ρgh Bar
    drawGaugePanel(c, 706, 46, 174, 272, "POTENTIAL (ρgh)", C.pot, R);
    const barX = 768, barY = 82, barW = 50, barH = 152;
    c.fillStyle = "rgba(255,255,255,0.08)";
    R.roundRect(c, barX, barY, barW, barH, 8); c.fill();
    const fillH = Math.max(12, barH * (hMeters / 10));
    const bg2 = c.createLinearGradient(0, barY + barH - fillH, 0, barY + barH);
    bg2.addColorStop(0, "#e9d5ff");
    bg2.addColorStop(1, C.pot);
    c.fillStyle = bg2;
    R.roundRect(c, barX, barY + barH - fillH, barW, fillH, 8); c.fill();
    c.strokeStyle = "rgba(192,132,252,0.5)"; c.lineWidth = 1.5;
    R.roundRect(c, barX, barY, barW, barH, 8); c.stroke();

    c.fillStyle = C.goldHi; c.font = "800 14px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`${peVol.toFixed(1)} kJ/m³`, 793, 258);
    c.fillStyle = C.muted; c.font = "600 10.5px system-ui, sans-serif";
    c.fillText(`h = ${hMeters.toFixed(1)} m | g = 9.8`, 793, 278);
    c.fillText("Higher h → Farther jet", 793, 298);

    // RUD near pulley hoist
    const rudPose = hNorm > 0.6 ? "cheer" : (Math.abs(st.hVal - st.hTarget) > 0.15 ? "pull" : "point");
    R.draw(c, {
      x: 78, y: FY, scale: 0.96, pose: rudPose, time: t,
      facing: 1, speech: st.r4MsgT > 0 ? st.r4Msg : ""
    });
  }

  /* ===== ROOM 5: MAIN BERNOULLI HALL — VENTURI PIPE (900x420) ===== */
  function venturiHalfH(u, narrowRatio) {
    // u in [0, 1]: wide ends = 48px half-height, narrow throat centered at u=0.5
    const wide = 48;
    const minH = wide * narrowRatio;
    const d = Math.abs(u - 0.5);
    if (d >= 0.28) return wide;
    const s = 0.5 + 0.5 * Math.cos((d / 0.28) * Math.PI);
    return R_lerpLocal(wide, minH, s);
  }
  function R_lerpLocal(a, b, t) { return a + (b - a) * t; }

  function drawRoom5(t) {
    const c = ctx.r5; if (!c) return;
    const R = window.RUD, W = 900, H = 420, FY = 356;
    drawLabBackdrop(c, W, H, FY);

    const pipeX = 110, pipeW = 528, midY = 192;
    const ratio = R.clamp(st.narrowVal / 100, 0.35, 0.85);
    const v1 = 0.5 + st.valveAmt * 1.5; // 0.5 idle, 2.0 m/s valve open
    const v2 = v1 / ratio;
    const rho = 1000, g = 9.8, hConst = 1.0;
    const pe = (rho * g * hConst) / 1000; // 9.8 kJ/m³
    const ke1 = 0.5 * rho * v1 * v1 / 1000; // max 2.0 kJ/m³
    const ke2 = 0.5 * rho * v2 * v2 / 1000; // up to 16.3 kJ/m³
    const P1 = 28.0 + (2.0 - ke1); // keeps total constant = 39.8 when valve open (exact!)
    const P2 = P1 + ke1 - ke2;
    const total = P1 + ke1 + pe; // always 39.8 kJ/m³

    // Horizontal Reference line through pipe center
    c.save();
    c.strokeStyle = "rgba(192,132,252,0.45)";
    c.setLineDash([6, 6]);
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(pipeX - 20, midY); c.lineTo(pipeX + pipeW + 18, midY); c.stroke();
    c.setLineDash([]);
    c.restore();

    // Venturi pipe silhouette polygon
    const steps = 48;
    const topPts = [], botPts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = pipeX + u * pipeW;
      const hh = venturiHalfH(u, ratio);
      topPts.push([x, midY - hh]);
      botPts.push([x, midY + hh]);
    }

    // Fluid fill inside pipe
    c.beginPath();
    c.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i <= steps; i++) c.lineTo(topPts[i][0], topPts[i][1]);
    for (let i = steps; i >= 0; i--) c.lineTo(botPts[i][0], botPts[i][1]);
    c.closePath();
    const vg = c.createLinearGradient(pipeX, midY, pipeX + pipeW, midY);
    vg.addColorStop(0, "rgba(93,169,255,0.44)");
    vg.addColorStop(0.5, "rgba(52,211,153,0.52)");
    vg.addColorStop(1, "rgba(93,169,255,0.44)");
    c.fillStyle = vg; c.fill();

    // Pipe walls
    c.strokeStyle = "#94a3b8"; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i <= steps; i++) c.lineTo(topPts[i][0], topPts[i][1]);
    c.stroke();
    c.beginPath();
    c.moveTo(botPts[0][0], botPts[0][1]);
    for (let i = 1; i <= steps; i++) c.lineTo(botPts[i][0], botPts[i][1]);
    c.stroke();

    // Main Valve Handwheel at left inlet
    const vwX = pipeX + 18, vwY = midY - 64;
    c.fillStyle = "#475569";
    c.fillRect(vwX - 3, vwY + 8, 6, 14);
    c.save(); c.translate(vwX, vwY); c.rotate(st.valveAmt * Math.PI * 1.4);
    c.strokeStyle = st.valveOpen ? C.goldHi : "#64748b";
    c.lineWidth = 3.5;
    c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.moveTo(0, -12); c.lineTo(0, 12); c.stroke();
    c.restore();

    // Flowing streamline particles (speed & density scale automatically in narrow throat!)
    for (let i = 0; i < st.vParticles.length; i++) {
      const p = st.vParticles[i];
      const x = pipeX + p.u * pipeW;
      const hh = venturiHalfH(p.u, ratio) - 7;
      const y = midY + (p.lane * 2 - 1) * hh;
      const inThroat = Math.abs(p.u - 0.5) < 0.16;
      c.fillStyle = inThroat ? "#6ee7b7" : "#bae6fd";
      const rad = inThroat ? 2.5 : 3.1;
      c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
    }

    // 3 Pressure Manometer Tubes (A1 wide, A2 narrow, A3 wide)
    const tubes = [
      { u: 0.16, P: P1, label: "WIDE (A₁)", col: C.press },
      { u: 0.50, P: P2, label: "NARROW (A₂)", col: C.kin },
      { u: 0.84, P: P1, label: "WIDE (A₃)", col: C.press }
    ];
    tubes.forEach((tb) => {
      const tx = pipeX + tb.u * pipeW;
      const hh = venturiHalfH(tb.u, ratio);
      const tBot = midY - hh + 2;
      const tTop = 44;
      const tH = tBot - tTop;
      const colH = R.clamp((tb.P / 34) * (tH - 12), 14, tH - 8);

      c.fillStyle = "rgba(15,23,42,0.82)";
      c.strokeStyle = "#64748b";
      c.lineWidth = 2;
      R.roundRect(c, tx - 13, tTop, 26, tH + 4, 4); c.fill(); c.stroke();

      c.fillStyle = tb.col;
      c.globalAlpha = 0.82;
      c.fillRect(tx - 9, tBot - colH, 18, colH + 3);
      c.globalAlpha = 1;
      c.fillStyle = "#fff";
      c.fillRect(tx - 9, tBot - colH, 18, 3);

      c.fillStyle = tb.col; c.font = "800 10px system-ui, sans-serif"; c.textAlign = "center";
      c.fillText(`${tb.P.toFixed(1)} kPa`, tx, tTop - 10);
      c.fillStyle = C.muted; c.font = "700 10px system-ui, sans-serif";
      c.fillText(tb.label, tx, midY + hh + 20);
    });

    // Velocity comparison labels below pipe
    c.fillStyle = C.press; c.font = "700 11px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`v₁ = ${v1.toFixed(1)} m/s`, pipeX + 0.16 * pipeW, midY + 84);
    c.fillStyle = C.kin;
    c.fillText(`v₂ = ${v2.toFixed(1)} m/s`, pipeX + 0.50 * pipeW, midY + 84);
    c.fillStyle = C.press;
    c.fillText(`v₃ = ${v1.toFixed(1)} m/s`, pipeX + 0.84 * pipeW, midY + 84);

    // RIGHT PANEL: Conservation Stacked Bar Chart (P + ½ρv² + ρgh = CONSTANT)
    drawGaugePanel(c, 656, 34, 224, 294, "ENERGY CONSERVATION", C.gold, R);
    const chartBot = 276, maxPx = 186;
    const scale = maxPx / 42; // 42 kJ/m³ full height

    const drawStack = (cx, label, P, KE, PE) => {
      const bw = 54;
      const hPE = PE * scale;
      const hKE = KE * scale;
      const hP = P * scale;
      let y = chartBot;
      // ρgh (purple bottom)
      c.fillStyle = C.pot; c.fillRect(cx - bw / 2, y - hPE, bw, hPE); y -= hPE;
      // ½ρv² (green middle)
      c.fillStyle = C.kin; c.fillRect(cx - bw / 2, y - hKE, bw, hKE); y -= hKE;
      // P (blue top)
      c.fillStyle = C.press; c.fillRect(cx - bw / 2, y - hP, bw, hP);
      c.strokeStyle = "rgba(255,255,255,0.28)"; c.lineWidth = 1;
      c.strokeRect(cx - bw / 2, chartBot - (hPE + hKE + hP), bw, hPE + hKE + hP);
      c.fillStyle = "#e2e8f0"; c.font = "700 10.5px system-ui, sans-serif"; c.textAlign = "center";
      c.fillText(label, cx, chartBot + 16);
    };

    drawStack(718, "Wide A₁", P1, ke1, pe);
    drawStack(818, "Narrow A₂", P2, ke2, pe);

    // Constant dashed golden line across BOTH tops
    const topSumY = chartBot - total * scale;
    c.save();
    c.strokeStyle = C.goldHi; c.lineWidth = 2; c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(674, topSumY); c.lineTo(862, topSumY); c.stroke();
    c.setLineDash([]);
    c.restore();
    c.fillStyle = C.goldHi; c.font = "800 10px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(`SUM = ${total.toFixed(1)} kJ/m³ (CONSTANT)`, 768, topSumY - 8);

    // Color legend
    c.font = "700 10px system-ui, sans-serif"; c.textAlign = "center";
    c.fillStyle = C.press; c.fillText("■ P", 706, 314);
    c.fillStyle = C.kin; c.fillText("■ ½ρv²", 764, 314);
    c.fillStyle = C.pot; c.fillText("■ ρgh", 826, 314);

    // Bottom formula strip
    c.fillStyle = "#0f172a"; c.strokeStyle = "rgba(245,185,66,0.4)"; c.lineWidth = 1.5;
    R.roundRect(c, 162, 312, 420, 32, 8); c.fill(); c.stroke();
    c.fillStyle = C.goldHi; c.font = "800 12px system-ui, sans-serif"; c.textAlign = "center";
    c.fillText("Narrower throat  →  Higher v (↑)  →  Lower P (↓)", 372, 332);

    // RUD near valve
    R.draw(c, {
      x: 62, y: FY, scale: 0.96,
      pose: st.valveOpen ? "point" : "idle",
      time: t, facing: 1,
      speech: st.r5MsgT > 0 ? st.r5Msg : ""
    });
  }

  /* ===== INIT, CONTROLS & UPDATE ===== */
  function syncSliders() {
    if (els.rngP) { els.rngP.value = st.pTarget; }
    if (els.valP) { els.valP.textContent = String(Math.round(st.pTarget)); }
    if (els.rngK) { els.rngK.value = st.kTarget; }
    if (els.valK) { els.valK.textContent = String(Math.round(st.kTarget)); }
    if (els.rngH) { els.rngH.value = st.hTarget; }
    if (els.valH) { els.valH.textContent = `${Number(st.hTarget).toFixed(1)} m`; }
    if (els.rngN) { els.rngN.value = st.narrowTarget; }
    if (els.valN) { els.valN.textContent = `${Math.round(st.narrowTarget)}%`; }
  }

  function init() {
    if (inited) return;
    const c2 = document.getElementById("cvs-room-2");
    const c3 = document.getElementById("cvs-room-3");
    const c4 = document.getElementById("cvs-room-4");
    const c5 = document.getElementById("cvs-room-5");
    if (c2) ctx.r2 = c2.getContext("2d");
    if (c3) ctx.r3 = c3.getContext("2d");
    if (c4) ctx.r4 = c4.getContext("2d");
    if (c5) ctx.r5 = c5.getContext("2d");

    els = {
      btnP: document.getElementById("btn-pressure"),
      rngP: document.getElementById("rng-pressure"),
      valP: document.getElementById("val-pressure"),
      btnK: document.getElementById("btn-kinetic"),
      rngK: document.getElementById("rng-kinetic"),
      valK: document.getElementById("val-kinetic"),
      btnH: document.getElementById("btn-potential"),
      rngH: document.getElementById("rng-height"),
      valH: document.getElementById("val-height"),
      btnV: document.getElementById("btn-venturi"),
      rngN: document.getElementById("rng-narrow"),
      valN: document.getElementById("val-narrow")
    };

    if (els.rngP) els.rngP.addEventListener("input", () => {
      st.pTarget = Number(els.rngP.value);
      if (els.valP) els.valP.textContent = String(st.pTarget);
    });
    if (els.btnP) els.btnP.addEventListener("click", () => {
      st.pToggleHigh = !st.pToggleHigh;
      st.pTarget = st.pToggleHigh ? 9 : 3;
      syncSliders();
      if (window.LabSound) window.LabSound.click(st.pToggleHigh ? 640 : 420);
      say(2, st.pToggleHigh ? "Pressure UP! P ↑" : "Relaxed pressure", 2.4);
    });

    if (els.rngK) els.rngK.addEventListener("input", () => {
      st.kTarget = Number(els.rngK.value);
      if (els.valK) els.valK.textContent = String(st.kTarget);
    });
    if (els.btnK) els.btnK.addEventListener("click", () => {
      st.kToggleHigh = !st.kToggleHigh;
      st.kTarget = st.kToggleHigh ? 9 : 3;
      syncSliders();
      if (window.LabSound) window.LabSound.whoosh(0.28);
      say(3, st.kToggleHigh ? "WHOOSH! Fast v →" : "Steady flow", 2.4);
    });

    if (els.rngH) els.rngH.addEventListener("input", () => {
      st.hTarget = Number(els.rngH.value);
      if (els.valH) els.valH.textContent = `${st.hTarget.toFixed(1)} m`;
    });
    if (els.btnH) els.btnH.addEventListener("click", () => {
      st.hToggleHigh = !st.hToggleHigh;
      st.hTarget = st.hToggleHigh ? 9 : 2;
      syncSliders();
      if (window.LabSound) window.LabSound.chime(st.hToggleHigh ? 780 : 440);
      say(4, st.hToggleHigh ? "Tank high! Jet farther!" : "Back to 2 m", 2.6);
    });

    if (els.rngN) els.rngN.addEventListener("input", () => {
      st.narrowTarget = Number(els.rngN.value);
      if (els.valN) els.valN.textContent = `${st.narrowTarget}%`;
    });
    if (els.btnV) els.btnV.addEventListener("click", () => {
      st.valveOpen = !st.valveOpen;
      els.btnV.textContent = st.valveOpen ? "Close Main Valve" : "Open Main Valve";
      if (window.LabSound) window.LabSound.whoosh(0.32);
      say(5, st.valveOpen ? "Same total energy!" : "Valve dimmed", 2.6);
    });
    if (els.btnV) els.btnV.textContent = "Close Main Valve";

    seedParticles();
    syncSliders();
    inited = true;
  }

  function reset() {
    st.pTarget = st.pVal = 3; st.pToggleHigh = false;
    st.kTarget = st.kVal = 3; st.kToggleHigh = false;
    st.hTarget = st.hVal = 2; st.hToggleHigh = false;
    st.narrowTarget = st.narrowVal = 52;
    st.valveOpen = true; st.valveAmt = 1;
    st.r2MsgT = st.r3MsgT = st.r4MsgT = st.r5MsgT = 0;
    if (els.btnV) els.btnV.textContent = "Close Main Valve";
    syncSliders();
  }

  function triggerRoom(num) {
    if (num === 2) {
      st.pToggleHigh = true; st.pTarget = 9;
      if (window.LabSound) window.LabSound.click(640);
      say(2, "Push → High P!", 2.8);
    } else if (num === 3) {
      st.kToggleHigh = true; st.kTarget = 9;
      if (window.LabSound) window.LabSound.whoosh(0.28);
      say(3, "Motion = ½ρv²!", 2.8);
    } else if (num === 4) {
      st.hToggleHigh = true; st.hTarget = 9;
      if (window.LabSound) window.LabSound.chime(780);
      say(4, "Higher h = More ρgh!", 3.0);
    } else if (num === 5) {
      st.valveOpen = true; st.narrowTarget = 44;
      if (els.btnV) els.btnV.textContent = "Close Main Valve";
      if (window.LabSound) window.LabSound.whoosh(0.3);
      say(5, "Narrow → High v, Low P!", 3.2);
    }
    syncSliders();
  }

  function update(dt) {
    if (!inited) return;
    const sm = Math.min(1, dt * 4.5);
    st.pVal += (st.pTarget - st.pVal) * sm;
    st.kVal += (st.kTarget - st.kVal) * sm;
    st.hVal += (st.hTarget - st.hVal) * sm;
    st.narrowVal += (st.narrowTarget - st.narrowVal) * sm;
    st.valveAmt += ((st.valveOpen ? 1 : 0) - st.valveAmt) * Math.min(1, dt * 3.5);

    // Room 3 motion
    const kSpeed = 70 + ((st.kVal - 1) / 9) * 330;
    st.kAngle += dt * (2.5 + ((st.kVal - 1) / 9) * 14);
    st.kWheel += dt * (1.8 + ((st.kVal - 1) / 9) * 11);
    for (let i = 0; i < st.kStreams.length; i++) {
      st.kStreams[i].x = (st.kStreams[i].x + kSpeed * dt) % 520;
    }

    // Room 4 jet droplets
    const dropSpeed = 0.65 + Math.sqrt(st.hVal / 10) * 0.95;
    for (let i = 0; i < st.hDrops.length; i++) {
      st.hDrops[i].t = (st.hDrops[i].t + dt * dropSpeed) % 1;
    }

    // Room 5 Venturi particles (speed ∝ 1 / area_ratio!)
    const ratio = Math.max(0.35, Math.min(0.85, st.narrowVal / 100));
    const baseU = (0.08 + st.valveAmt * 0.14);
    for (let i = 0; i < st.vParticles.length; i++) {
      const p = st.vParticles[i];
      const hh = venturiHalfH(p.u, ratio);
      const speedFactor = 48 / Math.max(15, hh); // continuity v ∝ 1/A
      p.u += baseU * speedFactor * dt;
      if (p.u > 1) p.u -= 1;
    }

    if (st.r2MsgT > 0) st.r2MsgT -= dt;
    if (st.r3MsgT > 0) st.r3MsgT -= dt;
    if (st.r4MsgT > 0) st.r4MsgT -= dt;
    if (st.r5MsgT > 0) st.r5MsgT -= dt;
  }

  function draw(globalTime) {
    if (!inited || !window.RUD) return;
    drawRoom2(globalTime);
    drawRoom3(globalTime);
    drawRoom4(globalTime);
    drawRoom5(globalTime);
  }

  window.EnergySims = { init, reset, update, draw, triggerRoom };
})();
