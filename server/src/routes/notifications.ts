import { Router } from "express";
import { authMiddleware, AuthRequest } from "../auth";
import { db } from "../db";

const router = Router();

// List notifications (history)
router.get("/", authMiddleware, (req: AuthRequest, res) => {
  const limit = Math.min(Number(req.query.limit || 50), 200);
  const rows = db
    .prepare(
      `
    SELECT id, type, payload, created_at, read_at
    FROM notifications
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT ?
  `
    )
    .all(req.userId, limit)
    .map((r) => ({ ...r, payload: JSON.parse(r.payload || "{}") }));
  res.json(rows);
});

// Mark one as read
router.post("/read/:id", authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare(
    `UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`
  ).run(id, req.userId);
  res.json({ ok: true });
});

// Mark all as read
router.post("/read-all", authMiddleware, (req: AuthRequest, res) => {
  db.prepare(
    `UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND read_at IS NULL`
  ).run(req.userId);
  res.json({ ok: true });
});

export default router;
