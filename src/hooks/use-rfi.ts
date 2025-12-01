'use client';

import { useState, useEffect, useCallback } from 'react';
import type { RequestForInformation } from '@/lib/types';

type RfiStore = {
  [projectId: string]: RequestForInformation[];
};

const rfiMemoryState: RfiStore = {};
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

const updateAndPersistRfis = (projectId: string, rfis: RequestForInformation[]) => {
  rfiMemoryState[projectId] = rfis;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`rfis_${projectId}`, JSON.stringify(rfis));
    } catch (error) {
      console.error('Error saving RFIs to localStorage', error);
    }
  }
  notifyListeners();
};

export const useRfi = (projectId: string) => {
  const [rfis, setRfis] = useState<RequestForInformation[]>(() => {
    if (rfiMemoryState[projectId]) return rfiMemoryState[projectId];
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`rfis_${projectId}`);
        const loadedRfis = savedItems ? JSON.parse(savedItems) : [];
        rfiMemoryState[projectId] = loadedRfis;
        return loadedRfis;
      } catch (error) {
        console.error('Error reading RFIs from localStorage', error);
        return [];
      }
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
    const listener = () => {
      setRfis(rfiMemoryState[projectId] || []);
    };
    listeners.add(listener);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `rfis_${projectId}`) {
        try {
          const savedItems = localStorage.getItem(`rfis_${projectId}`);
          const newRfis = savedItems ? JSON.parse(savedItems) : [];
          rfiMemoryState[projectId] = newRfis;
          listener();
        } catch (error) {
          console.error('Error reading RFIs from storage event', error);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addRfi = useCallback((newRfiData: Omit<RequestForInformation, 'id' | 'projectId' | 'rfiNo'>) => {
    const currentRfis = rfiMemoryState[projectId] || [];
    const newRfiNo = (currentRfis.length > 0 ? Math.max(...currentRfis.map(r => r.rfiNo)) : 0) + 1;
    const rfiToAdd = { ...newRfiData, id: `rfi-${Date.now()}`, projectId, rfiNo: newRfiNo };
    updateAndPersistRfis(projectId, [...currentRfis, rfiToAdd]);
  }, [projectId]);

  const updateRfi = useCallback((rfiId: string, updates: Partial<RequestForInformation>) => {
    const currentRfis = rfiMemoryState[projectId] || [];
    const updatedRfis = currentRfis.map((rfi) =>
      rfi.id === rfiId ? { ...rfi, ...updates } : rfi
    );
    updateAndPersistRfis(projectId, updatedRfis);
  }, [projectId]);


  return { rfis, addRfi, updateRfi, isLoading };
};
