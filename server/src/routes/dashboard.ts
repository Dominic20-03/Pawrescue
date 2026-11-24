import { Router, type Response } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";

const r = Router();

r.get("/stats", auth, allow("ADMIN"), async (_req: AuthRequest, res: Response) => {
  try {
    const [
      reports,
      pendingReports,
      activeRescues,
      pets,
      availablePets,
      pendingApplications,
      completedAdoptions,
      users,
      volunteers,
    ] = await Promise.all([
      prisma.rescueReport.count(),
      prisma.rescueReport.count({ where: { status: "PENDING" } }),
      prisma.rescueAssignment.count({
        where: { status: { in: ["ASSIGNED", "IN_PROGRESS"] } },
      }),
      prisma.pet.count(),
      prisma.pet.count({ where: { status: "AVAILABLE" } }),
      prisma.adoptionApplication.count({ where: { status: "PENDING" } }),
      prisma.adoption.count(),
      prisma.user.count(),
      prisma.user.count({ where: { role: "VOLUNTEER" } }),
    ]);

    res.json({
      reports,
      pendingReports,
      activeRescues,
      pets,
      availablePets,
      pendingApplications,
      completedAdoptions,
      users,
      volunteers,
    });
  } catch (error) {
    console.error("GET DASHBOARD STATS ERROR:", error);
    res.status(500).json({ message: "Could not load dashboard statistics" });
  }
});

export default r;
