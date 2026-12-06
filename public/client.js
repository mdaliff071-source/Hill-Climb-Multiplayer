const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const connection = document.getElementById("connection");
const positionText = document.getElementById("position");
const distanceText = document.getElementById("distance");

// PNG assets
const carImg = new Image();
const wheelImg = new Image();
const surfaceImg = new Image();

carImg.src = "car.png";
wheelImg.src = "wheel.png";
surfaceImg.src = "surface.png";

let ws, myId = null, players = [], x = 100, y = 0;
let speed = 0, angle = 0, gas = false, brake = false;
let lastSend = 0, cameraX = 0, name = "Racer";

function connect() {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  ws = new WebSocket(`${protocol}//${location.host}/ws`);

  ws.onopen = () => {
    connection.textContent = "Connected";
    connection.style.color = "#7dff9b";
    ws.send(JSON.stringify({type:"join", name}));
  };

  ws.onmessage = e => {
    try {
      const m = JSON.parse(e.data);
      if (m.type === "welcome") myId = m.id;
      if (m.type === "state") players = m.players || [];
    } catch {}
  };

  ws.onclose = () => {
    connection.textContent = "Disconnected - reconnecting";
    connection.style.color = "#ff8888";
    setTimeout(connect, 2500);
  };

  ws.onerror = () => ws.close();
}
// Connection starts when the player presses PLAY.

function terrain(px) {
  return 430 - Math.sin(px * .003) * 65
             - Math.sin(px * .008) * 22;
}

