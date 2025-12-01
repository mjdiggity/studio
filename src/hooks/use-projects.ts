'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Project } from '@/lib/types';
import { useUser } from '@/firebase';
import {
  addDoc,
  collection,
  getFirestore,
  updateDoc,
  doc,
  Query,
} from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export const useProjects = () => {
  const { user, isUserLoading: isAuthLoading } = useUser();

  const projectsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(
      getFirestore(),
      'companies',
      user.uid,
      'projects'
    ) as Query<Project>;
  }, [user]);

  const {
    data: projectsData,
    isLoading: isProjectsLoading,
    error,
  } = useCollection<Project>(projectsQuery);

  const addProject = useCallback(
    (newProjectData: Omit<Project, 'id' | 'companyId' | 'logoUrl' | 'isArchived'>) => {
      if (!user) {
        console.error('User not authenticated to add a project.');
        return;
      }
      const companyId = user.uid;
      const projectsCollection = collection(getFirestore(), 'companies', companyId, 'projects');
      
      const projectToAdd = {
        ...newProjectData,
        companyId,
        isArchived: false,
        logoUrl: `https://picsum.photos/seed/${Date.now()}/600/400`,
      };

      addDoc(projectsCollection, projectToAdd)
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: projectsCollection.path,
                operation: 'create',
                requestResourceData: projectToAdd,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user]
  );

  const updateProject = useCallback(
    (projectId: string, updatedData: Partial<Project>) => {
      if (!user) {
        console.error('User not authenticated to update a project.');
        return;
      }
      const projectRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId);
      
      updateDoc(projectRef, updatedData)
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: projectRef.path,
                operation: 'update',
                requestResourceData: updatedData,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user]
  );

  const archiveProject = useCallback(
    (projectId: string) => {
      updateProject(projectId, { isArchived: true });
    },
    [updateProject]
  );

  const unarchiveProject = useCallback(
    (projectId: string) => {
      updateProject(projectId, { isArchived: false });
    },
    [updateProject]
  );

  const activeProjects = useMemo(
    () => projectsData?.filter((p) => !p.isArchived) || [],
    [projectsData]
  );

  const archivedProjects = useMemo(
    () => projectsData?.filter((p) => p.isArchived) || [],
    [projectsData]
  );

  return {
    projects: activeProjects,
    archivedProjects,
    addProject,
    updateProject,
    archiveProject,
    unarchiveProject,
    isLoading: isAuthLoading || isProjectsLoading,
    error,
  };
};
