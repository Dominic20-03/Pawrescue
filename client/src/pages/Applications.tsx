import React, { useState } from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import {
  PageHeading,
  Status,
  Empty,
  ConfirmModal,
  Table,
  Toast
} from '@/components/UI';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableRow, TableCell } from '@/components/ui/table';
import type { AdoptionApplication, ApplicationStatus } from '@/types';

interface ConfirmDecisionState {
  id: string;
  status: ApplicationStatus;
  petName?: string;
  applicantName?: string;
}

export function Applications() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad<AdoptionApplication>('/adoptions/applications');
  const { notice, show, clear } = useNotice();

  const [confirmDecision, setConfirmDecision] = useState<ConfirmDecisionState | null>(null);

  async function handleDecision() {
    if (!confirmDecision) return;
    try {
      await request(`/adoptions/applications/${confirmDecision.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status: confirmDecision.status })
      });
      setConfirmDecision(null);
      reload();
      show(`Application has been ${confirmDecision.status.toLowerCase()}.`);
    } catch (e: any) {
      show(e.message, 'error');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="FOREVER HOMES"
        title="Adoption Applications"
        subtitle="Review prospective adopter profiles and celebrate life-changing pet placements."
      />

      <Table headers={['Pet Profile', 'Applicant', 'Applied On', 'Living Setup & Reason', 'Status', ...(user?.role === 'ADMIN' ? ['Decision'] : [])]}>
        {(Array.isArray(data) ? data : []).map((a) => (
          <TableRow key={a.id}>
            <TableCell>
              <div className="font-semibold text-foreground">{a.pet?.name || 'Pet'}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{a.pet?.species} • {a.pet?.breed || 'Mixed'}</div>
            </TableCell>
            <TableCell>
              <div className="font-medium text-xs text-foreground">{a.applicant?.name || 'You'}</div>
              {user?.role === 'ADMIN' && <div className="text-[11px] text-muted-foreground">{a.applicant?.email}</div>}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {new Date(a.createdAt).toLocaleDateString()}
            </TableCell>
            <TableCell>
              <div className="space-y-1">
                <Badge variant="outline" className="text-[10px] font-normal">
                  {a.livingSituation}
                </Badge>
                <p className="text-xs text-muted-foreground line-clamp-2 max-w-sm">"{a.reason}"</p>
              </div>
            </TableCell>
            <TableCell>
              <Status value={a.status} />
            </TableCell>
            {user?.role === 'ADMIN' && (
              <TableCell>
                {a.status === 'PENDING' ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      className="h-7 text-xs px-2.5"
                      onClick={() =>
                        setConfirmDecision({
                          id: a.id,
                          status: 'APPROVED',
                          petName: a.pet?.name,
                          applicantName: a.applicant?.name
                        })
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-7 text-xs px-2.5"
                      onClick={() =>
                        setConfirmDecision({
                          id: a.id,
                          status: 'REJECTED',
                          petName: a.pet?.name,
                          applicantName: a.applicant?.name
                        })
                      }
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">Reviewed</span>
                )}
              </TableCell>
            )}
          </TableRow>
        ))}
      </Table>

      {!data.length && !loading && (
        <Empty
          title="No adoption requests yet"
          text="Adoption applications submitted by community members will appear here."
        />
      )}

      <Toast notice={notice} onClose={clear} />

      <ConfirmModal
        isOpen={!!confirmDecision}
        title={`${confirmDecision?.status === 'APPROVED' ? 'Approve' : 'Reject'} Adoption Application`}
        message={
          confirmDecision?.status === 'APPROVED'
            ? `Approving this application will finalize the adoption of ${confirmDecision?.petName} by ${confirmDecision?.applicantName} and update the pet status to ADOPTED.`
            : `Rejecting this application will notify ${confirmDecision?.applicantName} that their request was not approved.`
        }
        confirmText={confirmDecision?.status === 'APPROVED' ? 'Confirm Approval' : 'Confirm Rejection'}
        variant={confirmDecision?.status === 'APPROVED' ? 'primary' : 'danger'}
        onConfirm={handleDecision}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}

export default Applications;
