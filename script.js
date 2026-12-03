// =========================================================
// Interactive Apology Experience for My Jaan / Princess
// =========================================================

const DEFAULT_CONFIG = {
  herName: "Meri Jaan",
  myName: "Yours Forever",
  message:
    "I know I hurt you, and I hate that I was the reason behind even a single tear or frown on your face. You aren't just my girlfriend—you are my princess, my wifey, and my entire duniya. No ego, no excuse is ever bigger than your smile.",
};

const PROMISES = [
  "I promise to always listen to you with patience and never dismiss your feelings. 💗",
  "I promise we will never go to sleep angry at each other—I'll always fix things first. 🌙",
  "I promise to treat you like my queen & wifey every single day, not just when I'm sorry. 👑",
  "I promise unlimited forehead kisses, tight hugs, and your favorite snacks on demand. 🍫",
  "I promise that no matter how tough things get, it's always you and me against the world. 🌍❤️",
];

const COUPONS = [
  {
    id: "cuddle",
    title: "Unlimited Cuddle Pass",
    desc: "Redeemable anytime for 100% uninterrupted hugs, forehead kisses, and zero phone distractions.",
  },
  {
    id: "date",
    title: "Your Choice Dinner Date",
    desc: "Any restaurant, café, or street food you crave—my treat, dressed up just for you.",
  },
  {
    id: "listen",
    title: "No-Interruptions Vent Session",
    desc: "Tell me everything on your mind. I'll just listen, hold your hand, and be on your team.",
  },
  {
    id: "drive",
    title: "Late Night Drive & Music",
    desc: "Your playlist on full volume, windows down, and ice cream at the end.",
  },
];

const PLEADING_LINES = [
  "Please jaan? Ek chance toh de do 🥺",
  "Wifey please, don't stay mad at your idiot 💔",
  "I'll bring your favorite food & chocolates! 🍫",
  "Look how big the Yes button is getting... 👉👈",
  "Meri duniya, please forgive me? 😭❤️",
];

// State
let currentStage = 0;
let soundEnabled = true;
let audioCtx = null;
let noAttempts = 0;
let hugCount = 0;
const unlockedPromises = new Set();
const claimedCoupons = new Set();

// DOM Elements
const stages = document.querySelectorAll(".stage");
const railDots = document.querySelectorAll(".rail-dot");
const envelopeTrigger = document.getElementById("envelopeTrigger");
const openHeartBtn = document.getElementById("openHeartBtn");
const soundToggle = document.getElementById("soundToggle");
const soundIcon = document.getElementById("soundIcon");
const moodSlider = document.getElementById("moodSlider");
const moodEmoji = document.getElementById("moodEmoji");
const moodText = document.getElementById("moodText");
const promiseHeartsEl = document.getElementById("promiseHearts");
const promiseRevealEl = document.getElementById("promiseReveal");
const promiseCounterEl = document.getElementById("promiseCounter");
const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const buttonArena = document.getElementById("buttonArena");
const pleadingText = document.getElementById("pleadingText");
const pleadingEmoji = document.getElementById("pleadingEmoji");
const sendHugBtn = document.getElementById("sendHugBtn");
const hugCountEl = document.getElementById("hugCount");
const couponsGrid = document.getElementById("couponsGrid");
const replayBtn = document.getElementById("replayBtn");
const moreConfettiBtn = document.getElementById("moreConfettiBtn");

// Modal elements
const customizeBtn = document.getElementById("customizeBtn");
const customizeModal = document.getElementById("customizeModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const customizeForm = document.getElementById("customizeForm");
const inputHerName = document.getElementById("inputHerName");
const inputMyName = document.getElementById("inputMyName");
const inputMessage = document.getElementById("inputMessage");
const copyShareLinkBtn = document.getElementById("copyShareLinkBtn");
const shareStatus = document.getElementById("shareStatus");

// ---------------------------------------------------------
// Web Audio Synthesizer (Zero external audio files needed)
// ---------------------------------------------------------
function playTone(freq = 523.25, duration = 0.14, type = "sine", volume = 0.07) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors on restricted environments
  }
}

