import { z } from "zod";

export const uuidSchema = z.string().uuid("Identificador inválido");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(100),
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    // bcrypt solo procesa los primeros 72 bytes.
    .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "La contraseña supera 72 bytes"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  memberIds: z.array(uuidSchema).min(1, "Indica al menos un participante").max(50),
});

export const messageContentSchema = z
  .string()
  .trim()
  .min(1, "El mensaje no puede estar vacío")
  .max(4000, "El mensaje supera 4000 caracteres");

// Se usa en REST y Socket.IO. senderId NO se acepta: se toma del token.
export const sendMessageSchema = z.object({
  conversationId: uuidSchema,
  content: messageContentSchema,
});

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: uuidSchema.optional(),
});
