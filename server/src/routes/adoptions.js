import { Router } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";

const r = Router();
r.use(auth);

r.get("/applications", async (req, res) => {
  try {
    const applications = await prisma.adoptionApplication.findMany({
      where: req.user.role === "ADMIN" ? {} : { applicantId: req.user.id },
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

r.post("/applications", allow("USER"), async (req, res) => {
  try {
    const { petId, livingSituation, experience, reason } = req.body;
    const cleanLiving = (livingSituation || "").trim();
    const cleanReason = (reason || "").trim();

    if (!petId || !cleanLiving || !cleanReason) {
      return res.status(400).json({
        message: "Pet selection, living situation and reason are required",
      });
    }

    const pet = await prisma.pet.findUnique({ where: { id: petId } });
    if (!pet || pet.status !== "AVAILABLE") {
      return res.status(400).json({
        message: "This pet is not currently available for adoption",
      });
    }

    const existing = await prisma.adoptionApplication.findFirst({
      where: { petId, applicantId: req.user.id, status: "PENDING" },
    });
    if (existing) {
      return res.status(409).json({
        message: "You already have a pending application for this pet",
      });
    }

    const app = await prisma.adoptionApplication.create({
      data: {
        petId,
        applicantId: req.user.id,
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

r.patch("/applications/:id/review", allow("ADMIN"), async (req, res) => {
  const { status } = req.body;
  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({ message: "Invalid decision" });
  }

  try {
    const app = await prisma.$transaction(async (tx) => {
      const current = await tx.adoptionApplication.findUnique({
        where: { id: req.params.id },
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
        data: { status, reviewedAt: new Date() },
      });
    });
    res.json(app);
  } catch (e) {
    const knownErrors = [
      "Application is no longer pending",
      "Pet is no longer available",
    ];
    if (knownErrors.includes(e.message)) {
      return res.status(400).json({ message: e.message });
    }
    console.error("REVIEW APPLICATION ERROR:", e);
    res.status(500).json({ message: "Could not review adoption application" });
  }
});

export default r;
