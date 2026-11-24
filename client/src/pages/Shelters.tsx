import React, { useEffect, useState } from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import type { Shelter, Pet, ShelterStay } from '@/types';
import {
  PageHeading,
  Empty,
  Modal,
  ConfirmModal,
  Field,
  Toast
} from '@/components/UI';
import {
  PawPrint,
  MapPin,
  House,
  Phone
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function Shelters() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad<Shelter>('/shelters');
  const { notice, show, clear } = useNotice();

  const [pets, setPets] = useState<Pet[]>([]);
  const [modal, setModal] = useState(false);
  const [stayModal, setStayModal] = useState(false);
  const [checkoutConfirm, setCheckoutConfirm] = useState<string | null>(null);

  const [form, setForm] = useState({ name: '', address: '', capacity: 20, phone: '' });
  const [sf, setSf] = useState({ petId: '', shelterId: '', notes: '' });

  useEffect(() => {
    request('/pets').then((p: any) => setPets(Array.isArray(p) ? p : [])).catch(() => { });
  }, []);

  async function handleAddShelter(e: React.FormEvent) {
    e.preventDefault();
    try {
      await request('/shelters', { method: 'POST', body: JSON.stringify(form) });
      setModal(false);
      setForm({ name: '', address: '', capacity: 20, phone: '' });
      reload();
      show('Shelter registered successfully.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleCheckin(e: React.FormEvent) {
    e.preventDefault();
    try {
      await request('/shelters/stays', { method: 'POST', body: JSON.stringify(sf) });
      setStayModal(false);
      setSf({ petId: '', shelterId: '', notes: '' });
      reload();
      show('Companion checked into shelter.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  async function handleCheckout() {
    if (!checkoutConfirm) return;
    try {
      await request(`/shelters/stays/${checkoutConfirm}/checkout`, { method: 'PATCH' });
      setCheckoutConfirm(null);
      reload();
      show('Shelter stay concluded and pet status updated to IN_CARE.');
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  const shelters = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="SAFE HAVENS"
        title="Shelter Housing Network"
        subtitle="Manage shelter capacities, intake occupancy, and active residency histories."
        action={user && user.role === 'ADMIN' ? 'Add Shelter' : null}
        onAction={() => setModal(true)}
        secondaryAction={user && user.role === 'ADMIN' ? 'Check in a Pet' : null}
        onSecondaryAction={() => setStayModal(true)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {shelters.map((s: Shelter) => {
          const currentCount = s.stays?.length || 0;
          const ratio = Math.min(100, Math.round((currentCount / s.capacity) * 100));
          const isFull = currentCount >= s.capacity;
          const isWarning = ratio >= 75 && !isFull;

          return (
            <Card key={s.id} className="gsap-card-hover flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <House className="h-5 w-5" />
                  </div>
                  <Badge variant={isFull ? 'destructive' : isWarning ? 'warning' : 'success'}>
                    {isFull ? 'Capacity Reached' : isWarning ? 'Near Capacity' : 'Available'}
                  </Badge>
                </div>
                <CardTitle className="text-xl mt-3">{s.name}</CardTitle>
                <CardDescription className="flex items-center gap-1.5 mt-1">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{s.address}</span>
                </CardDescription>
                {s.phone && (
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 pt-1">
                    <Phone className="h-3.5 w-3.5" />
                    <span>{s.phone}</span>
                  </div>
                )}
              </CardHeader>

              <CardContent className="space-y-4 flex-1">
                {/* Shadcn Progress Component */}
                <div className="space-y-2 p-3.5 rounded-lg border bg-muted/30">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Facility Occupancy</span>
                    <span>
                      {currentCount} / {s.capacity} spaces ({ratio}%)
                    </span>
                  </div>
                  <Progress
                    value={ratio}
                    indicatorClassName={isFull ? 'bg-destructive' : isWarning ? 'bg-amber-500' : 'bg-primary'}
                  />
                </div>

                {/* Resident Pets */}
                <div className="space-y-2 pt-2 border-t">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Resident Companions ({currentCount})
                  </div>
                  {s.stays?.length ? (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {s.stays.map((st: ShelterStay) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between p-2 rounded-md bg-muted/40 text-xs border"
                        >
                          <span className="font-medium flex items-center gap-1.5">
                            <PawPrint className="h-3.5 w-3.5 text-primary shrink-0" weight="fill" />
                            <span>{st.pet?.name || 'Pet'} ({st.pet?.id})</span>
                          </span>
                          {user && user.role === 'ADMIN' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-xs text-primary hover:text-primary"
                              onClick={() => setCheckoutConfirm(st.id)}
                            >
                              Check out
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No pets currently staying here.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!shelters.length && !loading && (
        <Empty title="No shelters registered" text="Registered animal shelters will appear here." />
      )}

      <Toast notice={notice} onClose={clear} />

      {/* Modal: Check in Pet with shadcn Selects */}
      {stayModal && (
        <Modal
          title="Check In Companion to Shelter"
          subtitle="Assign housing to an animal under care."
          onClose={() => setStayModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleCheckin}>
            <Field label="Pet to Shelter" required>
              <Select value={sf.petId} onValueChange={(val) => setSf({ ...sf, petId: val })} placeholder="Select companion">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Companion</SelectLabel>
                    {pets.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.id}) — {p.species}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Target Shelter" required>
              <Select value={sf.shelterId} onValueChange={(val) => setSf({ ...sf, shelterId: val })} placeholder="Select shelter">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Shelter Haven</SelectLabel>
                    {shelters.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.stays?.length || 0} / {s.capacity} occupied)
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Intake Notes">
              <Textarea
                rows={2}
                value={sf.notes}
                onChange={(e) => setSf({ ...sf, notes: e.target.value })}
                placeholder="Cage assignment, special diet, social behavior..."
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setStayModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Confirm Check-in</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Add Shelter */}
      {modal && (
        <Modal
          title="Register New Shelter"
          subtitle="Add an animal haven or foster facility to the community network."
          onClose={() => setModal(false)}
          size="md"
        >
          <form className="space-y-4" onSubmit={handleAddShelter}>
            <Field label="Shelter Name" required>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Hope Animal Haven"
              />
            </Field>

            <Field label="Address / City" required>
              <Input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. Chattogram, Bangladesh"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Housing Capacity" required>
                <Input
                  type="number"
                  min="1"
                  required
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) || 1 })}
                />
              </Field>
              <Field label="Phone Contact">
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+880 1700-000000"
                />
              </Field>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Register Shelter</Button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmModal
        isOpen={!!checkoutConfirm}
        title="Check Out Pet from Shelter"
        message="Are you sure you want to conclude this pet's shelter residency? Their status will be transitioned back to active care."
        confirmText="Confirm Check Out"
        onConfirm={handleCheckout}
        onCancel={() => setCheckoutConfirm(null)}
      />
    </div>
  );
}

export default Shelters;
