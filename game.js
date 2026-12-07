const APP_TITLE = "치이카와 with mingamza";
const STORAGE_KEY = "chiikawa_with_mingamza_best_m_v1";
const GROUND_Y = 435;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const distanceText = document.getElementById("distanceText");
const bestText = document.getElementById("bestText");
const speedText = document.getElementById("speedText");
const soundBtn = document.getElementById("soundBtn");
const restartTopBtn = document.getElementById("restartTopBtn");
const jumpBtn = document.getElementById("jumpBtn");
const duckBtn = document.getElementById("duckBtn");

let bestDistance = Number(localStorage.getItem(STORAGE_KEY) || 0);
bestText.textContent = bestDistance;

let soundEnabled = true;
let audioCtx = null;

function playTone(freq, duration, type = "sine", volume = 0.08) {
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
  } catch (_) {}
}

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = `소리: ${soundEnabled ? "ON" : "OFF"}`;
  if (soundEnabled) playTone(660, 0.09, "triangle", 0.07);
});

let state = "ready";
let lastTime = 0;
let distance = 0;
const baseSpeed = 390;
let currentSpeed = baseSpeed;
let runCycle = 0;
let spawnTimer = 1.1;
let popBubble = null;

const player = {
  x: 165,
  y: GROUND_Y,
  vy: 0,
  grounded: true,
  jumpsUsed: 0,
  maxJumps: 2,
  ducking: false,
  squashX: 1,
  squashY: 1
};

const obstacles = [];
const particles = [];
const clouds = [
  { x: 140, y: 85, scale: 0.9, speed: 22 },
  { x: 470, y: 62, scale: 1.15, speed: 16 },
  { x: 790, y: 105, scale: 0.8, speed: 26 }
];
const grassTufts = Array.from({ length: 18 }, (_, i) => ({
  x: i * 65,
  size: 8 + (i % 4) * 4
}));

function showBubble(text, duration = 0.45) {
  popBubble = { text, timer: duration };
}

function spawnDust(x, y, count = 6, color = "#88c999") {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - Math.random() * 6,
      vx: -60 - Math.random() * 110,
      vy: -30 - Math.random() * 90,
      r: 3 + Math.random() * 4,
      life: 0.35 + Math.random() * 0.2,
      maxLife: 0.55,
      color
    });
  }
}

function resetGame() {
  distance = 0;
  currentSpeed = baseSpeed;
  runCycle = 0;
  spawnTimer = 1.05;
  obstacles.length = 0;
  particles.length = 0;
  popBubble = null;

  player.y = GROUND_Y;
  player.vy = 0;
  player.grounded = true;
  player.jumpsUsed = 0;
  player.ducking = false;
  player.squashX = 1;
  player.squashY = 1;

  state = "playing";
  distanceText.textContent = "0";
  speedText.textContent = "1.0";
  showBubble("출발~!", 0.6);
  playTone(520, 0.1, "sine", 0.08);
}

function triggerJump() {
  if (state === "ready" || state === "gameover") {
    resetGame();
    return;
  }
  if (state !== "playing") return;

  if (player.jumpsUsed < player.maxJumps) {
    const isDouble = player.jumpsUsed === 1;
    player.ducking = false;
    player.vy = isDouble ? -630 : -680;
    player.grounded = false;
    player.jumpsUsed += 1;
    player.squashX = 0.82;
    player.squashY = 1.22;

    if (!isDouble) {
      showBubble("호잇!", 0.35);
      playTone(580, 0.09, "triangle", 0.08);
      spawnDust(player.x, GROUND_Y, 6, "#9ad4a8");
    } else {
      showBubble("얍!!", 0.4);
      playTone(780, 0.11, "triangle", 0.09);
      spawnDust(player.x, player.y, 8, "#fff6b3");
    }
  }
}

function setDucking(active) {
  if (state !== "playing") return;
  player.ducking = active && player.grounded;
  if (player.ducking) {
    player.squashX = 1.25;
    player.squashY = 0.72;
  }
}

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (!e.repeat) triggerJump();
  } else if (e.code === "ArrowDown" || e.code === "KeyS") {
    e.preventDefault();
    setDucking(true);
  } else if (e.code === "KeyR" && state === "gameover") {
    resetGame();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowDown" || e.code === "KeyS") {
    setDucking(false);
  }
});

canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  triggerJump();
});

jumpBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  jumpBtn.classList.add("active");
  triggerJump();
});
jumpBtn.addEventListener("pointerup", () => jumpBtn.classList.remove("active"));
jumpBtn.addEventListener("pointerleave", () => jumpBtn.classList.remove("active"));

duckBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  duckBtn.classList.add("active");
  setDucking(true);
});
const releaseDuckBtn = () => {
  duckBtn.classList.remove("active");
  setDucking(false);
};
duckBtn.addEventListener("pointerup", releaseDuckBtn);
duckBtn.addEventListener("pointerleave", releaseDuckBtn);
duckBtn.addEventListener("pointercancel", releaseDuckBtn);

restartTopBtn.addEventListener("click", resetGame);

function getDifficultyFactor() {
  return Math.min(2.35, 1 + distance / 520);
}

function spawnObstacle() {
  const diff = getDifficultyFactor();
  const flyersAllowed = distance >= 45;
  const doubleLogAllowed = distance >= 130;
  const roll = Math.random();

  if (flyersAllowed && roll < Math.min(0.34, 0.14 + (diff - 1) * 0.16)) {
    const highFly = Math.random() < 0.55;
    const flyY = highFly ? GROUND_Y - 22 : GROUND_Y - 66;
    obstacles.push({
      kind: "flyer",
      x: canvas.width + 40,
      y: flyY,
      w: 48,
      h: 36,
      wingPhase: Math.random() * Math.PI * 2,
      bobAmp: 7,
      speedMult: 1.08 + Math.random() * 0.14
    });
  } else if (doubleLogAllowed && roll > 0.78) {
    const gap = Math.max(92, 132 - diff * 14);
    obstacles.push({
      kind: "log",
      x: canvas.width + 30,
      y: GROUND_Y,
      w: 36,
      h: 34,
      speedMult: 1
    });
    obstacles.push({
      kind: "log",
      x: canvas.width + 30 + 36 + gap,
      y: GROUND_Y,
      w: 36,
      h: 38,
      speedMult: 1
    });
  } else {
    const tall = distance > 90 && Math.random() < 0.42;
    obstacles.push({
      kind: "log",
      x: canvas.width + 30,
      y: GROUND_Y,
      w: tall ? 40 : 36,
      h: tall ? 48 : 34,
      speedMult: 1
    });
  }

  const minInterval = Math.max(0.58, 1.28 - (diff - 1) * 0.46);
  const maxInterval = Math.max(0.95, 2.05 - (diff - 1) * 0.68);
  spawnTimer = minInterval + Math.random() * (maxInterval - minInterval);
}

function getPlayerHitbox() {
  const duckingNow = player.ducking && player.grounded;
  const h = duckingNow ? 30 : 48;
  const w = duckingNow ? 48 : 38;
  return {
    x: player.x - w / 2,
    y: player.y - h,
    w,
    h
  };
}

