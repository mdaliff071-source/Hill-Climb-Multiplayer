const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", {alpha:false, desynchronized:true});
const connection = document.getElementById("connection");
const positionText = document.getElementById("position");
const distanceText = document.getElementById("distance");

// PNG assets
const surfaceImg=new Image(),carsImg=new Image(),coinImg=new Image(),lavaFramesImg=new Image(),moonlanderImg=new Image(),mountainImg=new Image(),cloudImg=new Image(),fuelCanImg=new Image();
const gasButtonImg=new Image(),brakeButtonImg=new Image(),boostButtonImg=new Image();
gasButtonImg.src="ui-assets/button_gas_texture.png";brakeButtonImg.src="ui-assets/button_brake_texture.png";boostButtonImg.src="ui-assets/button_boost_texture.png";
const uiAssets={};
for(const [key,file] of Object.entries({nightSky:"background_night_sky.png",mountains:"background_mountains.png",moon:"night_moon.png",grass:"ground_grass_tile.png",snow:"ground_snow_tile.png",lava:"ground_lava_tile.png",purple:"ground_purple_tile.png",water:"ground_water_tile.png",coinPickup:"coin_pickup.png",fuelPickup:"fuel_pickup.png"})){
 const img=new Image();img.src="ui-assets/"+file;uiAssets[key]=img;
}
const cloudAssets=["cloud_1.png","cloud_2.png","cloud_3.png","cloud_4.png"].map(file=>{const img=new Image();img.src="ui-assets/"+file;return img;});
const groundPatterns={};
for(const key of ["grass","snow","lava","purple","water"])uiAssets[key].onload=()=>{groundPatterns[key]=ctx.createPattern(uiAssets[key],"repeat");};

