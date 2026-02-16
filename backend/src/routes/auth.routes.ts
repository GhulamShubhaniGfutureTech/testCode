import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db";
import { env } from "../env";
import { requireAuth, AuthRequest } from "../middleware/auth.middleware";
import { generateAblyToken } from "../services/ably.service";
import { getAblyToken, getMe, login, register } from "../controller/auth.controller";

const router = Router();

router.post("/register",register);

router.post("/login", login);

router.get("/me", requireAuth, getMe);

router.get("/ably-token", requireAuth, getAblyToken);

export default router;
