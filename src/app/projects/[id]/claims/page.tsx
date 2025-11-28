'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { useParams, notFound, useRouter } from 'next/navigation';
import { PlusCircle, Settings, Download, Edit, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Claim, ClaimItem, Project, Variation } from '@/lib/types';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { AddClaimForm } from '@/components/claims/add-claim-form';
import { SovSettingsDialog } from '@/components/claims/sov-settings-dialog';

const mockClaims: Claim[] = [
    { id: 'claim-1', projectId: 'project-1', claimNo: 1, claimPeriodFrom: '2024-02-01', claimPeriodTo: '2024-02-29', claimDate: '2024-03-05', status: 'Approved', claimItems: [ { id: 'ci-1', claimId: 'claim-1', descriptionOfWork: 'Excavation', total: 50000, previous: 0, thisPeriod: 50000, totalCompleted: 50000, balance: 0 }], retentionPercentage: 5 },
    { id: 'claim-2', projectId: 'project-1', claimNo: 2, claimPeriodFrom: '2024-03-01', claimPeriodTo: '2024-03-31', claimDate: '2024-04-05', status: 'Draft', claimItems: [ { id: 'ci-2', claimId: 'claim-2', descriptionOfWork: 'Foundations', total: 100000, previous: 0, thisPeriod: 75000, totalCompleted: 75000, percentage: 75, balance: 25000 }], retentionPercentage: 5 },
    { id: 'claim-3', projectId: 'project-3', claimNo: 1, claimPeriodFrom: '2023-01-01', claimPeriodTo: '2023-01-31', claimDate: '2023-02-05', status: 'Approved', claimItems: [ { id: 'ci-3', claimId: 'claim-3', descriptionOfWork: 'Piling Works', total: 2000000, previous: 0, thisPeriod: 1500000, totalCompleted: 1500000, balance: 500000 }], retentionPercentage: 5 },

];