function playCelebrationChord() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    setTimeout(() => playTone(freq, 0.35, "triangle", 0.08), idx * 90);
  });
}

if (soundToggle) {
  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    if (soundIcon) soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
    if (soundEnabled) playTone(660, 0.12);
  });
}

// ---------------------------------------------------------
// Personalization (URL Hash + LocalStorage)
// ---------------------------------------------------------
function loadConfig() {
  let config = { ...DEFAULT_CONFIG };
  try {
    const saved = localStorage.getItem("apology_config_v1");
    if (saved) {
      config = { ...config, ...JSON.parse(saved) };
    }
  } catch {
    // ignore storage errors
  }

  if (window.location.hash.length > 1) {
    try {
      const params = new URLSearchParams(window.location.hash.slice(1));
      if (params.get("her")) config.herName = params.get("her");
      if (params.get("me")) config.myName = params.get("me");
      if (params.get("msg")) config.message = params.get("msg");
    } catch {
      // ignore hash parse errors
    }
  }
  return config;
}

function applyConfig(config) {
  document.querySelectorAll('[data-bind="herName"]').forEach((el) => {
    el.textContent = config.herName;
  });
  document.querySelectorAll('[data-bind="myName"]').forEach((el) => {
    el.textContent = config.myName;
  });
  const msgEl = document.getElementById("customMessageDisplay");
  if (msgEl) msgEl.textContent = config.message;

  inputHerName.value = config.herName;
  inputMyName.value = config.myName;
  inputMessage.value = config.message;
}

let activeConfig = loadConfig();
applyConfig(activeConfig);

if (customizeBtn) {
  customizeBtn.addEventListener("click", () => {
    customizeModal.classList.add("open");
    customizeModal.setAttribute("aria-hidden", "false");
    shareStatus.textContent = "";
  });
}

closeModalBtn.addEventListener("click", () => {
  customizeModal.classList.remove("open");
  customizeModal.setAttribute("aria-hidden", "true");
});

customizeModal.addEventListener("click", (e) => {
  if (e.target === customizeModal) {
    customizeModal.classList.remove("open");
    customizeModal.setAttribute("aria-hidden", "true");
  }
});

customizeForm.addEventListener("submit", (e) => {
  e.preventDefault();
  activeConfig = {
    herName: inputHerName.value.trim() || DEFAULT_CONFIG.herName,
    myName: inputMyName.value.trim() || DEFAULT_CONFIG.myName,
    message: inputMessage.value.trim() || DEFAULT_CONFIG.message,
  };
  try {
    localStorage.setItem("apology_config_v1", JSON.stringify(activeConfig));
  } catch {
    // ignore
  }
  applyConfig(activeConfig);
  playTone(784, 0.16);
  customizeModal.classList.remove("open");
});

copyShareLinkBtn.addEventListener("click", async () => {
  const params = new URLSearchParams({
    her: inputHerName.value.trim() || DEFAULT_CONFIG.herName,
    me: inputMyName.value.trim() || DEFAULT_CONFIG.myName,
    msg: inputMessage.value.trim() || DEFAULT_CONFIG.message,
  });
  const url = `${window.location.origin}${window.location.pathname}#${params.toString()}`;
  try {
    await navigator.clipboard.writeText(url);
    shareStatus.textContent = "Shareable link copied! Send it to her ❤️";
  } catch {
    window.location.hash = params.toString();
    shareStatus.textContent = "Link updated in address bar—copy it from there!";
  }
});

// ---------------------------------------------------------
// Stage Navigation
// ---------------------------------------------------------
function goToStage(index) {
  currentStage = Math.max(0, Math.min(stages.length - 1, index));
  stages.forEach((s, i) => s.classList.toggle("active", i === currentStage));
  railDots.forEach((d, i) => d.classList.toggle("active", i === currentStage));
  playTone(540 + currentStage * 55, 0.12);
  if (currentStage === 5 && typeof startTypewriterConfession === "function") {
    startTypewriterConfession();
  }
  if (currentStage === 6) {
    window.dispatchEvent(new CustomEvent("enterBouquetStage"));
  }
}

railDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    goToStage(Number(dot.dataset.step));
  });
});

