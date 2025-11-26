'use client';

import { EditClaimForm } from '@/components/claims/edit-claim-form';
import type { Claim } from '@/lib/types';
import { notFound, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';

const mockClaims: Claim[] = [
    { id: 'claim-1', projectId: 'project-1', claimNo: 1, claimPeriodFrom: '2024-02-01', claimPeriodTo: '2024-02-29', claimDate: '2024-03-05', status: 'Approved', claimItems: [ { id: 'ci-1', claimId: 'claim-1', descriptionOfWork: 'Excavation', total: 50000, previous: 0, thisPeriod: 50000, totalCompleted: 50000, balance: 0 }], retentionHeld: 5000 },
    { id: 'claim-2', projectId: 'project-1', claimNo: 2, claimPeriodFrom: '2024-03-01', claimPeriodTo: '2024-03-31', claimDate: '2024-04-05', status: 'Draft', claimItems: [], retentionHeld: 7500 },
];

export default function ClaimDetailsPage() {
    const params = useParams();
    const claimId = params.claimId as string;
    const projectId = params.id as string;

    const [claim, setClaim] = useState<Claim | undefined | null>(undefined);

    useEffect(() => {
        const foundClaim = mockClaims.find(c => c.id === claimId && c.projectId === projectId);
        setClaim(foundClaim || null);
    }, [claimId, projectId]);

    if (claim === undefined) {
        return <div>Loading claim...</div>;
    }

    if (claim === null) {
        notFound();
    }
    
    return <EditClaimForm claim={claim} />;
}
