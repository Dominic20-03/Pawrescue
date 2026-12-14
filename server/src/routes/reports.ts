import { Router, type Response } from "express";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import {
  createReport,
  getReportsForUser,
  reviewReport,
} from "../services/reports.service.js";

const r = Router();

r.use(auth);

// Get rescue reports
r.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const reports = await getReportsForUser(req.user);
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

    const report = await createReport(req.user!.id, {
      animalDescription: cleanDescription,
      location: cleanLocation,
      urgency,
      details,
      petName,
      species,
      breed,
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
    const result = await reviewReport(req.params.id as string, status, pet);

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
