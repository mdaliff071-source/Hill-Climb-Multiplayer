(()=>{"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d",{alpha:false});
const energyEl=document.getElementById("energy"),levelEl=document.getElementById("level"),upgradeBtn=document.getElementById("upgrade");
let w=0,h=0,dpr=1,energy=0,level=1,worldX=0,worldY=0,moveX=0,moveY=0,last=0;
const ship={x:0,y:0,angle:0,speed:230};
const stars=Array.from({length:180},()=>({x:Math.random()*3000-1500,y:Math.random()*3000-1500,r:.4+Math.random()*1.5,a:.25+Math.random()*.7}));
const orbs=Array.from({length:90},()=>({x:Math.random()*2600-1300,y:Math.random()*2600-1300,r:5+Math.random()*4,taken:false,phase:Math.random()*6.28}));
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,1.5);w=r.width;h=r.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener("resize",resize);resize();
function hud(){energyEl.textContent=energy;levelEl.textContent=level;upgradeBtn.textContent="UPGRADE · "+(level*10);upgradeBtn.disabled=energy<level*10}
upgradeBtn.addEventListener("click",()=>{const cost=level*10;if(energy>=cost){energy-=cost;level++;ship.speed+=22;hud()}});
function worldToScreen(x,y){return{x:w/2+(x-worldX),y:h/2+(y-worldY)}}
function draw(t,dt){
 ctx.fillStyle="#071426";ctx.fillRect(0,0,w,h);
 const grid=90,ox=((worldX%grid)+grid)%grid,oy=((worldY%grid)+grid)%grid;
 ctx.strokeStyle="#18304a55";ctx.lineWidth=1;ctx.beginPath();for(let x=-ox;x<w;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,h)}for(let y=-oy;y<h;y+=grid){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.stroke();
 for(const s of stars){const p=worldToScreen(s.x,s.y);if(p.x>-4&&p.x<w+4&&p.y>-4&&p.y<h+4){ctx.globalAlpha=s.a;ctx.fillStyle="#d9efff";ctx.beginPath();ctx.arc(p.x,p.y,s.r,0,Math.PI*2);ctx.fill()}}ctx.globalAlpha=1;
 for(const o of orbs){if(o.taken)continue;const p=worldToScreen(o.x,o.y);if(p.x<-20||p.x>w+20||p.y<-20||p.y>h+20)continue;const pulse=1+Math.sin(t*.003+o.phase)*.18;ctx.shadowBlur=16;ctx.shadowColor="#45e7ff";ctx.fillStyle="#52dfff";ctx.beginPath();ctx.arc(p.x,p.y,o.r*pulse,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#e8ffff";ctx.beginPath();ctx.arc(p.x-2,p.y-2,2,0,Math.PI*2);ctx.fill();if(Math.hypot(o.x-worldX,o.y-worldY)<24){o.taken=true;energy++;hud()}}
 // Original simple ship artwork
 ctx.save();ctx.translate(w/2,h/2);ctx.rotate(ship.angle);ctx.shadowBlur=18;ctx.shadowColor="#48cfff";ctx.fillStyle="#54cfff";ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(-13,-12);ctx.lineTo(-8,0);ctx.lineTo(-13,12);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#e9fbff";ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.restore();
}
function frame(t){const dt=Math.min((t-last)/1000||0,.04);last=t;const len=Math.hypot(moveX,moveY);if(len>.08){const nx=moveX/Math.max(1,len),ny=moveY/Math.max(1,len);worldX+=nx*ship.speed*dt;worldY+=ny*ship.speed*dt;ship.angle=Math.atan2(ny,nx)}draw(t,dt);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
const joy=document.getElementById("joystick"),stick=document.getElementById("stick");let active=false;
function point(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,lim=38,d=Math.hypot(dx,dy)||1;if(d>lim){dx=dx/d*lim;dy=dy/d*lim}moveX=dx/lim;moveY=dy/lim;stick.style.transform="translate("+dx+"px,"+dy+"px)"}
joy.addEventListener("pointerdown",e=>{active=true;joy.setPointerCapture(e.pointerId);point(e)});
joy.addEventListener("pointermove",e=>{if(active)point(e)});
function release(){active=false;moveX=moveY=0;stick.style.transform="translate(0,0)"}
joy.addEventListener("pointerup",release);joy.addEventListener("pointercancel",release);
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"){moveX=(e.clientX-w/2)/Math.max(w/2,1);moveY=(e.clientY-h/2)/Math.max(h/2,1)}});
canvas.addEventListener("pointermove",e=>{if(e.buttons&&e.pointerType==="mouse"){moveX=(e.clientX-w/2)/Math.max(w/2,1);moveY=(e.clientY-h/2)/Math.max(h/2,1)}});
canvas.addEventListener("pointerup",()=>{if(!active)moveX=moveY=0});
addEventListener("keydown",e=>{if(["ArrowUp","w","W"].includes(e.key))moveY=-1;if(["ArrowDown","s","S"].includes(e.key))moveY=1;if(["ArrowLeft","a","A"].includes(e.key))moveX=-1;if(["ArrowRight","d","D"].includes(e.key))moveX=1});
addEventListener("keyup",e=>{if(["ArrowUp","w","W","ArrowDown","s","S"].includes(e.key))moveY=0;if(["ArrowLeft","a","A","ArrowRight","d","D"].includes(e.key))moveX=0});
hud();
})();
