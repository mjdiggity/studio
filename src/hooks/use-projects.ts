'use client';

import { useCallback } from 'react';
import type { Project } from '@/lib/types';
import { useUser } from '@/firebase/provider';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  query,
  where,
  getFirestore,
} from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase as useMemo } from '@/firebase/provider';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export const useProjects = () => {
  const { user } = useUser();
  const firestore = getFirestore();

  const projectsQuery = useMemo(
    () =>
      user
        ? query(
            collection(firestore, 'companies', user.uid, 'projects'),
            where('isArchived', '==', false)
          )
        : null,
    [user, firestore]
  );

  const archivedProjectsQuery = useMemo(
    () =>
      user
        ? query(
            collection(firestore, 'companies', user.uid, 'projects'),
            where('isArchived', '==', true)
          )
        : null,
    [user, firestore]
  );

  const {
    data: projects,
    isLoading: isProjectsLoading,
    error: projectsError,
  } = useCollection<Project>(projectsQuery);
  const {
    data: archivedProjects,
    isLoading: isArchivedLoading,
    error: archivedError,
  } = useCollection<Project>(archivedProjectsQuery);

  const addProject = useCallback(
    async (newProjectData: Omit<Project, 'id' | 'companyId' | 'logoUrl'>) => {
      if (!user) {
        console.error('Cannot add project: user not logged in.');
        return;
      }
      const projectsCollection = collection(
        firestore,
        'companies',
        user.uid,
        'projects'
      );
      const projectToAdd = {
        ...newProjectData,
        companyId: user.uid,
        isArchived: false,
        logoUrl: `https://picsum.photos/seed/${Date.now()}/600/400`,
      };
      
      try {
        const docRef = await addDoc(projectsCollection, projectToAdd);
        // Now update the document with its own ID
        await updateDoc(docRef, { id: docRef.id });
      } catch (err) {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: projectsCollection.path,
            operation: 'create',
            requestResourceData: projectToAdd,
          })
        );
      }
    },
    [user, firestore]
  );

  const updateProject = useCallback(
    (projectId: string, updatedData: Partial<Project>) => {
      if (!user) {
        console.error('Cannot update project: user not logged in.');
        return;
      }
      const projectRef = doc(
        firestore,
        'companies',
        user.uid,
        'projects',
        projectId
      );
      
      updateDoc(projectRef, updatedData).catch(err => {
         errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: projectRef.path,
            operation: 'update',
            requestResourceData: updatedData,
          })
        );
      });
    },
    [user, firestore]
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

  return {
    projects: projects || [],
    archivedProjects: archivedProjects || [],
    addProject,
    updateProject,
    archiveProject,
    unarchiveProject,
    isLoading: isProjectsLoading || isArchivedLoading,
    error: projectsError || archivedError,
  };
};