document.querySelectorAll("[data-next]").forEach((btn) => {
  btn.addEventListener("click", () => goToStage(currentStage + 1));
});

document.querySelectorAll("[data-prev]").forEach((btn) => {
  btn.addEventListener("click", () => goToStage(currentStage - 1));
});

// Stage 0 Envelope
function openEnvelopeAndAdvance() {
  envelopeTrigger.classList.add("opened");
  playTone(659.25, 0.18);
  setTimeout(() => goToStage(1), 650);
}

envelopeTrigger.addEventListener("click", openEnvelopeAndAdvance);
envelopeTrigger.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    openEnvelopeAndAdvance();
  }
});
openHeartBtn.addEventListener("click", openEnvelopeAndAdvance);

// Stage 1 Flip Cards
document.querySelectorAll(".flip-card").forEach((card) => {
  card.addEventListener("click", () => {
    card.classList.toggle("flipped");
    playTone(card.classList.contains("flipped") ? 740 : 480, 0.12);
  });
});

// Stage 2 Mood Slider
function updateMood(val) {
  const num = Number(val);
  if (num <= 25) {
    moodEmoji.textContent = "🥺";
    moodText.textContent = "Aww, you're already melting a little! Come here ❤️";
  } else if (num <= 55) {
    moodEmoji.textContent = "😒";
    moodText.textContent = "Okay, thoda sa gussa... let me pamper you!";
  } else if (num <= 80) {
    moodEmoji.textContent = "😤";
    moodText.textContent = "Still grumpy (and totally valid—I deserve it!)";
  } else {
    moodEmoji.textContent = "🌋";
    moodText.textContent = "Full volcano mode! Sending 1000 virtual hugs right now!";
  }
}

moodSlider.addEventListener("input", (e) => updateMood(e.target.value));

// Stage 2 Promise Hearts
PROMISES.forEach((promiseText, idx) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "promise-heart-btn";
  btn.textContent = "💖";
  btn.setAttribute("aria-label", `Unlock promise ${idx + 1}`);
  btn.addEventListener("click", () => {
    unlockedPromises.add(idx);
    btn.classList.add("unlocked");
    btn.textContent = "✨";
    promiseRevealEl.textContent = promiseText;
    promiseCounterEl.textContent = `${unlockedPromises.size} / ${PROMISES.length} unlocked`;
    playTone(600 + idx * 70, 0.16);
    if (unlockedPromises.size === PROMISES.length) {
      launchConfetti(45);
    }
  });
  promiseHeartsEl.appendChild(btn);
});

// Stage 3 Dodging "No" Button & Growing "Yes" Button
function dodgeNoButton() {
  noAttempts += 1;
  const arenaRect = buttonArena.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();
  const maxX = Math.max(20, arenaRect.width - btnRect.width - 16);
  const maxY = Math.max(10, arenaRect.height - btnRect.height - 10);

  const randX = Math.floor(Math.random() * maxX) - maxX / 2;
  const randY = Math.floor(Math.random() * maxY) - maxY / 2;

  noBtn.style.transform = `translate(${randX}px, ${randY}px) scale(${Math.max(0.65, 1 - noAttempts * 0.05)})`;
  yesBtn.style.transform = `scale(${Math.min(1.42, 1 + noAttempts * 0.08)})`;

  pleadingText.textContent = PLEADING_LINES[(noAttempts - 1) % PLEADING_LINES.length];
  pleadingEmoji.textContent = noAttempts > 3 ? "🥺" : "🧸";
  playTone(330, 0.1);
}

noBtn.addEventListener("mouseenter", dodgeNoButton);
noBtn.addEventListener("click", (e) => {
  e.preventDefault();
  dodgeNoButton();
});

sendHugBtn.addEventListener("click", () => {
  hugCount += 1;
  hugCountEl.textContent = hugCount;
  playTone(698.46, 0.14);
  spawnFloatingBurst(window.innerWidth / 2, window.innerHeight * 0.65);
});

yesBtn.addEventListener("click", () => {
  playCelebrationChord();
  launchConfetti(140);
  goToStage(4);
});

