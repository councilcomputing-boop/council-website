/* ============================================================
   GIMMICKS (Daylight theme). Fun extras for the homepage.
   Don't like one? Switch it to false below. Nothing else breaks.
   ============================================================ */
const GIMMICKS = {
  founderParticles: true, // founder cards: particles form your initials, then scatter into an icon on hover
  founderFlip: true,      // founder cards flip over, type their bios and fill their stat bars
  tilt: true,             // product, founder, service and step cards tilt toward the mouse
  cursorGlow: true,       // a soft blue light follows the mouse around the page
  magnetic: true,         // buttons lean toward the mouse
  confetti: true,         // confetti burst when someone clicks a main button or sends the form
  clickSparks: true,      // clicking empty space makes a tiny particle burst
  scrollProgress: true,   // thin colored bar at the top that fills as you scroll
  scramble: true,         // section headings decode like a hacker movie when they appear
  reveal: true,           // cards slide up into place as you scroll
  nightShift: true,       // dark mode button in the header (remembers your choice)
  tabTitle: true,         // the browser tab title begs you to come back when you switch tabs
  konami: true,           // up up down down left right left right B A = fireworks
  consoleArt: true,       // a hidden message for developers in the browser console
  okcClock: true,         // footer shows the current time in Oklahoma
  paletteExtras: true,    // adds fun actions to the Ctrl K menu (night shift, confetti, fireworks)
};

