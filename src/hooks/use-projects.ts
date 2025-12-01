'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Project } from '@/lib/types';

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

type ProjectStore = {
  active: Project[];
  archived: Project[];
};

// In-memory store for projects
let memoryState: ProjectStore = {
  active: mockProjectsData,
  archived: [],
};

const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const getInitialState = () => {
  // On initial app load, check localStorage once.
  if (typeof window !== 'undefined' && localStorage.getItem('projects_initialized')) {
      try {
        const savedActive = localStorage.getItem('projects');
        const savedArchived = localStorage.getItem('archived_projects');
        memoryState.active = savedActive ? JSON.parse(savedActive) : mockProjectsData;
        memoryState.archived = savedArchived ? JSON.parse(savedArchived) : [];
      } catch (e) {
        console.error("Failed to load projects from localStorage", e);
        memoryState.active = mockProjectsData;
        memoryState.archived = [];
      }
  } else if (typeof window !== 'undefined') {
      // First time loading, populate localStorage from mock data
      localStorage.setItem('projects', JSON.stringify(mockProjectsData));
      localStorage.setItem('archived_projects', JSON.stringify([]));
      localStorage.setItem('projects_initialized', 'true');
      memoryState.active = mockProjectsData;
      memoryState.archived = [];
  }
}

// Run this once on script load
getInitialState();


const updateAndPersistState = (newState: ProjectStore) => {
    memoryState = newState;
    try {
        if (typeof window !== 'undefined') {
            localStorage.setItem('projects', JSON.stringify(newState.active));
            localStorage.setItem('archived_projects', JSON.stringify(newState.archived));
        }
    } catch (e) {
        console.error(`Failed to save projects to localStorage:`, e);
    }
    notifyListeners();
};


export const useProjects = () => {
  const [projects, setProjects] = useState<Project[]>(memoryState.active);
  const [archivedProjects, setArchivedProjects] = useState<Project[]>(memoryState.archived);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const updater = () => {
      setProjects(memoryState.active);
      setArchivedProjects(memoryState.archived);
    };
    listeners.add(updater);
    return () => listeners.delete(updater);
  }, []);

  const addProject = useCallback((newProjectData: Omit<Project, 'id' | 'companyId' | 'logoUrl'>) => {
    const newProject: Project = {
      ...newProjectData,
      id: `project-${Date.now()}`,
      companyId: 'mock-company',
      logoUrl: `https://picsum.photos/seed/${Date.now()}/600/400`,
    };
    const newState = {
        ...memoryState,
        active: [newProject, ...memoryState.active]
    };
    updateAndPersistState(newState);
  }, []);

  const updateProject = useCallback((updatedProject: Project) => {
    const newState = {
        active: memoryState.active.map(p => p.id === updatedProject.id ? updatedProject : p),
        archived: memoryState.archived.map(p => p.id === updatedProject.id ? updatedProject : p)
    };
    updateAndPersistState(newState);
  }, []);

  const archiveProject = useCallback((projectId: string) => {
    const projectToArchive = memoryState.active.find(p => p.id === projectId);
    if (!projectToArchive) return;
    
    const newState = {
        active: memoryState.active.filter(p => p.id !== projectId),
        archived: [projectToArchive, ...memoryState.archived]
    };
    updateAndPersistState(newState);
  }, []);
  
  const unarchiveProject = useCallback((projectId: string) => {
    const projectToUnarchive = memoryState.archived.find(p => p.id === projectId);
    if (!projectToUnarchive) return;

    const newState = {
        archived: memoryState.archived.filter(p => p.id !== projectId),
        active: [projectToUnarchive, ...memoryState.active]
    };
    updateAndPersistState(newState);
  }, []);

  return { 
      projects, 
      archivedProjects,
      addProject, 
      updateProject,
      archiveProject,
      unarchiveProject,
      isLoading 
  };
};
