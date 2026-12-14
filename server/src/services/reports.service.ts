import type { Urgency } from "@prisma/client";
import { prisma } from "../db.js";
import type { AuthUser } from "../types.js";

export interface CreateReportInput {
  animalDescription: string;
  location: string;
  urgency?: string;
  details?: string;
  petName?: string;
  species?: string;
  breed?: string;
}

export interface ReviewReportPetInput {
  name?: string;
  species?: string;
  breed?: string | null;
}

const VALID_URGENCIES: Urgency[] = ["LOW", "MEDIUM", "HIGH"];

/**
 * Loads rescue reports scoped to the caller's role.
 */
export async function getReportsForUser(user?: AuthUser) {
  const where =
    user?.role === "ADMIN"
      ? {}
      : user?.role === "VOLUNTEER"
        ? { assignments: { some: { volunteerId: user.id } } }
        : { reporterId: user?.id };

  return prisma.rescueReport.findMany({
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
}

/**
 * Creates a new community rescue report.
 */
export async function createReport(
  reporterId: string,
  input: CreateReportInput,
) {
  const validUrgency: Urgency = VALID_URGENCIES.includes(
    input.urgency as Urgency,
  )
    ? (input.urgency as Urgency)
    : "MEDIUM";

  return prisma.rescueReport.create({
    data: {
      reporterId,
      animalDescription: input.animalDescription,
      location: input.location,
      urgency: validUrgency,
      details: input.details?.trim() || null,
      petName: input.petName?.trim() || "Rescue case",
      species: input.species?.trim() || "Dog",
      breed: input.breed?.trim() || null,
    },
  });
}

/**
 * Reviews a rescue report as VERIFIED or REJECTED, creating a Pet record
 * transactionally when verified and not yet linked to a pet.
 */
export async function reviewReport(
  reportId: string,
  status: "VERIFIED" | "REJECTED",
  pet?: ReviewReportPetInput,
) {
  return prisma.$transaction(async (tx) => {
    const report = await tx.rescueReport.findUnique({
      where: { id: reportId },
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
}
