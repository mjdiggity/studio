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
import { useEffect, useState, useMemo } from 'react';
import { AddVariationForm } from '@/components/variations/add-variation-form';
import { EditVariationForm } from '@/components/variations/edit-variation-form';

const mockVariations: Variation[] = [
    { id: 'v1', projectId: 'project-1', voNo: 'VO-01', description: 'Additional floor', value: 500000, eotDays: 10, status: 'Approved' },
    { id: 'v2', projectId: 'project-1', voNo: 'VO-02', description: 'Upgrade finishes', value: 150000, eotDays: 0, status: 'Proposed' },
    { id: 'v3', projectId: 'project-2', voNo: 'VO-01', description: 'Landscaping changes', value: 80000, eotDays: 0, status: 'Rejected' },
];


export default function ProjectVariationsPage() {
  const params = useParams();
  const projectId = params.id as string;
  const [projectVariations, setProjectVariations] = useState<Variation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // In a real app, you would fetch this data.
    // For this mock setup, we'll use localStorage to persist changes across reloads.
    const savedVariationsRaw = localStorage.getItem(`variations_${projectId}`);
    const allVariations = savedVariationsRaw
      ? JSON.parse(savedVariationsRaw)
      : mockVariations.filter(v => v.projectId === projectId);
    
    setProjectVariations(allVariations);
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    if (!isLoading) {
        localStorage.setItem(`variations_${projectId}`, JSON.stringify(projectVariations));
    }
  }, [projectVariations, projectId, isLoading]);


  const handleAddVariation = (newVariationData: Omit<Variation, 'id' | 'projectId'>) => {
    const newVariation: Variation = {
        ...newVariationData,
        id: `v-${Date.now()}`,
        projectId: projectId,
    };
    setProjectVariations(prev => [...prev, newVariation]);
  };

  const handleUpdateVariation = (updatedVariation: Variation) => {
    setProjectVariations(prev => 
      prev.map(v => v.id === updatedVariation.id ? updatedVariation : v)
    );
  };

  const nextVoNo = useMemo(() => {
    const lastVoNum = projectVariations
      .map(v => parseInt(v.voNo.replace('VO-', ''), 10))
      .filter(n => !isNaN(n))
      .reduce((max, num) => Math.max(max, num), 0);
    return `VO-${String(lastVoNum + 1).padStart(2, '0')}`;
  }, [projectVariations]);

  const approvedTotal = useMemo(() => {
    return projectVariations
        .filter(v => v.status === 'Approved')
        .reduce((sum, v) => sum + v.value, 0);
  }, [projectVariations]);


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
       {projectVariations && projectVariations.length > 0 ? (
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
            {projectVariations.map((v) => (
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
