'use client';

import { EditClaimForm } from '@/components/claims/edit-claim-form';
import type { Claim, Project } from '@/lib/types';
import { notFound, useParams } from 'next/navigation';
import { useMemo } from 'react';
import { useClaims } from '@/hooks/use-claims';
import { useProjects } from '@/hooks/use-projects';
import { useVariations } from '@/hooks/use-variations';


export default function ClaimDetailsPage() {
    const params = useParams();
    const claimId = params.claimId as string;
    const projectId = params.id as string;

    const { claims, updateClaim, isLoading: isClaimsLoading } = useClaims(projectId);
    const { projects, isLoading: isProjectsLoading } = useProjects();
    const { variations, isLoading: isVariationsLoading } = useVariations(projectId);
    
    const project = useMemo(() => projects.find((p: Project) => p.id === projectId), [projects, projectId]);
    const claim = useMemo(() => claims.find((c: Claim) => c.id === claimId), [claims, claimId]);

    const handleSaveClaim = (updatedClaim: Claim) => {
        updateClaim(updatedClaim.id, updatedClaim);
    };

    const isLoading = isClaimsLoading || isProjectsLoading || isVariationsLoading;

    if (isLoading) {
        return <div>Loading claim details...</div>;
    }
    
    if (!claim || !project) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} onSave={handleSaveClaim} project={project} variations={variations} />;
}
