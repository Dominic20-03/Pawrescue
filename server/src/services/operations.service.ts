import type { HealthStatus } from "@prisma/client";
import { prisma } from "../db.js";
import { ServiceError } from "./errors.js";

export interface CreateMedicalRecordInput {
  petId: string;
  examination: string;
  diagnosis?: string | null;
  treatment?: string | null;
  visitDate?: string | Date;
  healthStatus?: string;
}

export interface CreateShelterInput {
  name: string;
  address: string;
  capacity: number;
  phone?: unknown;
}

export interface CreateShelterStayInput {
  petId: string;
  shelterId: string;
  notes?: string | null;
}

const VALID_HEALTH_STATUSES: HealthStatus[] = [
  "GOOD",
  "FAIR",
  "POOR",
  "CRITICAL",
  "UNKNOWN",
];

/**
 * Lists all medical records ordered by most recent visit date.
 */
export async function getMedicalRecords() {
  return prisma.medicalRecord.findMany({
    include: { pet: true, recordedBy: { select: { name: true } } },
    orderBy: { visitDate: "desc" },
  });
}

/**
 * Records a veterinary medical exam and optionally updates the pet's health status.
 */
export async function createMedicalRecord(
  recordedById: string,
  input: CreateMedicalRecordInput,
) {
  const record = await prisma.medicalRecord.create({
    data: {
      petId: input.petId,
      recordedById,
      examination: input.examination,
      diagnosis: input.diagnosis ? input.diagnosis.trim() : null,
      treatment: input.treatment ? input.treatment.trim() : null,
      visitDate: input.visitDate ? new Date(input.visitDate) : undefined,
    },
    include: { pet: true, recordedBy: { select: { name: true } } },
  });

  if (
    input.healthStatus &&
    VALID_HEALTH_STATUSES.includes(input.healthStatus as HealthStatus)
  ) {
    await prisma.pet.update({
      where: { id: input.petId },
      data: { healthStatus: input.healthStatus as HealthStatus },
    });
  }

  return record;
}

/**
 * Lists all shelters along with their active (un-checked-out) stays.
 */
export async function getShelters() {
  return prisma.shelter.findMany({
    include: { stays: { where: { checkOut: null }, include: { pet: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Creates a new shelter facility.
 */
export async function createShelter(input: CreateShelterInput) {
  return prisma.shelter.create({
    data: {
      name: input.name,
      address: input.address,
      capacity: input.capacity,
      phone: input.phone ? String(input.phone).trim() : null,
    },
  });
}

/**
 * Atomically checks capacity and active stays before checking a pet into a shelter.
 */
export async function createShelterStay(input: CreateShelterStayInput) {
  return prisma.$transaction(async (tx) => {
    const shelter = await tx.shelter.findUnique({
      where: { id: input.shelterId },
      include: { stays: { where: { checkOut: null } } },
    });
    if (!shelter) {
      throw new ServiceError(400, "Shelter not found");
    }
    if (shelter.stays.length >= shelter.capacity) {
      throw new ServiceError(400, "Shelter capacity has been reached");
    }

    const active = await tx.shelterStay.findFirst({
      where: { petId: input.petId, checkOut: null },
    });
    if (active) {
      throw new ServiceError(400, "Pet already has an active shelter stay");
    }

    const stay = await tx.shelterStay.create({
      data: {
        petId: input.petId,
        shelterId: input.shelterId,
        notes: input.notes ? input.notes.trim() : null,
      },
    });

    await tx.pet.update({
      where: { id: input.petId },
      data: { status: "IN_SHELTER" },
    });

    return stay;
  });
}

/**
 * Checks a pet out of a shelter stay and transitions the pet to IN_CARE.
 */
export async function checkoutShelterStay(stayId: string) {
  return prisma.$transaction(async (tx) => {
    const stay = await tx.shelterStay.update({
      where: { id: stayId },
      data: { checkOut: new Date() },
    });

    await tx.pet.update({
      where: { id: stay.petId },
      data: { status: "IN_CARE" },
    });

    return stay;
  });
}