function applyControlPng(buttonId,img){const button=document.getElementById(buttonId);if(button&&img){button.style.backgroundImage=`url("${img.src}")`;button.style.backgroundRepeat="no-repeat";button.style.backgroundPosition="center";button.style.backgroundSize="contain";button.style.backgroundColor="transparent";}}
for(const [id,img] of [["gas",gasButtonImg],["brake",brakeButtonImg],["boost",boostButtonImg]]){img.onload=()=>applyControlPng(id,img);applyControlPng(id,img);}
surfaceImg.src="surface.png";carsImg.src="cars.png";coinImg.src="coin.png";moonlanderImg.src="moonlander.png?v=moonlander-png-1";mountainImg.src="mountain.png";cloudImg.src="cloud.png";fuelCanImg.src="fuel_can.png";
lavaFramesImg.onload=()=>console.info("Lava sprite loaded:",lavaFramesImg.naturalWidth+"x"+lavaFramesImg.naturalHeight);
lavaFramesImg.onerror=()=>console.error("Lava sprite failed to load: lava_frames.jpg");
lavaFramesImg.src="lava_frames.jpg?v=lava-flow-3";
let lavaSplit={frame_width:64,frame_height:64,frames:4,frame_duration_ms:180,scroll_speed:0.035,tile_width:150,tile_height:145};
fetch("lava-frame.split?v=lava-flow-3").then(r=>r.ok?r.text():"").then(raw=>{for(const line of raw.split(/\r?\n/)){const p=line.split("=");if(p.length===2&&p[0].trim() in lavaSplit){const n=Number(p[1]);if(Number.isFinite(n)&&n>0)lavaSplit[p[0].trim()]=n;}}}).catch(()=>{});
let roadPattern=null;
surfaceImg.onload=()=>{roadPattern=ctx.createPattern(surfaceImg,"repeat");};
const stageNames=["Green Hills","Desert Run","Snow Peaks","Lava Ridge","Night Valley"];
const stageDescriptions=["Rolling green slopes and sunny skies.","Warm dunes and long desert climbs.","Icy peaks with pale blue skies.","Glowing ridges beneath a volcanic sunset.","A quiet night run under a blue moon."];
const carNames=["RED BUGGY","BLUE PICKUP","YELLOW RALLY","GREEN MONSTER","PURPLE X-RACER","MOONLANDER"];
const stagePreview=document.getElementById("stagePreview"),stagePreviewName=document.getElementById("stagePreviewName"),stagePreviewDescription=document.getElementById("stagePreviewDescription"),carPreview=document.getElementById("carPreview"),carPreviewName=document.getElementById("carPreviewName");
function updateGaragePreview(){stagePreview.dataset.stage=String(stageIndex);stagePreviewName.textContent=stageNames[stageIndex];stagePreviewDescription.textContent=stageDescriptions[stageIndex];if(carIndex===5){carPreview.style.backgroundImage="url(\\\"moonlander.png?v=moonlander-png-1\\\")";carPreview.style.backgroundSize="contain";carPreview.style.backgroundPosition="center";carPreview.style.backgroundRepeat="no-repeat";}else{carPreview.style.backgroundImage="url(\\\"cars.png\\\")";carPreview.style.backgroundSize="500% 100%";carPreview.style.backgroundPosition=(carIndex*25)+"% center";carPreview.style.backgroundRepeat="no-repeat";}carPreviewName.textContent=carNames[carIndex];carPreview.setAttribute("aria-label",carNames[carIndex]+" preview");}
const stageSelect=document.getElementById("stageSelect"),carSelect=document.getElementById("carSelect");
let stageIndex=Math.max(0,Math.min(4,Number(localStorage.getItem("hcm_stage")||0)));
let carIndex=Math.max(0,Math.min(5,Number(localStorage.getItem("hcm_car")||0)));
stageSelect.value=String(stageIndex);carSelect.value=String(carIndex);updateGaragePreview();
const boostButton=document.getElementById("boost");let boostHeld=false,verticalVelocity=0;
function updateBoostVisibility(){boostButton.hidden=carIndex!==5;if(carIndex!==5){boostHeld=false;verticalVelocity=0;}}
updateBoostVisibility();
let coinBalance=Math.max(0,Number(localStorage.getItem("hcm_coins")||0));
let collectedCoinIds=new Set(JSON.parse(localStorage.getItem("hcm_collected_"+stageIndex)||"[]"));
const coinCountText=document.getElementById("coinCount"),stageNameText=document.getElementById("stageName");
coinCountText.textContent=String(coinBalance);stageNameText.textContent=stageNames[stageIndex];
stageSelect.addEventListener("change",()=>{stageIndex=Number(stageSelect.value)||0;localStorage.setItem("hcm_stage",String(stageIndex));collectedCoinIds=new Set(JSON.parse(localStorage.getItem("hcm_collected_"+stageIndex)||"[]"));stageNameText.textContent=stageNames[stageIndex];updateGaragePreview();x=100;y=terrain(x)-45;verticalVelocity=0;speed=0;angle=0;fuel=100;gameOver=false;stageComplete=false;collectedFuelIds.clear();gameOverlay.hidden=true;document.getElementById("gameOverlayTitle").textContent="OUT OF FUEL";document.getElementById("gameOverlayText").textContent="Collect fuel cans to keep driving.";document.getElementById("restartGame").textContent="RESTART";updateFuelHud();});
carSelect.addEventListener("change",()=>{carIndex=Number(carSelect.value)||0;localStorage.setItem("hcm_car",String(carIndex));updateGaragePreview();updateBoostVisibility();y=terrain(x)-45;});

