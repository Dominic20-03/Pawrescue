import { Router, type Response } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import type { HealthStatus } from "@prisma/client";

const r = Router();

r.get("/medical", auth, allow("ADMIN", "VOLUNTEER"), async (_req: AuthRequest, res: Response) => {
  try {
    const records = await prisma.medicalRecord.findMany({
      include: { pet: true, recordedBy: { select: { name: true } } },
      orderBy: { visitDate: "desc" },
    });
    res.json(records);
  } catch (error) {
    console.error("GET MEDICAL RECORDS ERROR:", error);
    res.status(500).json({ message: "Could not load medical records" });
  }
});

r.post("/medical", auth, allow("ADMIN", "VOLUNTEER"), async (req: AuthRequest, res: Response) => {
  try {
    const {
      petId,
      examination,
      diagnosis,
      treatment,
      visitDate,
      healthStatus,
    } = req.body;

    const cleanExam = (examination || "").trim();
    if (!petId || !cleanExam) {
      res.status(400).json({ message: "Pet and examination are required" });
      return;
    }

    const record = await prisma.medicalRecord.create({
      data: {
        petId,
        recordedById: req.user!.id,
        examination: cleanExam,
        diagnosis: diagnosis ? diagnosis.trim() : null,
        treatment: treatment ? treatment.trim() : null,
        visitDate: visitDate ? new Date(visitDate) : undefined,
      },
      include: { pet: true, recordedBy: { select: { name: true } } },
    });

    if (
      healthStatus &&
      ["GOOD", "FAIR", "POOR", "CRITICAL", "UNKNOWN"].includes(healthStatus)
    ) {
      await prisma.pet.update({
        where: { id: petId },
        data: { healthStatus: healthStatus as HealthStatus },
      });
    }

    res.status(201).json(record);
  } catch (error) {
    console.error("CREATE MEDICAL RECORD ERROR:", error);
    res.status(500).json({ message: "Could not create medical record" });
  }
});

r.get("/shelters", auth, allow("ADMIN", "VOLUNTEER"), async (_req: AuthRequest, res: Response) => {
  try {
    const shelters = await prisma.shelter.findMany({
      include: { stays: { where: { checkOut: null }, include: { pet: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(shelters);
  } catch (error) {
    console.error("GET SHELTERS ERROR:", error);
    res.status(500).json({ message: "Could not load shelters" });
  }
});

r.post("/shelters", auth, allow("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, capacity, phone } = req.body;
    const cleanName = (name || "").trim();
    const cleanAddress = (address || "").trim();
    const cap = Number(capacity);

    if (!cleanName || !cleanAddress || !Number.isInteger(cap) || cap < 1) {
      res.status(400).json({
        message: "Shelter name, address and positive whole capacity are required",
      });
      return;
    }

    const shelter = await prisma.shelter.create({
      data: {
        name: cleanName,
        address: cleanAddress,
        capacity: cap,
        phone: phone ? String(phone).trim() : null,
      },
    });
    res.status(201).json(shelter);
  } catch (error) {
    console.error("CREATE SHELTER ERROR:", error);
    res.status(500).json({ message: "Could not create shelter" });
  }
});

r.post("/shelters/stays", auth, allow("ADMIN"), async (req: AuthRequest, res: Response) => {
  const { petId, shelterId, notes } = req.body;
  if (!petId || !shelterId) {
    res.status(400).json({ message: "Pet ID and Shelter ID are required" });
    return;
  }

  try {
    const stay = await prisma.$transaction(async (tx) => {
      const shelter = await tx.shelter.findUnique({
        where: { id: shelterId },
        include: { stays: { where: { checkOut: null } } },
      });
      if (!shelter) throw new Error("Shelter not found");
      if (shelter.stays.length >= shelter.capacity) {
        throw new Error("Shelter capacity has been reached");
      }
      const active = await tx.shelterStay.findFirst({
        where: { petId, checkOut: null },
      });
      if (active) throw new Error("Pet already has an active shelter stay");

      const s = await tx.shelterStay.create({
        data: { petId, shelterId, notes: notes ? notes.trim() : null },
      });
      await tx.pet.update({
        where: { id: petId },
        data: { status: "IN_SHELTER" },
      });
      return s;
    });
    res.status(201).json(stay);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Error";
    const knownErrors = [
      "Shelter not found",
      "Shelter capacity has been reached",
      "Pet already has an active shelter stay",
    ];
    if (knownErrors.includes(message)) {
      res.status(400).json({ message });
      return;
    }
    console.error("CREATE SHELTER STAY ERROR:", e);
    res.status(500).json({ message: "Could not record shelter stay" });
  }
});

r.patch(
  "/shelters/stays/:id/checkout",
  auth,
  allow("ADMIN"),
  async (req: AuthRequest, res: Response) => {
    try {
      const stay = await prisma.shelterStay.update({
        where: { id: req.params.id as string },
        data: { checkOut: new Date() },
      });
      await prisma.pet.update({
        where: { id: stay.petId },
        data: { status: "IN_CARE" },
      });
      res.json(stay);
    } catch (error) {
      console.error("CHECKOUT STAY ERROR:", error);
      res.status(404).json({ message: "Active stay not found" });
    }
  },
);

export default r;
