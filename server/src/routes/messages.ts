
import { Router } from "express";
import { authMiddleware, AuthRequest } from "../auth";
import { db } from "../db";
import type { NotifyUser } from "../types";

export default function messageRoutes(notify: NotifyUser) {
  const router = Router();

  router.get("/:matchId", authMiddleware, (req: AuthRequest, res) => {
    const matchId = Number(req.params.matchId);
    const isMine = db.prepare("SELECT 1 FROM matches WHERE id=? AND (user_a=? OR user_b=?)").get(matchId, req.userId, req.userId);
    if (!isMine) return res.status(403).json({ error: "Forbidden" });
    const msgs = db.prepare("SELECT id,sender_id,body,sent_at FROM messages WHERE match_id=? ORDER BY id ASC").all(matchId);
    res.json(msgs);
  });

  router.post("/:matchId", authMiddleware, (req: AuthRequest, res) => {
    const matchId = Number(req.params.matchId);
    const match = db.prepare("SELECT user_a, user_b FROM matches WHERE id=?").get(matchId) as any;
    if (!match || (match.user_a != req.userId && match.user_b != req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const { body } = req.body;
    const info = db.prepare("INSERT INTO messages(match_id,sender_id,body) VALUES(?,?,?)").run(matchId, req.userId, body);
    const otherId = match.user_a == req.userId ? match.user_b : match.user_a;
    notify(otherId, "message", { matchId, from: req.userId, body });
    res.json({ id: info.lastInsertRowid });
  });

  return router;
}
