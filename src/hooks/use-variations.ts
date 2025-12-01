'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Variation } from '@/lib/types';

type VariationStore = {
  [projectId: string]: Variation[];
};

const variationMemoryState: VariationStore = {};
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

const updateAndPersistVariations = (projectId: string, variations: Variation[]) => {
  variationMemoryState[projectId] = variations;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`variations_${projectId}`, JSON.stringify(variations));
    } catch (error) {
      console.error('Error saving variations to localStorage', error);
    }
  }
  notifyListeners();
};

export const useVariations = (projectId: string) => {
  const [variations, setVariations] = useState<Variation[]>(() => {
    if (variationMemoryState[projectId]) return variationMemoryState[projectId];
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`variations_${projectId}`);
        const loadedVariations = savedItems ? JSON.parse(savedItems) : [];
        variationMemoryState[projectId] = loadedVariations;
        return loadedVariations;
      } catch (error) {
        console.error('Error reading variations from localStorage', error);
        return [];
      }
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
    const listener = () => {
      setVariations(variationMemoryState[projectId] || []);
    };
    listeners.add(listener);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `variations_${projectId}`) {
        try {
          const savedItems = localStorage.getItem(`variations_${projectId}`);
          const newVariations = savedItems ? JSON.parse(savedItems) : [];
          variationMemoryState[projectId] = newVariations;
          listener();
        } catch (error) {
          console.error('Error reading variations from storage event', error);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addVariation = useCallback((newVariationData: Omit<Variation, 'id' | 'projectId'>) => {
    const currentVariations = variationMemoryState[projectId] || [];
    const variationToAdd = { ...newVariationData, id: `var-${Date.now()}`, projectId };
    updateAndPersistVariations(projectId, [...currentVariations, variationToAdd]);
  }, [projectId]);

  const updateVariation = useCallback((variationId: string, updates: Partial<Variation>) => {
    const currentVariations = variationMemoryState[projectId] || [];
    const updatedVariations = currentVariations.map((variation) =>
      variation.id === variationId ? { ...variation, ...updates } : variation
    );
    updateAndPersistVariations(projectId, updatedVariations);
  }, [projectId]);


  return { variations, addVariation, updateVariation, isLoading };
};
