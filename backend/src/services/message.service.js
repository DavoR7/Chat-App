import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { publicUserSelect } from "../utils/public-user.js";
import { paginationSchema, sendMessageSchema } from "../validators/schemas.js";
import { requireMembership } from "./conversation.service.js";

// Compartido por REST y Socket.IO. senderId siempre viene de la autenticación.
export async function createMessage(senderId, input) {
  const { conversationId, content } = sendMessageSchema.parse(input);
  await requireMembership(senderId, conversationId);

  return prisma.message.create({
    data: { content, senderId, conversationId },
    include: { sender: { select: publicUserSelect } },
  });
}

export async function listMessages(userId, conversationId, query = {}) {
  await requireMembership(userId, conversationId);
  const { limit, before } = paginationSchema.parse(query);

  const where = { conversationId };

  if (before) {
    const cursor = await prisma.message.findUnique({ where: { id: before } });
    if (!cursor || cursor.conversationId !== conversationId) {
      throw new HttpError(400, "El cursor no pertenece a esta conversación");
    }
    where.OR = [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } },
    ];
  }

  // limit + 1 para saber si existe otra página.
  const rows = await prisma.message.findMany({
    where,
    include: { sender: { select: publicUserSelect } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit);
  const nextCursor = hasMore ? page[page.length - 1].id : null;

  // La página se entrega en orden cronológico.
  return { messages: page.reverse(), nextCursor };
}
