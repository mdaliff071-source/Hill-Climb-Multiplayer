export function updateBots(world,players,dt,now,addShot){
 const HALF=30000,SIZE=12000,RANGE=180,ATTACK=65,SAFE_X=0,SAFE_Y=-250,SAFE_RADIUS=1800;
 for(const e of world.enemies){
  const minX=-HALF+e.sx*SIZE+100,maxX=minX+SIZE-200,minY=-HALF+e.sy*SIZE+100,maxY=minY+SIZE-200;
  const target=players.filter(p=>!p.respawnAt&&Math.hypot(p.x-SAFE_X,p.y-SAFE_Y)>SAFE_RADIUS&&Math.hypot(p.x-SAFE_X,p.y-SAFE_Y)>SAFE_RADIUS&&Math.max(0,Math.min(4,Math.floor((p.x+HALF)/SIZE)))===e.sx&&Math.max(0,Math.min(4,Math.floor((p.y+HALF)/SIZE)))===e.sy&&Math.hypot(p.x-e.x,p.y-e.y)<=RANGE).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];
  if(!target){e.state="patrol";e.wanderTime=(e.wanderTime||0)-dt;if(e.wanderTime<=0){e.wanderAngle=Math.random()*Math.PI*2;e.wanderTime=2+Math.random()*4}const speed=38;e.angle=e.wanderAngle;e.x+=Math.cos(e.wanderAngle)*speed*dt;e.y+=Math.sin(e.wanderAngle)*speed*dt;if(e.x<minX||e.x>maxX){e.wanderAngle=Math.PI-e.wanderAngle;e.x=Math.max(minX,Math.min(maxX,e.x))}if(e.y<minY||e.y>maxY){e.wanderAngle=-e.wanderAngle;e.y=Math.max(minY,Math.min(maxY,e.y))}continue}
  const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;
  e.angle=Math.atan2(dy,dx);e.state=d<=ATTACK?"attack":"chase";
  if(d>ATTACK){e.x=Math.max(minX,Math.min(maxX,e.x+dx/d*65*dt));e.y=Math.max(minY,Math.min(maxY,e.y+dy/d*65*dt))}
  e.cooldown-=dt;
  if(d<=ATTACK&&e.cooldown<=0){const shot=addShot(world,e.x+Math.cos(e.angle)*20,e.y+Math.sin(e.angle)*20,e.angle,220,e.id,"enemy");shot.sx=e.sx;shot.sy=e.sy;e.cooldown=2.4+Math.random()*1.4}
 }
}
