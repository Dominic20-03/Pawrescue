import React from 'react';
import { request } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useLoad, useNotice } from '@/lib/hooks';
import {
  PageHeading,
  Empty,
  Table,
  Toast
} from '@/components/UI';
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

export function UserManagement() {
  const { user } = useAuth();
  const { data, reload, loading } = useLoad('/users');
  const { notice, show, clear } = useNotice();

  async function handleRoleChange(id, newRole) {
    if (id === user.id && newRole !== 'ADMIN') {
      show('Safety Protection: You cannot demote your own administrator account.', 'error');
      return;
    }
    try {
      await request(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role: newRole }) });
      reload();
      show(`User access level updated to ${newRole}.`);
    } catch (e) {
      show(e.message, 'error');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="SECURITY & ACCESS"
        title="Community User Accounts"
        subtitle="Review registered community members, volunteers, and administrator accounts."
      />

      <Table headers={['Member Name', 'Email & Phone', 'Registered On', 'Role Assignment']}>
        {(Array.isArray(data) ? data : []).map((u) => (
          <TableRow key={u.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                  {u.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <div className="font-semibold text-foreground text-sm">{u.name}</div>
                  <div className="text-[11px] font-mono text-muted-foreground">{u.id}</div>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="text-xs font-medium text-foreground">{u.email}</div>
              <div className="text-[11px] text-muted-foreground">{u.phone || 'No phone provided'}</div>
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {new Date(u.createdAt).toLocaleDateString()}
            </TableCell>
            <TableCell>
              {/* shadcn Select for Role Assignment */}
              <Select
                value={u.role}
                onValueChange={(val) => handleRoleChange(u.id, val)}
                disabled={u.id === user.id}
              >
                <SelectTrigger className="h-8 text-xs font-medium w-40" title={u.id === user.id ? 'Self-demotion disabled' : 'Change access role'}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>System Role</SelectLabel>
                    <SelectItem value="USER">USER (Community & Adopter)</SelectItem>
                    <SelectItem value="VOLUNTEER">VOLUNTEER (Rescue Team)</SelectItem>
                    <SelectItem value="ADMIN">ADMIN (System Administrator)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </TableCell>
          </TableRow>
        ))}
      </Table>

      {!data.length && !loading && <Empty title="No registered accounts" text="Users will appear here." />}

      <Toast notice={notice} onClose={clear} />
    </div>
  );
}

export default UserManagement;
