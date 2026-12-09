import { ZodError } from "zod";
import { prisma } from "../config/prisma.js";
import { verifyToken } from "../utils/jwt.js";
import { uuidSchema } from "../validators/schemas.js";
import { requireMembership } from "../services/conversation.service.js";
import { createMessage } from "../services/message.service.js";
import { broadcastMessage } from "./broadcast.js";

function toAckError(error) {
  if (error instanceof ZodError) return "Datos inválidos";
  if (error.status) return error.message;
  console.error(error);
  return "Error interno del servidor";
}

export function configureChatSocket(io) {
  // Autenticación al conectar
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Token requerido"));

      const payload = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true },
      });
      if (!user) return next(new Error("Usuario no existe"));

      socket.data.userId = user.id;
      socket.data.exp = payload.exp;
      next();
    } catch {
      next(new Error("Token inválido o vencido"));
    }
  });

  io.on("connection", (socket) => {
    const { userId, exp } = socket.data;
    socket.join(`user:${userId}`);
    console.log("Cliente conectado:", userId);

    // Paso 22: desconectar cuando venza el token
    const ms = exp * 1000 - Date.now();
    const timer = setTimeout(() => socket.disconnect(true), Math.max(ms, 0));
    socket.on("disconnect", () => clearTimeout(timer));

    // Paso 23: entrar a una sala (solo si es miembro)
    socket.on("conversation:join", async (conversationId, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        const id = uuidSchema.parse(conversationId);
        await requireMembership(userId, id);
        await socket.join(`conversation:${id}`);
        reply({ ok: true });
      } catch (error) {
        reply({ ok: false, error: toAckError(error) });
      }
    });

    socket.on("conversation:leave", (conversationId) => {
      if (typeof conversationId === "string") {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    // Paso 24: enviar mensaje en tiempo real
    socket.on("message:send", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        const message = await createMessage(userId, payload);
        broadcastMessage(io, message);
        reply({ ok: true, message });
      } catch (error) {
        reply({ ok: false, error: toAckError(error) });
      }
    });
  });
}
