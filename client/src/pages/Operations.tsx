import React, { useEffect, useState } from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import type { RescueAssignment, RescueReport, User, AssignmentStatus } from '@/types';
import {
  PageHeading,
  Status,
  Empty,
  Modal,
  Field,
  Table,
  Toast
} from '@/components/UI';
import { MapPin } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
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

export function Operations() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad<RescueAssignment>('/assignments/mine');
  const { notice, show, clear } = useNotice();

  const [volunteers, setVolunteers] = useState<User[]>([]);
  const [reports, setReports] = useState<RescueReport[]>([]);
  const [assignModal, setAssignModal] = useState(false);
  const [progressModal, setProgressModal] = useState<RescueAssignment | null>(null);
  const [newStatus, setNewStatus] = useState<AssignmentStatus>('IN_PROGRESS');
  const [progressNote, setProgressNote] = useState('');

  const [form, setForm] = useState({ reportId: '', volunteerId: '' });

  useEffect(() => {
    if (user && user.role === 'ADMIN') {
      Promise.all([request('/reports'), request('/users?role=VOLUNTEER')])
        .then(([r, v]: [any, any]) => {
          setReports((Array.isArray(r) ? r : []).filter((x: RescueReport) => x.status === 'VERIFIED'));
          setVolunteers(Array.isArray(v) ? v : []);
        })
        .catch(() => { });
    }
  }, [user]);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    try {
      await request('/assignments', { method: 'POST', body: JSON.stringify(form) });
      setAssignModal(false);
      setForm({ reportId: '', volunteerId: '' });
      reload();
      show('Volunteer successfully assigned to rescue operation.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleProgressSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!progressModal) return;
    try {
      await request(`/assignments/${progressModal.id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, progressNote })
      });
      setProgressModal(null);
      setProgressNote('');
      reload();
      show('Operation progress updated successfully.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  const assignments = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="FIELD LOGISTICS"
        title="Rescue Operations"
        subtitle={
          user && user.role === 'ADMIN'
            ? 'Coordinate volunteer dispatches and track field rescue milestones in real time.'
            : 'Your active rescue assignments and field progress logs.'
        }
      />

      <Table headers={['Rescue Target', 'Volunteer', 'Location', 'Operation Status', 'Assigned Date', 'Action']}>
        {assignments.map((a: RescueAssignment) => (
          <TableRow key={a.id}>
            <TableCell>
              <div className="font-semibold text-foreground">{a.report?.animalDescription || 'Rescue Operation'}</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {a.pet?.name ? `Pet: ${a.pet.name} (${a.pet.id})` : 'Awaiting pet link'}
              </div>
            </TableCell>
            <TableCell className="text-xs font-medium">{a.volunteer?.name || 'You'}</TableCell>
            <TableCell>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                <span>{a.report?.location}</span>
              </div>
            </TableCell>
            <TableCell>
              <Status value={a.status} />
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {new Date(a.assignedAt).toLocaleDateString()}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => {
                    setNewStatus(a.status);
                    setProgressNote(a.progressNote || '');
                    setProgressModal(a);
                  }}
                >
                  Update Progress
                </Button>
                {user && user.role === 'ADMIN' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      setForm({ reportId: a.reportId, volunteerId: '' });
                      setAssignModal(true);
                    }}
                  >
                    Assign Volunteer
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </Table>

      {!assignments.length && !loading && (
        <Empty
          title="No rescue operations assigned"
          text="When verified reports are dispatched to volunteers, operations will appear here."
        />
      )}

      <Toast notice={notice} onClose={clear} />

      {/* Modal: Update Progress Form with shadcn Select */}
      {progressModal && (
        <Modal
          title="Update Rescue Operation Status"
          subtitle={`Operation ID: ${progressModal.id} • Target: ${progressModal.report?.animalDescription || 'Rescue'}`}
          onClose={() => setProgressModal(null)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleProgressSubmit}>
            <Field label="Progress Milestone" required>
              <Select value={newStatus} onValueChange={(val) => setNewStatus(val as AssignmentStatus)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Milestone Status</SelectLabel>
                    <SelectItem value="ASSIGNED">ASSIGNED (Acknowledged)</SelectItem>
                    <SelectItem value="IN_PROGRESS">IN_PROGRESS (En route to location)</SelectItem>
                    <SelectItem value="RESCUED">RESCUED (Animal secured)</SelectItem>
                    <SelectItem value="COMPLETED">COMPLETED (Transported to clinic/shelter)</SelectItem>
                    <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Progress Notes & Field Observations">
              <Textarea
                rows={3}
                value={progressNote}
                onChange={(e) => setProgressNote(e.target.value)}
                placeholder="e.g. Animal secured with collar and transported to Hope Haven clinic for triage."
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setProgressModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Update</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Assign Volunteer (Admin) with shadcn Selects */}
      {assignModal && (
        <Modal
          title="Dispatch Volunteer to Rescue"
          subtitle="Pair a verified emergency alert with an active volunteer."
          onClose={() => setAssignModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleAssign}>
            <Field label="Verified Rescue Alert" required>
              <Select value={form.reportId} onValueChange={(val) => setForm({ ...form, reportId: val })} placeholder="Select a verified report">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Verified Rescue Alerts</SelectLabel>
                    {reports.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.animalDescription} — {r.location}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Volunteer" required>
              <Select value={form.volunteerId} onValueChange={(val) => setForm({ ...form, volunteerId: val })} placeholder="Select a volunteer">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Available Volunteers</SelectLabel>
                    {volunteers.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name} ({v.email})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAssignModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Dispatch Volunteer</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Operations;
