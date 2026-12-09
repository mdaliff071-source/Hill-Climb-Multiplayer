(()=>{"use strict";
const $=id=>document.getElementById(id),menu=$("menuScreen"),rooms=$("roomsScreen"),gameScreen=$("gameScreen"),connection=$("connection"),roomList=$("roomList"),roomMessage=$("roomMessage");
let socket=null,playerName="Racer",roomId="",myId="",players=[],enemies=[],orbs=[],shots=[],planets=[],energy=0,level=1,lastInputSent=0,fire=false;
const canvas=$("game"),ctx=canvas.getContext("2d",{alpha:false});let w=0,h=0,dpr=1,last=0,moveX=0,moveY=0,active=false;
const stars=Array.from({length:18},()=>({x:Math.random()*3600-1800,y:Math.random()*3000-1500,r:.4+Math.random()*1.6,a:.2+Math.random()*.8}));
function resize(){const r=canvas.getBoundingClientRect();dpr=1;w=r.width;h=r.height;canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener("resize",resize);function show(which){menu.hidden=which!=="menu";rooms.hidden=which!=="rooms";gameScreen.hidden=which!=="game";if(which==="game")setTimeout(resize,30)}
function setConnection(text,ok=false){if(!connection)return;connection.textContent=text;connection.style.color=ok?"#75efa5":"#f4bd55"}
async function api(path,options={}){const response=await fetch(path,{...options,headers:{"content-type":"application/json",...(options.headers||{})}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Server error");return data}
async function loadRooms(){roomList.innerHTML='<div class="empty">Loading rooms…</div>';try{const data=await api("/api/rooms");roomList.innerHTML="";if(!data.rooms.length){roomList.innerHTML='<div class="empty">No rooms yet. Create one!</div>';return}for(const room of data.rooms){const card=document.createElement("div");card.className="room-card";const info=document.createElement("div"),title=document.createElement("h3"),desc=document.createElement("p"),button=document.createElement("button");title.textContent=room.name;desc.textContent=room.players+" / "+room.maxPlayers+" pilots · "+(room.private?"Private":"Public");button.textContent="JOIN";button.addEventListener("click",()=>joinRoom(room.id,room.name));info.append(title,desc);card.append(info,button);roomList.append(card)}}catch(e){roomList.innerHTML='<div class="empty">Could not load rooms. Check server deployment.</div>';roomMessage.textContent=e.message}}
function enterLobby(){playerName=$("playerName").value.trim().slice(0,18)||"Pilot";$("playerName").value=playerName;show("rooms");roomMessage.textContent="Choose a room or create your own.";loadRooms()}
async function createRoom(){const name=$("roomName").value.trim().slice(0,22)||playerName+"'s room";try{const result=await api("/api/rooms",{method:"POST",body:JSON.stringify({name,host:playerName})});$("roomName").value="";await loadRooms();joinRoom(result.room.id,result.room.name)}catch(e){roomMessage.textContent=e.message}}
function joinRoom(id,name){roomId=id;players=[];enemies=[];orbs=[];shots=[];planets=[];energy=0;level=1;$("energy").textContent="0";$("level").textContent="1";$("health").textContent="100";$("currentRoom").textContent=name;show("game");connectRoom()}
function connectRoom(){if(socket)socket.close();setConnection("CONNECTING");const scheme=location.protocol==="https:"?"wss:":"ws:";socket=new WebSocket(scheme+"//"+location.host+"/ws?room="+encodeURIComponent(roomId)+"&name="+encodeURIComponent(playerName));socket.addEventListener("open",()=>setConnection("ONLINE",true));socket.addEventListener("message",event=>{let msg;try{msg=JSON.parse(event.data)}catch{return}if(msg.type==="welcome"||msg.type==="state"){if(msg.id)myId=msg.id;players=msg.players||[];enemies=msg.enemies||[];orbs=msg.orbs||[];shots=msg.shots||[];planets=msg.planets||[];const me=players.find(p=>p.id===myId);if(me){energy=me.xp||0;level=me.level||1;$("energy").textContent=energy;$("level").textContent=level;$("health").textContent=Math.max(0,me.hp??100)}$("playerCount").textContent=players.length}if(msg.type==="error")roomMessage.textContent=msg.error});socket.addEventListener("close",()=>setConnection("DISCONNECTED"));socket.addEventListener("error",()=>setConnection("CONNECTION ERROR"))}
function leaveRoom(){if(socket){socket.close();socket=null}show("rooms");loadRooms();setConnection("ONLINE",true)}
function worldPoint(x,y,cx,cy){return{x:w/2+x-cx,y:h/2+y-cy}}
function drawPlanet(p,cx,cy){const q=worldPoint(p.x,p.y,cx,cy);if(q.x<-p.r-30||q.x>w+p.r+30||q.y<-p.r-30||q.y>h+p.r+30)return;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(q.x,q.y,p.r,0,Math.PI*2);ctx.fill();if(p.ring){ctx.strokeStyle="#b9aa8299";ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(q.x,q.y,p.r*1.55,p.r*.45,-.25,0,Math.PI*2);ctx.stroke()}ctx.fillStyle="#d5e9fa";ctx.font="10px system-ui";ctx.textAlign="center";ctx.fillText(p.name,q.x,q.y+p.r+13)}
function draw(t){ctx.fillStyle="#050d1b";ctx.fillRect(0,0,w,h);const me=players.find(p=>p.id===myId)||players[0]||{x:0,y:0,angle:0};const cx=me.x||0,cy=me.y||0;
const grid=480,ox=((cx%grid)+grid)%grid,oy=((cy%grid)+grid)%grid;ctx.strokeStyle="#18304a55";ctx.lineWidth=1;ctx.beginPath();for(let x=-ox;x<w;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,h)}for(let y=-oy;y<h;y+=grid){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.stroke();
for(const s of stars){const x=w/2+s.x-cx*.18,y=h/2+s.y-cy*.18;if(x>-3&&x<w+3&&y>-3&&y<h+3){ctx.globalAlpha=s.a;ctx.fillStyle="#d9efff";ctx.beginPath();ctx.arc(x,y,s.r,0,Math.PI*2);ctx.fill()}}ctx.globalAlpha=1;


const safeQ=worldPoint(0,-250,cx,cy);ctx.save();ctx.strokeStyle="#6ce8a877";ctx.fillStyle="#6ce8a80b";ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.beginPath();ctx.arc(safeQ.x,safeQ.y,1800,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#7af0ad";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText("SOLAR SAFE ZONE",safeQ.x,safeQ.y-1812);ctx.restore();

for(const p of planets)drawPlanet(p,cx,cy);
for(const o of orbs){const q=worldPoint(o.x,o.y,cx,cy);if(q.x<-12||q.x>w+12||q.y<-12||q.y>h+12)continue;ctx.save();ctx.shadowBlur=0;ctx.fillStyle="#68f1ff";ctx.beginPath();ctx.arc(q.x,q.y,7+Math.sin(t/160+o.x)*1.5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#c8fbff";ctx.beginPath();ctx.arc(q.x-2,q.y-2,2,0,Math.PI*2);ctx.fill();ctx.restore()}
for(const s of shots){const q=worldPoint(s.x,s.y,cx,cy);if(q.x<-20||q.x>w+20||q.y<-20||q.y>h+20)continue;ctx.save();ctx.strokeStyle=s.team==="player"?"#65e9ff":"#ff617b";ctx.lineWidth=3;ctx.shadowBlur=0;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-s.vx*.035,q.y-s.vy*.035);ctx.stroke();ctx.restore()}
for(const e of enemies){const q=worldPoint(e.x,e.y,cx,cy);if(q.x<-45||q.x>w+45||q.y<-45||q.y>h+45)continue;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(e.angle||0);ctx.shadowBlur=0;ctx.fillStyle=e.color;ctx.beginPath();ctx.moveTo(19,0);ctx.lineTo(-12,-11);ctx.lineTo(-7,0);ctx.lineTo(-12,11);ctx.closePath();ctx.fill();ctx.restore();ctx.fillStyle="#452333";ctx.fillRect(q.x-16,q.y-20,32,4);ctx.fillStyle="#ff647b";ctx.fillRect(q.x-16,q.y-20,32*(e.hp/e.maxHp),4);ctx.fillStyle="#ffc5ce";ctx.font="10px system-ui";ctx.textAlign="center";ctx.fillText(e.name,q.x,q.y-26)}
const renderPlayers=players.slice();
if(!myId||!renderPlayers.some(p=>p.id===myId)){
  renderPlayers.push({id:myId||"local-pilot",name:playerName||"Pilot",x:cx,y:cy,angle:0,color:"#54cfff",level:level||1,hp:100});
}
for(const p of renderPlayers){
 const q=worldPoint(p.x,p.y,cx,cy);
 if(q.x<-70||q.x>w+70||q.y<-70||q.y>h+70)continue;
 let targetAngle=p.angle||0,best=Infinity;
 for(const e of enemies){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<best){best=d;targetAngle=Math.atan2(e.y-p.y,e.x-p.x)}}
 // Angular spacecraft hull, not a circular body.
 ctx.save();ctx.translate(q.x,q.y);ctx.rotate(p.angle||0);
 ctx.fillStyle="#102b45";ctx.strokeStyle="#ffffff";ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(-13,-12);ctx.lineTo(-8,0);ctx.lineTo(-13,12);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle=p.color||"#54cfff";ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-9,-8);ctx.lineTo(-5,0);ctx.lineTo(-9,8);ctx.closePath();ctx.fill();
 ctx.fillStyle="#ffffff";ctx.fillRect(1,-2,7,4);ctx.restore();
 // Eight detached gun pods orbit outside the hull and independently aim at the nearest enemy.
 for(let k=0;k<8;k++){
   const orbit=k*Math.PI/4,mx=Math.cos(orbit)*37,my=Math.sin(orbit)*37;
   ctx.save();ctx.translate(q.x+mx,q.y+my);ctx.rotate(targetAngle);
   ctx.fillStyle="#19334d";ctx.strokeStyle="#ffffff";ctx.lineWidth=1.4;
   ctx.fillRect(-5,-4,20,8);ctx.strokeRect(-5,-4,20,8);
   ctx.fillStyle="#bff6ff";ctx.fillRect(12,-1.5,7,3);
   ctx.restore();
 }
 ctx.restore();
 ctx.fillStyle="#ffffff";ctx.font="bold 12px system-ui";ctx.textAlign="center";
 ctx.shadowColor="#000000";ctx.shadowBlur=3;
 ctx.fillText((p.name||"Pilot")+" · Lv "+(p.level||1),q.x,q.y-30);
 ctx.shadowBlur=0;
 if(p.respawnAt){ctx.fillStyle="#ffb2bd";ctx.fillText("RESPAWNING",q.x,q.y+34)}
}
}
function sendInput(){if(socket&&socket.readyState===WebSocket.OPEN){socket.send(JSON.stringify({type:"input",x:moveX,y:moveY,fire}));lastInputSent=performance.now()}}
let lastDraw=0;function frame(t){if(!gameScreen.hidden&&t-lastDraw>=50){lastDraw=t;draw(t)}if(!gameScreen.hidden&&t-lastInputSent>=125)sendInput();requestAnimationFrame(frame)}requestAnimationFrame(frame);
$("playButton").addEventListener("click",enterLobby);$("backMenu").addEventListener("click",()=>show("menu"));$("createRoom").addEventListener("click",createRoom);$("refreshRooms").addEventListener("click",loadRooms);$("leaveRoom").addEventListener("click",leaveRoom);
const fullscreenButton=$("fullscreenButton");async function toggleFullscreen(){try{if(!document.fullscreenElement){if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else if(canvas.webkitRequestFullscreen)canvas.webkitRequestFullscreen()}else if(document.exitFullscreen)await document.exitFullscreen()}catch(e){roomMessage.textContent="Fullscreen unavailable in this browser."}}fullscreenButton.addEventListener("click",toggleFullscreen);function updateFullscreenLabel(){fullscreenButton.textContent=document.fullscreenElement?"⤢ EXIT":"⛶ FULL";setTimeout(resize,80)}document.addEventListener("fullscreenchange",updateFullscreenLabel);window.addEventListener("orientationchange",()=>setTimeout(resize,250));
const joy=$("joystick"),stick=$("stick");function pointer(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,lim=38,d=Math.hypot(dx,dy)||1;if(d>lim){dx=dx/d*lim;dy=dy/d*lim}moveX=dx/lim;moveY=dy/lim;stick.style.transform="translate("+dx+"px,"+dy+"px)"}function release(){active=false;moveX=moveY=0;stick.style.transform="translate(0,0)"}joy.addEventListener("pointerdown",e=>{active=true;joy.setPointerCapture(e.pointerId);pointer(e)});joy.addEventListener("pointermove",e=>{if(active)pointer(e)});joy.addEventListener("pointerup",release);joy.addEventListener("pointercancel",release);

const mapButton=$("mapButton"),sectorMap=$("sectorMap"),sectorGrid=$("sectorGrid");
function playerSector(){const me=players.find(p=>p.id===myId)||players[0]||{x:0,y:0};return{sx:Math.max(0,Math.min(4,Math.floor((me.x+30000)/12000))),sy:Math.max(0,Math.min(4,Math.floor((me.y+30000)/12000)))}}
function openSectorMap(){sectorGrid.innerHTML="";const here=playerSector();for(let sy=0;sy<5;sy++)for(let sx=0;sx<5;sx++){const tile=document.createElement("button");tile.type="button";tile.className="sector-tile"+(sx===here.sx&&sy===here.sy?" current":"");const count=enemies.filter(e=>e.sx===sx&&e.sy===sy).length;const boss=enemies.some(e=>e.sx===sx&&e.sy===sy&&/boss/i.test(e.name));tile.innerHTML='<span class="sector-enemy">♛ '+count+'</span><span class="sector-coord">'+sx+','+sy+'</span>'+(boss?'<span class="sector-boss">BOSS</span>':"")+(sx===here.sx&&sy===here.sy?'<span class="sector-player">YOU</span>':"");tile.addEventListener("click",()=>{if(socket&&socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"sector_jump",sx,sy}));sectorMap.hidden=true});sectorGrid.append(tile)}sectorMap.hidden=false}
mapButton.addEventListener("click",openSectorMap);$("closeMap").addEventListener("click",()=>sectorMap.hidden=true);sectorMap.addEventListener("click",e=>{if(e.target===sectorMap)sectorMap.hidden=true});
const fireButton=$("fireButton");fireButton.addEventListener("pointerdown",e=>{e.preventDefault();fire=true;sendInput();try{fireButton.setPointerCapture(e.pointerId)}catch{}});function stopFire(){fire=false;sendInput()}document.addEventListener("pointerup",stopFire);document.addEventListener("pointercancel",stopFire);
addEventListener("keydown",e=>{if(["ArrowUp","w","W"].includes(e.key))moveY=-1;if(["ArrowDown","s","S"].includes(e.key))moveY=1;if(["ArrowLeft","a","A"].includes(e.key))moveX=-1;if(["ArrowRight","d","D"].includes(e.key))moveX=1;if(e.code==="Space")fire=true});addEventListener("keyup",e=>{if(["ArrowUp","w","W","ArrowDown","s","S"].includes(e.key))moveY=0;if(["ArrowLeft","a","A","ArrowRight","d","D"].includes(e.key))moveX=0;if(e.code==="Space")fire=false});
setConnection("READY");show("menu");
})();