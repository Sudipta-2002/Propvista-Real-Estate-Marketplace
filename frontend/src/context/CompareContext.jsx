import { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

export const MAX_COMPARE = 3;
const STORAGE_KEY = 'propvista_compare_list';

const CompareContext = createContext(null);

const readStoredCompareList = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
};

/**
 * Provides global side-by-side property comparison selection state persisted in sessionStorage.
 */
export function CompareProvider({ children }) {
  const [compareList, setCompareList] = useState(readStoredCompareList);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(compareList));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareList]);

  const isSelected = (propertyId) =>
    compareList.some((item) => item?._id === propertyId);

  const toggleCompare = (property) => {
    if (!property?._id) return;

    if (isSelected(property._id)) {
      setCompareList((prev) => prev.filter((item) => item._id !== property._id));
      toast.success('Removed from comparison');
      return;
    }

    if (compareList.length >= MAX_COMPARE) {
      toast.error(`You can compare up to ${MAX_COMPARE} properties at a time`);
      return;
    }

    setCompareList((prev) => [...prev, property]);
    toast.success('Added to compare list');
  };

  const addToCompare = (property) => {
    if (!property?._id || isSelected(property._id)) return true;
    if (compareList.length >= MAX_COMPARE) {
      toast.error(`You can compare up to ${MAX_COMPARE} properties at a time`);
      return false;
    }
    setCompareList((prev) => [...prev, property]);
    return true;
  };

  /** Ensures the given property is included when launching compare directly from PropertyDetail. */
  const ensureIncludedForCompare = (property) => {
    if (!property?._id) return;
    if (isSelected(property._id)) return;
    setCompareList((prev) => {
      if (prev.length < MAX_COMPARE) return [...prev, property];
      return [...prev.slice(0, MAX_COMPARE - 1), property];
    });
  };

  const replaceAtIndex = (index, property) => {
    if (!property?._id) return;
    setCompareList((prev) => {
      const filtered = prev.filter((item, i) => i === index || item._id !== property._id);
      const next = [...filtered];
      if (index < next.length) {
        next[index] = property;
      } else {
        next.push(property);
      }
      return next.slice(0, MAX_COMPARE);
    });
  };

  const removeFromCompare = (propertyId) => {
    setCompareList((prev) => prev.filter((item) => item._id !== propertyId));
  };

  const clearCompare = () => {
    setCompareList([]);
  };

  return (
    <CompareContext.Provider
      value={{
        compareList,
        isSelected,
        toggleCompare,
        addToCompare,
        ensureIncludedForCompare,
        replaceAtIndex,
        removeFromCompare,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return ctx;
}
