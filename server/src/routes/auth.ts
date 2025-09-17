
import { Router } from "express";
import { db } from "../db";
import bcrypt from "bcryptjs";
import { signToken } from "../auth";

const router = Router();

router.post("/register", (req, res) => {
  const { email, password, name, gender } = req.body;
  if (!email || !password || !name || !gender) {
    return res.status(400).json({ error: "Missing fields" });
  }
  const hash = bcrypt.hashSync(password, 10);
  try {
    const stmt = db.prepare("INSERT INTO users(email,password_hash,name,gender) VALUES (?,?,?,?)");
    const info = stmt.run(email, hash, name, gender);
    const token = signToken(Number(info.lastInsertRowid));
    return res.json({ token });
  } catch (e: any) {
    if (e.code == "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(400).json({ error: "Email already exists" });
    }
    return res.status(500).json({ error: "Server error" });
  }
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
  if (!user) return res.status(400).json({ error: "Invalid credentials" });
  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.status(400).json({ error: "Invalid credentials" });
  const token = signToken(user.id);
  return res.json({ token });
});

export default router;
