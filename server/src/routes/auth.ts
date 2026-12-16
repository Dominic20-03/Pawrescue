import { Router, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { auth } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";

const router = Router();

const tokenFor = (user: { id: string; role: string }) => {  //jwt token
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/register", async (req, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;
    const cleanName = (name || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPhone = phone ? String(phone).trim() : null;

    if (!cleanName || !cleanEmail || !password || password.length < 8) {
      res.status(400).json({
        message: "Name, valid email and a password of at least 8 characters are required",
      });
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({
        message: "Please enter a valid email address",
      });
      return;
    }

    const exists = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });
    if (exists) {
      res.status(409).json({ message: "Email is already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({       //user create
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash,
      },
    });

    res.status(201).json({               //token create send request
      token: tokenFor(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e) {
    console.error("REGISTER ERROR:", e);
    res.status(500).json({ message: "Could not register account" });
  }
});

router.post("/login", async (req, res: Response) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = (email || "").trim().toLowerCase();

    if (!cleanEmail || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ message: "Email or password is incorrect" });
      return;
    }

    res.json({
      token: tokenFor(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e) {
    console.error("LOGIN ERROR:", e);
    res.status(500).json({ message: "Could not sign in, please try again later" });
  }
});

router.get("/me", auth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

export default router;
