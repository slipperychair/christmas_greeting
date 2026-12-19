const $ = (s) => document.querySelector(s);
const screens = [...document.querySelectorAll(".screen")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let visitor = "you";
let started = false;

// Timeline of the gift screen, in milliseconds after the name is submitted.
const LOADING_MS = 5000;   // the gift screen is shown for 5 seconds, then the greeting appears
const STIR_AT = 2300;      // the box starts to tremble and glow
const OPEN_AT = 3200;      // lid lifts; the light floods the screen and peaks at LOADING_MS

function showScreen(id) {
  screens.forEach(s => s.classList.toggle("active", s.id === id));
}

// Sparkles that drift up out of the gift while it stirs and opens.
(function buildSparks() {
  const host = $("#gift-sparks");
  for (let i = 0; i < 18; i++) {
    const s = document.createElement("i");
    s.className = "spark";
    const x0 = (Math.random() * 10 - 5).toFixed(1);
    s.style.setProperty("--x0", x0 + "em");
    s.style.setProperty("--x1", (Number(x0) + Math.random() * 14 - 7).toFixed(1) + "em");
    s.style.setProperty("--y1", (-(10 + Math.random() * 12)).toFixed(1) + "em");
    s.style.setProperty("--sz", (.3 + Math.random() * .5).toFixed(2) + "em");
    s.style.setProperty("--t", (1.8 + Math.random() * 1.4).toFixed(2) + "s");
    s.style.setProperty("--d", (Math.random() * 1.6).toFixed(2) + "s");
    host.appendChild(s);
  }
})();

$("#name-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (started) return;
  started = true;
  const entered = $("#visitor-name").value.trim();
  visitor = entered || "you";
  // The name is kept in one place and written everywhere it is shown.
  document.documentElement.dataset.visitor = visitor;
  $("#gift-name").textContent = visitor;
  $("#personal-name").textContent = visitor;
  showScreen("gift");
  const gift = $("#gift");
  gift.classList.remove("stirring", "opening");
  $("#gift-hint").textContent = "Unwrapping a little Christmas magic…";
  setTimeout(() => gift.classList.add("stirring"), STIR_AT);
  setTimeout(() => {
    gift.classList.remove("stirring");
    gift.classList.add("opening");
    $("#gift-hint").textContent = "A little joy, just for you";
  }, OPEN_AT);
  setTimeout(() => {
    showScreen("greeting");
    if (window.anime) {
      anime({
        targets: ".message > *",
        opacity: [0, 1],
        translateY: [18, 0],
        delay: anime.stagger(110),
        duration: 900,
        easing: "easeOutCubic"
      });
      anime({
        targets: ".decor",
        opacity: [0, 1],
        scale: [.75, 1],
        delay: anime.stagger(90, {from: "center"}),
        duration: 1000,
        easing: "easeOutElastic(1, .7)"
      });
    }
  }, LOADING_MS);
});

// Pointer-following highlight on the glass welcome panel.
(function glassHighlight() {
  const wrap = $("#welcome-wrap");
  if (!wrap) return;
  wrap.addEventListener("pointermove", (e) => {
    const r = wrap.getBoundingClientRect();
    wrap.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
    wrap.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
  });
})();

/* ---------- Background: star field + snowfall (Canvas, one shared loop) ---------- */
const starCanvas = $("#stars");
const snowCanvas = $("#snow");
const sctx = starCanvas.getContext("2d");
const nctx = snowCanvas.getContext("2d");
let width = 0, height = 0, dpr = 1;
let stars = [], flakes = [];

// Pre-rendered sprites: drawing an image is far cheaper than building a gradient per particle.
function makeSprite(size, stops) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  return c;
}
function makeFlare(size, core, glow) {
  const c = makeSprite(size, [[0, core], [.12, core], [.3, glow], [1, "rgba(0,0,0,0)"]]);
  const g = c.getContext("2d");
  g.globalCompositeOperation = "lighter";
  const h = g.createLinearGradient(0, size / 2, size, size / 2);
  h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(.5, core); h.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = h; g.fillRect(0, size / 2 - 1, size, 2);
  const v = g.createLinearGradient(size / 2, 0, size / 2, size);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(.5, core); v.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = v; g.fillRect(size / 2 - 1, 0, 2, size);
  return c;
}
const spr = {
  starWhite: makeSprite(32, [[0, "rgba(255,255,255,1)"], [.18, "rgba(240,244,255,.95)"], [.45, "rgba(190,200,235,.28)"], [1, "rgba(190,200,235,0)"]]),
  starGold:  makeSprite(32, [[0, "rgba(255,246,214,1)"], [.18, "rgba(255,214,128,.95)"], [.45, "rgba(242,173,60,.32)"], [1, "rgba(242,173,60,0)"]]),
  flareWhite: makeFlare(64, "rgba(255,255,255,.95)", "rgba(200,210,245,.35)"),
  flareGold:  makeFlare(64, "rgba(255,240,200,.95)", "rgba(242,173,60,.42)"),
  snowCrisp: makeSprite(32, [[0, "rgba(255,250,238,1)"], [.55, "rgba(255,246,226,.92)"], [.8, "rgba(255,246,226,.35)"], [1, "rgba(255,246,226,0)"]]),
  snowSoft:  makeSprite(32, [[0, "rgba(255,250,238,.95)"], [.35, "rgba(255,246,226,.5)"], [1, "rgba(255,246,226,0)"]])
};