function resize() {
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(r.width * dpr));
  canvas.height = Math.max(1, Math.floor(r.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

function hold(id, setter) {
  const b = document.getElementById(id);
  b.addEventListener("pointerdown", e => {
    e.preventDefault();
    setter(true);
  });

  for (const ev of ["pointerup", "pointercancel", "pointerleave"])
    b.addEventListener(ev, () => setter(false));
}

hold("gas", v => gas = v);
hold("brake", v => brake = v);

addEventListener("keydown", e => {
  if (["ArrowRight","d","D"].includes(e.key)) gas = true;
  if (["ArrowLeft","a","A"].includes(e.key)) brake = true;
});

addEventListener("keyup", e => {
  if (["ArrowRight","d","D"].includes(e.key)) gas = false;
  if (["ArrowLeft","a","A"].includes(e.key)) brake = false;
});

// Draw one car body and two wheels using the same wheel PNG.
function drawCar(px, groundY, a, label) {
  ctx.save();
  ctx.translate(px, groundY - 15);
  ctx.rotate(a);

  // Wheels first: one PNG reused twice.
  if (wheelImg.complete && wheelImg.naturalWidth > 0) {
    ctx.drawImage(wheelImg, -22.5, 0, 15, 15);
    ctx.drawImage(wheelImg, 7.5, 0, 15, 15);
  } else {
    ctx.fillStyle = "#252c38";
    ctx.beginPath();
    ctx.arc(-15, 7.5, 7.5, 0, Math.PI * 2);
    ctx.arc(15, 7.5, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Car body above the wheels.
  if (carImg.complete && carImg.naturalWidth > 0) {
    ctx.drawImage(carImg, -25, -15, 50, 30);
  } else {
    ctx.fillStyle = "#ff3030";
    ctx.fillRect(-25, -15, 50, 30);
  }

  ctx.restore();

  ctx.fillStyle = "#172033";
  ctx.font = "12px Arial";
  ctx.textAlign = "center";
  ctx.fillText(label, px, groundY - 40);
}

// Draw ground below the surface.
function drawTerrain(w, h) {
  ctx.save();
  ctx.translate(-cameraX, 0);

  const start = Math.floor(cameraX / 70) * 70;
  const end = cameraX + w + 100;
  const step = 4;
  const roadDepth = 16;

  // Dirt below the road
  ctx.fillStyle = "#75401f";
  ctx.beginPath();
  ctx.moveTo(start, h);
  for (let px = start; px <= end; px += step) {
    ctx.lineTo(px, terrain(px) + roadDepth);
  }
  ctx.lineTo(end, h);
  ctx.closePath();
  ctx.fill();

  // Continuous textured road following the hills
  ctx.beginPath();
  for (let px = start; px <= end; px += step) {
    if (px === start) ctx.moveTo(px, terrain(px));
    else ctx.lineTo(px, terrain(px));
  }
  for (let px = end; px >= start; px -= step) {
    ctx.lineTo(px, terrain(px) + roadDepth);
  }
  ctx.closePath();

  if (surfaceImg.complete && surfaceImg.naturalWidth > 0) {
    ctx.save();
    ctx.clip();
    const pattern = ctx.createPattern(surfaceImg, "repeat");
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(start, 0, end - start, h);
    }
    ctx.restore();
  } else {
    ctx.strokeStyle = "#65b832";
    ctx.lineWidth = roadDepth;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let px = start; px <= end; px += step) {
      if (px === start) ctx.moveTo(px, terrain(px) + roadDepth / 2);
      else ctx.lineTo(px, terrain(px) + roadDepth / 2);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function frame(t) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dt = Math.min(.04, (t - (frame.last || t)) / 1000);
  frame.last = t;

  if (gas) speed += 260 * dt;
  if (brake) speed -= 300 * dt;

  speed *= Math.pow(.985, dt * 60);
  speed = Math.max(-90, Math.min(340, speed));
  x = Math.max(30, x + speed * dt);

  const ground = terrain(x);
  y = ground - 15;

  const slope = (terrain(x + 5) - terrain(x - 5)) / 10;
  angle = Math.atan(slope);
  cameraX = x - w * .32;

  ctx.clearRect(0, 0, w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#69c8f1");
  sky.addColorStop(1, "#d4f5ff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#fff2a6";
  ctx.beginPath();
  ctx.arc(w - 65, 65, 28, 0, Math.PI * 2);
  ctx.fill();

  drawTerrain(w, h);

  // Other connected players.
  for (const p of players) {
    if (p.id === myId) continue;
    const sx = p.x - cameraX;
    const otherGround = terrain(p.x);

    if (sx > -100 && sx < w + 100) {
      drawCar(sx, otherGround, p.angle || 0, p.name || "Racer");
    }
  }

  // Local player.
  drawCar(x - cameraX, ground, angle, name);

  positionText.textContent = `Players: ${players.length || 1}`;
  distanceText.textContent = `Distance: ${Math.floor(x / 10)} m`;

  // Keep the existing multiplayer message format.
  if (ws && ws.readyState === 1 && t - lastSend > 70) {
    lastSend = t;
    ws.send(JSON.stringify({
      type: "input",
      player: {x, y, angle, speed}
    }));
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);


/* MAIN MENU ACTIONS */
const playButton = document.getElementById("playGame");
const playerNameInput = document.getElementById("playerName");
const mainMenu = document.getElementById("mainMenu");

playButton.addEventListener("click", () => {
  const enteredName = playerNameInput.value.trim().slice(0, 16);
  name = enteredName || "Racer";
  playerNameInput.value = name;
  mainMenu.style.display = "none";
  playButton.disabled = true;
  connect();
});

document.getElementById("googleLogin").addEventListener("click", async () => {
  if (typeof window.firebaseGoogleSignIn === "function") {
    await window.firebaseGoogleSignIn();
  } else {
    alert("Firebase is still loading. Please try again.");
  }
});

document.getElementById("facebookLogin").addEventListener("click", () => {
  alert("Facebook login is not configured yet. You can play using your player name.");
});

playerNameInput.addEventListener("keydown", event => {
  if (event.key === "Enter") playButton.click();
});

window.addEventListener("firebase-user", event => {
  const user = event.detail;
  const profile = document.getElementById("googleProfile");
  const googleButton = document.getElementById("googleLogin");

  if (user) {
    name = (user.displayName || user.email || "Racer").slice(0, 16);
    playerNameInput.value = name;
    document.getElementById("googleAccountName").textContent =
      user.displayName || "Google User";
    document.getElementById("googleAccountEmail").textContent =
      user.email || "";
    profile.hidden = false;
    googleButton.hidden = true;
  } else {
    profile.hidden = true;
    googleButton.hidden = false;
  }
});

document.getElementById("googleLogout").addEventListener("click", () => {
  if (window.firebaseGoogleSignOut) window.firebaseGoogleSignOut();
});

const fullscreenButton = document.getElementById("fullscreenToggle");
fullscreenButton.addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    alert("Fullscreen is not supported by this browser.");
  }
});

document.addEventListener("fullscreenchange", () => {
  fullscreenButton.textContent = document.fullscreenElement
    ? "✕ Exit Fullscreen" : "⛶ Fullscreen";
});
