const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith("/api/")||url.pathname==="/ws"){
   const id=env.FLEET_ROOMS.idFromName("fleet-global-lobby");
   return env.FLEET_ROOMS.get(id).fetch(request);
  }
  return env.ASSETS.fetch(request);
 }
};
export class FleetRooms {
 constructor(state,env){this.state=state;this.env=env;this.tickScheduled=false}
 async ensureRooms(){let rooms=await this.state.storage.get("rooms");if(!rooms){rooms=[{id:"galaxy-1",name:"Public Galaxy 1",createdAt:Date.now(),maxPlayers:24,private:false},{id:"galaxy-2",name:"Public Galaxy 2",createdAt:Date.now(),maxPlayers:24,private:false}];await this.state.storage.put("rooms",rooms)}return rooms}
 async fetch(request){
  const url=new URL(request.url);
  if(url.pathname==="/api/rooms"&&request.method==="GET"){
   const rooms=await this.ensureRooms();const counts={};for(const ws of this.state.getWebSockets()){const a=ws.deserializeAttachment();if(a?.room)counts[a.room]=(counts[a.room]||0)+1}
   return json({rooms:rooms.map(r=>({...r,players:counts[r.id]||0})).filter(r=>r.players<r.maxPlayers)});
  }
  if(url.pathname==="/api/rooms"&&request.method==="POST"){
   let body;try{body=await request.json()}catch{return json({error:"Invalid JSON"},400)}
   const name=String(body.name||"New Galaxy").trim().slice(0,22)||"New Galaxy";
   const rooms=await this.ensureRooms();if(rooms.length>=30)return json({error:"Room limit reached"},429);
   const room={id:"room-"+crypto.randomUUID().slice(0,8),name,createdAt:Date.now(),maxPlayers:24,private:false};
   rooms.push(room);await this.state.storage.put("rooms",rooms);return json({room,ok:true},201);
  }
  if(url.pathname==="/ws"){
   if(request.headers.get("Upgrade")!=="websocket")return new Response("Expected WebSocket",{status:426});
   const rooms=await this.ensureRooms(),roomId=(url.searchParams.get("room")||"").slice(0,40),room=rooms.find(r=>r.id===roomId);
   if(!room)return json({error:"Room not found"},404);
   const peers=this.state.getWebSockets(roomId);if(peers.length>=room.maxPlayers)return json({error:"Room is full"},409);
   const pair=new WebSocketPair(),client=pair[0],server=pair[1],id=crypto.randomUUID();
   const colors=["#58d8ff","#ffbd59","#a78bfa","#70e1a1","#ff7b93","#f4e77b"];
   const attachment={id,room:roomId,name:String(url.searchParams.get("name")||"Pilot").replace(/[<>]/g,"").slice(0,18),x:0,y:0,angle:0,inputX:0,inputY:0,color:colors[Math.floor(Math.random()*colors.length)],lastSeen:Date.now()};
   this.state.acceptWebSocket(server,[roomId]);server.serializeAttachment(attachment);
   const snapshot=this.snapshot(roomId);
   server.send(JSON.stringify({type:"welcome",id,players:snapshot}));
   this.broadcast(roomId,{type:"state",players:this.snapshot(roomId)});
   await this.scheduleTick();
   return new Response(null,{status:101,webSocket:client});
  }
  return new Response("Not found",{status:404});
 }
 snapshot(room){return this.state.getWebSockets(room).map(ws=>{try{return ws.deserializeAttachment()}catch{return null}}).filter(Boolean).map(({id,name,x,y,angle,color})=>({id,name,x,y,angle,color}))}
 broadcast(room,data){const payload=JSON.stringify(data);for(const ws of this.state.getWebSockets(room)){try{ws.send(payload)}catch{}}}
 async scheduleTick(){if(!this.tickScheduled){this.tickScheduled=true;await this.state.storage.setAlarm(Date.now()+50)}}
 async alarm(){this.tickScheduled=false;const sockets=this.state.getWebSockets();if(!sockets.length)return;const now=Date.now();const rooms=new Set();for(const ws of sockets){try{const a=ws.deserializeAttachment();if(!a)continue;rooms.add(a.room);const dt=Math.min(.1,Math.max(.01,(now-a.lastSeen)/1000));const speed=210;a.x+=a.inputX*speed*dt;a.y+=a.inputY*speed*dt;a.angle=Math.atan2(a.inputY,a.inputX);a.lastSeen=now;ws.serializeAttachment(a)}catch{}}for(const room of rooms)this.broadcast(room,{type:"state",players:this.snapshot(room)});await this.scheduleTick()}
 webSocketMessage(ws,message){let data;try{data=JSON.parse(message)}catch{return}if(data.type!=="input")return;const a=ws.deserializeAttachment();if(!a)return;const x=Number(data.x),y=Number(data.y);a.inputX=Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;a.inputY=Number.isFinite(y)?Math.max(-1,Math.min(1,y)):0;ws.serializeAttachment(a)}
 webSocketClose(ws){try{const a=ws.deserializeAttachment();if(a)this.broadcast(a.room,{type:"state",players:this.snapshot(a.room)})}catch{}}
 webSocketError(ws){this.webSocketClose(ws)}
}