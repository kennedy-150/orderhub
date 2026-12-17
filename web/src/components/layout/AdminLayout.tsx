import { Link, NavLink, Outlet } from 'react-router';
import { ArrowLeft, LayoutDashboard, Package, ShieldCheck, ShoppingBag, Users } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const items = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, adminOnly: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, end: false, adminOnly: false },
  { to: '/admin/products', label: 'Products', icon: Package, end: false, adminOnly: false },
  { to: '/admin/customers', label: 'Customers', icon: Users, end: false, adminOnly: false },
  { to: '/admin/staff', label: 'Staff', icon: ShieldCheck, end: false, adminOnly: true },
];

/** Dashboard shell: 240px sidebar on desktop, horizontal tabs on mobile. Menu shows only what the role allows. */
export function AdminLayout() {
  const { user, isAdmin } = useAuth();
  const visible = items.filter((i) => !i.adminOnly || isAdmin);

  return (
    <div className="grid gap-6 md:grid-cols-[240px_1fr]">
      <aside className="md:sticky md:top-24 md:self-start">
        <div className="mb-4 hidden md:block">
          <p className="text-muted-foreground text-xs font-semibold uppercase">Signed in as</p>
          <p className="font-semibold">{user?.name}</p>
          <p className="text-muted-foreground text-xs capitalize">{user?.role.toLowerCase()}</p>
        </div>
        <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto md:flex-col">
          {visible.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  isActive && 'bg-primary text-primary-foreground hover:bg-primary/90',
                )
              }
            >
              <Icon className="size-4" aria-hidden="true" /> {label}
            </NavLink>
          ))}
          <Link to="/" className="text-muted-foreground hover:text-foreground mt-2 hidden items-center gap-2 px-3 py-2 text-sm md:flex">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to shop
          </Link>
        </nav>
      </aside>
      <section className="min-w-0">
        <Outlet />
      </section>
    </div>
  );
}
