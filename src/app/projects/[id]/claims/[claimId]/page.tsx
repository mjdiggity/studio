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
    const [claim, setClaim] = useState<Claim | undefined>(undefined);

    useEffect(() => {
        // This effect will run when the component mounts and when dependencies change.
        console.log(`[EditPage] useEffect running. Looking for claimId: ${claimId}`);

        // Directly load from localStorage for project and variations.
        const savedProjectsRaw = localStorage.getItem('projects');
        console.log('[EditPage] Raw projects from localStorage:', savedProjectsRaw);
        const allLocalProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
        const foundProject = allLocalProjects.find((p: Project) => p.id === projectId);
        setProject(foundProject || null);

        const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
        setVariations(savedVariationsRaw ? JSON.parse(savedVariationsRaw) : []);
        
        // Use the state from the hook once it's no longer loading.
        if (!isClaimsLoading) {
            console.log('[EditPage] Claims from useClaims hook:', claims);
            const foundClaim = claims.find((c: Claim) => c.id === claimId);
            console.log('[EditPage] Result of find:', foundClaim);
            setClaim(foundClaim);
        }
        
        // Combined loading state
        if (project !== null && !isClaimsLoading) {
             setIsDataLoading(false);
        }

    }, [projectId, claimId, isClaimsLoading, claims, project]);

    const handleSaveClaim = (updatedClaim: Claim) => {
        updateClaim(updatedClaim.id, updatedClaim);
    };

    if (isDataLoading) {
        return <div>Loading claim details...</div>;
    }

    if (!claim || !project) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} onSave={handleSaveClaim} project={project} variations={variations} />;
}
