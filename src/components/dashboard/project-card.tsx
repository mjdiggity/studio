import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Project } from '@/lib/types';
import { claims } from '@/lib/data';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';

type ProjectCardProps = {
  project: Project;
};

export function ProjectCard({ project }: ProjectCardProps) {
  const projectClaims = claims.filter((c) => c.projectId === project.id);
  const totalClaimed = projectClaims.reduce((sum, claim) => {
    const claimTotal = claim.items.reduce(
      (itemSum, item) => itemSum + item.thisPeriod,
      0
    );
    return sum + claimTotal;
  }, 0);
  const completionPercentage = (totalClaimed / project.contractTotal) * 100;

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardHeader className="p-0">
        <div className="relative h-48 w-full">
          <Image
            src={project.imageUrl}
            alt={project.name}
            fill
            className="object-cover"
            data-ai-hint={project.imageHint}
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
            <span>{`$${(totalClaimed / 1000000).toFixed(2)}M`}</span>
          </div>
          <Progress
            value={completionPercentage}
            className="h-2"
            aria-label={`${completionPercentage.toFixed(0)}% complete`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
