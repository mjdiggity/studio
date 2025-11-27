'use client';

import { useState, useMemo, useEffect } from 'react';
import type { SovItem } from '@/lib/types';

const mockSovData: SovItem[] = [
  { id: 'sov-1', projectId: 'project-1', description: 'Site Mobilization', value: 25000 },
  { id: 'sov-2', projectId: 'project-1', description: 'Excavation & Earthwork', value: 75000 },
  { id: 'sov-3', projectId: 'project-1', description: 'Concrete Foundations', value: 120000 },
  { id: 'sov-4', projectId: 'project-1', description: 'Structural Steel', value: 250000 },
  { id: 'sov-5', projectId: 'project-2', description: 'Initial Site Setup', value: 30000 },
  { id: 'sov-6', projectId: 'project-2', description: 'Demolition', value: 45000 },
];

export const useSov = (projectId: string) => {
  const [items, setItems] = useState<SovItem[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }
    try {
      const savedItems = localStorage.getItem(`sov_${projectId}`);
      if (savedItems) {
        return JSON.parse(savedItems);
      }
      // If no saved items, filter from the global mock data
      return mockSovData.filter((item) => item.projectId === projectId);
    } catch (error) {
      console.error('Error reading SOV from localStorage', error);
      return mockSovData.filter((item) => item.projectId === projectId);
    }
  });

  // Effect to save to localStorage whenever items change
  useEffect(() => {
    try {
      localStorage.setItem(`sov_${projectId}`, JSON.stringify(items));
    } catch (error) {
      console.error('Error saving SOV to localStorage', error);
    }
  }, [items, projectId]);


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

  return { sovItems: items, addItem, updateItem, deleteItem, totalValue };
};
