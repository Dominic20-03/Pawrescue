import type { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import type { AuthRequest, JwtPayload } from "../types.js";
import type { Role } from "@prisma/client";

export async function auth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }
    const secret = process.env.JWT_SECRET || "";
    const payload = jwt.verify(token, secret) as JwtPayload;
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) {
      res.status(401).json({ message: "Account not found" });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

export const allow =
  (...roles: Role[]) =>
  (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (req.user?.role && roles.includes(req.user.role)) {
      next();
    } else {
      res.status(403).json({
        message: "You do not have permission to perform this action",
      });
    }
  };
