import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

const STORAGE_KEY = 'sudnoya_compare_ids_v1';
const MAX_COMPARE = 3;

interface CompareContextValue {
  compareIds: string[];
  toggleCompare: (phoneId: string) => void;
  addCompare: (phoneId: string) => void;
  removeCompare: (phoneId: string) => void;
  clearCompare: () => void;
  isInCompare: (phoneId: string) => boolean;
  maxCompare: number;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((x) => typeof x === 'string').slice(0, MAX_COMPARE)
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds]);

  const toggleCompare = useCallback((phoneId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(phoneId)) {
        return prev.filter((id) => id !== phoneId);
      }
      if (prev.length >= MAX_COMPARE) {
        return [...prev.slice(1), phoneId];
      }
      return [...prev, phoneId];
    });
  }, []);

  const addCompare = useCallback((phoneId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(phoneId)) return prev;
      if (prev.length >= MAX_COMPARE) {
        return [...prev.slice(1), phoneId];
      }
      return [...prev, phoneId];
    });
  }, []);

  const removeCompare = useCallback((phoneId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== phoneId));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);
  const isInCompare = useCallback((phoneId: string) => compareIds.includes(phoneId), [compareIds]);

  return (
    <CompareContext.Provider
      value={{
        compareIds,
        toggleCompare,
        addCompare,
        removeCompare,
        clearCompare,
        isInCompare,
        maxCompare: MAX_COMPARE,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
