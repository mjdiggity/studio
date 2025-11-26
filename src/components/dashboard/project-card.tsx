'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Claim, ClaimItem, Project } from '@/lib/types';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';

type ProjectCardProps = {
  project: Project;
};

export function ProjectCard({ project }: ProjectCardProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const companyId = 'acme-inc'; // Static companyId

  const claimsQuery = useMemoFirebase(() => {
    if (!firestore || !companyId || !project.id || !user) return null;
    return collection(firestore, `companies/${companyId}/projects/${project.id}/claims`);
  }, [firestore, companyId, project.id, user]);

  const { data: projectClaims, isLoading } = useCollection<Claim>(claimsQuery);

  const totalClaimed =
    projectClaims?.reduce((sum, claim) => {
      const claimItems = (claim as any).claimItems as ClaimItem[] | undefined;
      if (!claimItems) return sum;
      const claimTotal = claimItems.reduce(
        (itemSum, item) => itemSum + item.thisPeriod,
        0
      );
      return sum + claimTotal;
    }, 0) ?? 0;

  const completionPercentage = (totalClaimed / project.contractTotal) * 100;

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardHeader className="p-0">
        <div className="relative h-48 w-full">
          <Image
            src={project.logoUrl || `https://picsum.photos/seed/${project.id}/600/400`}
            alt={project.name}
            fill
            className="object-cover"
            data-ai-hint={'construction building'}
          />
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <CardTitle className="mb-2 text-xl">{project.name}</CardTitle>
        <p className="mb-4 text-sm text-muted-foreground">{project.client}</p>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Value:</span>
            <span>{`$${(project.contractTotal / 1000000).toFixed(2)}M`}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium">Claimed:</span>
            <span>
              {isLoading
                ? '...'
                : `$${(totalClaimed / 1000000).toFixed(2)}M`}
            </span>
          </div>
          <Progress
            value={isLoading ? 0 : completionPercentage}
            className="h-2"
            aria-label={`${completionPercentage.toFixed(0)}% complete`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
