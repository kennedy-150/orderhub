import { useCallback, useEffect, useState } from 'react';

/** useState that is persisted to localStorage and survives page refreshes. */
export function useLocalStorage<T>(key: string, initial: T, isValid: (value: unknown) => value is T = (_v): _v is T => true) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initial;
      const parsed: unknown = JSON.parse(raw);
      return isValid(parsed) ? parsed : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or disabled: keep working in memory */
    }
  }, [key, value]);

  const reset = useCallback(() => setValue(initial), [initial]);
  return [value, setValue, reset] as const;
}