function getObstacleHitbox(obs) {
  if (obs.kind === "log") {
    const padX = 6;
    const padTop = 5;
    return {
      x: obs.x - obs.w / 2 + padX,
      y: obs.y - obs.h + padTop,
      w: Math.max(12, obs.w - padX * 2),
      h: Math.max(12, obs.h - padTop)
    };
  }
  return {
    x: obs.x - obs.w / 2 + 5,
    y: obs.y - obs.h / 2 + 5,
    w: obs.w - 10,
    h: obs.h - 10
  };
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function handleGameOver() {
  state = "gameover";
  playTone(210, 0.24, "sawtooth", 0.08);
  spawnDust(player.x, player.y - 16, 12, "#ff9eb5");

  const finalMeters = Math.floor(distance);
  if (finalMeters > bestDistance) {
    bestDistance = finalMeters;
    localStorage.setItem(STORAGE_KEY, String(bestDistance));
    bestText.textContent = bestDistance;
  }
}

function update(dt) {
  for (const c of clouds) {
    c.x -= c.speed * dt;
    if (c.x < -120) c.x = canvas.width + 120;
  }

  if (popBubble) {
    popBubble.timer -= dt;
    if (popBubble.timer <= 0) popBubble = null;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  if (state !== "playing") {
    runCycle += dt * 7;
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);
    return;
  }

  const diff = getDifficultyFactor();
  currentSpeed = baseSpeed * diff;
  speedText.textContent = diff.toFixed(1);

  const dx = currentSpeed * dt;
  distance += dx / 28;
  distanceText.textContent = String(Math.floor(distance));

  runCycle += dt * (11 * diff);

  for (const g of grassTufts) {
    g.x -= dx;
    if (g.x < -30) {
      g.x += grassTufts.length * 65;
    }
  }

  const gravity = 1950;
  if (!player.grounded) {
    player.vy += gravity * dt;
    player.y += player.vy * dt;

    if (player.y >= GROUND_Y) {
      player.y = GROUND_Y;
      player.vy = 0;
      player.grounded = true;
      player.jumpsUsed = 0;
      player.squashX = 1.22;
      player.squashY = 0.78;
      spawnDust(player.x, GROUND_Y, 5, "#88c999");
    }
  } else {
    player.ducking = Boolean(duckBtn.classList.contains("active")) || player.ducking;
  }

  player.squashX += (1 - player.squashX) * Math.min(1, dt * 15);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 15);

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnObstacle();
  }

  const pBox = getPlayerHitbox();
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.x -= dx * (obs.speedMult || 1);
    if (obs.kind === "flyer") {
      obs.wingPhase += dt * 14;
    }

    if (rectsOverlap(pBox, getObstacleHitbox(obs))) {
      handleGameOver();
      break;
    }

    if (obs.x < -90) {
      obstacles.splice(i, 1);
    }
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#bfe9f7");
  sky.addColorStop(1, "#eaf9ee");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, GROUND_Y);

  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  for (const c of clouds) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.arc(22, -4, 28, 0, Math.PI * 2);
    ctx.arc(48, 2, 22, 0, Math.PI * 2);
    ctx.arc(-20, 4, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = "#b8e3c4";
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= canvas.width + 120; x += 120) {
    const h = 58 + Math.sin((x + distance * 4) * 0.008) * 18;
    ctx.quadraticCurveTo(x + 60, GROUND_Y - h - 22, x + 120, GROUND_Y - h);
  }
  ctx.lineTo(canvas.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#77c48e";
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);

  ctx.fillStyle = "#54a86e";
  ctx.fillRect(0, GROUND_Y, canvas.width, 6);

  ctx.strokeStyle = "#489962";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const g of grassTufts) {
    ctx.beginPath();
    ctx.moveTo(g.x, GROUND_Y + 2);
    ctx.lineTo(g.x - 5, GROUND_Y - g.size + 2);
    ctx.moveTo(g.x + 6, GROUND_Y + 2);
    ctx.lineTo(g.x + 11, GROUND_Y - g.size * 0.8 + 2);
    ctx.stroke();
  }
}