// Stage 4 Coupons
COUPONS.forEach((coupon) => {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "coupon-card";
  card.innerHTML = `
    <div class="coupon-top">
      <span>${coupon.title}</span>
      <span class="coupon-badge">Tap to Claim</span>
    </div>
    <p class="coupon-desc">${coupon.desc}</p>
  `;
  card.addEventListener("click", () => {
    const isClaimed = claimedCoupons.has(coupon.id);
    if (!isClaimed) {
      claimedCoupons.add(coupon.id);
      card.classList.add("claimed");
      card.querySelector(".coupon-badge").textContent = "Claimed ✓";
      playTone(880, 0.18);
      launchConfetti(35);
    }
  });
  couponsGrid.appendChild(card);
});

moreConfettiBtn.addEventListener("click", () => {
  playCelebrationChord();
  launchConfetti(120);
});

replayBtn.addEventListener("click", () => {
  noAttempts = 0;
  noBtn.style.transform = "";
  yesBtn.style.transform = "";
  envelopeTrigger.classList.remove("opened");
  goToStage(0);
});

// ---------------------------------------------------------
// Canvas 1: Romantic Floating Hearts & Stardust
// ---------------------------------------------------------
const bgCanvas = document.getElementById("bgCanvas");
const bgCtx = bgCanvas.getContext("2d");
let particles = [];
const mouse = { x: -999, y: -999 };

