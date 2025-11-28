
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
import type { Claim, Project, Variation, SovItem, RequestForInformation, ExtensionOfTime, ScheduleItem } from '@/lib/types';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { AddClaimForm } from '@/components/claims/add-claim-form';
import { SovSettingsDialog } from '@/components/claims/sov-settings-dialog';
import { useClaims } from '@/hooks/use-claims';


export default function ProjectClaimsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  
  const { claims: projectClaims, addClaim, isLoading: isClaimsLoading } = useClaims(projectId);
  
  const [project, setProject] = useState<Project | null>(null);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);

  useEffect(() => {
    // This effect ensures project data is loaded from localStorage.
    if (typeof window !== 'undefined') {
        try {
            const savedProjectsRaw = localStorage.getItem('projects');
            if (savedProjectsRaw) {
                const allProjects = JSON.parse(savedProjectsRaw);
                const foundProject = allProjects.find((p: Project) => p.id === projectId);
                setProject(foundProject || null);
            }
            
            const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
            if(savedVariationsRaw) {
                setVariations(JSON.parse(savedVariationsRaw));
            }
        } catch (e) {
            console.error("Failed to load project data from localStorage", e);
        } finally {
            setIsDataLoading(false);
        }
    }
  }, [projectId]);

  const handleAddClaim = (newClaimData: Omit<Claim, 'id' | 'projectId' | 'claimNo' | 'status' | 'claimItems' >) => {
    return addClaim(newClaimData);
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
  
  const handleGeneratePdf = useCallback((claim: Claim) => {
    if (!project) return;
  
    const printWindow = window.open(`/projects/${project.id}/print/${claim.id}`, '_blank');
    if (!printWindow) {
      alert('Please allow popups to generate the report.');
      return;
    }
  
    const messageHandler = (event: MessageEvent) => {
      // Ensure the message is from the popup we opened and is the correct type
      if (event.source !== printWindow || event.data.type !== 'REQUEST_REPORT_DATA') {
        return;
      }
  
      // The popup is ready, so we gather and send the data
      try {
        const companySettings = JSON.parse(localStorage.getItem('companySettings') || '{}');
        const variations = JSON.parse(localStorage.getItem(`variations_${project.id}`) || '[]');
        const rfis = JSON.parse(localStorage.getItem(`rfis_${project.id}`) || '[]');
        const eots = JSON.parse(localStorage.getItem(`eots_${project.id}`) || '[]');
        const schedule = JSON.parse(localStorage.getItem(`schedule_${project.id}`) || '[]');
        const sovItems = JSON.parse(localStorage.getItem(`sov_${project.id}`) || '[]');
        const allClaims = JSON.parse(localStorage.getItem(`claims_${project.id}`) || '[]');
  
        const reportData = {
          project,
          claim,
          companySettings,
          variations,
          rfis,
          eots,
          schedule,
          sovItems,
          allClaims
        };
  
        printWindow.postMessage({ type: 'SEND_REPORT_DATA', data: reportData }, '*');
      } catch (error) {
        console.error("Failed to prepare or send report data:", error);
        printWindow.close();
        alert("An error occurred while preparing the report data.");
      } finally {
        // Clean up the listener after we've sent the data
        window.removeEventListener('message', messageHandler);
      }
    };
  
    // Listen for the 'ready' message from the popup
    window.addEventListener('message', messageHandler);
  
  }, [project]);

  if (isClaimsLoading || isDataLoading) {
    return <div>Loading claims...</div>;
  }
  
  if (!project) {
    return notFound();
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
          <AddClaimForm onClaimAdded={handleAddClaim} projectId={projectId} isDisabled={hasDraftClaim} claims={projectClaims}>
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
                            <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4" />
                            </Button>
                        </Link>
                    ) : (
                        <Button variant="ghost" size="icon" onClick={() => handleGeneratePdf(claim)}>
                            <Download className="h-4 w-4" />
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
            <AddClaimForm onClaimAdded={handleAddClaim} projectId={projectId} isDisabled={hasDraftClaim} claims={projectClaims}>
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
