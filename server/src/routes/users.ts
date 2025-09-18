import { Router } from "express";
import { db } from "../db";
import { authMiddleware, AuthRequest } from "../auth";
import { isUserOnline } from "../socket";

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

router.get("/online", (req, res) => {
  const idsParam = String(req.query.ids || "");
  const ids = idsParam.split(",").map(s => Number(s.trim())).filter(n => Number.isFinite(n));
  const online = ids.filter(isUserOnline);
  res.json({ online });
});

export default router;
