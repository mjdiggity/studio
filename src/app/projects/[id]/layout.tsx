'use client';

import { ProjectHeader } from '@/components/projects/project-header';
import { ProjectNav } from '@/components/projects/project-nav';
import { notFound, useParams } from 'next/navigation';
import type { Project } from '@/lib/types';
import { useEffect, useState } from 'react';

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const projectId = params.id as string;
  
  // No longer using useProjects hook to avoid state race conditions.
  // We will load directly from localStorage, which is the source of truth.
  const [project, setProject] = useState<Project | null | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  // This function will be passed down to allow child components (like EditProjectForm)
  // to update the project data in localStorage.
  const updateProjectInStorage = (updatedProject: Project) => {
    try {
        const savedProjectsRaw = localStorage.getItem('projects');
        const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
        const newProjects = allProjects.map((p: Project) => p.id === updatedProject.id ? updatedProject : p);
        localStorage.setItem('projects', JSON.stringify(newProjects));
        // Also update the local state for immediate UI refresh
        setProject(updatedProject);
        // Dispatch an event to notify other components/hooks (like useProjects)
        window.dispatchEvent(new StorageEvent('storage', { key: 'projects' }));
    } catch (e) {
        console.error("Failed to update project in localStorage", e);
    }
  }

  useEffect(() => {
    let foundProject: Project | undefined;
    try {
      const savedProjectsRaw = localStorage.getItem('projects');
      if (savedProjectsRaw) {
          const allProjects = JSON.parse(savedProjectsRaw);
          foundProject = allProjects.find((p: Project) => p.id === projectId);
      }
    } catch(e) {
        console.error("Failed to load projects from localStorage", e);
    }

    setProject(foundProject || null);
    setIsLoading(false);

    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === 'projects') {
             try {
                const savedProjectsRaw = localStorage.getItem('projects');
                const allProjects = savedProjectsRaw ? JSON.parse(savedProjectsRaw) : [];
                const updatedProject = allProjects.find((p: Project) => p.id === projectId);
                setProject(updatedProject || null);
             } catch(err) {
                 console.error("Failed to re-load project from storage change", err);
             }
        }
    };
    
    window.addEventListener('storage', handleStorageChange);

    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };

  }, [projectId]);
  
  if (isLoading) {
    return <div>Loading project...</div>;
  }

  if (project === null) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      <ProjectHeader project={project} onProjectUpdated={updateProjectInStorage} />
      <ProjectNav projectId={project.id} />
      <div>{children}</div>
    </div>
  );
}