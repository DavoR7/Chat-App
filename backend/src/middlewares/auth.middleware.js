import { verifyToken } from "../utils/jwt.js";
import { HttpError } from "../utils/http-error.js";

export function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization ?? "").split(" ");
  if (type !== "Bearer" || !token) {
    return next(new HttpError(401, "Token requerido"));
  }
  try {
    req.userId = verifyToken(token).sub;
    next();
  } catch {
    next(new HttpError(401, "Token inválido o vencido"));
  }
}