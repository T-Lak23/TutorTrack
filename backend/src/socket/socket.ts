import http from "http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";
import { parse } from "cookie";
import { env } from "../config/env";
import { verifyAccessToken } from "../utils/tokens";

let io: Server | null = null;

export async function setupSocket(server: http.Server) {
  io = new Server(server, {
    cors: { origin: env.FRONTEND_URL, credentials: true },
  });

  // Pub/sub through Redis so io.to("user:X") reaches sockets
  // connected to ANY instance, not just this one.
  const pubClient = createClient({ url: env.REDIS_URL });
  const subClient = pubClient.duplicate();
  await Promise.all([pubClient.connect(), subClient.connect()]);
  io.adapter(createAdapter(pubClient, subClient));

  // Runs once when a browser connects. We read the accessToken cookie to know who it is.
  io.use((socket, next) => {
    try {
      const cookies = parse(socket.handshake.headers.cookie || "");
      if (!cookies.accessToken) throw new Error("No token");

      const { userId } = verifyAccessToken(cookies.accessToken);
      socket.data.userId = userId;
      next();
    } catch {
      next(new Error("Not logged in"));
    }
  });

  io.on("connection", (socket) => {
    // Every user gets a private room. Sending to the room = sending to that user.
    socket.join(`user:${socket.data.userId}`);
  });
}

export function getIO() {
  if (!io) throw new Error("Socket.io is not started yet");
  return io;
}
