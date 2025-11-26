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
import { PlusCircle, Settings, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Claim } from '@/lib/types';
import { use } from 'react';

export default function ProjectClaimsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: projectId } = use(params);
  const firestore = useFirestore();
  const { user } = useUser();
  const companyId = 'acme-inc'; // Static companyId

  const claimsQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return collection(firestore, 'companies', companyId, 'projects', projectId, 'claims')
  }, [firestore, companyId, projectId, user]);

  const { data: projectClaims, isLoading } = useCollection<Claim>(claimsQuery);

  if (isLoading) {
    return <div>Loading claims...</div>;
  }

  if (!projectClaims) {
    // This can happen if the user is not authenticated or there are no claims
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
