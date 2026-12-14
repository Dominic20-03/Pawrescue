import { Router, type Response } from "express";
import { auth, allow } from "../middleware/auth.js";
import type { AuthRequest } from "../types.js";
import { ServiceError } from "../services/errors.js";
import {
  createApplication,
  getApplicationsForUser,
  reviewApplication,
} from "../services/adoptions.service.js";

const r = Router();
r.use(auth);

r.get("/applications", async (req: AuthRequest, res: Response) => {
  try {
    const applications = await getApplicationsForUser(req.user);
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

    const app = await createApplication(req.user!.id, {
      petId,
      livingSituation: cleanLiving,
      experience,
      reason: cleanReason,
    });

    res.status(201).json(app);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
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
    const app = await reviewApplication(req.params.id as string, status);
    res.json(app);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error("REVIEW APPLICATION ERROR:", error);
    res.status(500).json({ message: "Could not review adoption application" });
  }
});

export default r;
