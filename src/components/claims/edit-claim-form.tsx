'use client';

import { useState, useEffect, useMemo } from 'react';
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
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

export function EditClaimForm({ claim }: EditClaimFormProps) {
  const { sovItems } = useSov(claim.projectId);
  const [claimItems, setClaimItems] = useState<Record<string, number>>({});
  const { toast } = useToast();
  const router = useRouter();

  // Initialize claim items from SOV
  const processedSovItems = useMemo(() => {
    return sovItems.map((sovItem) => {
      // For this mock, we assume previous claims are zero. 
      // A real implementation would fetch all previous approved claims and sum them up.
      const previousClaimed = 0; 
      
      const thisPeriodValue = claimItems[sovItem.id] || 0;
      const totalCompleted = previousClaimed + thisPeriodValue;
      const balance = sovItem.value - totalCompleted;

      return {
        ...sovItem,
        previous: previousClaimed,
        thisPeriod: thisPeriodValue,
        totalCompleted: totalCompleted,
        balance: balance,
      };
    });
  }, [sovItems, claimItems]);

  const handleThisPeriodChange = (sovId: string, value: string) => {
    const numericValue = parseFloat(value) || 0;
    setClaimItems(prev => ({ ...prev, [sovId]: numericValue }));
  };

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

  const handleSave = () => {
    // In a real app, this would save to the backend.
    console.log("Saving claim items:", claimItems);
    toast({
      title: 'Claim Saved',
      description: 'Your progress claim has been saved as a draft.',
    });
    router.push(`/projects/${claim.projectId}/claims`);
  };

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
                <TableHead className="text-right w-[150px]">This Period</TableHead>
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
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      value={item.thisPeriod}
                      onChange={(e) => handleThisPeriodChange(item.id, e.target.value)}
                      className="h-8 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(item.totalCompleted)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.balance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableRow className="bg-muted font-bold">
                <TableCell>Totals</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.total)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.previous)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.thisPeriod)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.totalCompleted)}</TableCell>
                <TableCell className="text-right">{formatCurrency(totals.balance)}</TableCell>
            </TableRow>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
        <Button onClick={handleSave}>Save Claim</Button>
      </CardFooter>
    </Card>
  );
}
