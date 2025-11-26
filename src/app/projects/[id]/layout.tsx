'use client';

import { ProjectHeader } from '@/components/projects/project-header';
import { ProjectNav } from '@/components/projects/project-nav';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useEffect, useState } from 'react';

// Mock data to replace Firebase
const mockProjectsData: Project[] = [
  {
    id: 'project-1',
    name: 'Downtown Tower',
    client: 'Acme Corporation',
    address: '123 Main Street, Metropolis, USA',
    startDate: '2024-01-15',
    finishDate: '2025-06-30',
    contractTotal: 50000000,
    companyId: 'mock-company',
    logoUrl: 'https://picsum.photos/seed/project-1/600/400',
  },
  {
    id: 'project-2',
    name: 'Suburban Mall',
    client: 'Global Retail Inc.',
    address: '456 Oak Avenue, Suburbia, USA',
    startDate: '2023-08-01',
    finishDate: '2024-12-20',
    contractTotal: 75000000,
    companyId: 'mock-company',
    logoUrl: 'https://picsum.photos/seed/project-2/600/400',
  },
  {
    id: 'project-3',
    name: 'Coastal Bridge',
    client: 'City Infrastructure',
    address: '789 Beachfront Drive, Coast City, USA',
    startDate: '2022-03-10',
    finishDate: '2024-09-01',
    contractTotal: 120000000,
    companyId: 'mock-company',
    logoUrl: 'https://picsum.photos/seed/project-3/600/400',
  },
];


export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const projectId = params.id as string;
  const [project, setProject] = useState<Project | null | undefined>(undefined);
  
  // A global state for all projects to allow updates
  const [allProjects, setAllProjects] = useState<Project[]>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('projects') : null;
    return saved ? JSON.parse(saved) : mockProjectsData;
  });

  useEffect(() => {
    const foundProject = allProjects.find((p) => p.id === projectId);
    setProject(foundProject || null);
  }, [projectId, allProjects]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
        localStorage.setItem('projects', JSON.stringify(allProjects));
    }
  }, [allProjects]);

  const handleProjectUpdate = (updatedProject: Project) => {
    setAllProjects(prevProjects => prevProjects.map(p => p.id === updatedProject.id ? updatedProject : p));
  };

  if (project === undefined) {
    return <div>Loading project...</div>;
  }

  if (project === null) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      <ProjectHeader project={project} onProjectUpdated={handleProjectUpdate} />
      <ProjectNav projectId={project.id} />
      <div>{children}</div>
    </div>
  );
}
