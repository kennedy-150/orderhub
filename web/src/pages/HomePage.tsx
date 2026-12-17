import { Link } from 'react-router';
import { ArrowRight, CreditCard, Search, ShieldCheck, Truck, Clock, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProductGrid, ProductGridSkeleton } from '@/components/ProductGrid';
import { ErrorState } from '@/components/States';
import { useCategories, useProducts } from '@/hooks/queries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const steps = [
  { icon: Search, title: 'Browse', text: 'Find groceries and essentials from trusted suppliers.' },
  { icon: CreditCard, title: 'Pay', text: 'Check out securely with card, transfer or USSD via Paystack.' },
  { icon: Truck, title: 'Delivered', text: 'Track your order live until it reaches your door.' },
];

const testimonials = [
  { quote: 'My weekly shopping takes five minutes now, and the rice is always clean.', name: 'Funke, Yaba' },
  { quote: 'I love seeing exactly when my order leaves the store. Delivery to Lekki was same day!', name: 'Chinedu, Lekki' },
  { quote: 'Fair prices, no surprises at checkout. VAT and delivery are clear upfront.', name: 'Halima, Ikeja' },
];

export function HomePage() {
  useDocumentTitle(undefined);
  const featured = useProducts({ limit: 8, sort: 'newest' });
  const categories = useCategories();

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div className="space-y-5">
          <p className="text-primary inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-semibold"><Clock className="size-4" aria-hidden="true" /> Same-day delivery across Lagos</p>
          <h1 className="text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">Groceries & essentials, delivered fresh to your door.</h1>
          <p className="text-muted-foreground text-lg">Rice, oils, drinks, snacks and household basics at fair prices. Order in minutes, pay securely, and track every step.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/products">Shop now <ArrowRight aria-hidden="true" /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/signup">Create an account</Link></Button>
          </div>
          <p className="text-muted-foreground flex items-center gap-2 text-sm"><ShieldCheck className="size-4" aria-hidden="true" /> Secure payments by Paystack</p>
        </div>
        <div className="from-primary to-emerald-700 relative overflow-hidden rounded-3xl bg-gradient-to-br p-8 text-white shadow-xl">
          <p className="text-sm font-semibold uppercase tracking-wide opacity-80">This week</p>
          <p className="mt-2 text-3xl font-extrabold">Stock up & save on staples</p>
          <ul className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {(categories.data ?? []).slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link to={`/products?category=${c.slug}`} className="block rounded-xl bg-white/15 p-3 font-medium backdrop-blur transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  {c.name}
                  <span className="block text-xs opacity-80">{c.productCount} products</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-2xl font-bold">How it works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <Card className="h-full">
                <CardContent className="space-y-2 py-6">
                  <span className="bg-secondary text-primary flex size-11 items-center justify-center rounded-xl"><Icon aria-hidden="true" /></span>
                  <h3 className="text-lg font-semibold">{i + 1}. {title}</h3>
                  <p className="text-muted-foreground text-sm">{text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="featured-heading">
        <div className="flex items-end justify-between gap-4">
          <h2 id="featured-heading" className="text-2xl font-bold">Featured products</h2>
          <Link to="/products" className="text-primary text-sm font-semibold hover:underline">See all</Link>
        </div>
        <div className="mt-6">
          {featured.isPending ? <ProductGridSkeleton /> : featured.isError ? <ErrorState error={featured.error} onRetry={() => featured.refetch()} /> : <ProductGrid products={featured.data.data} />}
        </div>
      </section>

      <section aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="text-2xl font-bold">What customers say</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {testimonials.map((t) => (
            <li key={t.name}>
              <figure className="bg-card h-full rounded-xl border p-6 shadow-sm">
                <div className="text-accent flex gap-0.5" aria-label="5 out of 5 stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-4 fill-current" aria-hidden="true" />)}</div>
                <blockquote className="mt-3">“{t.quote}”</blockquote>
                <figcaption className="text-muted-foreground mt-3 text-sm font-medium">— {t.name}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
