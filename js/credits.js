(function () {
  "use strict";

  const W = 900;
  const H = 440;
  const FLOOR_Y = 340;
  const PED_X = 708;
  const RUD_BASE_X = 200;

  let c1, ctx1, c2, ctx2, creditEl, startBtn;
  let maskCvs, maskCtx, sweepCvs, sweepCtx;
  let marbles = [];
  let stars = [];
  let sparks = [];

  let phase = "fall"; // fall | impact | dizzy | greet | wait | show
  let pTime = 0;
  let showTime = 0;
  let showComplete = false;
  let impactPlayed = false;
  let sweepPlayed = false;
  let lastChime = 0;
  let btnPress = 0;
  let shock = 0;
  let inited = false;

  function initStars() {
    stars = [];
    for (let i = 0; i < 62; i++) {
      stars.push({
        x: (i * 157 + 43) % W,
        y: (i * 97 + 19) % (FLOOR_Y - 40),
        r: (i % 3 === 0 ? 1.7 : 1.05),
        tw: (i * 0.7) % 6.28
      });
    }
  }

  function buildTitleMask() {
    maskCvs = document.createElement("canvas");
    maskCvs.width = W;
    maskCvs.height = 250;
    maskCtx = maskCvs.getContext("2d");

    sweepCvs = document.createElement("canvas");
    sweepCvs.width = W;
    sweepCvs.height = 250;
    sweepCtx = sweepCvs.getContext("2d");

    const drawTextShape = (ctx) => {
      ctx.clearRect(0, 0, W, 250);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.font = "900 76px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText("BERNOULLI'S", W / 2, 102);
      ctx.font = "900 74px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText("THEOREM", W / 2, 178);
    };

    /* 1. Sample pixel positions for magnetic marbles */
    drawTextShape(maskCtx);
    const img = maskCtx.getImageData(0, 0, W, 250).data;
    const pts = [];
    const step = 6;
    for (let y = 40; y < 236; y += step) {
      for (let x = 80; x < W - 80; x += step) {
        if (img[(y * W + x) * 4 + 3] > 140) {
          pts.push({ x, y });
        }
      }
    }

    /* Cap gracefully for smooth 60fps on tablet/phone */
    const maxMarbles = 760;
    const stride = pts.length > maxMarbles ? pts.length / maxMarbles : 1;
    marbles = [];
    for (let i = 0; i < pts.length; i += stride) {
      const p = pts[Math.floor(i)];
      const seed = (i * 1.618033) % 1;
      marbles.push({
        tx: p.x,
        ty: p.y,
        sx: p.x + (Math.sin(i * 12.9898) * 140),
        sy: -28 - seed * 210,
        midX: p.x + Math.cos(i * 7.2) * 85,
        midY: FLOOR_Y - 8 - (seed * 60),
        delay: seed * 0.42,
        r: 2.3 + (i % 3) * 0.35,
        hue: i % 5 === 0 ? "#fff4cc" : (i % 2 === 0 ? "#ffe08a" : "#f5b942"),
        locked: false,
        sparked: false
      });
    }

    /* 2. Build crisp golden beveled title mask for light sweep */
    drawTextShape(maskCtx);
    maskCtx.globalCompositeOperation = "source-in";
    const g = maskCtx.createLinearGradient(0, 56, 0, 224);
    g.addColorStop(0, "#fff5d1");
    g.addColorStop(0.28, "#f5b942");
    g.addColorStop(0.62, "#d98916");
    g.addColorStop(1, "#ffe08a");
    maskCtx.fillStyle = g;
    maskCtx.fillRect(0, 0, W, 250);
    maskCtx.globalCompositeOperation = "source-over";
  }

  function addSparks(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 28 + Math.random() * 68;
      sparks.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 18,
        life: 0.32 + Math.random() * 0.28,
        max: 0.6
      });
    }
  }

  function init() {
    if (inited) return;
    c1 = document.getElementById("cvs-room-1");
    c2 = document.getElementById("cvs-credits");
    creditEl = document.getElementById("introCredit");
    startBtn = document.getElementById("btn-start-show");
    if (!c1 || !c2) return;
    ctx1 = c1.getContext("2d");
    ctx2 = c2.getContext("2d");

    initStars();
    buildTitleMask();

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        triggerShow();
      });
    }

    /* Also allow tapping the glowing Golden Pedestal directly on canvas */
    c1.addEventListener("click", (ev) => {
      const rect = c1.getBoundingClientRect();
      const cx = ((ev.clientX - rect.left) / rect.width) * W;
      const cy = ((ev.clientY - rect.top) / rect.height) * H;
      if (Math.abs(cx - PED_X) < 58 && cy > FLOOR_Y - 95 && cy < FLOOR_Y + 25) {
        triggerShow();
      }
    });

    inited = true;
  }

  function reset() {
    phase = "fall";
    pTime = 0;
    showTime = 0;
    showComplete = false;
    impactPlayed = false;
    sweepPlayed = false;
    btnPress = 0;
    shock = 0;
    sparks = [];
    for (let i = 0; i < marbles.length; i++) {
      marbles[i].locked = false;
      marbles[i].sparked = false;
    }
    if (creditEl) creditEl.classList.remove("show");
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.textContent = "Press Golden Button";
    }
  }

  function triggerShow() {
    if (phase === "show") return;
    phase = "show";
    showTime = 0;
    btnPress = 1;
    shock = 0.01;
    if (window.LabSound) {
      window.LabSound.click(740);
      window.LabSound.whoosh(0.45);
    }
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.textContent = "Title Activated";
    }
  }

  function update(dt) {
    if (!inited) return;
    pTime += dt;

    if (phase === "fall") {
      if (pTime >= 0.72) {
        phase = "impact";
        pTime = 0;
      }
    } else if (phase === "impact") {
      if (!impactPlayed) {
        impactPlayed = true;
        if (window.LabSound) window.LabSound.thud();
      }
      if (pTime >= 0.95) {
        phase = "dizzy";
        pTime = 0;
      }
    } else if (phase === "dizzy") {
      if (pTime >= 1.05) {
        phase = "greet";
        pTime = 0;
      }
    } else if (phase === "greet") {
      if (pTime >= 1.65) {
        phase = "wait";
        pTime = 0;
      }
    } else if (phase === "show") {
      showTime += dt;
      btnPress = Math.max(0.65, btnPress - dt * 1.1);
      if (shock > 0 && shock < 1) {
        shock = Math.min(1, shock + dt * 1.5);
      }
      if (!sweepPlayed && showTime >= 2.95) {
        sweepPlayed = true;
        if (window.LabSound) window.LabSound.sweep();
      }
      if (showTime >= 3.65 && creditEl && !creditEl.classList.contains("show")) {
        creditEl.classList.add("show");
      }
      if (showTime >= 4.7) {
        showComplete = true;
      }
    }

    /* Update spark particles */
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }
  }

  function drawScene(t) {
    const R = window.RUD;
    ctx1.clearRect(0, 0, W, H);

    /* Camera shake during DHADAAM impact */
    let sx = 0, sy = 0;
    if (phase === "impact" && pTime < 0.36) {
      const k = 1 - pTime / 0.36;
      sx = Math.sin(t * 72) * 8 * k;
      sy = Math.cos(t * 60) * 6 * k;
    }

    ctx1.save();
    ctx1.translate(sx, sy);

    /* Night sky lab backdrop */
    const sky = ctx1.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, "#070b14");
    sky.addColorStop(0.62, "#0f1726");
    sky.addColorStop(1, "#182236");
    ctx1.fillStyle = sky;
    ctx1.fillRect(-12, -12, W + 24, FLOOR_Y + 24);

    /* Subtle twinkling stars */
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const a = 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * 2.1 + st.tw));
      ctx1.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
      ctx1.beginPath();
      ctx1.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx1.fill();
    }

    /* Subtle terrace math grid glow */
    ctx1.strokeStyle = "rgba(245, 185, 66, 0.045)";
    ctx1.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 45) {
      ctx1.beginPath(); ctx1.moveTo(gx, 0); ctx1.lineTo(gx, FLOOR_Y); ctx1.stroke();
    }
    for (let gy = 0; gy < FLOOR_Y; gy += 45) {
      ctx1.beginPath(); ctx1.moveTo(0, gy); ctx1.lineTo(W, gy); ctx1.stroke();
    }

    /* Distant golden spotlight behind title area */
    const glowStrength = phase === "show" ? Math.min(1, showTime / 1.4) : 0.14;
    const rg = ctx1.createRadialGradient(W / 2, 145, 20, W / 2, 145, 360);
    rg.addColorStop(0, `rgba(245, 185, 66, ${(0.22 * glowStrength).toFixed(3)})`);
    rg.addColorStop(1, "rgba(245, 185, 66, 0)");
    ctx1.fillStyle = rg;
    ctx1.fillRect(0, 0, W, FLOOR_Y);

    /* Roof safety railing behind terrace */
    ctx1.strokeStyle = "#334155";
    ctx1.lineWidth = 3;
    ctx1.beginPath();
    ctx1.moveTo(20, FLOOR_Y - 38); ctx1.lineTo(W - 20, FLOOR_Y - 38);
    ctx1.moveTo(20, FLOOR_Y - 19); ctx1.lineTo(W - 20, FLOOR_Y - 19);
    ctx1.stroke();
    for (let px = 30; px <= W - 30; px += 64) {
      ctx1.beginPath();
      ctx1.moveTo(px, FLOOR_Y); ctx1.lineTo(px, FLOOR_Y - 40);
      ctx1.stroke();
    }

    /* Terrace concrete floor deck & dark front slab */
    const slabGrad = ctx1.createLinearGradient(0, FLOOR_Y, 0, H);
    slabGrad.addColorStop(0, "#232c3d");
    slabGrad.addColorStop(0.14, "#151b27");
    slabGrad.addColorStop(1, "#0b0f17");
    ctx1.fillStyle = slabGrad;
    ctx1.fillRect(-12, FLOOR_Y, W + 24, H - FLOOR_Y + 12);
    ctx1.fillStyle = "#f5b942";
    ctx1.fillRect(0, FLOOR_Y, W, 3);

    /* Golden Pedestal Button (Right side) */
    ctx1.fillStyle = "#1f2937";
    ctx1.strokeStyle = "#475569";
    ctx1.lineWidth = 2;
    R.roundRect(ctx1, PED_X - 30, FLOOR_Y - 40, 60, 40, 6);
    ctx1.fill(); ctx1.stroke();
    ctx1.fillStyle = "#0f172a";
    ctx1.fillRect(PED_X - 36, FLOOR_Y - 6, 72, 6);

    const capDrop = btnPress * 9;
    const capGlow = phase === "wait" ? (0.55 + 0.45 * Math.sin(t * 5)) : 0.3;
    ctx1.save();
    ctx1.shadowColor = "#f5b942";
    ctx1.shadowBlur = 12 + capGlow * 14;
    const bg = ctx1.createLinearGradient(PED_X - 24, FLOOR_Y - 56 + capDrop, PED_X + 24, FLOOR_Y - 38);
    bg.addColorStop(0, "#fff0a8");
    bg.addColorStop(0.5, "#f5b942");
    bg.addColorStop(1, "#c2780e");
    ctx1.fillStyle = bg;
    R.roundRect(ctx1, PED_X - 22, FLOOR_Y - 54 + capDrop, 44, 16, 7);
    ctx1.fill();
    ctx1.restore();

    /* Pedestal label */
    ctx1.fillStyle = "#94a3b8";
    ctx1.font = "800 10px system-ui, sans-serif";
    ctx1.textAlign = "center";
    ctx1.fillText("START", PED_X, FLOOR_Y - 18);

    /* Button shockwave ring */
    if (shock > 0 && shock < 1) {
      ctx1.save();
      ctx1.strokeStyle = `rgba(255, 224, 138, ${(1 - shock).toFixed(2)})`;
      ctx1.lineWidth = 3 * (1 - shock) + 1;
      ctx1.beginPath();
      ctx1.arc(PED_X, FLOOR_Y - 46, 18 + shock * 210, 0, Math.PI * 2);
      ctx1.stroke();
      ctx1.restore();
    }

    /* Pulsing pointer arrow when waiting */
    if (phase === "wait") {
      const bob = Math.sin(t * 5.2) * 8;
      R.drawArrow(ctx1, PED_X, FLOOR_Y - 102 + bob, PED_X, FLOOR_Y - 64 + bob, "#ffe08a", 3.2, 11);
      ctx1.fillStyle = "#ffe08a";
      ctx1.font = "700 12px system-ui, sans-serif";
      ctx1.fillText("TAP GOLDEN BUTTON", PED_X, FLOOR_Y - 110 + bob);
    }

    /* Ground shadow under RUD */
    const rudY = phase === "fall" ? R.lerp(-42, FLOOR_Y, Math.pow(R.clamp(pTime / 0.72, 0, 1), 2)) : FLOOR_Y;
    const alt = R.clamp(1 - (FLOOR_Y - rudY) / 340, 0.25, 1);
    ctx1.fillStyle = `rgba(0,0,0,${(0.42 * alt).toFixed(2)})`;
    ctx1.beginPath();
    ctx1.ellipse(RUD_BASE_X, FLOOR_Y + 2, 24 * alt, 5 * alt, 0, 0, Math.PI * 2);
    ctx1.fill();

    /* RUD character state */
    let pose = "idle", squash = 0, speech = "", showDizzy = false, tilt = 0, yOff = 0;
    if (phase === "fall") {
      pose = "fall";
      tilt = Math.sin(t * 14) * 0.12;
    } else if (phase === "impact") {
      pose = "dizzy";
      squash = pTime < 0.18 ? 1 - pTime / 0.18 : (pTime < 0.4 ? -0.35 * Math.sin(((pTime - 0.18) / 0.22) * Math.PI) : 0);
      showDizzy = pTime > 0.25;
      R.drawDust(ctx1, RUD_BASE_X, FLOOR_Y, R.clamp(pTime / 0.85, 0, 1), 62);
      R.drawBurstText(ctx1, RUD_BASE_X + 76, FLOOR_Y - 68, "धड़ाम!", R.clamp(pTime / 0.9, 0, 1));
    } else if (phase === "dizzy") {
      pose = "dizzy";
      showDizzy = true;
    } else if (phase === "greet") {
      pose = "wave";
      speech = "Hi Friends!";
    } else if (phase === "wait") {
      pose = "point";
      speech = "Press the button!";
    } else if (phase === "show") {
      if (showTime < 0.65) {
        yOff = -Math.sin((showTime / 0.65) * Math.PI) * 26;
      }
      pose = showComplete ? "wave" : "cheer";
    }

    R.draw(ctx1, {
      x: RUD_BASE_X,
      y: rudY + yOff,
      scale: 0.96,
      pose,
      time: t,
      facing: 1,
      goggles: true,
      tag: true,
      speech,
      squash,
      tilt,
      showDizzy
    });

    ctx1.restore();
  }

  function drawCreditsOverlay(t) {
    const R = window.RUD;
    ctx2.clearRect(0, 0, W, H);
    if (phase !== "show") return;

    /* Subtle magnetic blueprint pulse during lock phase */
    if (showTime > 0.85 && showTime < 3.1) {
      const mAlpha = showTime < 1.8 ? (showTime - 0.85) / 0.95 : (3.1 - showTime) / 1.3;
      ctx2.save();
      ctx2.strokeStyle = `rgba(93, 169, 255, ${(0.22 * R.clamp(mAlpha, 0, 1)).toFixed(3)})`;
      ctx2.lineWidth = 1.5;
      ctx2.setLineDash([7, 7]);
      ctx2.beginPath();
      ctx2.ellipse(W / 2, 140, 310 + Math.sin(t * 6) * 10, 86 + Math.cos(t * 5) * 4, 0, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.restore();
    }

    /* Draw marbles dropping -> bouncing -> magnetically locking into letters */
    const textFade = R.clamp((showTime - 2.45) / 0.8, 0, 1);
    const marbleFade = 1 - textFade * 0.62;

    if (marbleFade > 0.05) {
      for (let i = 0; i < marbles.length; i++) {
        const m = marbles[i];
        const mt = showTime - m.delay;
        if (mt <= 0) continue;

        let mx, my;
        if (mt < 0.88) {
          /* Gravity fall to mid-air bounce */
          const p = mt / 0.88;
          mx = R.lerp(m.sx, m.midX, p);
          my = R.lerp(m.sy, m.midY, p * p);
        } else if (mt < 1.18) {
          /* Soft bounce lift */
          const p = (mt - 0.88) / 0.3;
          mx = R.lerp(m.midX, m.midX + (m.tx - m.midX) * 0.14, p);
          my = m.midY - Math.sin(p * Math.PI) * 38;
        } else if (mt < 2.2) {
          /* Magnetic pull & snap to letter pixel */
          const p = R.easeOutCubic((mt - 1.18) / 1.02);
          const swirl = Math.sin(p * Math.PI) * ((i % 2 === 0 ? 1 : -1) * 18);
          mx = R.lerp(m.midX + (m.tx - m.midX) * 0.14, m.tx, p) + swirl * (1 - p);
          my = R.lerp(m.midY, m.ty, p);
        } else {
          mx = m.tx;
          my = m.ty;
          if (!m.sparked) {
            m.sparked = true;
            if (i % 28 === 0) addSparks(mx, my, 2);
            if (window.LabSound && showTime - lastChime > 0.085 && showTime < 2.65) {
              lastChime = showTime;
              window.LabSound.chime(560 + (i % 7) * 55);
            }
          }
        }

        ctx2.globalAlpha = marbleFade;
        ctx2.fillStyle = m.hue;
        ctx2.beginPath();
        ctx2.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.globalAlpha = 1;
    }

    /* Crisp beveled golden BERNOULLI'S THEOREM mask fades in */
    if (textFade > 0) {
      ctx2.save();
      ctx2.globalAlpha = textFade;
      ctx2.shadowColor = "rgba(245, 185, 66, 0.72)";
      ctx2.shadowBlur = 22;
      ctx2.drawImage(maskCvs, 0, 0);
      ctx2.restore();

      /* Thin crisp dark outline + highlight polish */
      ctx2.save();
      ctx2.globalAlpha = textFade * 0.55;
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.strokeStyle = "#fff8dc";
      ctx2.lineWidth = 1.2;
      ctx2.font = "900 76px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx2.strokeText("BERNOULLI'S", W / 2, 102);
      ctx2.font = "900 74px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx2.strokeText("THEOREM", W / 2, 178);
      ctx2.restore();
    }

    /* Marvel-style diagonal golden light sweep (plus periodic subtle glint) */
    const inMainSweep = showTime >= 2.95 && showTime <= 4.35;
    const cycleGlint = showComplete ? ((showTime - 4.7) % 4.5) : -1;
    const inGlint = showComplete && cycleGlint >= 0 && cycleGlint <= 1.25;

    if (inMainSweep || inGlint) {
      const p = inMainSweep ? (showTime - 2.95) / 1.4 : cycleGlint / 1.25;
      const bx = R.lerp(-180, W + 180, R.easeInOut(p));

      sweepCtx.clearRect(0, 0, W, 250);
      sweepCtx.globalCompositeOperation = "source-over";
      sweepCtx.drawImage(maskCvs, 0, 0);
      sweepCtx.globalCompositeOperation = "source-in";

      const sg = sweepCtx.createLinearGradient(bx - 95, 0, bx + 95, 110);
      sg.addColorStop(0, "rgba(255, 255, 255, 0)");
      sg.addColorStop(0.38, "rgba(255, 232, 145, 0.55)");
      sg.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
      sg.addColorStop(0.62, "rgba(255, 220, 110, 0.5)");
      sg.addColorStop(1, "rgba(255, 255, 255, 0)");
      sweepCtx.fillStyle = sg;
      sweepCtx.fillRect(0, 0, W, 250);
      sweepCtx.globalCompositeOperation = "source-over";

      ctx2.save();
      ctx2.globalAlpha = inMainSweep ? 1 : 0.65;
      ctx2.drawImage(sweepCvs, 0, 0);
      ctx2.restore();

      /* Racing lens-flare star during main sweep */
      if (inMainSweep) {
        const fx = R.clamp(bx, 110, W - 110);
        const fy = 136;
        ctx2.save();
        ctx2.translate(fx, fy);
        ctx2.strokeStyle = "rgba(255, 250, 220, 0.9)";
        ctx2.lineWidth = 2.4;
        ctx2.beginPath();
        ctx2.moveTo(-42, 0); ctx2.lineTo(42, 0);
        ctx2.moveTo(0, -24); ctx2.lineTo(0, 24);
        ctx2.stroke();
        ctx2.restore();
      }
    }

    /* Sparks on magnetic lock */
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      ctx2.globalAlpha = R.clamp(s.life / s.max, 0, 1);
      ctx2.fillStyle = "#fff8dc";
      ctx2.beginPath();
      ctx2.arc(s.x, s.y, 1.9, 0, Math.PI * 2);
      ctx2.fill();
    }
    ctx2.globalAlpha = 1;
  }

  function draw(globalTime) {
    if (!inited) return;
    drawScene(globalTime);
    drawCreditsOverlay(globalTime);
  }

  window.CreditsShow = {
    init,
    reset,
    update,
    draw,
    triggerShow,
    getState: () => ({ phase, pTime, showTime, showComplete })
  };
})();
