import React, { useEffect, useState } from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import type { MedicalRecord, Pet, HealthStatus } from '@/types';
import {
  PageHeading,
  Empty,
  Modal,
  Field,
  Table,
  Toast
} from '@/components/UI';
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

export function Medical() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad<MedicalRecord>('/medical');
  const { notice, show, clear } = useNotice();

  const [pets, setPets] = useState<Pet[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    petId: '',
    examination: '',
    diagnosis: '',
    treatment: '',
    healthStatus: 'GOOD' as HealthStatus
  });

  useEffect(() => {
    request('/pets').then((p: any) => setPets(Array.isArray(p) ? p : [])).catch(() => { });
  }, []);

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    try {
      await request('/medical', { method: 'POST', body: JSON.stringify(form) });
      setModal(false);
      setForm({ petId: '', examination: '', diagnosis: '', treatment: '', healthStatus: 'GOOD' });
      reload();
      show('Veterinary medical record saved successfully.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  const medicalRecords = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="VETERINARY CARE"
        title="Medical & Clinic Records"
        subtitle="Comprehensive clinical history of physical exams, diagnoses, vaccinations, and recovery regimens."
        action={user && ['ADMIN', 'VOLUNTEER'].includes(user.role) ? 'Add Medical Log' : null}
        onAction={() => setModal(true)}
      />

      <Table headers={['Patient Pet', 'Clinical Examination', 'Diagnosis', 'Prescribed Treatment', 'Visit Date', 'Recorded By']}>
        {medicalRecords.map((m: MedicalRecord) => (
          <TableRow key={m.id}>
            <TableCell>
              <div className="font-semibold text-foreground">{m.pet?.name}</div>
              <div className="text-xs text-muted-foreground">{m.pet?.id}</div>
            </TableCell>
            <TableCell className="text-xs">{m.examination}</TableCell>
            <TableCell>
              <Badge variant="info" className="text-xs">
                {m.diagnosis || 'None diagnosed'}
              </Badge>
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {m.treatment || 'Observation & fluids'}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {new Date(m.visitDate).toLocaleDateString()}
            </TableCell>
            <TableCell className="text-xs font-medium">
              {m.recordedBy?.name || 'Staff Vet'}
            </TableCell>
          </TableRow>
        ))}
      </Table>

      {!medicalRecords.length && !loading && (
        <Empty title="No clinical records yet" text="Medical checkup logs will be indexed here." />
      )}

      <Toast notice={notice} onClose={clear} />

      {/* Modal: Add Medical Log with shadcn Select */}
      {modal && (
        <Modal
          title="Log Clinical Examination"
          subtitle="Document clinical observations, prescribed medications, and treatment schedules."
          onClose={() => setModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleAddRecord}>
            <Field label="Patient Pet" required>
              <Select value={form.petId} onValueChange={(val) => setForm({ ...form, petId: val })} placeholder="Select a companion">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Patient Companion</SelectLabel>
                    {pets.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.id}) — {p.species}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Clinical Examination & Vitals" required>
              <Textarea
                required
                rows={2}
                value={form.examination}
                onChange={(e) => setForm({ ...form, examination: e.target.value })}
                placeholder="Physical condition, vitals, wounds, temperature, hydration..."
              />
            </Field>

            <Field label="Diagnosis">
              <Input
                value={form.diagnosis}
                onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                placeholder="e.g. Mild dehydration, fractured left hind leg, flea allergy"
              />
            </Field>

            <Field label="Treatment & Medication Prescribed">
              <Textarea
                rows={2}
                value={form.treatment}
                onChange={(e) => setForm({ ...form, treatment: e.target.value })}
                placeholder="e.g. Antibiotic regimen (Amoxicillin 250mg bid), IV fluids, rest"
              />
            </Field>

            <Field label="Companion Health Status">
              <Select
                value={form.healthStatus || 'GOOD'}
                onValueChange={(val) => setForm({ ...form, healthStatus: val as HealthStatus })}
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
              <Button type="button" variant="outline" onClick={() => setModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Medical Record</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Medical;
