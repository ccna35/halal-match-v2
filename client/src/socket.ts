
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(userId: number) {
  if (!socket) {
    const url = "http://localhost:4000";
    socket = io(url, { transports: ["websocket"] });
    socket.on("connect", () => {
      socket!.emit("auth", userId);
    });
  }
  return socket!;
}