function resizeCanvases() {
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

window.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

function createParticle() {
  return {
    x: Math.random() * bgCanvas.width,
    y: bgCanvas.height + Math.random() * 120,
    size: 5 + Math.random() * 7,
    speedY: 0.18 + Math.random() * 0.35,
    speedX: (Math.random() - 0.5) * 0.15,
    alpha: 0.14 + Math.random() * 0.3,
    isHeart: Math.random() > 0.5,
    color: Math.random() > 0.5 ? "#ff4d79" : "#ffd180",
  };
}

function drawHeart(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(x, y + topCurveHeight);
  ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
  ctx.bezierCurveTo(x - size / 2, y + (size + topCurveHeight) / 2, x, y + (size + topCurveHeight) / 1.2, x, y + size);
  ctx.bezierCurveTo(x, y + (size + topCurveHeight) / 1.2, x + size / 2, y + (size + topCurveHeight) / 2, x + size / 2, y + topCurveHeight);
  ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function initParticles() {
  particles = Array.from({ length: 20 }, createParticle);
  particles.forEach((p) => {
    p.y = Math.random() * bgCanvas.height;
  });
}

// ---------------------------------------------------------
// Real Randomly-Moving Silk Threads in Background (Slow & Calm)
// ---------------------------------------------------------
const THREAD_COLORS = [
  "rgba(255, 77, 121, 0.24)",
  "rgba(255, 133, 163, 0.20)",
  "rgba(255, 209, 128, 0.18)",
  "rgba(220, 48, 96, 0.22)",
];

function createSilkThread(index) {
  const segments = 6;
  const baseAngle = Math.random() * Math.PI * 2;
  const maxLen = Math.max(bgCanvas.width, bgCanvas.height) * (0.48 + Math.random() * 0.35);
  const points = [];
  for (let i = 0; i <= segments; i++) {
    points.push({
      phaseX: Math.random() * Math.PI * 2,
      phaseY: Math.random() * Math.PI * 2,
      amp: (14 + Math.random() * 26) * (i / segments),
      freq: 0.008 + Math.random() * 0.01,
      x: 0,
      y: 0,
    });
  }
  return {
    points,
    baseAngle,
    angleSpeed: (Math.random() - 0.5) * 0.0012,
    maxLen,
    growProgress: 0,
    growSpeed: 0.014,
    width: 1 + Math.random() * 1.2,
    color: THREAD_COLORS[index % THREAD_COLORS.length],
    sparkPos: 0,
    sparkSpeed: 0.002 + Math.random() * 0.002,
    tick: Math.random() * 1000,
  };
}

let silkThreads = [];

function initSilkThreads() {
  silkThreads = [];
}

function addOneSilkThread() {
  if (silkThreads.length >= 28) {
    silkThreads.shift();
  }
  silkThreads.push(createSilkThread(silkThreads.length));
}

function getOriginHeartCenter() {
  const heartEl = document.getElementById("originHeart");
  if (heartEl && currentStage === 5) {
    const rect = heartEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }
  return { x: bgCanvas.width / 2, y: bgCanvas.height * 0.42 };
}

function drawSilkThreads() {
  if (silkThreads.length === 0) return;
  const origin = getOriginHeartCenter();

  for (const thread of silkThreads) {
    thread.tick += 1;
    thread.baseAngle += thread.angleSpeed;
    if (thread.growProgress < 1) {
      thread.growProgress = Math.min(1, thread.growProgress + thread.growSpeed);
    }
    thread.sparkPos = (thread.sparkPos + thread.sparkSpeed) % 1;

    const currentMaxLen = thread.maxLen * thread.growProgress;
    const totalPts = thread.points.length;

    for (let i = 0; i < totalPts; i++) {
      const pt = thread.points[i];
      if (i === 0) {
        pt.x = origin.x;
        pt.y = origin.y;
        continue;
      }

      const t = i / (totalPts - 1);
      const distAlong = currentMaxLen * t;
      // Continuous organic wave perpendicular + radial
      const perpAngle = thread.baseAngle + Math.PI / 2;
      const wave =
        Math.sin(thread.tick * pt.freq + pt.phaseX + t * 3.5) * pt.amp +
        Math.cos(thread.tick * pt.freq * 0.7 + pt.phaseY) * (pt.amp * 0.45);

      let wx = origin.x + Math.cos(thread.baseAngle) * distAlong + Math.cos(perpAngle) * wave;
      let wy = origin.y + Math.sin(thread.baseAngle) * distAlong + Math.sin(perpAngle) * wave;

      // Gentle sway away from cursor
      const dx = wx - mouse.x;
      const dy = wy - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130 && dist > 0) {
        const push = ((130 - dist) / 130) * 22;
        wx += (dx / dist) * push;
        wy += (dy / dist) * push;
      }

      pt.x = wx;
      pt.y = wy;
    }

    // Draw smooth quadratic curve emerging from the heart
    bgCtx.save();
    bgCtx.beginPath();
    bgCtx.moveTo(thread.points[0].x, thread.points[0].y);
    for (let i = 1; i < totalPts - 1; i++) {
      const midX = (thread.points[i].x + thread.points[i + 1].x) / 2;
      const midY = (thread.points[i].y + thread.points[i + 1].y) / 2;
      bgCtx.quadraticCurveTo(thread.points[i].x, thread.points[i].y, midX, midY);
    }
    const last = thread.points[totalPts - 1];
    bgCtx.lineTo(last.x, last.y);

    bgCtx.strokeStyle = thread.color;
    bgCtx.lineWidth = thread.width;
    bgCtx.shadowColor = thread.color;
    bgCtx.shadowBlur = 10;
    bgCtx.stroke();

    // Glowing spark traveling continuously from the heart outward
    const idxFloat = thread.sparkPos * (totalPts - 1);
    const idx0 = Math.floor(idxFloat);
    const idx1 = Math.min(totalPts - 1, idx0 + 1);
    const frac = idxFloat - idx0;
    const sx = thread.points[idx0].x + (thread.points[idx1].x - thread.points[idx0].x) * frac;
    const sy = thread.points[idx0].y + (thread.points[idx1].y - thread.points[idx0].y) * frac;

    bgCtx.beginPath();
    bgCtx.arc(sx, sy, 2.3, 0, Math.PI * 2);
    bgCtx.fillStyle = "rgba(255, 225, 235, 0.85)";
    bgCtx.shadowColor = "#ff4d79";
    bgCtx.shadowBlur = 12;
    bgCtx.fill();
    bgCtx.restore();
  }
}

function animateBg() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  drawSilkThreads();
  for (const p of particles) {
    p.y -= p.speedY;
    p.x += p.speedX;

    // Gentle mouse repulsion
    const dx = p.x - mouse.x;
    const dy = p.y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 100 && dist > 0) {
      p.x += (dx / dist) * 1.2;
      p.y += (dy / dist) * 1.2;
    }

    if (p.y < -30) {
      Object.assign(p, createParticle());
    }

    if (p.isHeart) {
      drawHeart(bgCtx, p.x, p.y, p.size, p.color, p.alpha);
    } else {
      bgCtx.save();
      bgCtx.globalAlpha = p.alpha;
      bgCtx.fillStyle = p.color;
      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.size * 0.25, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.restore();
    }
  }
  requestAnimationFrame(animateBg);
}

