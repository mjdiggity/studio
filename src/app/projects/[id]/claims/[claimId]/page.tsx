'use client';

import { EditClaimForm } from '@/components/claims/edit-claim-form';
import type { Claim, Project, Variation } from '@/lib/types';
import { notFound, useParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { useProjects } from '@/hooks/use-projects';

export default function ClaimDetailsPage() {
    const params = useParams();
    const claimId = params.claimId as string;
    const projectId = params.id as string;

    const [claim, setClaim] = useState<Claim | undefined | null>(undefined);
    const [project, setProject] = useState<Project | null>(null);
    const [variations, setVariations] = useState<Variation[]>([]);
    const { projects: allProjects, isLoading: isProjectsLoading } = useProjects();


    useEffect(() => {
        // Now using a combination of hook-managed state and localStorage for robustness.
        if (isProjectsLoading) return;
        
        const foundProject = allProjects.find((p: Project) => p.id === projectId);
        if (!foundProject) {
            setProject(null); // Explicitly set to null if not found
        } else {
            setProject(foundProject);
        }

        const savedClaimsRaw = localStorage.getItem(`claims_${projectId}`);
        const allClaims = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : [];
        
        const foundClaim = allClaims.find((c: Claim) => c.id === claimId);
        setClaim(foundClaim || null);
        
        const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
        const allVariations = savedVariationsRaw
          ? JSON.parse(savedVariationsRaw)
          : [];
        setVariations(allVariations);

    }, [claimId, projectId, allProjects, isProjectsLoading]);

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

    if (claim === undefined || isProjectsLoading) {
        return <div>Loading claim...</div>;
    }

    if (claim === null || project === null) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} onSave={handleSaveClaim} project={project} variations={variations} />;
}
