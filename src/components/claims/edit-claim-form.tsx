'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Claim, SovItem, ClaimItem, Project, Variation } from '@/lib/types';
import { useSov } from '@/hooks/use-sov';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Separator } from '../ui/separator';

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

const ContractSummary = ({ project, variations, claim }: { project: Project; variations: Variation[]; claim: Claim; }) => {
    const approvedVariationsTotal = useMemo(() => {
        return variations
            .filter(v => v.status === 'Approved')
            .reduce((sum, v) => sum + v.value, 0);
    }, [variations]);

    const revisedContractValue = project.contractTotal + approvedVariationsTotal;

    return (
        <div className="mb-6 grid grid-cols-2 gap-x-8 gap-y-4 rounded-lg border p-4 md:grid-cols-4">
            <div>
                <p className="text-sm text-muted-foreground">Original Contract Value</p>
                <p className="font-semibold">{formatCurrency(project.contractTotal)}</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Approved Variations</p>
                <p className="font-semibold">{formatCurrency(approvedVariationsTotal)}</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Revised Contract Value</p>
                <p className="font-semibold">{formatCurrency(revisedContractValue)}</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Retention Held</p>
                <p className="font-semibold">{formatCurrency(claim.retentionHeld)}</p>
            </div>
        </div>
    );
};


export function EditClaimForm({ claim: initialClaim, onSave, project, variations }: EditClaimFormProps) {
  const [claim, setClaim] = useState<Claim>(initialClaim);
  const { sovItems } = useSov(claim.projectId);
  const { toast } = useToast();
  const router = useRouter();

  const [claimItems, setClaimItems] = useState<ClaimItem[]>(claim.claimItems || []);

  const getClaimItem = (sovId: string): ClaimItem => {
    const existingClaimItem = claimItems.find(ci => ci.id === sovId);
    if (existingClaimItem) {
        return existingClaimItem;
    }
    
    const sovItem = sovItems.find(s => s.id === sovId);
    return {
        id: sovId,
        claimId: claim.id,
        descriptionOfWork: sovItem?.description || '',
        total: sovItem?.value || 0,
        previous: 0, // This would be calculated in a real app based on previous approved claims
        thisPeriod: 0,
        totalCompleted: 0,
        percentage: 0,
        balance: sovItem?.value || 0,
    };
  }

  const handlePercentageChange = (sovId: string, percentageStr: string) => {
    const percentage = parseFloat(percentageStr) || 0;
    const sovItem = sovItems.find(s => s.id === sovId);
    if (!sovItem) return;

    setClaimItems(prev => {
        const otherItems = prev.filter(item => item.id !== sovId);
        const currentItem = getClaimItem(sovId);
        
        const totalCompletedFromPercentage = (sovItem.value * percentage) / 100;
        const thisPeriodValue = Math.max(0, totalCompletedFromPercentage - currentItem.previous);
        const totalCompleted = currentItem.previous + thisPeriodValue;
        const balance = sovItem.value - totalCompleted;

        const updatedItem = {
            ...currentItem,
            thisPeriod: thisPeriodValue,
            totalCompleted,
            percentage,
            balance,
        };

        return [...otherItems, updatedItem];
    });
  };

  const processedSovItems = useMemo(() => {
    return sovItems.map((sovItem) => {
      const claimItem = getClaimItem(sovItem.id);
      const previousClaimed = claimItem.previous;
      
      const totalCompletedFromPercentage = (sovItem.value * (claimItem.percentage || 0)) / 100;
      const thisPeriodValue = Math.max(0, totalCompletedFromPercentage - previousClaimed);
      const totalCompleted = previousClaimed + thisPeriodValue;
      const balance = sovItem.value - totalCompleted;

      return {
        ...sovItem,
        id: sovItem.id, // ensure SOV item id is used
        previous: previousClaimed,
        thisPeriod: thisPeriodValue,
        totalCompleted: totalCompleted,
        balance: balance,
        percentage: claimItem.percentage || 0,
      };
    });
  }, [sovItems, claimItems]);

  const totals = useMemo(() => {
    const summary = processedSovItems.reduce((acc, item) => {
      acc.total += item.value;
      acc.previous += item.previous;
      acc.thisPeriod += item.thisPeriod;
      acc.totalCompleted += item.totalCompleted;
      acc.balance += item.balance;
      return acc;
    }, { total: 0, previous: 0, thisPeriod: 0, totalCompleted: 0, balance: 0 });

    const totalClaimThisPeriod = summary.thisPeriod;
    const totalLessRetention = totalClaimThisPeriod - claim.retentionHeld;

    return { ...summary, totalClaimThisPeriod, totalLessRetention};
  }, [processedSovItems, claim.retentionHeld]);

  const handleSave = (newStatus: 'Draft' | 'Approved') => {
    const updatedClaimItems = processedSovItems.map(item => ({
        id: item.id,
        claimId: claim.id,
        descriptionOfWork: item.description,
        total: item.value,
        previous: item.previous,
        thisPeriod: item.thisPeriod,
        totalCompleted: item.totalCompleted,
        percentage: item.percentage,
        balance: item.balance
    }));
    const updatedClaim = { ...claim, claimItems: updatedClaimItems, status: newStatus };
    onSave(updatedClaim);
    toast({
      title: `Claim ${newStatus}`,
      description: `Your progress claim has been successfully updated.`,
    });
    router.push(`/projects/${claim.projectId}/claims`);
  };

  const isDraft = claim.status === 'Draft';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Claim No. {claim.claimNo}</CardTitle>
      </CardHeader>
      <CardContent>
        <ContractSummary project={project} variations={variations} claim={claim} />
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {processedSovItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.value)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.previous)}</TableCell>
                  <TableCell className="text-right w-[120px]">
                    <div className='relative'>
                      <Input
                        type="number"
                        value={item.percentage}
                        onChange={(e) => handlePercentageChange(item.id, e.target.value)}
                        className="h-8 pr-6 text-right"
                        disabled={!isDraft}
                        max={100}
                        min={0}
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(item.thisPeriod)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.totalCompleted)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.balance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableRow className="bg-muted/50 font-bold">
                <TableCell colSpan={4}>Totals</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.totalCompleted)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.balance)}</TableCell>
            </TableRow>
          </Table>
        </div>
        <div className="mt-6 flex justify-end">
            <div className="w-full max-w-sm space-y-2">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Claim this Period</span>
                    <span className="font-medium">{formatCurrency(totals.totalClaimThisPeriod)}</span>
                </div>
                 <div className="flex justify-between">
                    <span className="text-muted-foreground">Less Retention Held</span>
                    <span className="font-medium">({formatCurrency(claim.retentionHeld)})</span>
                </div>
                <Separator />
                 <div className="flex justify-between text-lg font-bold">
                    <span>Total This Claim</span>
                    <span>{formatCurrency(totals.totalLessRetention)}</span>
                </div>
            </div>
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
