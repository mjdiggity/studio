'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Project } from '@/lib/types';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';

type ProjectCardProps = {
  project: Project;
};

export function ProjectCard({ project }: ProjectCardProps) {
  // Simplified calculation. In a real app, this would come from claims data.
  // For now, let's assume a static or no progress shown here to avoid extra queries.
  const totalClaimed = 0; 
  const completionPercentage = project.contractTotal > 0 ? (totalClaimed / project.contractTotal) * 100 : 0;

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md h-full">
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
              {`$${(totalClaimed / 1000000).toFixed(2)}M`}
            </span>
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
