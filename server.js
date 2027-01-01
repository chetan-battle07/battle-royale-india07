

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.get("/", (req, res) => {
  res.send("Battle Royale India Multiplayer Server Online!");
});

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    game: "Battle Royale India"
  });
});

io.on("connection", (socket) => {
  console.log("Player connected:", socket.id);

  socket.on("joinRoom", (roomId) => {
    if (
      typeof roomId !== "string" ||
      roomId.length < 1 ||
      roomId.length > 30
    ) return;

    if (socket.data.roomId) {
      socket.leave(socket.data.roomId);
    }

    socket.join(roomId);
    socket.data.roomId = roomId;

    socket.emit("joinedRoom", {
      roomId,
      playerId: socket.id
    });

    socket.to(roomId).emit("playerJoined", {
      playerId: socket.id
    });
  });

  socket.on("playerMove", (data) => {
    const roomId = socket.data.roomId;

    if (!roomId || !data || typeof data !== "object") {
      return;
    }

    socket.to(roomId).emit("playerMoved", {
      playerId: socket.id,
      position: data.position,
      rotation: data.rotation
    });
  });

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;

    if (roomId) {
      socket.to(roomId).emit("playerLeft", {
        playerId: socket.id
      });
    }

    console.log("Player disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log("Battle Royale India server running on port " + PORT);
});

server.on("error", (error) => {
  console.error("Server error:", error);
});
