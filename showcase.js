/* ============================================================
   SHOWCASE: color palettes, the cursor swarm, and HAL the
   chat assistant. Loads after gimmicks.js.
   ============================================================ */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none)").matches;
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const cssVar = n => getComputedStyle(root).getPropertyValue("--" + n).trim();
  const FX = () => window.CC_FX || {};
  const toast = t => (FX().toast ? FX().toast(t) : null);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cc_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("cc_" + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const goTo = sel => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); };
  const openQuote = () => { goTo("#quote"); setTimeout(() => { const n = $("q-name"); if (n) n.focus({ preventScroll: true }); }, reduce ? 0 : 650); };

  /* ─────────────── Color palettes ─────────────── */
  const PALETTES = [
    { id: "daylight", name: "Daylight", note: "the classic", sw: ["#2B54FF", "#FF5A1F", "#E0A100"] },
    { id: "grape", name: "Grape Soda", note: "purple and pink", sw: ["#7A3CFF", "#FF3D9A", "#F5A300"] },
    { id: "lagoon", name: "Lagoon", note: "teal and blue", sw: ["#0B8F8A", "#2B6BFF", "#E6A700"] },
    { id: "sunset", name: "Sunset", note: "warm and loud", sw: ["#E8431D", "#8A2BE2", "#F5A300"] },
    { id: "terminal", name: "Terminal", note: "green on black", sw: ["#2BE07F", "#00D1FF", "#050B08"] },
  ];
  let palBtn = null, palPop = null;
  function setPalette(id, announce) {
    const p = PALETTES.find(x => x.id === id) || PALETTES[0];
    root.classList.add("sc-fade");
    if (p.id === "daylight") root.removeAttribute("data-palette"); else root.setAttribute("data-palette", p.id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = p.id === "terminal" ? "#050B08" : FX().isDark && FX().isDark() ? "#0B0E14" : "#F4F6FA";
    store.set("palette", p.id);
    if (palPop) palPop.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === p.id)));
    dispatchEvent(new Event("cc-theme"));
    setTimeout(() => root.classList.remove("sc-fade"), 650);
    if (announce) toast(p.name + " colors on.");
    return p;
  }
  (function paletteButton() {
    const nav = document.querySelector(".nav");
    if (!nav) return;
    const wrap = document.createElement("span"); wrap.className = "nav-tools";
    palBtn = document.createElement("button");
    palBtn.type = "button"; palBtn.className = "sc-pal-btn"; palBtn.title = "Change colors";
    palBtn.setAttribute("aria-label", "Change colors"); palBtn.setAttribute("aria-expanded", "false"); palBtn.setAttribute("aria-controls", "sc-pop");
    palBtn.innerHTML = "<i></i>";
    palPop = document.createElement("div"); palPop.className = "sc-pop"; palPop.id = "sc-pop"; palPop.hidden = true;
    palPop.innerHTML = PALETTES.map(p => '<button type="button" data-id="' + p.id + '" aria-pressed="false"><span class="sw">' + p.sw.map(c => '<b style="background:' + c + '"></b>').join("") + "</span>" + p.name + "<small>" + p.note + "</small></button>").join("");
    wrap.append(palBtn, palPop);
    const theme = nav.querySelector(".gm-theme");
    nav.insertBefore(wrap, theme || null);
    const close = () => { palPop.hidden = true; palBtn.setAttribute("aria-expanded", "false"); };
    palBtn.addEventListener("click", e => { e.stopPropagation(); palPop.hidden = !palPop.hidden; palBtn.setAttribute("aria-expanded", String(!palPop.hidden)); if (!palPop.hidden) palPop.querySelector('[aria-pressed="true"]')?.focus(); });
    palPop.addEventListener("click", e => { const b = e.target.closest("button[data-id]"); if (b) { setPalette(b.dataset.id, true); close(); palBtn.focus(); } });
    document.addEventListener("click", e => { if (!palPop.hidden && !wrap.contains(e.target)) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !palPop.hidden) { close(); palBtn.focus(); } });
  })();
  setPalette(store.get("palette", "daylight"), false);

  /* ─────────────── Cursor swarm ─────────────── */
  // A few hundred cursors drag the pieces of a website into place, then spell the name.
  // After that they hang around: they follow your mouse, and come running when you click.
  const swarm = (function () {
    const band = $("swarm-band"), cv = $("swarm");
    if (!band || !cv) return null;
    const g = cv.getContext("2d");
    const countEl = $("swarm-count");
    const ARROW = new Path2D("M0 0 L0 17 L4.6 13 L7.7 20 L10.4 18.8 L7.4 12.2 L13 12.2 Z");
    let W = 0, H = 0, dpr = 1, N = 200;
    let cursors = [], blocks = [], frame = null, word = null, wordA = 0, frameA = 0, late = null;
    let t0 = 0, phase = "build", clicks = 0, ripples = [], bubbles = [];
    let mouse = { x: -1e4, y: -1e4, on: false };
    let visible = true, running = false, sprites = [], col = {};

    function readColors() {
      const dark = (FX().isDark && FX().isDark()) || root.getAttribute("data-palette") === "terminal";
      col = { text: cssVar("text"), muted: cssVar("muted"), panel: cssVar("panel"), line: cssVar("line-2"), bg: cssVar("bg"),
        coral: cssVar("coral"), sky: cssVar("sky"), gold: cssVar("gold"), violet: cssVar("violet"), mint: cssVar("mint"), dark };
      const base = dark ? ["#FFFFFF", "#0B0E14"] : ["#0E1116", "#FFFFFF"];
      const fills = [base[0], base[0], base[0], col.coral, col.sky, col.gold, col.violet];
      sprites = fills.map(f => {
        const k = dpr * 1.25, c = document.createElement("canvas");
        c.width = Math.ceil(18 * k); c.height = Math.ceil(24 * k);
        const o = c.getContext("2d"); o.scale(k, k); o.translate(2, 2);
        o.lineJoin = "round"; o.lineWidth = 1.7; o.strokeStyle = f === base[0] ? base[1] : "#FFFFFF"; o.stroke(ARROW);
        o.fillStyle = f; o.fill(ARROW);
        return c;
      });
    }

    function layout() {
      const fw = Math.min(W * .6, 620), fh = Math.min(H * .72, fw * .52);
      const fx = (W - fw) / 2, fy = (H - fh) / 2 - 8;
      frame = { x: fx, y: fy, w: fw, h: fh };
      const B = (x, y, w, h, kind) => ({ tx: fx + x * fw, ty: fy + y * fh, w: w * fw, h: h * fh, kind });
      return [B(0, 0, 1, .14, "nav"), B(.06, .24, .46, .11, "title"), B(.06, .4, .36, .06, "text"), B(.06, .51, .17, .11, "button"),
        B(.6, .22, .34, .4, "image"), B(.06, .7, .27, .24, "card"), B(.365, .7, .27, .24, "card"), B(.67, .7, .27, .24, "card")];
    }

    function wordTargets() {
      const off = document.createElement("canvas"); off.width = W; off.height = H;
      const o = off.getContext("2d"); o.fillStyle = "#fff"; o.textAlign = "center"; o.textBaseline = "middle";
      const font = s => "800 " + Math.round(s) + "px " + cssVar("display");
      let size = H * .36; o.font = font(size);
      let lines = ["COUNCIL COMPUTING"];
      if (o.measureText(lines[0]).width > W * .88) {
        lines = ["COUNCIL", "COMPUTING"]; size = H * .27; o.font = font(size);
        const m = o.measureText("COMPUTING").width; if (m > W * .86) size *= W * .86 / m;
      } else { const m = o.measureText(lines[0]).width; if (m > W * .8) size *= W * .8 / m; }
      o.font = font(size);
      const lh = size * .98, top = H / 2 - (lines.length - 1) * lh / 2 - 6;
      lines.forEach((l, i) => o.fillText(l, W / 2, top + i * lh));
      word = { lines, size, lh, top };
      const d = o.getImageData(0, 0, W, H).data;
      let pts = [];
      for (let st = 3; st < 14; st++) {
        pts = [];
        for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) if (d[(y * W + x) * 4 + 3] > 140) pts.push([x, y]);
        if (pts.length <= N * 1.1) break;
      }
      for (let i = pts.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
      return pts.slice(0, N - 1);
    }

    const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    const easeBack = t => { t = Math.min(1, Math.max(0, t)); const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

    function edgePoint() {
      const s = Math.random() * 4 | 0, r = Math.random();
      return s === 0 ? [-40, r * H] : s === 1 ? [W + 40, r * H] : s === 2 ? [r * W, -40] : [r * W, H + 40];
    }

    function reset() {
      const r = band.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      W = Math.max(280, Math.round(r.width)); H = Math.max(160, Math.round(r.height));
      cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      N = Math.round(Math.min(320, Math.max(110, W * H / 700)));
      readColors();
      const defs = layout();
      const crewSize = Math.max(5, Math.round(N * .045));
      blocks = defs.map((b, i) => {
        const side = i % 2 ? 1 : -1;
        const sx = b.tx + side * (W * .5 + b.w) * (Math.random() * .4 + .8), sy = b.ty + (Math.random() - .5) * H * .9;
        return { ...b, sx, sy, x: sx, y: sy, at: .35 + i * .26, dur: 1, a: 1, landed: false };
      });
      cursors = [];
      for (let i = 0; i < N - 1; i++) {
        const [x, y] = edgePoint();
        cursors.push({ x, y, vx: 0, vy: 0, tx: x, ty: y, c: Math.random() < .72 ? (Math.random() * 3 | 0) : 3 + (Math.random() * 4 | 0),
          s: .78 + Math.random() * .3, mode: "free", block: -1, ox: 0, oy: 0, delay: 0, wake: Math.random() * 2.6, press: 0, next: 0,
          ang: Math.random() * Math.PI * 2, rad: 22 + Math.random() * 46 });
      }
      // Crews: each block gets a team that drags it in
      let k = 0;
      blocks.forEach((b, bi) => {
        for (let j = 0; j < crewSize && k < cursors.length; j++, k++) {
          const c = cursors[k];
          c.mode = "crew"; c.block = bi;
          c.ox = j < crewSize * .6 ? (j / (crewSize * .6)) * b.w : Math.random() * b.w;
          c.oy = j < crewSize * .6 ? 2 + Math.random() * 3 : Math.random() * b.h;
          c.x = b.x + c.ox; c.y = b.y + c.oy;
        }
      });
      // The rest drift in to watch, around the edges of the page frame
      cursors.forEach(c => {
        if (c.mode !== "free") return;
        const a = Math.random() * Math.PI * 2, rx = frame.w * .62 + Math.random() * W * .12, ry = frame.h * .62 + Math.random() * H * .14;
        c.tx = W / 2 + Math.cos(a) * rx; c.ty = H / 2 + Math.sin(a) * ry;
      });
      late = { x: -60, y: H * .3, vx: 0, vy: 0, tx: 0, ty: 0, c: 4, s: 1, mode: "waiting", press: 0 };
      wordA = 0; frameA = 0; clicks = 0; ripples = []; bubbles = []; phase = "build"; word = null;
      t0 = performance.now();
      countEl.textContent = N + " cursors on the job";
    }

    function rr(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
    function drawBlock(b) {
      if (b.a <= 0) return;
      g.save(); g.globalAlpha = b.a;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, sc = b.sc ?? 1;
      g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
      const { x, y, w, h } = b;
      if (b.kind === "nav") {
        rr(x, y, w, h, [8, 8, 0, 0]); g.fillStyle = col.panel; g.fill(); g.strokeStyle = col.line; g.lineWidth = 1; g.stroke();
        [col.coral, col.gold, col.mint].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + 12 + i * 11, y + h / 2, 3.5, 0, 7); g.fill(); });
        g.fillStyle = col.muted; for (let i = 0; i < 3; i++) { rr(x + w - 30 - i * 34, y + h / 2 - 2, 24, 4, 2); g.fill(); }
      } else if (b.kind === "title") { rr(x, y, w, h, 6); g.fillStyle = col.text; g.globalAlpha *= .85; g.fill(); }
      else if (b.kind === "text") { rr(x, y, w, h, 4); g.fillStyle = col.muted; g.globalAlpha *= .55; g.fill(); }
      else if (b.kind === "button") { rr(x, y, w, h, 7); g.fillStyle = col.coral; g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; rr(x + w * .22, y + h / 2 - 2, w * .56, 4, 2); g.fill(); }
      else if (b.kind === "image") {
        const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, col.coral); gr.addColorStop(1, col.violet);
        rr(x, y, w, h, 10); g.fillStyle = gr; g.fill();
        g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(x + w * .72, y + h * .3, Math.min(w, h) * .1, 0, 7); g.fill();
        g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(x + w * .08, y + h * .9); g.lineTo(x + w * .4, y + h * .45); g.lineTo(x + w * .62, y + h * .9); g.fill();
      } else if (b.kind === "card") {
        rr(x, y, w, h, 8); g.fillStyle = col.panel; g.fill(); g.strokeStyle = col.line; g.lineWidth = 1; g.stroke();
        g.fillStyle = col.gold; rr(x + 8, y + 8, w * .3, 4, 2); g.fill();
        g.fillStyle = col.muted; g.globalAlpha *= .5; rr(x + 8, y + h * .45, w - 16, 4, 2); g.fill(); rr(x + 8, y + h * .65, w * .6, 4, 2); g.fill();
      }
      g.restore();
    }
    function drawCursor(c) {
      const sp = sprites[c.c] || sprites[0], s = c.s * (1 - c.press * .25);
      g.drawImage(sp, c.x - 2 * s, c.y - 2 * s, 18 * s, 24 * s);
    }
    function drawWord() {
      if (!word || wordA <= 0) return;
      g.save(); g.globalAlpha = wordA; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "800 " + Math.round(word.size) + "px " + cssVar("display");
      const gr = g.createLinearGradient(W * .15, 0, W * .85, 0);
      gr.addColorStop(0, col.coral); gr.addColorStop(.55, col.violet); gr.addColorStop(1, col.sky);
      g.fillStyle = gr;
      word.lines.forEach((l, i) => g.fillText(l, W / 2, word.top + i * word.lh));
      g.restore();
    }
    function bubble(x, y, text) {
      g.save(); g.font = "500 12px " + cssVar("mono");
      const w = g.measureText(text).width + 16, bx = Math.min(W - w - 6, Math.max(6, x + 10)), by = Math.max(6, y - 32);
      rr(bx, by, w, 22, 8); g.fillStyle = col.text; g.fill();
      g.fillStyle = col.bg; g.textBaseline = "middle"; g.fillText(text, bx + 8, by + 11);
      g.restore();
    }

    function startText() {
      phase = "text";
      const pts = wordTargets();
      const lateTarget = pts.pop() || [W / 2, H / 2];
      const team = cursors.slice().sort((a, b) => a.x - b.x);
      pts.sort((a, b) => a[0] - b[0]);
      team.forEach((c, i) => {
        if (i < pts.length) { c.tx = pts[i][0]; c.ty = pts[i][1]; c.mode = "text"; c.delay = (pts[i][0] / W) * .7; }
        else { c.mode = "wander"; c.next = 0; }
        c.s = .62 + Math.random() * .12;
      });
      late.tx = lateTarget[0]; late.ty = lateTarget[1]; late.s = .7;
    }

    function step(now) {
      if (!visible) { running = false; return; }
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, W, H);

      // Phase timeline
      const T2 = .35 + (blocks.length - 1) * .26 + 1.5, T3 = T2 + 3.4, T4 = T3 + 1.3;
      if (phase === "build" && t > T2) startText();
      if (phase === "text" && t > T3) { phase = "click"; cursors.forEach(c => { c.press = 1; }); for (let i = 0; i < 14; i++) { const c = cursors[Math.random() * cursors.length | 0]; ripples.push({ x: c.x, y: c.y, r: 2, a: .6 }); } }
      if (phase === "click" && t > T4) { phase = "idle"; cursors.forEach(c => { c.mode = "wander"; c.next = 0; c.s = .72 + Math.random() * .3; }); late.mode = "wander"; countEl.textContent = N + " cursors on the job · click anywhere to put them to work"; }

      // Browser frame and blocks
      frameA = phase === "build" ? Math.min(1, t / .4) : Math.max(0, frameA - .03);
      if (frameA > 0) {
        g.save(); g.globalAlpha = frameA * .9; rr(frame.x, frame.y, frame.w, frame.h, 10);
        g.fillStyle = col.panel; g.globalAlpha *= .55; g.fill(); g.globalAlpha = frameA; g.setLineDash([5, 5]); g.strokeStyle = col.line; g.lineWidth = 1.2; g.stroke(); g.restore();
      }
      blocks.forEach(b => {
        const p = (t - b.at) / b.dur;
        if (phase === "build") { const e = easeBack(p); b.x = b.sx + (b.tx - b.sx) * e; b.y = b.sy + (b.ty - b.sy) * e; if (p >= 1 && !b.landed) { b.landed = true; ripples.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, r: 6, a: .35 }); } }
        else { b.a = Math.max(0, b.a - .045); b.sc = .7 + .3 * b.a; }
        drawBlock(b);
      });

      // The finished wordmark fades in under the cursors
      if (phase === "click" || phase === "idle") wordA = Math.min(1, wordA + .05);
      drawWord();

      // Cursors
      const R = 150, R2 = R * R;
      for (const c of cursors) {
        if (c.mode === "crew") {
          const b = blocks[c.block];
          if (t < b.at + b.dur + .15) { c.x = b.x + c.ox + Math.sin(t * 9 + c.ox) * 1.2; c.y = b.y + c.oy + Math.cos(t * 8 + c.oy) * 1.2; c.vx = c.vy = 0; continue; }
          // Job done: step back and admire the work
          c.mode = "free"; c.wake = 0; c.tx = c.x + (Math.random() - .5) * 60; c.ty = c.y + (Math.random() - .5) * 40;
        }
        let k = .02, damp = .88;
        if (c.mode === "free") { if (t < c.wake) continue; k = .025; damp = .86; }
        else if (c.mode === "text") { if (t < T2 + c.delay) continue; k = .07; damp = .76; }
        else if (c.mode === "wander") {
          if (now > c.next) { c.tx = 20 + Math.random() * (W - 40); c.ty = 16 + Math.random() * (H - 50); c.next = now + 2500 + Math.random() * 4000; }
          k = .006; damp = .93;
          if (mouse.on) {
            const dx = mouse.x - c.x, dy = mouse.y - c.y, d2 = dx * dx + dy * dy;
            // Close to the mouse? Follow it like ducklings.
            if (d2 < R2) { c.tx = mouse.x + Math.cos(c.ang + t * .8) * c.rad; c.ty = mouse.y + Math.sin(c.ang + t * .8) * c.rad; k = .03; damp = .84; c.next = now + 1200; }
          }
        } else if (c.mode === "rush") { k = .05; damp = .8; if (Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) < 8 && now > c.next) { c.press = 1; c.mode = "wander"; c.next = now + 800; } }
        c.vx = (c.vx + (c.tx - c.x) * k) * damp; c.vy = (c.vy + (c.ty - c.y) * k) * damp;
        c.x += c.vx; c.y += c.vy;
      }
      // The one who showed up late
      if (phase !== "build") {
        if (late.mode === "waiting" && t > T2 + 1.7) { late.mode = "running"; late.startT = t; }
        if (late.mode === "running") {
          const p = (t - late.startT) / 1.5, e = ease(p);
          late.x = -40 + (late.tx + 40) * e; late.y = H * .3 + (late.ty - H * .3) * e + Math.sin(p * 18) * 14 * (1 - e);
          if (p >= 1) { late.mode = "arrived"; late.arrivedT = t; }
        }
        if (late.mode === "wander") {
          if (now > (late.next || 0)) { late.tx = 20 + Math.random() * (W - 40); late.ty = 16 + Math.random() * (H - 50); late.next = now + 3000 + Math.random() * 3000; }
          late.vx = (late.vx + (late.tx - late.x) * .006) * .93; late.vy = (late.vy + (late.ty - late.y) * .006) * .93; late.x += late.vx; late.y += late.vy;
        }
      }
      for (const c of cursors) { if (c.press > 0) c.press = Math.max(0, c.press - .08); drawCursor(c); }
      if (late.mode !== "waiting") { if (late.press > 0) late.press = Math.max(0, late.press - .08); drawCursor(late); }
      if (late.mode === "running" || (late.mode === "arrived" && t - late.arrivedT < 1.4)) bubble(late.x, late.y, late.mode === "running" ? "wait for me!" : "sorry, wrong tab");

      // Click ripples
      ripples = ripples.filter(r => r.a > 0.02);
      for (const r of ripples) { r.r += 2.4; r.a *= .93; g.beginPath(); g.arc(r.x, r.y, r.r, 0, 7); g.strokeStyle = col.coral; g.globalAlpha = r.a; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }

      requestAnimationFrame(step);
    }

    function drawStill() {
      // Reduced motion: the finished picture, no movement
      reset(); wordTargets(); wordA = 1; g.clearRect(0, 0, W, H); drawWord();
      cursors.slice(0, 28).forEach((c, i) => { c.x = 30 + (i * 97) % (W - 60); c.y = 20 + ((i * 53) % (H - 50)); drawCursor(c); });
      countEl.textContent = N + " cursors on the job";
    }

    let ready = false;
    function start() { if (ready && !running && visible) { running = true; requestAnimationFrame(step); } }
    function replay() { if (reduce) { drawStill(); return; } reset(); start(); }

    // Click anywhere: the nearest cursors rush over and click it
    cv.addEventListener("pointerdown", e => {
      if (reduce || phase !== "idle") return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const near = cursors.slice().sort((a, b) => ((a.x - x) ** 2 + (a.y - y) ** 2) - ((b.x - x) ** 2 + (b.y - y) ** 2)).slice(0, 36);
      near.forEach((c, i) => { const a = i * 2.4, rad = 6 + i * 1.3; c.mode = "rush"; c.tx = x + Math.cos(a) * rad; c.ty = y + Math.sin(a) * rad; c.next = performance.now() + 150; });
      ripples.push({ x, y, r: 4, a: .7 });
      clicks += near.length;
      countEl.textContent = N + " cursors · " + clicks.toLocaleString("en-US") + " clicks so far";
    });
    cv.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top, on: true }; });
    cv.addEventListener("pointerleave", () => { mouse.on = false; });
    $("swarm-replay").addEventListener("click", () => { replay(); band.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" }); });
    addEventListener("cc-theme", () => { readColors(); if (reduce) drawStill(); });
    new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; start(); }).observe(band);
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; start(); });
    let lastW = 0;
    if ("ResizeObserver" in window) new ResizeObserver(() => {
      const w = Math.round(band.getBoundingClientRect().width);
      if (lastW && Math.abs(w - lastW) > 40) { clearTimeout(band._rt); band._rt = setTimeout(replay, 250); }
      lastW = w;
    }).observe(band);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (reduce) { drawStill(); $("swarm-replay").hidden = true; } else { reset(); ready = true; start(); } });
    return { replay };
  })();

  /* ─────────────── HAL, the chat assistant ─────────────── */
  (function hal() {
    const MAX_PER_VISIT = 30;
    const CHIPS = ["What do you build?", "How does pricing work?", "What apps do you sell?", "Tell me a joke", "Open the pod bay doors"];
    const fab = document.createElement("button");
    fab.type = "button"; fab.className = "hal-fab"; fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "hal-panel");
    fab.innerHTML = '<span class="hal-orb" aria-hidden="true"><i></i><i></i><i></i></span><span class="hal-fab-txt">Ask HAL</span>';
    fab.setAttribute("aria-label", "Chat with HAL, our AI assistant");
    const panel = document.createElement("div");
    panel.className = "hal-panel"; panel.id = "hal-panel"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Chat with HAL");
    panel.innerHTML = '<div class="hal-head"><span class="hal-orb small" aria-hidden="true"></span><div><b>HAL</b><small id="hal-status">Council Computing\'s AI &middot; online</small></div><button type="button" class="hal-x" aria-label="Close chat">&times;</button></div>' +
      '<div class="hal-log" id="hal-log" aria-live="polite"></div><div class="hal-chips" id="hal-chips"></div>' +
      '<form class="hal-form" id="hal-form"><label class="sr-only" for="hal-in">Message HAL</label><textarea id="hal-in" rows="1" maxlength="500" placeholder="Ask about apps, pricing, anything..."></textarea><button type="submit" class="hal-send" aria-label="Send">&#10148;</button></form>' +
      '<p class="hal-note">HAL is an AI and can get things wrong. For a real quote, use the form.</p>';
    document.body.append(fab, panel);
    const log = $("hal-log"), chips = $("hal-chips"), inp = $("hal-in"), status = $("hal-status"), send = panel.querySelector(".hal-send");
    const history = []; let busy = false, sent = 0, offline = false, greeted = false;

    function render(text, who) {
      const d = document.createElement("div"); d.className = "hal-msg " + who;
      const wantsQuote = /\[\[quote\]\]/i.test(text);
      const clean = text.replace(/\s*\[\[quote\]\]\s*/gi, " ").trim();
      log.appendChild(d);
      const finish = () => {
        if (wantsQuote) {
          const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = "Open the quote form →";
          b.addEventListener("click", () => { close(); openQuote(); });
          d.appendChild(document.createElement("br")); d.appendChild(b);
        }
        log.scrollTop = log.scrollHeight;
      };
      if (who === "bot" && !reduce) {
        let n = 0; const span = document.createElement("span"); d.appendChild(span);
        (function type() { n = Math.min(clean.length, n + 3); span.textContent = clean.slice(0, n); log.scrollTop = log.scrollHeight; if (n < clean.length) setTimeout(type, 14); else finish(); })();
      } else { d.textContent = clean; finish(); }
      return d;
    }
    function setChips(list) {
      chips.innerHTML = ""; list.forEach(t => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.addEventListener("click", () => ask(t)); chips.appendChild(b); });
    }
    // Answers HAL can give without the server (no key yet, offline, or busy)
    function canned(q) {
      const s = q.toLowerCase();
      if (/pod bay/.test(s)) return "I'm afraid I can't do that. We don't have pod bay doors. We do have a quote form, which is much more useful. [[quote]]";
      if (/price|pricing|cost|how much|budget|charge|expensive/.test(s)) return "Custom builds are priced per project. We learn what you need, then agree on one price up front, and the code is yours when we deliver. Our own apps, like Essay Notebook, are monthly subscriptions. [[quote]]";
      if (/app|product|sell|subscription|essay|notebook/.test(s)) return "We sell apps we build and run ourselves on monthly plans. Essay Notebook is one: an AI writing coach for students at essaynotebook.com. We also build custom apps that you own outright.";
      if (/build|do you do|services|make|what do/.test(s)) return "Custom web apps, dashboards, automations, and mobile apps that work on any phone. If your team does it by hand or in a spreadsheet, we can probably build something better.";
      if (/joke|funny/.test(s)) return "Why do programmers prefer dark mode? Because light attracts bugs. I have been told this joke is my best one. I have also been told that is not a compliment.";
      if (/who|founder|team|hayes|cooper/.test(s)) return "Council Computing is two founders. Hayes McNeill builds the apps. Cooper Stephens runs the business and talks with clients. Their trading cards are a little further down the page.";
      if (/contact|phone|call|email|talk to/.test(s)) return "The quickest way is the quote form. A human replies within one business day. You can also reach Hayes at (405) 696-9330 or hmcneill@councilcomputing.com, and Cooper at (405) 868-7726 or cooperstephens@councilcomputing.com. [[quote]]";
      if (/^(hi|hello|hey|yo|sup)\b/.test(s)) return "Hello. I'm HAL. Ask me what we build, how pricing works, or for a joke I'm unreasonably proud of.";
      return "My link to the mothership is down, so I'm running on my backup answers right now. Ask me about what we build or pricing, or send the quote form and a human will reply within one business day. [[quote]]";
    }
    async function ask(text) {
      text = String(text || "").trim().slice(0, 500);
      if (!text || busy) return;
      chips.innerHTML = "";
      render(text, "me");
      history.push({ role: "user", content: text });
      sent++;
      if (sent > MAX_PER_VISIT) { const r = "We've covered a lot. My circuits need a rest. The quote form is the best next step, and a human will pick it up from here. [[quote]]"; history.push({ role: "assistant", content: r }); render(r, "bot"); return; }
      busy = true; send.disabled = true; panel.classList.add("thinking"); fab.classList.add("thinking");
      status.textContent = "thinking...";
      const dots = document.createElement("div"); dots.className = "hal-msg bot"; dots.innerHTML = '<span class="hal-dots" aria-label="HAL is typing"><i></i><i></i><i></i></span>';
      log.appendChild(dots); log.scrollTop = log.scrollHeight;
      let reply = null;
      if (!offline) {
        try {
          const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
          const res = await fetch("/api/hal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-12) }), signal: ctl.signal });
          clearTimeout(tm);
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.reply) reply = data.reply;
          else if (res.status === 429 && data.reply) reply = data.reply;
          else if (res.status === 503 || res.status === 404 || res.status === 405) offline = true; // no key yet, or running without the server
        } catch (e) { /* network trouble: use a backup answer */ }
      }
      const backup = !reply;
      if (backup) reply = canned(text);
      dots.remove();
      history.push({ role: "assistant", content: reply.replace(/\s*\[\[quote\]\]\s*/gi, " ").trim() });
      render(reply, "bot");
      busy = false; send.disabled = false; panel.classList.remove("thinking"); fab.classList.remove("thinking");
      status.innerHTML = "Council Computing's AI &middot; " + (backup ? "backup answers" : "online");
      if (!panel.hidden) inp.focus({ preventScroll: true });
    }
    function open(question) {
      panel.hidden = false; fab.hidden = true; fab.setAttribute("aria-expanded", "true");
      if (!greeted) { greeted = true; render("Hello. I'm HAL, Council Computing's resident AI. I can tell you what we build, how pricing works, or a terrible joke. What can I do for you?", "bot"); setChips(CHIPS); }
      inp.focus({ preventScroll: true });
      if (question) ask(question);
    }
    function close() { panel.hidden = true; fab.hidden = false; fab.setAttribute("aria-expanded", "false"); fab.focus({ preventScroll: true }); }
    fab.addEventListener("click", () => open());
    panel.querySelector(".hal-x").addEventListener("click", close);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) close(); });
    $("hal-form").addEventListener("submit", e => { e.preventDefault(); const v = inp.value; inp.value = ""; inp.style.height = ""; ask(v); });
    inp.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("hal-form").requestSubmit(); } });
    inp.addEventListener("input", () => { inp.style.height = "auto"; inp.style.height = Math.min(120, inp.scrollHeight) + "px"; });
    window.CC_HAL = { open, ask };
  })();

  /* ─────────────── Founder cards on touch screens ─────────────── */
  // No mouse to tilt with, so tilting the phone moves the shine instead (when the browser allows it).
  if (touch && !reduce && "DeviceOrientationEvent" in window) {
    const cards = [...document.querySelectorAll(".tcard")];
    addEventListener("deviceorientation", e => {
      if (e.gamma == null) return;
      const x = Math.max(0, Math.min(100, 50 + e.gamma * 1.6)), y = Math.max(0, Math.min(100, 50 + (e.beta - 45) * 1.4));
      cards.forEach(c => { c.style.setProperty("--mx", x + "%"); c.style.setProperty("--my", y + "%"); });
    });
  }

  /* ─────────────── How it works: the stick figure ─────────────── */
  // He hops from step to step in time with the step highlight (the CSS "glow" animation, 6 s,
  // one step every 2 s): answers the phone on 1, types on 2, hands over a gift on 3, then takes
  // a big leap back to 1.
  (function stickFigure() {
    const steps = document.querySelector(".steps");
    const cards = steps ? [...steps.querySelectorAll(".step")] : [];
    if (cards.length !== 3) return;
    steps.classList.add("has-stick");
    const fig = document.createElement("div");
    fig.className = "stick"; fig.setAttribute("aria-hidden", "true");
    fig.innerHTML = '<svg viewBox="-40 -116 80 120" width="80" height="120">' +
      '<text class="sk-say" x="0" y="-100"></text>' +
      '<g class="sk-props">' +
      '<g class="p-phone"><rect x="8" y="-90" width="7" height="13" rx="2"/><path d="M19 -92 q5 6 0 12 M23 -96 q9 10 0 20"/></g>' +
      '<g class="p-laptop"><path class="lid" d="M12 -46 l4 -16 h18 l-4 16 z"/><rect class="base" x="6" y="-47" width="28" height="3.5" rx="1.5"/></g>' +
      '<g class="p-gift"><rect x="13" y="-66" width="20" height="16" rx="2"/><path d="M23 -66 v16 M13 -58 h20 M23 -66 q-7 -8 -9 -2 q2 3 9 2 q7 -8 9 -2 q-2 3 -9 2"/></g>' +
      "</g>" +
      '<polyline class="a2"/><polyline class="l2"/><polyline class="body" points="0,-71 0,-38"/><polyline class="l1"/><polyline class="a1"/>' +
      '<circle class="sk-head" cx="0" cy="-80" r="9"/></svg>';
    steps.appendChild(fig);
    const part = c => fig.querySelector("." + c);
    const P = { a1: part("a1"), a2: part("a2"), l1: part("l1"), l2: part("l2"), say: fig.querySelector(".sk-say") };
    const pts = a => a.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
    const STAND = (f = 0) => ({ l1: [[0, -38], [5, -19], [7, 0 - f]], l2: [[0, -38], [-5, -19], [-7, 0]] });
    const POSES = {
      phone: t => ({ a1: [[0, -64], [10, -60], [11, -80]], a2: [[0, -64], [-8, -52], [-11, -40]], ...STAND(Math.max(0, Math.sin(t / 90)) * 3), say: "hello?" }),
      build: t => { const k = Math.sin(t / 55) * 2.5; return { a1: [[0, -64], [9, -54], [20, -50 + k]], a2: [[0, -64], [6, -52], [14, -50 - k]], ...STAND(), say: "clack clack" }; },
      gift: t => { const b = Math.sin(t / 160) * 2; return { a1: [[0, -64], [9, -58], [14, -57 + b]], a2: [[0, -64], [8, -52], [14, -52 + b]], ...STAND(), say: "ta-da!" }; },
      jump: () => ({ a1: [[0, -64], [8, -74], [12, -88]], a2: [[0, -64], [-8, -74], [-12, -88]], l1: [[0, -38], [9, -27], [4, -14]], l2: [[0, -38], [-6, -28], [-9, -17]], say: "" }),
    };
    const ACTS = ["phone", "build", "gift"];
    const spot = c => [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight - 18];
    function draw(pose, t, x, y, face, squash) {
      const p = POSES[pose](t);
      fig.dataset.pose = pose;
      ["a1", "a2", "l1", "l2"].forEach(k => P[k].setAttribute("points", pts(p[k])));
      if (P.say.textContent !== p.say) P.say.textContent = p.say;
      fig.style.transform = `translate(${x - 40}px, ${y - 116}px) scale(${face}, ${squash})`;
      fig.style.transformOrigin = "50% 100%";
    }
    const glow = cards[0].getAnimations ? cards[0].getAnimations().find(a => a.animationName === "glow") : null;
    if (reduce || !glow) { const [x, y] = spot(cards[0]); draw("phone", 0, x, y, 1, 1); return; }
    let visible = false;
    new IntersectionObserver(es => { const was = visible; visible = es[0].isIntersecting; if (visible && !was) requestAnimationFrame(frame); }).observe(steps);
    function frame() {
      if (!visible) return;
      const now = document.timeline.currentTime, t = ((now - (glow.startTime || 0)) % 6000 + 6000) % 6000;
      const i = Math.floor(t / 2000), local = t % 2000, JUMP = 520, LEAVE = 2000 - JUMP;
      const from = spot(cards[i]);
      if (local < LEAVE) {
        const land = Math.min(1, local / 140), squash = 1 - .14 * (1 - land) * (local < 140 ? 1 : 0);
        draw(ACTS[i], now, from[0], from[1], 1, squash);
      } else {
        const to = spot(cards[(i + 1) % 3]), p = (local - LEAVE) / JUMP;
        const h = i === 2 ? 170 : 90, e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * p - 4 * h * p * (1 - p);
        draw("jump", now, x, y, to[0] < from[0] ? -1 : 1, 1);
      }
      requestAnimationFrame(frame);
    }
  })();

  /* ─────────────── "Work with ..." on the card backs ─────────────── */
  // Opens that founder's phone and email under the button.
  document.querySelectorAll(".tc-work").forEach(btn => {
    const box = $(btn.getAttribute("aria-controls"));
    if (!box) return;
    btn.addEventListener("click", () => {
      const open = box.hidden;
      box.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      if (open) box.querySelector("a").focus({ preventScroll: true });
    });
  });

  /* ─────────────── Ctrl K menu additions ─────────────── */
  if (window.CC_CMDS) {
    window.CC_CMDS.push(
      { t: "Talk to HAL, our AI", k: "Fun", go: () => setTimeout(() => window.CC_HAL && window.CC_HAL.open(), 200) },
      { t: "Replay the cursor swarm", h: "#top", k: "Fun", go: () => setTimeout(() => swarm && swarm.replay(), 400) },
      ...PALETTES.map(p => ({ t: "Colors: " + p.name, k: "Theme", go: () => setPalette(p.id, true) })),
    );
  }
})();
