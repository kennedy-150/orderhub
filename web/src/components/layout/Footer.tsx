import { Link } from 'react-router';
import { DELIVERY_FEES, DELIVERY_ZONE_LABELS, DELIVERY_ZONES, formatNaira } from '@orderhub/shared';

export function Footer() {
  return (
    <footer className="bg-secondary/60 mt-16 border-t">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-extrabold">OrderHub</p>
          <p className="text-muted-foreground mt-2 text-sm">Groceries and everyday essentials, delivered across Lagos. Pay securely with Paystack.</p>
        </div>
        <div>
          <h2 className="font-semibold">Contact</h2>
          <address className="text-muted-foreground mt-2 space-y-1 text-sm not-italic">
            <p>14 Market Road, Yaba, Lagos</p>
            <p><a className="hover:underline" href="tel:+2348030000000">+234 803 000 0000</a></p>
            <p><a className="hover:underline" href="mailto:hello@orderhub.ng">hello@orderhub.ng</a></p>
          </address>
        </div>
        <div>
          <h2 className="font-semibold">Opening hours</h2>
          <ul className="text-muted-foreground mt-2 space-y-1 text-sm">
            <li>Mon–Fri: 8am – 8pm</li>
            <li>Saturday: 9am – 6pm</li>
            <li>Sunday: 12pm – 5pm</li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold">Delivery areas</h2>
          <ul className="text-muted-foreground mt-2 space-y-1 text-sm">
            {DELIVERY_ZONES.map((z) => (
              <li key={z}>{DELIVERY_ZONE_LABELS[z]} — {formatNaira(DELIVERY_FEES[z])}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="text-muted-foreground border-t px-4 py-4 text-center text-xs">
        © {new Date().getFullYear()} OrderHub · <Link to="/products" className="hover:underline">Shop all products</Link>
      </div>
    </footer>
  );
}
