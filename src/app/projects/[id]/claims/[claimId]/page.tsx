'use client';

import { EditClaimForm } from '@/components/claims/edit-claim-form';
import type { Claim, Project, Variation } from '@/lib/types';
import { notFound, useParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';

export default function ClaimDetailsPage() {
    const params = useParams();
    const claimId = params.claimId as string;
    const projectId = params.id as string;

    const [claim, setClaim] = useState<Claim | undefined | null>(undefined);
    const [project, setProject] = useState<Project | null>(null);
    const [variations, setVariations] = useState<Variation[]>([]);


    useEffect(() => {
        // FIX: Only fetch claims from localStorage to ensure newly created ones are found.
        const savedClaimsRaw = localStorage.getItem(`claims_${projectId}`);
        const allClaims = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : [];
        
        const foundClaim = allClaims.find((c: Claim) => c.id === claimId);
        setClaim(foundClaim || null);

        // Fetch project from localStorage as well for consistency
        const savedProjectsRaw = localStorage.getItem('projects');
        const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
        const foundProject = allProjects.find((p: Project) => p.id === projectId);
        setProject(foundProject || null);
        
        // Fetch variations from localStorage to get the latest status
        const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
        const allVariations = savedVariationsRaw
          ? JSON.parse(savedVariationsRaw)
          : [];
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
