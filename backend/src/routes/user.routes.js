import { Router } from "express";
import { getUsers } from "../controllers/user.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, getUsers);

export default router;
