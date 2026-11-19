-- Create sequences for all tables if they don't already exist
CREATE SEQUENCE IF NOT EXISTS user_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS pet_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS report_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS assignment_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS medical_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS shelter_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS stay_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS app_id_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS adoption_id_seq START WITH 1000 INCREMENT BY 1;

-- Update existing records with friendly sequential IDs (foreign keys automatically cascade)
UPDATE "User"
SET "id" = 'USR-' || nextval('user_id_seq')::text
WHERE "id" !~ '^USR-[0-9]+$';

UPDATE "Pet"
SET "id" = 'PET-' || nextval('pet_id_seq')::text
WHERE "id" !~ '^PET-[0-9]+$';

UPDATE "RescueReport"
SET "id" = 'REP-' || nextval('report_id_seq')::text
WHERE "id" !~ '^REP-[0-9]+$';

UPDATE "RescueAssignment"
SET "id" = 'ASN-' || nextval('assignment_id_seq')::text
WHERE "id" !~ '^ASN-[0-9]+$';

UPDATE "MedicalRecord"
SET "id" = 'MED-' || nextval('medical_id_seq')::text
WHERE "id" !~ '^MED-[0-9]+$';

UPDATE "Shelter"
SET "id" = 'SHL-' || nextval('shelter_id_seq')::text
WHERE "id" !~ '^SHL-[0-9]+$';

UPDATE "ShelterStay"
SET "id" = 'STY-' || nextval('stay_id_seq')::text
WHERE "id" !~ '^STY-[0-9]+$';

UPDATE "AdoptionApplication"
SET "id" = 'APP-' || nextval('app_id_seq')::text
WHERE "id" !~ '^APP-[0-9]+$';

UPDATE "Adoption"
SET "id" = 'ADP-' || nextval('adoption_id_seq')::text
WHERE "id" !~ '^ADP-[0-9]+$';

-- Set column defaults so any new insert automatically gets the sequential ID
ALTER TABLE "User" ALTER COLUMN "id" SET DEFAULT ('USR-' || nextval('user_id_seq'::regclass)::text);
ALTER TABLE "Pet" ALTER COLUMN "id" SET DEFAULT ('PET-' || nextval('pet_id_seq'::regclass)::text);
ALTER TABLE "RescueReport" ALTER COLUMN "id" SET DEFAULT ('REP-' || nextval('report_id_seq'::regclass)::text);
ALTER TABLE "RescueAssignment" ALTER COLUMN "id" SET DEFAULT ('ASN-' || nextval('assignment_id_seq'::regclass)::text);
ALTER TABLE "MedicalRecord" ALTER COLUMN "id" SET DEFAULT ('MED-' || nextval('medical_id_seq'::regclass)::text);
ALTER TABLE "Shelter" ALTER COLUMN "id" SET DEFAULT ('SHL-' || nextval('shelter_id_seq'::regclass)::text);
ALTER TABLE "ShelterStay" ALTER COLUMN "id" SET DEFAULT ('STY-' || nextval('stay_id_seq'::regclass)::text);
ALTER TABLE "AdoptionApplication" ALTER COLUMN "id" SET DEFAULT ('APP-' || nextval('app_id_seq'::regclass)::text);
ALTER TABLE "Adoption" ALTER COLUMN "id" SET DEFAULT ('ADP-' || nextval('adoption_id_seq'::regclass)::text);

-- Reset sequence current values to start right after the current maximum in each table
SELECT setval('user_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "User" WHERE "id" ~ '^USR-[0-9]+$'), 999), 999));
SELECT setval('pet_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "Pet" WHERE "id" ~ '^PET-[0-9]+$'), 999), 999));
SELECT setval('report_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "RescueReport" WHERE "id" ~ '^REP-[0-9]+$'), 999), 999));
SELECT setval('assignment_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "RescueAssignment" WHERE "id" ~ '^ASN-[0-9]+$'), 999), 999));
SELECT setval('medical_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "MedicalRecord" WHERE "id" ~ '^MED-[0-9]+$'), 999), 999));
SELECT setval('shelter_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "Shelter" WHERE "id" ~ '^SHL-[0-9]+$'), 999), 999));
SELECT setval('stay_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "ShelterStay" WHERE "id" ~ '^STY-[0-9]+$'), 999), 999));
SELECT setval('app_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "AdoptionApplication" WHERE "id" ~ '^APP-[0-9]+$'), 999), 999));
SELECT setval('adoption_id_seq', GREATEST(COALESCE((SELECT MAX(substring("id" from 5)::bigint) FROM "Adoption" WHERE "id" ~ '^ADP-[0-9]+$'), 999), 999));

