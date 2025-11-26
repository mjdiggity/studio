'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Claim, SovItem, ClaimItem } from '@/lib/types';
import { useSov } from '@/hooks/use-sov';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface EditClaimFormProps {
  claim: Claim;
  onSave: (updatedClaim: Claim) => void;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

export function EditClaimForm({ claim: initialClaim, onSave }: EditClaimFormProps) {
  const [claim, setClaim] = useState<Claim>(initialClaim);
  const { sovItems } = useSov(claim.projectId);
  const { toast } = useToast();
  const router = useRouter();

  const [claimItems, setClaimItems] = useState<ClaimItem[]>(claim.claimItems || []);

  const getClaimItem = (sovId: string): ClaimItem => {
    let item = claimItems.find(ci => ci.id === sovId);
    if (!item) {
        const sovItem = sovItems.find(s => s.id === sovId);
        item = {
            id: sovId,
            claimId: claim.id,
            descriptionOfWork: sovItem?.description || '',
            total: sovItem?.value || 0,
            previous: 0, // This would be calculated in a real app
            thisPeriod: 0,
            totalCompleted: 0,
            percentage: 0,
            balance: sovItem?.value || 0,
        }
    }
    return item;
  }

  const handlePercentageChange = (sovId: string, percentageStr: string) => {
    const percentage = parseFloat(percentageStr) || 0;
    const sovItem = sovItems.find(s => s.id === sovId);
    if (!sovItem) return;

    setClaimItems(prev => {
        const existingItemIndex = prev.findIndex(item => item.id === sovId);
        if (existingItemIndex > -1) {
            const newItems = [...prev];
            const currentItem = newItems[existingItemIndex];
            const thisPeriod = (sovItem.value * percentage) / 100 - currentItem.previous;
            
            newItems[existingItemIndex] = { ...currentItem, thisPeriod: Math.max(0, thisPeriod), percentage };
            return newItems;
        } else {
            const thisPeriod = (sovItem.value * percentage) / 100;
             return [...prev, {
                id: sovId,
                claimId: claim.id,
                descriptionOfWork: sovItem.description,
                total: sovItem.value,
                previous: 0, // placeholder
                thisPeriod,
                totalCompleted: thisPeriod, // placeholder
                percentage,
                balance: sovItem.value - thisPeriod, // placeholder
            }];
        }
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
        previous: previousClaimed,
        thisPeriod: thisPeriodValue,
        totalCompleted: totalCompleted,
        balance: balance,
        percentage: claimItem.percentage || 0,
      };
    });
  }, [sovItems, claimItems]);

  const totals = useMemo(() => {
    return processedSovItems.reduce((acc, item) => {
      acc.total += item.value;
      acc.previous += item.previous;
      acc.thisPeriod += item.thisPeriod;
      acc.totalCompleted += item.totalCompleted;
      acc.balance += item.balance;
      return acc;
    }, { total: 0, previous: 0, thisPeriod: 0, totalCompleted: 0, balance: 0 });
  }, [processedSovItems]);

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
            <TableRow className="bg-muted font-bold">
                <TableCell>Totals</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.total)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.previous)}</TableCell>
                <TableCell className="text-right"></TableCell>
                <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.totalCompleted)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.balance)}</TableCell>
            </TableRow>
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
