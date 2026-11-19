import { Router } from "express";
import { prisma } from "../db.js";
import { auth, allow } from "../middleware/auth.js";

const r = Router();

// Pet.id is the public and relational identifier (PET-1000, PET-1001, ...).
r.get("/", async (req, res) => {
  try {
    const { status, species } = req.query;
    const pets = await prisma.pet.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(species
          ? { species: { contains: species, mode: "insensitive" } }
          : {}),
      },
      include: { medicalRecords: { orderBy: { visitDate: "desc" }, take: 1 } },
      orderBy: { createdAt: "desc" },
    });
    res.json(pets);
  } catch (error) {
    console.error("GET PETS ERROR:", error);
    res.status(500).json({ message: "Could not load pets" });
  }
});

r.get("/:id", async (req, res) => {
  try {
    const p = await prisma.pet.findUnique({
      where: { id: req.params.id },
      include: {
        medicalRecords: { orderBy: { visitDate: "desc" } },
        shelterStays: {
          include: { shelter: true },
          orderBy: { checkIn: "desc" },
        },
        reports: true,
      },
    });
    if (!p) {
      return res.status(404).json({ message: "Pet not found" });
    }
    res.json(p);
  } catch (error) {
    console.error("GET PET BY ID ERROR:", error);
    res.status(500).json({ message: "Could not retrieve pet details" });
  }
});

r.post("/", auth, allow("ADMIN"), async (req, res) => {
  const { name, species, breed, ageMonths, description, healthStatus, status } =
    req.body;

  const cleanName = (name || "").trim();
  const cleanSpecies = (species || "").trim();

  if (!cleanName || !cleanSpecies) {
    return res.status(400).json({ message: "Name and species are required" });
  }

  const age = ageMonths === "" || ageMonths == null ? null : Number(ageMonths);
  if (age !== null && (!Number.isInteger(age) || age < 0)) {
    return res
      .status(400)
      .json({ message: "Age must be a non-negative whole number" });
  }

  try {
    // PostgreSQL generates the PET-#### primary key atomically from the sequence.
    const pet = await prisma.pet.create({
      data: {
        name: cleanName,
        species: cleanSpecies,
        breed: breed?.trim() || null,
        ageMonths: age,
        description: description?.trim() || null,
        healthStatus: healthStatus || "UNKNOWN",
        status: status || "IN_RESCUE",
      },
    });
    res.status(201).json(pet);
  } catch (e) {
    console.error("CREATE PET ERROR:", e);
    res.status(400).json({ message: "Could not create pet profile" });
  }
});

r.patch("/:id", auth, allow("ADMIN"), async (req, res) => {
  const { name, species, breed, ageMonths, description, healthStatus, status } =
    req.body;

  if (status === "ADOPTED") {
    return res.status(400).json({
      message: "Use the adoption approval workflow to mark a pet as adopted",
    });
  }

  const data = {};
  if (name !== undefined) data.name = name.trim();
  if (species !== undefined) data.species = species.trim();
  if (breed !== undefined) data.breed = breed ? breed.trim() : null;
  if (ageMonths !== undefined) {
    const age =
      ageMonths === "" || ageMonths === null ? null : Number(ageMonths);
    if (age !== null && (!Number.isInteger(age) || age < 0)) {
      return res
        .status(400)
        .json({ message: "Age must be a non-negative whole number" });
    }
    data.ageMonths = age;
  }
  if (description !== undefined) data.description = description ? description.trim() : null;
  if (healthStatus !== undefined) data.healthStatus = healthStatus;
  if (status !== undefined) data.status = status;

  try {
    const updated = await prisma.pet.update({
      where: { id: req.params.id },
      data,
    });
    res.json(updated);
  } catch (error) {
    console.error("UPDATE PET ERROR:", error);
    res.status(404).json({ message: "Pet not found" });
  }
});

export default r;
