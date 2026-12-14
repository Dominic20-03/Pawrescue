import { Router, type Response } from "express";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import { ServiceError } from "../services/errors.js";
import {
  checkoutShelterStay,
  createMedicalRecord,
  createShelter,
  createShelterStay,
  getMedicalRecords,
  getShelters,
} from "../services/operations.service.js";

const r = Router();

r.get("/medical", auth, allow("ADMIN", "VOLUNTEER"), async (_req: AuthRequest, res: Response) => {
  try {
    const records = await getMedicalRecords();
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

    const record = await createMedicalRecord(req.user!.id, {
      petId,
      examination: cleanExam,
      diagnosis,
      treatment,
      visitDate,
      healthStatus,
    });

    res.status(201).json(record);
  } catch (error) {
    console.error("CREATE MEDICAL RECORD ERROR:", error);
    res.status(500).json({ message: "Could not create medical record" });
  }
});

r.get("/shelters", auth, allow("ADMIN", "VOLUNTEER"), async (_req: AuthRequest, res: Response) => {
  try {
    const shelters = await getShelters();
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

    const shelter = await createShelter({
      name: cleanName,
      address: cleanAddress,
      capacity: cap,
      phone,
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
    const stay = await createShelterStay({ petId, shelterId, notes });
    res.status(201).json(stay);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error("CREATE SHELTER STAY ERROR:", error);
    res.status(500).json({ message: "Could not record shelter stay" });
  }
});

r.patch(
  "/shelters/stays/:id/checkout",
  auth,
  allow("ADMIN"),
  async (req: AuthRequest, res: Response) => {
    try {
      const stay = await checkoutShelterStay(req.params.id as string);
      res.json(stay);
    } catch (error) {
      console.error("CHECKOUT STAY ERROR:", error);
      res.status(404).json({ message: "Active stay not found" });
    }
  },
);

export default r;
