'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import type { SovItem } from '@/lib/types';

type SovStore = {
  [projectId: string]: SovItem[];
};

const sovMemoryState: SovStore = {};
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

const updateAndPersistSov = (projectId: string, items: SovItem[]) => {
  sovMemoryState[projectId] = items;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`sov_${projectId}`, JSON.stringify(items));
    } catch (error) {
      console.error('Error saving SOV to localStorage', error);
    }
  }
  notifyListeners();
};

export const useSov = (projectId: string) => {
  const [items, setItems] = useState<SovItem[]>(() => {
    if (sovMemoryState[projectId]) return sovMemoryState[projectId];
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`sov_${projectId}`);
        const loadedItems = savedItems ? JSON.parse(savedItems) : [];
        sovMemoryState[projectId] = loadedItems;
        return loadedItems;
      } catch (error) {
        console.error('Error reading SOV from localStorage', error);
        return [];
      }
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
    const listener = () => {
      setItems(sovMemoryState[projectId] || []);
    };
    listeners.add(listener);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `sov_${projectId}`) {
        try {
          const savedItems = localStorage.getItem(`sov_${projectId}`);
          const newItems = savedItems ? JSON.parse(savedItems) : [];
          sovMemoryState[projectId] = newItems;
          listener();
        } catch (error) {
          console.error('Error reading SOV from storage event', error);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addItem = useCallback((newItem: Omit<SovItem, 'id' | 'projectId'>) => {
    const currentItems = sovMemoryState[projectId] || [];
    const itemToAdd = { ...newItem, id: `sov-${Date.now()}`, projectId };
    updateAndPersistSov(projectId, [...currentItems, itemToAdd]);
  }, [projectId]);

  const updateItem = useCallback((itemId: string, updates: Partial<SovItem>) => {
    const currentItems = sovMemoryState[projectId] || [];
    const updatedItems = currentItems.map((item) =>
      item.id === itemId ? { ...item, ...updates } : item
    );
    updateAndPersistSov(projectId, updatedItems);
  }, [projectId]);

  const deleteItem = useCallback((itemId: string) => {
    const currentItems = sovMemoryState[projectId] || [];
    const updatedItems = currentItems.filter((item) => item.id !== itemId);
    updateAndPersistSov(projectId, updatedItems);
  }, [projectId]);
  
  const totalValue = useMemo(() => {
    return items.reduce((sum, item) => sum + item.value, 0);
  }, [items]);

  return { sovItems: items, addItem, updateItem, deleteItem, totalValue, isLoading };
};
