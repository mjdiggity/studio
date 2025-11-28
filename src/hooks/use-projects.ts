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

// Centralized state management to ensure cross-tab synchronization
const createSyncedStore = <T,>(key: string, mockData: T[]) => {
  const listeners: Set<(data: T[]) => void> = new Set();
  let memoryState: T[] = [];

  const updateStateAndNotify = (newState: T[]) => {
    memoryState = newState;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(newState));
        // This event notifies other tabs/windows.
        window.dispatchEvent(new StorageEvent('storage', { key }));
      }
    } catch (e) {
      console.error(`Failed to save ${key} to localStorage:`, e);
    }
    // Notify listeners in the current tab.
    listeners.forEach((listener) => listener(newState));
  };
  
  const initialize = () => {
     try {
      if (typeof window !== 'undefined') {
        const savedData = window.localStorage.getItem(key);
        if (savedData) {
          memoryState = JSON.parse(savedData);
        } else {
          memoryState = mockData;
          window.localStorage.setItem(key, JSON.stringify(mockData));
        }
      }
    } catch (e) {
      console.error(`Failed to initialize ${key} from localStorage:`, e);
      memoryState = mockData; // Fallback
    }
  };

  initialize();

  const useStore = () => {
    const [state, setState] = useState<T[]>(memoryState);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Set initial state and mark loading as false
        setState(memoryState);
        setIsLoading(false);
        
        const callback = (data: T[]) => {
            setState(data);
        };

        listeners.add(callback);

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === key) {
                try {
                    const savedData = window.localStorage.getItem(key);
                    if (savedData) {
                        const newState = JSON.parse(savedData);
                        memoryState = newState;
                        callback(newState);
                    }
                } catch (err) {
                    console.error(`Error parsing ${key} from storage event:`, err);
                }
            }
        };

        window.addEventListener('storage', handleStorageChange);
        
        return () => {
            listeners.delete(callback);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const updateAll = (newState: T[]) => {
      updateStateAndNotify(newState);
    }

    return { state, updateAll, isLoading };
  };

  return { useStore, updateStateAndNotify, getState: () => memoryState };
};

const projectStore = createSyncedStore<Project>('projects', mockProjectsData);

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
    updateAll([newProject, ...currentState]);
  }, [updateAll]);

  const updateProject = useCallback((updatedProject: Project) => {
    const currentState = projectStore.getState();
    const newProjects = currentState.map(p =>
      p.id === updatedProject.id ? updatedProject : p
    );
    updateAll(newProjects);
  }, [updateAll]);

  return { projects: state, addProject, updateProject, isLoading };
};
