
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const rooms = new Map();
const names = ["Northland","Emberia","Stormhold","Verdantia","Frostmark","Sunreach","Ironvale","Duskfall"];
const colors = ["#65b8ff","#ff6b6b","#f5c451","#b58cff","#55d6a0","#ff9b52"];
const templates = [
  ["Aster","Boreal"],["Cinder","Dawn"],["Eagle","Fjord"],["Grove","Harbor"],
  ["Ivory","Jade"],["Kestrel","Lumen"],["Morrow","Noble"],["Onyx","Prairie"]
];
function newRoom() {
  const id = crypto.randomBytes(3).toString("hex").toUpperCase();
  const territories = Array.from({length:12}, (_,i)=>({
    id:i, x: 90+(i%4)*165, y: 80+Math.floor(i/4)*145,
    owner:null, troops: 5 + Math.floor(Math.random()*4), level:1
  }));
  const room={id, players:{}, territories, started:false, created:Date.now()};
  rooms.set(id,room); return room;
}
function snapshot(room) {
  return {id:room.id, started:room.started, players:Object.values(room.players).map(p=>({
    id:p.id,name:p.name,color:p.color,gold:p.gold,food:p.food,army:p.army,
    score:p.score,territories:p.territories
  })), territories:room.territories};
}
function emitRoom(room) { io.to(room.id).emit("state",snapshot(room)); }
io.on("connection", socket=>{
  socket.on("create", ({name})=>{
    const room=newRoom(); join(socket,room,name);
  });
  socket.on("join", ({roomId,name})=>{
    const room=rooms.get(String(roomId||"").toUpperCase());
    if(!room) return socket.emit("errorMsg","Bunday xona topilmadi.");
    if(Object.keys(room.players).length>=4) return socket.emit("errorMsg","Xona to‘la (4/4).");
    join(socket,room,name);
  });
  function join(socket,room,name) {
    const clean=String(name||"Imperator").trim().slice(0,16)||"Imperator";
    if(room.players[socket.id]) return;
    const index=Object.keys(room.players).length;
    const p={id:socket.id,name:clean,color:colors[index%colors.length],gold:120,food:100,army:20,score:0,territories:0};
    room.players[socket.id]=p; socket.join(room.id); socket.data.room=room.id;
    if(!room.started && Object.keys(room.players).length===1) {
      const t=room.territories[index];
      t.owner=socket.id; t.troops=20; p.territories=1;
    } else {
      const t=room.territories[index*3];
      if(t && !t.owner){t.owner=socket.id;t.troops=20;p.territories=1;}
    }
    socket.emit("joined",{roomId:room.id,playerId:socket.id});
    emitRoom(room);
  }
  socket.on("start",()=>{
    const room=rooms.get(socket.data.room); if(!room)return;
    room.started=true; emitRoom(room);
  });
  socket.on("recruit",()=>{
    const room=rooms.get(socket.data.room), p=room?.players[socket.id]; if(!p)return;
    if(p.gold<20||p.food<5) return socket.emit("errorMsg","Yollash uchun 20 oltin va 5 oziq-ovqat kerak.");
    p.gold-=20;p.food-=5;p.army+=5;emitRoom(room);
  });
  socket.on("upgrade",({territoryId})=>{
    const room=rooms.get(socket.data.room), p=room?.players[socket.id]; if(!p)return;
    const t=room.territories.find(x=>x.id===Number(territoryId));
    if(!t||t.owner!==socket.id)return socket.emit("errorMsg","Faqat o‘z hududingizni rivojlantira olasiz.");
    if(p.gold<50)return socket.emit("errorMsg","Rivojlantirish uchun 50 oltin kerak.");
    p.gold-=50;t.level++;t.troops+=3;emitRoom(room);
  });
  socket.on("attack",({territoryId})=>{
    const room=rooms.get(socket.data.room), p=room?.players[socket.id]; if(!p)return;
    const t=room.territories.find(x=>x.id===Number(territoryId));
    if(!t||t.owner===socket.id)return socket.emit("errorMsg","O‘z hududingizga hujum qilib bo‘lmaydi.");
    if(p.army<10)return socket.emit("errorMsg","Hujum uchun kamida 10 askar kerak.");
    p.army-=10;
    const force=10+Math.floor(Math.random()*11);
    if(force>t.troops){
      if(t.owner && room.players[t.owner]) room.players[t.owner].territories=Math.max(0,room.players[t.owner].territories-1);
      t.owner=socket.id;t.troops=Math.max(3,force-t.troops);p.territories++;p.score+=100;
      socket.emit("notice","G‘alaba! Hudud egallandi.");
    } else {
      t.troops=Math.max(1,t.troops-force);p.score+=10;
      socket.emit("notice","Jangda hudud himoya qilindi. Yana tayyorlaning.");
    }
    emitRoom(room);
  });
  socket.on("disconnect",()=>{
    const room=rooms.get(socket.data.room); if(!room)return;
    delete room.players[socket.id];
    room.territories.forEach(t=>{if(t.owner===socket.id){t.owner=null;t.troops=Math.max(2,t.troops);}});
    if(!Object.keys(room.players).length) rooms.delete(room.id); else emitRoom(room);
  });
});
setInterval(()=>{
  for(const room of rooms.values()){
    for(const p of Object.values(room.players)){p.gold+=5;p.food+=3;}
    emitRoom(room);
  }
},5000);
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("Ultimate Empires running on "+PORT));
