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
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { notFound } from 'next/navigation';
import { PlusCircle, Edit, Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Variation } from '@/lib/types';
import { use } from 'react';

export default function ProjectVariationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = use(params);
  const firestore = useFirestore();
  const { user } = useUser();
  const companyId = 'acme-inc'; // Static companyId

  const variationsQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return collection(firestore, 'companies', companyId, 'projects', projectId, 'variations')
  }, [firestore, companyId, projectId, user]);
  const { data: projectVariations, isLoading } = useCollection<Variation>(variationsQuery);

  if (isLoading) {
    return <div>Loading variations...</div>;
  }

  if (!projectVariations) {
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
