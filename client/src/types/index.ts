export type Role = 'USER' | 'VOLUNTEER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  createdAt?: string;
}

export type PetStatus = 'AVAILABLE' | 'IN_RESCUE' | 'IN_CARE' | 'IN_SHELTER' | 'ADOPTED';
export type HealthStatus = 'GOOD' | 'FAIR' | 'POOR' | 'CRITICAL' | 'UNKNOWN';

export interface MedicalRecord {
  id: string;
  petId: string;
  recordedById: string;
  examination: string;
  diagnosis?: string | null;
  treatment?: string | null;
  visitDate: string;
  createdAt?: string;
  pet?: Pet;
  recordedBy?: { name: string };
}

export interface ShelterStay {
  id: string;
  petId: string;
  shelterId: string;
  checkIn: string;
  checkOut?: string | null;
  notes?: string | null;
  pet?: Pet;
  shelter?: Shelter;
}

export interface Pet {
  id: string;
  name: string;
  species: string;
  breed?: string | null;
  ageMonths?: number | null;
  description?: string | null;
  healthStatus: HealthStatus;
  status: PetStatus;
  createdAt?: string;
  medicalRecords?: MedicalRecord[];
  shelterStays?: ShelterStay[];
  reports?: RescueReport[];
}

export type Urgency = 'LOW' | 'MEDIUM' | 'HIGH';
export type ReportStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface RescueReport {
  id: string;
  reporterId: string;
  petId?: string | null;
  petName?: string | null;
  species?: string | null;
  breed?: string | null;
  animalDescription: string;
  location: string;
  urgency: Urgency;
  details?: string | null;
  status: ReportStatus;
  reviewedAt?: string | null;
  createdAt: string;
  reporter?: { name: string };
  pet?: Pet;
  assignments?: RescueAssignment[];
}

export type AssignmentStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'RESCUED' | 'COMPLETED' | 'CANCELLED';

export interface RescueAssignment {
  id: string;
  reportId: string;
  volunteerId: string;
  petId?: string | null;
  status: AssignmentStatus;
  progressNote?: string | null;
  assignedAt: string;
  updatedAt?: string;
  report?: RescueReport;
  pet?: Pet;
  volunteer?: { name: string; email: string };
}

export interface Shelter {
  id: string;
  name: string;
  address: string;
  capacity: number;
  phone?: string | null;
  createdAt?: string;
  stays?: ShelterStay[];
}

export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdoptionApplication {
  id: string;
  petId: string;
  applicantId: string;
  livingSituation: string;
  experience?: string | null;
  reason: string;
  status: ApplicationStatus;
  reviewedAt?: string | null;
  createdAt: string;
  pet?: Pet;
  applicant?: { name: string; email: string };
  adoption?: Adoption;
}

export interface Adoption {
  id: string;
  applicationId: string;
  petId: string;
  adopterId: string;
  adoptedAt: string;
  notes?: string | null;
}

export interface DashboardStats {
  reports?: number;
  pendingReports?: number;
  activeRescues?: number;
  pets?: number;
  availablePets?: number;
  pendingApplications?: number;
  completedAdoptions?: number;
  users?: number;
  volunteers?: number;
}

export interface Notice {
  message: string;
  type?: 'success' | 'error' | 'info';
}