// ---------------------------------------------------------
// Canvas 2: Confetti & Heart Bursts
// ---------------------------------------------------------
const confettiCanvas = document.getElementById("confettiCanvas");
const cCtx = confettiCanvas.getContext("2d");
let confettiPieces = [];

function launchConfetti(count = 80) {
  const colors = ["#ff4d79", "#ff85a3", "#ffd180", "#ffffff", "#ff9ebb"];
  for (let i = 0; i < count; i++) {
    confettiPieces.push({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * 80,
      vx: (Math.random() - 0.5) * 6,
      vy: 2.5 + Math.random() * 4.5,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      color: colors[i % colors.length],
      life: 160 + Math.random() * 80,
    });
  }
}

function spawnFloatingBurst(cx, cy) {
  const colors = ["#ff4d79", "#ffd180", "#ff85a3"];
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * 2 * i) / 20;
    const speed = 2 + Math.random() * 3.5;
    confettiPieces.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      size: 7,
      rot: 0,
      vRot: 0.1,
      color: colors[i % colors.length],
      life: 75,
    });
  }
}

function animateConfetti() {
  cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPieces = confettiPieces.filter((p) => p.life > 0 && p.y < confettiCanvas.height + 40);
  for (const p of confettiPieces) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.rot += p.vRot;
    p.life -= 1;

    cCtx.save();
    cCtx.translate(p.x, p.y);
    cCtx.rotate(p.rot);
    cCtx.globalAlpha = Math.min(1, p.life / 40);
    cCtx.fillStyle = p.color;
    cCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    cCtx.restore();
  }
  requestAnimationFrame(animateConfetti);
}

resizeCanvases();
initParticles();
initSilkThreads();
animateBg();
animateConfetti();
window.addEventListener("resize", () => {
  resizeCanvases();
});

// ---------------------------------------------------------
// Stage 5: 1,000 Emotional Threads About Her
// ---------------------------------------------------------
const threadsQuickBtn = document.getElementById("threadsQuickBtn");
const openThreadsFromHeroBtn = document.getElementById("openThreadsFromHeroBtn");
const openThreadsFromEndBtn = document.getElementById("openThreadsFromEndBtn");
const backHomeFromThreadsBtn = document.getElementById("backHomeFromThreadsBtn");
const pullThreadBtn = document.getElementById("pullThreadBtn");
const threadSearch = document.getElementById("threadSearch");
const featuredThreadBox = document.getElementById("featuredThreadBox");
const featuredThreadMeta = document.getElementById("featuredThreadMeta");
const featuredThreadText = document.getElementById("featuredThreadText");
const threadFilters = document.getElementById("threadFilters");
const threadsFeed = document.getElementById("threadsFeed");
const threadsShowingText = document.getElementById("threadsShowingText");
const loadMoreThreadsBtn = document.getElementById("loadMoreThreadsBtn");
const savedThreadCountEl = document.getElementById("savedThreadCount");
const typewriterEl = document.getElementById("typewriterConfession");

