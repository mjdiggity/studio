'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import type { Claim, SovItem, ClaimItem, Project, Variation } from '@/lib/types';
import { useSov } from '@/hooks/use-sov';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface EditClaimFormProps {
  claim: Claim;
  onSave: (updatedClaim: Claim) => void;
  project: Project;
  variations: Variation[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
  
const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

const ContractSummary = ({ project, variations, claim, totals, allClaims }: { project: Project; variations: Variation[]; claim: Claim; totals: any, allClaims: Claim[] }) => {
    const approvedVariationsTotal = useMemo(() => {
        return variations
            .filter(v => v.status === 'Approved')
            .reduce((sum, v) => sum + v.value, 0);
    }, [variations]);

    const revisedContractValue = project.contractTotal + approvedVariationsTotal;

    const previousClaimsValue = useMemo(() => {
        return allClaims
        .filter(c => c.status === 'Approved' && c.claimNo < claim.claimNo)
        .flatMap(c => c.claimItems || [])
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
    }, [allClaims, claim.claimNo]);

    const retentionOnPrevious = previousClaimsValue * (claim.retentionPercentage / 100);
    const retentionOnThisClaim = totals.thisPeriod * (claim.retentionPercentage / 100);
    const totalRetention = retentionOnPrevious + retentionOnThisClaim;

    const gstOnThisClaim = (totals.thisPeriod - retentionOnThisClaim) * 0.10;
    const totalForThisClaim = (totals.thisPeriod - retentionOnThisClaim) + gstOnThisClaim;

    return (
        <div className="mb-6 rounded-lg border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className='min-w-[200px]'></TableHead>
                        <TableHead className="text-right">Contract</TableHead>
                        <TableHead className="text-right">Previously Approved</TableHead>
                        <TableHead className="text-right">This Claim</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell className='font-medium'>Original Contract</TableCell>
                        <TableCell className="text-right">{formatCurrency(project.contractTotal)}</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell className='font-medium'>Approved Variations</TableCell>
                        <TableCell className="text-right">{formatCurrency(approvedVariationsTotal)}</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                    </TableRow>
                    <TableRow className="font-semibold bg-muted/30">
                        <TableCell>Revised Contract</TableCell>
                        <TableCell className="text-right">{formatCurrency(revisedContractValue)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(previousClaimsValue)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell className='font-medium'>Cash Retention ({claim.retentionPercentage}%)</TableCell>
                        <TableCell className="text-right">({formatCurrency(totalRetention)})</TableCell>
                        <TableCell className="text-right">({formatCurrency(retentionOnPrevious)})</TableCell>
                        <TableCell className="text-right">({formatCurrency(retentionOnThisClaim)})</TableCell>
                    </TableRow>
                     <TableRow>
                        <TableCell className='font-medium'>GST (10%)</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                        <TableCell className="text-right">{formatCurrency(gstOnThisClaim)}</TableCell>
                    </TableRow>
                    <TableRow className="font-bold text-base bg-muted/50">
                        <TableCell>TOTAL</TableCell>
                        <TableCell></TableCell>
                        <TableCell></TableCell>
                        <TableCell className="text-right">{formatCurrency(totalForThisClaim)}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    );
};


export function EditClaimForm({ claim: initialClaim, onSave, project, variations }: EditClaimFormProps) {
  const [claim, setClaim] = useState<Claim>(initialClaim);
  const { sovItems } = useSov(claim.projectId);
  const { toast } = useToast();
  const router = useRouter();
  const [allClaims, setAllClaims] = useState<Claim[]>([]);
  
  useEffect(() => {
    const savedClaimsRaw = localStorage.getItem(`claims_${project.id}`);
    const claims = savedClaimsRaw ? JSON.parse(savedClaimsRaw) : [];
    setAllClaims(claims);
  }, [project.id]);


  const [claimItems, setClaimItems] = useState<ClaimItem[]>(initialClaim.claimItems || []);

  const approvedVariationsAsSov = useMemo(() => {
      return variations
          .filter(v => v.status === 'Approved')
          .map(v => ({
              id: v.id,
              projectId: v.projectId,
              description: `${v.voNo}: ${v.description}`,
              value: v.value,
          }));
  }, [variations]);

  const allClaimableItems = useMemo(() => [...sovItems, ...approvedVariationsAsSov], [sovItems, approvedVariationsAsSov]);

  const getPreviouslyClaimedValue = useCallback((itemId: string): number => {
    return allClaims
        .filter(c => c.status === 'Approved' && c.claimNo < claim.claimNo)
        .flatMap(c => c.claimItems || [])
        .filter(ci => ci.id === itemId)
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
  }, [allClaims, claim.claimNo]);


  const getClaimItem = useCallback((itemId: string, itemValue: number, itemDescription: string): ClaimItem => {
    const existingClaimItem = claimItems.find(ci => ci.id === itemId);
    if (existingClaimItem) {
        return existingClaimItem;
    }
    
    const previouslyClaimedValue = getPreviouslyClaimedValue(itemId);

    return {
        id: itemId,
        claimId: claim.id,
        descriptionOfWork: itemDescription,
        total: itemValue,
        previous: previouslyClaimedValue,
        thisPeriod: 0,
        totalCompleted: previouslyClaimedValue,
        percentage: itemValue > 0 ? (previouslyClaimedValue / itemValue) * 100 : 0,
        balance: (itemValue || 0) - previouslyClaimedValue,
    };
  }, [claimItems, claim.id, getPreviouslyClaimedValue]);

 const handlePercentageChange = (itemId: string, percentageStr: string) => {
    let percentage = parseFloat(percentageStr);

    const item = allClaimableItems.find(i => i.id === itemId);
    if (!item) return;

    setClaimItems(prev => {
        const currentItem = getClaimItem(itemId, item.value, item.description);
        const otherItems = prev.filter(i => i.id !== itemId);
        
        let newTotalCompleted: number;
        if (isNaN(percentage)) {
          newTotalCompleted = currentItem.previous;
        } else {
          newTotalCompleted = (item.value * percentage) / 100;
        }

        const thisPeriodValue = Math.max(0, newTotalCompleted - currentItem.previous);
        const finalTotalCompleted = currentItem.previous + thisPeriodValue;
        const balance = item.value - finalTotalCompleted;
        
        const updatedItem = {
            ...currentItem,
            thisPeriod: thisPeriodValue,
            totalCompleted: finalTotalCompleted,
            percentage: isNaN(percentage) ? undefined : percentage,
            balance,
        };

        return [...otherItems, updatedItem].sort((a,b) => (allClaimableItems.findIndex(i => i.id === a.id)) - (allClaimableItems.findIndex(i => i.id === b.id)));
    });
};


  const processedItems = useMemo(() => {
    return allClaimableItems.map((item) => {
      const claimItem = getClaimItem(item.id, item.value, item.description);
      const calculatedPercentage = item.value > 0 ? (claimItem.totalCompleted / item.value) * 100 : 0;
      
      const displayPercentage = claimItem.percentage === undefined ? calculatedPercentage : claimItem.percentage;
      const balancePercentage = 100 - (item.value > 0 ? (claimItem.totalCompleted / item.value) * 100 : 0);

      return {
        ...item,
        id: item.id,
        previous: claimItem.previous,
        thisPeriod: claimItem.thisPeriod,
        totalCompleted: claimItem.totalCompleted,
        balance: claimItem.balance,
        percentage: displayPercentage,
        balancePercentage: balancePercentage
      };
    });
  }, [allClaimableItems, getClaimItem]);

  const totals = useMemo(() => {
    const summary = processedItems.reduce((acc, item) => {
      acc.total += item.value;
      acc.previous += item.previous;
      acc.thisPeriod += item.thisPeriod;
      acc.totalCompleted += item.totalCompleted;
      acc.balance += item.balance;
      return acc;
    }, { total: 0, previous: 0, thisPeriod: 0, totalCompleted: 0, balance: 0 });

    const totalClaimThisPeriod = summary.thisPeriod;

    return { ...summary, totalClaimThisPeriod };
  }, [processedItems]);

  const handleSave = (newStatus: 'Draft' | 'Approved') => {
    const updatedClaimItems = processedItems.map(item => {
        const finalPercentage = item.value > 0 ? (item.totalCompleted / item.value) * 100 : 0;
        return {
            id: item.id,
            claimId: claim.id,
            descriptionOfWork: item.description,
            total: item.value,
            previous: item.previous,
            thisPeriod: item.thisPeriod,
            totalCompleted: item.totalCompleted,
            percentage: finalPercentage,
            balance: item.balance
        }
    });
    const updatedClaim = { ...claim, claimItems: updatedClaimItems, status: newStatus };
    onSave(updatedClaim);
    toast({
      title: `Claim ${newStatus}`,
      description: `Your progress claim has been successfully updated.`,
    });
    router.push(`/projects/${claim.projectId}/claims`);
  };

  const isDraft = claim.status === 'Draft';
  
  const renderTableRows = (itemsToRender: typeof processedItems, subtotal: number) => (
    <>
      {itemsToRender.map((item) => {
        const isOverclaimed = item.totalCompleted > item.value;
        return (
            <TableRow key={item.id}>
            <TableCell>{item.description}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.value)}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.previous)}</TableCell>
            <TableCell className="text-right w-[120px]">
                <div className='relative'>
                <Input
                    type="number"
                    value={item.percentage === undefined ? '' : item.percentage}
                    onChange={(e) => handlePercentageChange(item.id, e.target.value)}
                    className={cn("h-8 pr-6 text-right", isOverclaimed && "border-destructive ring-destructive ring-1")}
                    disabled={!isDraft}
                    min={0}
                    step="0.01"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                </div>
            </TableCell>
            <TableCell className="text-right">{formatCurrency(item.thisPeriod)}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.totalCompleted)}</TableCell>
            <TableCell className="text-right">{formatCurrency(item.balance)}</TableCell>
            <TableCell className={cn("text-right w-[100px]", isOverclaimed && "text-destructive")}>{item.balancePercentage.toFixed(2)}%</TableCell>
            </TableRow>
        )
      })}
      <TableRow className="bg-muted/30 font-semibold">
        <TableCell>Sub-total</TableCell>
        <TableCell className="text-right">{formatCurrency(subtotal)}</TableCell>
        <TableCell colSpan={6}></TableCell>
      </TableRow>
    </>
  );

  const processedSovItems = processedItems.filter(item => sovItems.some(si => si.id === item.id));
  const processedVariationItems = processedItems.filter(item => approvedVariationsAsSov.some(v => v.id === item.id));

  const sovSubtotal = processedSovItems.reduce((sum, item) => sum + item.value, 0);
  const variationsSubtotal = processedVariationItems.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Claim {formatClaimNo(claim.claimNo)}</CardTitle>
      </CardHeader>
      <CardContent>
        <ContractSummary project={project} variations={variations} claim={claim} totals={totals} allClaims={allClaims} />
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[300px]">Description of Work</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Previous</TableHead>
                <TableHead className="text-right w-[150px]">Total Comp. (%)</TableHead>
                <TableHead className="text-right">This Period ($)</TableHead>
                <TableHead className="text-right">Total Completed</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="text-right">Balance (%)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {processedSovItems.length > 0 && (
                    <TableRow className='bg-secondary hover:bg-secondary'>
                        <TableCell colSpan={8} className="font-bold text-secondary-foreground">Schedule of Values</TableCell>
                    </TableRow>
                )}
                {renderTableRows(processedSovItems, sovSubtotal)}

                {processedVariationItems.length > 0 && (
                     <TableRow className='bg-secondary hover:bg-secondary'>
                        <TableCell colSpan={8} className="font-bold text-secondary-foreground">Approved Variations</TableCell>
                    </TableRow>
                )}
                {renderTableRows(processedVariationItems, variationsSubtotal)}
            </TableBody>
            <TableFooter>
                <TableRow className="bg-muted/50 font-bold">
                    <TableCell>Totals</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.total)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.previous)}</TableCell>
                    <TableCell></TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.totalCompleted)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(totals.balance)}</TableCell>
                    <TableCell></TableCell>
                </TableRow>
            </TableFooter>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
        {isDraft && (
            <>
                <Button onClick={() => handleSave('Draft')}>Save Draft</Button>
                <Button onClick={() => handleSave('Approved')}>Approve Claim</Button>
            </>
        )}
      </CardFooter>
    </Card>
  );
}
