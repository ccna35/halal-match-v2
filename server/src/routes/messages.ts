import { Router } from "express";
import { authMiddleware, AuthRequest } from "../auth";
import { db } from "../db";
import type { NotifyUser } from "../types";

export default function messageRoutes(notify: NotifyUser) {
  const router = Router();

  router.get("/:matchId", authMiddleware, (req: AuthRequest, res) => {
    const matchId = Number(req.params.matchId);
    const isMine = db
      .prepare("SELECT 1 FROM matches WHERE id=? AND (user_a=? OR user_b=?)")
      .get(matchId, req.userId, req.userId);
    if (!isMine) return res.status(403).json({ error: "Forbidden" });
    const msgs = db
      .prepare(
        "SELECT id,sender_id,body,sent_at FROM messages WHERE match_id=? ORDER BY id ASC"
      )
      .all(matchId);
    res.json(msgs);
  });

  router.get(
    "/:matchId/read-state",
    authMiddleware,
    (req: AuthRequest, res) => {
      const matchId = Number(req.params.matchId);
      const row = db
        .prepare("SELECT user_a, user_b FROM matches WHERE id=?")
        .get(matchId) as any;
      if (!row || (row.user_a !== req.userId && row.user_b !== req.userId))
        return res.status(403).json({ error: "Forbidden" });
      const otherId = row.user_a === req.userId ? row.user_b : row.user_a;
      const myRead = db
        .prepare(
          "SELECT last_read_message_id FROM match_reads WHERE match_id=? AND user_id=?"
        )
        .get(matchId, req.userId) as any;
      const peerRead = db
        .prepare(
          "SELECT last_read_message_id FROM match_reads WHERE match_id=? AND user_id=?"
        )
        .get(matchId, otherId) as any;
      res.json({
        myLastRead: myRead?.last_read_message_id || 0,
        peerLastRead: peerRead?.last_read_message_id || 0,
      });
    }
  );

  router.post("/:matchId", authMiddleware, (req: AuthRequest, res) => {
    const matchId = Number(req.params.matchId);
    const match = db
      .prepare("SELECT user_a, user_b FROM matches WHERE id=?")
      .get(matchId) as any;
    if (!match || (match.user_a != req.userId && match.user_b != req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const { body } = req.body;
    const info = db
      .prepare("INSERT INTO messages(match_id,sender_id,body) VALUES(?,?,?)")
      .run(matchId, req.userId, body);
    const otherId = match.user_a == req.userId ? match.user_b : match.user_a;
    const fromName = (
      db.prepare("SELECT name FROM users WHERE id=?").get(req.userId) as any
    )?.name;

    notify(otherId, "message", { matchId, from: req.userId, fromName, body });

    // Notification history
    const snippet = String(body || "").slice(0, 140);
    db.prepare(
      "INSERT INTO notifications(user_id,type,payload) VALUES (?,?,?)"
    ).run(
      otherId,
      "message",
      JSON.stringify({ matchId, from: req.userId, fromName, snippet })
    );

    res.json({ id: info.lastInsertRowid });
  });

  router.post("/:matchId/read", authMiddleware, (req: AuthRequest, res) => {
    const matchId = Number(req.params.matchId);
    const match = db
      .prepare("SELECT user_a, user_b FROM matches WHERE id=?")
      .get(matchId) as any;
    if (!match || (match.user_a != req.userId && match.user_b != req.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const otherId = match.user_a == req.userId ? match.user_b : match.user_a;
    let { lastReadMessageId } = req.body || {};
    if (!lastReadMessageId) {
      const row = db
        .prepare(
          "SELECT MAX(id) as maxId FROM messages WHERE match_id=? AND sender_id != ?"
        )
        .get(matchId, req.userId) as any;
      lastReadMessageId = row?.maxId || 0;
    }
    db.prepare(
      `
      INSERT INTO match_reads(match_id,user_id,last_read_message_id,updated_at)
      VALUES (?,?,?,CURRENT_TIMESTAMP)
      ON CONFLICT(match_id,user_id) DO UPDATE SET
        last_read_message_id = CASE WHEN excluded.last_read_message_id > match_reads.last_read_message_id THEN excluded.last_read_message_id ELSE match_reads.last_read_message_id END,
        updated_at = CURRENT_TIMESTAMP
    `
    ).run(matchId, req.userId, lastReadMessageId);
    notify(otherId, "read", {
      matchId,
      readerId: req.userId,
      lastReadMessageId,
    });
    res.json({ ok: true, lastReadMessageId });
  });

  return router;
}
