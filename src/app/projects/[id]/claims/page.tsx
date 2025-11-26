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
import { PlusCircle, Settings, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Claim } from '@/lib/types';
import { useEffect, useState } from 'react';


const mockClaims: Claim[] = [
    { id: 'claim-1', projectId: 'project-1', claimNo: 1, claimPeriodFrom: '2024-02-01', claimPeriodTo: '2024-02-29', claimDate: '2024-03-05', status: 'Approved', claimItems: [ { id: 'ci-1', claimId: 'claim-1', descriptionOfWork: 'Excavation', total: 50000, previous: 0, thisPeriod: 50000, totalCompleted: 50000, balance: 0 }], retentionHeld: 5000 },
    { id: 'claim-2', projectId: 'project-1', claimNo: 2, claimPeriodFrom: '2024-03-01', claimPeriodTo: '2024-03-31', claimDate: '2024-04-05', status: 'Draft', claimItems: [ { id: 'ci-2', claimId: 'claim-2', descriptionOfWork: 'Foundations', total: 100000, previous: 0, thisPeriod: 75000, totalCompleted: 75000, balance: 25000 }], retentionHeld: 7500 },
];


export default function ProjectClaimsPage() {
  const params = useParams();
  const projectId = params.id as string;
  const [projectClaims, setProjectClaims] = useState<Claim[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setProjectClaims(mockClaims.filter(c => c.projectId === projectId));
    setIsLoading(false);
  }, [projectId]);

  if (isLoading) {
    return <div>Loading claims...</div>;
  }

  if (!projectClaims || projectClaims.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Progress Claims</CardTitle>
        </CardHeader>
        <CardContent>
          <p>No claims found for this project.</p>
        </CardContent>
      </Card>
    )
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Progress Claims</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline">
            <Settings className="mr-2 h-4 w-4" />
            SOV Settings
          </Button>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Claim
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Claim No</TableHead>
              <TableHead>Claim Period</TableHead>
              <TableHead>Claim Date</TableHead>
              <TableHead className="text-right">Total Claimed</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projectClaims.map((claim) => {
              const totalClaimed = (claim.claimItems || []).reduce(
                (sum, item) => sum + item.thisPeriod,
                0
              );
              return (
                <TableRow key={claim.id}>
                  <TableCell className="font-medium">{claim.claimNo}</TableCell>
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
                    <Button variant="ghost" size="icon">
                      <Download className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
