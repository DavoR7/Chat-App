import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { publicUserSelect } from "../utils/public-user.js";
import { uuidSchema } from "../validators/schemas.js";

const includeMembers = { members: { include: { user: { select: publicUserSelect } } } };
const newestFirst = [{ createdAt: "desc" }, { id: "desc" }];

export async function createConversation(userId, { title, memberIds }) {
  const ids = [...new Set([userId, ...memberIds].map(id => id.toLowerCase()))].sort();
  if (ids.length < 2) {
    throw new HttpError(400, "Una conversación requiere al menos dos usuarios distintos");
  }

  const count = await prisma.user.count({ where: { id: { in: ids } } });
  if (count !== ids.length) throw new HttpError(400, "Algún participante no existe");

  const creation = {
    data: {
      title,
      members: { create: ids.map((id) => ({ userId: id })) },
    },
    include: includeMembers,
  };
  if (title || ids.length !== 2) {
    return { conversation: await prisma.conversation.create(creation), created: true };
  }

  return prisma.$transaction(async tx => {
    // Ambos participantes adquieren el mismo bloqueo, incluso si inician el chat a la vez.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${ids.join(":")}, 0))`;
    const existing = await tx.conversation.findFirst({
      where: {
        AND: ids.map(id => ({ members: { some: { userId: id } } })),
        members: { every: { userId: { in: ids } } },
      },
      orderBy: newestFirst,
      include: includeMembers,
    });
    if (existing) return { conversation: existing, created: false };
    return { conversation: await tx.conversation.create(creation), created: true };
  });
}

export function listConversations(userId) {
  return prisma.conversation.findMany({
    where: { members: { some: { userId } } },
    include: includeMembers,
    orderBy: newestFirst,
  });
}

export async function requireMembership(userId, conversationId) {
  const parsed = uuidSchema.safeParse(conversationId);
  if (!parsed.success) throw new HttpError(400, "Identificador de conversación inválido");

  const member = await prisma.conversationMember.findUnique({
    where: {
      userId_conversationId: { userId, conversationId },
    },
  });
  if (!member) {
    throw new HttpError(403, "No perteneces a esta conversación");
  }
}

export async function getMemberIds(conversationId) {
  const members = await prisma.conversationMember.findMany({
    where: { conversationId },
    select: { userId: true },
  });
  return members.map((m) => m.userId);
}
