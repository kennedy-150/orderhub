import { cn } from '@/lib/utils';

const PALETTE = [
  'from-emerald-100 to-emerald-200 text-emerald-800',
  'from-amber-100 to-amber-200 text-amber-900',
  'from-sky-100 to-sky-200 text-sky-900',
  'from-rose-100 to-rose-200 text-rose-900',
  'from-lime-100 to-lime-200 text-lime-900',
  'from-violet-100 to-violet-200 text-violet-900',
];

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

interface Props {
  name: string;
  imageUrl: string | null;
  className?: string;
  /** Decorative when the product name is already visible next to the image. */
  decorative?: boolean;
}

/** Shows the uploaded image, or a branded placeholder tile with the product's initials. */
export function ProductImage({ name, imageUrl, className, decorative = false }: Props) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={decorative ? '' : name}
        loading="lazy"
        width={400}
        height={300}
        className={cn('aspect-[4/3] w-full object-cover', className)}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn('flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br', PALETTE[hash(name) % PALETTE.length], className)}
    >
      <span className="text-3xl font-extrabold tracking-tight opacity-80">{initials || 'OH'}</span>
    </div>
  );
}
