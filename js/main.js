(function () {
  "use strict";

  /* ===== HANDWRITTEN PDF PATH =====
   * Jab diagrams complete karke PDF ready ho jaye:
   * - Local PDF (recommended): "assets/bernoulli-notes.pdf"
   * - Ya Google Drive link: "https://drive.google.com/..."
   */
  const PDF_FILE_PATH = "";

  let lastTime = 0;
  let elapsed = 0;
  let rafId = null;
  let activePdfUrl = PDF_FILE_PATH.trim();

  function isValidPdfPath(url) {
    return Boolean(url) && !url.startsWith("#");
  }

  function setupPdfLink() {
    const link = document.getElementById("pdfDriveLink");
    const note = document.getElementById("pdfLinkNote");
    if (!link) return;

    const applyUrl = (url) => {
      activePdfUrl = (url || "").trim();
      if (isValidPdfPath(activePdfUrl)) {
        const isRemote = /^https?:\/\//i.test(activePdfUrl);
        link.href = activePdfUrl;
        link.textContent = isRemote ? "Open Google Drive PDF" : "Open Handwritten PDF";
        link.setAttribute("aria-disabled", "false");
        if (note) {
          note.textContent = "Handwritten notes PDF ready — tap to open";
          note.style.color = "#34d399";
        }
      } else {
        link.href = "#room-10";
        link.textContent = "Handwritten PDF (Coming Soon)";
        link.setAttribute("aria-disabled", "true");
        if (note) {
          note.textContent = "Diagrams complete hone par PDF yahan add hogi";
          note.style.color = "#fbbf24";
        }
      }
    };

    applyUrl(activePdfUrl);

    link.addEventListener("click", (e) => {
      if (!isValidPdfPath(activePdfUrl)) {
        e.preventDefault();
        if (note) {
          note.textContent = "Diagrams aur PDF ready hote hi yeh button live ho jayega";
          note.style.color = "#ffe08a";
        }
        if (window.LabSound) window.LabSound.click(360);
      }
    });

    window.BernoulliPdf = { setUrl: applyUrl };
  }

  function setupSoundButton() {
    const btn = document.getElementById("btnSound");
    if (!btn) return;
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => {
      if (!window.LabSound) return;
      const on = window.LabSound.toggle();
      btn.textContent = on ? "Sound On" : "Sound Off";
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  function frame(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    if (window.CreditsShow) window.CreditsShow.update(dt);
    if (window.EnergySims) window.EnergySims.update(dt);
    if (window.AppsSims) window.AppsSims.update(dt);
    if (window.AutoTour) window.AutoTour.update(dt);

    if (window.CreditsShow) window.CreditsShow.draw(elapsed);
    if (window.EnergySims) window.EnergySims.draw(elapsed);
    if (window.AppsSims) window.AppsSims.draw(elapsed);

    rafId = window.requestAnimationFrame(frame);
  }

  function startLoop() {
    if (rafId !== null) return;
    lastTime = 0;
    rafId = window.requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId === null) return;
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  function initAll() {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }

    setupPdfLink();
    setupSoundButton();

    if (window.CreditsShow) window.CreditsShow.init();
    if (window.EnergySims) window.EnergySims.init();
    if (window.AppsSims) window.AppsSims.init();
    if (window.AutoTour) window.AutoTour.init();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    });

    startLoop();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
