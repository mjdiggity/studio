'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Claim } from '@/lib/types';

export const useClaims = (projectId: string) => {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedItems = localStorage.getItem(`claims_${projectId}`);
        if (savedItems) {
          setClaims(JSON.parse(savedItems));
        } else {
          // If no items are saved, initialize with an empty array
          const initialClaims: Claim[] = [];
          setClaims(initialClaims);
          localStorage.setItem(`claims_${projectId}`, JSON.stringify(initialClaims));
        }
      } catch (error) {
        console.error('Error reading claims from localStorage', error);
        setClaims([]); // Fallback to an empty array on error
      } finally {
        setIsLoading(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(`claims_${projectId}`, JSON.stringify(claims));
      } catch (error) {
        console.error('Error saving claims to localStorage', error);
      }
    }
  }, [claims, projectId, isLoading]);

  const addClaim = useCallback((newClaimData: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems'>): Claim => {
    const newClaim: Claim = {
      ...newClaimData,
      id: `claim-${Date.now()}`,
      projectId: projectId,
      claimNo: (claims.length > 0 ? Math.max(...claims.map(c => c.claimNo)) : 0) + 1,
      status: 'Draft',
      claimItems: [],
    };
    
    const updatedClaims = [...claims, newClaim];
    // Use a direct, synchronous write to localStorage to avoid race conditions.
    localStorage.setItem(`claims_${projectId}`, JSON.stringify(updatedClaims));
    console.log(`[useClaims] Wrote ${updatedClaims.length} claims to localStorage for project ${projectId}.`);
    
    setClaims(updatedClaims);
    
    return newClaim;
  }, [projectId, claims]);

  const updateClaim = useCallback((claimId: string, updates: Partial<Claim>) => {
    setClaims(prev =>
      prev.map((claim) =>
        claim.id === claimId ? { ...claim, ...updates } : claim
      )
    );
  }, []);

  const deleteClaim = useCallback((claimId: string) => {
    setClaims(prev => prev.filter((claim) => claim.id !== claimId));
  }, []);

  return { claims, addClaim, updateClaim, deleteClaim, isLoading };
};
