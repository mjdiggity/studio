'use client';

import { useState, useMemo, useEffect } from 'react';
import type { SovItem } from '@/lib/types';

export const useSov = (projectId: string) => {
  const [items, setItems] = useState<SovItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`sov_${projectId}`);
        if (savedItems) {
          setItems(JSON.parse(savedItems));
        } else {
          const initialItems: SovItem[] = [];
          setItems(initialItems);
          localStorage.setItem(`sov_${projectId}`, JSON.stringify(initialItems));
        }
      } catch (error) {
        console.error('Error reading SOV from localStorage', error);
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    if (!isLoading) {
        try {
          localStorage.setItem(`sov_${projectId}`, JSON.stringify(items));
        } catch (error) {
          console.error('Error saving SOV to localStorage', error);
        }
    }
  }, [items, projectId, isLoading]);


  const addItem = (newItem: Omit<SovItem, 'id' | 'projectId'>) => {
    setItems((prev) => [
      ...prev,
      { ...newItem, id: `sov-${Date.now()}`, projectId },
    ]);
  };

  const updateItem = (itemId: string, updates: Partial<SovItem>) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, ...updates } : item
      )
    );
  };

  const deleteItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };
  
  const totalValue = useMemo(() => {
    return items.reduce((sum, item) => sum + item.value, 0);
  }, [items]);

  return { sovItems: items, addItem, updateItem, deleteItem, totalValue, isLoading };
};
