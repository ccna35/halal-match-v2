import { Router } from "express";
import { authMiddleware, AuthRequest } from "../auth";
import { db } from "../db";
import type { NotifyUser } from "../types";

function maybeNum(x: any) {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
}

export default function matchRoutes(notify: NotifyUser) {
  const router = Router();

  // Browse with filters (joins profiles)
  router.get("/browse", authMiddleware, (req: AuthRequest, res) => {
    const me = db
      .prepare("SELECT gender FROM users WHERE id=?")
      .get(req.userId) as any;
    const opposite = me.gender === "male" ? "female" : "male";

    const {
      minAge,
      maxAge,
      location,
      skinColor,
      maritalStatus,
      minHeight,
      maxHeight,
      minWeight,
      maxWeight,
    } = req.query as Record<string, string>;

    const conds: string[] = ["u.gender = ? AND u.id != ?"];
    const params: any[] = [opposite, req.userId];

    if (location) {
      conds.push("p.location LIKE ?");
      params.push(`%${location}%`);
    }
    if (skinColor) {
      conds.push("p.skin_color = ?");
      params.push(skinColor);
    }
    if (maritalStatus) {
      conds.push("p.marital_status = ?");
      params.push(maritalStatus);
    }

    const minH = maybeNum(minHeight),
      maxH = maybeNum(maxHeight);
    const minW = maybeNum(minWeight),
      maxW = maybeNum(maxWeight);
    const minA = maybeNum(minAge),
      maxA = maybeNum(maxAge);

    if (minH !== null) {
      conds.push("p.height_cm IS NOT NULL AND p.height_cm >= ?");
      params.push(minH);
    }
    if (maxH !== null) {
      conds.push("p.height_cm IS NOT NULL AND p.height_cm <= ?");
      params.push(maxH);
    }
    if (minW !== null) {
      conds.push("p.weight_kg IS NOT NULL AND p.weight_kg >= ?");
      params.push(minW);
    }
    if (maxW !== null) {
      conds.push("p.weight_kg IS NOT NULL AND p.weight_kg <= ?");
      params.push(maxW);
    }
    // age using julianday
    if (minA !== null) {
      conds.push(
        "p.birth_date IS NOT NULL AND ((julianday('now') - julianday(p.birth_date))/365.25) >= ?"
      );
      params.push(minA);
    }
    if (maxA !== null) {
      conds.push(
        "p.birth_date IS NOT NULL AND ((julianday('now') - julianday(p.birth_date))/365.25) <= ?"
      );
      params.push(maxA);
    }

    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";

    const rows = db
      .prepare(
        `
      SELECT u.id, u.name, u.gender,
             p.birth_date, p.location, p.skin_color, p.marital_status, p.height_cm, p.weight_kg, p.about
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      ${where}
      ORDER BY u.created_at DESC
      LIMIT 100
    `
      )
      .all(...params);

    res.json(rows);
  });

  // Like / Match (also insert notification rows)
  router.post("/like/:id", authMiddleware, (req: AuthRequest, res) => {
    const likedId = Number(req.params.id);
    if (likedId === req.userId)
      return res.status(400).json({ error: "Cannot like yourself" });
    try {
      db.prepare(
        "INSERT OR IGNORE INTO likes(liker_id, liked_id) VALUES(?,?)"
      ).run(req.userId, likedId);
    } catch {}

    const mutual = db
      .prepare("SELECT 1 FROM likes WHERE liker_id=? AND liked_id=?")
      .get(likedId, req.userId);
    const likerName = (
      db.prepare("SELECT name FROM users WHERE id=?").get(req.userId) as any
    )?.name;
    const likedName = (
      db.prepare("SELECT name FROM users WHERE id=?").get(likedId) as any
    )?.name;

    if (mutual) {
      const a = Math.min(Number(req.userId), likedId);
      const b = Math.max(Number(req.userId), likedId);
      db.prepare(
        "INSERT OR IGNORE INTO matches(user_a,user_b) VALUES(?,?)"
      ).run(a, b);

      // live
      notify(likedId, "matched", { with: req.userId, withName: likerName });
      notify(Number(req.userId), "matched", {
        with: likedId,
        withName: likedName,
      });

      // history
      const ins = db.prepare(
        "INSERT INTO notifications(user_id,type,payload) VALUES (?,?,?)"
      );
      ins.run(
        likedId,
        "matched",
        JSON.stringify({ with: req.userId, withName: likerName })
      );
      ins.run(
        Number(req.userId),
        "matched",
        JSON.stringify({ with: likedId, withName: likedName })
      );

      return res.json({ status: "matched" });
    } else {
      notify(likedId, "liked", { by: req.userId, byName: likerName });
      db.prepare(
        "INSERT INTO notifications(user_id,type,payload) VALUES (?,?,?)"
      ).run(
        likedId,
        "liked",
        JSON.stringify({ by: req.userId, byName: likerName })
      );
      return res.json({ status: "liked" });
    }
  });

  // Existing matches list unchanged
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
    const rows = db
      .prepare(sql)
      .all(req.userId, req.userId, req.userId, req.userId);
    res.json(rows);
  });

  return router;
}
