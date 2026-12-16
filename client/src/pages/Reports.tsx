import React, { useState } from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import type { RescueReport, Urgency } from '@/types';
import {
  PageHeading,
  Status,
  Empty,
  Modal,
  ConfirmModal,
  Field,
  SearchBox,
  Table,
  FilterChips,
  Toast
} from '@/components/UI';
import {
  MapPin,
  ArrowUpRight,
  Eye,
  Sparkle,
  Check,
  X
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TableRow, TableCell } from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const REPORT_SPECIES = ['Cat', 'Dog', 'Bird', 'Cow', 'Goat', 'Sheep', 'Fish'] as const;
const CUSTOM_SPECIES_OPTION = 'option';

export function Reports() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad<RescueReport>('/reports');
  const { notice, show, clear } = useNotice();

  const [q, setQ] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('ALL');
  const [createModal, setCreateModal] = useState(false);
  const [reviewModal, setReviewModal] = useState<RescueReport | null>(null);
  const [rejectConfirm, setRejectConfirm] = useState<RescueReport | null>(null);
  const [isCustomSpecies, setIsCustomSpecies] = useState(false);

  const [form, setForm] = useState({
    petName: '',
    species: 'Dog',
    breed: '',
    animalDescription: '',
    location: '',
    urgency: 'MEDIUM' as Urgency,
    details: ''
  });

  const reports = Array.isArray(data) ? data : [];

  const rows = reports.filter((r: RescueReport) => {
    const matchesUrgency = urgencyFilter === 'ALL' || r.urgency === urgencyFilter;
    const matchesSearch = (
      (r.location || '') + ' ' +
      (r.animalDescription || '') + ' ' +
      (r.details || '') + ' ' +
      (r.petName || '') + ' ' +
      (r.species || '') + ' ' +
      (r.breed || '')
    )
      .toLowerCase()
      .includes(q.toLowerCase());
    return matchesUrgency && matchesSearch;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await request('/reports', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          petName: form.petName?.trim() || 'Rescue case',
          species: form.species?.trim() || 'Dog',
          breed: form.breed?.trim() || null
        })
      });
      setCreateModal(false);
      setIsCustomSpecies(false);
      setForm({
        petName: '',
        species: 'Dog',
        breed: '',
        animalDescription: '',
        location: '',
        urgency: 'MEDIUM',
        details: ''
      });
      reload();
      show('Rescue report submitted! Volunteer dispatchers have been notified.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleVerify(e?: React.FormEvent) {
    if (e && e.preventDefault) e.preventDefault();
    if (!reviewModal) return;
    try {
      await request(`/reports/${reviewModal.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'VERIFIED',
          pet: {
            name: reviewModal.petName?.trim() || 'Rescue case',
            species: reviewModal.species?.trim() || 'Dog',
            breed: reviewModal.breed?.trim() || null
          }
        })
      });
      setReviewModal(null);
      reload();
      show('Report accepted & verified! Official Pet profile created.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleReject() {
    if (!rejectConfirm) return;
    try {
      await request(`/reports/${rejectConfirm.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED' })
      });
      setRejectConfirm(null);
      reload();
      show('Report has been marked as rejected.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="EMERGENCY RESPONSE"
        title="Rescue Reports & Triage"
        subtitle="Community alerts on distressed, injured, or stray animals needing immediate attention."
        action={user && (user.role === 'USER' || user.role === 'ADMIN') ? 'Submit Rescue Report' : null}
        onAction={() => setCreateModal(true)}
      />

      <div className="space-y-3">
        <FilterChips
          options={[
            { label: 'All Urgencies', value: 'ALL', count: reports.length },
            { label: 'High Urgency', value: 'HIGH' },
            { label: 'Medium', value: 'MEDIUM' },
            { label: 'Low', value: 'LOW' }
          ]}
          value={urgencyFilter}
          onChange={setUrgencyFilter}
        />

        <div className="flex items-center justify-between gap-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search by description, street or landmark..." />
          <span className="text-xs font-semibold text-muted-foreground hidden sm:inline">
            {rows.length} reports
          </span>
        </div>
      </div>

      <Table
        headers={[
          'Animal & Symptoms',
          'Reported Location',
          'Urgency',
          'Reporter',
          'Status',
          ...(user && user.role === 'ADMIN' ? ['Admin Triage'] : [])
        ]}
      >
        {rows.map((r: RescueReport) => (
          <TableRow key={r.id}>
            <TableCell>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-semibold text-foreground">
                  {r.petName || r.pet?.name || 'Rescue case'}
                </span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {r.species || r.pet?.species || 'Animal'}
                </Badge>
                {r.breed && (
                  <span className="text-[11px] text-muted-foreground">({r.breed})</span>
                )}
              </div>
              <div className="text-xs text-foreground/90 font-medium">{r.animalDescription}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{r.details || 'No additional notes provided'}</div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                <span>{r.location}</span>
              </div>
            </TableCell>
            <TableCell>
              <Status value={r.urgency} />
            </TableCell>
            <TableCell>
              <span className="text-xs font-medium">{r.reporter?.name || 'Community Member'}</span>
            </TableCell>
            <TableCell>
              <Status value={r.status} />
            </TableCell>
            {user && user.role === 'ADMIN' && (
              <TableCell>
                {r.status === 'PENDING' ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      className="h-7 text-xs px-2.5 gap-1.5"
                      onClick={() => setReviewModal(r)}
                      title="Review submitted details and decide to accept or reject"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Review & Verify</span>
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-7 text-xs px-2.5"
                      onClick={() => setRejectConfirm(r)}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">Processed</span>
                )}
              </TableCell>
            )}
          </TableRow>
        ))}
      </Table>

      {!rows.length && !loading && (
        <Empty title="No rescue reports found" text="No alerts match your current search query." />
      )}

      <Toast notice={notice} onClose={clear} />

      {/* Modal: Submit Rescue Report with Pet Name, Species & Breed */}
      {createModal && (
        <Modal
          title="Submit a Community Rescue Report"
          subtitle="Provide as much detail as possible so volunteers and admins can identify, locate, and aid the animal quickly."
          onClose={() => setCreateModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleCreate}>
            <Field label="Pet Name or Temporary Tag">
              <Input
                value={form.petName}
                onChange={(e) => setForm({ ...form, petName: e.target.value })}
                placeholder="e.g. Lucky, Bruno, or Rescue Case"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Species" required>
                <div className="space-y-2">
                  <Select
                    value={isCustomSpecies ? CUSTOM_SPECIES_OPTION : form.species}
                    onValueChange={(val) => {
                      if (val === CUSTOM_SPECIES_OPTION) {
                        setIsCustomSpecies(true);
                        setForm({ ...form, species: '' });
                      } else {
                        setIsCustomSpecies(false);
                        setForm({ ...form, species: val });
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select species" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Animal Species</SelectLabel>
                        {REPORT_SPECIES.map((species) => (
                          <SelectItem key={species} value={species}>
                            {species}
                          </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_SPECIES_OPTION}>
                          option
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {isCustomSpecies && (
                    <Input
                      required
                      value={form.species}
                      onChange={(e) => setForm({ ...form, species: e.target.value })}
                      placeholder="Write animal species"
                    />
                  )}
                </div>
              </Field>
              <Field label="Breed">
                <Input
                  value={form.breed}
                  onChange={(e) => setForm({ ...form, breed: e.target.value })}
                  placeholder="e.g. Indie, Mixed"
                />
              </Field>
            </div>

            <Field label="Animal Description & Condition" required>
              <Textarea
                required
                rows={3}
                value={form.animalDescription}
                onChange={(e) => setForm({ ...form, animalDescription: e.target.value })}
                placeholder="e.g. Injured brown dog limping near market, appears malnourished"
              />
            </Field>

            <Field label="Exact Location or Landmark" required>
              <Input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Agrabad commercial area, near Central Bank entrance"
              />
            </Field>

            {/* shadcn Select for Urgency Level */}
            <Field label="Urgency Level" required>
              <Select value={form.urgency} onValueChange={(val) => setForm({ ...form, urgency: val as Urgency })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Urgency Level</SelectLabel>
                    <SelectItem value="HIGH">HIGH — Immediate danger or severe injury</SelectItem>
                    <SelectItem value="MEDIUM">MEDIUM — Unsafe environment or distress</SelectItem>
                    <SelectItem value="LOW">LOW — Stray needing shelter & checkup</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Additional Rescuer Notes">
              <Textarea
                rows={2}
                value={form.details}
                onChange={(e) => setForm({ ...form, details: e.target.value })}
                placeholder="Can you stay on site? Is the animal friendly or fearful?"
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="gap-2">
                <span>Dispatch Report</span>
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Admin Verification & Decision Form */}
      {reviewModal && (
        <Modal
          title="Verify Report & Create Intake Record"
          subtitle="Review the details submitted by the reporter. Verify the information and decide whether to accept or reject."
          onClose={() => setReviewModal(null)}
          size="md"
        >
          <div className="space-y-4">
            {/* Incident Summary Card */}
            <div className="p-3.5 rounded-lg border bg-muted/40 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <b className="font-semibold text-foreground text-sm">Incident Summary:</b>
                <Status value={reviewModal.urgency} />
              </div>
              <p className="text-muted-foreground leading-relaxed">{reviewModal.animalDescription}</p>
              <div className="flex items-center gap-1.5 text-muted-foreground pt-1">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                <span>{reviewModal.location}</span>
              </div>
              {reviewModal.details && (
                <div className="pt-1.5 border-t border-border/60 text-muted-foreground">
                  <span className="font-medium text-foreground">Reporter Notes: </span>
                  {reviewModal.details}
                </div>
              )}
              <div className="text-[11px] text-muted-foreground pt-0.5">
                Reported by: <span className="font-semibold text-foreground">{reviewModal.reporter?.name || 'Community Member'}</span>
              </div>
            </div>

            {/* Reporter Submitted Details (Admin reviews and checks) */}
            <div className="rounded-lg border bg-card p-3.5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                <span>Reporter Submitted Pet Information:</span>
                <Badge variant="outline" className="text-[10px] font-mono">User Provided</Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-md bg-muted/40 border">
                  <span className="text-muted-foreground block text-[11px] mb-0.5">Pet Name / Temporary Tag</span>
                  <span className="font-bold text-foreground text-sm">
                    {reviewModal.petName || 'Rescue case'}
                  </span>
                </div>
                <div className="p-2.5 rounded-md bg-muted/40 border">
                  <span className="text-muted-foreground block text-[11px] mb-0.5">Species</span>
                  <span className="font-bold text-foreground text-sm">
                    {reviewModal.species || 'Dog'}
                  </span>
                </div>
                <div className="col-span-2 p-2.5 rounded-md bg-muted/40 border">
                  <span className="text-muted-foreground block text-[11px] mb-0.5">Breed / Type</span>
                  <span className="font-semibold text-foreground">
                    {reviewModal.breed || 'Not specified / Indie'}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-muted-foreground bg-primary/5 p-2 rounded border border-primary/20 flex items-center gap-1.5">
                <Sparkle className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Accepting will automatically register this animal with an official PET-ID and enable volunteer assignment.</span>
              </div>
            </div>

            {/* Admin Decision: Reject or Accept & Verify */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t">
              <Button
                type="button"
                variant="destructive"
                className="gap-1.5"
                onClick={() => {
                  const target = reviewModal;
                  setReviewModal(null);
                  setRejectConfirm(target);
                }}
              >
                <X className="h-4 w-4" />
                <span>Reject</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => setReviewModal(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="success"
                  className="gap-1.5"
                  onClick={handleVerify}
                >
                  <Check className="h-4 w-4" />
                  <span>Accept & Verify</span>
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Confirmation Modal for Rejection */}
      <ConfirmModal
        isOpen={!!rejectConfirm}
        title="Reject Rescue Report"
        message="Are you sure you want to mark this report as rejected? This will close the case without generating a pet profile."
        confirmText="Yes, Reject Report"
        variant="danger"
        onConfirm={handleReject}
        onCancel={() => setRejectConfirm(null)}
      />
    </div>
  );
}

export default Reports;
