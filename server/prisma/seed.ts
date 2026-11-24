import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role, HealthStatus, PetStatus, Urgency } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users: [string, string, string, Role][] = [
    ['Admin', 'admin@pawrescue.local', 'Admin123!', 'ADMIN'],
    ['Volunteer', 'volunteer@pawrescue.local', 'Volunteer123!', 'VOLUNTEER'],
    ['Demo User', 'user@pawrescue.local', 'User123!', 'USER']
  ];

  for (const [name, email, password, role] of users) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role
      }
    });
  }

  let shelter = await prisma.shelter.findFirst();
  if (!shelter) {
    shelter = await prisma.shelter.create({
      data: {
        name: 'Hope Animal Haven',
        address: 'Chattogram, Bangladesh',
        capacity: 30,
        phone: '+880 1700-000000'
      }
    });
  }

  const pets: {
    id: string;
    name: string;
    species: string;
    breed: string;
    ageMonths: number;
    description: string;
    healthStatus: HealthStatus;
    status: PetStatus;
  }[] = [
    {
      id: 'PET-1000',
      name: 'Luna',
      species: 'Cat',
      breed: 'Domestic Shorthair',
      ageMonths: 8,
      description: 'Gentle, curious and ready for a loving home.',
      healthStatus: 'GOOD',
      status: 'AVAILABLE'
    },
    {
      id: 'PET-1001',
      name: 'Max',
      species: 'Dog',
      breed: 'Indie',
      ageMonths: 18,
      description: 'Friendly companion who loves walks.',
      healthStatus: 'GOOD',
      status: 'AVAILABLE'
    },
    {
      id: 'PET-1002',
      name: 'Milo',
      species: 'Cat',
      breed: 'Tabby',
      ageMonths: 5,
      description: 'Playful kitten recovering in care.',
      healthStatus: 'FAIR',
      status: 'IN_CARE'
    }
  ];

  for (const pet of pets) {
    await prisma.pet.upsert({ where: { id: pet.id }, update: {}, create: pet });
  }

  const admin = await prisma.user.findUnique({ where: { email: 'admin@pawrescue.local' } });
  const user = await prisma.user.findUnique({ where: { email: 'user@pawrescue.local' } });

  if (!user || !admin) {
    throw new Error('Seed users not found');
  }

  let report = await prisma.rescueReport.findFirst();
  if (!report) {
    report = await prisma.rescueReport.create({
      data: {
        reporterId: user.id,
        petId: 'PET-1002',
        animalDescription: 'Young tabby kitten found near a market; appears dehydrated.',
        location: 'Agrabad, Chattogram',
        urgency: 'HIGH',
        details: 'Needs assessment and safe transport.',
        status: 'VERIFIED',
        reviewedAt: new Date()
      }
    });
  }

  let med = await prisma.medicalRecord.findFirst();
  if (!med) {
    await prisma.medicalRecord.create({
      data: {
        petId: 'PET-1002',
        recordedById: admin.id,
        examination: 'Initial health check',
        diagnosis: 'Mild dehydration',
        treatment: 'Fluids and observation'
      }
    });
  }

  // Ensure all sequences are aligned past highest IDs
  await prisma.$executeRawUnsafe(`SELECT setval('user_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "User" WHERE "id" ~ '^USR-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('pet_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "Pet" WHERE "id" ~ '^PET-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('report_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "RescueReport" WHERE "id" ~ '^REP-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('assignment_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "RescueAssignment" WHERE "id" ~ '^ASN-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('medical_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "MedicalRecord" WHERE "id" ~ '^MED-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('shelter_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "Shelter" WHERE "id" ~ '^SHL-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('stay_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "ShelterStay" WHERE "id" ~ '^STY-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('app_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "AdoptionApplication" WHERE "id" ~ '^APP-[0-9]+$'), 999), 999))`);
  await prisma.$executeRawUnsafe(`SELECT setval('adoption_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "Adoption" WHERE "id" ~ '^ADP-[0-9]+$'), 999), 999))`);

  console.log('Seeded PawRescue demo data with sequential IDs.');
}

main().finally(() => prisma.$disconnect());
