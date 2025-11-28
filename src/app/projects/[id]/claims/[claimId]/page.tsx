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
    const [claim, setClaim] = useState<Claim | undefined>(undefined);
    const [isDataLoading, setIsDataLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const loadData = () => {
            // Load project and variations directly from localStorage
            try {
                const savedProjectsRaw = localStorage.getItem('projects');
                const allLocalProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
                const foundProject = allLocalProjects.find((p: Project) => p.id === projectId);
                if (isMounted) setProject(foundProject || null);

                const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
                if (isMounted) setVariations(savedVariationsRaw ? JSON.parse(savedVariationsRaw) : []);
            } catch (e) {
                console.error("Error loading project/variation data from localStorage", e);
            }
        };

        loadData();
        
        if (!isClaimsLoading) {
            const foundClaim = claims.find((c: Claim) => c.id === claimId);
            if (isMounted) {
                setClaim(foundClaim);
                // Mark loading as complete only after we have attempted to find the claim
                setIsDataLoading(false);
            }
        }

        return () => { isMounted = false };

    }, [projectId, claimId, isClaimsLoading, claims]);

    const handleSaveClaim = (updatedClaim: Claim) => {
        updateClaim(updatedClaim.id, updatedClaim);
    };

    if (isDataLoading || isClaimsLoading) {
        return <div>Loading claim details...</div>;
    }
    
    // After loading, if claim or project is not found, then show 404.
    if (!claim || !project) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} onSave={handleSaveClaim} project={project} variations={variations} />;
}
