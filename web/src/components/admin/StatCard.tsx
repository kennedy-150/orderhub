import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface StatCardProps {
  label: string;
  value: string | number | undefined;
  icon: LucideIcon;
  hint?: string;
  loading?: boolean;
}

export function StatCard({ label, value, icon: Icon, hint, loading }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 py-6">
        <div>
          <p className="text-muted-foreground text-sm font-medium">{label}</p>
          {loading ? <Skeleton className="mt-2 h-8 w-24" /> : <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>}
          {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
        </div>
        <span className="bg-secondary text-primary flex size-10 items-center justify-center rounded-lg">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}
