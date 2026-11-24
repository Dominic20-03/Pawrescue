import React, { useState } from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import type { Pet, PetStatus, HealthStatus, MedicalRecord } from '@/types';
import {
  PageHeading,
  Status,
  Empty,
  Modal,
  Field,
  SearchBox,
  FilterChips,
  Toast,
  Skeleton
} from '@/components/UI';
import {
  Handshake,
  Dog,
  Cat,
  Bird,
  ArrowUpRight,
  Plus,
  Eye
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function Pets() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad<Pet>('/pets');
  const { notice, show, clear } = useNotice();

  const [q, setQ] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createModal, setCreateModal] = useState(false);
  const [detailsModal, setDetailsModal] = useState<Pet | null>(null);
  const [applyModal, setApplyModal] = useState<Pet | null>(null);
  const [applyForm, setApplyForm] = useState({ livingSituation: '', experience: '', reason: '' });
  const [applyBusy, setApplyBusy] = useState(false);

  const [medModal, setMedModal] = useState(false);
  const [medForm, setMedForm] = useState({
    examination: '',
    diagnosis: '',
    treatment: '',
    healthStatus: 'GOOD' as HealthStatus
  });

  const [form, setForm] = useState({
    name: '',
    species: 'Dog',
    breed: '',
    ageMonths: '',
    description: '',
    healthStatus: 'GOOD' as HealthStatus,
    status: 'AVAILABLE' as PetStatus
  });

  const pets = Array.isArray(data) ? data : [];

  const filteredPets = pets.filter((p: Pet) => {
    const s = (p.species || '').toLowerCase();
    const matchesSpecies =
      speciesFilter === 'ALL' ||
      (speciesFilter === 'DOG' && s.includes('dog')) ||
      (speciesFilter === 'CAT' && s.includes('cat')) ||
      (speciesFilter === 'BIRD' && s.includes('bird')) ||
      (speciesFilter === 'OTHER' && !s.includes('dog') && !s.includes('cat') && !s.includes('bird'));

    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const matchesQuery = ((p.name || '') + ' ' + (p.species || '') + ' ' + (p.breed || '') + ' ' + (p.description || ''))
      .toLowerCase()
      .includes(q.toLowerCase());

    return matchesSpecies && matchesStatus && matchesQuery;
  });

  async function handleAddPet(e: React.FormEvent) {
    e.preventDefault();
    try {
      await request('/pets', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          ageMonths: form.ageMonths ? Number(form.ageMonths) : undefined
        })
      });
      setCreateModal(false);
      setForm({
        name: '',
        species: 'Dog',
        breed: '',
        ageMonths: '',
        description: '',
        healthStatus: 'GOOD',
        status: 'AVAILABLE'
      });
      reload();
      show('Pet profile created successfully.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleStatusChange(p: Pet, newStatus: PetStatus) {
    try {
      await request(`/pets/${p.id}`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
      reload();
      show(`Status for ${p.name} updated to ${newStatus}.`);
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!applyModal) return;
    setApplyBusy(true);
    try {
      await request('/adoptions/applications', {
        method: 'POST',
        body: JSON.stringify({
          petId: applyModal.id,
          livingSituation: applyForm.livingSituation,
          experience: applyForm.experience,
          reason: applyForm.reason
        })
      });
      setApplyModal(null);
      setApplyForm({ livingSituation: '', experience: '', reason: '' });
      show('Adoption application submitted! The rescue team will review your application soon.');
    } catch (e: any) {
      show(e.message, 'error');
    } finally {
      setApplyBusy(false);
    }
  }

  async function handleSaveMedRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!detailsModal) return;
    try {
      await request('/medical', {
        method: 'POST',
        body: JSON.stringify({
          petId: detailsModal.id,
          examination: medForm.examination,
          diagnosis: medForm.diagnosis,
          treatment: medForm.treatment,
          healthStatus: medForm.healthStatus
        })
      });
      setMedModal(false);
      setMedForm({ examination: '', diagnosis: '', treatment: '', healthStatus: 'GOOD' });
      const updated = await request(`/pets/${detailsModal.id}`);
      setDetailsModal(updated as Pet);
      reload();
      show('Veterinary medical history record saved successfully.');
    } catch (err: any) {
      show(err.message, 'error');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="LOVING COMPANIONS"
        title="Pet Adoption Directory"
        subtitle="Every face has a story. Browse companion animals ready for placement or recovering in care."
        action={user && user.role === 'ADMIN' ? 'Add Pet Profile' : null}
        onAction={() => setCreateModal(true)}
      />

      {/* Filter and Search Bar */}
      <div className="space-y-3">
        <FilterChips
          options={[
            { label: 'All Species', value: 'ALL', count: pets.length },
            { label: 'Dogs', value: 'DOG' },
            { label: 'Cats', value: 'CAT' },
            { label: 'Birds', value: 'BIRD' },
            { label: 'Others', value: 'OTHER' }
          ]}
          value={speciesFilter}
          onChange={setSpeciesFilter}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <SearchBox value={q} onChange={setQ} placeholder="Search by name, breed or description..." />

          {/* shadcn Select for Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter} placeholder="All Care Statuses">
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Care Status</SelectLabel>
                <SelectItem value="ALL">All Care Statuses</SelectItem>
                <SelectItem value="AVAILABLE">Ready for Adoption</SelectItem>
                <SelectItem value="IN_RESCUE">In Rescue Intake</SelectItem>
                <SelectItem value="IN_CARE">Medical Care / Recovery</SelectItem>
                <SelectItem value="IN_SHELTER">Shelter Housing</SelectItem>
                <SelectItem value="ADOPTED">Adopted (Happy Endings)</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <span className="text-xs font-semibold text-muted-foreground ml-auto hidden sm:inline">
            {filteredPets.length} companions
          </span>
        </div>
      </div>

      {/* Pet Cards Grid */}
      {loading ? (
        <Skeleton count={6} height={140} />
      ) : filteredPets.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPets.map((p: Pet, idx: number) => {
            const pSpecies = (p.species || '').toLowerCase();
            const isCat = pSpecies.includes('cat');
            const isBird = pSpecies.includes('bird');
            const SpeciesIcon = isCat ? Cat : isBird ? Bird : Dog;

            return (
              <Card key={p.id} className="gsap-card-hover overflow-hidden flex flex-col hover:shadow-lg transition-all group border">
                {/* Visual Art Header */}
                <div className={`h-44 relative flex items-center justify-center pet-art-bg-${idx % 4} overflow-hidden`}>
                  <Badge variant="outline" className="absolute left-3 top-3 bg-background/80 backdrop-blur font-mono text-[11px]">
                    {p.id}
                  </Badge>
                  <div className="text-primary/70 group-hover:scale-110 group-hover:text-primary transition-all duration-300">
                    <SpeciesIcon className="h-16 w-16" weight="duotone" />
                  </div>
                  <div className="absolute right-3 top-3">
                    <Status value={p.status} />
                  </div>
                </div>

                <CardContent className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-lg text-foreground">{p.name}</h3>
                    <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {p.ageMonths != null ? `${p.ageMonths} mo old` : 'Age n/a'}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground mt-0.5 mb-2.5">
                    {p.breed || p.species} • {p.species}
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 mb-4 leading-relaxed flex-1">
                    {p.description || 'A sweet and resilient companion rescued and looking for a caring home.'}
                  </p>

                  <div className="flex items-center justify-between text-xs pt-3 border-t text-muted-foreground mb-4">
                    <span>Health Assessment:</span>
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {(p.healthStatus || 'Good').toLowerCase()}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 mt-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs gap-1.5"
                      onClick={() => setDetailsModal(p)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Details</span>
                    </Button>

                    {p.status === 'AVAILABLE' && user && user.role === 'USER' && (
                      <Button
                        size="sm"
                        className="flex-1 text-xs gap-1.5 shadow"
                        onClick={() => setApplyModal(p)}
                      >
                        <Handshake className="h-3.5 w-3.5" />
                        <span>Apply</span>
                      </Button>
                    )}

                    {/* shadcn Select for Inline Status (Admin) */}
                    {user && user.role === 'ADMIN' && (
                      <Select value={p.status} onValueChange={(val) => handleStatusChange(p, val as PetStatus)}>
                        <SelectTrigger className="h-8 text-xs font-medium w-36">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Update Status</SelectLabel>
                            <SelectItem value="AVAILABLE">AVAILABLE</SelectItem>
                            <SelectItem value="IN_RESCUE">IN_RESCUE</SelectItem>
                            <SelectItem value="IN_CARE">IN_CARE</SelectItem>
                            <SelectItem value="IN_SHELTER">IN_SHELTER</SelectItem>
                            <SelectItem value="ADOPTED">ADOPTED</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Empty
          title="No companions match your search"
          text="Try adjusting your species or status filter to see other friends in our care."
          action="Clear Filters"
          onAction={() => {
            setQ('');
            setSpeciesFilter('ALL');
            setStatusFilter('ALL');
          }}
        />
      )}

      <Toast notice={notice} onClose={clear} />

      {/* Modal: Pet Details View */}
      {detailsModal && (
        <Modal
          title={detailsModal.name}
          subtitle={`Identifier: ${detailsModal.id} • Species: ${detailsModal.species}`}
          onClose={() => setDetailsModal(null)}
          size="md"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/40 border">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                {(detailsModal.species || '').toLowerCase().includes('cat') ? (
                  <Cat className="h-7 w-7" weight="duotone" />
                ) : (detailsModal.species || '').toLowerCase().includes('bird') ? (
                  <Bird className="h-7 w-7" weight="duotone" />
                ) : (
                  <Dog className="h-7 w-7" weight="duotone" />
                )}
              </div>
              <div className="space-y-1">
                <div className="font-bold text-lg">{detailsModal.name}</div>
                <div className="text-xs text-muted-foreground">
                  {detailsModal.breed || detailsModal.species} • {detailsModal.ageMonths != null ? `${detailsModal.ageMonths} months old` : 'Age unknown'}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Status value={detailsModal.status} />
                  <Badge variant="outline" className="text-xs">
                    Health: {detailsModal.healthStatus}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                About this Companion
              </h4>
              <p className="text-sm text-foreground leading-relaxed">
                {detailsModal.description || 'No background description provided.'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Medical Checkup History
                </h4>
                {user && ['ADMIN', 'VOLUNTEER'].includes(user.role) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 text-[11px] px-2 gap-1 text-primary hover:text-primary"
                    onClick={() => {
                      setMedForm({
                        examination: '',
                        diagnosis: '',
                        treatment: '',
                        healthStatus: detailsModal.healthStatus || 'GOOD'
                      });
                      setMedModal(true);
                    }}
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Medical Log</span>
                  </Button>
                )}
              </div>
              {detailsModal.medicalRecords?.length ? (
                <div className="space-y-2">
                  {detailsModal.medicalRecords.map((m: MedicalRecord) => (
                    <div key={m.id} className="p-3 rounded-lg border bg-card text-xs space-y-1">
                      <div className="flex justify-between font-bold text-primary">
                        <span>{m.examination}</span>
                        <span className="text-muted-foreground font-normal">
                          {new Date(m.visitDate).toLocaleDateString()}
                        </span>
                      </div>
                      {m.diagnosis && <div>Diagnosis: {m.diagnosis}</div>}
                      {m.treatment && <div className="text-muted-foreground">Treatment: {m.treatment}</div>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No medical records indexed for this pet.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setDetailsModal(null)}>
                Close
              </Button>
              {detailsModal.status === 'AVAILABLE' && user && user.role === 'USER' && (
                <Button
                  onClick={() => {
                    const target = detailsModal;
                    setDetailsModal(null);
                    setApplyModal(target);
                  }}
                  className="gap-2"
                >
                  <Handshake className="h-4 w-4" />
                  <span>Apply for Adoption</span>
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Adoption Application */}
      {applyModal && (
        <Modal
          title={`Adoption Application for ${applyModal.name}`}
          subtitle="Tell us about yourself so we can ensure the perfect match for this companion."
          onClose={() => setApplyModal(null)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleApplySubmit}>
            <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-primary/20 text-primary flex items-center justify-center shrink-0">
                {(applyModal.species || '').toLowerCase().includes('cat') ? (
                  <Cat className="h-5 w-5" weight="duotone" />
                ) : (applyModal.species || '').toLowerCase().includes('bird') ? (
                  <Bird className="h-5 w-5" weight="duotone" />
                ) : (
                  <Dog className="h-5 w-5" weight="duotone" />
                )}
              </span>
              <div>
                <b className="text-sm font-semibold text-foreground">{applyModal.name}</b> ({applyModal.breed || applyModal.species})
                <p className="text-xs text-primary font-medium">Status: Ready for placement • ID: {applyModal.id}</p>
              </div>
            </div>

            <Field label="Living Situation" required hint="e.g. Apartment, House with fenced yard">
              <Input
                required
                value={applyForm.livingSituation}
                onChange={(e) => setApplyForm({ ...applyForm, livingSituation: e.target.value })}
                placeholder="Describe your residence and household setup"
              />
            </Field>

            <Field label="Pet Care Experience" hint="Prior pets, familiarity with care">
              <Input
                value={applyForm.experience}
                onChange={(e) => setApplyForm({ ...applyForm, experience: e.target.value })}
                placeholder="e.g. Owned rescue dogs for 5 years, first-time adopter"
              />
            </Field>

            <Field label="Why would you like to adopt this pet?" required>
              <Textarea
                required
                rows={3}
                value={applyForm.reason}
                onChange={(e) => setApplyForm({ ...applyForm, reason: e.target.value })}
                placeholder="Tell us what drew you to this pet and the life you can offer them..."
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setApplyModal(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={applyBusy} className="gap-2">
                <span>{applyBusy ? 'Submitting...' : 'Submit Application'}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Log Medical History from Pet Profile View */}
      {medModal && detailsModal && (
        <Modal
          title={`Log Medical Record for ${detailsModal.name}`}
          subtitle="Document clinical observations, physical exam, vitals, diagnosis, and treatment."
          onClose={() => setMedModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleSaveMedRecord}>
            <Field label="Clinical Examination & Observations" required>
              <Textarea
                required
                rows={2}
                value={medForm.examination}
                onChange={(e) => setMedForm({ ...medForm, examination: e.target.value })}
                placeholder="Physical vitals, checkup findings, wounds, recovery progress..."
              />
            </Field>

            <Field label="Diagnosis">
              <Input
                value={medForm.diagnosis}
                onChange={(e) => setMedForm({ ...medForm, diagnosis: e.target.value })}
                placeholder="e.g. Parasite infection, post-surgery check, vaccinated"
              />
            </Field>

            <Field label="Treatment & Medication Prescribed">
              <Textarea
                rows={2}
                value={medForm.treatment}
                onChange={(e) => setMedForm({ ...medForm, treatment: e.target.value })}
                placeholder="e.g. Prescribed deworming tablet, daily wound dressing"
              />
            </Field>

            <Field label="Companion Health Status">
              <Select
                value={medForm.healthStatus}
                onValueChange={(val) => setMedForm({ ...medForm, healthStatus: val as HealthStatus })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Health Condition</SelectLabel>
                    <SelectItem value="GOOD">GOOD — Healthy & active</SelectItem>
                    <SelectItem value="FAIR">FAIR — Minor issues / recovering</SelectItem>
                    <SelectItem value="POOR">POOR — Under active treatment</SelectItem>
                    <SelectItem value="CRITICAL">CRITICAL — Severe condition</SelectItem>
                    <SelectItem value="UNKNOWN">UNKNOWN — Pending evaluation</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setMedModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Medical Record</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add Pet Profile (Admin) with shadcn Selects */}
      {createModal && (
        <Modal
          title="Create New Pet Profile"
          subtitle="Register an animal entering shelter or medical care."
          onClose={() => setCreateModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleAddPet}>
            <Field label="Pet Name or Identifier" required>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Luna, Milo, or Rescue Case 104"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Species" required>
                <Input
                  required
                  value={form.species}
                  onChange={(e) => setForm({ ...form, species: e.target.value })}
                  placeholder="e.g. Dog, Cat, Bird"
                />
              </Field>
              <Field label="Breed">
                <Input
                  value={form.breed}
                  onChange={(e) => setForm({ ...form, breed: e.target.value })}
                  placeholder="e.g. Indie, Golden Retriever"
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Estimated Age (Months)">
                <Input
                  type="number"
                  min="0"
                  value={form.ageMonths}
                  onChange={(e) => setForm({ ...form, ageMonths: e.target.value })}
                  placeholder="e.g. 12"
                />
              </Field>

              {/* shadcn Select for Health Assessment */}
              <Field label="Health Assessment">
                <Select value={form.healthStatus} onValueChange={(val) => setForm({ ...form, healthStatus: val as HealthStatus })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Health Assessment</SelectLabel>
                      <SelectItem value="GOOD">GOOD (Healthy)</SelectItem>
                      <SelectItem value="FAIR">FAIR (Minor issues)</SelectItem>
                      <SelectItem value="POOR">POOR (Needs care)</SelectItem>
                      <SelectItem value="CRITICAL">CRITICAL (Emergency)</SelectItem>
                      <SelectItem value="UNKNOWN">UNKNOWN</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {/* shadcn Select for Care Status */}
            <Field label="Current Care Status">
              <Select value={form.status} onValueChange={(val) => setForm({ ...form, status: val as PetStatus })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Initial Status</SelectLabel>
                    <SelectItem value="AVAILABLE">AVAILABLE (Adoption Ready)</SelectItem>
                    <SelectItem value="IN_RESCUE">IN_RESCUE (Intake)</SelectItem>
                    <SelectItem value="IN_CARE">IN_CARE (Medical)</SelectItem>
                    <SelectItem value="IN_SHELTER">IN_SHELTER (Housed)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Description & Personality">
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Personality traits, rescue history, special medical or behavioral needs..."
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Pets;
