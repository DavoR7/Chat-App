import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import authRoutes from "./routes/auth.routes.js";
// import userRoutes from "./routes/user.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { HttpError } from "./utils/http-error.js";
import userRoutes from "./routes/user.routes.js";


const app = express();

app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});
app.use("/api/users", userRoutes);

app.use("/api/auth", authRoutes);
// app.use("/api/users", userRoutes);
 app.use("/api/conversations", conversationRoutes);

app.use((req, res, next) => next(new HttpError(404, "Ruta no encontrada")));
app.use(errorHandler); // siempre al final

export default app;