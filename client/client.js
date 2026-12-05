const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const connection = document.getElementById("connection");
const positionText = document.getElementById("position");
const distanceText = document.getElementById("distance");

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
connect();

function terrain(px) {
  return 430 - Math.sin(px * .003) * 65 - Math.sin(px * .008) * 22;
}
function resize() {
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(r.width * devicePixelRatio));
  canvas.height = Math.max(1, Math.floor(r.height * devicePixelRatio));
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
}
addEventListener("resize", resize);
resize();

function hold(id, setter) {
  const b = document.getElementById(id);
  b.addEventListener("pointerdown", e => {e.preventDefault(); setter(true);});
  for (const ev of ["pointerup","pointercancel","pointerleave"])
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

function drawCar(px, py, a, color, label) {
  ctx.save();
  ctx.translate(px,py);
  ctx.rotate(a);
  ctx.fillStyle = "#252c38";
  for (const wx of [-23,22]) {
    ctx.beginPath();ctx.arc(wx,13,10,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#b8c5d0";ctx.beginPath();ctx.arc(wx,13,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#252c38";
  }
  ctx.fillStyle=color;
  ctx.fillRect(-31,-5,62,17);
  ctx.fillStyle="#d9f4ff";
  ctx.fillRect(-12,-17,25,13);
  ctx.restore();
  ctx.fillStyle="#172033";ctx.font="12px Arial";ctx.textAlign="center";
  ctx.fillText(label,px,py-28);
}

function frame(t) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const dt=Math.min(.04, (t-(frame.last||t))/1000);frame.last=t;
  if(gas) speed += 260*dt;
  if(brake) speed -= 300*dt;
  speed *= Math.pow(.985,dt*60);
  speed = Math.max(-90,Math.min(340,speed));
  x = Math.max(30,x+speed*dt);
  const ground = terrain(x);
  y = ground-22;
  const slope = (terrain(x+5)-terrain(x-5))/10;
  angle = Math.atan(slope);
  cameraX = x - w*.32;

  ctx.clearRect(0,0,w,h);
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,"#69c8f1");sky.addColorStop(1,"#d4f5ff");
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);

  ctx.fillStyle="#fff2a6";
  ctx.beginPath();ctx.arc(w-65,65,28,0,Math.PI*2);ctx.fill();

  ctx.save();ctx.translate(-cameraX,0);
  ctx.fillStyle="#75ad55";
  ctx.beginPath();ctx.moveTo(cameraX, h);
  for(let px=Math.floor(cameraX/8)*8;px<cameraX+w+20;px+=8)
    ctx.lineTo(px,terrain(px)+20);
  ctx.lineTo(cameraX+w,h);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#67452d";ctx.lineWidth=9;ctx.beginPath();
  for(let px=Math.floor(cameraX/8)*8;px<cameraX+w+20;px+=8){
    if(px===Math.floor(cameraX/8)*8)ctx.moveTo(px,terrain(px));
    else ctx.lineTo(px,terrain(px));
  }
  ctx.stroke();

  for(const p of players){
    if(p.id===myId)continue;
    const sx=p.x-cameraX, sy=terrain(p.x)-22;
    if(sx>-100&&sx<w+100)drawCar(sx,sy,p.angle,p.color,p.name);
  }
  drawCar(x-cameraX,y,angle,"#ffbd35","YOU");
  ctx.restore();

  positionText.textContent=`Players: ${players.length || 1}`;
  distanceText.textContent=`Distance: ${Math.floor(x/10)} m`;

  if(ws && ws.readyState===1 && t-lastSend>70){
    lastSend=t;
    ws.send(JSON.stringify({type:"input",player:{x,y,angle,speed}}));
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
