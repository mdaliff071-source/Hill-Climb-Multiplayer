import { DurableObject } from "cloudflare:workers";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ok:true, game:"Hill Climb Multiplayer"});
    }
    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket")
        return new Response("WebSocket required", {status:426});
      const id = env.RACE_ROOM.idFromName("public-race");
      return env.RACE_ROOM.get(id).fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};

export class RaceRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.players = new Map();
    this.chatHistory = [];
    this.timer = setInterval(() => this.broadcast(), 100);
  }

  async fetch(request) {
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.accept();

    const id = crypto.randomUUID();
    let lastChatAt = 0;
    const player = {
      id, name: "Racer", stageIndex: 0, carIndex: 0,
      x: 100, y: 0, angle: 0,
      speed: 0, color: ["#ffbd35","#48d9ed","#ff6688","#9a83ff"][this.players.size % 4]
    };
    this.players.set(id, {socket:server, player});
    server.send(JSON.stringify({type:"welcome", id}));
    server.send(JSON.stringify({type:"chat-history", messages:this.chatHistory}));
    server.addEventListener("message", e => {
      try {
        const msg = JSON.parse(e.data);
        const p = this.players.get(id);
        if (!p) return;
        if (msg.type === "ping") { server.send(JSON.stringify({type:"pong",sent:msg.sent})); return; }
        if (msg.type === "chat") {
          const now = Date.now();
          const text = String(msg.text || "").trim().slice(0, 180);
          if (!text) return;
          if (now - lastChatAt < 350) {
            server.send(JSON.stringify({type:"chat-error", message:"Please wait a moment before sending again."}));
            return;
          }
          lastChatAt = now;
          const chatMessage = {type:"chat", id:crypto.randomUUID(), fromId:id, name:p.player.name, text, at:now};
          this.chatHistory.push(chatMessage);
          if (this.chatHistory.length > 30) this.chatHistory.shift();
          const packet = JSON.stringify(chatMessage);
          let delivered = 0;
          for (const other of this.players.values()) {
            try {
              if (other.socket.readyState === 1) {
                other.socket.send(packet);
                delivered++;
              }
            } catch {}
          }
          try { server.send(JSON.stringify({type:"chat-ack", id:chatMessage.id, delivered})); } catch {}
          return;
        }
        if (msg.type === "join") {
          p.player.name=String(msg.name||"Racer").slice(0,16);p.player.carIndex=Math.max(0,Math.min(5,Number(msg.carIndex)||0));p.player.stageIndex=Math.max(0,Math.min(4,Number(msg.stageIndex)||0));
        }
        if (msg.type === "input") {
          const d = msg.player || {};
          p.player.x = Math.max(0, Math.min(100000, Number(d.x) || 0));
          p.player.y = Math.max(-1000, Math.min(3000, Number(d.y) || 0));
          p.player.angle = Number(d.angle) || 0;
          p.player.speed=Number(d.speed)||0;p.player.carIndex=Math.max(0,Math.min(5,Number(d.carIndex)||0));p.player.stageIndex=Math.max(0,Math.min(4,Number(d.stageIndex)||0));
        }
      } catch {}
    });
    const remove = () => {
      this.players.delete(id);
      this.broadcast();
    };
    server.addEventListener("close", remove);
    server.addEventListener("error", remove);
    this.broadcast();
    return new Response(null, {status:101, webSocket:client});
  }

  broadcast() {
    const players = [...this.players.values()].map(v => v.player);
    const data = JSON.stringify({type:"state", players});
    for (const [id, p] of this.players) {
      try { p.socket.send(data); }
      catch { this.players.delete(id); }
    }
  }
}