let ws, myId = null, players = [], remotePlayers = new Map(), x = 100, y = 0, pingTimer = null, pingStarted = 0;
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
      if (m.type === "state") {
        players = m.players || [];
        const seen = new Set();
        for (const p of players) {
          if (p.id === myId) continue;
          seen.add(p.id);
          const old = remotePlayers.get(p.id);
          if (old) {
            old.targetX = Number(p.x) || 0;
            old.targetAngle = Number(p.angle) || 0;
            old.targetY = Number(p.y) || 0;
            old.name = p.name || "Racer";
            old.carIndex = p.carIndex || 0;
            old.stageIndex = p.stageIndex || 0;
          } else {
            const px = Number(p.x) || 0;
            remotePlayers.set(p.id, {x:px,targetX:px,y:Number(p.y)||0,targetY:Number(p.y)||0,angle:Number(p.angle)||0,targetAngle:Number(p.angle)||0,name:p.name||"Racer",carIndex:p.carIndex||0,stageIndex:p.stageIndex||0});
          }
        }
        for (const id of remotePlayers.keys()) if (!seen.has(id)) remotePlayers.delete(id);
      }
      if (m.type === "chat") {
        if (m.fromId !== myId) addChatMessage(m.name, m.text);
      }
      if (m.type === "chat-history" && Array.isArray(m.messages)) {
        chatMessages.replaceChildren();
        if (!m.messages.length) addChatMessage("SYSTEM","Room chat · Say hello!");
        for (const item of m.messages) addChatMessage(item.name,item.text);
      }
      if (m.type === "chat-ack") {
        const status=document.getElementById("chatStatus");
        if(status) status.textContent="Sent · delivered to "+Math.max(0,(m.delivered||1)-1)+" other player(s)";
      }
      if (m.type === "chat-error") {
        const status=document.getElementById("chatStatus");
        if(status) status.textContent=m.message;
      }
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
 // Keep the road and car above the touch controls on short landscape/split-screen viewports.
 const viewHeight=canvas.clientHeight||650;
 const baseY=Math.min(430,Math.max(240,viewHeight*.62));
 const scale=Math.min(1,viewHeight/650);
 if(stageIndex===1)return baseY+5-Math.sin(px*.0024)*42*scale-Math.sin(px*.006)*13*scale;
 if(stageIndex===2)return baseY-20-Math.sin(px*.002)*75*scale-Math.sin(px*.006)*28*scale;
 if(stageIndex===3)return baseY+10-Math.sin(px*.004)*88*scale-Math.sin(px*.009)*15*scale;
 if(stageIndex===4)return baseY-5-Math.sin(px*.0028)*60*scale-Math.sin(px*.011)*20*scale;
 return baseY-Math.sin(px*.003)*65*scale-Math.sin(px*.008)*22*scale;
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
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  canvas.width = Math.max(1, Math.floor(r.width * dpr));
  canvas.height = Math.max(1, Math.floor(r.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

function hold(id, setter) {
  const b = document.getElementById(id);
  if (!b) { console.error("Missing control button:", id); return; }
  b.disabled = false;
  b.addEventListener("pointerdown", e => {
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    setter(true);
  }, {passive:false});
  const release = () => setter(false);
  b.addEventListener("pointerup", release);
  b.addEventListener("pointercancel", release);
  b.addEventListener("lostpointercapture", release);
  // Touch fallback for older Android WebViews that miss pointer events.
  b.addEventListener("touchstart", e => { e.preventDefault(); setter(true); }, {passive:false});
  b.addEventListener("touchend", release);
  b.addEventListener("touchcancel", release);
  window.addEventListener("blur", release);
}

hold("gas", v => gas = v);
hold("brake", v => brake = v);
hold("boost", v => boostHeld = v);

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
 if(Number(selectedCar)===5){ctx.save();ctx.translate(px,groundY);ctx.rotate(a*.25);if(moonlanderImg.complete&&moonlanderImg.naturalWidth>0){ctx.drawImage(moonlanderImg,-67,-52,134,78);}else{ctx.fillStyle="#d9e1e8";ctx.fillRect(-25,-20,50,35);}if(boostHeld){ctx.fillStyle="#ff9d32";ctx.beginPath();ctx.moveTo(-48,17);ctx.lineTo(-37,43+Math.sin(performance.now()*.03)*7);ctx.lineTo(-26,17);ctx.fill();ctx.fillStyle="#fff0a0";ctx.beginPath();ctx.moveTo(-43,18);ctx.lineTo(-37,34+Math.sin(performance.now()*.03)*5);ctx.lineTo(-31,18);ctx.fill();}ctx.restore();ctx.fillStyle="#172033";ctx.font="12px Arial";ctx.textAlign="center";ctx.fillText(label,px,groundY-59);return;}
 ctx.save();ctx.translate(px,groundY-16);ctx.rotate(a);
 const index=Math.max(0,Math.min(4,Number(selectedCar)||0));
 if(carsImg.complete&&carsImg.naturalWidth>=400)ctx.drawImage(carsImg,index*80,0,80,64,-36,-28,72,58);
 else{ctx.fillStyle=["#e33b32","#1687e8","#ffd12e","#6bdc32","#a64de8"][index];ctx.fillRect(-28,-20,56,25);}
 ctx.restore();ctx.fillStyle="#172033";ctx.font="12px Arial";ctx.textAlign="center";ctx.fillText(label,px,groundY-48);
}

// Draw terrain with the curved surface PNG.
function drawTerrain(w, h) {
  const theme=stageThemes[stageIndex];
  const start=Math.floor(cameraX/24)*24;
  const end=cameraX+w+24;
  const step=24;
  const screenX=worldX=>worldX-cameraX;

  // Fill the dirt below the complete rolling track.
  ctx.beginPath();
  ctx.moveTo(screenX(start),h+80);
  for(let px=start;px<=end;px+=step)ctx.lineTo(screenX(px),terrain(px)+12);
  ctx.lineTo(screenX(end),h+80);
  ctx.closePath();
  const dirt=ctx.createLinearGradient(0,420,0,h+80);
  dirt.addColorStop(0,theme.dirt1);
  dirt.addColorStop(1,theme.dirt2);
  ctx.fillStyle=dirt;
  ctx.fill();
  const groundKey=stageIndex===2?"snow":stageIndex===3?"lava":stageIndex===4?"purple":"grass";
  const groundPattern=groundPatterns[groundKey];
  if(groundPattern){
    ctx.save();ctx.beginPath();ctx.moveTo(screenX(start),h+80);
    for(let px=start;px<=end;px+=step)ctx.lineTo(screenX(px),terrain(px)+12);
    ctx.lineTo(screenX(end),h+80);ctx.closePath();ctx.clip();
    ctx.globalAlpha=stageIndex===3?.34:.48;ctx.fillStyle=groundPattern;ctx.fillRect(screenX(start),0,end-start,h+80);ctx.restore();
  }

  // Rotate short surface-texture pieces to follow each slope.
  if(surfaceImg.complete && surfaceImg.naturalWidth>0){
    for(let px=start;px<end;px+=step){
      const next=Math.min(px+step,end);
      const y1=terrain(px),y2=terrain(next);
      const dx=next-px,dy=y2-y1;
      const length=Math.hypot(dx,dy)+2;
      const midX=(px+next)*0.5-cameraX;
      const midY=(y1+y2)*0.5;
      ctx.save();
      ctx.translate(midX,midY);
      ctx.rotate(Math.atan2(dy,dx));
      ctx.drawImage(surfaceImg,-length*0.5,-5,length,11);
      ctx.restore();
    }
  } else {
    ctx.beginPath();
    for(let px=start;px<=end;px+=step){
      if(px===start)ctx.moveTo(screenX(px),terrain(px));
      else ctx.lineTo(screenX(px),terrain(px));
    }
    ctx.lineJoin="round";
    ctx.lineCap="round";
    ctx.lineWidth=11;
    ctx.strokeStyle=theme.edge;
    ctx.stroke();
  }

  // Thin colored lip follows the same rolling terrain curve.
  ctx.beginPath();
  for(let px=start;px<=end;px+=step){
    if(px===start)ctx.moveTo(screenX(px),terrain(px)-1);
    else ctx.lineTo(screenX(px),terrain(px)-1);
  }
  ctx.strokeStyle=theme.edge;
  ctx.lineWidth=2;
  ctx.lineJoin="round";
  ctx.stroke();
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
  const wheelSlope = (frontWheelGround - rearWheelGround) / 30;
  const targetAngle = Math.max(-0.42, Math.min(0.42, Math.atan(wheelSlope)));
  if(carIndex===5){verticalVelocity+=420*dt;if(boostHeld&&!gameOver&&fuel>0){verticalVelocity-=850*dt;fuel=Math.max(0,fuel-.65*dt);}y+=verticalVelocity*dt;if(y>ground-48){y=ground-48;verticalVelocity=0;}angle+=((boostHeld?0:targetAngle)-angle)*(1-Math.exp(-dt*5));}else{y=ground-15;verticalVelocity=0;angle+=(targetAngle-angle)*(1-Math.exp(-dt*8));}
  cameraX = x - w * .32;

  ctx.clearRect(0, 0, w, h);

  const theme=stageThemes[stageIndex],night=stageIndex===4;
  const skyImage=night?uiAssets.nightSky:null;
  if(skyImage&&skyImage.complete&&skyImage.naturalWidth>0)ctx.drawImage(skyImage,0,0,w,h);
  else{const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,theme.sky1);sky.addColorStop(1,theme.sky2);ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);}
  ctx.save();ctx.globalAlpha=.9;
  for(let i=-1;i<Math.ceil(w/190)+3;i++){
    const img=cloudAssets[(i+cloudAssets.length*4)%cloudAssets.length],cw=92+((i%3)+3)%3*18,ch=cw*.52,offset=(t*.009)%(cw*2);
    if(img&&img.complete&&img.naturalWidth>0)ctx.drawImage(img,i*190-offset+(i%2)*42,h*.10+((i+4)%3)*h*.045,cw,ch);
    else if(cloudImg.complete&&cloudImg.naturalWidth>0)ctx.drawImage(cloudImg,i*190-offset,h*.13,cw,ch);
  }
  ctx.restore();
  const mountainAsset=uiAssets.mountains;
  if(mountainAsset&&mountainAsset.complete&&mountainAsset.naturalWidth>0){
    ctx.save();ctx.globalAlpha=.94;const mw=Math.max(240,Math.min(360,mountainAsset.naturalWidth)),mh=mw*mountainAsset.naturalHeight/mountainAsset.naturalWidth,mo=(cameraX*.10)%mw;
    for(let i=-1;i<Math.ceil(w/mw)+2;i++)ctx.drawImage(mountainAsset,i*mw-mo,h*.42,mw,mh);ctx.restore();
  }else if(mountainImg.complete&&mountainImg.naturalWidth>0){
    ctx.save();ctx.globalAlpha=.92;const mw=256,mh=224,mo=(cameraX*.12)%mw;
    for(let i=-1;i<Math.ceil(w/mw)+2;i++)ctx.drawImage(mountainImg,i*mw-mo,h*.43,mw,mh);ctx.restore();
  }
  if(night&&uiAssets.moon.complete&&uiAssets.moon.naturalWidth>0)ctx.drawImage(uiAssets.moon,w-112,28,64,64);
  else{ctx.fillStyle=theme.sun;ctx.beginPath();ctx.arc(w-65,65,28,0,Math.PI*2);ctx.fill();}

  drawTerrain(w, h);
  if(stageIndex===3){
    ctx.save();
    ctx.beginPath();
    const cs=Math.floor(cameraX/24)*24;
    ctx.moveTo(0,h+80);
    for(let wx=cs;wx<=cameraX+w+24;wx+=24)ctx.lineTo(wx-cameraX,terrain(wx)+14);
    ctx.lineTo(w,h+80);
    ctx.closePath();
    ctx.clip();
    const lavaGradient=ctx.createLinearGradient(0,h*0.55,0,h+80);
    lavaGradient.addColorStop(0,"#ff8a24");
    lavaGradient.addColorStop(0.35,"#d92d12");
    lavaGradient.addColorStop(1,"#260b13");
    ctx.fillStyle=lavaGradient;
    ctx.fillRect(0,0,w,h+80);
    for(let k=0;k<Math.ceil(w/72)+2;k++){
      const lx=((k*72-(t*0.09)%72)+w+72)% (w+72)-36;
      const ly=h*0.74+Math.sin(t*0.002+k*1.7)*24;
      ctx.strokeStyle=k%2?"rgba(255,190,55,.85)":"rgba(255,65,12,.9)";
      ctx.lineWidth=5+(k%3)*2;
      ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(lx+42,ly-10+Math.sin(t*0.003+k)*8);ctx.stroke();
    }
    if(lavaFramesImg.complete&&lavaFramesImg.naturalWidth>=lavaSplit.frame_width*lavaSplit.frames){
      const fi=Math.floor(t/lavaSplit.frame_duration_ms)%lavaSplit.frames;
      const offset=(t*lavaSplit.scroll_speed)%lavaSplit.tile_width;
      for(let wx=cs-lavaSplit.tile_width;wx<cameraX+w+lavaSplit.tile_width;wx+=lavaSplit.tile_width){
        const sx=wx-cameraX-offset;
        ctx.drawImage(lavaFramesImg,fi*lavaSplit.frame_width,0,lavaSplit.frame_width,lavaSplit.frame_height,sx,terrain(wx)+16,lavaSplit.tile_width,lavaSplit.tile_height);
      }
    }
    ctx.restore();
  }
  stageProgress.value=Math.min(100,(x/finishX)*100);
  const finishScreenX=finishX-cameraX;
  if(finishScreenX>-20&&finishScreenX<w+20){ctx.save();ctx.translate(finishScreenX,terrain(finishX));ctx.fillStyle="#f5f5f5";ctx.fillRect(-2,-92,4,92);for(let row=0;row<6;row++)for(let col=0;col<4;col++){ctx.fillStyle=(row+col)%2?"#fff":"#202633";ctx.fillRect(2+col*9,-90+row*9,9,9);}ctx.restore();}

  // Smooth remote-player movement between network snapshots.
  for (const p of remotePlayers.values()) {
    p.x += (p.targetX - p.x) * (1 - Math.exp(-dt * 13));
    p.angle += (p.targetAngle - p.angle) * (1 - Math.exp(-dt * 13));
    p.y += ((p.targetY??(terrain(p.x)-15))-p.y)*(1-Math.exp(-dt*13));
    const sx = p.x - cameraX;
    const otherGround = p.carIndex===5?p.y:terrain(p.x);
    if (sx > -100 && sx < w + 100 && p.stageIndex === stageIndex) {
      drawCar(sx,otherGround,p.angle,p.name,p.carIndex);
    }
  }

  // Local player.
  drawCar(x-cameraX,carIndex===5?y:ground,angle,name,carIndex);
  // Fuel cans refill the tank.
  for(let i=0;i<5;i++){
   const canX=900+i*900;if(collectedFuelIds.has(i))continue;
   const canY=terrain(canX)-35;
   if(Math.abs(x-canX)<28){collectedFuelIds.add(i);fuel=Math.min(100,fuel+32);continue;}
   const sx=canX-cameraX;if(sx>-25&&sx<w+25){if(uiAssets.fuelPickup.complete&&uiAssets.fuelPickup.naturalWidth>0)ctx.drawImage(uiAssets.fuelPickup,sx-14,canY-18,28,36);else if(fuelCanImg.complete&&fuelCanImg.naturalWidth>0)ctx.drawImage(fuelCanImg,sx-13,canY-17,26,34);else{ctx.save();ctx.translate(sx,canY);ctx.fillStyle="#e94c43";ctx.fillRect(-8,-12,16,20);ctx.fillStyle="#ffd66b";ctx.fillRect(-4,-16,8,5);ctx.fillStyle="#fff3d2";ctx.fillRect(-4,-5,8,7);ctx.restore();}}
  }
  updateFuelHud();

  // Twenty collectible coins per stage; collected coins stay saved.
  for(let i=0;i<20;i++){
   const coinX=320+i*240;if(collectedCoinIds.has(i))continue;
   const coinY=terrain(coinX)-42;
   if(Math.abs(x-coinX)<25){collectedCoinIds.add(i);coinBalance++;localStorage.setItem("hcm_coins",String(coinBalance));localStorage.setItem("hcm_collected_"+stageIndex,JSON.stringify([...collectedCoinIds]));coinCountText.textContent=String(coinBalance);continue;}
   const screenX=coinX-cameraX;
   if(screenX>-30&&screenX<w+30){if(uiAssets.coinPickup.complete&&uiAssets.coinPickup.naturalWidth>0)ctx.drawImage(uiAssets.coinPickup,screenX-14,coinY-14,28,28);else if(coinImg.complete&&coinImg.naturalWidth>0)ctx.drawImage(coinImg,screenX-13,coinY-13,26,26);}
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


/* Room chat: safe text rendering via textContent. */
const chatToggle=document.getElementById("chatToggle");
const chatWindow=document.getElementById("chatWindow");
const chatMessages=document.getElementById("chatMessages");
const chatForm=document.getElementById("chatForm");
const chatInput=document.getElementById("chatInput");
function addChatMessage(sender,message){
  if(!chatMessages||!message)return;
  const empty=chatMessages.querySelector(".chat-empty");
  if(empty)empty.remove();
  const line=document.createElement("p");
  const who=document.createElement("strong");
  who.textContent=(sender||"Racer")+": ";
  const body=document.createElement("span");
  body.textContent=String(message).slice(0,180);
  line.append(who,body);
  chatMessages.appendChild(line);
  while(chatMessages.children.length>40)chatMessages.firstElementChild.remove();
  chatMessages.scrollTop=chatMessages.scrollHeight;
}
chatToggle.addEventListener("click",()=>{
  chatWindow.hidden=!chatWindow.hidden;
  chatToggle.setAttribute("aria-expanded",String(!chatWindow.hidden));
  if(!chatWindow.hidden)chatInput.focus();
});
chatForm.addEventListener("submit",event=>{
  event.preventDefault();
  const message=chatInput.value.trim().slice(0,180);
  if(!message)return;
  if(!ws||ws.readyState!==1){addChatMessage("SYSTEM","Not connected yet.");return;}
  ws.send(JSON.stringify({type:"chat",text:message}));
  addChatMessage(name,message);
  const status=document.getElementById("chatStatus");
  if(status) status.textContent="Sending...";
  chatInput.value="";
});
