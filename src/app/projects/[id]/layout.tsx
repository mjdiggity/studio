'use client';

import { ProjectHeader } from '@/components/projects/project-header';
import { ProjectNav } from '@/components/projects/project-nav';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { notFound } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useMemo } from 'react';

export default function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const firestore = useFirestore();
  // TODO: This assumes one company for now. This should be dynamic.
  const companyId = 'acme-inc';

  const projectRef = useMemo(() => {
    if (!firestore || !companyId || !params.id) return null;
    return doc(firestore, 'companies', companyId, 'projects', params.id);
  }, [firestore, companyId, params.id]);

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
