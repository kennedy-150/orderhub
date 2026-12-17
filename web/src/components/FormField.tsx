import type { ReactNode } from 'react';
import { useField } from 'formik';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface BaseProps {
  name: string;
  label: string;
  hint?: string;
  className?: string;
}

type FieldProps = BaseProps &
  (
    | ({ as?: 'input' } & Omit<React.ComponentProps<'input'>, 'name'>)
    | ({ as: 'textarea' } & Omit<React.ComponentProps<'textarea'>, 'name'>)
    | ({ as: 'select'; children: ReactNode } & Omit<React.ComponentProps<'select'>, 'name'>)
  );

/** A labelled Formik field with an accessible, linked error message. */
export function FormField({ name, label, hint, className, ...props }: FieldProps) {
  const [field, meta] = useField(name);
  const id = `field-${name}`;
  const showError = Boolean(meta.touched && meta.error);
  const describedBy = [hint ? `${id}-hint` : null, showError ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  const common = { id, ...field, value: field.value ?? '', 'aria-invalid': showError || undefined, 'aria-describedby': describedBy };

  let control: ReactNode;
  if (props.as === 'textarea') {
    const { as: _as, ...rest } = props;
    control = <Textarea {...rest} {...common} />;
  } else if (props.as === 'select') {
    const { as: _as, children, ...rest } = props;
    control = (
      <NativeSelect {...rest} {...common}>
        {children}
      </NativeSelect>
    );
  } else {
    const { as: _as, ...rest } = props;
    control = <Input {...rest} {...common} />;
  }

  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {control}
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
      {showError && (
        <p id={`${id}-error`} className="text-destructive text-sm" role="alert">
          {meta.error}
        </p>
      )}
    </div>
  );
}
