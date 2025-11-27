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

const listeners: Set<(data: Project[]) => void> = new Set();
let memoryState: Project[] = [];

// Function to update local storage and notify listeners
const updateStateAndNotify = (newState: Project[]) => {
  memoryState = newState;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('projects', JSON.stringify(newState));
      window.dispatchEvent(new Event('storage')); // Manually trigger storage event for the current tab
    }
  } catch (e) {
    console.error('Failed to save projects to localStorage:', e);
  }
  listeners.forEach((listener) => listener(newState));
};


export const useProjects = () => {
  const [projects, setProjects] = useState<Project[]>(memoryState);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize state from localStorage
  useEffect(() => {
    try {
      const savedProjects = window.localStorage.getItem('projects');
      if (savedProjects) {
        memoryState = JSON.parse(savedProjects);
      } else {
        memoryState = mockProjectsData;
        window.localStorage.setItem('projects', JSON.stringify(mockProjectsData));
      }
      setProjects(memoryState);
    } catch (e) {
      console.error('Failed to initialize projects from localStorage:', e);
      setProjects(mockProjectsData); // Fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const callback = (data: Project[]) => {
      setProjects(data);
    };

    listeners.add(callback);

    // Also listen for storage events from other tabs
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === 'projects' || (e.type === 'storage' && !e.key)) { // Second condition for manual dispatch
            try {
                const savedProjects = window.localStorage.getItem('projects');
                if (savedProjects) {
                    const newState = JSON.parse(savedProjects);
                    memoryState = newState;
                    callback(newState);
                }
            } catch (err) {
                 console.error('Error parsing projects from storage event:', err);
            }
        }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      listeners.delete(callback);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const addProject = useCallback((newProjectData: Omit<Project, 'id' | 'companyId' | 'logoUrl'>) => {
    const newProject: Project = {
      ...newProjectData,
      id: `project-${Date.now()}`,
      companyId: 'mock-company',
      logoUrl: `https://picsum.photos/seed/${Date.now()}/600/400`,
    };
    updateStateAndNotify([newProject, ...memoryState]);
  }, []);

  const updateProject = useCallback((updatedProject: Project) => {
    const newProjects = memoryState.map(p =>
      p.id === updatedProject.id ? updatedProject : p
    );
    updateStateAndNotify(newProjects);
  }, []);

  return { projects, addProject, updateProject, isLoading };
};
