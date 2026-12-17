import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNaira, type SalesPoint } from '@orderhub/shared';

const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
const compactNaira = (kobo: number) =>
  `₦${new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 }).format(kobo / 100)}`;

/** Paid revenue per day. A table version is provided for screen readers. */
export function SalesChart({ data }: { data: SalesPoint[] }) {
  const total = data.reduce((s, d) => s + d.revenueKobo, 0);
  return (
    <figure>
      <div className="h-64 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={compactNaira} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={64} />
            <Tooltip
              cursor={{ fill: 'var(--muted)' }}
              formatter={(value) => [formatNaira(Number(value)), 'Revenue']}
              labelFormatter={(label) => shortDate(String(label))}
            />
            <Bar dataKey="revenueKobo" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-muted-foreground mt-2 text-sm">
        {formatNaira(total)} paid revenue over the last {data.length} days.
      </figcaption>
      <table className="sr-only">
        <caption>Revenue by day</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Orders</th><th scope="col">Revenue</th></tr></thead>
        <tbody>
          {data.map((d) => <tr key={d.date}><td>{shortDate(d.date)}</td><td>{d.orders}</td><td>{formatNaira(d.revenueKobo)}</td></tr>)}
        </tbody>
      </table>
    </figure>
  );
}
