// src/sockets/index.ts
import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { env } from "../config/env";
import { verifyAccessToken } from "../utils/token";

interface SocketUserPayload {
  userId: string;
  role: "user" | "admin";
}

interface AuthedSocket extends Socket {
  user?: SocketUserPayload;
}

let io: Server;
let activeUserCount = 0;

function parseCookieHeader(rawCookie: string): Record<string, string> {
  const result: Record<string, string> = {};
  rawCookie.split(";").forEach((pair) => {
    const [key, ...rest] = pair.trim().split("=");
    if (key) result[key] = decodeURIComponent(rest.join("="));
  });
  return result;
}

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_ORIGIN, credentials: true },
  });

  io.use((socket: AuthedSocket, next) => {
    const rawCookie = socket.handshake.headers.cookie;
    if (!rawCookie) return next(new Error("Unauthorized"));

    const parsed = parseCookieHeader(rawCookie);
    const token = parsed.accessToken;
    if (!token) return next(new Error("Unauthorized"));

    try {
      const payload = verifyAccessToken(token);
      socket.user = payload;
      next();
    } catch {
      next(new Error("InvalidToken"));
    }
  });

  io.on("connection", (socket: AuthedSocket) => {
    const user = socket.user;
    if (!user) return;

    if (user.role === "admin") {
      socket.join("admins");
    }

    activeUserCount++;
    io.to("admins").emit("users:pulse", { activeCount: activeUserCount });

    socket.on("disconnect", () => {
      activeUserCount--;
      io.to("admins").emit("users:pulse", { activeCount: activeUserCount });
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}