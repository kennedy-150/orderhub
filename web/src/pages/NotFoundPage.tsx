import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-primary text-6xl font-extrabold">404</p>
      <h1 className="mt-4 text-2xl font-bold">We couldn't find that page</h1>
      <p className="text-muted-foreground mt-2">The link may be broken or the page may have moved.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button asChild><Link to="/">Go home</Link></Button>
        <Button asChild variant="outline"><Link to="/products">Browse products</Link></Button>
      </div>
    </div>
  );
}
