import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination } from '@/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { queryKeys } from '@/hooks/queries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';

export function CustomersPage() {
  useDocumentTitle('Customers');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim());
  const filters = { role: 'CUSTOMER' as const, q: q || undefined, page };
  const users = useQuery({ queryKey: queryKeys.users(filters), queryFn: () => api.getUsers(filters), placeholderData: keepPreviousData });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Customers</h1>
      <div className="grid max-w-md gap-1.5">
        <Label htmlFor="customer-search">Search by name or email</Label>
        <Input id="customer-search" type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>
      <Card>
        <CardContent className="py-4">
          {users.isPending ? (
            <LoadingState />
          ) : users.isError ? (
            <ErrorState error={users.error} onRetry={() => users.refetch()} />
          ) : users.data.data.length === 0 ? (
            <EmptyState title="No customers found" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead className="text-right">Orders</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.data.data.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.name}{!u.isActive && <span className="text-muted-foreground"> (inactive)</span>}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.phone ?? '—'}</TableCell>
                      <TableCell className="text-right tabular-nums">{u.orderCount ?? 0}</TableCell>
                      <TableCell>{formatDate(u.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination meta={users.data.meta} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
