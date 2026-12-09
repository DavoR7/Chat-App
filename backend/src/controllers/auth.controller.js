import { registerSchema, loginSchema } from "../validators/schemas.js";
import { registerUser, loginUser } from "../services/auth.service.js";

export async function register(req, res) {
  const data = registerSchema.parse(req.body);
  const session = await registerUser(data);
  req.app.get("io")?.emit("directory:changed");
  res.status(201).json(session);
}

export async function login(req, res) {
  const data = loginSchema.parse(req.body);
  res.status(200).json(await loginUser(data));
}
