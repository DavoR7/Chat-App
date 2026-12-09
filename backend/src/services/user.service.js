import { prisma } from "../config/prisma.js";
import { publicUserSelect } from "../utils/public-user.js";

// Lista usuarios disponibles, excluyendo al autenticado y sin contraseñas.
export function listUsers(currentUserId, limit = 50) {
  return prisma.user.findMany({
    where: { id: { not: currentUserId } },
    select: publicUserSelect,
    orderBy: { name: "asc" },
    take: limit,
  });
}
