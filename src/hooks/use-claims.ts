'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Claim } from '@/lib/types';

const mockClaims: Claim[] = [
    { id: 'claim-1', projectId: 'project-1', claimNo: 1, claimPeriodFrom: '2024-02-01', claimPeriodTo: '2024-02-29', claimDate: '2024-03-05', status: 'Approved', claimItems: [ { id: 'ci-1', claimId: 'claim-1', descriptionOfWork: 'Excavation', total: 50000, previous: 0, thisPeriod: 50000, totalCompleted: 50000, balance: 0 }], retentionPercentage: 5 },
    { id: 'claim-2', projectId: 'project-1', claimNo: 2, claimPeriodFrom: '2024-03-01', claimPeriodTo: '2024-03-31', claimDate: '2024-04-05', status: 'Draft', claimItems: [ { id: 'ci-2', claimId: 'claim-2', descriptionOfWork: 'Foundations', total: 100000, previous: 0, thisPeriod: 75000, totalCompleted: 75000, percentage: 75, balance: 25000 }], retentionPercentage: 5 },
    { id: 'claim-3', projectId: 'project-3', claimNo: 1, claimPeriodFrom: '2023-01-01', claimPeriodTo: '2023-01-31', claimDate: '2023-02-05', status: 'Approved', claimItems: [ { id: 'ci-3', claimId: 'claim-3', descriptionOfWork: 'Piling Works', total: 2000000, previous: 0, thisPeriod: 1500000, totalCompleted: 1500000, balance: 500000 }], retentionPercentage: 5 },
];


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
          const projectMockClaims = mockClaims.filter((item) => item.projectId === projectId);
          setClaims(projectMockClaims);
          localStorage.setItem(`claims_${projectId}`, JSON.stringify(projectMockClaims));
        }
      } catch (error) {
        console.error('Error reading claims from localStorage', error);
        setClaims(mockClaims.filter((item) => item.projectId === projectId));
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
    
    // Synchronous update to localStorage to avoid race condition
    const updatedClaims = [...claims, newClaim];
    localStorage.setItem(`claims_${projectId}`, JSON.stringify(updatedClaims));
    console.log('[useClaims] New claim saved to localStorage. ID:', newClaim.id, 'Data:', updatedClaims);
    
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
