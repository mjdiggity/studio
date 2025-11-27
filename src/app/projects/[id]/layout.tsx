'use client';

import { ProjectHeader } from '@/components/projects/project-header';
import { ProjectNav } from '@/components/projects/project-nav';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useEffect, useState } from 'react';
import { useProjects } from '@/hooks/use-projects';


export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const projectId = params.id as string;
  const { projects, updateProject, isLoading } = useProjects();
  const [project, setProject] = useState<Project | null | undefined>(undefined);

  useEffect(() => {
    if (!isLoading) {
        const foundProject = projects.find((p) => p.id === projectId);
        setProject(foundProject || null);
    }
  }, [projectId, projects, isLoading]);
  
  if (project === undefined || isLoading) {
    return <div>Loading project...</div>;
  }

  if (project === null) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      <ProjectHeader project={project} onProjectUpdated={updateProject} />
      <ProjectNav projectId={project.id} />
      <div>{children}</div>
    </div>
  );
}
