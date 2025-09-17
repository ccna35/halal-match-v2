
import { Server } from "socket.io";
import type { Server as HttpServer } from "http";

const userSockets = new Map<number, string>();

export function initSocket(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
    }
  });

  io.on("connection", (socket) => {
    socket.on("auth", (userId: number) => {
      userSockets.set(userId, socket.id);
      (socket.data as any).userId = userId;
    });

    socket.on("disconnect", () => {
      const uid = (socket.data as any).userId;
      if (uid) userSockets.delete(uid);
    });
  });

  function notifyUser(userId: number, event: string, payload: any) {
    const sid = userSockets.get(userId);
    if (sid) io.to(sid).emit(event, payload);
  }

  return { io, notifyUser };
}
