import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { LayoutDashboard, LogOut, Menu, ShoppingBasket, ShoppingCart, User as UserIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Shop', end: false },
];

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', isActive && 'text-primary bg-secondary');

export function Header() {
  const { count, setOpen } = useCart();
  const { user, isStaff, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout.mutate(undefined, { onSettled: () => navigate('/') });
    setMenuOpen(false);
  };

  const accountLinks = (
    <>
      {isStaff && (
        <NavLink to="/admin" className={navClass} onClick={() => setMenuOpen(false)}>
          <span className="inline-flex items-center gap-1.5"><LayoutDashboard className="size-4" aria-hidden="true" />Dashboard</span>
        </NavLink>
      )}
      {user ? (
        <>
          {!isStaff && (
            <NavLink to="/account" className={navClass} onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-1.5"><UserIcon className="size-4" aria-hidden="true" />{user.name.split(' ')[0]}</span>
            </NavLink>
          )}
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut aria-hidden="true" /> Log out
          </Button>
        </>
      ) : (
        <>
          <NavLink to="/login" className={navClass} onClick={() => setMenuOpen(false)}>Log in</NavLink>
          <Button asChild size="sm"><Link to="/signup" onClick={() => setMenuOpen(false)}>Sign up</Link></Button>
        </>
      )}
    </>
  );

  return (
    <header className="bg-background/90 supports-[backdrop-filter]:bg-background/75 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 rounded-md text-lg font-extrabold focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg"><ShoppingBasket className="size-5" aria-hidden="true" /></span>
          OrderHub
        </Link>
        <nav aria-label="Main" className="ml-4 hidden gap-1 md:flex">
          {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>{l.label}</NavLink>)}
        </nav>
        <div className="ml-auto hidden items-center gap-1 md:flex">{accountLinks}</div>
        <Button variant="outline" size="icon" className="relative ml-auto md:ml-2" onClick={() => setOpen(true)} aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}>
          <ShoppingCart aria-hidden="true" />
          {count > 0 && (
            <span className="bg-accent text-accent-foreground absolute -top-2 -right-2 flex min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold" aria-hidden="true" data-testid="cart-count">
              {count}
            </span>
          )}
        </Button>
        <Button variant="ghost" size="icon" className="md:hidden" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
      </div>
      {menuOpen && (
        <nav id="mobile-menu" aria-label="Mobile" className="flex flex-col gap-1 border-t px-4 py-3 md:hidden">
          {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={navClass} onClick={() => setMenuOpen(false)}>{l.label}</NavLink>)}
          {accountLinks}
        </nav>
      )}
    </header>
  );
}
