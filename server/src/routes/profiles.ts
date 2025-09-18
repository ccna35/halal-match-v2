import { Router } from "express";
import { authMiddleware, AuthRequest } from "../auth";
import { db } from "../db";
import type { NotifyUser } from "../types";

export default function profilesRoutes(notify: NotifyUser) {
  const router = Router();

  // Ensure profile row exists for a user
  function ensureProfile(userId: number) {
    db.prepare(
      `
      INSERT INTO profiles(user_id)
      VALUES (?)
      ON CONFLICT(user_id) DO NOTHING
    `
    ).run(userId);
  }

  router.get("/me", authMiddleware, (req: AuthRequest, res) => {
    ensureProfile(req.userId!);
    const row = db
      .prepare(
        `
      SELECT u.id, u.name, u.gender, u.email, p.birth_date, p.location, p.skin_color, p.marital_status, p.height_cm, p.weight_kg, p.about
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      WHERE u.id = ?
    `
      )
      .get(req.userId);
    res.json(row || null);
  });

  router.post("/me", authMiddleware, (req: AuthRequest, res) => {
    ensureProfile(req.userId!);
    const allowed = [
      "birth_date",
      "location",
      "skin_color",
      "marital_status",
      "height_cm",
      "weight_kg",
      "about",
    ] as const;
    const sets: string[] = [];
    const params: any[] = [];
    for (const k of allowed) {
      if (k in req.body) {
        sets.push(`${k} = ?`);
        params.push(req.body[k]);
      }
    }
    if (!sets.length) return res.json({ ok: true });
    params.push(req.userId);
    db.prepare(
      `UPDATE profiles SET ${sets.join(
        ", "
      )}, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`
    ).run(...params);
    const row = db
      .prepare(`SELECT * FROM profiles WHERE user_id = ?`)
      .get(req.userId);
    res.json({ ok: true, profile: row });
  });

  // Public profile (records a visit + notification, rate-limited to > 60min since last view by same viewer)
  router.get("/:id", authMiddleware, (req: AuthRequest, res) => {
    const targetId = Number(req.params.id);
    const row = db
      .prepare(
        `
      SELECT u.id, u.name, u.gender, p.birth_date, p.location, p.skin_color, p.marital_status, p.height_cm, p.weight_kg, p.about
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      WHERE u.id = ?
    `
      )
      .get(targetId);
    if (!row) return res.status(404).json({ error: "Not found" });

    // record visit if not self
    if (targetId !== req.userId) {
      const prev = db
        .prepare(
          "SELECT last_viewed_at FROM profile_views WHERE viewer_id=? AND viewed_id=?"
        )
        .get(req.userId, targetId) as any;
      const nowMs = Date.now();
      let shouldNotify = true;
      if (prev?.last_viewed_at) {
        const prevMs = Date.parse(prev.last_viewed_at.replace(" ", "T") + "Z");
        shouldNotify =
          !Number.isFinite(prevMs) || nowMs - prevMs > 60 * 60 * 1000; // > 60 min
      }
      db.prepare(
        `
        INSERT INTO profile_views(viewer_id, viewed_id) VALUES (?,?)
        ON CONFLICT(viewer_id, viewed_id) DO UPDATE SET
          views_count = views_count + 1,
          last_viewed_at = CURRENT_TIMESTAMP
      `
      ).run(req.userId, targetId);

      if (shouldNotify) {
        const byName = (
          db.prepare("SELECT name FROM users WHERE id=?").get(req.userId) as any
        )?.name;
        // live
        notify(targetId, "profile_visit", { by: req.userId, byName });
        // history
        db.prepare(
          "INSERT INTO notifications(user_id,type,payload) VALUES (?,?,?)"
        ).run(
          targetId,
          "profile_visit",
          JSON.stringify({ by: req.userId, byName })
        );
      }
    }

    res.json(row);
  });

  return router;
}
