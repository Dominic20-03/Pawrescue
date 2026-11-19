import { Router } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";

const r = Router();
r.use(auth, allow("ADMIN"));

r.get("/", async (req, res) => {
  try {
    const role = req.query.role;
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

r.patch("/:id/role", async (req, res) => {
  const { role } = req.body;
  if (!["USER", "VOLUNTEER", "ADMIN"].includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  if (req.params.id === req.user.id && role !== "ADMIN") {
    return res
      .status(400)
      .json({ message: "You cannot remove your own administrator role" });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });
    res.json(user);
  } catch (error) {
    console.error("UPDATE USER ROLE ERROR:", error);
    res.status(404).json({ message: "User not found" });
  }
});

export default r;
