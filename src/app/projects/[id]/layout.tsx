'use client';

import { ProjectHeader } from '@/components/projects/project-header';
import { ProjectNav } from '@/components/projects/project-nav';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const projectId = params.id as string;
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  // We must wait for the user to be loaded before we can get the companyId
  const companyId = user?.uid;

  const projectRef = useMemoFirebase(() => {
    // We only create the document reference if we have all the required IDs.
    if (!firestore || !companyId || !projectId) return null;
    return doc(firestore, 'companies', companyId, 'projects', projectId);
  }, [firestore, companyId, projectId]);

  const { data: project, isLoading: isProjectLoading } = useDoc<Project>(projectRef);

  // Show a loading state while waiting for the user or project data.
  if (isUserLoading || isProjectLoading) {
    return <div>Loading project...</div>;
  }

  // If after loading, there is no project, then show the not found page.
  if (!project) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      <ProjectHeader project={project} />
      <ProjectNav projectId={project.id} />
      <div>{children}</div>
    </div>
  );
}
