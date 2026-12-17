import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { CreateStaffInput, User } from '@orderhub/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StaffForm } from '@/components/admin/StaffForm';
import { ErrorState, LoadingState } from '@/components/States';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { api, errorMessage } from '@/lib/api';

/** Admin only: create staff accounts and activate/deactivate them. */
export function StaffPage() {
  useDocumentTitle('Staff');
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const staff = useQuery({
    queryKey: ['users', 'team'],
    queryFn: async () => {
      const [s, a] = await Promise.all([api.getUsers({ role: 'STAFF' }), api.getUsers({ role: 'ADMIN' })]);
      return [...a.data, ...s.data];
    },
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['users'] });
  const create = useMutation({ mutationFn: (input: CreateStaffInput) => api.createStaff(input), onSuccess: invalidate });
  const toggle = useMutation({ mutationFn: (u: User) => api.updateUser(u.id, { isActive: !u.isActive }), onSuccess: invalidate });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Staff accounts</h1>
      <Card>
        <CardHeader><CardTitle>Add a staff member</CardTitle></CardHeader>
        <CardContent className="pb-6">
          <StaffForm
            onSubmit={async (input) => {
              try {
                await create.mutateAsync(input);
                toast.success(`${input.name} can now log in`);
              } catch (err) {
                toast.error(errorMessage(err));
                throw err;
              }
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Team</CardTitle></CardHeader>
        <CardContent className="pb-4">
          {staff.isPending ? (
            <LoadingState />
          ) : staff.isError ? (
            <ErrorState error={staff.error} onRetry={() => staff.refetch()} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.data.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell><Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>{u.role.toLowerCase()}</Badge></TableCell>
                    <TableCell>{u.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="outline">Deactivated</Badge>}</TableCell>
                    <TableCell className="text-right">
                      {u.id !== me?.id && (
                        <Button variant="outline" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate(u, { onError: (err) => toast.error(errorMessage(err)) })}>
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
