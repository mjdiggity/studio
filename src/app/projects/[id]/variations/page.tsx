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
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useParams } from 'next/navigation';
import { PlusCircle, Edit, Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Variation } from '@/lib/types';
import { useEffect, useState } from 'react';


const mockVariations: Variation[] = [
    { id: 'v1', projectId: 'project-1', voNo: 'VO1', description: 'Additional floor', value: 500000, eotDays: 10, status: 'Approved' },
    { id: 'v2', projectId: 'project-1', voNo: 'VO2', description: 'Upgrade finishes', value: 150000, eotDays: 0, status: 'Proposed' },
    { id: 'v3', projectId: 'project-2', voNo: 'VO1', description: 'Landscaping changes', value: 80000, eotDays: 0, status: 'Rejected' },
];


export default function ProjectVariationsPage() {
  const params = useParams();
  const projectId = params.id as string;
  const [projectVariations, setProjectVariations] = useState<Variation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    setProjectVariations(mockVariations.filter(v => v.projectId === projectId));
    setIsLoading(false);
  }, [projectId]);


  if (isLoading) {
    return <div>Loading variations...</div>;
  }

  if (!projectVariations || projectVariations.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Variations</CardTitle>
            </CardHeader>
            <CardContent>
                <p>No variations found for this project.</p>
            </CardContent>
        </Card>
    );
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
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Variation
        </Button>
      </CardHeader>
      <CardContent>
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
                  <Button variant="ghost" size="icon">
                    <Edit className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
