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
  const { user } = useUser();
  // The user's company ID is their UID
  const companyId = user?.uid;

  const projectRef = useMemoFirebase(() => {
    if (!firestore || !companyId || !projectId || !user) return null;
    return doc(firestore, 'companies', companyId, 'projects', projectId);
  }, [firestore, companyId, projectId, user]);

  const { data: project, isLoading } = useDoc<Project>(projectRef);

  if (isLoading) {
    return <div>Loading project...</div>;
  }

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
