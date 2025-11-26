'use client';

import { EditClaimForm } from '@/components/claims/edit-claim-form';
import type { Claim, Project, Variation } from '@/lib/types';
import { notFound, useParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';

const mockClaims: Claim[] = [
    { id: 'claim-1', projectId: 'project-1', claimNo: 1, claimPeriodFrom: '2024-02-01', claimPeriodTo: '2024-02-29', claimDate: '2024-03-05', status: 'Approved', claimItems: [ { id: 'sov-1', claimId: 'claim-1', descriptionOfWork: 'Site Mobilization', total: 25000, previous: 0, thisPeriod: 25000, totalCompleted: 25000, percentage: 100, balance: 0 }, { id: 'sov-2', claimId: 'claim-1', descriptionOfWork: 'Excavation & Earthwork', total: 75000, previous: 0, thisPeriod: 50000, totalCompleted: 50000, percentage: 66.67, balance: 25000 } ], retentionPercentage: 5 },
    { id: 'claim-2', projectId: 'project-1', claimNo: 2, claimPeriodFrom: '2024-03-01', claimPeriodTo: '2024-03-31', claimDate: '2024-04-05', status: 'Draft', claimItems: [], retentionPercentage: 5 },
];

const mockProjects: Project[] = [
  { id: 'project-1', name: 'Downtown Tower', client: 'Acme Corporation', startDate: '2024-01-15', finishDate: '2025-06-30', contractTotal: 50000000, companyId: 'mock-company' },
];

const mockVariations: Variation[] = [
    { id: 'v1', projectId: 'project-1', voNo: 'VO1', description: 'Additional floor', value: 500000, eotDays: 10, status: 'Approved' },
];

export default function ClaimDetailsPage() {
    const params = useParams();
    const claimId = params.claimId as string;
    const projectId = params.id as string;

    const [claim, setClaim] = useState<Claim | undefined | null>(undefined);
    const [project, setProject] = useState<Project | null>(null);
    const [variations, setVariations] = useState<Variation[]>([]);


    useEffect(() => {
        const savedClaimsRaw = localStorage.getItem(`claims_${projectId}`);
        const allClaims = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : mockClaims.filter(c => c.projectId === projectId);
        
        const foundClaim = allClaims.find((c: Claim) => c.id === claimId);
        setClaim(foundClaim || null);

        const foundProject = mockProjects.find(p => p.id === projectId);
        setProject(foundProject || null);
        
        // Fetch variations from localStorage to get the latest status
        const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
        const allVariations = savedVariationsRaw
          ? JSON.parse(savedVariationsRaw)
          : mockVariations.filter(v => v.projectId === projectId);
        setVariations(allVariations);

    }, [claimId, projectId]);

    const handleSaveClaim = useCallback((updatedClaim: Claim) => {
        const savedClaimsRaw = localStorage.getItem(`claims_${projectId}`);
        let allClaims: Claim[] = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : [];

        const claimIndex = allClaims.findIndex((c) => c.id === updatedClaim.id);
        
        if (claimIndex !== -1) {
            allClaims[claimIndex] = updatedClaim;
        } else {
            allClaims.push(updatedClaim);
        }
        localStorage.setItem(`claims_${projectId}`, JSON.stringify(allClaims));
        setClaim(updatedClaim); // Update local state as well
    }, [projectId]);

    if (claim === undefined || !project) {
        return <div>Loading claim...</div>;
    }

    if (claim === null) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} onSave={handleSaveClaim} project={project} variations={variations} />;
}
