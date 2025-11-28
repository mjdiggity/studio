'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Claim } from '@/lib/types';

// This is a simplified in-memory cache and listener system to ensure
// that state changes are propagated between hooks and components,
// especially when a new window is opened.

type ClaimStore = {
  [projectId: string]: Claim[];
};

const claimMemoryState: ClaimStore = {};
const listeners: Set<(newState: ClaimStore) => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener(claimMemoryState));
};

const getClaimsFromStorage = (projectId: string): Claim[] => {
  if (claimMemoryState[projectId]) {
    return claimMemoryState[projectId];
  }
  
  if (typeof window !== 'undefined') {
    try {
      const savedItems = localStorage.getItem(`claims_${projectId}`);
      const claims = savedItems ? JSON.parse(savedItems) : [];
      claimMemoryState[projectId] = claims;
      return claims;
    } catch (error) {
      console.error('Error reading claims from localStorage', error);
      claimMemoryState[projectId] = [];
      return [];
    }
  }
  return [];
};

const setClaimsToStorage = (projectId: string, claims: Claim[]) => {
  claimMemoryState[projectId] = claims;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`claims_${projectId}`, JSON.stringify(claims));
      // Notify other tabs/windows
      window.dispatchEvent(new StorageEvent('storage', { key: `claims_${projectId}` }));
    } catch (error) {
      console.error('Error saving claims to localStorage', error);
    }
  }
  notifyListeners();
};


export const useClaims = (projectId: string) => {
  const [claims, setClaims] = useState<Claim[]>(() => getClaimsFromStorage(projectId));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initial load
    const initialClaims = getClaimsFromStorage(projectId);
    setClaims(initialClaims);
    setIsLoading(false);

    // Listener for state changes from other hooks/tabs
    const listener = (newState: ClaimStore) => {
      if (newState[projectId]) {
        setClaims(newState[projectId]);
      }
    };
    listeners.add(listener);
    
    // Listener for storage events from other tabs
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === `claims_${projectId}`) {
            const savedItems = localStorage.getItem(`claims_${projectId}`);
            const newClaims = savedItems ? JSON.parse(savedItems) : [];
            claimMemoryState[projectId] = newClaims;
            listener(claimMemoryState);
        }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [projectId]);

  const addClaim = useCallback((newClaimData: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems'>): Claim => {
    const currentClaims = getClaimsFromStorage(projectId);
    const newClaim: Claim = {
      ...newClaimData,
      id: `claim-${Date.now()}`,
      projectId: projectId,
      claimNo: (currentClaims.length > 0 ? Math.max(...currentClaims.map(c => c.claimNo)) : 0) + 1,
      status: 'Draft',
      claimItems: [],
    };
    
    const updatedClaims = [...currentClaims, newClaim];
    setClaimsToStorage(projectId, updatedClaims);
    
    return newClaim;
  }, [projectId]);

  const updateClaim = useCallback((claimId: string, updates: Partial<Claim>) => {
    const currentClaims = getClaimsFromStorage(projectId);
    const updatedClaims = currentClaims.map((claim) =>
      claim.id === claimId ? { ...claim, ...updates } : claim
    );
    setClaimsToStorage(projectId, updatedClaims);
  }, [projectId]);

  const deleteClaim = useCallback((claimId: string) => {
    const currentClaims = getClaimsFromStorage(projectId);
    const updatedClaims = currentClaims.filter((claim) => claim.id !== claimId);
    setClaimsToStorage(projectId, updatedClaims);
  }, [projectId]);

  return { claims, addClaim, updateClaim, deleteClaim, isLoading };
};
