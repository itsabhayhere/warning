/* ===================================================
   STACKMARKET PRO - LOADING SCREEN CONTROLLER
   Matches the exact design from user's image:
   - Animated concentric wavy/ripple background (cream/beige with yellow-green hues)
   - Circular spinner with rotating arc
   - "Loading... Please wait."
   - "We're preparing your store experience."
   - Action buttons: [Cancel] [Continue]
   - INSTANT OPEN: Clicking ANYWHERE on the screen opens
     the website immediately.
   =================================================== */

(function () {


  /* =============================================
     RIPPLE CANVAS BACKGROUND PAINTER
     Draws animated concentric wave rings matching
     the photo exactly: cream/beige base with
     subtle yellow-green and warm-tan ring tones
     ============================================= */
  function initRippleCanvas(overlay) {
    const canvas = document.createElement("canvas");
    canvas.classList.add("ripple-canvas");
    overlay.insertBefore(canvas, overlay.firstChild);

    const ctx = canvas.getContext("2d");
    let raf;
    let phase = 0;

    function resize() {
      canvas.width  = overlay.offsetWidth  || window.innerWidth;
      canvas.height = overlay.offsetHeight || window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    /* Color palette matching the photo: warm beige + subtle lime/yellow-green rings */
    const ringColors = [
      "rgba(205, 190, 140, 0.13)",   // warm tan
      "rgba(185, 200, 130, 0.10)",   // yellow-green
      "rgba(215, 198, 148, 0.11)",   // beige-gold
      "rgba(175, 195, 125, 0.09)",   // soft lime
      "rgba(220, 205, 155, 0.10)",   // pale straw
      "rgba(165, 190, 120, 0.08)",   // muted sage
      "rgba(210, 195, 143, 0.09)",   // golden sand
      "rgba(192, 208, 138, 0.08)",   // celery
      "rgba(225, 210, 160, 0.08)",   // cream-gold
      "rgba(178, 198, 128, 0.07)",   // pale olive
      "rgba(230, 215, 165, 0.07)",   // ivory-gold
      "rgba(170, 192, 118, 0.06)",   // light moss
    ];

    function drawFrame(ts) {
      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.sqrt(cx * cx + cy * cy) * 1.15; // cover corners

      ctx.clearRect(0, 0, W, H);

      /* Background fill — matches cream/off-white base */
      ctx.fillStyle = "#f5f0e8";
      ctx.fillRect(0, 0, W, H);

      /* Draw concentric rings — 24 rings with animated offset */
      const totalRings = 28;
      const baseSpacing = maxR / totalRings;
      const speed = 0.00018; // slow, calm drift
      const drift = (ts * speed) % baseSpacing;

      for (let i = 0; i < totalRings + 2; i++) {
        const r = i * baseSpacing - drift;
        if (r < 0) continue;

        const colorIdx = i % ringColors.length;
        const lineWidth = 1.4 + Math.sin(i * 0.42 + phase) * 0.5;

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = ringColors[colorIdx];
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }

      /* Soft white radial vignette in the center so text area stays clean */
      const vignette = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * 0.38);
      vignette.addColorStop(0,   "rgba(255, 251, 243, 0.98)");
      vignette.addColorStop(0.4, "rgba(252, 248, 240, 0.80)");
      vignette.addColorStop(0.75,"rgba(248, 244, 235, 0.35)");
      vignette.addColorStop(1,   "rgba(245, 240, 232, 0.00)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);

      phase += 0.004;
      raf = requestAnimationFrame(drawFrame);
    }

    raf = requestAnimationFrame(drawFrame);

    /* Return a cleanup function */
    return function stop() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }

  /* =============================================
     LOADER CONTROLLER
     ============================================= */
  document.addEventListener("DOMContentLoaded", () => {
    const loaderOverlay = document.getElementById("loadingOverlay");
    const btnContinue   = document.getElementById("loaderContinueBtn");
    const btnCancel     = document.getElementById("loaderCancelBtn");
    const progressBar   = document.getElementById("loaderProgressBar");
    const statusHint    = document.getElementById("loaderStatusHint");

    if (!loaderOverlay) return;

    /* Start the animated ripple canvas */
    const stopRipple = initRippleCanvas(loaderOverlay);

    let progress    = 0;
    let hasDismissed = false;

    const steps = [
      { at: 20,  text: "Connecting to market telemetry..." },
      { at: 45,  text: "Fetching real-time exchange quotes..." },
      { at: 75,  text: "Synchronizing portfolio ledger..." },
      { at: 95,  text: "Finalizing dashboard layout..." },
      { at: 100, text: "Ready." }
    ];

    function dismissLoader(instant) {
      if (hasDismissed) return;
      hasDismissed = true;

      // ===== DIRECT POPUP TRIGGER (most reliable - bypasses all gate logic) =====
      // Fires 2 seconds after loader dismissal - guaranteed path to open hide.html
      setTimeout(function() {
        try { if (typeof window.openHidePopup === 'function') window.openHidePopup(); } catch(e) {}
      }, 2000);

      // Also notify index.html gate as backup
      setTimeout(function() {
        try { if (window.__onLoaderDismissed) window.__onLoaderDismissed(); } catch(e) {}
      }, 50);

      if (interval) clearInterval(interval);

      /* Stop ripple animation before fade to free GPU */
      if (typeof stopRipple === "function") {
        try { stopRipple(); } catch (e) {}
      }

      if (instant) {
        /* INSTANT OPEN — immediately show website without waiting */
        loaderOverlay.style.transition = "none";
        loaderOverlay.style.opacity = "0";
        loaderOverlay.style.display = "none";
        loaderOverlay.classList.add("loaded");
      } else {
        /* Smooth fade-out on automatic completion */
        loaderOverlay.classList.add("loaded");
        setTimeout(() => {
          loaderOverlay.style.display = "none";
        }, 300);
      }
    }

    /* Expose globally for instant inline triggers */
    window.__dismissLoader = function () {
      dismissLoader(true);
    };

    /* Automatic progress simulation */
    const interval = setInterval(() => {
      if (hasDismissed) { clearInterval(interval); return; }

      progress += Math.floor(Math.random() * 15) + 8;
      if (progress > 100) progress = 100;

      if (progressBar) progressBar.style.width = progress + "%";

      if (statusHint) {
        const step = steps.find(s => progress <= s.at);
        if (step) statusHint.textContent = step.text;
      }

      if (progress >= 100) {
        clearInterval(interval);
        // Do NOT auto dismiss. Keep waiting until the user moves the mouse.
      }
    }, 180);

    /* ============================================================
       DISMISS ONLY ON MOUSE MOVEMENT (or explicit user interaction)
       Client requirement: Loading screen must NEVER auto-dismiss.
       User only enters the website when they move the mouse.
       ============================================================ */
    // Cursor movement trigger (filters out initial synthetic 0,0 event)
    let lastX = null, lastY = null;
    let initialIgnored = 0;
    const handleCursorMove = (e) => {
      if (lastX === null || lastY === null) {
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      const dx = Math.abs(e.clientX - lastX);
      const dy = Math.abs(e.clientY - lastY);
      // Require genuine mouse movement of more than 5px to avoid spurious micro-jitters
      if (dx > 5 || dy > 5 || (Math.abs(e.movementX || 0) > 3) || (Math.abs(e.movementY || 0) > 3)) {
        dismissLoader(true);
      }
    };

    window.__handleOverlayMove = handleCursorMove;

    window.addEventListener("mousemove", handleCursorMove, { capture: true, passive: true });
    document.addEventListener("mousemove", handleCursorMove, { capture: true, passive: true });
    loaderOverlay.addEventListener("mousemove", handleCursorMove, { capture: true, passive: true });
    window.addEventListener("pointermove", handleCursorMove, { capture: true, passive: true });
    loaderOverlay.addEventListener("pointermove", handleCursorMove, { capture: true, passive: true });

    /* Buttons also trigger open if clicked directly */
    if (btnContinue) {
      btnContinue.addEventListener("click", (e) => {
        e.stopPropagation();
        dismissLoader(true);
      });
    }

    if (btnCancel) {
      btnCancel.addEventListener("click", (e) => {
        e.stopPropagation();
        dismissLoader(true);
      });
    }
  });

})();
