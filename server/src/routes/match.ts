
import { Router } from "express";
import { authMiddleware, AuthRequest } from "../auth";
import { db } from "../db";
import type { NotifyUser } from "../types";

export default function matchRoutes(notify: NotifyUser) {
  const router = Router();

  router.get("/browse", authMiddleware, (req: AuthRequest, res) => {
    const me = db.prepare("SELECT gender FROM users WHERE id=?").get(req.userId) as any;
    const opposite = me.gender === "male" ? "female" : "male";
    const rows = db.prepare("SELECT id,name,gender,bio FROM users WHERE gender=? AND id != ? ORDER BY created_at DESC LIMIT 50").all(opposite, req.userId);
    res.json(rows);
  });

  router.post("/like/:id", authMiddleware, (req: AuthRequest, res) => {
    const likedId = Number(req.params.id);
    if (likedId === req.userId) return res.status(400).json({ error: "Cannot like yourself" });
    try {
      db.prepare("INSERT OR IGNORE INTO likes(liker_id, liked_id) VALUES(?,?)").run(req.userId, likedId);
    } catch {}
    const mutual = db.prepare("SELECT 1 FROM likes WHERE liker_id=? AND liked_id=?").get(likedId, req.userId);
    if (mutual) {
      const a = Math.min(Number(req.userId), likedId);
      const b = Math.max(Number(req.userId), likedId);
      db.prepare("INSERT OR IGNORE INTO matches(user_a,user_b) VALUES(?,?)").run(a,b);
      notify(likedId, "matched", { with: req.userId });
      notify(Number(req.userId), "matched", { with: likedId });
      return res.json({ status: "matched" });
    } else {
      notify(likedId, "liked", { by: req.userId });
      return res.json({ status: "liked" });
    }
  });

  router.get("/matches", authMiddleware, (req: AuthRequest, res) => {
    const sql = `
      SELECT m.id as match_id, 
             CASE WHEN m.user_a = ? THEN m.user_b ELSE m.user_a END AS user_id,
             u.name, u.gender
      FROM matches m
      JOIN users u ON u.id = CASE WHEN m.user_a = ? THEN m.user_b ELSE m.user_a END
      WHERE m.user_a = ? OR m.user_b = ?
      ORDER BY m.matched_at DESC
    `;
    const rows = db.prepare(sql).all(req.userId, req.userId, req.userId, req.userId);
    res.json(rows);
  });

  return router;
}
