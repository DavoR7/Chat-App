import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { createToken } from "../utils/jwt.js";
import { publicUserSelect } from "../utils/public-user.js";

const SALT_ROUNDS = 10;

export async function registerUser({ name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError(409, "El correo ya está registrado");

  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: { name, email, password: hash },
      select: publicUserSelect,
    });
    return { user, token: createToken(user.id) };
  } catch (error) {
    // Dos registros simultáneos con el mismo correo.
    if (error?.code === "P2002") throw new HttpError(409, "El correo ya está registrado");
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const found = await prisma.user.findUnique({ where: { email } });
  const valid = found ? await bcrypt.compare(password, found.password) : false;
  if (!found || !valid) throw new HttpError(401, "Credenciales incorrectas");

  const { id, name } = found;
  return { user: { id, name, email: found.email }, token: createToken(id) };
}
