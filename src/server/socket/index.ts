import { Server, Socket } from "socket.io";
import { verifyToken } from "../middleware/auth.ts";
import { Message, Room } from "../models/index.ts";
import { isDBConnected } from "../config/database.ts";

const RATE_LIMIT_MS = 200; // 5 messages per second
const userLastMessageTime = new Map<string, number>();

// In-memory fallback for when DB is offline
const memoryMessages: Record<string, any[]> = {};
const memoryRooms: Record<string, any> = {};

export function setupSocket(io: Server) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error: Token missing"));
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new Error("Authentication error: Invalid token"));
    }

    (socket as any).user = decoded;
    next();
  });

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user;
    console.log(`>>> User connected: ${user.username}`);

    socket.on("join_room", async (roomName: string) => {
      if (!isDBConnected()) {
        console.warn(`>>> DB Offline: Using memory fallback for room: ${roomName}`);
        
        if (!memoryRooms[roomName]) {
          memoryRooms[roomName] = { name: roomName, userCount: 0, maxUsers: 50 };
        }
        
        const room = memoryRooms[roomName];
        socket.join(roomName);
        room.userCount += 1;
        
        socket.emit("room_joined", {
          roomName,
          messages: memoryMessages[roomName] || [],
          isOfflineMode: true
        });
        
        socket.to(roomName).emit("user_joined", {
          username: user.username,
          timestamp: new Date(),
        });
        return;
      }
      
      try {
        let room = await Room.findOne({ name: roomName });
        if (!room) {
          room = await Room.create({ name: roomName });
        }

        if (room.userCount >= room.maxUsers) {
          socket.emit("error", { message: "Room is full" });
          return;
        }

        socket.join(roomName);
        room.userCount += 1;
        await room.save();

        // Fetch last 50 messages
        const messages = await Message.find({ roomId: roomName })
          .sort({ timestamp: -1 })
          .limit(50);

        socket.emit("room_joined", {
          roomName,
          messages: messages.reverse(),
        });

        socket.to(roomName).emit("user_joined", {
          username: user.username,
          timestamp: new Date(),
        });

        console.log(`>>> ${user.username} joined room: ${roomName}`);
      } catch (error) {
        console.error("Join room error:", error);
        socket.emit("error", { message: "Failed to join room" });
      }
    });

    socket.on("send_message", async (data: { roomId: string; content: string }) => {
      if (!isDBConnected()) {
        const newMessage = {
          _id: Math.random().toString(36).substr(2, 9),
          roomId: data.roomId,
          sender: {
            username: user.username,
            color: user.color,
          },
          content: data.content,
          timestamp: new Date(),
        };
        
        if (!memoryMessages[data.roomId]) memoryMessages[data.roomId] = [];
        memoryMessages[data.roomId].push(newMessage);
        if (memoryMessages[data.roomId].length > 50) memoryMessages[data.roomId].shift();
        
        io.to(data.roomId).emit("new_message", newMessage);
        return;
      }

      const now = Date.now();
      const lastTime = userLastMessageTime.get(socket.id) || 0;

      if (now - lastTime < RATE_LIMIT_MS) {
        socket.emit("error", { message: "Rate limit exceeded. Slow down!" });
        return;
      }

      userLastMessageTime.set(socket.id, now);

      try {
        const newMessage = await Message.create({
          roomId: data.roomId,
          sender: {
            username: user.username,
            color: user.color,
          },
          content: data.content,
        });

        io.to(data.roomId).emit("new_message", newMessage);
      } catch (error) {
        console.error("Send message error:", error);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    socket.on("typing", (data: { roomId: string; isTyping: boolean }) => {
      socket.to(data.roomId).emit("user_typing", {
        username: user.username,
        isTyping: data.isTyping,
      });
    });

    socket.on("leave_room", async (roomName: string) => {
      socket.leave(roomName);
      if (!isDBConnected()) return;
      
      const room = await Room.findOne({ name: roomName });
      if (room && room.userCount > 0) {
        room.userCount -= 1;
        await room.save();
      }
      socket.to(roomName).emit("user_left", {
        username: user.username,
        timestamp: new Date(),
      });
    });

    socket.on("disconnect", () => {
      console.log(`>>> User disconnected: ${user.username}`);
      userLastMessageTime.delete(socket.id);
    });
  });
}
