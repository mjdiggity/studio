'use client';

import { useCallback, useMemo } from 'react';
import type { RequestForInformation } from '@/lib/types';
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

export const useRfi = (projectId: string) => {
  const { user, isUserLoading: isAuthLoading } = useUser();

  const rfiQuery = useMemoFirebase(() => {
    if (!user || !projectId) return null;
    return collection(
      getFirestore(),
      'companies',
      user.uid,
      'projects',
      projectId,
      'requestsForInformation'
    ) as Query<RequestForInformation>;
  }, [user, projectId]);

  const {
    data: rfis,
    isLoading: isRfisLoading,
    error,
  } = useCollection<RequestForInformation>(rfiQuery);

  const addRfi = useCallback(
    (newRfiData: Omit<RequestForInformation, 'id' | 'projectId' | 'rfiNo'>) => {
      if (!user || !projectId) {
        console.error('User or project not available to add an RFI.');
        return;
      }
      const rfiCollection = collection(
        getFirestore(),
        'companies',
        user.uid,
        'projects',
        projectId,
        'requestsForInformation'
      );
      
      const currentRfis = rfis || [];
      const newRfiNo = (currentRfis.length > 0 ? Math.max(...currentRfis.map(r => r.rfiNo)) : 0) + 1;

      const rfiToAdd = { ...newRfiData, projectId, rfiNo: newRfiNo };

      addDoc(rfiCollection, rfiToAdd)
        .then(docRef => {
            updateDoc(docRef, { id: docRef.id });
        })
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: rfiCollection.path,
                operation: 'create',
                requestResourceData: rfiToAdd,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user, projectId, rfis]
  );

  const updateRfi = useCallback(
    (rfiId: string, updates: Partial<RequestForInformation>) => {
      if (!user || !projectId) {
        console.error('User or project not available to update an RFI.');
        return;
      }
      const rfiRef = doc(getFirestore(), 'companies', user.uid, 'projects', projectId, 'requestsForInformation', rfiId);
      
      updateDoc(rfiRef, updates)
        .catch(serverError => {
            const contextualError = new FirestorePermissionError({
                path: rfiRef.path,
                operation: 'update',
                requestResourceData: updates,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    },
    [user, projectId]
  );

  return { rfis: rfis || [], addRfi, updateRfi, isLoading: isAuthLoading || isRfisLoading, error };
};