const THREAD_OPENINGS = {
  emotional: [
    "Even on my worst days, just hearing your voice makes everything feel safe again.",
    "I never want to be the reason your eyes lose their sparkle—you deserve only peace.",
    "When you go quiet, my whole world feels empty until you talk to me again.",
    "You're not just someone I love; you're the person my heart looks for in every room.",
    "If I could take back every second that hurt you, I would do it a thousand times over.",
    "No matter how busy life gets, my first and last thought is always you.",
    "Seeing you upset breaks something inside me because your happiness is my entire priority.",
    "I don't want a perfect story—I just want a real forever with you in it.",
    "You hold a place in my heart that nobody else could ever even come close to.",
    "Even when I mess up, my love for you never drops by even a single percent.",
  ],
  smile: [
    "Your smile is literally my favorite sight in the entire universe.",
    "One genuine laugh from you can fix a week's worth of stress for me.",
    "I love how your eyes crinkle a little when you're trying not to smile at my jokes.",
    "When you're happy, it feels like the whole world is glowing a little brighter.",
    "Every time you smile at me, I fall in love with you all over again.",
    "Your smile is my favorite notification, my favorite memory, and my favorite home.",
    "I'd do a hundred silly things just to catch that one cute grin on your face.",
    "Nothing compares to the warmth I feel when you look at me and smile.",
    "You have no idea how effortlessly your smile calms my entire soul.",
    "Even in a crowded place, your smile is the only thing my eyes ever search for.",
  ],
  wifey: [
    "Shaadi abhi hui nahi hai, par dil se tum meri wifey aur meri poori duniya ho.",
    "I don't just see you as my girlfriend—I see you as my partner, my queen, my forever.",
    "Every dream I have about the future has you standing right next to me.",
    "I want to be the man who protects your heart, respects your feelings, and spoils you endlessly.",
    "You deserve to be treated like a princess every single day, not just on special occasions.",
    "Growing old with you, sharing chai and late-night talks, is all I ever want.",
    "You are my home—wherever you are, that's where I belong.",
    "I promise to stand by you in every storm, hold your hand, and never let go.",
    "Calling you 'Meri Jaan' isn't just a nickname—it's literally the truth.",
    "With you, love doesn't feel like a phase; it feels like my whole life.",
  ],
  mad: [
    "Even when you're angry and scolding me, you're still the cutest person alive to me.",
    "Your gussa is valid, jaan—I'll sit right here and listen until you feel better.",
    "I hate fighting with you, because even while arguing, all I want to do is hug you.",
    "When you're mad at me, I can't focus on anything until I see you calm and smiling.",
    "You have every right to be upset, and I have every intention of making it right.",
    "No ego, no stubbornness—between winning an argument and keeping your smile, I'll always pick you.",
    "Take all the time you need to cool down, jaan; I'm not going anywhere.",
    "I'd rather take 100 lectures from you than spend 1 hour not talking to you.",
    "Even your 'hmph' and silent treatment remind me how much you mean to me.",
    "Tell me what I need to fix, and watch me do it—for you, anything.",
  ],
};

const THREAD_CLOSINGS = [
  "Always yours, no matter what. ❤️",
  "You are my entire duniya. 🌍",
  "Never forget how deeply you are loved. ✨",
  "Today, tomorrow, and every lifetime after. 💍",
  "My heart beats a little softer just for you. 💓",
  "You + Me > Everything else. 🥺",
  "Forever my princess, forever my jaan. 👑",
  "Every word here is 100% from my soul. 💌",
  "Just one smile from you is all I ask for. 🌸",
  "I'm really, truly sorry—and I love you endlessly. 🫂",
];

const THREAD_DETAILS = [
  "in the quietest late-night moments",
  "every time I look at your photos",
  "whenever my phone lights up with your name",
  "even in the middle of a busy day",
  "every time I think about our future together",
  "when I realize how lucky I am to have you",
  "even when words aren't enough to say it",
  "in every small memory we've built together",
  "whenever I pray for your happiness",
  "because nobody else knows my heart like you do",
];

const CATEGORY_LABELS = {
  emotional: "Emotional 🥺",
  smile: "Your Smile ✨",
  wifey: "My Wifey 💍",
  mad: "When You're Mad 😤",
};

