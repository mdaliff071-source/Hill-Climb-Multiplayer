const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const connection = document.getElementById("connection");
const positionText = document.getElementById("position");
const distanceText = document.getElementById("distance");

// PNG assets
const surfaceImg=new Image(),carsImg=new Image(),coinImg=new Image();
surfaceImg.src="surface.png";carsImg.src="cars.png";coinImg.src="coin.png";
const stageNames=["Green Hills","Desert Run","Snow Peaks","Lava Ridge","Night Valley"];
const stageDescriptions=["Rolling green slopes and sunny skies.","Warm dunes and long desert climbs.","Icy peaks with pale blue skies.","Glowing ridges beneath a volcanic sunset.","A quiet night run under a blue moon."];
const carNames=["RED BUGGY","BLUE PICKUP","YELLOW RALLY","GREEN MONSTER","PURPLE X-RACER"];
const stagePreview=document.getElementById("stagePreview"),stagePreviewName=document.getElementById("stagePreviewName"),stagePreviewDescription=document.getElementById("stagePreviewDescription"),carPreview=document.getElementById("carPreview"),carPreviewName=document.getElementById("carPreviewName");
function updateGaragePreview(){stagePreview.dataset.stage=String(stageIndex);stagePreviewName.textContent=stageNames[stageIndex];stagePreviewDescription.textContent=stageDescriptions[stageIndex];carPreview.style.backgroundPosition=(carIndex*25)+"% center";carPreviewName.textContent=carNames[carIndex];carPreview.setAttribute("aria-label",carNames[carIndex]+" preview");}
const stageSelect=document.getElementById("stageSelect"),carSelect=document.getElementById("carSelect");
let stageIndex=Math.max(0,Math.min(4,Number(localStorage.getItem("hcm_stage")||0)));
let carIndex=Math.max(0,Math.min(4,Number(localStorage.getItem("hcm_car")||0)));
stageSelect.value=String(stageIndex);carSelect.value=String(carIndex);updateGaragePreview();
let coinBalance=Math.max(0,Number(localStorage.getItem("hcm_coins")||0));
let collectedCoinIds=new Set(JSON.parse(localStorage.getItem("hcm_collected_"+stageIndex)||"[]"));
const coinCountText=document.getElementById("coinCount"),stageNameText=document.getElementById("stageName");
coinCountText.textContent="🪙 "+coinBalance;stageNameText.textContent=stageNames[stageIndex];
stageSelect.addEventListener("change",()=>{stageIndex=Number(stageSelect.value)||0;localStorage.setItem("hcm_stage",String(stageIndex));collectedCoinIds=new Set(JSON.parse(localStorage.getItem("hcm_collected_"+stageIndex)||"[]"));stageNameText.textContent=stageNames[stageIndex];updateGaragePreview();x=100;speed=0;angle=0;fuel=100;gameOver=false;stageComplete=false;collectedFuelIds.clear();gameOverlay.hidden=true;document.getElementById("gameOverlayTitle").textContent="OUT OF FUEL";document.getElementById("gameOverlayText").textContent="Collect fuel cans to keep driving.";document.getElementById("restartGame").textContent="RESTART";updateFuelHud();});
carSelect.addEventListener("change",()=>{carIndex=Number(carSelect.value)||0;localStorage.setItem("hcm_car",String(carIndex));updateGaragePreview();});

let ws, myId = null, players = [], x = 100, y = 0, pingTimer = null, pingStarted = 0;
let speed = 0, angle = 0, gas = false, brake = false, fuel = 100, gameOver = false, stageComplete = false;
const finishX=5200,stageProgress=document.getElementById("stageProgress");
const fuelBar=document.getElementById("fuelBar"),fuelText=document.getElementById("fuelText"),gameOverlay=document.getElementById("gameOverlay");
const collectedFuelIds=new Set();
function updateFuelHud(){fuelBar.value=fuel;fuelText.textContent=Math.ceil(fuel)+"%";fuelBar.classList.toggle("low-fuel",fuel<=25);}
let lastSend = 0, cameraX = 0, name = "Racer";

