import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { HttpError, asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers and underscores only"),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const publicUser = ({ id, username, email, role, avatarUrl }) => ({ id, username, email, role, avatarUrl });
const signToken = (user) =>
  jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  });

router.post("/register", validate(registerSchema), asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { username, email, passwordHash, leaderboard: { create: {} } },
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));

router.post("/login", validate(loginSchema), asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  const valid = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!valid) throw new HttpError(401, "Incorrect email or password.");
  res.json({ token: signToken(user), user: publicUser(user) });
}));

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw new HttpError(401, "Account no longer exists.");
  res.json({ user: publicUser(user) });
}));

export default router;
