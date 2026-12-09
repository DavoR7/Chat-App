import { ZodError } from "zod";

export function errorHandler(error, req, res, next) {
  if (error instanceof ZodError) {
    return res.status(400).json({ error: "Datos inválidos", details: error.issues });
  }
  if (error.status) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error); // detalle solo en el servidor
  res.status(500).json({ error: "Error interno del servidor" });
}