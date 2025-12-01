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
import { useParams } from 'next/navigation';
import { Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Variation } from '@/lib/types';
import { useMemo, useCallback } from 'react';
import { AddVariationForm } from '@/components/variations/add-variation-form';
import { EditVariationForm } from '@/components/variations/edit-variation-form';
import { useVariations } from '@/hooks/use-variations';


export default function ProjectVariationsPage() {
  const params = useParams();
  const projectId = params.id as string;
  const { variations, addVariation, updateVariation, isLoading } = useVariations(projectId);

  const handleAddVariation = useCallback((newVariationData: Omit<Variation, 'id' | 'projectId'>) => {
    addVariation(newVariationData);
  }, [addVariation]);

  const handleUpdateVariation = useCallback((updatedVariation: Variation) => {
    updateVariation(updatedVariation.id, updatedVariation);
  }, [updateVariation]);

  const nextVoNo = useMemo(() => {
    if(!variations) return 'VO-01';
    const lastVoNum = variations
      .map(v => parseInt(v.voNo.replace('VO-', ''), 10))
      .filter(n => !isNaN(n))
      .reduce((max, num) => Math.max(max, num), 0);
    return `VO-${String(lastVoNum + 1).padStart(2, '0')}`;
  }, [variations]);

  const approvedTotal = useMemo(() => {
    if(!variations) return 0;
    return variations
        .filter(v => v.status === 'Approved')
        .reduce((sum, v) => sum + v.value, 0);
  }, [variations]);


  if (isLoading) {
    return <div>Loading variations...</div>;
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const getStatusClass = (status: 'Proposed' | 'Approved' | 'Rejected') => {
    switch (status) {
      case 'Approved':
        return 'bg-green-600';
      case 'Rejected':
        return 'bg-red-600';
      case 'Proposed':
        return 'bg-blue-600';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Variations</CardTitle>
        <AddVariationForm onVariationAdded={handleAddVariation} nextVoNo={nextVoNo} />
      </CardHeader>
      <CardContent>
       {variations && variations.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>VO No.</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-center">EOT Days</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variations.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="font-medium">{v.voNo}</TableCell>
                <TableCell>{v.description}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(v.value)}
                </TableCell>
                <TableCell className="text-center">{v.eotDays}</TableCell>
                <TableCell>
                  <Badge className={cn(getStatusClass(v.status))}>
                    {v.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {v.attachmentUrl && (
                    <Button variant="ghost" size="icon">
                      <Paperclip className="h-4 w-4" />
                    </Button>
                  )}
                  <EditVariationForm variation={v} onVariationUpdated={handleUpdateVariation} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
                <TableCell colSpan={2} className="font-bold text-right">Total Approved</TableCell>
                <TableCell className="text-right font-bold">{formatCurrency(approvedTotal)}</TableCell>
                <TableCell colSpan={3}></TableCell>
            </TableRow>
          </TableFooter>
        </Table>
         ) : (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
                <h3 className="mt-4 text-lg font-semibold">No Variations Found</h3>
                <p className="mb-4 mt-2 text-sm text-muted-foreground">
                Get started by adding your first project variation.
                </p>
                <AddVariationForm onVariationAdded={handleAddVariation} nextVoNo={nextVoNo} />
            </div>
        )}
      </CardContent>
    </Card>
  );
}
