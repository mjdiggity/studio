'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Project } from '@/lib/types';
import Image from 'next/image';

type ProjectCardProps = {
  project: Project;
};

export function ProjectCard({ project }: ProjectCardProps) {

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
        </div>
      </CardContent>
    </Card>
  );
}