export default function ProjectClaimsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const [projectClaims, setProjectClaims] = useState<Claim[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<string | null>(null);

  useEffect(() => {
    const savedProjectsRaw = localStorage.getItem('projects');
    const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
    const foundProject = allProjects.find((p: Project) => p.id === projectId);
    setProject(foundProject || null);
    
    const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
    const allVariations = savedVariationsRaw ? JSON.parse(savedVariationsRaw) : [];
    setVariations(allVariations);

    const savedClaims = localStorage.getItem(`claims_${projectId}`);
    if (savedClaims) {
        setProjectClaims(JSON.parse(savedClaims));
    } else {
        const filteredClaims = mockClaims.filter(c => c.projectId === projectId);
        setProjectClaims(filteredClaims);
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    // Persist changes to mock data in localStorage
    if (!isLoading) {
        localStorage.setItem(`claims_${projectId}`, JSON.stringify(projectClaims));
    }
  }, [projectClaims, projectId, isLoading]);

  const handleAddClaim = (newClaimData: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems' >) => {
    const newClaim: Claim = {
      ...newClaimData,
      id: `claim-${Date.now()}`,
      projectId: projectId,
      claimNo: (projectClaims.length > 0 ? Math.max(...projectClaims.map(c => c.claimNo)) : 0) + 1,
      status: 'Draft',
      claimItems: [],
    };
    setProjectClaims(prevClaims => [...prevClaims, newClaim]);
    return newClaim;
  };
  
  const hasDraftClaim = useMemo(() => {
    return projectClaims.some(claim => claim.status === 'Draft');
  }, [projectClaims]);


  const approvedVariationsTotal = useMemo(() => {
    return variations
      .filter(v => v.status === 'Approved')
      .reduce((sum, v) => sum + v.value, 0);
  }, [variations]);

  const revisedContractTotal = useMemo(() => {
    if (!project) return 0;
    return project.contractTotal + approvedVariationsTotal;
  }, [project, approvedVariationsTotal]);
  
  const sortedClaims = useMemo(() => [...projectClaims].sort((a, b) => a.claimNo - b.claimNo), [projectClaims]);
  
  const totalOfAllClaims = sortedClaims.reduce((acc, claim) => {
    if (claim.status !== 'Approved') return acc;
    const totalClaimedInThisClaim = (claim.claimItems || []).reduce(
        (sum, item) => sum + item.thisPeriod,
        0
    );
    return acc + totalClaimedInThisClaim;
  }, 0);
  
  const handleGeneratePdf = useCallback(async (claim: Claim) => {
    if (!project) return;
    setIsGeneratingPdf(claim.id);
    
    // Open a new window which will handle the PDF generation
    const printWindow = window.open(`/projects/${project.id}/print?claimId=${claim.id}`, '_blank');
    
    // Listen for a message from the print window to know when it's done
    const handleMessage = (event: MessageEvent) => {
        if (event.data === 'pdf-generation-complete') {
            setIsGeneratingPdf(null);
            window.removeEventListener('message', handleMessage);
        }
    };
    window.addEventListener('message', handleMessage);

  }, [project]);

  if (isLoading || !project) {
    return <div>Loading claims...</div>;
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };
  
  const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

  let cumulativeClaimed = 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Progress Claims</CardTitle>
        <div className="flex gap-2">
          <SovSettingsDialog projectId={projectId}>
             <Button variant="outline">
                <Settings className="mr-2 h-4 w-4" />
                SOV Settings
              </Button>
          </SovSettingsDialog>
          <AddClaimForm onClaimAdded={handleAddClaim} projectId={projectId} isDisabled={hasDraftClaim}>
            <Button disabled={hasDraftClaim}>
              <PlusCircle className="mr-2 h-4 w-4" />
              New Claim
            </Button>
          </AddClaimForm>
        </div>
      </CardHeader>
      <CardContent>
       {projectClaims && projectClaims.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Claim No</TableHead>
              <TableHead>Claim Period</TableHead>
              <TableHead>Claim Date</TableHead>
              <TableHead className="text-right">Total Claimed</TableHead>
              <TableHead className="text-right">Balance to Claim</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedClaims.map((claim) => {
              const totalClaimed = (claim.claimItems || []).reduce(
                (sum, item) => sum + item.thisPeriod,
                0
              );
              
              if (claim.status === 'Approved') {
                  cumulativeClaimed += totalClaimed;
              }
              const balanceToClaim = revisedContractTotal - cumulativeClaimed;
              
              const isGenerating = isGeneratingPdf === claim.id;

              return (
                <TableRow key={claim.id}>
                  <TableCell className="font-medium">{formatClaimNo(claim.claimNo)}</TableCell>
                  <TableCell>{`${new Date(
                    claim.claimPeriodFrom
                  ).toLocaleDateString()} - ${new Date(
                    claim.claimPeriodTo
                  ).toLocaleDateString()}`}</TableCell>
                  <TableCell>
                    {new Date(claim.claimDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(totalClaimed)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(balanceToClaim)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        claim.status === 'Approved' ? 'default' : 'secondary'
                      }
                      className={cn(claim.status === 'Approved' && 'bg-green-600')}
                    >
                      {claim.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {claim.status === 'Draft' ? (
                        <Link href={`/projects/${projectId}/claims/${claim.id}`}>
                            <Button variant="ghost" size="icon" disabled={isGenerating}>
                                <Edit className="h-4 w-4" />
                            </Button>
                        </Link>
                    ) : (
                        <Button variant="ghost" size="icon" onClick={() => handleGeneratePdf(claim)} disabled={isGenerating}>
                            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                        </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow>
                <TableCell colSpan={3} className="font-bold">Total Claimed</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(totalOfAllClaims)}</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(revisedContractTotal - totalOfAllClaims)}</TableCell>
                <TableCell colSpan={2}></TableCell>
            </TableRow>
          </TableFooter>
        </Table>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
             <h3 className="mt-4 text-lg font-semibold">No Claims Found</h3>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
              Get started by creating your first progress claim.
            </p>
            <AddClaimForm onClaimAdded={handleAddClaim} projectId={projectId} isDisabled={hasDraftClaim}>
              <Button disabled={hasDraftClaim}>
                <PlusCircle className="mr-2 h-4 w-4" /> New Claim
              </Button>
            </AddClaimForm>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

    