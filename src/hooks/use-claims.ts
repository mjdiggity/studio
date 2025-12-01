'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Claim } from '@/lib/types';

type ClaimStore = {
  [projectId: string]: Claim[];
};

const claimMemoryState: ClaimStore = {};
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

const updateAndPersistClaims = (projectId: string, claims: Claim[]) => {
  claimMemoryState[projectId] = claims;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`claims_${projectId}`, JSON.stringify(claims));
    } catch (error) {
      console.error('Error saving claims to localStorage', error);
    }
  }
  notifyListeners();
};


export const useClaims = (projectId: string) => {
  const [claims, setClaims] = useState<Claim[]>(() => {
    if (claimMemoryState[projectId]) {
      return claimMemoryState[projectId];
    }
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`claims_${projectId}`);
        const loadedClaims = savedItems ? JSON.parse(savedItems) : [];
        claimMemoryState[projectId] = loadedClaims;
        return loadedClaims;
      } catch (error) {
        console.error('Error reading claims from localStorage', error);
        return [];
      }
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false); // No async op, so set loading to false quickly
    const listener = () => {
      setClaims(claimMemoryState[projectId] || []);
    };
    listeners.add(listener);
    
    // Also listen for cross-tab changes
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === `claims_${projectId}`) {
            const savedItems = localStorage.getItem(`claims_${projectId}`);
            const newClaims = savedItems ? JSON.parse(savedItems) : [];
            claimMemoryState[projectId] = newClaims;
            listener();
        }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addClaim = useCallback((newClaimData: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems'>): Claim => {
    const currentClaims = claimMemoryState[projectId] || [];
    const newClaim: Claim = {
      ...newClaimData,
      id: `claim-${Date.now()}`,
      projectId: projectId,
      claimNo: (currentClaims.length > 0 ? Math.max(...currentClaims.map(c => c.claimNo)) : 0) + 1,
      status: 'Draft',
      claimItems: [],
    };
    
    const updatedClaims = [...currentClaims, newClaim];
    updateAndPersistClaims(projectId, updatedClaims);
    
    return newClaim;
  }, [projectId]);

  const updateClaim = useCallback((claimId: string, updates: Partial<Claim>) => {
    const currentClaims = claimMemoryState[projectId] || [];
    const updatedClaims = currentClaims.map((claim) =>
      claim.id === claimId ? { ...claim, ...updates } : claim
    );
    updateAndPersistClaims(projectId, updatedClaims);
  }, [projectId]);

  const deleteClaim = useCallback((claimId: string) => {
    const currentClaims = claimMemoryState[projectId] || [];
    const updatedClaims = currentClaims.filter((claim) => claim.id !== claimId);
    updateAndPersistClaims(projectId, updatedClaims);
  }, [projectId]);

  return { claims, addClaim, updateClaim, deleteClaim, isLoading };
};
