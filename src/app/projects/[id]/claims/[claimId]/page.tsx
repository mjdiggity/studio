'use client';

import { EditClaimForm } from '@/components/claims/edit-claim-form';
import type { Claim, Project, Variation } from '@/lib/types';
import { notFound, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useClaims } from '@/hooks/use-claims';

export default function ClaimDetailsPage() {
    const params = useParams();
    const claimId = params.claimId as string;
    const projectId = params.id as string;

    const { claims, updateClaim, isLoading: isClaimsLoading } = useClaims(projectId);
    
    const [project, setProject] = useState<Project | null>(null);
    const [variations, setVariations] = useState<Variation[]>([]);
    const [isDataLoading, setIsDataLoading] = useState(true);

    const claim = !isClaimsLoading ? claims.find((c: Claim) => c.id === claimId) : undefined;

    useEffect(() => {
        const savedProjectsRaw = localStorage.getItem('projects');
        const allLocalProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
        const foundProject = allLocalProjects.find((p: Project) => p.id === projectId);
        setProject(foundProject || null);

        const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
        const allVariations = savedVariationsRaw ? JSON.parse(savedVariationsRaw) : [];
        setVariations(allVariations);

        setIsDataLoading(false);
    }, [projectId]);

    const handleSaveClaim = (updatedClaim: Claim) => {
        updateClaim(updatedClaim.id, updatedClaim);
    };

    if (isClaimsLoading || isDataLoading) {
        return <div>Loading claim...</div>;
    }

    if (!claim || !project) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} onSave={handleSaveClaim} project={project} variations={variations} />;
}
