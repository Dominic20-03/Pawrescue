-- Replace opaque Pet CUIDs with PET-1000 style primary keys.
-- PostgreSQL updates related foreign keys through Prisma's ON UPDATE CASCADE constraints.
CREATE SEQUENCE IF NOT EXISTS pet_id_seq START WITH 1000 INCREMENT BY 1;

ALTER TABLE "Pet" ALTER COLUMN "id" DROP DEFAULT;
UPDATE "Pet"
SET "id" = 'PET-' || nextval('pet_id_seq')::text;

ALTER TABLE "Pet"
  ALTER COLUMN "id" SET DEFAULT ('PET-' || nextval('pet_id_seq')::text);
