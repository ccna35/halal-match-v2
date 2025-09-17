
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

export interface AuthRequest extends Request {
  userId?: number;
}

export function signToken(userId: number) {
  const secret = process.env.JWT_SECRET || "devsecret";
  return jwt.sign({ uid: userId }, secret, { expiresIn: "7d" });
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: "Missing Authorization" });
  const token = auth.replace(/^Bearer\s+/i, "");
  try {
    const secret = process.env.JWT_SECRET || "devsecret";
    const payload = jwt.verify(token, secret) as { uid: number };
    req.userId = payload.uid;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
}
