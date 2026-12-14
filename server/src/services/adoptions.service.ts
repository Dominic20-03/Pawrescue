import type { ApplicationStatus } from "@prisma/client";
import { prisma } from "../db.js";
import type { AuthUser } from "../types.js";
import { ServiceError } from "./errors.js";

export interface CreateApplicationInput {
  petId: string;
  livingSituation: string;
  experience?: string | null;
  reason: string;
}

/**
 * Loads adoption applications scoped to the caller's role.
 */
export async function getApplicationsForUser(user?: AuthUser) {
  return prisma.adoptionApplication.findMany({
    where: user?.role === "ADMIN" ? {} : { applicantId: user?.id },
    include: {
      pet: true,
      applicant: { select: { name: true, email: true } },
      adoption: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Validates pet availability and duplicate pending applications before
 * creating a new adoption application.
 */
export async function createApplication(
  applicantId: string,
  input: CreateApplicationInput,
) {
  const pet = await prisma.pet.findUnique({ where: { id: input.petId } });
  if (!pet || pet.status !== "AVAILABLE") {
    throw new ServiceError(
      400,
      "This pet is not currently available for adoption",
    );
  }

  const existing = await prisma.adoptionApplication.findFirst({
    where: {
      petId: input.petId,
      applicantId,
      status: "PENDING",
    },
  });
  if (existing) {
    throw new ServiceError(
      409,
      "You already have a pending application for this pet",
    );
  }

  return prisma.adoptionApplication.create({
    data: {
      petId: input.petId,
      applicantId,
      livingSituation: input.livingSituation,
      experience: input.experience ? input.experience.trim() : null,
      reason: input.reason,
    },
  });
}

/**
 * Atomically approves or rejects a pending adoption application, creating
 * the Adoption record and marking the pet ADOPTED on approval.
 */
export async function reviewApplication(
  applicationId: string,
  status: "APPROVED" | "REJECTED",
) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.adoptionApplication.findUnique({
      where: { id: applicationId },
    });
    if (!current || current.status !== "PENDING") {
      throw new ServiceError(400, "Application is no longer pending");
    }

    if (status === "APPROVED") {
      const pet = await tx.pet.findUnique({ where: { id: current.petId } });
      if (!pet || pet.status !== "AVAILABLE") {
        throw new ServiceError(400, "Pet is no longer available");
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
}
