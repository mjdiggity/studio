'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ExtensionOfTime } from '@/lib/types';

type EotStore = {
  [projectId: string]: ExtensionOfTime[];
};

const eotMemoryState: EotStore = {};
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

const updateAndPersistEots = (projectId: string, eots: ExtensionOfTime[]) => {
  eotMemoryState[projectId] = eots;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`eots_${projectId}`, JSON.stringify(eots));
    } catch (error) {
      console.error('Error saving EOTs to localStorage', error);
    }
  }
  notifyListeners();
};

export const useEot = (projectId: string) => {
  const [eots, setEots] = useState<ExtensionOfTime[]>(() => {
    if (eotMemoryState[projectId]) return eotMemoryState[projectId];
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`eots_${projectId}`);
        const loadedEots = savedItems ? JSON.parse(savedItems) : [];
        eotMemoryState[projectId] = loadedEots;
        return loadedEots;
      } catch (error) {
        console.error('Error reading EOTs from localStorage', error);
        return [];
      }
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
    const listener = () => {
      setEots(eotMemoryState[projectId] || []);
    };
    listeners.add(listener);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `eots_${projectId}`) {
        try {
          const savedItems = localStorage.getItem(`eots_${projectId}`);
          const newEots = savedItems ? JSON.parse(savedItems) : [];
          eotMemoryState[projectId] = newEots;
          listener();
        } catch (error) {
          console.error('Error reading EOTs from storage event', error);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addEot = useCallback((newEotData: Omit<ExtensionOfTime, 'id' | 'projectId' | 'eotNo' | 'status'>) => {
    const currentEots = eotMemoryState[projectId] || [];
    const newEotNo = (currentEots.length > 0 ? Math.max(...currentEots.map(e => e.eotNo)) : 0) + 1;
    const eotToAdd = { 
        ...newEotData, 
        id: `eot-${Date.now()}`, 
        projectId, 
        eotNo: newEotNo,
        status: 'Pending' as const
    };
    updateAndPersistEots(projectId, [...currentEots, eotToAdd]);
  }, [projectId]);

  const updateEot = useCallback((eotId: string, updates: Partial<ExtensionOfTime>) => {
    const currentEots = eotMemoryState[projectId] || [];
    const updatedEots = currentEots.map((eot) =>
      eot.id === eotId ? { ...eot, ...updates } : eot
    );
    updateAndPersistEots(projectId, updatedEots);
  }, [projectId]);


  return { eots, addEot, updateEot, isLoading };
};
