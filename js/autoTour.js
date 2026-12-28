(function () {
  "use strict";

  const TOTAL_ROOMS = 10;

  /* Generous room dwell times (seconds) at Normal speed; Slow multiplies by 1.5 */
  const DWELL_SEC = {
    2: 8.5,
    3: 8.5,
    4: 9.5,
    5: 11.0,
    6: 9.5,
    7: 8.5,
    8: 9.5,
    9: 9.5
  };

  let inited = false;
  let rooms = [];
  let els = {};

  /* Tour state */
  let state = "running"; // running | paused | finished
  let currentRoom = 1;
  let speedMode = "normal"; // normal | slow
  let dwellElapsed = 0;
  let roomTriggered = {};
  let room1WaitTimer = 0;
  let room1PostTimer = 0;
  let seenRoom10 = false;

  /* Custom smooth scroll animation state */
  let scrolling = false;
  let scrollFrom = 0;
  let scrollTo = 0;
  let scrollT = 0;
  let scrollDur = 1.65;
  let touchStartY = null;

  function speedMul() {
    return speedMode === "slow" ? 1.5 : 1.0;
  }

  function hudOffset() {
    return els.hud ? Math.ceil(els.hud.getBoundingClientRect().height) + 8 : 72;
  }

  function getRoomEl(num) {
    return rooms[num - 1] || null;
  }

  function targetScrollY(num) {
    const el = getRoomEl(num);
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const raw = window.scrollY + rect.top - hudOffset();
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.max(0, Math.min(maxScroll, raw));
  }

  function setInstantScroll(y) {
    try {
      window.scrollTo({ top: y, behavior: "instant" });
    } catch (e) {
      window.scrollTo(0, y);
    }
  }

  function startScrollTo(num) {
    scrollFrom = window.scrollY;
    scrollTo = targetScrollY(num);
    const dist = Math.abs(scrollTo - scrollFrom);
    scrollDur = Math.max(0.95, Math.min(2.4, dist / 460)) * speedMul();
    scrollT = 0;
    scrolling = dist > 6;
    if (!scrolling) setInstantScroll(scrollTo);
  }

  function updateHUD() {
    if (els.badge) {
      els.badge.textContent = `Room ${currentRoom} / ${TOTAL_ROOMS}`;
    }
    if (els.progress) {
      els.progress.style.width = `${(currentRoom / TOTAL_ROOMS) * 100}%`;
    }
    if (els.btnPlayPause) {
      if (state === "running") els.btnPlayPause.textContent = "Pause";
      else if (state === "paused") els.btnPlayPause.textContent = "Resume";
      else els.btnPlayPause.textContent = "Play";
    }
    if (els.btnSpeed) {
      els.btnSpeed.textContent = speedMode === "slow" ? "Slow" : "Normal";
    }
    if (els.pauseHint) {
      els.pauseHint.classList.toggle("hidden", state !== "paused");
    }
  }

  function triggerRoomDemo(num) {
    if (roomTriggered[num]) return;
    roomTriggered[num] = true;
    if (num >= 2 && num <= 5 && window.EnergySims) {
      window.EnergySims.triggerRoom(num);
    } else if (num >= 6 && num <= 10 && window.AppsSims) {
      window.AppsSims.triggerRoom(num);
      if (num === 10) seenRoom10 = true;
    }
  }

  function pauseTour(showHint = true) {
    if (state !== "running") return;
    state = "paused";
    scrolling = false;
    updateHUD();
    if (!showHint && els.pauseHint) {
      els.pauseHint.classList.add("hidden");
    }
  }

  function detectVisibleRoom() {
    const marker = hudOffset() + Math.min(200, window.innerHeight * 0.28);
    let best = 1;
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i].getBoundingClientRect();
      if (r.top <= marker) best = i + 1;
    }
    return best;
  }

  function resumeTour() {
    if (state === "finished") {
      replayTour();
      return;
    }
    const vis = detectVisibleRoom();
    currentRoom = vis;
    state = "running";
    dwellElapsed = 0;
    roomTriggered[currentRoom] = false;
    if (currentRoom >= 2) startScrollTo(currentRoom);
    updateHUD();
    if (window.LabSound) window.LabSound.click(560);
  }

  function replayTour() {
    if (window.CreditsShow) window.CreditsShow.reset();
    if (window.EnergySims) window.EnergySims.reset();
    if (window.AppsSims) window.AppsSims.reset();

    state = "running";
    currentRoom = 1;
    dwellElapsed = 0;
    roomTriggered = {};
    room1WaitTimer = 0;
    room1PostTimer = 0;
    seenRoom10 = false;
    scrolling = false;

    setInstantScroll(0);
    updateHUD();
    if (window.LabSound) window.LabSound.click(620);
  }

  function togglePlayPause() {
    if (state === "running") {
      pauseTour(true);
      if (window.LabSound) window.LabSound.click(420);
    } else if (state === "paused") {
      resumeTour();
    } else {
      replayTour();
    }
  }

  function toggleSpeed() {
    speedMode = speedMode === "normal" ? "slow" : "normal";
    updateHUD();
    if (window.LabSound) window.LabSound.click(speedMode === "slow" ? 460 : 660);
  }

  function isHudTarget(target) {
    if (!target || !target.closest) return false;
    return Boolean(target.closest("#hud") || target.closest("#scrollPauseHint"));
  }

  function bindEvents() {
    if (els.btnPlayPause) els.btnPlayPause.addEventListener("click", togglePlayPause);
    if (els.btnReplay) els.btnReplay.addEventListener("click", replayTour);
    if (els.btnSpeed) els.btnSpeed.addEventListener("click", toggleSpeed);
    if (els.btnResumeFloat) els.btnResumeFloat.addEventListener("click", resumeTour);

    /* Smart Pause on genuine user scroll / wheel */
    window.addEventListener("wheel", (e) => {
      if (isHudTarget(e.target)) return;
      if (Math.abs(e.deltaY) > 2) pauseTour(true);
    }, { passive: true });

    window.addEventListener("touchstart", (e) => {
      if (isHudTarget(e.target)) { touchStartY = null; return; }
      if (e.touches && e.touches.length === 1) touchStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (touchStartY === null || !e.touches || !e.touches.length) return;
      if (Math.abs(e.touches[0].clientY - touchStartY) > 10) {
        pauseTour(true);
      }
    }, { passive: true });

    window.addEventListener("touchend", () => { touchStartY = null; }, { passive: true });

    /* Smart Pause when exploring sliders or dragging 3D wing */
    document.addEventListener("pointerdown", (e) => {
      if (isHudTarget(e.target)) return;
      const t = e.target;
      if (t && t.closest && (t.closest("input[type='range']") || t.closest("#cvs-room-6"))) {
        pauseTour(true);
      }
    }, { passive: true });

    window.addEventListener("keydown", (e) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key)) {
        pauseTour(true);
      }
    });

    /* Scroll spy updates badge & progress bar even when paused */
    window.addEventListener("scroll", () => {
      if (scrolling) return;
      const vis = detectVisibleRoom();
      if (vis !== currentRoom) {
        currentRoom = vis;
        updateHUD();
      }
      if (vis === 10 && !seenRoom10 && window.AppsSims) {
        seenRoom10 = true;
        window.AppsSims.triggerRoom(10);
      }
    }, { passive: true });
  }

  function advanceTo(nextRoom) {
    if (nextRoom > TOTAL_ROOMS) {
      state = "finished";
      updateHUD();
      return;
    }
    currentRoom = nextRoom;
    dwellElapsed = 0;
    roomTriggered[currentRoom] = false;
    startScrollTo(currentRoom);
    updateHUD();
  }

  function update(dt) {
    if (!inited || state !== "running") return;

    /* Handle active smooth scroll transition first */
    if (scrolling) {
      scrollT += dt / scrollDur;
      const p = Math.min(1, scrollT);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setInstantScroll(scrollFrom + (scrollTo - scrollFrom) * eased);
      if (p >= 1) {
        scrolling = false;
        dwellElapsed = 0;
      }
      return;
    }

    /* Room 1 special choreography: wait for RUD drop + title lock + credit reveal */
    if (currentRoom === 1 && window.CreditsShow) {
      const cs = window.CreditsShow.getState();
      if (cs.phase === "wait") {
        room1WaitTimer += dt;
        if (room1WaitTimer >= 1.8 * speedMul()) {
          window.CreditsShow.triggerShow();
        }
      } else if (cs.showComplete) {
        room1PostTimer += dt;
        if (room1PostTimer >= 2.5 * speedMul()) {
          advanceTo(2);
        }
      }
      return;
    }

    /* Room 10 landing finale */
    if (currentRoom === 10) {
      if (!roomTriggered[10]) triggerRoomDemo(10);
      dwellElapsed += dt;
      if (dwellElapsed >= 3.2) {
        state = "finished";
        updateHUD();
      }
      return;
    }

    /* Rooms 2 to 9: trigger demo shortly after landing, then dwell slowly */
    dwellElapsed += dt;
    if (!roomTriggered[currentRoom] && dwellElapsed >= 0.9) {
      triggerRoomDemo(currentRoom);
    }
    const targetDwell = (DWELL_SEC[currentRoom] || 8.5) * speedMul();
    if (dwellElapsed >= targetDwell) {
      advanceTo(currentRoom + 1);
    }
  }

  function init() {
    if (inited) return;
    rooms = Array.from(document.querySelectorAll(".floor-room"));
    els = {
      hud: document.getElementById("hud"),
      badge: document.getElementById("roomBadge"),
      progress: document.getElementById("tourProgress"),
      btnPlayPause: document.getElementById("btnPlayPause"),
      btnReplay: document.getElementById("btnReplay"),
      btnSpeed: document.getElementById("btnSpeed"),
      pauseHint: document.getElementById("scrollPauseHint"),
      btnResumeFloat: document.getElementById("btnResumeFloat")
    };
    bindEvents();
    updateHUD();
    inited = true;
  }

  window.AutoTour = {
    init,
    update,
    pause: () => pauseTour(true),
    resume: resumeTour,
    replay: replayTour,
    getState: () => ({ state, currentRoom, speedMode })
  };
})();
