
import { Router } from "express";
import { db } from "../db";
import { authMiddleware, AuthRequest } from "../auth";

const router = Router();

router.get("/by-email", (req, res) => {
  const email = String(req.query.email || "");
  const row = db.prepare("SELECT id,email,name,gender FROM users WHERE email=?").get(email);
  res.json(row || null);
});

router.get("/me", authMiddleware, (req: AuthRequest, res) => {
  const row = db.prepare("SELECT id,email,name,gender,bio,created_at FROM users WHERE id=?").get(req.userId);
  res.json(row || null);
});

export default router;
