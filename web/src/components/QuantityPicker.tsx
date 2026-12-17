import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface QuantityPickerProps {
  value: number;
  onChange: (qty: number) => void;
  min?: number;
  max: number;
  label?: string;
  size?: 'sm' | 'default';
}

/** − / number / + control. Never goes below `min` or above `max` (the stock). */
export function QuantityPicker({ value, onChange, min = 1, max, label = 'Quantity', size = 'default' }: QuantityPickerProps) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  const btnSize = size === 'sm' ? 'size-8' : 'size-10';

  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-md border">
      <Button
        type="button"
        variant="ghost"
        className={cn(btnSize, 'rounded-r-none')}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        <Minus aria-hidden="true" />
      </Button>
      <output aria-live="polite" aria-label={label} className={cn('min-w-10 text-center font-semibold tabular-nums', size === 'sm' && 'min-w-8 text-sm')}>
        {value}
      </output>
      <Button
        type="button"
        variant="ghost"
        className={cn(btnSize, 'rounded-l-none')}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
