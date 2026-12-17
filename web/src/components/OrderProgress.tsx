import { Check, X } from 'lucide-react';
import { ORDER_PROGRESS, orderProgressIndex, orderStatusLabel, type OrderStatus } from '@orderhub/shared';
import { cn } from '@/lib/utils';

/** pending → paid → preparing → out for delivery → delivered */
export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <p className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-md p-3 font-medium">
        <X className="size-4" aria-hidden="true" /> This order was cancelled.
      </p>
    );
  }
  const current = orderProgressIndex(status);
  const percent = (current / (ORDER_PROGRESS.length - 1)) * 100;

  return (
    <div>
      <div
        role="progressbar"
        aria-label="Order progress"
        aria-valuemin={0}
        aria-valuemax={ORDER_PROGRESS.length - 1}
        aria-valuenow={current}
        aria-valuetext={orderStatusLabel(status)}
        className="bg-muted h-2 overflow-hidden rounded-full"
      >
        <div className="bg-primary h-full rounded-full transition-all duration-700" style={{ width: `${percent}%` }} />
      </div>
      <ol className="mt-4 grid grid-cols-5 gap-1 text-center text-xs sm:text-sm">
        {ORDER_PROGRESS.map((step, i) => {
          const done = i <= current;
          return (
            <li key={step} className="flex flex-col items-center gap-1" aria-current={i === current ? 'step' : undefined}>
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full border-2 text-xs font-bold',
                  done ? 'bg-primary border-primary text-primary-foreground' : 'border-border text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn(done ? 'text-foreground font-medium' : 'text-muted-foreground')}>{orderStatusLabel(step)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
