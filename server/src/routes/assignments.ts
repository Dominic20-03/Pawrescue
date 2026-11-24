import { Router, type Response } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import type { AssignmentStatus } from "@prisma/client";

const r = Router();
r.use(auth);

r.get("/mine", allow("VOLUNTEER", "ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const assignments = await prisma.rescueAssignment.findMany({
      where: req.user?.role === "ADMIN" ? {} : { volunteerId: req.user?.id },
      include: {
        report: true,
        pet: true,
        volunteer: { select: { name: true, email: true } },
      },
      orderBy: { assignedAt: "desc" },
    });
    res.json(assignments);
  } catch (error) {
    console.error("GET ASSIGNMENTS ERROR:", error);
    res.status(500).json({ message: "Could not load assignments" });
  }
});

r.post("/", allow("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { reportId, volunteerId, petId } = req.body;
    if (!reportId || !volunteerId) {
      res.status(400).json({ message: "Report ID and Volunteer ID are required" });
      return;
    }

    const report = await prisma.rescueReport.findUnique({
      where: { id: reportId },
      include: { pet: true },
    });
    const volunteer = await prisma.user.findUnique({
      where: { id: volunteerId },
    });

    if (
      !report ||
      report.status !== "VERIFIED" ||
      !volunteer ||
      volunteer.role !== "VOLUNTEER"
    ) {
      res.status(400).json({
        message: "Choose a verified report and a valid volunteer",
      });
      return;
    }

    const assignedPetId = petId || report.petId;

    const assignment = await prisma.rescueAssignment.create({
      data: {
        reportId,
        volunteerId,
        petId: assignedPetId,
      },
      include: {
        report: true,
        pet: true,
        volunteer: { select: { name: true, email: true } },
      },
    });

    res.status(201).json(assignment);
  } catch (error) {
    console.error("ASSIGN VOLUNTEER ERROR:", error);
    res.status(500).json({ message: "Could not assign volunteer" });
  }
});

r.patch("/:id/progress", allow("VOLUNTEER", "ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { status, progressNote } = req.body;
    const a = await prisma.rescueAssignment.findUnique({
      where: { id: req.params.id as string },
    });
    if (!a) {
      res.status(404).json({ message: "Assignment not found" });
      return;
    }

    if (req.user?.role !== "ADMIN" && a.volunteerId !== req.user?.id) {
      res.status(403).json({
        message: "Only the assigned volunteer can update this operation",
      });
      return;
    }

    if (
      ![
        "ASSIGNED",
        "IN_PROGRESS",
        "RESCUED",
        "COMPLETED",
        "CANCELLED",
      ].includes(status)
    ) {
      res.status(400).json({ message: "Invalid progress status" });
      return;
    }

    const updated = await prisma.rescueAssignment.update({
      where: { id: a.id },
      data: {
        status: status as AssignmentStatus,
        progressNote: progressNote !== undefined ? (progressNote ? progressNote.trim() : null) : a.progressNote,
      },
    });

    if (a.petId && ["RESCUED", "COMPLETED"].includes(status)) {
      await prisma.pet.update({
        where: { id: a.petId },
        data: { status: "IN_CARE" },
      });
    }

    res.json(updated);
  } catch (error) {
    console.error("UPDATE PROGRESS ERROR:", error);
    res.status(500).json({ message: "Could not update progress" });
  }
});

export default r;
