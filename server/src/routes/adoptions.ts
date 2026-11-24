import { Router, type Response } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import type { ApplicationStatus } from "@prisma/client";

const r = Router();
r.use(auth);

r.get("/applications", async (req: AuthRequest, res: Response) => {
  try {
    const applications = await prisma.adoptionApplication.findMany({
      where: req.user?.role === "ADMIN" ? {} : { applicantId: req.user?.id },
      include: {
        pet: true,
        applicant: { select: { name: true, email: true } },
        adoption: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(applications);
  } catch (error) {
    console.error("GET APPLICATIONS ERROR:", error);
    res.status(500).json({ message: "Could not load adoption applications" });
  }
});

r.post("/applications", allow("USER"), async (req: AuthRequest, res: Response) => {
  try {
    const { petId, livingSituation, experience, reason } = req.body;
    const cleanLiving = (livingSituation || "").trim();
    const cleanReason = (reason || "").trim();

    if (!petId || !cleanLiving || !cleanReason) {
      res.status(400).json({
        message: "Pet selection, living situation and reason are required",
      });
      return;
    }

    const pet = await prisma.pet.findUnique({ where: { id: petId } });
    if (!pet || pet.status !== "AVAILABLE") {
      res.status(400).json({
        message: "This pet is not currently available for adoption",
      });
      return;
    }

    const existing = await prisma.adoptionApplication.findFirst({
      where: { petId, applicantId: req.user!.id, status: "PENDING" },
    });
    if (existing) {
      res.status(409).json({
        message: "You already have a pending application for this pet",
      });
      return;
    }

    const app = await prisma.adoptionApplication.create({
      data: {
        petId,
        applicantId: req.user!.id,
        livingSituation: cleanLiving,
        experience: experience ? experience.trim() : null,
        reason: cleanReason,
      },
    });

    res.status(201).json(app);
  } catch (error) {
    console.error("CREATE APPLICATION ERROR:", error);
    res.status(500).json({ message: "Could not submit adoption application" });
  }
});

r.patch("/applications/:id/review", allow("ADMIN"), async (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  if (!["APPROVED", "REJECTED"].includes(status)) {
    res.status(400).json({ message: "Invalid decision" });
    return;
  }

  try {
    const app = await prisma.$transaction(async (tx) => {
      const current = await tx.adoptionApplication.findUnique({
        where: { id: req.params.id as string },
      });
      if (!current || current.status !== "PENDING") {
        throw new Error("Application is no longer pending");
      }
      if (status === "APPROVED") {
        const pet = await tx.pet.findUnique({ where: { id: current.petId } });
        if (!pet || pet.status !== "AVAILABLE") {
          throw new Error("Pet is no longer available");
        }
        await tx.adoption.create({
          data: {
            applicationId: current.id,
            petId: current.petId,
            adopterId: current.applicantId,
          },
        });
        await tx.pet.update({
          where: { id: current.petId },
          data: { status: "ADOPTED" },
        });
      }
      return tx.adoptionApplication.update({
        where: { id: current.id },
        data: { status: status as ApplicationStatus, reviewedAt: new Date() },
      });
    });
    res.json(app);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Error";
    const knownErrors = [
      "Application is no longer pending",
      "Pet is no longer available",
    ];
    if (knownErrors.includes(message)) {
      res.status(400).json({ message });
      return;
    }
    console.error("REVIEW APPLICATION ERROR:", e);
    res.status(500).json({ message: "Could not review adoption application" });
  }
});

export default r;