function drawChiikawa() {
  const duckingNow = player.ducking && player.grounded;
  const bounce = player.grounded && !duckingNow ? Math.abs(Math.sin(runCycle)) * 5 : 0;

  ctx.save();
  ctx.translate(player.x, player.y - bounce);
  ctx.scale(player.squashX, player.squashY);

  if (duckingNow) {
    ctx.translate(0, 12);
    ctx.scale(1.15, 0.72);
  }

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#3b3538";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-25, -18, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const earLift = !player.grounded ? -5 : 0;
  ctx.beginPath();
  ctx.ellipse(-14, -44 + earLift, 8, 12, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(14, -44 + earLift, 8, 12, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -24, 27, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const legSwing = player.grounded ? Math.sin(runCycle) * 7 : 4;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-9 + legSwing, -1, 6.5, 0, Math.PI * 2);
  ctx.arc(10 - legSwing, -1, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff9bb3";
  ctx.beginPath();
  ctx.ellipse(-14, -18, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(15, -18, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2d282b";
  if (state === "gameover") {
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.lineTo(-6, -23);
    ctx.lineTo(-12, -20);
    ctx.moveTo(13, -26);
    ctx.lineTo(7, -23);
    ctx.lineTo(13, -20);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-9, -23, 3.3, 0, Math.PI * 2);
    ctx.arc(10, -23, 3.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-10, -24.2, 1.2, 0, Math.PI * 2);
    ctx.arc(9, -24.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#2d282b";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (!player.grounded) {
    ctx.fillStyle = "#ff859b";
    ctx.arc(1, -17, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.arc(1, -18, 3.2, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();

  if (popBubble) {
    const alpha = Math.min(1, popBubble.timer / 0.15);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(player.x + 24, player.y - 68 - bounce);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#3b3538";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -18, 56, 26, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#264635";
    ctx.font = "800 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(popBubble.text, 4, -4);
    ctx.restore();
  }
}

function drawObstacles() {
  for (const obs of obstacles) {
    if (obs.kind === "log") {
      ctx.save();
      ctx.translate(obs.x, obs.y);

      ctx.fillStyle = "#9c6644";
      ctx.strokeStyle = "#4a2c18";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-obs.w / 2, -obs.h, obs.w, obs.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#7f4f24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -obs.h + 7);
      ctx.lineTo(-6, -7);
      ctx.moveTo(6, -obs.h + 9);
      ctx.lineTo(6, -6);
      ctx.stroke();

      ctx.fillStyle = "#6bbf59";
      ctx.beginPath();
      ctx.arc(-4, -obs.h - 2, 5, 0, Math.PI * 2);
      ctx.arc(3, -obs.h - 1, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else {
      const bobY = Math.sin(obs.wingPhase * 0.5) * obs.bobAmp;
      const flap = Math.sin(obs.wingPhase) * 8;

      ctx.save();
      ctx.translate(obs.x, obs.y + bobY);

      ctx.fillStyle = "#b59be8";
      ctx.strokeStyle = "#35244f";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(-20, -4 + flap * 0.4, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(20, -4 - flap * 0.4, 9, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7b5ea7";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.arc(-11, 4, 11, 0, Math.PI * 2);
      ctx.arc(11, 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffe66d";
      ctx.beginPath();
      ctx.arc(-6, -2, 4.2, 0, Math.PI * 2);
      ctx.arc(6, -2, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#221633";
      ctx.beginPath();
      ctx.arc(-5.5, -2, 1.8, 0, Math.PI * 2);
      ctx.arc(6.5, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffe66d";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7, 7);
      ctx.lineTo(-3, 5);
      ctx.lineTo(0, 8);
      ctx.lineTo(3, 5);
      ctx.lineTo(7, 7);
      ctx.stroke();

      ctx.restore();
    }
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawOverlay() {
  if (state === "ready") {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.strokeStyle = "#79b892";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(canvas.width / 2 - 260, 115, 520, 210, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#234232";
    ctx.textAlign = "center";
    ctx.font = "900 28px sans-serif";
    ctx.fillText(APP_TITLE, canvas.width / 2, 168);

    ctx.font = "600 16px sans-serif";
    ctx.fillStyle = "#39614b";
    ctx.fillText("낮은 나무는 점프, 날아오는 나쁜 녀석은 피하거나 웅크리기!", canvas.width / 2, 212);

    ctx.font = "800 19px sans-serif";
    ctx.fillStyle = "#2b7a4b";
    ctx.fillText("Space · ↑ · 화면 클릭으로 시작하기", canvas.width / 2, 272);
    ctx.restore();
  } else if (state === "gameover") {
    const currentMeters = Math.floor(distance);
    ctx.save();
    ctx.fillStyle = "rgba(32, 48, 39, 0.45)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#fffdf9";
    ctx.strokeStyle = "#79b892";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(canvas.width / 2 - 230, 118, 460, 220, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#234232";
    ctx.textAlign = "center";
    ctx.font = "900 30px sans-serif";
    ctx.fillText("앗! 부딪혔어요", canvas.width / 2, 170);

    ctx.font = "800 22px sans-serif";
    ctx.fillStyle = "#2b7a4b";
    ctx.fillText(`도달 거리: ${currentMeters}m  (최고 ${bestDistance}m)`, canvas.width / 2, 220);

    ctx.font = "700 17px sans-serif";
    ctx.fillStyle = "#4b6b59";
    ctx.fillText("Space · 클릭 또는 '다시 시작'으로 재도전", canvas.width / 2, 282);
    ctx.restore();
  }
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  update(dt);
  drawBackground();
  drawObstacles();
  drawChiikawa();
  drawParticles();
  drawOverlay();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
