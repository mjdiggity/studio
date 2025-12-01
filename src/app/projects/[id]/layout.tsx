'use client';

import { ProjectHeader } from '@/components/projects/project-header';
import { ProjectNav } from '@/components/projects/project-nav';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useProjects } from '@/hooks/use-projects';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useUser, useMemoFirebase as useMemo } from '@/firebase/provider';
import { doc, getFirestore } from 'firebase/firestore';

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const projectId = params.id as string;
  const { user, isUserLoading } = useUser();
  const firestore = getFirestore();
  
  const { updateProject } = useProjects();

  const projectRef = useMemo(
    () =>
      !isUserLoading && user
        ? doc(firestore, 'companies', user.uid, 'projects', projectId)
        : null,
    [firestore, user, isUserLoading, projectId]
  );
  
  const { data: project, isLoading: isProjectLoading } = useDoc<Project>(projectRef);

  if (isProjectLoading || isUserLoading) {
    return <div>Loading project...</div>;
  }

  if (!project) {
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