function sizeCanvas(canvas, ctx) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function buildParticles() {
  const area = width * height;
  // Stars: dense, mostly tiny, a few bright warm ones.
  const starCount = Math.round(Math.min(760, Math.max(260, area / 1900)));
  stars = Array.from({length: starCount}, () => {
    const roll = Math.random();
    const bright = roll > .955;
    const warm = bright ? Math.random() < .6 : Math.random() < .14;
    return {
      x: Math.random() * width, y: Math.random() * height,
      r: bright ? 7 + Math.random() * 7 : .5 + Math.pow(Math.random(), 2.2) * 2.2,
      base: bright ? .85 : .22 + Math.random() * .6,
      speed: .5 + Math.random() * 2.1, phase: Math.random() * Math.PI * 2,
      depth: Math.random(), warm, bright
    };
  });
  // Snow: hundreds of flakes in depth layers. Near flakes are big, soft, fast and bright.
  const flakeCount = Math.round(Math.min(920, Math.max(420, area / 1900)));
  flakes = Array.from({length: flakeCount}, () => {
    const z = Math.pow(Math.random(), 1.55);              // most flakes sit far away
    return {
      x: Math.random() * width, y: Math.random() * height,
      z, r: .7 + z * 3.9,
      vy: 66 + z * 190 + Math.random() * 38,               // px per second
      wind: (Math.random() - .45) * 19 * (.4 + z),         // steady horizontal drift
      sway: 7 + Math.random() * 25 * (.4 + z), swaySpeed: .35 + Math.random() * .9,
      phase: Math.random() * Math.PI * 2,
      alpha: .28 + z * .6 * (.55 + Math.random() * .45),
      flicker: Math.random() * .25, fs: 1 + Math.random() * 2
    };
  });
}
function resizeCanvases() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth; height = window.innerHeight;
  for (const [c, x] of [[starCanvas, sctx], [snowCanvas, nctx]]) {
    c.style.width = width + "px"; c.style.height = height + "px";
    sizeCanvas(c, x);
  }
  buildParticles();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  const speedScale = reducedMotion ? .35 : 1;

  // Stars
  sctx.clearRect(0, 0, width, height);
  for (const s of stars) {
    const tw = .5 + .5 * Math.sin(t * s.speed + s.phase);
    const a = s.base * (s.bright ? .55 + .45 * tw : .3 + .7 * tw);
    if (a < .02) continue;
    sctx.globalAlpha = Math.min(1, a);
    const d = s.r * (s.bright ? 1 : 2.6);
    const img = s.bright ? (s.warm ? spr.flareGold : spr.flareWhite) : (s.warm ? spr.starGold : spr.starWhite);
    sctx.drawImage(img, s.x - d, s.y - d, d * 2, d * 2);
  }
  sctx.globalAlpha = 1;

  // Snow
  nctx.clearRect(0, 0, width, height);
  for (const f of flakes) {
    f.y += f.vy * dt * speedScale;
    f.x += (f.wind + Math.sin(t * f.swaySpeed + f.phase) * f.sway) * dt * speedScale;
    if (f.y - f.r > height) { f.y = -f.r * 2; f.x = Math.random() * width; }
    if (f.x > width + 20) f.x = -20; else if (f.x < -20) f.x = width + 20;
    const a = f.alpha * (1 - f.flicker + f.flicker * Math.sin(t * f.fs + f.phase));
    nctx.globalAlpha = a;
    const d = f.r * (f.z > .55 ? 1.9 : 1.5);
    nctx.drawImage(f.z > .55 ? spr.snowSoft : spr.snowCrisp, f.x - d, f.y - d, d * 2, d * 2);
  }
  nctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeCanvases, 120);
});
resizeCanvases();
requestAnimationFrame(frame);

