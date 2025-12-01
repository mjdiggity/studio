'use client';

import { useCallback, useMemo } from 'react';
import type { ExtensionOfTime } from '@/lib/types';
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

export const useEot = (projectId: string) => {
  const { user, isUserLoading: isAuthLoading } = useUser();

  const eotQuery = useMemoFirebase(() => {
    if (!user || !projectId) return null;
    return collection(
      getFirestore(),
      'companies',
      user.uid,
      'projects',
      projectId,
      'extensionsOfTime'
    ) as Query<ExtensionOfTime>;
  }, [user, projectId]);

  const {
    data: eots,
    isLoading: isEotsLoading,
    error,
  } = useCollection<ExtensionOfTime>(eotQuery);

  const addEot = useCallback(
    (newEotData: Omit<ExtensionOfTime, 'id' | 'projectId' | 'eotNo' | 'status'>) => {
      if (!user || !projectId) {
        console.error('User or project not available to add an EOT.');
        return;
      }
      const eotCollection = collection(
        getFirestore(),
        'companies',
        user.uid,
        'projects',
        projectId,
        'extensionsOfTime'
      );
      
      const currentEots = eots || [];
      const newEotNo = (currentEots.length > 0 ? Math.max(...currentEots.map(e => e.eotNo)) : 0) + 1;
      
      const eotToAdd = { 
        ...newEotData, 
        projectId, 
        eotNo: newEotNo,
        status: 'Pending' as const
      };

      addDoc(eotCollection, eotToAdd)
        .then(docRef => {
          updateDoc(docRef, { id: docRef.id });
        })
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: eotCollection.path,
                operation: 'create',
                requestResourceData: eotToAdd,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user, projectId, eots]
  );

  const updateEot = useCallback(
    (eotId: string, updates: Partial<ExtensionOfTime>) => {
      if (!user || !projectId) {
        console.error('User or project not available to update an EOT.');
        return;
      }
      const eotRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'extensionsOfTime', eotId);
      
      updateDoc(eotRef, updates)
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: eotRef.path,
                operation: 'update',
                requestResourceData: updates,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user, projectId]
  );

  return { eots: eots || [], addEot, updateEot, isLoading: isAuthLoading || isEotsLoading, error };
};