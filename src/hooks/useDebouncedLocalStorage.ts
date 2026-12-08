import { useEffect, useRef } from 'react';
import { safeStorage } from '../utils/safeStorage';

export function useDebouncedLocalStorage<T>(key: string, value: T, delay: number = 400) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      try {
        safeStorage.setItem(key, JSON.stringify(value));
      } catch (err) {
        console.warn(`Erro ao salvar ${key} no safeStorage:`, err);
      }
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, key, delay]);
}
