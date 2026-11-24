import { Router, type Response } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import type { Role } from "@prisma/client";

const r = Router();
r.use(auth, allow("ADMIN"));

r.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const role = req.query.role as Role | undefined;
    const users = await prisma.user.findMany({
      where: role ? { role } : {},
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(users);
  } catch (error) {
    console.error("GET USERS ERROR:", error);
    res.status(500).json({ message: "Could not load users" });
  }
});

r.patch("/:id/role", async (req: AuthRequest, res: Response) => {
  const { role } = req.body;
  if (!["USER", "VOLUNTEER", "ADMIN"].includes(role)) {
    res.status(400).json({ message: "Invalid role" });
    return;
  }

  if (req.params.id === req.user?.id && role !== "ADMIN") {
    res.status(400).json({ message: "You cannot remove your own administrator role" });
    return;
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.params.id as string },
      data: { role: role as Role },
      select: { id: true, name: true, email: true, role: true },
    });
    res.json(user);
  } catch (error) {
    console.error("UPDATE USER ROLE ERROR:", error);
    res.status(404).json({ message: "User not found" });
  }
});

export default r;
