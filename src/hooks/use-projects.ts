'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Project } from '@/lib/types';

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

type ProjectStore = {
  active: Project[];
  archived: Project[];
};

const createSyncedStore = (mockData: Project[]) => {
  const listeners: Set<(data: ProjectStore) => void> = new Set();
  let memoryState: ProjectStore = { active: [], archived: [] };

  const updateStateAndNotify = (newState: ProjectStore) => {
    memoryState = newState;
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('active_projects', JSON.stringify(newState.active));
        localStorage.setItem('archived_projects', JSON.stringify(newState.archived));
        window.dispatchEvent(new StorageEvent('storage', { key: 'projects_updated' }));
      }
    } catch (e) {
      console.error(`Failed to save projects to localStorage:`, e);
    }
    listeners.forEach((listener) => listener(newState));
  };
  
  const initialize = () => {
    try {
      if (typeof window !== 'undefined') {
        const savedActive = localStorage.getItem('active_projects');
        const savedArchived = localStorage.getItem('archived_projects');
        
        if (savedActive) {
          memoryState.active = JSON.parse(savedActive);
          memoryState.archived = savedArchived ? JSON.parse(savedArchived) : [];
        } else {
          // If no active projects, initialize with mock data
          memoryState = { active: mockData, archived: [] };
          localStorage.setItem('active_projects', JSON.stringify(mockData));
          localStorage.setItem('archived_projects', JSON.stringify([]));
        }
      }
    } catch (e) {
      console.error(`Failed to initialize projects from localStorage:`, e);
      memoryState = { active: mockData, archived: [] }; // Fallback
    }
  };

  initialize();

  const useStore = () => {
    const [state, setState] = useState<ProjectStore>(memoryState);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setState(memoryState);
        setIsLoading(false);
        
        const callback = (data: ProjectStore) => {
            setState(data);
        };

        listeners.add(callback);

        const handleStorageChange = (e: StorageEvent) => {
            // A generic event to trigger refetch from memoryState
            if (e.key === 'projects_updated') {
                initialize();
                callback(memoryState);
            }
        };

        window.addEventListener('storage', handleStorageChange);
        
        return () => {
            listeners.delete(callback);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const updateAll = (newState: ProjectStore) => {
      updateStateAndNotify(newState);
    }

    return { state, updateAll, isLoading };
  };

  return { useStore, getState: () => memoryState, updateStateAndNotify };
};

const projectStore = createSyncedStore(mockProjectsData);

export const useProjects = () => {
  const { state, updateAll, isLoading } = projectStore.useStore();

  const addProject = useCallback((newProjectData: Omit<Project, 'id' | 'companyId' | 'logoUrl'>) => {
    const newProject: Project = {
      ...newProjectData,
      id: `project-${Date.now()}`,
      companyId: 'mock-company',
      logoUrl: `https://picsum.photos/seed/${Date.now()}/600/400`,
    };
    const currentState = projectStore.getState();
    updateAll({ ...currentState, active: [newProject, ...currentState.active] });
  }, [updateAll]);

  const updateProject = useCallback((updatedProject: Project) => {
    const currentState = projectStore.getState();
    const newActive = currentState.active.map(p => p.id === updatedProject.id ? updatedProject : p);
    const newArchived = currentState.archived.map(p => p.id === updatedProject.id ? updatedProject : p);
    updateAll({ active: newActive, archived: newArchived });
  }, [updateAll]);
  
  const archiveProject = useCallback((projectId: string) => {
    const currentState = projectStore.getState();
    const projectToArchive = currentState.active.find(p => p.id === projectId);
    if (!projectToArchive) return;
    
    const newActive = currentState.active.filter(p => p.id !== projectId);
    const newArchived = [projectToArchive, ...currentState.archived];
    updateAll({ active: newActive, archived: newArchived });
  }, [updateAll]);
  
  const unarchiveProject = useCallback((projectId: string) => {
    const currentState = projectStore.getState();
    const projectToUnarchive = currentState.archived.find(p => p.id === projectId);
    if (!projectToUnarchive) return;

    const newArchived = currentState.archived.filter(p => p.id !== projectId);
    const newActive = [projectToUnarchive, ...currentState.active];
    updateAll({ active: newActive, archived: newArchived });
  }, [updateAll]);


  return { 
      projects: state.active, 
      archivedProjects: state.archived,
      addProject, 
      updateProject,
      archiveProject,
      unarchiveProject,
      isLoading 
  };
};