function connect() {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  ws = new WebSocket(`${protocol}//${location.host}/ws`);

  ws.onopen = () => {
    connection.textContent = "Connected";
    if(pingTimer)clearInterval(pingTimer);
    pingTimer=setInterval(()=>{if(ws&&ws.readyState===1){pingStarted=performance.now();ws.send(JSON.stringify({type:"ping",sent:pingStarted}));}},2000);
    connection.style.color = "#7dff9b";
    ws.send(JSON.stringify({type:"join",name,carIndex,stageIndex}));
  };

  ws.onmessage = e => {
    try {
      const m = JSON.parse(e.data);
      if (m.type === "welcome") myId = m.id;
      if (m.type === "state") players = m.players || [];
      if (m.type === "pong" && pingStarted){const ping=Math.max(0,Math.round(performance.now()-pingStarted));document.getElementById("ping").textContent="Ping: "+ping+" ms";pingStarted=0;}
    } catch {}
  };

  ws.onclose = () => {
    if(pingTimer){clearInterval(pingTimer);pingTimer=null;}
    connection.textContent = "Disconnected - reconnecting";
    connection.style.color = "#ff8888";
    setTimeout(connect, 2500);
  };

  ws.onerror = () => ws.close();
}
// Connection starts when the player presses PLAY.

function terrain(px){
 if(stageIndex===1)return 435-Math.sin(px*.0024)*42-Math.sin(px*.006)*13;
 if(stageIndex===2)return 410-Math.sin(px*.002)*75-Math.sin(px*.006)*28;
 if(stageIndex===3)return 440-Math.sin(px*.004)*88-Math.sin(px*.009)*15;
 if(stageIndex===4)return 425-Math.sin(px*.0028)*60-Math.sin(px*.011)*20;
 return 430-Math.sin(px*.003)*65-Math.sin(px*.008)*22;
}
const stageThemes=[
 {sky1:"#69c8f1",sky2:"#d4f5ff",dirt1:"#87502b",dirt2:"#63351f",sun:"#fff2a6",filter:"none",edge:"#a5e85b"},
 {sky1:"#f5bd75",sky2:"#ffe7b7",dirt1:"#bd8545",dirt2:"#80502c",sun:"#fff0a6",filter:"sepia(.55) saturate(1.4)",edge:"#d5b56b"},
 {sky1:"#b9e6f8",sky2:"#f4fbff",dirt1:"#b8c9d1",dirt2:"#718c9d",sun:"#fff",filter:"grayscale(1) brightness(1.55)",edge:"#e8fbff"},
 {sky1:"#572f52",sky2:"#ed7950",dirt1:"#63343b",dirt2:"#281d2c",sun:"#ffb04d",filter:"hue-rotate(115deg) saturate(1.7)",edge:"#ff9b45"},
 {sky1:"#101c3b",sky2:"#354b76",dirt1:"#51456c",dirt2:"#211e3d",sun:"#d9e7ff",filter:"hue-rotate(35deg) brightness(.8)",edge:"#83a8ff"}
];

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

// Draw one of five cars from the transparent sprite sheet.
function drawCar(px,groundY,a,label,selectedCar=0){
 ctx.save();ctx.translate(px,groundY-16);ctx.rotate(a);
 const index=Math.max(0,Math.min(4,Number(selectedCar)||0));
 if(carsImg.complete&&carsImg.naturalWidth>=400)ctx.drawImage(carsImg,index*80,0,80,64,-36,-28,72,58);
 else{ctx.fillStyle=["#e33b32","#1687e8","#ffd12e","#6bdc32","#a64de8"][index];ctx.fillRect(-28,-20,56,25);}
 ctx.restore();ctx.fillStyle="#172033";ctx.font="12px Arial";ctx.textAlign="center";ctx.fillText(label,px,groundY-48);
}