function buildThousandThreads() {
  const categories = ["emotional", "smile", "wifey", "mad"];
  const list = [];
  const seen = new Set();
  let id = 1;
  // 4 categories * 10 openings * 10 details * 10 closings = 4,000 unique combinations -> pick 1,000 guaranteed distinct
  for (let cl = 0; cl < THREAD_CLOSINGS.length; cl++) {
    for (let d = 0; d < THREAD_DETAILS.length; d++) {
      for (let c = 0; c < categories.length; c++) {
        const cat = categories[c];
        const openings = THREAD_OPENINGS[cat];
        for (let o = 0; o < openings.length; o++) {
          if (list.length >= 1000) break;
          const closingIdx = (cl + d + o + c) % THREAD_CLOSINGS.length;
          const text = `${openings[o]} Especially ${THREAD_DETAILS[d]} — ${THREAD_CLOSINGS[closingIdx]}`;
          if (!seen.has(text)) {
            seen.add(text);
            list.push({
              id,
              category: cat,
              label: CATEGORY_LABELS[cat],
              text,
            });
            id++;
          }
        }
        if (list.length >= 1000) break;
      }
      if (list.length >= 1000) break;
    }
    if (list.length >= 1000) break;
  }
  return list;
}

const ALL_THREADS = buildThousandThreads();
let currentFeaturedThread = ALL_THREADS[0];
let savedThreads = new Set();

const saveFeaturedThreadBtn = document.getElementById("saveFeaturedThreadBtn");

try {
  const storedSaved = localStorage.getItem("apology_saved_threads_v1");
  if (storedSaved) {
    savedThreads = new Set(JSON.parse(storedSaved));
  }
} catch {
  // ignore
}

function updateSaveBtnUI() {
  if (!saveFeaturedThreadBtn) return;
  const isSaved = savedThreads.has(currentFeaturedThread.id);
  saveFeaturedThreadBtn.innerHTML = `${isSaved ? "❤️ Saved" : "🤍 Keep This"} (<span id="savedThreadCount">${savedThreads.size}</span>)`;
}

function showRandomThread() {
  const pick = ALL_THREADS[Math.floor(Math.random() * ALL_THREADS.length)];
  currentFeaturedThread = pick;
  featuredThreadMeta.textContent = `Thread #${String(pick.id).padStart(4, "0")} of 1,000 • ${pick.label}`;
  featuredThreadText.textContent = pick.text;
  featuredThreadBox.classList.remove("pop");
  void featuredThreadBox.offsetWidth;
  featuredThreadBox.classList.add("pop");
  addOneSilkThread();
  updateSaveBtnUI();
  playTone(659.25, 0.14);
}

let typewriterStarted = false;
function startTypewriterConfession() {
  if (typewriterStarted || !typewriterEl) return;
  typewriterStarted = true;
  const confession =
    "Even if I wrote 1,000 threads about you, it still wouldn't be enough to explain how deeply I love you, how sorry I am for hurting you, and how much you mean to my life. ❤️";
  let i = 0;
  typewriterEl.textContent = "";
  const timer = setInterval(() => {
    typewriterEl.textContent += confession[i];
    i++;
    if (i >= confession.length) clearInterval(timer);
  }, 28);
}

if (threadsQuickBtn) {
  threadsQuickBtn.addEventListener("click", () => {
    goToStage(5);
    startTypewriterConfession();
  });
}

if (openThreadsFromHeroBtn) {
  openThreadsFromHeroBtn.addEventListener("click", () => {
    goToStage(5);
    startTypewriterConfession();
  });
}

if (openThreadsFromEndBtn) {
  openThreadsFromEndBtn.addEventListener("click", () => {
    goToStage(5);
    startTypewriterConfession();
  });
}

if (backHomeFromThreadsBtn) {
  backHomeFromThreadsBtn.addEventListener("click", () => goToStage(0));
}

if (pullThreadBtn) {
  pullThreadBtn.addEventListener("click", showRandomThread);
}

if (saveFeaturedThreadBtn) {
  saveFeaturedThreadBtn.addEventListener("click", () => {
    if (savedThreads.has(currentFeaturedThread.id)) {
      savedThreads.delete(currentFeaturedThread.id);
    } else {
      savedThreads.add(currentFeaturedThread.id);
      playTone(784, 0.12);
    }
    try {
      localStorage.setItem("apology_saved_threads_v1", JSON.stringify([...savedThreads]));
    } catch {
      // ignore
    }
    updateSaveBtnUI();
  });
}

// Trigger typewriter if user navigates to Stage 5 via rail dot
railDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    if (Number(dot.dataset.step) === 5) {
      startTypewriterConfession();
    }
  });
});

updateSaveBtnUI();
