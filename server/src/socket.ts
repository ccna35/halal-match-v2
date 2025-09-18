import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { db } from "./db";

const userSockets = new Map<number, string>();
const onlineSet = new Set<number>();

export function initSocket(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
    }
  });

  function notifyUser(userId: number, event: string, payload: any) {
    const sid = userSockets.get(userId);
    if (sid) io.to(sid).emit(event, payload);
  }

  io.on("connection", (socket) => {
    socket.on("auth", (userId: number) => {
      userSockets.set(userId, socket.id);
      (socket.data as any).userId = userId;
      onlineSet.add(userId);
      io.emit("presence", { userId, online: true });
    });

    socket.on("typing", (payload: { matchId: number; isTyping: boolean }) => {
      const from = (socket.data as any).userId as number | undefined;
      if (!from || !payload?.matchId) return;
      const match = db.prepare("SELECT user_a, user_b FROM matches WHERE id=?").get(payload.matchId) as any;
      if (!match) return;
      if (match.user_a !== from && match.user_b !== from) return;
      const other = match.user_a === from ? match.user_b : match.user_a;
      notifyUser(other, "typing", { matchId: payload.matchId, from, isTyping: !!payload.isTyping });
    });

    socket.on("disconnect", () => {
      const uid = (socket.data as any).userId as number | undefined;
      if (uid) {
        userSockets.delete(uid);
        onlineSet.delete(uid);
        io.emit("presence", { userId: uid, online: false });
      }
    });
  });

  return { io, notifyUser };
}

export function isUserOnline(id: number) {
  return onlineSet.has(id);
}