// Draw terrain with the curved surface PNG.
function drawTerrain(w, h) {
  ctx.save();
  ctx.translate(-cameraX, 0);

  // Sample a continuous terrain shape at small intervals.
  const start = Math.floor(cameraX / 4) * 4;
  const end = cameraX + w + 20;
  const step = 4;

  // Continuous dirt body beneath the road.
  ctx.beginPath();
  ctx.moveTo(start, h + 80);
  for (let px = start; px <= end; px += step) {
    ctx.lineTo(px, terrain(px) + 12);
  }
  ctx.lineTo(end, h + 80);
  ctx.closePath();

  const theme=stageThemes[stageIndex];
  const dirt=ctx.createLinearGradient(0,420,0,h+80);
  dirt.addColorStop(0,theme.dirt1);dirt.addColorStop(1,theme.dirt2);
  ctx.fillStyle = dirt;
  ctx.fill();

  // Draw surface.png in short pieces, rotating each piece to follow
  // the local slope. This makes the texture bend with the road instead
  // of repeating as a flat horizontal strip.
  if (surfaceImg.complete && surfaceImg.naturalWidth > 0) {
    const imageWidth = surfaceImg.naturalWidth;
    const imageHeight = surfaceImg.naturalHeight;
    for (let px = start; px < end; px += step) {
      const segmentWidth = Math.min(step, end - px);
      const slope = (terrain(px + 2) - terrain(px - 2)) / 4;
      const rotation = Math.atan(slope);
      const sourceX = ((Math.floor(px / step) * step) % imageWidth + imageWidth) % imageWidth;
      const sourceWidth = Math.min(segmentWidth, imageWidth - sourceX);

      ctx.save();
      ctx.translate(px, terrain(px));
      ctx.rotate(rotation);
      ctx.filter=theme.filter;
      ctx.drawImage(surfaceImg,sourceX,0,sourceWidth,imageHeight,0,-1,sourceWidth+1,imageHeight+4);
      ctx.filter="none";
      ctx.restore();

      // Handle the rare source-image wrap at the end of the PNG.
      if (sourceWidth < segmentWidth) {
        ctx.save();
        ctx.translate(px + sourceWidth, terrain(px + sourceWidth));
        ctx.rotate(rotation);
        ctx.filter=theme.filter;
        ctx.drawImage(surfaceImg,0,0,segmentWidth-sourceWidth,imageHeight,0,-1,segmentWidth-sourceWidth+1,imageHeight+4);
        ctx.filter="none";
        ctx.restore();
      }
    }
  } else {
    ctx.strokeStyle = "#62b832";
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let px = start; px <= end; px += step) {
      if (px === start) ctx.moveTo(px, terrain(px));
      else ctx.lineTo(px, terrain(px));
    }
    ctx.stroke();
  }

  // Small highlight on the grass edge.
  ctx.beginPath();
  for (let px = start; px <= end; px += step) {
    if (px === start) ctx.moveTo(px, terrain(px) - 1);
    else ctx.lineTo(px, terrain(px) - 1);
  }
  ctx.strokeStyle=stageThemes[stageIndex].edge;
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.restore();
}
function frame(t) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dt = Math.min(.04, (t - (frame.last || t)) / 1000);
  frame.last = t;

  if (!gameOver && gas && fuel>0){speed += 260 * dt;fuel=Math.max(0,fuel-1.35*dt);}
  if (!gameOver && brake) speed -= 300 * dt;
  if(fuel<=0&&!gameOver&&!stageComplete){gameOver=true;gas=false;brake=false;gameOverlay.hidden=false;document.getElementById("gameOverlayTitle").textContent="OUT OF FUEL";document.getElementById("gameOverlayText").textContent="Collect fuel cans to keep driving.";document.getElementById("restartGame").textContent="RESTART";}
  if(x>=finishX&&!gameOver&&!stageComplete){stageComplete=true;gas=false;brake=false;speed=0;gameOverlay.hidden=false;document.getElementById("gameOverlayTitle").textContent="STAGE CLEARED!";document.getElementById("gameOverlayText").textContent=stageNames[stageIndex]+" completed. Ready for the next track?";document.getElementById("restartGame").textContent="NEXT STAGE";}

  speed *= Math.pow(.985, dt * 60);
  speed = Math.max(-90, Math.min(340, speed));
  x = Math.max(30, x + speed * dt);

  // Two wheel contact samples, like a simple 2D shape-based vehicle.
  // The chassis sits over the average wheel height and follows their slope.
  const rearWheelGround = terrain(x - 15);
  const frontWheelGround = terrain(x + 15);
  const ground = (rearWheelGround + frontWheelGround) * 0.5;
  y = ground - 15;

  const wheelSlope = (frontWheelGround - rearWheelGround) / 30;
  const targetAngle = Math.max(-0.42, Math.min(0.42, Math.atan(wheelSlope)));
  angle += (targetAngle - angle) * (1 - Math.exp(-dt * 8));
  cameraX = x - w * .32;

  ctx.clearRect(0, 0, w, h);

  const theme=stageThemes[stageIndex];
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,theme.sky1);sky.addColorStop(1,theme.sky2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle=theme.sun;
  ctx.beginPath();
  ctx.arc(w - 65, 65, 28, 0, Math.PI * 2);
  ctx.fill();

  drawTerrain(w, h);
  stageProgress.value=Math.min(100,(x/finishX)*100);
  const finishScreenX=finishX-cameraX;
  if(finishScreenX>-20&&finishScreenX<w+20){ctx.save();ctx.translate(finishScreenX,terrain(finishX));ctx.fillStyle="#f5f5f5";ctx.fillRect(-2,-92,4,92);for(let row=0;row<6;row++)for(let col=0;col<4;col++){ctx.fillStyle=(row+col)%2?"#fff":"#202633";ctx.fillRect(2+col*9,-90+row*9,9,9);}ctx.restore();}

  // Other connected players.
  for (const p of players) {
    if (p.id === myId) continue;
    const sx = p.x - cameraX;
    const otherGround = terrain(p.x);

    if (sx > -100 && sx < w + 100) {
      if ((p.stageIndex || 0) === stageIndex) drawCar(sx,otherGround,p.angle||0,p.name||"Racer",p.carIndex||0);
    }
  }

  // Local player.
  drawCar(x-cameraX,ground,angle,name,carIndex);
  // Fuel cans refill the tank.
  for(let i=0;i<5;i++){
   const canX=900+i*900;if(collectedFuelIds.has(i))continue;
   const canY=terrain(canX)-35;
   if(Math.abs(x-canX)<28){collectedFuelIds.add(i);fuel=Math.min(100,fuel+32);continue;}
   const sx=canX-cameraX;if(sx>-25&&sx<w+25){ctx.save();ctx.translate(sx,canY);ctx.fillStyle="#e94c43";ctx.fillRect(-8,-12,16,20);ctx.fillStyle="#ffd66b";ctx.fillRect(-4,-16,8,5);ctx.fillStyle="#fff3d2";ctx.fillRect(-4,-5,8,7);ctx.restore();}
  }
  updateFuelHud();

  // Twenty collectible coins per stage; collected coins stay saved.
  for(let i=0;i<20;i++){
   const coinX=320+i*240;if(collectedCoinIds.has(i))continue;
   const coinY=terrain(coinX)-42;
   if(Math.abs(x-coinX)<25){collectedCoinIds.add(i);coinBalance++;localStorage.setItem("hcm_coins",String(coinBalance));localStorage.setItem("hcm_collected_"+stageIndex,JSON.stringify([...collectedCoinIds]));coinCountText.textContent="🪙 "+coinBalance;continue;}
   const screenX=coinX-cameraX;
   if(screenX>-30&&screenX<w+30&&coinImg.complete&&coinImg.naturalWidth>0)ctx.drawImage(coinImg,screenX-13,coinY-13,26,26);
  }

  positionText.textContent = `Players: ${players.filter(p => (p.stageIndex || 0) === stageIndex).length || 1}`;
  distanceText.textContent = `Distance: ${Math.floor(x / 10)} m`;

  // Keep the existing multiplayer message format.
  if (ws && ws.readyState === 1 && t - lastSend > 70) {
    lastSend = t;
    ws.send(JSON.stringify({
      type: "input",
      player: {x, y, angle, speed, carIndex, stageIndex}
    }));
  }

  requestAnimationFrame(frame);
}

document.getElementById("restartGame").addEventListener("click",()=>{if(stageComplete){stageIndex=(stageIndex+1)%stageNames.length;stageSelect.value=String(stageIndex);stageSelect.dispatchEvent(new Event("change"));return;}x=100;y=0;speed=0;angle=0;fuel=100;gameOver=false;gas=false;brake=false;collectedFuelIds.clear();gameOverlay.hidden=true;updateFuelHud();});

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
