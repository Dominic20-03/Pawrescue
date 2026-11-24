import { Router, type Response } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import type { Urgency } from "@prisma/client";

const r = Router();

r.use(auth);

// Get rescue reports
r.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const where =
      req.user?.role === "ADMIN"
        ? {}
        : req.user?.role === "VOLUNTEER"
          ? { assignments: { some: { volunteerId: req.user.id } } }
          : { reporterId: req.user?.id };

    const reports = await prisma.rescueReport.findMany({
      where,
      include: {
        reporter: { select: { name: true } },
        pet: true,
        assignments: {
          include: {
            volunteer: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(reports);
  } catch (error) {
    console.error("GET REPORTS ERROR:", error);
    res.status(500).json({ message: "Could not load reports" });
  }
});

// Submit a rescue report
r.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const {
      animalDescription,
      location,
      urgency = "MEDIUM",
      details,
      petName,
      species,
      breed,
    } = req.body;

    const cleanDescription = (animalDescription || "").trim();
    const cleanLocation = (location || "").trim();

    if (!cleanDescription || !cleanLocation) {
      res.status(400).json({
        message: "Animal description and location are required",
      });
      return;
    }

    const validUrgency: Urgency = ["LOW", "MEDIUM", "HIGH"].includes(urgency)
      ? (urgency as Urgency)
      : "MEDIUM";

    const report = await prisma.rescueReport.create({
      data: {
        reporterId: req.user!.id,
        animalDescription: cleanDescription,
        location: cleanLocation,
        urgency: validUrgency,
        details: details?.trim() || null,
        petName: petName?.trim() || "Rescue case",
        species: species?.trim() || "Dog",
        breed: breed?.trim() || null,
      },
    });

    res.status(201).json(report);
  } catch (error) {
    console.error("CREATE REPORT ERROR:", error);
    res.status(500).json({ message: "Could not create report" });
  }
});

// Admin reviews a rescue report
r.patch("/:id/review", allow("ADMIN"), async (req: AuthRequest, res: Response) => {
  const { status, pet } = req.body;

  if (!["VERIFIED", "REJECTED"].includes(status)) {
    res.status(400).json({
      message: "Invalid review decision",
    });
    return;
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const report = await tx.rescueReport.findUnique({
        where: { id: req.params.id as string },
      });

      if (!report) {
        return null;
      }

      // A rejected report does not create a Pet.
      // A verified report creates a Pet if one does not exist.
      let petId = report.petId;

      if (status === "VERIFIED" && !petId) {
        const petName =
          pet?.name?.trim() || report.petName?.trim() || "Rescue case";
        const species = pet?.species?.trim() || report.species?.trim() || "Dog";
        const breed =
          pet?.breed !== undefined
            ? pet.breed?.trim() || null
            : report.breed || null;

        // Generate a unique, sequential Pet ID.
        const sequenceResult = await tx.$queryRaw<{ value: bigint | number }[]>`
          SELECT nextval('pet_id_seq') AS value
        `;

        const petCode = `PET-${sequenceResult[0].value.toString()}`;

        const createdPet = await tx.pet.create({
          data: {
            id: petCode,
            name: petName,
            species,
            breed,
            description: report.animalDescription,
            status: "IN_RESCUE",
          },
        });

        petId = createdPet.id;
      }

      return tx.rescueReport.update({
        where: { id: report.id },
        data: {
          status,
          reviewedAt: new Date(),
          petId,
          ...(pet?.name ? { petName: pet.name.trim() } : {}),
          ...(pet?.species ? { species: pet.species.trim() } : {}),
          ...(pet?.breed !== undefined
            ? { breed: pet.breed?.trim() || null }
            : {}),
        },
        include: {
          pet: true,
          reporter: { select: { name: true } },
        },
      });
    });

    if (!result) {
      res.status(404).json({
        message: "Report not found",
      });
      return;
    }

    res.json(result);
  } catch (error) {
    console.error("REPORT REVIEW ERROR:", error);
    res.status(500).json({
      message: "Could not review report",
    });
  }
});

export default r;