(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none)").matches;
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue("--" + n).trim();
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cc_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("cc_" + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  function toast(text) {
    const t = document.getElementById("toast"); if (!t) return;
    t.textContent = text; t.classList.remove("off");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("off"), 2400);
  }
  const brand = () => [cssVar("coral"), cssVar("sky"), cssVar("gold"), cssVar("mint"), cssVar("violet")];

  /* ── shared effects canvas: confetti, sparks, fireworks ── */
  let fx = null, fxCtx = null, bits = [], fxRunning = false;
  function fxCanvas() {
    if (fx) return;
    fx = document.createElement("canvas"); fx.className = "gm-fx"; document.body.appendChild(fx);
    fxCtx = fx.getContext("2d");
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * d; fx.height = innerHeight * d; fxCtx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener("resize", size);
  }
  function fxLoop() {
    if (fxRunning) return; fxRunning = true;
    (function frame() {
      fxCtx.clearRect(0, 0, innerWidth, innerHeight);
      bits = bits.filter(b => b.life > 0);
      for (const b of bits) {
        b.vy += b.g; b.vx *= b.drag; b.vy *= b.drag; b.x += b.vx; b.y += b.vy; b.life--; b.rot += b.vr;
        fxCtx.globalAlpha = Math.min(1, b.life / 30); fxCtx.fillStyle = b.c;
        if (b.kind === "conf") { fxCtx.save(); fxCtx.translate(b.x, b.y); fxCtx.rotate(b.rot); fxCtx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); fxCtx.restore(); }
        else fxCtx.fillRect(b.x, b.y, b.s, b.s);
      }
      fxCtx.globalAlpha = 1;
      if (bits.length) requestAnimationFrame(frame); else { fxRunning = false; fxCtx.clearRect(0, 0, innerWidth, innerHeight); }
    })();
  }
  function burst(x, y, n, kind) {
    if (reduce) return;
    fxCanvas();
    const cols = brand();
    for (let i = 0; i < n; i++) {
      const a = kind === "conf" ? -Math.PI / 2 + (Math.random() - .5) * 2.2 : Math.random() * Math.PI * 2;
      const sp = kind === "conf" ? 6 + Math.random() * 9 : kind === "firework" ? 2 + Math.random() * 4.5 : 1.5 + Math.random() * 3;
      bits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: kind === "conf" ? .28 : kind === "firework" ? .06 : .05,
        drag: kind === "conf" ? .985 : .96, life: kind === "conf" ? 110 + Math.random() * 40 : kind === "firework" ? 70 + Math.random() * 30 : 34,
        s: kind === "conf" ? 9 + Math.random() * 5 : kind === "firework" ? 2.6 : 2.2, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .3, kind });
    }
    fxLoop();
  }
  function confettiRain() { for (let i = 0; i < 6; i++) setTimeout(() => burst(innerWidth * (.15 + Math.random() * .7), innerHeight + 10, 40, "conf"), i * 160); }
  function fireworks() { for (let i = 0; i < 9; i++) setTimeout(() => burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.15 + Math.random() * .4), 70, "firework"), i * 330); }

  /* ── nightShift ── */
  // showcase.js (terminal, HAL, palettes) reuses these effects
  window.CC_FX = { burst, confettiRain, fireworks, toast, isDark: () => document.documentElement.getAttribute("data-theme") === "dark", setDark: d => setTheme(d, true) };
  function setTheme(dark, announce) {
    document.documentElement.toggleAttribute("data-theme", false);
    if (dark) document.documentElement.setAttribute("data-theme", "dark");
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = dark ? "#0B0E14" : "#F4F6FA";
    const b = document.querySelector(".gm-theme"); if (b) { b.innerHTML = dark ? SUN : MOON; b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode"); }
    store.set("dark", dark);
    dispatchEvent(new Event("cc-theme"));
    if (announce) toast(dark ? "Night shift on. Easy on the eyes." : "Daylight mode on.");
  }
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8L6 18M18 6l1.8-1.8"/></svg>';
  const toggleTheme = () => setTheme(document.documentElement.getAttribute("data-theme") !== "dark", true);
  if (GIMMICKS.nightShift) {
    const nav = document.querySelector(".nav");
    if (nav) {
      const b = document.createElement("button"); b.type = "button"; b.className = "gm-theme"; b.title = "Night shift";
      b.addEventListener("click", toggleTheme); nav.appendChild(b);
    }
    setTheme(store.get("dark", false), false);
  }

  /* ── founderParticles ── */
  if (GIMMICKS.founderParticles && !reduce) {
    $$(".fcard").forEach(card => {
      const art = card.querySelector(".fc-art"), cv = art && art.querySelector("canvas");
      if (!cv) return;
      const g = cv.getContext("2d"), key = card.dataset.founder, initials = card.dataset.initials || "?";
      let W = 0, H = 0, P = [], targets = [], shape = 0, mx = -1e4, my = -1e4, visible = false, running = false;
      const drawAlt = (o, w, h) => {
        if (key === "cooper") { // a chart line shooting up and to the right
          o.lineWidth = Math.max(10, w * .028); o.lineCap = "round"; o.lineJoin = "round";
          o.beginPath(); o.moveTo(w * .22, h * .74); o.lineTo(w * .4, h * .55); o.lineTo(w * .52, h * .64); o.lineTo(w * .74, h * .3); o.stroke();
          o.beginPath(); o.moveTo(w * .6, h * .28); o.lineTo(w * .76, h * .27); o.lineTo(w * .76, h * .44); o.stroke();
        } else { o.textAlign = "center"; o.textBaseline = "middle"; o.font = "800 " + Math.round(h * .58) + "px " + cssVar("display"); o.fillText("</>", w / 2, h * .53); }
      };
      const drawInitials = (o, w, h) => { o.textAlign = "center"; o.textBaseline = "middle"; o.font = "800 " + Math.round(h * .62) + "px " + cssVar("display"); o.fillText(initials, w / 2, h * .54); };
      function sample(draw) {
        const off = document.createElement("canvas"); off.width = W; off.height = H;
        const o = off.getContext("2d"); o.fillStyle = "#fff"; o.strokeStyle = "#fff"; draw(o, W, H);
        const d = o.getImageData(0, 0, W, H).data, pts = [], step = 3;
        for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
        for (let i = pts.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
        return pts.length ? pts : [[W / 2, H / 2]];
      }
      let colors = [];
      const setColors = () => { colors = [getComputedStyle(card).getPropertyValue("--fc").trim(), cssVar("text"), cssVar("gold")]; };
      function setShape(i, kick) {
        shape = i; const pts = targets[i];
        P.forEach((p, k) => { const t = pts[k % pts.length]; p.tx = t[0]; p.ty = t[1]; if (kick) { p.vx += (Math.random() - .5) * 16; p.vy += (Math.random() - .5) * 16; } });
      }
      function resize() {
        const r = art.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
        W = Math.max(120, Math.round(r.width)); H = Math.max(120, Math.round(r.height));
        cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
        targets = [sample(drawInitials), sample(drawAlt)];
        const N = Math.min(1100, Math.max(500, Math.round(W * H / 90)));
        while (P.length < N) P.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, tx: 0, ty: 0, c: Math.random() < .62 ? 0 : Math.random() < .7 ? 1 : 2 });
        P.length = N; setShape(shape, false);
      }
      function frame(now) {
        if (!visible) { running = false; return; }
        const R2 = 65 * 65, t = now * .001;
        for (let i = 0; i < P.length; i++) {
          const p = P[i];
          p.vx += (p.tx - p.x) * .05; p.vy += (p.ty - p.y) * .05;
          const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > .01) { const d = Math.sqrt(d2), f = (1 - d / 65) * 5; p.vx += dx / d * f; p.vy += dy / d * f; }
          p.vx += Math.sin(t * 1.3 + i) * .03; p.vy += Math.cos(t * 1.1 + i * .7) * .03;
          p.vx *= .84; p.vy *= .84; p.x += p.vx; p.y += p.vy;
        }
        g.clearRect(0, 0, W, H);
        for (let c = 0; c < 3; c++) { g.fillStyle = colors[c]; g.globalAlpha = c === 1 ? .7 : 1; for (const p of P) if (p.c === c) g.fillRect(p.x, p.y, 2, 2); }
        g.globalAlpha = 1;
        requestAnimationFrame(frame);
      }
      const start = () => { if (!running && visible) { running = true; requestAnimationFrame(frame); } };
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
        setColors(); resize(); art.classList.add("live");
        new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }).observe(art);
        if ("ResizeObserver" in window) { let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(resize, 150); }).observe(art); }
      });
      addEventListener("cc-theme", setColors);
      art.addEventListener("pointermove", e => { const r = art.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
      art.addEventListener("pointerenter", () => { if (!touch) setShape(1, true); });
      art.addEventListener("pointerleave", () => { mx = my = -1e4; if (!touch) setShape(0, true); });
      if (touch) setInterval(() => { if (visible) setShape(shape ? 0 : 1, true); }, 3500);
      const hint = art.querySelector(".fc-hint"); if (hint && touch) hint.textContent = "watch it change";
    });
  }

  /* ── founderFlip: flip, typed bios, filling stat bars ── */
  if (GIMMICKS.founderFlip) {
    $$(".fcard").forEach(card => {
      const flip = () => card.classList.toggle("flipped");
      card.addEventListener("click", e => {
        if (e.target.closest(".fc-flip")) { flip(); return; }
        if (e.target.closest("a, button")) return;
        flip();
      });
      card.style.cursor = "pointer";
      const bio = card.querySelector(".fc-bio");
      if (!bio || reduce) return;
      const full = bio.textContent; bio.textContent = ""; card.classList.add("cold");
      new IntersectionObserver((es, o) => {
        if (!es[0].isIntersecting) return; o.disconnect();
        card.classList.remove("cold"); bio.classList.add("gm-typing");
        let k = 0; const t = setInterval(() => { bio.textContent = full.slice(0, ++k); if (k >= full.length) { clearInterval(t); bio.classList.remove("gm-typing"); } }, 20);
      }, { threshold: .4 }).observe(card);
    });
  } else {
    $$(".fc-flip").forEach(b => b.remove());
    $$(".fc-back").forEach(b => b.remove());
  }

  /* ── tilt ── */
  if (GIMMICKS.tilt && !touch && !reduce) {
    $$(".tile, .fcard, .svc, .step, .way").forEach(el => {
      el.classList.add("gm-tilt");
      const max = el.classList.contains("fcard") ? 14 : 4;
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(1000px) rotateX(${(.5 - y) * max}deg) rotateY(${(x - .5) * max * 1.2}deg) translateY(-3px)`;
        el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%");
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ── cursorGlow ── */
  if (GIMMICKS.cursorGlow && !touch && !reduce) {
    const glow = document.createElement("div"); glow.className = "gm-glow"; document.body.appendChild(glow);
    let gx = 0, gy = 0, tx = 0, ty = 0, on = false;
    addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; if (!on) { on = true; glow.classList.add("on"); gx = tx; gy = ty; requestAnimationFrame(move); } });
    document.addEventListener("pointerleave", () => { on = false; glow.classList.remove("on"); });
    function move() { gx += (tx - gx) * .12; gy += (ty - gy) * .12; glow.style.transform = `translate(${gx}px, ${gy}px)`; if (on) requestAnimationFrame(move); }
  }

  /* ── magnetic buttons ── */
  if (GIMMICKS.magnetic && !touch && !reduce) {
    $$(".btn, .cmd-btn").forEach(b => {
      b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .3}px`; });
      b.addEventListener("pointerleave", () => { b.style.translate = ""; });
    });
  }

  /* ── confetti ── */
  if (GIMMICKS.confetti) {
    document.addEventListener("click", e => {
      const b = e.target.closest(".btn:not(.ghost)");
      if (b && !b.closest("form")) burst(e.clientX, e.clientY, 60, "conf");
    });
    const form = document.getElementById("quote-form");
    if (form) form.addEventListener("submit", e => {
      if (e.defaultPrevented) return; // the form's own check found a problem
      const r = form.querySelector('button[type="submit"]').getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, 90, "conf");
    });
  }

  /* ── clickSparks ── */
  if (GIMMICKS.clickSparks) {
    document.addEventListener("click", e => {
      if (e.target.closest("a, button, input, textarea, label, .canvas-box, .fc-art, .pal-back, .fcard, .swarm, .term, .hal-panel, .sc-pop")) return;
      burst(e.clientX, e.clientY, 14, "spark");
    });
  }

  /* ── scrollProgress ── */
  if (GIMMICKS.scrollProgress) {
    const bar = document.createElement("div"); bar.className = "gm-progress"; document.body.appendChild(bar);
    const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* ── scramble headings ── */
  if (GIMMICKS.scramble && !reduce) {
    const CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ<>/{}=#*01";
    $$(".sec-head h2").forEach(h => {
      if (h.children.length) return;
      const final = h.textContent;
      new IntersectionObserver((es, o) => {
        if (!es[0].isIntersecting) return; o.disconnect();
        const start = performance.now(), dur = 700;
        (function step(now) {
          const p = Math.min(1, (now - start) / dur), keep = Math.floor(final.length * p);
          h.textContent = final.slice(0, keep) + final.slice(keep).replace(/[^\s]/g, () => CH[Math.random() * CH.length | 0]);
          if (p < 1) requestAnimationFrame(step); else h.textContent = final;
        })(start);
      }, { threshold: .6 }).observe(h);
    });
  }

  /* ── reveal ── */
  if (GIMMICKS.reveal && !reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("gm-in"); io.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    $$(".tile, .step, .svc, .fcard, .editor, .preview, .quote, .way, .term").forEach((el, i) => {
      el.classList.add("gm-rv"); el.style.transitionDelay = (i % 3) * 90 + "ms"; io.observe(el);
      el.addEventListener("transitionend", () => { el.style.transitionDelay = ""; }, { once: true });
    });
  }

  /* ── tabTitle ── */
  if (GIMMICKS.tabTitle) {
    const original = document.title;
    document.addEventListener("visibilitychange", () => { document.title = document.hidden ? "Come back! We're mid-build..." : original; });
  }

  /* ── konami ── */
  if (GIMMICKS.konami) {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let pos = 0;
    document.addEventListener("keydown", e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0);
      if (pos === code.length) { pos = 0; fireworks(); toast("Cheat code accepted. Free high-five from Hayes."); }
    });
  }

  /* ── consoleArt ── */
  if (GIMMICKS.consoleArt) {
    console.log("%cCouncil Computing", "font: 800 28px 'Bricolage Grotesque', sans-serif; color: #2B54FF;");
    console.log("%cPoking around the code? We like you already.\nNeed something built? councilcomputing@gmail.com", "font: 14px monospace; color: #556070;");
  }

  /* ── okcClock ── */
  if (GIMMICKS.okcClock) {
    const foot = document.querySelector("footer.site .wrap");
    if (foot) {
      const span = document.createElement("span"); span.className = "gm-clock"; foot.appendChild(span);
      const tick = () => {
        const now = new Date();
        const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" });
        const hour = +now.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Chicago" });
        const mood = hour >= 23 || hour < 6 ? "We're probably asleep. Probably." : hour < 9 ? "Coffee's on." : hour < 17 ? "We're building something." : "Still shipping.";
        span.innerHTML = "It's <b>" + time + "</b> in Oklahoma. " + mood;
      };
      tick(); setInterval(tick, 30000);
    }
  }

  /* ── paletteExtras: fun actions in the Ctrl K menu ── */
  if (GIMMICKS.paletteExtras && window.CC_CMDS) {
    const extra = [
      GIMMICKS.nightShift && { t: "Toggle night shift", k: "Fun", go: toggleTheme },
      { t: "Make it rain confetti", k: "Fun", go: () => setTimeout(confettiRain, 250) },
      { t: "Fireworks", k: "Fun", go: () => setTimeout(fireworks, 250) },
      GIMMICKS.founderFlip && { t: "Flip the founder cards", h: "#team", k: "Fun", go: () => setTimeout(() => $$(".fcard").forEach((c, i) => setTimeout(() => c.classList.toggle("flipped"), i * 250)), 700) },
    ].filter(Boolean);
    window.CC_CMDS.push(...extra);
  }
})();
