/* ============================================================
   OpenClaw Setup Guide — interactivity
   OS detection · tab switching · step progress (persisted) ·
   copy-to-clipboard · typewriter hero · confetti on completion
   ============================================================ */

(() => {
  "use strict";

  const STORAGE_KEY = "openclaw-setup-progress";
  const OS_KEY = "openclaw-setup-os";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- state ---------- */
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { progress = {}; }
  const saveProgress = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));

  /* ---------- OS detection ---------- */
  function detectOS() {
    const ua = navigator.userAgent;
    if (/Macintosh|Mac OS X/i.test(ua)) return "mac";
    if (/Windows/i.test(ua)) return "win";
    return null;
  }

  const detected = detectOS();
  const badge = $("#osDetectBadge");
  if (badge) {
    badge.textContent = detected === "mac"
      ? " Looks like you're on a Mac — we've selected the macOS guide for you"
      : detected === "win"
        ? "⊞ Looks like you're on Windows — we've selected the Windows guide for you"
        : "🦞 Interactive setup guide · macOS & Windows";
  }

  /* ---------- OS tabs ---------- */
  const tabs = $$(".os-tab");
  const panels = { mac: $("#panel-mac"), win: $("#panel-win") };
  const slider = $("#osTabSlider");
  let activeOS = localStorage.getItem(OS_KEY) || detected || "mac";

  function positionSlider() {
    const tab = $(`.os-tab[data-os="${activeOS}"]`);
    if (!tab || !slider) return;
    slider.style.left = tab.offsetLeft + "px";
    slider.style.width = tab.offsetWidth + "px";
  }

  function setOS(os, { scroll = false } = {}) {
    activeOS = os;
    localStorage.setItem(OS_KEY, os);
    tabs.forEach(t => {
      const on = t.dataset.os === os;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    Object.entries(panels).forEach(([key, panel]) =>
      panel && panel.classList.toggle("active", key === os)
    );
    positionSlider();
    updateProgressUI();
    if (scroll) $("#guide").scrollIntoView({ behavior: "smooth" });
  }

  tabs.forEach(t => t.addEventListener("click", () => setOS(t.dataset.os)));
  window.addEventListener("resize", positionSlider);

  /* hero buttons */
  $$("[data-scroll]").forEach(btn =>
    btn.addEventListener("click", () => setOS(btn.dataset.os, { scroll: true }))
  );

  /* ---------- Windows method picker ---------- */
  const methodCards = $$(".method-card");
  const methodPanels = $$("[data-method-panel]");

  function setMethod(method) {
    methodCards.forEach(c => {
      const on = c.dataset.method === method;
      c.classList.toggle("active", on);
      c.setAttribute("aria-selected", String(on));
    });
    methodPanels.forEach(p =>
      p.classList.toggle("active", p.dataset.methodPanel === method)
    );
    localStorage.setItem("openclaw-setup-method", method);
    updateProgressUI();
  }

  methodCards.forEach(c => c.addEventListener("click", () => setMethod(c.dataset.method)));
  setMethod(localStorage.getItem("openclaw-setup-method") || "hub");

  /* ---------- steps ---------- */
  const allSteps = $$(".step[data-step]");

  function activeStepEls() {
    if (activeOS === "mac") return $$(".step[data-step]", panels.mac);
    const activeMethod = $(".win-method.active");
    return activeMethod ? $$(".step[data-step]", activeMethod) : [];
  }

  function renderSteps() {
    allSteps.forEach(step =>
      step.classList.toggle("done", !!progress[step.dataset.step])
    );
  }

  allSteps.forEach(step => {
    const check = $(".step-check", step);
    check.addEventListener("click", () => {
      const id = step.dataset.step;
      progress[id] = !progress[id];
      if (!progress[id]) delete progress[id];
      saveProgress();
      renderSteps();
      updateProgressUI();
    });
  });

  /* ---------- progress UI ---------- */
  const ringFill = $("#ringFill");
  const ringPct = $("#ringPct");
  const progressDetail = $("#progressDetail");
  const progressLabel = $("#progressLabel");
  const navBar = $("#navProgressBar");
  const doneCard = $("#doneCard");
  const CIRC = 2 * Math.PI * 30; // r=30

  let celebrated = false;

  function updateProgressUI() {
    const steps = activeStepEls();
    const total = steps.length;
    const done = steps.filter(s => progress[s.dataset.step]).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    if (ringFill) ringFill.style.strokeDashoffset = CIRC * (1 - pct / 100);
    if (ringFill) ringFill.style.stroke = pct === 100 ? "var(--green)" : "var(--accent)";
    if (ringPct) ringPct.textContent = pct + "%";
    if (navBar) navBar.style.width = pct + "%";

    const osName = activeOS === "mac" ? "macOS" : "Windows";
    if (progressLabel) {
      progressLabel.textContent = pct === 100
        ? `${osName} setup complete! 🎉`
        : `Your ${osName} progress`;
    }
    if (progressDetail) {
      progressDetail.textContent = pct === 100
        ? "All steps done — scroll down for what's next."
        : `${done} of ${total} steps completed`;
    }

    if (doneCard) doneCard.classList.toggle("celebrate", pct === 100);

    if (pct === 100 && !celebrated) {
      celebrated = true;
      fireConfetti();
    }
    if (pct < 100) celebrated = false;
  }

  /* reset */
  $("#resetProgress")?.addEventListener("click", () => {
    progress = {};
    saveProgress();
    renderSteps();
    updateProgressUI();
    showToast("Progress reset");
  });

  /* ---------- copy to clipboard ---------- */
  function showToast(msg) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  $$("[data-copy]").forEach(block => {
    const btn = $(".copy-btn", block);
    if (!btn) return;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(block.dataset.copy);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = block.dataset.copy;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      const original = btn.textContent;
      btn.textContent = "✓ Copied";
      btn.classList.add("copied");
      showToast("Copied to clipboard ✓");
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove("copied");
      }, 1600);
    });
  });

  /* ---------- hero typewriter ---------- */
  const lines = [
    { cmd: "curl -fsSL https://openclaw.ai/install.sh | bash", out: "✓ Node 26 detected · installing OpenClaw…" },
    { cmd: "openclaw onboard --install-daemon", out: "✓ Model verified · Gateway configured · daemon installed" },
    { cmd: "openclaw dashboard", out: "✓ Gateway listening on :18789 · opening Control UI…" },
  ];
  const twEl = $("#typewriter");
  const outEl = $("#termOutput");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (twEl && !reduceMotion) {
    let li = 0;
    function typeLine() {
      const { cmd, out } = lines[li];
      let i = 0;
      outEl.textContent = "";
      (function tick() {
        twEl.textContent = cmd.slice(0, ++i);
        if (i < cmd.length) {
          setTimeout(tick, 26 + Math.random() * 40);
        } else {
          setTimeout(() => {
            outEl.textContent = out;
            setTimeout(() => {
              li = (li + 1) % lines.length;
              twEl.textContent = "";
              typeLine();
            }, 2600);
          }, 450);
        }
      })();
    }
    typeLine();
  } else if (twEl) {
    twEl.textContent = lines[0].cmd;
    outEl.textContent = lines[0].out;
  }

  /* ---------- scroll reveal ---------- */
  const revealTargets = $$(".prereq-card, .verify-card, .faq-item, .step, .cheat-group");
  revealTargets.forEach(el => el.classList.add("reveal"));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.08 });
  revealTargets.forEach(el => io.observe(el));

  /* ---------- confetti ---------- */
  function fireConfetti() {
    if (reduceMotion) return;
    const canvas = $("#confetti");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const colors = ["#ff6b4a", "#ffa94d", "#4ade80", "#7dd3fc", "#f472b6", "#fde047"];
    const parts = Array.from({ length: 160 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vy: 2.2 + Math.random() * 3.2,
      vx: -1.5 + Math.random() * 3,
      rot: Math.random() * Math.PI,
      vr: -0.12 + Math.random() * 0.24,
      color: colors[(Math.random() * colors.length) | 0],
    }));
    const start = performance.now();
    (function frame(now) {
      const t = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, 1 - t / 3800);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (t < 4000) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    })(start);
  }

  /* ---------- provider & channel tabs ---------- */
  function wirePillTabs(tabSel, panelAttr) {
    const pills = $$(tabSel);
    pills.forEach(pill => {
      pill.addEventListener("click", () => {
        const key = pill.dataset.provider || pill.dataset.channel;
        pills.forEach(p => p.classList.toggle("active", p === pill));
        $$(`[${panelAttr}]`).forEach(panel =>
          panel.classList.toggle("active", panel.getAttribute(panelAttr) === key)
        );
      });
    });
  }
  wirePillTabs(".provider-tab", "data-provider-panel");
  wirePillTabs(".channel-tab", "data-channel-panel");

  /* ---------- cheat sheet filter ---------- */
  const cheatSearch = $("#cheatSearch");
  const cheatGroups = $$(".cheat-group");
  const cheatEmpty = $("#cheatEmpty");
  const cheatCount = $("#cheatCount");
  const totalItems = $$(".cheat-item").length;

  function filterCheatSheet() {
    const q = (cheatSearch.value || "").trim().toLowerCase();
    let visible = 0;
    cheatGroups.forEach(group => {
      const groupName = (group.dataset.group || "").toLowerCase();
      let groupVisible = 0;
      $$(".cheat-item", group).forEach(item => {
        const text = item.textContent.toLowerCase();
        const show = !q || text.includes(q) || groupName.includes(q);
        item.classList.toggle("hidden", !show);
        if (show) groupVisible++;
      });
      group.classList.toggle("hidden", groupVisible === 0);
      visible += groupVisible;
    });
    cheatEmpty.hidden = visible > 0;
    cheatCount.textContent = q ? `${visible}/${totalItems}` : "";
  }

  if (cheatSearch) {
    cheatSearch.addEventListener("input", filterCheatSheet);
    document.addEventListener("keydown", e => {
      if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault();
        cheatSearch.scrollIntoView({ behavior: "smooth", block: "center" });
        cheatSearch.focus({ preventScroll: true });
      }
      if (e.key === "Escape" && document.activeElement === cheatSearch) {
        cheatSearch.value = "";
        filterCheatSheet();
        cheatSearch.blur();
      }
    });
  }

  /* ---------- init ---------- */
  setOS(activeOS);
  renderSteps();
  updateProgressUI();
  // slider needs a layout pass after fonts load
  window.addEventListener("load", positionSlider);
})();
